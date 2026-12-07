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

Regolazioni a mano (facoltative) in  personaggi/regolazioni.json , per esempio:
  { "marco": { "nome": "Marco" }, "marco__re": { "skin": "Il Re", "faccia": [512, 330, 170] } }
  faccia = [x, y, raggio] del cerchio del mezzo busto, in pixel sulla tela 1024.

Uso:  python3 tools/prepara_personaggi.py
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'personaggi', 'originali')
OUT = os.path.join(ROOT, 'personaggi')
TELA, ALTEZZA, MARGINE = 1024, 990, 14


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


def inquadra(im):
    bbox = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    im = im.crop(bbox)
    s = min(ALTEZZA / im.height, (TELA - 2 * MARGINE) / im.width)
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
    files = sorted(f for f in os.listdir(SRC) if re.search(r'\.(png|jpe?g|webp)$', f, re.I) and os.path.splitext(f)[0].count('__') <= 1)
    for f in files:
        base = os.path.splitext(f)[0].lower()
        pg, _, skin = base.partition('__')
        skin = skin or 'base'
        pg = re.sub(r'[^a-z0-9_-]', '', pg); skin = re.sub(r'[^a-z0-9_-]', '', skin)
        im = inquadra(togli_sfondo(Image.open(os.path.join(SRC, f))))
        os.makedirs(os.path.join(OUT, pg), exist_ok=True)
        dest = os.path.join(OUT, pg, skin + '.webp')
        im.save(dest, 'WEBP', quality=92, method=6)
        r = regol.get(f'{pg}__{skin}', {})
        faccia = r.get('faccia') or trova_faccia(im)
        p = pers.setdefault(pg, {'nome': regol.get(pg, {}).get('nome', pg.replace('_', ' ').title()), 'skin': {}})
        p['skin'][skin] = {'nome': r.get('skin', skin.replace('_', ' ').title()), 'img': f'personaggi/{pg}/{skin}.webp', 'faccia': faccia}
        print(f'✓ {pg} / {skin}  faccia={faccia}')
    # animazioni (una clip per emote): vedi tools/prepara_animazioni.py
    import prepara_animazioni as PA
    clip, primi = PA.main()
    for (pg, skin), anim in clip.items():
        r = regol.get(f'{pg}__{skin}', {})
        p = pers.setdefault(pg, {'nome': regol.get(pg, {}).get('nome', pg.replace('_', ' ').title()), 'skin': {}})
        entry = p['skin'].get(skin)
        if not entry:
            # nessuna immagine ferma: la ricavo dal primo fotogramma della clip
            q = primi[(pg, skin)].crop((PA.OFF_X, PA.OFF_Y, PA.OFF_X + PA.LATO, PA.OFF_Y + PA.LATO)).resize((TELA, TELA), Image.LANCZOS)
            os.makedirs(os.path.join(OUT, pg), exist_ok=True)
            q.save(os.path.join(OUT, pg, skin + '.webp'), 'WEBP', quality=92, method=6)
            entry = p['skin'][skin] = {'nome': r.get('skin', skin.replace('_', ' ').title()), 'img': f'personaggi/{pg}/{skin}.webp', 'faccia': r.get('faccia') or trova_faccia(q)}
        entry['anim'] = anim
        print(f'✓ {pg} / {skin}  animazioni: {", ".join(anim)}')

    # pupazzi animabili (fogli dei pezzi): vedi tools/prepara_pupazzo.py
    import prepara_pupazzo
    prepara_pupazzo.main()
    for pg in sorted(os.listdir(OUT)):
        d = os.path.join(OUT, pg)
        if not os.path.isdir(d) or pg == 'originali':
            continue
        for f in sorted(os.listdir(d)):
            if not f.endswith('.rig.json'):
                continue
            skin = f[:-len('.rig.json')]
            r = regol.get(f'{pg}__{skin}', {})
            p = pers.setdefault(pg, {'nome': regol.get(pg, {}).get('nome', pg.replace('_', ' ').title()), 'skin': {}})
            entry = p['skin'].setdefault(skin, {'nome': r.get('skin', skin.replace('_', ' ').title()), 'img': f'personaggi/{pg}/{skin}.webp'})
            entry['faccia'] = r.get('faccia') or trova_faccia(Image.open(os.path.join(d, skin + '.webp')))
            entry['rig'] = json.load(open(os.path.join(d, f)))
            print(f'✓ {pg} / {skin}  animato')
    json.dump({'tela': TELA, 'personaggi': pers}, open(os.path.join(OUT, 'personaggi.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(files)} immagini, {len(pers)} personaggi')


if __name__ == '__main__':
    main()
