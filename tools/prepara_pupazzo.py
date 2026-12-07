#!/usr/bin/env python3
"""
Trasforma un "foglio dei pezzi" (testa, corpo senza braccia, 2 braccia,
occhi chiusi, bocca aperta, bocca triste) in un pupazzo animabile.

Metti il foglio in  personaggi/originali/  con il nome  <personaggio>__<skin>__pezzi.png
(per esempio  amica__base__pezzi.jpg ). Va bene lo sfondo bianco.

Lo script:
  1. trova i pezzi separati e li riconosce (testa+corpo, braccia, occhi, bocche)
  2. stacca la testa dal corpo al collo e attacca le braccia alle spalle
  3. mette occhi chiusi e bocche sulla faccia
  4. salva  personaggi/<pg>/<skin>.webp  (personaggio intero, per le anteprime)
     e i pezzi in  personaggi/<pg>/<skin>/  +  personaggi/<pg>/<skin>.rig.json
Il gioco li anima: respiro, sbattere le palpebre, testa che si muove, braccia
che salutano/esultano, bocche per le emote.

Se qualcosa è un po' storto, correggi a mano in  personaggi/originali/<pg>__<skin>__pezzi.json:
  { "occhi": [cx, cy, scala], "boccaAperta": [cx, cy, scala], "boccaTriste": [cx, cy, scala],
    "braccioSx": [x, y], "braccioDx": [x, y], "collo": y }
(coordinate in pixel sul foglio originale)
"""
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import ConvexHull

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prepara_personaggi import togli_sfondo, TELA, ALTEZZA, MARGINE  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def pezzi_del_foglio(S):
    A = np.asarray(S)
    a = A[..., 3] > 20
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=3))
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        area = int(((lab[sl] == i + 1) & a[sl]).sum())
        if area < 800:
            continue
        out.append({'id': i + 1, 'x0': sl[1].start, 'x1': sl[1].stop, 'y0': sl[0].start, 'y1': sl[0].stop, 'area': area})
    return A, lab, out


def ritaglia(A, lab, cid, ymin=None, ymax=None):
    m = (lab == cid) & (A[..., 3] > 0)
    if ymin is not None: m[:ymin] = False
    if ymax is not None: m[ymax:] = False
    out = A.copy(); out[..., 3] = np.where(m, A[..., 3], 0)
    img = Image.fromarray(out, 'RGBA'); bb = img.getbbox()
    return img.crop(bb), bb


def morbido(img, feather=5):
    al = np.asarray(img)[..., 3].astype(float)
    m = ndimage.binary_erosion(al > 0, iterations=feather).astype(float)
    m = ndimage.gaussian_filter(m, feather / 1.5)
    arr = np.asarray(img).copy(); arr[..., 3] = (np.minimum(al / 255, m) * 255).astype(np.uint8)
    return Image.fromarray(arr, 'RGBA')


