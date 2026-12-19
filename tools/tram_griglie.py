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
    'i-totti-il-giorno-del-suo-ultimo-derby': 'un calciatore capitano con la maglia giallorossa numero 10 e la fascia al braccio, commosso, che saluta con la mano (gente qualunque, non un ritratto)',
    'i-sinner-sul-match-point-della-finale-di': 'un giovane tennista coi capelli rossi ricci in completo bianco, concentratissimo, pronto a servire con la pallina in mano (gente qualunque, non un ritratto)',
    'i-il-pilota-ferrari-che-sta-per-vincere': 'un pilota in tuta rossa col casco sotto il braccio che alza il pugno, emozionato',
    'c-una-fan-che-si-accampa-14-ore-davanti': 'una ragazza fan con sacco a pelo arrotolato sotto il braccio, braccialetti luminosi e un cartello ULTIMO TI AMO, sguardo spiritato',
    'c-chi-ti-chiede-ci-sei-stasera-e-poi-non': 'un tipo in pigiama e ciabatte che guarda il telefono facendo finta di niente, sorrisetto colpevole',
    'c-chi-mette-gli-audio-a-tutto-volume-sul': "un tipo che tiene il telefono vicino all'orecchio a volume altissimo, con onde sonore enormi che escono dal telefono",
    'i-un-cieco-che-oggi-dopo-l-operazione-ve': "un uomo che si toglie la benda dagli occhi e guarda il mondo a bocca aperta, meravigliato, con un bastone bianco nell'altra mano",
    'i-l-unico-sopravvissuto-di-un-incidente': 'un uomo spettinato e impolverato, coi vestiti strappati e una valigia ammaccata in mano, che cammina sorridendo',
    'i-il-chirurgo-che-tra-un-ora-deve-operar': "un chirurgo in camice verde e mascherina abbassata che guarda l'orologio, con il bisturi in mano",
    'c-uno-che-ha-avvelenato-il-gatto-del-vic': 'un vecchio arcigno in vestaglia che porge una ciotolina con un teschio disegnato sopra, ghigno cattivo (niente gatto morto)',
    # ⭐ stile ribaltone (19/12): VIP disegnati come gente qualunque, niente ritratti
    'i-sinner-la-sera-prima-della-finale-degl': 'un giovane tennista coi capelli rossi ricci, in tuta, con la racchetta in spalla e un trofeo che sogna sopra la testa (non un ritratto di una persona vera)',
    'i-geolier-il-giorno-del-suo-primo-concer': 'un giovane rapper con felpa larga, catenina e microfono, emozionato davanti a uno stadio (non un ritratto di una persona vera)',
    'i-lamine-yamal-il-giorno-della-sua-prima': 'un ragazzo calciatore giovanissimo con la maglia rossa e il pallone sotto il braccio (non un ritratto di una persona vera)',
    'i-khaby-lame-mentre-spiega-in-silenzio-c': 'un ragazzo che con le mani aperte mostra un barattolo, faccia da "è ovvio" (non un ritratto di una persona vera)',
    'i-annalisa-a-un-minuto-dall-esibizione-d': 'una cantante con un vestito da sera luccicante e il microfono, emozionata dietro le quinte (non un ritratto di una persona vera)',
    'i-leclerc-all-ultimo-giro-del-gran-premi': 'un pilota di Formula 1 in tuta rossa col casco sotto il braccio che festeggia (non un ritratto di una persona vera)',
    'i-i-maneskin-il-giorno-della-reunion': 'una band rock glam di quattro ragazzi con chitarre e paillettes che si abbracciano (non ritratti di persone vere)',
    'i-mrbeast-mentre-regala-una-casa-a-uno-s': 'uno youtuber sorridente con le chiavi di una casa in mano e una pioggia di soldi (non un ritratto di una persona vera)',
    'c-hitler-a-8-anni': "un bambino di 8 anni dall'aria severa, riga di lato, calzoncini corti anni '20, che fa il broncio da prepotente (nessun simbolo politico, niente baffi)",
    'c-un-pilota-che-ha-deciso-di-schiantarsi': "un pilota d'aereo con la divisa e un ghigno inquietante, con un modellino di aereo in mano",
    'c-uno-scienziato-che-ha-creato-un-virus': 'uno scienziato pazzo col camice che sbadiglia tenendo una provetta verde fumante',
    'c-un-dittatore-in-pensione-che-si-gode-i': 'un vecchio dittatore in divisa piena di medaglie, in infradito, con un cocktail e sacchi di soldi',
    'c-un-serial-killer-di-92-anni-ormai-in-p': 'un vecchietto col bastone e un sorriso inquietante, con un coltello da cucina nella tasca del cardigan',
    'c-uno-che-va-in-palestra-solo-per-filmar': 'un tipo viscido in canottiera da palestra che filma di nascosto col telefono',
    'c-il-capo-di-una-setta-con-40-mogli': 'un santone con la tunica bianca, la barba lunga e un medaglione, braccia aperte',
    'c-un-terrorista-che-ha-appena-piazzato-u': 'un tipo in passamontagna che si gratta la testa confuso, con un detonatore a forma di sveglia in mano',
    'c-uno-che-ha-venduto-i-codici-delle-atom': 'un tipo losco col cappuccio che mostra una valigetta con un bottone rosso',
    'c-il-piromane-che-ha-bruciato-la-casa-di': 'un tipo che ride con un fiammifero acceso in mano e una tanica di benzina',
    # ⭐ carte coi VIP veri (19/12): si disegna gente qualunque, MAI la faccia del VIP
    'i-una-fan-che-ha-fatto-14-ore-di-fila-pe': "una ragazza fan stanca ma felice, con un cartello 'ULTIMO TI AMO', braccialetti luminosi e un sacco a pelo sotto il braccio",
    'i-un-raccattapalle-che-ha-passato-l-asci': 'un ragazzino raccattapalle in divisa bianca da tennis, che porge un asciugamano bianco con orgoglio',
    'i-un-concorrente-di-masterchef-che-ha-fa': 'un cuoco amatoriale col grembiule, che regge orgoglioso un piatto elegante di pasta',
    'i-una-nonna-che-non-si-e-mai-persa-una-p': 'una nonnina col telecomando in mano e un fazzoletto per le lacrime, commossa',
    'i-un-bambino-che-ha-ricevuto-in-regalo-l': 'un bambino felicissimo che alza una maglia giallorossa col numero 10 e un autografo',
    'i-un-barista-che-da-dieci-anni-fa-il-caf': 'un barista coi baffi e il papillon, che porge una tazzina di caffè fumante',
    'i-un-tifoso-argentino-che-ha-pianto-per': 'un tifoso con la maglia a righe bianche e celesti e la bandiera argentina, che piange di gioia',
    'i-uno-studente-che-suona-vasco-in-metro': 'uno studente con la chitarra acustica e la custodia aperta per terra con qualche moneta',
    'i-una-vecchietta-che-vota-al-bano-a-ogni': "una vecchietta col telefono in mano e un cartello 'AL BANO SEMPRE', sorridente",
    'i-un-meccanico-della-ferrari-che-piange': 'un meccanico in tuta rossa con la chiave inglese in mano, che piange di gioia',
    'i-una-ballerina-scartata-da-amici-che-ci': 'una ballerina in body e scaldamuscoli, determinata, col numero del provino sul petto',
    'i-un-tassista-che-ha-portato-gerry-scott': "un tassista simpatico col cappellino e le chiavi del taxi, che fa 'no no' con la mano ai soldi",
    'i-un-ragazzo-giapponese-che-ha-imparato': 'un ragazzo giapponese con le cuffie e un quaderno di italiano, che canta felice',
    'i-una-cuoca-di-paese-che-ha-battuto-crac': 'una cuoca di paese col grembiule e il mattarello, che alza una coppa da vincitrice',
    'i-un-fan-che-ha-incontrato-khaby-lame-e': "un ragazzo con le mani aperte in avanti e la faccia da 'ma è ovvio', in silenzio",
    'c-un-bagarino-che-rivende-i-biglietti-di': 'un bagarino losco con impermeabile e occhiali scuri, che apre il cappotto pieno di biglietti da concerto',
    'c-uno-che-vende-autografi-falsi-di-messi': 'un truffatore con una pila di maglie a righe bianche e celesti e un pennarello in mano, ghigno furbo',
    'c-uno-che-spoilera-il-vincitore-di-sanre': 'un tipo antipatico con un megafono, che urla con una busta aperta in mano',
    'c-uno-che-al-karaoke-canta-sfera-ebbasta': 'un tipo stonato con occhiali da sole e catenone, che urla nel microfono stringendolo forte',
    'c-uno-che-si-spaccia-per-il-cugino-di-fe': 'un tipo con occhiali da sole, catenine e un pass VIP falso al collo, che fa il figo',
    'c-uno-che-al-concerto-di-vasco-filma-tut': 'uno spettatore egoista che alza un tablet enorme sopra la testa per filmare',
    'c-uno-chef-che-mette-la-panna-nella-carb': 'uno chef sorridente che versa un intero cartone di panna in una padella di spaghetti',
    'c-uno-che-ha-rigato-la-lamborghini-di-le': 'un tipo invidioso che tiene una chiave in mano con un ghigno, accanto a una piccola auto sportiva gialla rigata',
    'c-uno-che-fa-i-video-falsi-di-gerry-scot': 'un truffatore col cappuccio davanti a un portatile, con un barattolo di integratori in mano',
    'c-uno-che-insulta-sinner-sui-social-perc': 'un tipo furioso in canottiera che scrive sul telefono, con una schedina strappata in mano',
    'c-uno-che-chiama-la-d-urso-per-raccontar': 'una vicina pettegola coi bigodini, che parla al telefono coprendosi la bocca con la mano',
    'c-uno-che-ha-comprato-tutti-i-biglietti': 'un tipo avido con un ventaglio di biglietti in mano e il simbolo dell’euro negli occhi',
    'i-una-vedova-che-rilegge-le-lettere-del': 'una vecchina vedova IN PIEDI, vestita di nero, che stringe al petto un pacchetto di lettere legate con un nastro, occhi lucidi',
    'i-una-ragazza-che-veglia-la-nonna-in-osp': "una ragazza stanca IN PIEDI con le occhiaie, che tiene per mano la nonna in vestaglia d'ospedale (in piedi anche lei, con l'asta della flebo)",
    'i-una-maestra-in-pensione-che-fa-ripetiz': 'una maestra anziana IN PIEDI con gli occhiali sul naso, che regge un quaderno aperto e una matita, accanto a un bambino con lo zaino',
    'i-un-bibliotecario-che-legge-le-fiabe-ai': 'un nonno bibliotecario IN PIEDI che legge un grande libro di fiabe aperto, con due bambini in piedi attaccati alle sue gambe',
    'i-un-vecchio-maestro-di-scacchi-che-inse': 'un vecchio maestro di scacchi IN PIEDI con la barba bianca, che regge una scacchiera sotto il braccio e alza un pezzo del re, accanto a un detenuto in tuta arancione',
    'i-un-bambino-che-scrive-la-letterina-a-b': 'un bambino IN PIEDI in pigiama che alza con due mani una letterina per Babbo Natale',
    'c-un-influencer-che-finge-un-tumore-per': "un'influencer IN PIEDI con un finto foulard da malata in testa, che si fa un selfie piangendo e tiene un salvadanaio pieno di soldi",
    'c-un-commercialista-che-ruba-ai-suoi-cli': 'un commercialista IN PIEDI in giacca e cravatta, con una valigetta piena di banconote che escono fuori e un sorrisetto furbo',
    'c-uno-che-insulta-i-bambini-online-per-s': 'un tipo sciatto IN PIEDI in canottiera che scrive arrabbiato sul telefono, col fumo che gli esce dalle orecchie',
    'c-un-boss-mafioso-in-latitanza-da-trent': 'un vecchio boss IN PIEDI con coppola, occhiali scuri e sigaro, che si nasconde dietro un giornale aperto tenuto in mano; gambe e scarpe ben visibili',
    'c-uno-chef-che-mette-il-topicida-nel-pia': 'uno chef IN PIEDI con il cappello alto, che tiene un piatto in una mano e con l’altra ci versa una boccetta con scritto VELENO, ghigno cattivo',
    'c-un-conduttore-che-umilia-i-concorrenti': 'un conduttore TV IN PIEDI con giacca luccicante e microfono, che ride indicando qualcuno fuori scena',
    'c-un-hacker-che-ha-bloccato-i-computer-d': 'un hacker IN PIEDI col cappuccio, che tiene in mano un portatile aperto con un teschio sullo schermo',
    'c-uno-che-si-e-mangiato-la-torta-del-com': 'un adulto goloso IN PIEDI con la faccia sporca di panna, che regge il vassoio vuoto di una torta con una candelina',
    'c-uno-che-segue-le-ambulanze-per-arrivar': 'un automobilista arrogante IN PIEDI con occhiali da sole e chiavi della macchina, che fa il segno di vittoria accanto a una piccola ambulanza giocattolo',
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
}

