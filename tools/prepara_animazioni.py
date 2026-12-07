#!/usr/bin/env python3
"""
Animazioni dei personaggi: una clip per ogni emote.

Metti i file in  personaggi/originali/  con il nome
    <personaggio>__<skin>__<emote>.<estensione>
per esempio  marco__re__esulta.mp4 ,  marco__re__fermo.png (APNG) ,  giulia__base__saluta.gif

emote: fermo, esulta, saluta, ride, triste, arrabbiato, sorpreso, balla, corre
formati: video (mp4, mov, webm) oppure immagini animate (APNG .png, .gif, .webp)
sfondo: trasparente, verde uniforme (green screen) o bianco uniforme

Per ogni clip lo script toglie lo sfondo, la inquadra come le immagini ferme
(stessa grandezza del personaggio) e salva un WebP animato leggero in
    personaggi/<pg>/<skin>/<emote>.webp
Usato da prepara_personaggi.py (che lo chiama da solo).
"""
import os, re, subprocess, tempfile, glob
import numpy as np
from PIL import Image, ImageSequence
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'personaggi', 'originali')
EMOTE = ['fermo', 'esulta', 'saluta', 'ride', 'triste', 'arrabbiato', 'sorpreso', 'balla', 'corre']
FPS, MAX_SEC = 12, 5
LATO = 512             # quadrato "come l'immagine ferma"
TELA_CLIP = 640        # tela della clip: il quadrato sta in basso al centro, sopra e ai lati c'è spazio per salti e braccia
OFF_X, OFF_Y = (TELA_CLIP - LATO) // 2, TELA_CLIP - LATO
ALT, MARG = 990 / 1024, 14 / 1024   # come prepara_personaggi.py
VIDEO = ('.mp4', '.mov', '.webm', '.m4v', '.mkv')


def fotogrammi(path):
    """lista di immagini RGBA, circa FPS al secondo, al massimo MAX_SEC secondi"""
    ext = os.path.splitext(path)[1].lower()
    if ext in VIDEO:
        tmp = tempfile.mkdtemp()
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', path, '-t', str(MAX_SEC),
                        '-vf', f'fps={FPS},scale=-2:720', os.path.join(tmp, 'f%04d.png')], check=True)
        return [Image.open(f).convert('RGBA') for f in sorted(glob.glob(os.path.join(tmp, '*.png')))]
    im = Image.open(path)
    frames, t, prossimo = [], 0, 0
    for fr in ImageSequence.Iterator(im):
        d = fr.info.get('duration', 100) or 100
        while prossimo <= t + d and len(frames) < FPS * MAX_SEC:
            frames.append(fr.convert('RGBA')); prossimo += 1000 / FPS
        t += d
    return frames or [im.convert('RGBA')]


def colore_sfondo(fr):
    a = np.asarray(fr).astype(int)
    bordo = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    if np.median(bordo[:, 3]) < 128:
        return 'trasparente'
    r, g, b = np.median(bordo[:, 0]), np.median(bordo[:, 1]), np.median(bordo[:, 2])
    if g > r + 50 and g > b + 50:
        return 'verde'
    return 'bianco'


def togli_verde(fr):
    a = np.asarray(fr).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    verde = g - np.maximum(r, b)                 # quanto è "verde schermo"
    pieno = verde > 90
    lab, _ = ndimage.label(pieno)
    bordo = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); bordo = bordo[bordo > 0]
    sfondo = np.isin(lab, bordo)
    al = np.clip(1 - (verde - 25) / (90 - 25), 0, 1)        # bordi morbidi
    vicino = ndimage.binary_dilation(sfondo, iterations=3)
    al = np.where(sfondo, 0, np.where(vicino, al, 1))       # il verde "dentro" il personaggio resta
    g2 = np.where(vicino & (al < 1), np.minimum(g, np.maximum(r, b)), g)  # toglie l'alone verde
    out = np.dstack([r, g2, b, al * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def togli_bianco(fr):
    from prepara_personaggi import togli_sfondo
    return togli_sfondo(fr.convert('RGB'))


def prepara_clip(path, out_path):
    frames = fotogrammi(path)
    tipo = colore_sfondo(frames[0])
    if tipo == 'verde': frames = [togli_verde(f) for f in frames]
    elif tipo == 'bianco': frames = [togli_bianco(f) for f in frames]
    # misura sul PRIMO fotogramma (posa neutra): così tutte le emote hanno il personaggio grande uguale
    bb0 = frames[0].getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()
    h0 = bb0[3] - bb0[1]
    s = (ALT * LATO) / h0
    cx = (bb0[0] + bb0[2]) / 2
    piedi = bb0[3]
    out = []
    for f in frames:
        w, h = round(f.width * s), round(f.height * s)
        f2 = f.resize((w, h), Image.LANCZOS)
        tela = Image.new('RGBA', (TELA_CLIP, TELA_CLIP), (0, 0, 0, 0))
        x = round(OFF_X + LATO / 2 - cx * s)
        y = round(OFF_Y + LATO * (1 - MARG) - piedi * s)
        tela.alpha_composite(f2, (x, y)) if x >= 0 and y >= 0 else tela.paste(f2, (x, y), f2)
        out.append(tela)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    out[0].save(out_path, 'WEBP', save_all=True, append_images=out[1:], duration=round(1000 / FPS), loop=0, quality=72, method=4)
    return out[0], len(out)


def main(pers=None):
    """ritorna { (pg, skin): {emote: percorso} } e il primo fotogramma di ogni skin (per l'anteprima ferma)"""
    trovate, primi = {}, {}
    if not os.path.isdir(SRC):
        return trovate, primi
    for f in sorted(os.listdir(SRC)):
        m = re.match(r'^([a-z0-9_-]+)__([a-z0-9_-]+)__([a-z]+)\.([a-z0-9]+)$', f, re.I)
        if not m or m.group(3).lower() not in EMOTE:
            continue
        pg, skin, em = m.group(1).lower(), m.group(2).lower(), m.group(3).lower()
        dest = os.path.join(ROOT, 'personaggi', pg, skin, em + '.webp')
        src = os.path.join(SRC, f)
        if os.path.exists(dest) and os.path.getmtime(dest) > os.path.getmtime(src):
            primo = Image.open(dest).convert('RGBA'); n = getattr(Image.open(dest), 'n_frames', 1)   # già fatta
        else:
            primo, n = prepara_clip(src, dest)
        trovate.setdefault((pg, skin), {})[em] = f'personaggi/{pg}/{skin}/{em}.webp'
        if em == 'fermo' or (pg, skin) not in primi:
            primi[(pg, skin)] = primo
        kb = os.path.getsize(dest) // 1024
        print(f'🎬 {pg} / {skin} / {em}: {n} fotogrammi, {kb} KB')
    return trovate, primi


if __name__ == '__main__':
    main()