def costruisci(path, override):
    S = togli_sfondo(Image.open(path))
    A, lab, comps = pezzi_del_foglio(S)
    comps.sort(key=lambda c: -c['area'])
    grande = comps[0]
    resto = comps[1:]
    braccia = sorted([c for c in resto if (c['y1'] - c['y0']) > 1.5 * (c['x1'] - c['x0'])], key=lambda c: c['x0'])[:2]
    piatti = [c for c in resto if c not in braccia]
    occhi = max(piatti, key=lambda c: (c['x1'] - c['x0']) * ((c['x1'] - c['x0']) > 1.4 * (c['y1'] - c['y0'])))
    bocche = sorted([c for c in piatti if c is not occhi], key=lambda c: c['y0'])[:2]
    if len(braccia) < 2 or len(bocche) < 1:
        raise SystemExit(f'{path}: non trovo tutti i pezzi (braccia {len(braccia)}, bocche {len(bocche)})')

    # collo = riga più stretta nella fascia centrale del pezzo grande
    a = A[..., 3] > 20
    sub = (lab == grande['id']) & a
    y0, y1 = grande['y0'], grande['y1']
    righe = range(int(y0 + (y1 - y0) * .3), int(y0 + (y1 - y0) * .62))
    collo = override.get('collo') or min(righe, key=lambda y: sub[y].sum() if sub[y].any() else 1e9)
    testa, tb = ritaglia(A, lab, grande['id'], ymax=collo)
    corpo, cb = ritaglia(A, lab, grande['id'], ymin=collo)

    # braccia: il primo del foglio è il braccio SINISTRO del personaggio = a destra per chi guarda
    def orienta(img, verso_sinistra):
        al = np.asarray(img)[..., 3] > 20
        ys, xs = np.nonzero(al)
        top = xs[ys < ys.min() + 20].mean(); bot = xs[ys > ys.max() - 20].mean()
        va_a_sinistra = bot < top
        return img if va_a_sinistra == verso_sinistra else img.transpose(Image.FLIP_LEFT_RIGHT)
    bDx, _ = ritaglia(A, lab, braccia[0]['id']); bDx = orienta(bDx, False)   # a destra di chi guarda
    bSx, _ = ritaglia(A, lab, braccia[1]['id']); bSx = orienta(bSx, True)    # a sinistra di chi guarda

    # spalle: bordi del corpo poco sotto il collo
    cal = np.asarray(corpo)[..., 3] > 20
    ry = min(30, cal.shape[0] - 1)
    xs = np.nonzero(cal[ry])[0]
    sx_x, dx_x = cb[0] + xs[0], cb[0] + xs[-1]
    spalla_y = cb[1] + 25
    pSx = override.get('braccioSx') or [int(sx_x + bSx.width * .1), spalla_y]
    pDx = override.get('braccioDx') or [int(dx_x - bDx.width * .1), spalla_y]

    # faccia: contorno della pelle della testa
    H = np.asarray(testa).astype(int)
    r, g, b, al = H[..., 0], H[..., 1], H[..., 2], H[..., 3]
    pelle = (al > 200) & (r > 160) & (r > g + 15) & (g > b) & (r - b > 40)
    l2, n2 = ndimage.label(pelle)
    pelle = l2 == (int(np.argmax(ndimage.sum(pelle, l2, range(1, n2 + 1)))) + 1)
    yy, xx = np.nonzero(pelle); pts = np.c_[xx, yy]; hull = ConvexHull(pts)
    hm = Image.new('L', testa.size, 0); ImageDraw.Draw(hm).polygon([tuple(pts[i]) for i in hull.vertices], fill=255)
    faccia = ndimage.binary_erosion(np.asarray(hm) > 0, iterations=4)
    FACE = Image.fromarray((ndimage.gaussian_filter(faccia.astype(float), 1.5) * 255).astype(np.uint8), 'L')
    fy, fx = np.nonzero(faccia)
    f_cx, f_w, f_top, f_h = fx.mean(), fx.max() - fx.min(), fy.min(), fy.max() - fy.min()
    # occhi aperti = bianco dentro la faccia
    bianco = faccia & (r > 230) & (g > 230) & (b > 230)
    if bianco.sum() > 50:
        ey, ex = np.nonzero(bianco); e_cx, e_cy, e_w = ex.mean(), ey.mean(), ex.max() - ex.min()
    else:
        e_cx, e_cy, e_w = f_cx, f_top + f_h * .4, f_w * .7

    occhiImg, _ = ritaglia(A, lab, occhi['id'])
    bocca1, _ = ritaglia(A, lab, bocche[0]['id'])
    bocca2 = ritaglia(A, lab, bocche[1]['id'])[0] if len(bocche) > 1 else None
    # la toppa degli occhi tiene solo la parte alta (sopracciglia + occhi), non guance e naso
    occhiImg = occhiImg.crop((0, 0, occhiImg.width, round(occhiImg.height * override.get('tagliaOcchi', .72))))
    occhiImg, bocca1 = morbido(occhiImg), morbido(bocca1)
    if bocca2: bocca2 = morbido(bocca2)

    def toppa(img, cx, cy, scala):
        img = img.resize((max(1, round(img.width * scala)), max(1, round(img.height * scala))), Image.LANCZOS)
        x, y = round(cx - img.width / 2), round(cy - img.height / 2)
        m = Image.new('L', img.size, 0); m.paste(FACE, (tb[0] - x, tb[1] - y))
        arr = np.asarray(img).copy(); arr[..., 3] = np.minimum(arr[..., 3], np.asarray(m)).astype(np.uint8)
        return Image.fromarray(arr, 'RGBA'), x, y

    sc_occhi = (e_w * 1.18) / occhiImg.width
    oc = override.get('occhi') or [tb[0] + e_cx, tb[1] + e_cy - occhiImg.height * sc_occhi * .06, sc_occhi]
    sc_bocca = (f_w * .34) / bocca1.width
    ba = override.get('boccaAperta') or [tb[0] + e_cx, tb[1] + e_cy + f_h * .29, sc_bocca]
    bt = override.get('boccaTriste') or [ba[0], ba[1] - 2, ba[2]]

    pezzi = {
        'corpo': (corpo, cb[0], cb[1]),
        'testa': (testa, tb[0], tb[1]),
        'braccioSx': (bSx, int(pSx[0] - bSx.width / 2), pSx[1] - 14),
        'braccioDx': (bDx, int(pDx[0] - bDx.width / 2), pDx[1] - 14),
        'occhiChiusi': toppa(occhiImg, *oc),
        'boccaAperta': toppa(bocca1, *ba),
    }
    if bocca2: pezzi['boccaTriste'] = toppa(bocca2, *bt)
    perni = {'testa': [tb[0] + testa.width / 2, collo], 'braccioSx': [pSx[0], pSx[1]], 'braccioDx': [pDx[0], pDx[1]]}
    return S, pezzi, perni