STILE = """Disegna nello STESSO stile chibi dell'immagine di stile allegata: personaggi carini a testa grande, contorni scuri puliti, colori pieni e allegri, ombre morbide, look da sticker.
Usa l'immagine GUIDA allegata SOLO per l'impaginazione e NON disegnare le sue linee, i bordi, i colori o numeri.
Regole per OGNI casella:
- un solo soggetto (o un piccolo gruppo stretto insieme) al centro della sua casella;
- INTERO dalla testa ai piedi, mai tagliato: margine libero su tutti i lati; gambe e scarpe SEMPRE visibili;
- SEMPRE IN PIEDI: niente tavoli, scrivanie, banchi, letti, sedie, divani o mezzi; gli oggetti si tengono IN MANO;
- piedi appoggiati sulla linea verde della guida, testa sotto la linea rossa;
- un adulto occupa tutta l'altezza tra le due linee; bambini, animali e oggetti in proporzione più piccoli;
- in piedi, di fronte o di tre quarti, niente pavimento, niente ombre per terra, niente scenario, niente scritte (tranne quelle indicate);
- SFONDO TRASPARENTE. Se non puoi, sfondo MAGENTA pieno #FF00FF (mai bianco, mai a scacchi).
Niente sangue, niente armi puntate, niente nudo: tutto comico e allusivo.

ERRORI DA NON RIFARE (sono già successi):
- personaggi SEDUTI o dietro un tavolo/letto/banco: venivano senza gambe o col mobile tagliato → tutti IN PIEDI, gambe e scarpe visibili;
- oggetti appoggiati sul nulla (un portatile, una torta): gli oggetti si tengono IN MANO, niente supporti;
- mani o pezzi di altri personaggi che entrano nella casella (es. una mano che indica): ogni casella ha SOLO il suo soggetto;
- veli, foulard o copricapi non richiesti: niente sulla testa se la descrizione non lo dice;
- personaggi in ginocchio o piegati che finiscono più in alto degli altri: tutti con i piedi sulla linea verde;
- figure che toccano o superano il bordo della casella: lascia sempre aria intorno;
- facce di persone famose vere: disegna SEMPRE gente qualunque, anche se la descrizione nomina un VIP."""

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
    caricate = {int(f[8:10]) for f in os.listdir(os.path.join(R, 'originali2')) if f.startswith('griglia-')} if os.path.isdir(os.path.join(R, 'originali2')) else set()
    griglie = [g for g in griglie if g.get('n') in caricate]
    try: bocciate = {i for i, v in json.load(open(os.path.join(R, 'provino.json')))['voti'].items() if v.get('v') == 'no'}
    except Exception: bocciate = set()
    gia = {i for g in griglie for i in g['ids']} | bocciate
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
