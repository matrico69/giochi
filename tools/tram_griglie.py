#!/usr/bin/env python3
# ============================================================
#  🎨 KIT PER GEMINI delle carte NUOVE del Tram (19/12/2026)
#  Scrive:
#   - giochi/tram/griglie-nuove.json  {stile, griglie:[{n, ids, prompt}], sfondi:[{n, prompt}]}
#     (lo legge la pagina tram-griglie.html: un bottone 'Copia prompt' per riga)
#   - giochi/tram/kit/guida-4x4.png   griglia guida da allegare (linea verde piedi, rossa testa)
#   - giochi/tram/kit/stile.png       esempio dello stile chibi (dalle carte già fatte)
#  Griglie 4×4 = 16 carte per immagine (Gemini le fa 2048×2048 → 512 px a casella).
#  Le griglie già assegnate restano IDENTICHE: le carte nuove vanno in griglie nuove in fondo.
# ============================================================
import json, os, glob
from PIL import Image, ImageDraw

R = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'tram')
N = 4                     # 4×4
CELLA = 512
PIEDI, TESTA = .90, .07   # linee della guida (frazione della casella)

# come DISEGNARE certe carte (Gemini rifiuta armi puntate, sangue, nudo): descrizione buffa ma riconoscibile
VISTA = {
    'c-un-sicario-in-pausa-pranzo': 'un sicario elegante in completo nero e occhiali scuri che mangia un panino, con una custodia da violino sotto il braccio',
    'c-un-trafficante-d-organi-con-la-borsa-f': "un tipo losco con una borsa frigo da picnic con scritto 'ORGANI' e un sorrisetto",
    'c-un-neonazista-con-la-testa-rasata-e-un': 'uno skinhead arrabbiato con giubbotto bomber e anfibi, SENZA simboli politici',
    'c-un-chirurgo-che-opera-ubriaco': 'un chirurgo in camice verde che barcolla con una bottiglia in mano e il bisturi nell’altra',
    'c-uno-che-lancia-i-gattini-dal-cavalcavi': 'un ragazzo crudele che ride guardando il telefono, con un gattino spaventato che scappa',
    'c-un-serial-killer-in-liberta-vigilata': 'un uomo inquietante con un sorriso troppo largo e il braccialetto elettronico alla caviglia',
    'c-un-pirata-della-strada-che-ha-investit': 'un automobilista che scappa a piedi dalla sua macchina ammaccata, con le chiavi in mano',
    'c-il-tuo-ex-che-gira-le-tue-foto-private': 'un ragazzo che ride in modo meschino guardando il telefono',
    'c-uno-che-picchia-la-fidanzata-e-poi-pos': 'un ragazzo con la canottiera e lo sguardo cattivo che scrive "tvb amore mio" sul telefono',
    'c-un-fotografo-che-fa-provini-solo-in-ca': 'un fotografo viscido con la camicia sbottonata, la macchina fotografica e una rosa in bocca',
    'c-un-testimone-di-nozze-che-si-e-portato': 'un testimone di nozze in smoking col fiore all’occhiello e un rossetto stampato sulla guancia, sorrisetto colpevole',
    'c-un-massaggiatore-con-un-concetto-molto': 'un massaggiatore con l’asciugamano sulla spalla e un olio da massaggi, occhiolino ammiccante',
    'c-uno-che-ha-messo-una-telecamera-nel-ca': 'un tipo viscido in tuta da palestra che nasconde una minuscola telecamera dietro la schiena',
    'c-un-piromane-che-ha-bruciato-un-bosco-p': 'un ragazzo annoiato con un fiammifero acceso e una tanica rossa',
    'c-uno-spacciatore-fuori-da-una-scuola-me': 'uno spacciatore col cappuccio che apre il giubbotto pieno di bustine colorate',
    'c-un-boss-mafioso-in-latitanza-da-trent': 'un vecchio boss con coppola, occhiali scuri e un sigaro, nascosto dietro un giornale',
}

STILE = """Disegna nello STESSO stile chibi dell'immagine di stile allegata: personaggi carini a testa grande, contorni scuri puliti, colori pieni e allegri, ombre morbide, look da sticker.
Usa l'immagine GUIDA allegata SOLO per l'impaginazione e NON disegnare le sue linee, i bordi, i colori o numeri.
Regole per OGNI casella:
- un solo soggetto (o un piccolo gruppo stretto insieme) al centro della sua casella;
- INTERO dalla testa ai piedi, mai tagliato: margine libero su tutti i lati;
- piedi appoggiati sulla linea verde della guida, testa sotto la linea rossa;
- un adulto occupa tutta l'altezza tra le due linee; bambini, animali e oggetti in proporzione più piccoli;
- in piedi, di fronte o di tre quarti, niente pavimento, niente ombre per terra, niente scenario, niente scritte (tranne quelle indicate);
- SFONDO TRASPARENTE. Se non puoi, sfondo MAGENTA pieno #FF00FF (mai bianco, mai a scacchi).
Niente sangue, niente armi puntate, niente nudo: tutto comico e allusivo."""

