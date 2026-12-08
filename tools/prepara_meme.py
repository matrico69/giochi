#!/usr/bin/env python3
"""Prepara le immagini per "Che Meme?".
Metti foto/meme in  meme/originali/  (jpg, png, webp, gif: prende il primo fotogramma).
Questo script le rimpicciolisce in  meme/pronte/<nome>.webp  (lato lungo 1280)
e  meme/pronte/mini/<nome>.webp  (360), e scrive  meme/elenco.json.
Lo fa da solo il robot di GitHub (.github/workflows/meme.yml) quando carichi file."""
import json, re, unicodedata
from pathlib import Path
from PIL import Image, ImageOps

R = Path(__file__).resolve().parent.parent / 'meme'
ORIG, PRONTE, MINI = R / 'originali', R / 'pronte', R / 'pronte' / 'mini'
EST = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'}

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-') or 'img'

def salva(im, dest, lato, q):
    im = im.copy(); im.thumbnail((lato, lato), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, 'WEBP', quality=q, method=6)

def main():
    PRONTE.mkdir(parents=True, exist_ok=True); MINI.mkdir(parents=True, exist_ok=True)
    elenco, visti = [], set()
    for f in sorted(ORIG.iterdir()) if ORIG.exists() else []:
        if f.suffix.lower() not in EST: continue
        n = slug(f.stem)
        while n in visti: n += '-2'
        visti.add(n)
        try:
            im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
        except Exception as e:
            print('salto', f.name, e); continue
        salva(im, PRONTE / f'{n}.webp', 1280, 82)
        salva(im, MINI / f'{n}.webp', 360, 72)
        elenco.append({'id': n, 'src': f'meme/pronte/{n}.webp', 'mini': f'meme/pronte/mini/{n}.webp'})
    for x in list(PRONTE.glob('*.webp')) + list(MINI.glob('*.webp')):
        if x.stem not in visti: x.unlink()
    (R / 'elenco.json').write_text(json.dumps(elenco, ensure_ascii=False, indent=1))
    print(len(elenco), 'immagini pronte')

if __name__ == '__main__':
    main()