def esporta(pg, skin, S, pezzi, perni):
    # composizione intera -> inquadratura sulla tela come gli altri personaggi
    tutto = Image.new('RGBA', S.size, (0, 0, 0, 0))
    for k in ['corpo', 'testa', 'braccioSx', 'braccioDx']:
        img, x, y = pezzi[k]; tutto.alpha_composite(img, (x, y))
    bb = tutto.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    w, h = bb[2] - bb[0], bb[3] - bb[1]
    s = min(ALTEZZA / h, (TELA - 2 * MARGINE) / w)
    ox = (TELA - w * s) / 2 - bb[0] * s
    oy = TELA - MARGINE - h * s - bb[1] * s
    T = lambda x, y: [round(x * s + ox, 1), round(y * s + oy, 1)]

    cart = os.path.join(ROOT, 'personaggi', pg, skin)
    os.makedirs(cart, exist_ok=True)
    rig = {'parti': {}, 'perni': {k: T(*v) for k, v in perni.items()}}
    for k, (img, x, y) in pezzi.items():
        im2 = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
        im2.save(os.path.join(cart, k + '.webp'), 'WEBP', quality=92, method=6)
        px, py = T(x, y)
        rig['parti'][k] = {'img': f'personaggi/{pg}/{skin}/{k}.webp', 'x': px, 'y': py, 'w': im2.width, 'h': im2.height}
    tela = Image.new('RGBA', (TELA, TELA), (0, 0, 0, 0))
    full = tutto.crop(bb).resize((round(w * s), round(h * s)), Image.LANCZOS)
    tela.alpha_composite(full, (round(bb[0] * s + ox), round(bb[1] * s + oy)))
    tela.save(os.path.join(ROOT, 'personaggi', pg, skin + '.webp'), 'WEBP', quality=92, method=6)
    json.dump(rig, open(os.path.join(ROOT, 'personaggi', pg, skin + '.rig.json'), 'w'), indent=1)
    return tela


def main():
    src = os.path.join(ROOT, 'personaggi', 'originali')
    for f in sorted(os.listdir(src)):
        m = re.match(r'^([a-z0-9_-]+)__([a-z0-9_-]+)__pezzi\.(png|jpe?g|webp)$', f, re.I)
        if not m:
            continue
        pg, skin = m.group(1).lower(), m.group(2).lower()
        op = os.path.join(src, f'{pg}__{skin}__pezzi.json')
        override = json.load(open(op)) if os.path.exists(op) else {}
        S, pezzi, perni = costruisci(os.path.join(src, f), override)
        esporta(pg, skin, S, pezzi, perni)
        print(f'🧩 pupazzo {pg} / {skin}: {", ".join(pezzi)}')


if __name__ == '__main__':
    main()
