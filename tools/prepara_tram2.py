#!/usr/bin/env python3
# ============================================================
#  🤖 ROBOT DELLE CARTE NUOVE DEL TRAM (19/12/2026)
#  Legge giochi/tram/originali2/:
#    griglia-NN.(png|jpg|webp)  → 16 carte (4×4) nell'ordine di griglie-nuove.json
#    rifai-<ts>.png + .json     → carte da rifare ({ids:[…]}), sovrascrivono
#    sfondo-N.(png|jpg|webp)    → sfondi larghi col binario
#  Scrive giochi/tram/img2/: <id>.webp, sfondo-N.webp, controllo.webp, elenco.json
#    elenco = {aggiornato, carte:{id:{w,h}}, sfondi:[{n,file,rot}], tagliate:[ids],
#              griglie:{nome:{ok:[],tagliate:[]}}, fonti:{file:md5}, controllo}
#  - sfondo: trasparenza vera, oppure magenta #FF00FF, oppure bianco/scacchi dai bordi
#  - ogni casella: tutti i pezzi del suo soggetto; TAGLIATA se tocca il bordo
#    dell'immagine o se manca → finisce in 'tagliate' (la pagina le fa rifare)
#  - stessa SCALA per tutta la griglia (mediana delle altezze → 300 px), così i
#    bambini/animali restano più piccoli degli adulti; piedi = fondo dell'immagine
#  - sfondi: trova la riga delle rotaie, taglia a 2,75:1 (forma della carta) con la
#    rotaia all'80% dell'altezza e scrive `rot` (frazione) per mettere i piedi lì
# ============================================================
import os, sys, json, glob, hashlib, re, datetime
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage

R = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'tram')
SRC = os.path.join(R, 'originali2')
OUT = os.path.join(R, 'img2')
N = 4
ALTO = 300           # altezza di un adulto
MAX_H, MAX_W = 340, 480
FORMA = 2.75         # larghezza/altezza del riquadro della carta
ROT = .80            # dove sta la rotaia nello sfondo tagliato
VERSIONE = 2         # cambiandola il robot rifà tutte le immagini (19/12: taglio più preciso)

def md5(f): return hashlib.md5(open(f, 'rb').read()).hexdigest()

def alfa(im):
    """Immagine RGBA con lo sfondo trasparente, qualunque cosa abbia fatto Gemini."""
    im = im.convert('RGBA')
    a = np.array(im)
    A = a[..., 3]
    if (A < 20).mean() > .08:          # trasparenza vera
        return a
    rgb = a[..., :3].astype(int)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mag = (r > 170) & (b > 170) & (g < 120) & (abs(r - b) < 70)
    if mag.mean() > .15:               # magenta pieno
        m = ndimage.binary_dilation(mag, iterations=1)
        a[..., 3] = np.where(m, 0, 255).astype(np.uint8)
        # via l'alone rosa sui bordi
        bordo = ndimage.binary_dilation(m, iterations=2) & ~m
        rosa = bordo & (r > g + 40) & (b > g + 40)
        a[..., 3][rosa] = 0
        return a
    # bianco o scacchiera finta: chiari e poco saturi, attaccati ai bordi
    mx, mn = rgb.max(-1), rgb.min(-1)
    chiaro = (mn > 200) & (mx - mn < 25)
    lab, n = ndimage.label(chiaro)
    bordi = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fondo = np.isin(lab, list(bordi))
    a[..., 3] = np.where(fondo, 0, 255).astype(np.uint8)
    return a

def pezzi_griglia(a):
    """→ lista di 16 voci: None (vuota) o (bbox, tagliata) per casella."""
    H, W = a.shape[:2]
    pieno = a[..., 3] > 40
    lab, n = ndimage.label(ndimage.binary_dilation(pieno, iterations=3))
    ogg = ndimage.find_objects(lab)
    cw, ch = W / N, H / N
    celle = [[] for _ in range(N * N)]
    minimo = cw * ch * .002
    for i, sl in enumerate(ogg, 1):
        if sl is None: continue
        vero = pieno[sl] & (lab[sl] == i)          # pixel veri (senza la dilatazione)
        area = vero.sum()
        if area < minimo: continue
        ys, xs = np.nonzero(vero)
        y0, y1 = sl[0].start + ys.min(), sl[0].start + ys.max() + 1
        x0, x1 = sl[1].start + xs.min(), sl[1].start + xs.max() + 1
        c = min(N - 1, int(((x0 + x1) / 2) / cw)) + N * min(N - 1, int(((y0 + y1) / 2) / ch))
        celle[c].append((x0, y0, x1, y1))
    soglia = max(3, int(cw * .03))                 # quanti pixel pieni sul bordo = soggetto tagliato
    out = []
    for c in celle:
        if not c: out.append(None); continue
        x0 = min(p[0] for p in c); y0 = min(p[1] for p in c); x1 = max(p[2] for p in c); y1 = max(p[3] for p in c)
        taglio = ((y0 <= 0 and pieno[0, x0:x1].sum() >= soglia) or (y1 >= H and pieno[H - 1, x0:x1].sum() >= soglia)
                  or (x0 <= 0 and pieno[y0:y1, 0].sum() >= soglia) or (x1 >= W and pieno[y0:y1, W - 1].sum() >= soglia))
        out.append(((x0, y0, x1, y1), bool(taglio)))
    return out

