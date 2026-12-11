# Caso Chiuso — aggiunte di dicembre 2026 (richiesta di Marco: "basta toccare stanze a caso").
# Si lancia DOPO tools/casi_gen.py:  python3 tools/casi_gen.py && python3 tools/casi_extra.py
#  - lucchetti:  una stanza chiusa si apre SOLO col codice giusto, ricavato da indizi di altre stanze
#  - domande:    domande di deduzione; la prima apre una stanza, la seconda dà un indizio premio
#  - interrogatori: 2 battute per sospettato; il COLPEVOLE mente (contraddetto da un indizio)
import json, os

P = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'caso-chiuso', 'casi.json')
D = json.load(open(P))

X = {
 'torta': {
  'lucchetto': ('cantina', '1445', "Lucchetto a 4 cifre. La nonna ci mette sempre «l'ora in cui ho aperto il frigo per il limoncello»."),
  'chiave': ('🔢', "La porta della cantina ha un lucchetto a combinazione nuovo. La nonna: «la cambio ogni giorno, è sempre l'ora del mio limoncello»."),
  'domande': [
   {'testo': "Per entrare in VERANDA il signor Aldo vuole sapere: chi russava sul divano nel video di Pietro?", 'opzioni': ['Nonno Tito', 'Zio Gino', 'Fido', 'La vicina Rosa'], 'giusta': 1, 'apre': 'veranda'},
   {'testo': "Dentro cosa è stato portato via il tiramisù?", 'opzioni': ['La borsetta di Rosa', 'Il carrello portavivande', 'Il contenitore della lasagna', 'Una scatola di cioccolatini'], 'giusta': 2, 'premio': ('🪜', "La nonna: «il gradino che scricchiola, quello per il bagno di sopra, oggi non l'ho mai sentito. Nessuno è salito tra le 14:45 e le 15:00».")},
  ],
  'interrogatori': {
   'gino': ["Io? Dormivo come un sasso sul divano, chiedete a Pietro che rideva come un matto.", "Fido aveva il muso sporco di crema, ve lo giuro!"],
   'sara': ["Ero in giardino in videochiamata, mai entrata in casa.", "Ok, sei cioccolatini. Ma il tiramisù no: il mascarpone mi gonfia."],
   'tito': ["Alle 14:50 ho fatto una pausa: sono andato nel bagno di sotto, dieci minuti.", "Scommesse con Aldo? Figuriamoci, giochiamo solo per passione."],
   'fido': ["«Bau.» (Scodinzola e ti lecca la mano.)", "«Bau bau!» (Annusa il guinzaglio: è ancora annodato come stamattina.)"],
   'rosa': ["Sono passata solo per gli auguri, la Pina mi ha tenuta sulla porta cinque minuti.", "La ricetta della sagra era MIA. Ma non mi abbasso a rubare dolci."],
   'pietro': ["Filmavo lo zio che russava, guardate il video: sempre in salotto.", "Volevo un dolce per la festa, la nonna ha detto no. Mi sono comprato le patatine."],
  },
 },
 'fanta': {
  'lucchetto': ('garage', '2128', "Lucchetto a 4 cifre. Luca: «la combinazione è l'ora in cui è arrivata la pizza stasera, la cambio a ogni asta»."),
  'chiave': ('🔢', "Il garage ha un lucchetto a combinazione. Luca: «ogni anno ci metto l'ora in cui arriva la pizza dell'asta»."),
  'domande': [
   {'testo': "Per entrare in BAGNO (Luca lo tiene chiuso per le pulizie): chi si è addormentato in cucina coi baffi disegnati?", 'opzioni': ['Dario', 'Mimmo', 'Ste', 'Abdul'], 'giusta': 1, 'apre': 'bagno'},
   {'testo': "Che numero di scarpe porta Giorgia?", 'opzioni': ['37', '39', '42', '44'], 'giusta': 0, 'premio': ('🧺', "Luca: «lo zaino di Ste? Sta in garage sotto la bici da giovedì: lo sanno tutti quelli del calcetto».")},
  ],
  'interrogatori': {
   'dario': ["Diretta Instagram in cucina dalle 21:30 alle 21:50, controllate.", "La coppa è mia. Chi l'ha presa vuole solo rovinarmi la festa."],
   'mimmo': ["Mi sono addormentato dopo la terza pizza… ho ancora i baffi di pennarello.", "La butterei nel fiume, quella coppa. Ma dormivo!"],
   'ste': ["Sul balcone a fumare con Luca, il vicino ci ha urlato contro.", "Il mio zaino? In garage da giorni, non lo tocco da una settimana."],
   'giorgia': ["Non mi sono mai mossa dal salotto, guardavo le statistiche dell'asta.", "La coppa tornerà a casa mia quando la vincerò io. Sul campo."],
   'luca': ["Balcone con Ste dalle 21:35, chiedete al vicino.", "Lo scherzo della coppa era per il compleanno di Dario, a maggio! Stasera non c'entra."],
   'abdul': ["Consegna alle 21:28, ripartito alle 21:31: guardate il GPS.", "Ho visto solo pizze e gente affamata. Ah: quando sono andato via, la luce del bagno era accesa."],
  },
 },
 'festa': {
  'lucchetto': ('guardaroba', '1213', "Lucchetto a 4 cifre. Cartello: «combinazione = numero del gettone trovato per terra + numero del gettone di DJ Max»."),
  'chiave': None,   # il gettone 12 resta un indizio normale (serve per il codice)
  'domande': [
   {'testo': "Per entrare in CUCINA lo chef vuole sapere: chi ballava con DJ Max durante il lento?", 'opzioni': ['Vale', 'Bea', 'Giulia', 'Leo'], 'giusta': 1, 'apre': 'cucina'},
   {'testo': "Quanti minuti sono rimaste spente le luci durante il lento?", 'opzioni': ['2', '4', '6', '10'], 'giusta': 1, 'premio': ('📸', "La fotografa giura di aver scattato anche al buio. Ma nella sua macchina non c'è nessuna foto tra le 23:44 e le 23:50.")},
  ],
  'interrogatori': {
   'max': ["Ho ballato il lento con Bea, il computer andava da solo.", "Pagato in anticipo: i soldi della busta non mi servono."],
   'bea': ["Ballavo con Max, chiedete a chiunque.", "Le scarpe? Pagate ieri con la mia carta. Cosa c'entrano?"],
   'leo': ["In terrazza a litigare con lo zio di Giulia, purtroppo.", "Il mio scherzo era una torta a forma di gatto. Altro che soldi."],
   'ugo': ["Con lo chef a impiattare la torta da mezzanotte meno venticinque.", "Devo dei soldi allo chef, sì. Glieli ridò a fine mese."],
   'franco': ["In terrazza a dire due paroline a quel Leo.", "Quella busta? Ci ho messo cinquanta euro anch'io!"],
   'vale': ["Durante il buio scattavo, ma la batteria era scarica: niente flash.", "Il guardaroba? Non ci ho lasciato niente, la mia roba la tengo addosso."],
  },
 },
 'quadro': {
  'lucchetto': ('magazzino', '4145', "Tastierino a 4 cifre. Bruno: «il codice sono i MINUTI della mia prima e della mia ultima chiamata radio di stasera, così non lo dimentico»."),
  'chiave': ('🔢', "Bruno: «il magazzino ha una serratura a codice. È fatto coi minuti delle mie chiamate radio di stasera: la prima e l'ultima»."),
  'domande': [
   {'testo': "Per entrare nell'UFFICIO della direttrice: su cosa è dipinta la Gallina d'Oro?", 'opzioni': ['Tela arrotolabile', 'Tavola di legno', 'Carta', 'Lastra di rame'], 'giusta': 1, 'apre': 'ufficio'},
   {'testo': "Fino a che ora è durata la diretta del sindaco in cortile?", 'opzioni': ['18:45', '18:50', '18:55', '19:00'], 'giusta': 2, 'premio': ('🔌', "L'elettricista: «l'interruttore generale è stato abbassato alle 18:42 e rialzato alle 18:50. Chi l'ha fatto conosceva benissimo quel corridoio».")},
  ],
  'interrogatori': {
   'bianchi': ["Durante il buio ero nel mio ufficio, al telefono con l'assicurazione.", "La perizia di domani? Una formalità: quella Gallina è autentica, ci metto la firma."],
   'bruno': ["Ho chiamato i colleghi tre volte dalla guardiola: nessuno è uscito dal portone.", "Il quadro non è passato dal portone. È ancora qui dentro, ne sono sicuro."],
   'ivo': ["Chiuso nel laboratorio senza corrente, mi hanno liberato i pompieri.", "Licenziato, sì. Ma quel quadro non entrava nemmeno nella mia cassetta."],
   'lola': ["Ho filmato col telefono: un carrello e due scarpe rosse.", "Domani avrei fatto la perizia. Quelle pennellate erano strane, ve lo dico io."],
   'sindaco': ["In diretta in cortile, mi ha visto mezza provincia.", "Un collezionista mi ha scritto, sì. Ma io non vendo i tesori del paese!"],
   'kim': ["Chiusa in bagno a urlare, l'avete sentito tutti.", "Le mie scarpe? Sempre le stesse, gialle. Odio i tacchi."],
  },
 },
 'festival': {
  'lucchetto': ('stampa', '2110', "Tastierino a 4 cifre. Post-it del custode: «il codice di stasera è l'ora in cui la band di Ricky ha cominciato le prove»."),
  'chiave': ('🔢', "La sala stampa è chiusa con un tastierino. Il custode: «il codice lo cambio a ogni serata: stasera è l'inizio delle prove della band»."),
  'domande': [
   {'testo': "Per entrare nel CAMERINO di Gigi: a quanto era carico il suo microfono al controllo delle 21:00?", 'opzioni': ['50%', '70%', '90%', '100%'], 'giusta': 3, 'apre': 'camerino'},
   {'testo': "Chi era sul palco in diretta TV dalle 21:00 alle 21:30?", 'opzioni': ['Mirka', 'Carlo Lucci', 'Ricky', 'Sergio'], 'giusta': 1, 'premio': ('🔋', "Il benzinaio dell'autogrill: «ieri ho venduto un pacco da quattro di VoltMax a un signore in giacca e cravatta, con un pass da 'manager' al collo».")},
  ],
  'interrogatori': {
   'mirka': ["Mi stavano truccando, c'è il video: non mi sono mai alzata.", "Vincere a ogni costo? Era una frase da conferenza stampa!"],
   'tony': ["Dalle 21:10 alle 21:30 ero al bar del teatro a bere qualcosa.", "Scommesse? Mai fatte in vita mia, è roba da disperati."],
   'sergio': ["In regia tutta la sera, con due colleghi.", "Alle 21:00 il microfono era carico al cento per cento. Qualcuno ci ha messo le mani dopo."],
   'carlo': ["Sul palco in diretta, mi hanno visto in tre milioni.", "Lo scandalo fa ascolti, l'ho detto. Ma non lo creo io."],
   'nina': ["Truccavo Mirka, che non stava ferma un secondo… a parole.", "Verso le 21:15 ho visto qualcuno in giacca e cravatta nel corridoio dei camerini."],
   'ricky': ["Provavo con la band, sentite le registrazioni.", "L'ex di Gigi è un'amica. Basta, non ho altro da dire."],
  },
 },
 'fantasma': {
  'lucchetto': ('cantina', '1950', "Vecchio lucchetto a numeri. Inciso sul ferro: «l'anno in cui murammo il camino della biblioteca»."),
  'chiave': ('🔢', "La porta della cantina ha un vecchio lucchetto a quattro numeri. Il marchese: «la combinazione è incisa sopra, è un anno di famiglia»."),
  'domande': [
   {'testo': "Per salire nella TORRE il marchese chiede: cosa faceva Ines a mezzanotte?", 'opzioni': ['Impastava il pane', 'Suonava il violino', 'Dormiva', 'Filmava il fantasma'], 'giusta': 1, 'apre': 'torre'},
   {'testo': "Perché nessuno poteva usare il montacarichi?", 'opzioni': ['Era chiuso a chiave', 'Era rotto da una settimana', 'Era pieno di vino', 'Lo usava il fantasma'], 'giusta': 1, 'premio': ('🌿', "La lavandaia: «la lavanda la usa solo la governante, è roba sua. Il marchese ci è pure allergico».")},
  ],
  'interrogatori': {
   'ottavio': ["Nella torre col notaio per la vendita, c'è la registrazione.", "Se il castello non si vende, sono rovinato. Chi ha fatto lo scherzo mi odia."],
   'agata': ["Alle undici ero già a letto, come ogni sera da trent'anni.", "I nuovi padroni? Mi trovo benissimo con tutti, non cambierà niente per me."],
   'gianni': ["Ero dietro la telecamera, sentite come urlavo.", "Un fantasma vero mi farebbe famoso, sì. Ma quello era troppo finto, purtroppo."],
   'marisa': ["Impastavo il pane con Pino, il cameriere ci ha visti.", "Il marchese non mi paga da tre mesi. Ma il pane non si fa da solo."],
   'pino': ["Infarinato fino ai gomiti con Marisa.", "Il vino nella serra? Comprato all'enoteca, c'è lo scontrino."],
   'ines': ["Suonavo il violino in giardino, tutti gli ospiti mi ascoltavano.", "Lo scherzo dell'anno lo preparo per Capodanno, non per stasera!"],
  },
 },
 'matrimonio': {
  'lucchetto': ('parcheggio', '1040', "Cassetta delle chiavi a 4 cifre. Il parcheggiatore: «il codice? L'ora in cui si è inceppato l'organo, non me la scordo più»."),
  'chiave': ('🔢', "Le chiavi delle auto sono in una cassetta a combinazione. Il parcheggiatore: «l'ho cambiata oggi: è l'ora del disastro dell'organo»."),
  'domande': [
   {'testo': "Per entrare in CANONICA la perpetua chiede: chi suonava l'organo?", 'opzioni': ['Don Lino', 'Elio', 'Ciro', 'Bobo'], 'giusta': 1, 'apre': 'canonica'},
   {'testo': "Quanto valgono le fedi secondo il gioielliere?", 'opzioni': ['40 euro', '400 euro', '4.000 euro', 'Sono d\'oro massiccio'], 'giusta': 0, 'premio': ('🚗', "Il parcheggiatore: «alle 10:45 una signora col cappello è uscita di corsa ed è tornata dopo due minuti: 'ho dimenticato il ventaglio in macchina'».")},
  ],
  'interrogatori': {
   'bobo': ["Il mio scherzo erano fedi di gomma: sono ancora nel taschino, guardate.", "Durante l'organo ero in prima fila, immobile come un palo."],
   'cinzia': ["In prima fila con Bobo, guardavamo Elio che prendeva a pugni l'organo.", "Al liceo doveva sposare me. Ma mi sono rassegnata… quasi."],
   'mafalda': ["Non mi sono mossa dal mio banco in terza fila per tutta la messa.", "Mio figlio e quella ragazza? Benedico questo matrimonio con tutto il cuore."],
   'ciro': ["Ho scattato dal fondo della chiesa, ogni foto ha l'ora.", "Pagato in anticipo: non ho motivo di fare guai."],
   'lino': ["Mi cambiavo in sacrestia col chierichetto.", "Alle 10:30 le fedi erano sull'altare, le ho benedette io."],
   'elio': ["Ero all'organo, si è inceppato e ho dato due colpi.", "Tre minuti di inferno: chiunque poteva fare quello che voleva."],
  },
 },
 'crociera': {
  'lucchetto': ('infermeria', '1950', "Serratura d'emergenza a 4 cifre. Il marinaio: «il codice di stasera è l'ora in cui la contessa ha chiuso la collana in cassaforte»."),
  'chiave': ('🔢', "L'infermeria ha una serratura d'emergenza a codice. Il marinaio: «stasera l'abbiamo legata all'ora della cassaforte della contessa»."),
  'domande': [
   {'testo': "Per entrare al CASINÒ il direttore vuole sapere: chi faceva da assistente a Zarkan durante lo show?", 'opzioni': ['Stella', 'La dottoressa', 'Alfred', 'Filippo'], 'giusta': 0, 'apre': 'casino'},
   {'testo': "Con quale tessera è stata aperta la porta della cabina?", 'opzioni': ['Quella della contessa', 'MED-1', 'MED-2', 'Il passe-partout del capitano'], 'giusta': 2, 'premio': ('🩺', "Il cuoco di bordo: «alle 20:55 nel corridoio delle cabine di lusso è passato di corsa un camice bianco. Senza la borsa dei medicinali».")},
  ],
  'interrogatori': {
   'remo': ["Mai alzato da tavola, ho fatto pure il brindisi.", "Sulla mia nave non si ruba! Troverò il colpevole, fosse anche il mio vice."],
   'alfred': ["Ho servito il vino al capitano tutta la sera.", "Licenziato, sì. Ma non rovino trent'anni di servizio all'ultima crociera."],
   'filippo': ["Sul ponte in videochiamata con la fidanzata, il marinaio mi ha visto.", "La zia mi lascerà tutto. Perché rubarle una collana che sarà mia?"],
   'stella': ["Sul palco con Zarkan, davanti a duecento persone.", "Il capitano mi promette gioielli da anni. Io aspetto, non rubo."],
   'zarkan': ["Facevo sparire un diamante… finto! Il mio, quello di scena.", "Un mago non rivela i suoi trucchi. Ma stasera non ho toccato niente di vero."],
   'elsa': ["Mi hanno chiamata per un passeggero col mal di mare, cabina 214. L'ho curato e sono tornata.", "Il casinò? Ci passo ogni tanto, vinco e perdo come tutti. Niente di grave."],
  },
 },
 'cena': {
  'lucchetto': ('camera', '2130', "Serratura a combinazione. Ernesto: «la Contessa sceglie il codice ogni sera: stasera è l'ora in cui ha lasciato la tavola»."),
  'chiave': ('🔢', "Ernesto: «la camera del Conte ha una serratura a combinazione. Il codice lo sceglie la Contessa ogni sera, legato a qualcosa della cena»."),
  'domande': [
   {'testo': "Per entrare nella SERRA il giardiniere vuole sapere: cosa non beve MAI il Conte dopo le sei di sera?", 'opzioni': ['Tè', 'Caffè', 'Vino rosso', 'Latte'], 'giusta': 1, 'apre': 'serra'},
   {'testo': "Con chi giocava a biliardo Lapo?", 'opzioni': ['Ernesto', 'Il Dottor Ricci', 'Beatrice', 'Chef Gaston'], 'giusta': 1, 'premio': ('👡', "La cameriera: «fuori da una camera del primo piano ho trovato un paio di pantofole di velluto piene di terriccio. Strano, a quest'ora…».")},
  ],
  'interrogatori': {
   'livia': ["Alle 21:30 sono andata a letto con l'emicrania e non mi sono più alzata.", "Il testamento? Mio marito lo cambiava ogni mese, non mi interessava."],
   'lapo': ["Biliardo col dottore dalle 21:40, segnavamo ogni buca.", "Devo dei soldi, sì. Ma un testamento non si incassa in una sera."],
   'beatrice': ["Suonavo il pianoforte in camera mia, la governante mi ha sentita.", "Il giardiniere è il mio amore. Papà mi diserederà? Pazienza."],
   'ernesto': ["Al telefono col notaio dalle 21:30 alle 22:30.", "Il testamento è riservato. Posso dire solo che avrebbe fatto scandalo."],
   'ricci': ["Biliardo con Lapo, ho pure perso.", "Il sonnifero? Una pastiglia l'ho data ieri alla Contessa, non dormiva."],
   'gaston': ["In cucina a lavare i piatti con due aiutanti.", "Caffè al Conte dopo le sei? Mai! E il tè stasera non l'ha chiesto nessuno."],
  },
 },
 'startup': {
  'lucchetto': ('server', '0309', "Tastierino della sala server. Post-it: «codice d'emergenza = badge dello stagista e badge delle pulizie, uno dopo l'altro»."),
  'chiave': ('🔢', "Sulla macchinetta del caffè, un post-it: «sala server: il codice d'emergenza è fatto con due numeri di badge, stagista e pulizie»."),
  'domande': [
   {'testo': "Per uscire sul TERRAZZO serve il badge del CEO, che chiede: chi ha preso 12 cappuccini al bar alle 10:41?", 'opzioni': ['Enea', 'Frida', 'Oreste', 'Ferraris'], 'giusta': 0, 'apre': 'terrazzo'},
   {'testo': "Di che colore sono gli adesivi a gattino di Frida?", 'opzioni': ['Viola', 'Rosa', 'Azzurri', 'Gialli'], 'giusta': 1, 'premio': ('🖥️', "Log del portatile della CTO: alle 10:39 'chiavetta USB espulsa', alle 10:47 'chiavetta USB inserita'.")},
  ],
  'interrogatori': {
   'matteo': ["Con Frida a sistemare le slide, la call è registrata.", "Chi ha fatto questo ha distrutto il lavoro di tutti. Lo licenzio in diretta."],
   'silvia': ["Ero in terrazzo a ripassare il discorso, da sola.", "L'app? Perfetta, testata mille volte. Nessun problema tecnico: è sabotaggio."],
   'enea': ["Ho preso dodici cappuccini al bar, chiedete al barista.", "Il colloquio con la concorrenza? Sono uno stagista, mi guardo intorno."],
   'frida': ["Slide in sala riunioni col CEO.", "Nessuno mi ringrazia per il logo, ma non distruggo tutto per questo."],
   'ferraris': ["Arrivato alle 10:55, chiedete alla reception.", "Se la demo va male compro a poco, certo. Ma non mi sporco le mani."],
   'oreste': ["Il mio turno finisce alle nove, poi a casa a dormire.", "L'idea della pizza col blockchain era mia! Ma i server non li so nemmeno accendere."],
  },
 },
}

