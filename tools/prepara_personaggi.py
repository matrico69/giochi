#!/usr/bin/env python3
"""
Prepara i personaggi per il gioco.

Metti le immagini in  personaggi/originali/  con il nome  <personaggio>__<skin>.png
(o .jpg/.webp), per esempio:  marco__re.png,  marco__casual.png,  giulia__base.png

Lo script, per ogni immagine:
  1. toglie lo sfondo bianco (se non è già trasparente)
  2. ritaglia e centra il personaggio su una tela 1024x1024, piedi in basso
  3. trova la faccia (per il mezzo busto nel cerchio)
  4. salva  personaggi/<personaggio>/<skin>.webp
e scrive  personaggi/personaggi.json  (l'elenco che legge il gioco).

Emote speciale della skin: "speciale" in regolazioni.json (vedi js/emote.js).

Regolazioni a mano (facoltative) in  personaggi/regolazioni.json , per esempio:
  { "marco": { "nome": "Marco" }, "marco__re": { "skin": "Il Re", "faccia": [512, 330, 170] } }
  faccia = [x, y, raggio] del cerchio del mezzo busto, in pixel sulla tela 1024.

Uso:  python3 tools/prepara_personaggi.py
"""
import hashlib, json, os, re
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'personaggi', 'originali')
OUT = os.path.join(ROOT, 'personaggi')
TELA, ALTEZZA, MARGINE = 1024, 990, 14
# cerchio del mezzo busto per tutti: centro (x, y) e raggio, in pixel sulla tela 1024
BUSTO = {'x': 506, 'y': 275, 'r': 245}