def salva_carta(a, bbox, scala, id_):
    x0, y0, x1, y1 = bbox
    pezzo = Image.fromarray(a[y0:y1, x0:x1])
    w, h = pezzo.size
    h2 = min(MAX_H, max(140, h * scala))
    w2 = w * h2 / h
    if w2 > MAX_W: h2 *= MAX_W / w2; w2 = MAX_W
    pezzo = pezzo.resize((max(1, round(w2)), max(1, round(h2))), Image.LANCZOS)
    pezzo.save(os.path.join(OUT, id_ + '.webp'), 'WEBP', quality=88, method=4)
    return {'w': pezzo.width, 'h': pezzo.height}

def fai_griglia(f, ids, el, nome):
    a = alfa(Image.open(f))
    celle = pezzi_griglia(a)
    alti = [b[0][3] - b[0][1] for b in celle if b and not b[1]]
    scala = ALTO / (np.median(alti) if alti else a.shape[0] / N * .8)
    ok, cut = [], []
    for k, id_ in enumerate(ids):
        b = celle[k] if k < len(celle) else None
        if not b or b[1]:
            cut.append(id_); el['carte'].pop(id_, None)
            continue
        el['carte'][id_] = salva_carta(a, b[0], scala, id_)
        ok.append(id_)
    el['griglie'][nome] = {'ok': ok, 'tagliate': cut}
    return ok, cut

