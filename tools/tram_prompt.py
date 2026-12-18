# Genera giochi/tram/PROMPT_GEMINI.md (prompt da copiare su Gemini, 9 carte per immagine)
# e giochi/tram/griglie.json (quale carta sta in quale casella: lo usa tools/prepara_tram.py).
# Le descrizioni sono nell'ORDINE di carte.json (innocenti, poi cattivi); None = niente immagine (🔞).
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(f'{R}/giochi/tram/carte.json'))
INN = """una nonnina con gli occhiali che fa la maglia, gomitolo in mano
tre cuccioli di labrador biondi seduti vicini
un piccolo scuolabus giallo con tre bambini che salutano dai finestrini
un cerbiatto piccolo e triste con gli occhioni lucidi
due bambini piccoli (un maschio e una femmina) che si tengono per mano con un fiocco azzurro e uno rosa
un cagnolino con tre zampe che scodinzola felice
un giovane artista con basco, tavolozza e vestiti pieni di colore e toppe
una famiglia di quattro persone (mamma, papà e due bambini) abbracciata
un pizzaiolo sorridente con cappello bianco che tiene una pizza
un panda gigante che mangia bambù
un'infermiera stanchissima con occhiaie e un caffè in mano
un anziano con le mani dietro la schiena che guarda curioso
un maratoneta sudato col pettorale che corre
tre bambini piccoli con violini
una famiglia di pinguini (due grandi e un piccolo)
un pompiere che tiene in braccio un gattino
un gatto tigrato che fa le fusa con occhi a cuore
una maestra gentile con occhiali, libro e mela
uno studente con la corona d'alloro e il diploma che festeggia
due sposini appena sposati, lei col velo e lui in smoking, con riso che vola
una tartaruga anziana con la barba bianca
un riccio che attraversa con una foglia in bocca
un bambino che abbraccia il suo orsacchiotto
Babbo Natale con il sacco dei regali
un pulcino giallo appena uscito dal guscio
uno scienziato con camice e provetta luminosa, felice
un contadino con cappello di paglia e sacco di semi
un pony bianco con la criniera a treccine e fiocchi
due amiche al karaoke con microfoni e luci colorate
un nonnino simpatico sulla sedia a rotelle con coperta sulle gambe
un koala che dorme abbracciato a un ramo
un bambino con cappellino da festa e torta di compleanno
una sposa che corre col vestito bianco in mano e l'orologio
un'ape regina con la coroncina
un ragazzo con libri e occhiali che ripassa nervoso
una balena piccola e felice con dei volontari col secchio
un gelataio che offre un cono gelato
quattro bambini piccoli con la divisa da calcio e un pallone
un mago delle feste con cilindro, bacchetta e coniglio
un poliziotto anziano con baffi bianchi e una torta con le candeline
un gattino aggrappato a un ramo che miagola spaventato
un nonno con il cappello da alpino che racconta, gesticolando
un gruppo di tre bambini in gita con cappellini uguali e zainetti
un gregge di tre pecorelle bianche soffici
un cantante di strada con chitarra e custodia aperta con monete
uno scoiattolo con una ghianda gigante
un cane guida labrador con imbracatura accanto al suo padrone con occhiali scuri
una donna incinta con la pancia grande e due scarpine in mano
un professore simpatico con barba e lavagnetta
un piccolo tendone da circo con clown e giocoliere (senza animali)
una coppia di giovani anni 90 che si guarda innamorata a lume di candela, vestiti
tre fenicotteri rosa
una pasticciera con grembiule e un vassoio di dolci
un canile: tre cani diversi dietro un recinto che scodinzolano
un'atleta paralimpica con protesi alla gamba e medaglia d'oro
un frate col saio che porge una ciotola di zuppa
un venditore con un mazzo di palloncini colorati
due lontre che galleggiano tenendosi per mano
un gallo fiero che canta
una vicina anziana con grembiule e una torta fumante
un papà con il bebè nel marsupio
un cucciolo di orso polare
un bambino con un banchetto di limonata
un ragazzo con la toga e il tocco da laureato e i genitori commossi dietro
una signora anziana con cappello di paglia e girasoli
un coniglietto bianco con un uovo di Pasqua
un gufo saggio con occhiali e libro
un'ambulanza bianca con sirena accesa
un meccanico sorridente con chiave inglese e tuta sporca
un acquario rotondo con pesci tropicali colorati
due ballerini anziani di liscio eleganti che ballano
un giudice con toga nera e martelletto, onesto e sorridente
una nonna con grembiule e una teglia di lasagne
mamma papera con tre anatroccoli in fila
un astronauta con la tuta spaziale e il casco sotto il braccio
una bibliotecaria gentile con pila di libri
un cane meticcio affettuoso con la pallina
un concorrente di un talent show in lacrime di gioia con microfono e coriandoli
una ragazza e un ragazzo adolescenti timidi con un cuore tra loro
un leone che mangia insalata
un accordatore di pianoforti con occhiali scuri e diapason
un delfino felice che salta
una bambina attivista con cartello con un pianeta disegnato
un rider delle consegne sotto la pioggia con la pizza
un barboncino tutto pettinato con fiocco rosa
tre anziani in costume da teatro con maschere della commedia
un apicoltore con tuta e maschera e un favo
tre chierichetti col camice bianco che cantano
un cavallo da corsa anziano con coperta e medaglie
un ragazzino con lo skateboard e cerotti sulle ginocchia
uno chef con toque e un piatto elegante
un cane San Bernardo da soccorso con la botticella al collo
un unicorno bianco con criniera arcobaleno
due elfi di Babbo Natale con regali
un medico con camice e stetoscopio con lo zaino umanitario
un criceto con l'aureola da angelo
un monaco buddista che medita a gambe incrociate
un papà con la figlia sulle spalle
tre ragazzi con chitarra, basso e batteria piccola""".split('\n')
CAT = """un uomo con camicia e cravatta che ride davanti a un computer pieno di finestre pop-up
un ragazzino con occhiali da sole, catena d'oro e telefono con grafici della cripto
un uomo inquietante con baffi e cappellino da gelataio che sbuca da un furgone dei gelati
un omone tatuato con canottiera e un cane muscoloso con collare a borchie
un boss russo con colbacco, pelliccia e sigaro
un gruppo di tre ragazzi e ragazze che ti fanno ciao con aria colpevole
un piromane con fiammiferi accesi e sorriso folle
un vigile con fischietto e blocchetto delle multe con sguardo cattivo
il diavolo rosso con corna, coda e forcone che sorride
un bullo delle medie con cappellino girato che fa il pugno
un vampiro affascinante con mantello e sguardo seducente
una strega verde con cappello a punta e scopa
un operatore di call center con cuffie e sorriso finto
una zanzara enorme con pancia piena
un ladro con passamontagna che scappa con una bicicletta
un clown inquietante con palloncino rosso
un troll di internet verde davanti a una tastiera che ride
un uomo al ristorante che guarda video sul telefono a tutto volume
un usuraio grasso con anelli d'oro e mazzette di soldi
un capo in giacca con cartellina che indica l'orologio
un politico in giacca con mazzette di soldi che escono dalle tasche
un uomo che butta via un cagnolino da un'auto (cagnolino triste)
un bagnante che butta una cicca sulla sabbia
uno zombie verde lentissimo con le braccia avanti e una lumaca che lo supera
un finto medico con camice e boccette di pillole miracolose colorate
un serpente velenoso verde con la lingua fuori
un tipo losco con impermeabile e binocolo nascosto dietro un cespuglio
un pirata con benda sull'occhio che tiene in mano un router Wi-Fi
uno chef che mette con orgoglio l'ananas sulla pizza
un automobilista con occhiali da sole appoggiato all'auto parcheggiata storta
uno squalo affamato con i denti in vista
un bambino di 9 anni con cuffie da gamer che urla allo schermo
un influencer con tutina sportiva che indica grafici in salita
un uomo in grigio con occhiali e una montagna di scartoffie del fisco
uno scippatore con borsetta rubata
un avvocato elegante con valigetta piena di soldi
un automobilista distratto al volante col telefono
un nemico con sopracciglia aggrottate e braccia incrociate
una tarantola gigante pelosa
un sicario in completo nero che mangia un panino
un dittatore con divisa piena di medaglie e berretto
un industriale con cilindro e fabbrica con ciminiere fumose
un ragazzo in treno con una cassa bluetooth gigante
un ragazzo che filma col telefono ridacchiando
un ratto delle fogne con la bava e occhi rossi
un cattivo dei fumetti con mantello viola e risata malvagia
un santone con tunica, barba lunga e occhi furbi
una persona che sbircia il telefono di qualcun altro
un bagarino con biglietti a ventaglio e occhiali scuri
un bambino che ride e indica uno schermo per spoilerare
uno scienziato pazzo con capelli sparati e provette fumanti
un coccodrillo con occhi furbi che sbuca dall'acqua
un taglialegna con motosega davanti a un albero
un pipistrello con la mascherina e aura verde di virus
un paparazzo con macchina fotografica e flash
una persona che butta tutto nello stesso bidone
un cantante che fa playback con il filo del microfono staccato
un uomo che spiega con il dito alzato e aria saccente
un gabbiano che ruba un panino
un ristoratore che serve un pesce verde puzzolente
una suocera con bigodini e mattarello
un truffatore con sorriso falso e telefono, vestito elegante
un padrone di casa che tiene stretta una busta di soldi
un Babbo Natale ladro con sacco e mascherina da ladro
un anziano col maglione che tiene un coltello dietro la schiena con sorrisetto
un negromante con tunica nera e teschio in mano
un T-rex scappato con un pezzo di recinto in bocca
un genio della lampada blu che fa l'occhiolino con le dita incrociate dietro la schiena
una capra con aria cattiva e corna
un alieno verde con pistola laser
un hacker con felpa col cappuccio davanti a un portatile con un teschio
un impiegato che urla al telefono rosso in faccia
un uomo che barcolla con una bottiglia e chiavi della macchina
un padrone che porta un cane grosso senza guinzaglio che salta
una fila di re e regine con corone, in ordine di altezza
un uomo con stampelle che sotto balla di nascosto
un miliardario che gioca a golf su un prato verdissimo mentre intorno è tutto secco
un furbetto che salta la fila con il ghigno
un cantante neomelodico con la camicia aperta e catena d'oro
tre formiche rosse arrabbiate
un virus verde con braccia e gambe
un impiegato che ruba di nascosto un panino dal frigo
un professore severo col registro e occhiali abbassati
un drago verde che sputa fuoco
una ladra con maschera e documenti finti in mano""".split('\n')
# 🔞 allusive (Gemini non fa roba esplicita: versioni comiche) — descrizioni per id
EXTRA = {
 'c-il-tuo-ex-che-ti-manda-ancora-messaggi-a': "un ragazzo nel letto al buio col telefono illuminato in faccia e una sveglia che segna le 3:00, sorriso furbo",
 'c-un-esibizionista-al-parco': "un signore di spalle con l'impermeabile spalancato verso tre piccioni scioccati, cappello e occhiali scuri",
 'c-chi-manda-foto-non-richieste': "un tizio con ghigno che manda un messaggio, sullo schermo una melanzana gigante",
 'c-il-re-del-sexting-in-ufficio': "un impiegato rosso in faccia che scrive col telefono nascosto sotto la scrivania, con una coroncina",
 'c-chi-ti-scrive-ciao-bella-alle-4-di-notte': "un ragazzo sul divano al buio con occhiaie che manda un cuoricino, la luna alla finestra",
 'c-il-palestrato-che-si-fotografa-allo-spec': "un palestrato enorme in boxer a cuori che si fa il selfie allo specchio facendo il bicipite",
 'c-il-coinquilino-che-canta-nudo-sotto-la-d': "un ragazzo dentro la doccia con la tendina tirata fino alle spalle che canta con lo shampoo come microfono",
 'c-quello-che-fa-battute-sporche-a-ogni-fra': "un tizio che fa l'occhiolino tenendo una banana, sopracciglia che ballano",
 'c-quello-che-bacia-con-troppa-lingua': "un ragazzo con la lingua lunghissima a spirale da cartone animato e occhi chiusi",
 'c-il-tuo-ex-che-si-e-gia-fidanzato-dopo-du': "un ragazzo che si fa un selfie abbracciato a una nuova fidanzata, cuori ovunque, sorriso da schiaffi",
 'i-la-tua-cotta-che-finalmente-ti-ha-rispos': "una ragazza timida che stringe il telefono al petto con gli occhi a cuore",
 'i-il-personal-trainer-piu-bello-della-pale': "un personal trainer muscoloso e sorridente con fischietto e manubrio, aura scintillante",
 'i-due-sposini-in-luna-di-miele-non-disturb': "una porta d'albergo con il cartellino 'non disturbare' e cuoricini che escono da sotto la porta",
 'i-il-vicino-che-fa-yoga-nudo-in-terrazza': "un signore in posizione yoga coperto solo da piante in vaso messe strategicamente",
 'i-un-contadino-fiero-delle-sue-melanzane-g': "un contadino orgoglioso che abbraccia una melanzana più grande di lui",
 'i-la-bagnina-che-ti-ha-fatto-la-respirazio': "una bagnina col costume rosso, fischietto e salvagente che fa l'occhiolino",
 'i-il-tuo-appuntamento-perfetto-al-secondo-': "una ragazza elegante al tavolino con un calice di vino e le guance rosse, candela accesa",
}
inn = D['innocenti']; cat = D['cattivi']
inn_ok = [c for c in inn if not c.get('a')]
cat_ok = [c for c in cat if not c.get('a')]
assert len(INN) == len(inn_ok), (len(INN), len(inn_ok))
assert len(CAT) == len(cat_ok), (len(CAT), len(cat_ok))
DESC = {c['id']: d for c, d in zip(inn_ok, INN)}
DESC.update({c['id']: d for c, d in zip(cat_ok, CAT)})
for c in inn + cat:
    if c.get('a') and c['id'] not in EXTRA: print('manca la descrizione di', c['id'])