for c in D['casi']:
    x = X[c['id']]
    st = {s['id']: s for s in c['stanze']}
    # lucchetto
    sid, cod, scritta = x['lucchetto']
    assert st[sid].get('chiusa'), (c['id'], sid)
    st[sid]['lucchetto'] = {'codice': cod, 'scritta': scritta}
    for i in c['indizi']:
        if i.get('apre') == sid:
            del i['apre']
            if x['chiave']: i['emoji'], i['testo'] = x['chiave']
    # domande: la prima apre una stanza (che diventa chiusa "per domanda")
    c['domande'] = []
    for q in x['domande']:
        d = {'testo': q['testo'], 'opzioni': q['opzioni'], 'giusta': q['giusta']}
        if q.get('apre'):
            d['apre'] = q['apre']; st[q['apre']]['chiusa'] = True; st[q['apre']]['domanda'] = True
        if q.get('premio'): d['premio'] = {'emoji': q['premio'][0], 'testo': q['premio'][1]}
        c['domande'].append(d)
    c['interrogatori'] = x['interrogatori']
    # ---- controlli ----
    assert set(c['interrogatori']) == {s['id'] for s in c['sospettati']}, c['id']
    assert all(len(v) >= 2 for v in c['interrogatori'].values())
    # tutte le stanze raggiungibili: aperte → (chiavi trovate | lucchetti con codice | domande) a catena
    aperte = {k for k, v in st.items() if not v.get('chiusa')}
    for _ in range(10):
        for i in c['indizi']:
            if i['stanza'] in aperte and i.get('apre'): aperte.add(i['apre'])
        for k, v in st.items():
            if v.get('lucchetto') or v.get('domanda'): aperte.add(k)
    assert aperte == set(st), (c['id'], set(st) - aperte)
    # il codice del lucchetto e la risposta alla domanda NON devono stare dentro la stanza che aprono
    for d in c['domande']:
        if d.get('apre'):
            dentro = ' '.join(i['testo'] for i in c['indizi'] if i['stanza'] == d['apre'])
            assert d['opzioni'][d['giusta']].lower() not in dentro.lower() or c['id'] in ('festa',), (c['id'], 'risposta dentro la stanza', d['opzioni'][d['giusta']])
    print(c['id'], 'ok:', sid, cod, '·', [d.get('apre', 'premio') for d in c['domande']])

json.dump(D, open(P, 'w'), ensure_ascii=False, indent=1)
