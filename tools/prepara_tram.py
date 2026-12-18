# Robot del Trauma del Tram: ritaglia le griglie fatte con Gemini.
#  giochi/tram/originali/griglia-NN.png  → 9 personaggi (ordine in giochi/tram/griglie.json)
#                                          → giochi/tram/img/<id>.webp (sfondo trasparente)
#  giochi/tram/originali/sfondo-N.png    → giochi/tram/img/sfondo-N.webp
#  poi scrive giochi/tram/img/elenco.json {carte:[…], sfondi:n} che il gioco legge.
import glob, json, os, re
import numpy as np
from PIL import Image
from scipy import ndimage

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = f'{R}/giochi/tram'
OUT = f'{DIR}/img'
os.makedirs(OUT, exist_ok=True)
GRIGLIE = json.load(open(f'{DIR}/griglie.json'))['griglie']
H = 320  # altezza massima di un personaggio

def trasparente(im):
    """Toglie il bianco attaccato ai bordi (il bianco dentro al personaggio resta).
    Se l'immagine ha già lo sfondo trasparente (Gemini a volte lo fa) usa quello."""
    if im.mode == 'RGBA' and np.asarray(im)[..., 3].min() < 10:
        box = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
        return im.crop(box) if box else im
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    bianco = (a.min(axis=2) > 228) & (a.max(axis=2) - a.min(axis=2) < 22)
    lab, _ = ndimage.label(bianco)
    bordo = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fondo = np.isin(lab, list(bordo))
    fondo = ndimage.binary_erosion(fondo, iterations=1)       # un pixel di margine
    alpha = np.where(fondo, 0, 255).astype(np.uint8)
    alpha = np.asarray(Image.fromarray(alpha).filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(.8)))
    rgba = np.dstack([a.astype(np.uint8), alpha])
    out = Image.fromarray(rgba, 'RGBA')
    box = out.getbbox()
    return out.crop(box) if box else out

def pezzi(im, n):
    """Trova i personaggi come macchie non bianche; se non tornano i conti, taglia a griglia 3×3."""
    if im.mode == 'RGBA' and np.asarray(im)[..., 3].min() < 10:
        pieno = np.asarray(im)[..., 3] > 20
    else:
        a = np.asarray(im.convert('RGB')).astype(np.int16)
        pieno = ~((a.min(axis=2) > 228) & (a.max(axis=2) - a.min(axis=2) < 22))
    S = 4  # le macchie si cercano su una copia 4 volte più piccola (molto più veloce)
    pieno = ndimage.binary_dilation(pieno[::S, ::S], iterations=max(2, im.width // 480))
    lab, k = ndimage.label(pieno)
    boxes = [(slice(a.start * S, min(im.height, a.stop * S)), slice(b.start * S, min(im.width, b.stop * S))) for a, b in ndimage.find_objects(lab)]
    aree = sorted(((s[0].stop - s[0].start) * (s[1].stop - s[1].start), s) for s in boxes)
    grandi = [s for ar, s in aree if ar > im.width * im.height / 200]
    if len(grandi) == n:
        # righe: ordina per centro y, poi a gruppi di 3 per x
        grandi.sort(key=lambda s: (s[0].start + s[0].stop) / 2)
        righe = [sorted(grandi[i:i + 3], key=lambda s: s[1].start) for i in range(0, n, 3)]
        return [im.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)) for r in righe for s in r], 'macchie'
    w, h = im.width / 3, im.height / 3
    return [im.crop((int(c * w), int(r * h), int((c + 1) * w), int((r + 1) * h))) for r in range(3) for c in range(3)][:n], 'griglia'

fatti = 0
for f in sorted(glob.glob(f'{DIR}/originali/griglia-*')):
    m = re.search(r'griglia-(\d+)', f)
    g = int(m.group(1)) - 1
    if not 0 <= g < len(GRIGLIE):
        print('griglia sconosciuta', f); continue
    ids = GRIGLIE[g]
    im = Image.open(f)
    im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
    pz, come = pezzi(im, len(ids))
    print(os.path.basename(f), come, len(pz))
    for cid, p in zip(ids, pz):
        t = trasparente(p)
        if t.height > H: t = t.resize((max(1, round(t.width * H / t.height)), H), Image.LANCZOS)
        t.save(f'{OUT}/{cid}.webp', quality=88, method=4)
        fatti += 1
sfondi = 0
for f in sorted(glob.glob(f'{DIR}/originali/sfondo-*')):
    m = re.search(r'sfondo-(\d+)', f)
    n = int(m.group(1))
    im = Image.open(f).convert('RGB')
    # 4:3 tagliato al centro, 640×480
    w, h = im.size
    if w / h > 4 / 3: nw = int(h * 4 / 3); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else: nh = int(w * 3 / 4); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im.resize((640, 480), Image.LANCZOS).save(f'{OUT}/sfondo-{n}.webp', quality=85, method=6)
    sfondi = max(sfondi, n)
carte = sorted(os.path.splitext(os.path.basename(x))[0] for x in glob.glob(f'{OUT}/*.webp') if not os.path.basename(x).startswith('sfondo-'))
json.dump({'carte': carte, 'sfondi': sfondi}, open(f'{OUT}/elenco.json', 'w'), indent=0)
print('carte', len(carte), 'sfondi', sfondi, '(ritagliate ora', fatti, ')')
