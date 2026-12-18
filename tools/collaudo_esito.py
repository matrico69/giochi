#!/usr/bin/env python3
# ============================================================
#  🤖 ESITO DEL COLLAUDO (robot di GitHub, .github/workflows/collaudo.yml)
#  Legge il report.json di tools/collaudo.py e, se trova cose NUOVE rispetto
#  all'ultimo giro (errori del codice o problemi di grafica), scrive una
#  segnalazione `segnalazioni/<AAAAMMGG-HHMMSS>-collaudo.md` (+ .png) con
#  `stato: aperta`, come quelle del laboratorio: poi "guarda le segnalazioni".
#  Memoria tra un giro e l'altro: collaudo/ultimo.json (firme già viste).
#  Uso: python3 tools/collaudo_esito.py <cartella del collaudo> [link del giro]
# ============================================================
import sys, os, json, re, datetime
from PIL import Image

DIR = sys.argv[1] if len(sys.argv) > 1 else '/tmp/collaudo'
LINK = sys.argv[2] if len(sys.argv) > 2 else ''
CATTIVO = os.environ.get('CATTIVO') == '1'
RADICE = os.path.join(os.path.dirname(__file__), '..')
MEM = os.path.join(RADICE, 'collaudo', 'ultimo.json')
SEG = os.path.join(RADICE, 'segnalazioni')

def firma(x):
    # senza coordinate e misure: la stessa cosa nello stesso posto ha sempre la stessa firma
    x = re.sub(r'\[[^\]]*\]', '', x)
    x = re.sub(r'\(\d+px in \d+px\)', '', x)
    x = re.sub(r'\d+', '#', x)
    return x.strip()

def nomeGioco(id_):
    try:
        t = open(os.path.join(RADICE, 'giochi', id_, 'game.js'), encoding='utf-8').read()
        m = re.search(r"export const nome\s*=\s*'([^']+)'", t)
        return m.group(1) if m else id_
    except Exception: return id_

def main():
    report = json.load(open(os.path.join(DIR, 'report.json')))
    mem = json.load(open(MEM)) if os.path.exists(MEM) else {}
    visti = set(mem.get('firme', []))
    nuovi, tutte, foto = {}, set(), None
    for g, v in report.items():
        righe = []
        for e in v.get('errori', []):
            f = f'{g}|errore|{firma(e)}'; tutte.add(f)
            if f not in visti: righe.append(('errore', e, None))
        for nomeFoto, lista in v.get('problemi', {}).items():
            for x in lista:
                f = f'{g}|grafica|{firma(x)}'
                if f in tutte: continue
                tutte.add(f)
                if f not in visti: righe.append(('grafica', x, nomeFoto))
        if righe: nuovi[g] = righe
    # memoria aggiornata: le firme di questo giro (quelle sparite non si ricordano più,
    # così se un problema torna dopo essere stato sistemato viene segnalato di nuovo)
    os.makedirs(os.path.dirname(MEM), exist_ok=True)
    giochiProvati = set(report.keys())
    restano = [f for f in visti if f.split('|')[0] not in giochiProvati]   # giochi non provati in questo giro
    json.dump({'firme': sorted(set(restano) | tutte), 'quando': datetime.datetime.now().isoformat(timespec='seconds')},
              open(MEM, 'w'), ensure_ascii=False, indent=1)
    if not nuovi:
        print('Niente di nuovo: nessuna segnalazione.')
        return
    ora = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=1)))
    base = ora.strftime('%Y%m%d-%H%M%S') + '-collaudo'
    # foto: per ogni gioco (max 8) la prima con un problema nuovo (TV + iPad + telefoni insieme).
    # La prima è anche <base>.png (quella che mostra il laboratorio); le altre <base>-<gioco>.png
    fotoGioco = {}
    for g, righe in nuovi.items():
        if len(fotoGioco) >= 8: break
        for tipo, x, nf in righe:
            if nf and os.path.exists(os.path.join(DIR, g, nf)):
                fotoGioco[g] = os.path.join(DIR, g, nf); break
    foto = next(iter(fotoGioco.values()), None)
    n_err = sum(1 for r in nuovi.values() for t, *_ in r if t == 'errore')
    n_gr = sum(1 for r in nuovi.values() for t, *_ in r if t == 'grafica')
    md = ['---', 'stato: aperta', 'tipo: collaudo', 'dove: robot di GitHub',
          f'gioco: {", ".join(nomeGioco(g) for g in nuovi)}', f'quando: {ora.strftime("%d/%m/%Y, %H:%M:%S")}', '---', '',
          f'🤖 Il collaudo automatico{" (prova cattiva: nomi lunghi, 6 telefoni, cadute e pause)" if CATTIVO else ""} ha trovato cose nuove: '
          f'{n_err} errori del codice, {n_gr} possibili problemi di grafica.',
          'I problemi di grafica a volte sono falsi (veli, carte che si girano): guardare le foto.', '']
    if foto: md += [f'![foto]({base}.png)', '']
    if LINK: md += [f'Tutte le foto del giro (zip, 14 giorni): {LINK}', '']
    for g, righe in nuovi.items():
        md.append(f'## {nomeGioco(g)} (`{g}`)')
        if g in fotoGioco and fotoGioco[g] != foto: md.append(f'![{g}]({base}-{g}.png)')
        for tipo, x, nf in righe[:25]:
            md.append(f'- {"🐞" if tipo == "errore" else "🎨"} {x[:300]}{f"  _(foto {nf})_" if nf else ""}')
        if len(righe) > 25: md.append(f'- … e altre {len(righe) - 25}')
        md.append('')
    os.makedirs(SEG, exist_ok=True)
    open(os.path.join(SEG, base + '.md'), 'w', encoding='utf-8').write('\n'.join(md))
    for g, f in fotoGioco.items():
        im = Image.open(f).convert('RGB')
        if im.width > 1800: im = im.resize((1800, round(im.height * 1800 / im.width)))
        im.save(os.path.join(SEG, base + ('.png' if f == foto else f'-{g}.png')))
    print(f'Segnalazione scritta: {base}.md ({n_err} errori, {n_gr} grafica)')

if __name__ == '__main__':
    main()