def guida():
    im = Image.new('RGB', (CELLA * N, CELLA * N), 'white')
    d = ImageDraw.Draw(im)
    for r in range(N):
        for c in range(N):
            x, y = c * CELLA, r * CELLA
            d.rectangle([x + 6, y + 6, x + CELLA - 7, y + CELLA - 7], outline=(170, 200, 235), width=4)
            d.line([x + 40, y + CELLA * PIEDI, x + CELLA - 40, y + CELLA * PIEDI], fill=(40, 190, 90), width=8)
            d.line([x + 40, y + CELLA * TESTA, x + CELLA - 40, y + CELLA * TESTA], fill=(230, 60, 60), width=6)
    os.makedirs(os.path.join(R, 'kit'), exist_ok=True)
    im.save(os.path.join(R, 'kit', 'guida-4x4.png'))

def stile():
    # 4 personaggi delle carte già fatte (lo stile che piace a Marco) su bianco
    file = sorted(glob.glob(os.path.join(R, 'img', 'i-*.webp')))[:2] + sorted(glob.glob(os.path.join(R, 'img', 'c-*.webp')))[:2]
    if not file: return
    im = Image.new('RGB', (1200, 360), 'white')
    for i, f in enumerate(file):
        p = Image.open(f).convert('RGBA'); p.thumbnail((280, 330))
        im.paste(p, (i * 300 + (300 - p.width) // 2, 350 - p.height), p)
    im.save(os.path.join(R, 'kit', 'stile.png'))

SFONDI = [
    "una piazzetta di un paesino italiano con fontana e case colorate",
    "una spiaggia con palme e mare azzurro",
    "una campagna con colline verdi e girasoli",
    "una città di notte con lampioni e vetrine illuminate",
    "un paesaggio di montagna innevato con abeti",
    "un quartiere di periferia con palazzoni e graffiti",
]
def prompt_sfondo(t):
    return f"""Sfondo per una carta da gioco, nello stesso stile chibi/cartone dell'immagine di stile allegata.
Formato MOLTO LARGO: proporzione 21:9 (o la più larga possibile).
Soggetto: {t}.
In primo piano UN binario del tram DRITTO che attraversa TUTTA l'immagine da sinistra a destra, orizzontale, visto quasi di fronte, con le traversine di legno ben visibili, nel terzo BASSO dell'immagine.
NESSUN personaggio, nessun tram, nessuna scritta. Colori allegri, un po' sfocato e meno dettagliato del primo piano, così i personaggi davanti risaltano."""

def main():
    d = json.load(open(os.path.join(R, 'carte-nuove.json')))
    tutte = {c['id']: c for k in ('innocenti', 'cattivi') for c in d[k]}
    dove = os.path.join(R, 'griglie-nuove.json')
    vecchio = json.load(open(dove)) if os.path.exists(dove) else {'griglie': []}
    griglie = [g for g in vecchio.get('griglie', []) if any(i in tutte for i in g['ids'])]
    gia = {i for g in griglie for i in g['ids']}
    # carte nuove: prima le normali (innocenti poi cattivi), poi le 🔞 in griglie a parte
    resto = [c for k in ('innocenti', 'cattivi') for c in d[k] if c['id'] not in gia]
    for gruppo in ([c for c in resto if not c.get('a')], [c for c in resto if c.get('a')]):
        for i in range(0, len(gruppo), N * N):
            griglie.append({'n': 0, 'ids': [c['id'] for c in gruppo[i:i + N * N]]})
    for n, g in enumerate(griglie, 1):
        g['n'] = n
        righe = []
        for j, i in enumerate(g['ids'], 1):
            c = tutte.get(i)
            desc = VISTA.get(i) or (c['t'] if c else '(vuota)')
            righe.append(f"{j}. {desc}")
        vuote = N * N - len(g['ids'])
        g['prompt'] = (f"Griglia {N}×{N} (16 caselle uguali) di personaggi separati.\n{STILE}\n\n"
                       f"Ordine: da sinistra a destra, riga per riga dall'alto. Fai ESATTAMENTE questi soggetti, nello stesso ordine:\n" + '\n'.join(righe)
                       + (f"\nLe ultime {vuote} caselle restano VUOTE." if vuote else ''))
        g['nomi'] = [tutte[i]['t'] if i in tutte else i for i in g['ids']]
    out = {'versione': 2, 'celle': N, 'stile': STILE,
           'desc': {i: VISTA.get(i) or c['t'] for i, c in tutte.items()},
           'allegati': ['kit/guida-4x4.png', 'kit/stile.png'],
           'griglie': griglie,
           'sfondi': [{'n': i + 1, 'nome': t, 'prompt': prompt_sfondo(t)} for i, t in enumerate(SFONDI)]}
    json.dump(out, open(dove, 'w'), ensure_ascii=False, indent=1)
    guida(); stile()
    print(len(griglie), 'griglie,', sum(len(g['ids']) for g in griglie), 'carte,', len(SFONDI), 'sfondi')

if __name__ == '__main__':
    main()