def togli_sfondo(im):
    im = im.convert('RGBA')
    a = np.asarray(im).astype(np.float32)
    rgb, alpha = a[..., :3], a[..., 3]
    if alpha.min() < 250:            # già trasparente: niente da fare
        return im
    w = rgb.min(axis=2)              # "quanto è bianco"
    chiaro = w > 232
    lab, _ = ndimage.label(chiaro)
    bordo = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bordo = bordo[bordo > 0]
    sfondo = np.isin(lab, bordo)
    # bordo morbido: i pixel chiari vicino allo sfondo diventano semitrasparenti
    vicino = ndimage.binary_dilation(sfondo, iterations=2) & ~sfondo
    al = np.where(sfondo, 0.0, 1.0)
    t = np.clip((255 - w) / (255 - 150), 0, 1)
    al = np.where(vicino, np.minimum(al, t), al)
    # toglie l'alone bianco dai pixel semitrasparenti
    keep = al[..., None]
    rgb2 = np.where(keep > 0.02, (rgb - (1 - keep) * 255) / np.maximum(keep, 0.02), rgb)
    out = np.dstack([np.clip(rgb2, 0, 255), al * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def inquadra(im, lato_originale):
    """Stessa scala per tutti: la tela originale (lato più lungo) diventa 1024.
    Così personaggi disegnati grandi uguali restano grandi uguali (una corona
    non rimpicciolisce il personaggio). Piedi in basso, centrato in orizzontale."""
    bbox = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    im = im.crop(bbox)
    s = TELA / lato_originale
    # se non ci sta (immagine ritagliata stretta), rimpicciolisce quanto basta
    s = min(s, ALTEZZA / im.height, (TELA - 2 * MARGINE) / im.width)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    tela = Image.new('RGBA', (TELA, TELA), (0, 0, 0, 0))
    tela.alpha_composite(im, ((TELA - im.width) // 2, TELA - MARGINE - im.height))
    return tela


def trova_faccia(im):
    a = np.asarray(im).astype(np.int32)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    ys = np.where(al.max(axis=1) > 20)[0]
    top, bot = ys.min(), ys.max()
    lim = int(top + (bot - top) * 0.48)
    pelle = (al > 200) & (r > 150) & (r > g + 12) & (g > b + 5) & (r - b > 40) & (r - b < 140)
    pelle[lim:] = False
    lab, n = ndimage.label(pelle)
    if n:
        sizes = ndimage.sum(pelle, lab, range(1, n + 1))
        pelle = lab == (int(np.argmax(sizes)) + 1)
    yy, xx = np.nonzero(pelle)
    if len(xx) < 500:  # non trovata: stima
        cx, cy, w = TELA // 2, int(top + (bot - top) * .27), (bot - top) * .3
    else:
        cx, cy = int(xx.mean()), int(yy.mean())
        w = np.percentile(xx, 97) - np.percentile(xx, 3)
    return [int(cx), int(cy), int(w * 0.95)]


def main():
    regol = {}
    rp = os.path.join(OUT, 'regolazioni.json')
    if os.path.exists(rp):
        regol = json.load(open(rp, encoding='utf-8'))
    pers = {}
    os.makedirs(SRC, exist_ok=True)
    files = [f for f in os.listdir(SRC) if re.search(r'\.(png|jpe?g|webp)$', f, re.I) and os.path.splitext(f)[0].count('__') <= 1]
    # per ogni personaggio la skin "base" per prima, poi le altre in ordine alfabetico
    def ordine(f):
        pg, _, sk = os.path.splitext(f)[0].lower().partition('__')
        return (pg, sk.strip() not in ('', 'base'), sk)
    # stesso personaggio+skin caricato due volte (es. chiara__base.png e chiara__base.PNG):
    # vince il file caricato per ultimo su GitHub (o il più recente sul disco)
    import subprocess
    def quando(f):
        try:
            t = subprocess.run(['git', 'log', '-1', '--format=%ct', '--', os.path.join(SRC, f)], capture_output=True, text=True).stdout.strip()
            if t: return (int(t), os.path.getmtime(os.path.join(SRC, f)))
        except Exception: pass
        return (0, os.path.getmtime(os.path.join(SRC, f)))
    chiave = lambda f: re.sub(r'[^a-z0-9_-]', '', os.path.splitext(f)[0].lower())
    scelti = {}
    for f in files:
        k = chiave(f)
        if k in scelti:
            vecchio, nuovo = sorted([scelti[k], f], key=quando)
            print(f'⚠️  doppione per {k}: uso {nuovo}, ignoro {vecchio}')
            scelti[k] = nuovo
        else: scelti[k] = f
    files = list(scelti.values())
    files.sort(key=ordine)
    # via le cartelle dei personaggi che non hanno più l'originale
    import shutil
    tenere = {re.sub(r'[^a-z0-9_-]', '', os.path.splitext(f)[0].lower().partition('__')[0]) for f in files}
    for d in os.listdir(OUT):
        if os.path.isdir(os.path.join(OUT, d)) and d != 'originali' and d not in tenere:
            shutil.rmtree(os.path.join(OUT, d))
    for f in files:
        base = os.path.splitext(f)[0].lower()
        pg, _, skin = base.partition('__')
        skin = skin or 'base'
        pg = re.sub(r'[^a-z0-9_-]', '', pg); skin = re.sub(r'[^a-z0-9_-]', '', skin)
        orig = Image.open(os.path.join(SRC, f))
        im = inquadra(togli_sfondo(orig), max(orig.size))
        os.makedirs(os.path.join(OUT, pg), exist_ok=True)
        dest = os.path.join(OUT, pg, skin + '.webp')
        im.save(dest, 'WEBP', quality=92, method=6)
        r = regol.get(f'{pg}__{skin}', {})
        p = pers.setdefault(pg, {'nome': regol.get(pg, {}).get('nome', pg.replace('_', ' ').title()), 'skin': {}})
        # v = impronta del file: cambia solo se cambia l'immagine → telefoni e TV la tengono in cache finché non cambia
        v = hashlib.md5(open(dest, 'rb').read()).hexdigest()[:8]
        p['skin'][skin] = {'nome': r.get('skin', skin.replace('_', ' ').title()), 'img': f'personaggi/{pg}/{skin}.webp', 'v': v}
        # box = rettangolo del personaggio sulla tela (serve a ritagliarlo, es. nelle carte del Tram)
        p['skin'][skin]['box'] = list(im.convert('RGBA').split()[-1].point(lambda a: 255 if a > 40 else 0).getbbox() or (0, 0, TELA, TELA))
        if r.get('faccia'):
            p['skin'][skin]['faccia'] = r['faccia']   # cerchio su misura solo se lo chiedi
        if r.get('speciale'):
            p['skin'][skin]['speciale'] = r['speciale']   # emote speciale (vedi js/emote.js)
        print(f'✓ {pg} / {skin}  rilevata faccia={trova_faccia(im)}')
    # cerchio del mezzo busto, UGUALE PER TUTTI: si sceglie con busto.html
    busto = regol.get('_busto', BUSTO)
    # emote fusione tra due skin (si scelgono con studio.html)
    fusioni = regol.get('_fusioni', [])
    if isinstance(fusioni, dict): fusioni = list(fusioni.values())   # (busto.html vecchio la scriveva come oggetto)
    emote = regol.get('_emote', {})   # nomi/emoji delle emote di tutti (studio.html)
    json.dump({'tela': TELA, 'busto': busto, 'personaggi': pers, 'fusioni': fusioni, 'emote': emote}, open(os.path.join(OUT, 'personaggi.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(files)} immagini, {len(pers)} personaggi')


if __name__ == '__main__':
    main()