def riga_rotaie(g):
    """riga (y) dove sono le rotaie: le righe orizzontali più forti nella parte bassa."""
    H = g.shape[0]
    dy = np.abs(np.diff(g.astype(float), axis=0)).mean(1)
    dy = ndimage.uniform_filter1d(dy, max(3, H // 120))
    lo, hi = int(H * .40), int(H * .97)
    return lo + int(np.argmax(dy[lo:hi]))

def fai_sfondo(f, n, el):
    im = Image.open(f).convert('RGB')
    W, H = im.size
    y = riga_rotaie(np.array(im.convert('L')))
    if W / H >= FORMA:                  # più largo del riquadro: taglio ai lati
        wc = int(H * FORMA); x0 = (W - wc) // 2
        box, rot = (x0, 0, x0 + wc, H), y / H
    else:                               # più alto: taglio sopra/sotto con la rotaia all'80%
        hc = int(W / FORMA)
        top = min(max(0, int(y - ROT * hc)), H - hc)
        box, rot = (0, top, W, top + hc), (y - top) / hc
    im = im.crop(box).resize((1100, round(1100 / FORMA)), Image.LANCZOS)
    nome = f'sfondo-{n}.webp'
    im.save(os.path.join(OUT, nome), 'WEBP', quality=84, method=4)
    el['sfondi'] = [s for s in el['sfondi'] if s['n'] != n] + [{'n': n, 'file': nome, 'rot': round(rot, 3)}]
    el['sfondi'].sort(key=lambda s: s['n'])

def font(sz):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

def controllo(el, nomi):
    """foglio con tutte le carte pronte già sui binari (+ quelle da rifare in rosso)."""
    TW, TH, TXT, COL = 330, 120, 30, 5
    ids = list(el['carte'].keys()) + [i for i in el['tagliate'] if i not in el['carte']]
    if not ids: return
    righe = (len(ids) + COL - 1) // COL
    foglio = Image.new('RGB', (COL * (TW + 10) + 10, righe * (TH + TXT + 10) + 10), (42, 36, 51))
    sfondi = [(Image.open(os.path.join(OUT, s['file'])).convert('RGB').resize((TW, TH)), s['rot']) for s in el['sfondi']]
    d = ImageDraw.Draw(foglio); fn = font(13)
    for k, id_ in enumerate(ids):
        x = 10 + (k % COL) * (TW + 10); y = 10 + (k // COL) * (TH + TXT + 10)
        testo = nomi.get(id_, id_)
        if sfondi:
            bg, rot = sfondi[len(testo) % len(sfondi)]
            foglio.paste(bg, (x, y))
        else:
            rot = .8; d.rectangle([x, y, x + TW, y + TH], fill=(200, 220, 240))
        if id_ in el['carte']:
            p = Image.open(os.path.join(OUT, id_ + '.webp')).convert('RGBA')
            s = (TH * .78) / ALTO
            p = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))))
            piedi = y + round(TH * rot) + 3
            ombra = Image.new('RGBA', (p.width, 10), (0, 0, 0, 0)); ImageDraw.Draw(ombra).ellipse([p.width * .15, 0, p.width * .85, 9], fill=(0, 0, 0, 70))
            foglio.paste(ombra, (x + (TW - p.width) // 2, piedi - 5), ombra)
            foglio.paste(p, (x + (TW - p.width) // 2, piedi - p.height), p)
            d.rectangle([x, y + TH, x + TW, y + TH + TXT], fill=(255, 248, 236))
            col = (42, 36, 51)
        else:
            d.rectangle([x, y, x + TW, y + TH + TXT], outline=(230, 60, 60), width=5)
            d.text((x + TW // 2, y + TH // 2), 'DA RIFARE', fill=(230, 60, 60), font=font(22), anchor='mm')
            d.rectangle([x, y + TH, x + TW, y + TH + TXT], fill=(253, 227, 227)); col = (142, 42, 42)
        t = testo if len(testo) <= 46 else testo[:44] + '…'
        d.text((x + 6, y + TH + 8), t, fill=col, font=fn)
    foglio.save(os.path.join(OUT, 'controllo.webp'), 'WEBP', quality=80, method=4)
    el['controllo'] = 'controllo.webp'

def main():
    os.makedirs(OUT, exist_ok=True)
    G = json.load(open(os.path.join(R, 'griglie-nuove.json')))
    nomi = {**{i: t for g in G['griglie'] for i, t in zip(g['ids'], g['nomi'])}}
    dove = os.path.join(OUT, 'elenco.json')
    el = json.load(open(dove)) if os.path.exists(dove) else {}
    for k, v in (('carte', {}), ('sfondi', []), ('tagliate', []), ('griglie', {}), ('fonti', {}), ('lati', {})):
        el.setdefault(k, v)
    if el.get('versione') != VERSIONE:
        el['fonti'] = {}; el['versione'] = VERSIONE
    tutti = sorted(glob.glob(os.path.join(SRC, '*.*')))
    cambiati = 0
    for f in tutti:
        base = os.path.basename(f)
        nome, ext = os.path.splitext(base)
        if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'): continue
        h = md5(f)
        if el['fonti'].get(base) == h: continue
        try: el['lati'][nome] = min(Image.open(f).size)   # la pagina avvisa se è la miniatura (512)
        except Exception: pass
        try:
            m = re.match(r'griglia-(\d+)$', nome)
            if m:
                g = next((g for g in G['griglie'] if g['n'] == int(m.group(1))), None)
                if not g: print('griglia sconosciuta', base); continue
                ok, cut = fai_griglia(f, g['ids'], el, nome)
                print(f'{base}: {len(ok)} ok, {len(cut)} da rifare')
            elif nome.startswith('rifai-'):
                meta = os.path.join(SRC, nome + '.json')
                if not os.path.exists(meta): print('manca', meta); continue
                ok, cut = fai_griglia(f, json.load(open(meta))['ids'], el, nome)
                print(f'{base}: {len(ok)} rifatte, {len(cut)} ancora da rifare')
            elif (m := re.match(r'sfondo-(\d+)$', nome)):
                fai_sfondo(f, int(m.group(1)), el); print(base, 'sfondo ok')
            else: continue
            el['fonti'][base] = h; cambiati += 1
        except Exception as e:
            print('ERRORE', base, e)
    # da rifare = carte di griglie fatte che non sono pronte
    fatte = {i for g in el['griglie'].values() for i in g['ok'] + g['tagliate']}
    el['tagliate'] = [i for g in G['griglie'] for i in g['ids'] if i in fatte and i not in el['carte']]
    if cambiati or '--controllo' in sys.argv:
        controllo(el, nomi)
        el['aggiornato'] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
        json.dump(el, open(dove, 'w'), ensure_ascii=False, indent=1)
    print(len(el['carte']), 'carte pronte,', len(el['tagliate']), 'da rifare,', len(el['sfondi']), 'sfondi')

if __name__ == '__main__':
    main()