DESC.update(EXTRA)
ADULTI = {c['id'] for c in inn + cat if c.get('a')}
# le griglie già fatte NON cambiano mai: le carte nuove vanno in griglie nuove in fondo
GF = f'{R}/giochi/tram/griglie.json'
vecchie = json.load(open(GF))['griglie'] if os.path.exists(GF) else []
messe = {i for g in vecchie for i in g}
nuove = [c['id'] for c in inn + cat if c['id'] in DESC and c['id'] not in messe]
normali = [i for i in nuove if i not in ADULTI]; spinte = [i for i in nuove if i in ADULTI]
griglie_id = vecchie + [normali[i:i + 9] for i in range(0, len(normali), 9)] + [spinte[i:i + 9] for i in range(0, len(spinte), 9)]
json.dump({'griglie': griglie_id}, open(GF, 'w'), indent=1)
griglie = [[(i, None, DESC[i]) for i in g] for g in griglie_id]
carte = [c for g in griglie for c in g]
righe = ['# 🚋 Il Trauma del Tram: prompt per Gemini', '',
 f'{len(carte)} carte in {len(griglie)} immagini da 9. Le griglie 🔞 sono in versione allusiva e comica (Gemini non fa roba esplicita).', '',
 '## Come fare', '',
 '1. Apri una **chat nuova** di Gemini, allega 2-3 personaggi CACIARA interi e incolla il **Prompt di stile**.',
 '2. Poi incolla una griglia alla volta (si possono fare anche più griglie nella stessa chat).',
 '3. Controlla che i personaggi siano **9, nell\'ordine giusto** (riga per riga, da sinistra a destra) e ben staccati. Se no scrivi *"redo, exactly 9, in this order, well separated"*.',
 '4. Scarica l\'immagine e caricala su GitHub in `giochi/tram/originali/` con il nome **`griglia-01.png`**, `griglia-02.png`… (il numero della griglia qui sotto). Il robot ritaglia le carte da solo.',
 '5. Gli **sfondi** (2-4 diversi): stessa cartella, nomi `sfondo-1.png`, `sfondo-2.png`…', '',
 '## Prompt di stile (una volta per chat)', '', '```',
 'These images are my reference ART STYLE. Copy ONLY the style, never these characters, their faces or their clothes.',
 'Style to copy: chibi proportions (big head, small body), large shiny expressive eyes, soft cel shading with gentle gradients, thin clean dark outlines, glossy highlights, cute polished sticker look.',
 'Use this style for every image in this chat. No text, no letters, no logos, no watermark. Reply "ok" and wait.', '```', '',
 '## Sfondi', '', '```',
 'A horizontal 4:3 background in the same chibi style: a straight railway track crossing the whole image left to right in the lower third, seen from the side and slightly from above, touching both side edges at the same height. Soft pastel countryside behind it: rounded hills, a few fluffy trees, cute clouds. Empty: no people, no animals, no trains.',
 '```', '', 'Per gli altri sfondi cambia la parte "Soft pastel countryside…" con: *a cute Italian town square at sunset*, *a snowy mountain valley*, *a tropical beach with palm trees*.', '']
for n, g in enumerate(griglie, 1):
    righe += [f'## Griglia {n:02d}' + (' 🔞' if any(i in ADULTI for i, _, _ in g) else '') + f' → `griglia-{n:02d}.png`', '', '```',
      f'A {"3x3" if len(g) > 6 else "3x2" if len(g) > 3 else "1x3"} grid of exactly {len(g)} separate chibi characters' + ('' if len(g) == 9 else ' (leave any extra cell empty white)') + (', funny and cartoonish, allusive but NOT explicit, everyone decently covered' if any(i in ADULTI for i, _, _ in g) else '') + ', in the same style, on a plain pure white background with lots of white space between them. Each one full body, standing, facing the viewer, same size, feet on the same invisible line, no shadows, no ground, no frames, no text. Order row by row, left to right (descriptions in Italian):']
    righe += [f'{i}. {d}' for i, (_, _, d) in enumerate(g, 1)]
    righe += ['```', '']
open(f'{R}/giochi/tram/PROMPT_GEMINI.md', 'w').write('\n'.join(righe))
print(len(carte), 'carte,', len(griglie), 'griglie')
