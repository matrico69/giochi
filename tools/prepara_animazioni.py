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
# nomi alternativi (anche in inglese) -> nome dell'emote nel gioco
ALIAS = {'idle': 'fermo', 'base': 'fermo', 'cheer': 'esulta', 'happy': 'esulta', 'felice': 'esulta', 'wave': 'saluta', 'ciao': 'saluta',
         'laugh': 'ride', 'risata': 'ride', 'sad': 'triste', 'angry': 'arrabbiato', 'arrabbiata': 'arrabbiato', 'surprised': 'sorpreso',
         'sorpresa': 'sorpreso', 'dance': 'balla', 'run': 'corre'}
FPS, MAX_SEC = 10, 10
LATO = 448             # quadrato "come l'immagine ferma"
TELA_CLIP = 560        # tela della clip (1.25x): il quadrato sta in basso al centro, sopra e ai lati spazio per salti e braccia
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


def togli_verde(fr, bg=None):
    """chroma key: toglie il colore dello sfondo (preso dal bordo) in tutta l'immagine, anche tra i ricci"""
    a = np.asarray(fr).astype(np.float32)
    rgb = a[..., :3]
    if bg is None:
        bordo = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
        bg = np.median(bordo, axis=0)
    d = np.sqrt(((rgb - bg) ** 2).sum(axis=2))
    al = np.clip((d - 45) / (120 - 45), 0, 1)
    al = ndimage.grey_erosion(al, size=(2, 2)) * .35 + al * .65      # bordo un filo più stretto
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    g2 = np.where(al < 1, np.minimum(g, np.maximum(r, b) + 8), g)    # toglie l'alone verde
    out = np.dstack([r, g2, b, al * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def togli_bianco(fr):
    from prepara_personaggi import togli_sfondo
    return togli_sfondo(fr.convert('RGB'))


def prepara_clip(path, out_path):
    frames = fotogrammi(path)
    tipo = colore_sfondo(frames[0])
    if tipo == 'verde':
        a0 = np.asarray(frames[0]).astype(np.float32)[..., :3]
        bg = np.median(np.concatenate([a0[0], a0[-1], a0[:, 0], a0[:, -1]]), axis=0)
        frames = [togli_verde(f, bg) for f in frames]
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
    out[0].save(out_path, 'WEBP', save_all=True, append_images=out[1:], duration=round(1000 / FPS), loop=0, quality=70, method=5)
    return out[0], len(out)


def main(pers=None):
    """ritorna { (pg, skin): {emote: percorso} } e il primo fotogramma di ogni skin (per l'anteprima ferma)"""
    trovate, primi = {}, {}
    if not os.path.isdir(SRC):
        return trovate, primi
    for f in sorted(os.listdir(SRC)):
        m = re.match(r'^([a-z0-9_-]+)__([a-z0-9_-]+)__([a-z]+)\.([a-z0-9]+)$', f, re.I)
        if not m:
            continue
        em = ALIAS.get(m.group(3).lower(), m.group(3).lower())
        if em not in EMOTE:
            continue
        pg, skin = m.group(1).lower(), m.group(2).lower()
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
