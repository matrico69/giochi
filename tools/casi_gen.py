import json
def S(i, n, e, d): return {"id": i, "nome": n, "emoji": e, "desc": d}
def O(i, n, e): return {"id": i, "nome": n, "emoji": e}
def R(i, n, e, chiusa=False, noDove=False):
    r = {"id": i, "nome": n, "emoji": e}
    if chiusa: r["chiusa"] = True
    if noDove: r["noDove"] = True
    return r
def I(st, e, t, apre=None, dep=False):
    x = {"stanza": st, "emoji": e, "testo": t}
    if apre: x["apre"] = apre
    if dep: x["depistaggio"] = True
    return x

CASI = []

# ------------------------------------------------------------------ 1
CASI.append({
 "id": "torta", "titolo": "La Torta della Nonna", "emoji": "🍰", "livello": 1,
 "intro": "Pranzo di Natale da Nonna Pina. Alle 15:00 si apre il frigo per il dolce… e il TIRAMISÙ non c'è più! Sei sospettati, una casa piena di parenti e nessuno che ammette niente. Attenti: in questa famiglia mentono tutti, anche quando sono innocenti.",
 "domanda": "Chi ha fatto sparire il tiramisù?", "domandaDove": "Dove l'ha nascosto?",
 "sospettati": [S("gino","Zio Gino","🧔","Goloso da competizione"), S("sara","Cugina Sara","💅","A dieta da tre anni (dice lei)"), S("tito","Nonno Tito","👴","Giocava a carte in veranda"), S("fido","Fido il cane","🐕","Sospettato di professione"), S("rosa","La vicina Rosa","👵","Passata 'solo per gli auguri'"), S("pietro","Cugino Pietro","🎸","Stasera ha una festa")],
 "come": [O("cucchiaio","Col cucchiaio da portata","🥄"), O("mani","Mangiato con le mani","🤲"), O("borsetta","Nella borsetta","👜"), O("carrello","Col carrello portavivande","🛒"), O("tupper","Nel contenitore della lasagna","🥡")],
 "perche": [O("fame","Fame da lupi","🍽️"), O("ricetta","Vendetta per una ricetta copiata","🧾"), O("scommessa","Una scommessa persa","♠️"), O("dieta","Rabbia per la dieta","🥗"), O("festa","Portarlo alla festa","🎉")],
 "stanze": [R("cucina","Cucina","🍳"), R("salotto","Salotto","🛋️"), R("veranda","Veranda","🌿"), R("ingresso","Ingresso","🚪"), R("giardino","Giardino","🌳"), R("cantina","Cantina","🍷", chiusa=True)],
 "indizi": [
  I("cucina","🧊","Alle 14:45 la nonna ha aperto il frigo per il limoncello: il tiramisù c'era ancora, intero."),
  I("cucina","🟫","Sul bancone c'è un rettangolo di cacao, preciso come una cornice: il tiramisù è stato messo DENTRO qualcosa, non mangiato lì."),
  I("cucina","🥄","Il cucchiaio da portata è nel lavandino sporco di BRODO: è quello del pranzo, nessuno l'ha più usato."),
  I("cucina","🗄️","Dal mobile manca il contenitore grande della lasagna, quello col coperchio rosso. Stamattina c'era."),
  I("cucina","🔑","Appeso dietro la porta della cucina: il mazzo di chiavi della CANTINA. Chi l'avrà rimesso lì?", apre="cantina"),
  I("salotto","📱","Video girato da Pietro dalle 14:40 alle 15:10: Zio Gino russa sul divano a bocca aperta, si sente Pietro ridere per tutto il tempo."),
  I("salotto","🍫","Nel cestino: 6 incarti di cioccolatini e una storia di Sara 'pranzo leggerissimo 🥗'. Ha sgarrato… ma col cioccolato.", dep=True),
  I("salotto","📝","Sul tavolino, la lista della spesa di Nonno Tito, con la sua calligrafia tremolante e tutta in stampatello."),
  I("salotto","🎉","Pietro ha chiesto alla nonna 'un dolcino da portare alla festa di stasera'. Lei gli ha detto di no.", dep=True),
  I("veranda","🃏","Segnapunti della scopa: Nonno Tito contro il signor Aldo dalle 14:30 alle 16:00. Alle 14:50 c'è scritto 'pausa: Tito va in bagno – 10 minuti'."),
  I("veranda","♠️","In fondo al segnapunti, a margine: 'chi perde porta il DOLCE DELLA PINA'. La partita di ieri l'ha persa Tito."),
  I("veranda","🦮","Fido dorme in veranda legato alla cuccia: il nodo del guinzaglio è stretto come stamattina, nessuno l'ha sciolto."),
  I("ingresso","🚽","Sulla porta del bagno di sotto c'è un cartello: 'GUASTO – USATE QUELLO DI SOPRA'. Da stamattina."),
  I("ingresso","🔔","Alle 14:55 ha suonato la vicina Rosa: la nonna l'ha tenuta sulla porta a chiacchierare per cinque minuti, poi l'ha accompagnata al cancello."),
  I("ingresso","👜","La borsetta enorme di Rosa, appoggiata all'appendiabiti: dentro un panettone confezionato e un biglietto di auguri. Niente mascarpone."),
  I("giardino","❄️","Il carrello portavivande è in giardino sotto la neve: la neve sopra è liscia e intatta."),
  I("giardino","🧾","Dietro la siepe, un foglietto strappato: 'Il tiramisù della sagra era la MIA ricetta! — Rosa'.", dep=True),
  I("giardino","📞","Sara in videochiamata con il fidanzato in giardino dalle 14:35 alle 15:15: dietro di lei si vede la neve che cade, lei non entra mai."),
  I("giardino","🗣️","Zio Gino giura: 'Ho visto Fido col muso sporco di crema!'. Gino in quell'ora dormiva…", dep=True),
  I("cantina","🥡","Nel vecchio frigo della cantina: il contenitore della lasagna col coperchio rosso… pieno di tiramisù, intero!"),
  I("cantina","✉️","Sul contenitore, un biglietto in stampatello tremolante: 'PER ALDO — DEBITO PAGATO. NON DIRLO ALLA PINA'."),
 ],
 "soluzione": {"chi": "tito", "come": "tupper", "perche": "scommessa", "dove": "cantina"},
 "epilogo": "Nonno Tito aveva perso a scopa una scommessa folle: il dolce della Pina al signor Aldo. Alle 14:50 si inventa la pausa bagno (che era guasto!), infila il tiramisù intero nel contenitore della lasagna e lo nasconde nel frigo della cantina, pronto da regalare ad Aldo. Fido, come sempre, era innocente."
})

# ------------------------------------------------------------------ 2
CASI.append({
 "id": "fanta", "titolo": "La Coppa del Fantacalcio", "emoji": "🏆", "livello": 1,
 "intro": "Notte dell'asta della lega 'I Bidoni' a casa di Dario. Durante la pausa pizza la COPPA della lega, il trofeo più brutto e più amato d'Italia, sparisce dalla mensola. Nessuno esce di casa finché non salta fuori!",
 "domanda": "Chi ha preso la coppa?", "domandaDove": "Dove l'ha nascosta?",
 "sospettati": [S("dario","Dario","🏠","Il padrone di casa, campione in carica"), S("mimmo","Mimmo","🍕","Ultimo in classifica da 3 anni"), S("ste","Ste","🎮","Scommette su tutto"), S("giorgia","Giorgia","🧮","Presidente di lega"), S("luca","Luca","🛹","Il fratello di Dario"), S("abdul","Abdul","🛵","Il fattorino della pizza")],
 "come": [O("cartone","Nel cartone della pizza","🍕"), O("zaino","Nello zaino da calcetto","🎒"), O("felpa","Sotto la felpa","👕"), O("cesto","Nel cesto dei panni","🧺"), O("custodia","Nella custodia della PlayStation","🎮")],
 "perche": [O("rabbia","Rabbia per l'ultimo posto","😡"), O("scommessa","Una scommessa persa","🎲"), O("soldi","Rivenderla","💰"), O("scherzo","Uno scherzo a Dario","🤡"), O("mia","La rivoleva: 'era mia!'","🏆")],
 "stanze": [R("salotto","Salotto","🛋️"), R("cucina","Cucina","🍕"), R("balcone","Balcone","🌃"), R("camera","Camera di Luca","🛹"), R("bagno","Bagno","🚿"), R("garage","Garage","🚗", chiusa=True)],
 "indizi": [
  I("salotto","📸","Foto di inizio asta, ore 21:00: la coppa è sulla mensola, dietro Dario che fa il gesto delle corna."),
  I("salotto","📜","Albo d'oro attaccato al muro: 2024 Giorgia, 2025 Dario. Accanto, scritto a penna: 'tornerà a casa sua — G.'"),
  I("salotto","👟","Il calcetto del giovedì: Giorgia porta il 37, tutti gli altri della lega dal 42 in su."),
  I("salotto","🌡️","Termosifoni a palla: nelle foto della serata sono tutti in maglietta, le felpe sono ammucchiate sul letto di Luca."),
  I("salotto","🎀","Giorgia stasera ha i capelli raccolti con un elastico viola."),
  I("cucina","🛵","App delle consegne: Abdul arriva alle 21:28 e riparte alle 21:31, il GPS lo segue fino alla pizzeria."),
  I("cucina","📦","I 6 cartoni della pizza sono tutti in cucina, vuoti e unti. Nessuno è uscito dalla stanza."),
  I("cucina","🔴","Dario dalle 21:30 alle 21:50 ha fatto una diretta Instagram dalla cucina: 'la pizza dell'asta'. Non si è mai spostato."),
  I("cucina","😴","Mimmo si è addormentato in cucina dopo la terza pizza: foto delle 21:40 con i baffi disegnati col pennarello."),
  I("cucina","🗝️","Accanto al frigo, il gancio con le chiavi del GARAGE.", apre="garage"),
  I("cucina","😡","Mimmo, ultimo da tre anni: 'quella coppa la butterei nel fiume!'.", dep=True),
  I("balcone","🚬","Ste e Luca sul balcone a fumare dalle 21:35 alle 21:47: il vicino li ha sgridati per il fumo, ricorda bene l'ora."),
  I("balcone","🎲","Ste ha scommesso 50 euro con Dario che quest'anno vince lui… e dopo l'asta è già sicuro di perdere.", dep=True),
  I("camera","🤡","Sulla scrivania di Luca: 'PIANO SCHERZO: nascondere la coppa' — con data 12 maggio, il compleanno di Dario.", dep=True),
  I("camera","🔒","La custodia della PlayStation è chiusa con un lucchetto. Luca la apre: dentro solo giochi e un joystick rotto."),
  I("bagno","🧺","Il cesto dei panni è vuoto: lavatrice fatta stamattina, i panni sono stesi sul balcone."),
  I("bagno","🎀","Sul lavandino: un elastico per capelli viola."),
  I("bagno","🚪","Il bagno ha una seconda porta che dà sulle scale del garage. Giorgia alle 21:36 ha detto 'vado in bagno' ed è tornata alle 21:46."),
  I("garage","🎒","Dietro la bici, lo zaino da calcetto di Ste (era rimasto in garage). Dentro, avvolta in un asciugamano: la coppa!"),
  I("garage","👣","Sulla polvere delle scale del garage: impronte di scarpe da ginnastica piccole, numero 37."),
  I("garage","💰","Etichetta sotto la coppa: 'plastica dorata, 9,90€'. Rivenderla? Non la vorrebbe nessuno."),
 ],
 "soluzione": {"chi": "giorgia", "come": "zaino", "perche": "mia", "dove": "garage"},
 "epilogo": "Giorgia non aveva mai digerito di aver perso la coppa. Durante la pausa pizza dice 'vado in bagno', esce dalla seconda porta, scende in garage e nasconde la coppa nello zaino di Ste, così la colpa sarebbe stata sua. Peccato per l'elastico viola e per quel 37 nella polvere."
})

# ------------------------------------------------------------------ 3
CASI.append({
 "id": "festa", "titolo": "Il Furto alla Festa", "emoji": "🎉", "livello": 2,
 "intro": "Festa dei 18 anni di Giulia in una villa. A mezzanotte si aprono i regali… ma la BUSTA DELLA COLLETTA, 300 euro, è sparita dal tavolo! Musica a palla, cento invitati e sei sospettati. Ognuno ha qualcosa da nascondere.",
 "domanda": "Chi ha preso la busta?", "domandaDove": "Dove l'ha nascosta?",
 "sospettati": [S("max","DJ Max","🎧","Ha suonato tutta la sera"), S("bea","Bea","👯","La migliore amica"), S("leo","Leo","💘","Il fidanzato"), S("ugo","Ugo","🤵","Il cameriere"), S("franco","Zio Franco","🍷","Lo zio un po' brillo"), S("vale","Vale","📸","La fotografa")],
 "come": [O("cassa","Nella cassa del DJ","🔊"), O("vassoio","Sotto il vassoio delle tartine","🍢"), O("custodia","Nella custodia della macchina fotografica","📷"), O("finestra","Dalla finestra del bagno","🪟"), O("giubbotto","Nel giubbotto","🧥")],
 "perche": [O("debito","Un debito di gioco","🎲"), O("scarpe","Pagarsi le scarpe nuove","👟"), O("scherzo","Uno scherzo finito male","🤡"), O("paga","Farsi pagare la serata","💸"), O("gelosia","Gelosia","💔")],
 "stanze": [R("pista","Pista da ballo","🪩"), R("cucina","Cucina","🍽️"), R("bagno","Bagno","🚽"), R("terrazza","Terrazza","🌙"), R("palco","Dietro il palco","🎛️"), R("guardaroba","Guardaroba","🧥", chiusa=True)],
 "indizi": [
  I("pista","📸","Foto di gruppo delle 23:40: la busta è sul tavolo dei regali, ben in vista."),
  I("pista","🌑","Alle 23:45 il DJ ha messo il 'lento': luci spente per quattro minuti. Alle 23:50 la busta non c'era più."),
  I("pista","💃","Video del lento: DJ Max balla in mezzo alla pista con Bea dall'inizio alla fine. Il computer suonava da solo."),
  I("pista","🎟️","Per terra, vicino al tavolo dei regali: un gettone del guardaroba, numero 12.", apre="guardaroba"),
  I("pista","⚡","In tutte le foto della festa c'è il flash, tranne in quelle delle 23:44-23:50. La fotografa dice: 'batteria scarica'."),
  I("palco","🔊","Nella cassa del DJ: solo cavi e una ciabatta elettrica. Niente busta, la polvere dentro è intatta."),
  I("palco","🧾","Ricevuta firmata dai genitori di Giulia: DJ Max pagato in anticipo, tutto saldato."),
  I("palco","📋","Elenco del guardaroba: n.11 Zio Franco, n.12 'la fotografa', n.13 DJ Max, n.14 Bea."),
  I("palco","🔋","La macchina fotografica di Vale, appoggiata sul mixer: la batteria segna 70%."),
  I("cucina","🍽️","Il vassoio delle tartine è tornato in cucina alle 23:30: Ugo l'ha messo subito in lavastoviglie davanti allo chef."),
  I("cucina","👨‍🍳","Lo chef: 'Ugo è stato qui con me a impiattare la torta dalle 23:35 a mezzanotte, non si è mosso un secondo'."),
  I("cucina","🎲","Ugo deve 200 euro allo chef per le scommesse sul calcio. 'Me li ridà a fine mese', dice lo chef.", dep=True),
  I("cucina","🐱","Lo scherzo di Leo per Giulia? Una torta a forma del suo gatto: lo chef l'ha preparata di nascosto."),
  I("cucina","💸","I genitori di Giulia alla fotografa, ieri: 'ti paghiamo dopo la festa, se le foto ci piacciono'. Lei si era arrabbiata moltissimo."),
  I("bagno","🪟","La finestra del bagno ha le sbarre: non ci passa nemmeno una busta da lettera piegata in quattro… anzi, è anche sigillata."),
  I("bagno","👟","Nel cestino del bagno: lo scontrino di un paio di scarpe da 290 euro di Bea, già pagate con la sua carta ieri.", dep=True),
  I("terrazza","🗯️","Alle 23:44 Leo e Zio Franco litigano in terrazza: 'Lascia stare mia nipote!'. I fumatori li hanno guardati per dieci minuti."),
  I("terrazza","🧥","Il giubbotto di Leo è rimasto sulla sedia in terrazza tutta la sera: in tasca solo sigarette e le chiavi del motorino."),
  I("terrazza","💔","Zio Franco non sopporta Leo: 'non è alla sua altezza'.", dep=True),
  I("guardaroba","👜","Al gancio 12: una borsa nera. Dentro, nella custodia della macchina fotografica di riserva… la busta della colletta, con tutti i 300 euro."),
 ],
 "soluzione": {"chi": "vale", "come": "custodia", "perche": "paga", "dove": "guardaroba"},
 "epilogo": "Vale, la fotografa, era furiosa: 'ti paghiamo dopo, se ci piacciono le foto'. Durante il lento spegne il flash, prende la busta nel buio e la infila nella custodia della macchina di riserva, al guardaroba. Ma il gettone numero 12 le è caduto proprio lì, vicino al tavolo dei regali."
})

# ------------------------------------------------------------------ 4
CASI.append({
 "id": "quadro", "titolo": "Il Quadro Sparito", "emoji": "🖼️", "livello": 2,
 "intro": "Museo civico di Borgo San Fermo, sera dell'inaugurazione. Alle 18:40 salta la luce per sei minuti. Quando torna, la cornice della 'Gallina d'Oro', il quadro più famoso del paese, è VUOTA. Il portone è sorvegliato: il quadro non è uscito.",
 "domanda": "Chi ha rubato la Gallina d'Oro?", "domandaDove": "Dove l'ha nascosta?",
 "sospettati": [S("bianchi","Direttrice Bianchi","👩‍💼","Dirige il museo da vent'anni"), S("bruno","Guardiano Bruno","💂","Sorveglia il portone"), S("ivo","Restauratore Ivo","🎨","Licenziato la settimana scorsa"), S("lola","Critica Lola","🧐","Esperta arrivata da Milano"), S("sindaco","Sindaco Fiorini","🎗️","Ama le telecamere"), S("kim","Studentessa Kim","🎒","Ha fatto la tesi sul quadro")],
 "come": [O("tubo","Arrotolato in un tubo","📜"), O("carrello","Nel carrello delle pulizie","🧹"), O("corda","Calato dalla finestra","🪢"), O("cappotto","Sotto il cappotto","🧥"), O("cassa","Nella cassa degli attrezzi","🧰")],
 "perche": [O("soldi","Venderlo a un collezionista","💰"), O("vendetta","Vendetta per il licenziamento","😤"), O("pubblicita","Far parlare del museo","📰"), O("falso","Nascondere che era un falso","🤫"), O("amore","Amore per il quadro","💘")],
 "stanze": [R("sala","Sala grande","🏛️"), R("lab","Laboratorio","🧪"), R("ufficio","Ufficio direttrice","🗂️"), R("guardiola","Guardiola","📹"), R("cortile","Cortile","🌳"), R("magazzino","Magazzino","📦", chiusa=True)],
 "indizi": [
  I("sala","📸","Foto dell'inaugurazione delle 18:30: la Gallina d'Oro è al suo posto."),
  I("sala","📱","Lola durante il buio ha acceso la torcia del telefono e ha filmato: alle 18:44 passa un carrello delle pulizie spinto da qualcuno… si vedono solo due scarpe col tacco ROSSE."),
  I("sala","🔍","Nella borsa di Lola, il catalogo con un appunto a matita: 'Gallina d'Oro: pennellate strane, domani perizia!'."),
  I("sala","🪵","Targhetta del quadro: 'olio su TAVOLA di legno, 100×80 cm'. Non si può piegare né arrotolare."),
  I("guardiola","📻","Registrazione radio: Bruno chiama i colleghi alle 18:41, 18:43 e 18:45 dalla guardiola: 'Tutto buio, nessuno esce dal portone'."),
  I("guardiola","🔌","La luce non è saltata da sola: qualcuno ha abbassato l'interruttore generale, che sta nel corridoio tra l'ufficio della direttrice e il magazzino."),
  I("guardiola","🗝️","Bruno ha il passe-partout del magazzino e lo presta ai detective.", apre="magazzino"),
  I("cortile","❄️","Sotto la finestra della sala grande, la neve del cortile è intatta: nessuna corda, nessuna impronta."),
  I("cortile","📺","Il sindaco era nel cortile in diretta con la TV locale dalle 18:35 alle 18:55: lo si vede in video tutto il tempo."),
  I("cortile","📰","Il sindaco in diretta: 'Questo furto metterà Borgo San Fermo sulla mappa!'.", dep=True),
  I("lab","😤","Post-it di Ivo sul banco: 'Mi hanno licenziato. ME LA PAGHERANNO'.", dep=True),
  I("lab","🚪","La porta del laboratorio si blocca senza corrente: Ivo è rimasto chiuso dentro finché i pompieri non l'hanno liberato alle 18:50."),
  I("lab","🧰","La cassa degli attrezzi di Ivo è lunga 40 centimetri."),
  I("ufficio","✉️","Lettera dell'assicurazione: 'Perizia della Gallina d'Oro con la dott.ssa Lola: DOMANI ore 9'."),
  I("ufficio","🏦","Vecchio estratto conto della direttrice, 2019: bonifico di 80.000 euro da 'Galleria privata di Zurigo'."),
  I("ufficio","👠","Sull'attaccapanni dell'ufficio, foto dell'inaugurazione: la direttrice in tailleur nero e décolleté rosse."),
  I("ufficio","💰","Un collezionista ha mandato un'email al SINDACO: 'compro la Gallina a qualsiasi prezzo'.", dep=True),
  I("sala","👟","Kim ha sempre le stesse scarpe da ginnastica gialle; Lola porta stivali neri."),
  I("sala","🗣️","Durante il buio Kim urlava 'aiuto!' chiusa in bagno: l'hanno sentita tutti, anche Bruno alla radio."),
  I("sala","💘","Kim alla presentazione: 'la Gallina è il mio quadro preferito al mondo'.", dep=True),
  I("magazzino","🖼️","Dietro le casse, avvolta in un telo: la Gallina d'Oro! Sul retro, un'etichetta: 'COPIA – laboratorio Rossi, 2019'."),
  I("magazzino","🛞","Sulla polvere del magazzino: segni di ruote di carrello e impronte di tacchi a spillo."),
 ],
 "soluzione": {"chi": "bianchi", "come": "carrello", "perche": "falso", "dove": "magazzino"},
 "epilogo": "Nel 2019 la direttrice Bianchi aveva venduto l'originale a una galleria di Zurigo e appeso una copia. Con la perizia di Lola fissata per il mattino dopo, abbassa l'interruttore, carica la copia sul carrello delle pulizie e la nasconde in magazzino, sperando di far passare tutto per un furto. Ma i tacchi rossi si vedevano anche al buio."
})

# ------------------------------------------------------------------ 5
CASI.append({
 "id": "festival", "titolo": "Sabotaggio al Festival", "emoji": "🎤", "livello": 2,
 "intro": "Finale del Festival di San Ruffino. Gigi Stella, il favorito, sale sul palco… e dopo venti secondi il suo microfono si spegne in diretta nazionale. Disastro, fischi, lacrime. Non è un guasto: qualcuno l'ha sabotato.",
 "domanda": "Chi ha sabotato il microfono?", "domandaDove": "Dove l'ha fatto?",
 "sospettati": [S("mirka","Mirka","💃","La cantante rivale"), S("tony","Tony","🕶️","Il manager di Gigi"), S("sergio","Sergio","🎚️","Il tecnico audio"), S("carlo","Carlo Lucci","🎙️","Il presentatore"), S("nina","Nina","💄","La truccatrice"), S("ricky","Ricky","🥁","Il batterista")],
 "come": [O("cavo","Tagliando il cavo","✂️"), O("mixer","Spegnendo il mixer","🎛️"), O("batteria","Mettendo una batteria scarica","🔋"), O("acqua","Versandoci dell'acqua","💧"), O("disturbo","Disturbando il segnale","📡")],
 "perche": [O("vincere","Vincere al suo posto","🏆"), O("contratto","Vendetta per il contratto","📝"), O("gelosia","Gelosia per una ex","💔"), O("scommessa","Una scommessa clandestina","🎰"), O("scandalo","Lo scandalo fa ascolti","📰")],
 "stanze": [R("palco","Palco","🎤"), R("regia","Regia audio","🎛️"), R("camerino","Camerino di Gigi","🚪"), R("trucco","Sala trucco","💄"), R("backstage","Backstage","📦"), R("stampa","Sala stampa","📰", chiusa=True)],
 "indizi": [
  I("palco","🎙️","Il microfono di Gigi è un microfono SENZA FILI: non c'è nessun cavo da tagliare."),
  I("palco","🎤","Carlo Lucci è rimasto sul palco a presentare dalle 21:00 alle 21:30, in diretta TV."),
  I("palco","📡","Gli altri tre microfoni senza fili, sulla stessa frequenza, hanno funzionato perfettamente per tutta la sera."),
  I("regia","🎛️","Il registro del mixer: mai spento, tutti gli altri canali sono rimasti attivi."),
  I("regia","👥","Sergio è stato in regia tutta la serata con altri due tecnici: non si è mai alzato."),
  I("regia","✅","Controllo delle 21:00 firmato da Sergio: microfono di Gigi carico al 100%, asciutto e funzionante."),
  I("regia","💧","Dopo il disastro Sergio ha aperto il microfono: dentro è perfettamente asciutto."),
  I("camerino","⏰","Gigi ha lasciato il microfono nel suo camerino dalle 21:10 alle 21:30, poi è salito sul palco."),
  I("camerino","🗑️","Nel cestino del camerino di Gigi: una batteria usata, quasi a zero, di marca 'VoltMax'. In regia usano solo 'Durapil'."),
  I("camerino","💼","Nella valigetta del manager, lasciata nel camerino: un pacco di batterie VoltMax da quattro. Ne manca una."),
  I("camerino","📝","Il contratto tra Tony e Gigi scadeva a marzo: Gigi l'ha rinnovato la settimana scorsa 'con entusiasmo'."),
  I("trucco","💄","Video del backstage: Nina trucca Mirka dalle 21:05 alle 21:35. Mirka non si alza mai dalla sedia."),
  I("trucco","🏆","Mirka alla conferenza stampa: 'Quest'anno vinco io, a ogni costo'.", dep=True),
  I("backstage","🥁","Ricky ha provato con la band dalle 21:10 alle 21:30: la batteria si sente in tutte le registrazioni delle prove."),
  I("backstage","💔","Ricky ha scritto all'ex di Gigi: 'quello non ti merita'.", dep=True),
  I("backstage","📰","Carlo Lucci ai giornalisti: 'uno scandalo fa sempre bene agli ascolti'.", dep=True),
  I("backstage","🍸","Tony dice che dalle 21:10 alle 21:30 era 'al bar del teatro'. Il barista non l'ha visto per tutta la sera."),
  I("backstage","🪪","Appeso a un chiodo: il pass della sala stampa.", apre="stampa"),
  I("stampa","💻","Sul computer della sala stampa è rimasto aperto un sito di scommesse: 'Gigi Stella NON vince — quota 8,00 — puntata 5.000 euro'."),
  I("stampa","👤","L'account del sito di scommesse è intestato ad 'A. Ferri'. Sull'accredito stampa: 'Antonio Ferri detto Tony, manager'."),
 ],
 "soluzione": {"chi": "tony", "come": "batteria", "perche": "scommessa", "dove": "camerino"},
 "epilogo": "Tony aveva puntato 5.000 euro sulla sconfitta del suo stesso cantante. Mentre Gigi si preparava, nel camerino sostituisce la batteria del microfono con una VoltMax quasi scarica, presa dal suo pacco. Venti secondi di canzone, poi il silenzio. Peccato per il cestino… e per il computer della sala stampa."
})

# ------------------------------------------------------------------ 6
CASI.append({
 "id": "fantasma", "titolo": "Il Fantasma del Castello", "emoji": "👻", "livello": 2,
 "intro": "Weekend al castello di Roccanera, appena messo in vendita. Da tre notti un FANTASMA con lenzuolo e catene terrorizza gli ospiti. Stanotte, a mezzanotte e dieci, è apparso nel salone ed è sparito nel nulla. I fantasmi non esistono. Le persone sì.",
 "domanda": "Chi si nasconde sotto il lenzuolo?", "domandaDove": "Dove ha nascosto il costume?",
 "sospettati": [S("ottavio","Marchese Ottavio","🎩","Vuole vendere il castello"), S("agata","Governante Agata","🧹","Vive qui da 40 anni"), S("gianni","Gianni Brivido","📹","Youtuber di misteri"), S("marisa","Cuoca Marisa","👩‍🍳","Non la pagano da mesi"), S("pino","Giardiniere Pino","🌹","Sa tutto del castello"), S("ines","Nipote Ines","🎻","Ama gli scherzi")],
 "come": [O("passaggio","Dal passaggio segreto","📚"), O("scala","Dalla finestra con una scala","🪜"), O("armatura","Nascondendosi nell'armatura","🛡️"), O("camino","Dal camino","🔥"), O("montacarichi","Col montacarichi","🛗")],
 "perche": [O("compratori","Far scappare i compratori","🏚️"), O("video","Un video virale","📈"), O("vini","Coprire un furto di vini","🍷"), O("vendetta","Vendetta contro il marchese","😠"), O("scherzo","Scherzo di famiglia","🤡")],
 "stanze": [R("salone","Salone","🕯️"), R("biblioteca","Biblioteca","📚"), R("cucina","Cucina","🍲"), R("torre","Torre","🗼"), R("giardino","Giardino","🌹"), R("cantina","Cantina dei vini","🍷", chiusa=True)],
 "indizi": [
  I("salone","👻","Il fantasma è apparso alle 00:10 nel salone ed è sparito verso la biblioteca, la cui porta era chiusa a chiave da dentro."),
  I("salone","🏚️","I compratori milanesi: 'castello infestato, domattina ce ne andiamo e non lo compriamo più'."),
  I("salone","🎥","Gianni ha ripreso tutto in diretta dal salone: è dietro la telecamera, si sente la sua voce che urla di paura."),
  I("salone","📈","Gianni il giorno prima: 'Con un fantasma vero faccio un milione di visualizzazioni!'.", dep=True),
  I("salone","💐","Agata mette mazzetti di lavanda in tutti gli armadi, nei cuscini, nei grembiuli: 'è la mia fissa'."),
  I("biblioteca","📖","Dietro la libreria, un pannello che gira su se stesso: porta a una scala stretta che scende… verso la cantina."),
  I("biblioteca","🔥","Il camino della biblioteca è murato: targa 'chiuso per sicurezza, 1950'."),
  I("biblioteca","🪟","La finestra della biblioteca è a quindici metri d'altezza, con le sbarre."),
  I("biblioteca","🗝️","In un cassetto della scrivania: una chiave antica con l'etichetta 'CANTINA'.", apre="cantina"),
  I("torre","🛡️","L'armatura della torre è arrugginita: le giunture non si muovono da secoli, dentro ci sono le ragnatele."),
  I("torre","📞","Il marchese era nella torre in videochiamata col notaio per la vendita, dalle 23:55 alle 00:30: c'è la registrazione."),
  I("torre","✉️","Nel grembiule di Agata, una lettera dei compratori: 'con i nuovi proprietari il personale verrà sostituito'."),
  I("cucina","🛗","Il montacarichi è rotto da una settimana: cartello del tecnico, 'NON USARE'."),
  I("cucina","🍞","Alle 00:10 Marisa impastava il pane per domani con l'aiuto di Pino: tutti e due infarinati fino ai gomiti, li ha visti il cameriere."),
  I("cucina","😠","Marisa: 'il marchese non mi paga da tre mesi, me la pagherà!'.", dep=True),
  I("cucina","🛏️","Agata dice di essere andata a letto alle 23:00 'come ogni sera'. Nessuno l'ha vista salire."),
  I("giardino","🍷","Nella serra di Pino, una cassa di vini pregiati… con lo scontrino dell'enoteca del paese.", dep=True),
  I("giardino","🎻","Ines ha suonato il violino in giardino dalle 23:50 alle 00:30: gli ospiti erano tutti affacciati ad ascoltarla."),
  I("giardino","🤡","Ines ai parenti: 'il miglior scherzo dell'anno lo faccio io!'.", dep=True),
  I("cantina","👻","In fondo alla scala segreta: un lenzuolo con due buchi per gli occhi e delle catene di latta. Il lenzuolo profuma di LAVANDA."),
 ],
 "soluzione": {"chi": "agata", "come": "passaggio", "perche": "compratori", "dove": "cantina"},
 "epilogo": "Agata vive a Roccanera da quarant'anni e i nuovi padroni l'avrebbero mandata via. Così ogni notte diventa il fantasma, sparisce nel passaggio segreto dietro la libreria e nasconde il lenzuolo in cantina. I compratori sono scappati… ma il lenzuolo profumava della sua lavanda."
})

# ------------------------------------------------------------------ 7
CASI.append({
 "id": "matrimonio", "titolo": "Le Fedi Scomparse", "emoji": "💍", "livello": 2,
 "intro": "Matrimonio di Sandra e Gigi, chiesetta di campagna. Alle 10:40 l'organo si inceppa, tutti si girano… e quando il prete prende il cuscino, le FEDI non ci sono più. La sposa piange, lo sposo suda, la suocera sorride.",
 "domanda": "Chi ha preso le fedi?", "domandaDove": "Dove le ha nascoste?",
 "sospettati": [S("bobo","Bobo","🤵","Il testimone burlone"), S("cinzia","Cinzia","👗","La damigella"), S("mafalda","Mafalda","👒","La mamma dello sposo"), S("ciro","Ciro","📷","Il fotografo"), S("lino","Don Lino","⛪","Il parroco"), S("elio","Elio","🎹","L'organista")],
 "come": [O("bouquet","Nel bouquet","💐"), O("tasca","Nel taschino della giacca","🧥"), O("torta","Dentro la torta","🎂"), O("cuscino","Scambiando il cuscino","🛏️"), O("cappello","Nel cappello","👒")],
 "perche": [O("matrimonio","Non voleva il matrimonio","💔"), O("soldi","Rivenderle","💰"), O("gelosia","Era innamorata dello sposo","😍"), O("scherzo","Scherzo da testimone","🤡"), O("paga","Non era stato pagato","💸")],
 "stanze": [R("chiesa","Chiesa","⛪"), R("sacrestia","Sacrestia","📿"), R("sagrato","Sagrato","🌸"), R("ricevimento","Villa del ricevimento","🥂"), R("canonica","Canonica","🏡"), R("parcheggio","Parcheggio","🚗", chiusa=True)],
 "indizi": [
  I("chiesa","📸","Foto delle 10:30: le fedi brillano sul cuscino, sull'altare."),
  I("chiesa","🎹","Alle 10:40 l'organo si inceppa: per tre minuti tutti guardano Elio che prende a pugni la tastiera."),
  I("chiesa","💄","Il cuscino portafedi è quello di stamattina: c'è ancora la macchia di rossetto della sposa."),
  I("chiesa","📷","Le foto di Ciro dalle 10:40 alle 10:43, scattate dal fondo della chiesa: Bobo e Cinzia in prima fila, immobili, che guardano l'organo."),
  I("chiesa","👒","In una foto delle 10:41 si vede un enorme cappello LILLA che si sporge verso l'altare."),
  I("sacrestia","📿","Don Lino era in sacrestia a cambiarsi con il chierichetto dalle 10:35 alle 10:45: l'organo l'ha fatto uscire di corsa."),
  I("sacrestia","🧾","Ricevuta appesa in sacrestia: il fotografo Ciro è stato pagato in anticipo, bonifico di lunedì."),
  I("sagrato","💐","Il fiorista: 'il bouquet della sposa l'ho consegnato alle 11:00, dopo il casino'."),
  I("sagrato","😍","Cinzia, al sagrato: 'al liceo doveva sposare me, non lei'.", dep=True),
  I("sagrato","🤡","Bobo aveva preparato lo scherzo: fedi finte di gomma nel taschino. Nel taschino ci sono solo quelle di gomma."),
  I("sagrato","🗣️","Mafalda alla parrucchiera, ieri: 'questo matrimonio non s'ha da fare'."),
  I("ricevimento","🎂","La torta nuziale è nella cella frigorifera della villa, a venti chilometri dalla chiesa."),
  I("ricevimento","💰","Le fedi sono d'acciaio con incisione 'S&G': il gioielliere dice che valgono 40 euro in tutto."),
  I("canonica","👒","La perpetua: 'il cappello di Mafalda? Lilla, enorme, con una tasca interna. L'ha cucito lei'."),
  I("canonica","🗝️","Il parcheggiatore lascia le chiavi delle auto degli invitati in canonica. Ve le presta.", apre="parcheggio"),
  I("canonica","🛏️","Il cuscino di riserva è ancora nella sua scatola, chiusa col nastro adesivo."),
  I("parcheggio","🚗","Nel cruscotto della Panda lilla di Mafalda: due fedi con l'incisione 'S&G'."),
 ],
 "soluzione": {"chi": "mafalda", "come": "cappello", "perche": "matrimonio", "dove": "parcheggio"},
 "epilogo": "Mafalda non voleva che il suo Gigi sposasse Sandra. Quando l'organo si inceppa, si sporge col suo cappellone lilla, fa scivolare le fedi nella tasca interna e durante la confusione le porta nella sua Panda. Il matrimonio si è fatto lo stesso: con le fedi di gomma di Bobo."
})

# ------------------------------------------------------------------ 8
CASI.append({
 "id": "crociera", "titolo": "Giallo in Crociera", "emoji": "🚢", "livello": 3,
 "intro": "Nave 'Bella Ondina', serata di gala. La Contessa Ludovica rimette la collana 'Lacrima Blu' nella cassaforte della cabina e scende alla cena del capitano. Alle 21:40 torna in cabina: la cassaforte è aperta e la collana sparita. Siamo in mezzo al mare: il ladro è ancora a bordo.",
 "domanda": "Chi ha rubato la Lacrima Blu?", "domandaDove": "Dove l'ha nascosta?",
 "sospettati": [S("remo","Capitano Remo","⚓","Padrone di casa a cena"), S("alfred","Alfred","🎩","Il maggiordomo della contessa"), S("filippo","Filippo","🕺","Il nipote della contessa"), S("stella","Stella","🎤","La cantante di bordo"), S("zarkan","Mago Zarkan","🪄","Lo show delle 21"), S("elsa","Dott.ssa Elsa","🩺","Il medico di bordo")],
 "come": [O("combinazione","Con la combinazione","🔢"), O("tessera","Con una tessera del personale","💳"), O("balcone","Dal balcone","🪜"), O("trucco","Con un trucco di prestigio","🃏"), O("trapano","Forzando la cassaforte","🔩")],
 "perche": [O("casino","Debiti al casinò","🎰"), O("eredita","Un'eredità anticipata","💰"), O("vendetta","Vendetta per un licenziamento","😤"), O("amore","Un regalo d'amore","💍"), O("spettacolo","Pubblicità per lo spettacolo","✨")],
 "stanze": [R("sala","Sala da pranzo","🍽️"), R("cabina","Cabina della contessa","🛏️", chiusa=True), R("ponte","Ponte","🌊"), R("casino","Casinò","🎰"), R("teatro","Teatro","🎭"), R("alloggi","Alloggi del personale","🧺"), R("infermeria","Infermeria","🩺", chiusa=True)],
 "indizi": [
  I("sala","⏰","Cena del capitano dalle 20:00 alle 21:30. La contessa ha chiuso la collana in cassaforte alle 19:50, davanti ad Alfred."),
  I("sala","🚪","A cena ci sono state solo due assenze: Filippo dalle 20:30 alle 20:45 e la dottoressa dalle 20:50 alle 21:05, 'chiamata per un passeggero col mal di mare'."),
  I("sala","⚓","Il capitano non si è mai alzato da tavola: alle 21:00 ha fatto anche il brindisi."),
  I("sala","💳","La contessa presta ai detective la tessera della sua cabina.", apre="cabina"),
  I("cabina","🔩","La cassaforte è aperta ma intatta: nessun graffio, nessun segno di trapano."),
  I("cabina","🔢","Sulla cassaforte un adesivo: 'Modello senza combinazione: si apre SOLO con la tessera della cabina o con una tessera del personale'."),
  I("cabina","🪟","La porta del balcone è bloccata dall'interno con il fermo di sicurezza."),
  I("cabina","📟","Registro elettronico della porta: aperta alle 20:56 con la tessera del personale 'MED-2'."),
  I("ponte","🌊","Il marinaio di guardia: 'Filippo è stato qui fuori dalle 20:30 alle 20:45 in videochiamata con la fidanzata, l'ho visto tutto il tempo'."),
  I("ponte","💰","Filippo a un amico: 'quando la zia non ci sarà più, sarò ricco'.", dep=True),
  I("ponte","🗝️","Il marinaio ha il passe-partout dell'infermeria per le emergenze. Ve lo presta.", apre="infermeria"),
  I("teatro","🪄","Lo show di Zarkan 'Il diamante che scompare': dalle 20:45 alle 21:30, davanti a duecento persone. Stella gli faceva da assistente sul palco."),
  I("teatro","💎","Nel camerino di Zarkan c'è una Lacrima Blu finta: è il suo oggetto di scena da dieci anni.", dep=True),
  I("teatro","💍","Stella: 'il capitano mi ha promesso un gioiello, prima o poi'.", dep=True),
  I("alloggi","😤","Alfred è stato licenziato ieri con una lettera: 'questa è la sua ultima crociera'.", dep=True),
  I("alloggi","🍷","I camerieri: 'Alfred ha servito il vino al tavolo del capitano per tutta la cena, non è mai uscito'."),
  I("casino","🎰","Il croupier: 'la dottoressa ha perso 12.000 euro questa settimana. Deve pagare prima dello sbarco'."),
  I("casino","🥼","Alle 21:15 qualcuno ha chiesto al cassiere quanto vale 'un diamante blu grande così'. Il cassiere ricorda solo un camice bianco sotto il cappotto."),
  I("infermeria","📒","Registro dell'infermeria: stasera nessun passeggero con il mal di mare. Nessuna visita."),
  I("infermeria","🪪","Le tessere dell'infermeria: MED-1 della dottoressa, MED-2 dell'infermiere, in ferie da una settimana. La MED-2 dovrebbe essere nel cassetto… che è vuoto."),
  I("infermeria","💊","In un barattolo di vitamine nell'armadietto dei farmaci: qualcosa di pesante che tintinna. È la Lacrima Blu!"),
 ],
 "soluzione": {"chi": "elsa", "come": "tessera", "perche": "casino", "dove": "infermeria"},
 "epilogo": "La dottoressa Elsa doveva 12.000 euro al casinò di bordo. A cena si inventa un passeggero col mal di mare, prende la tessera MED-2 dell'infermiere in ferie, apre la cabina e la cassaforte, e nasconde la Lacrima Blu in un barattolo di vitamine. Ma un medico che chiede quanto vale un diamante, col camice addosso, non passa inosservato."
})

# ------------------------------------------------------------------ 9
CASI.append({
 "id": "cena", "titolo": "Cena con Delitto", "emoji": "🕯️", "livello": 3,
 "intro": "Villa Torrebianca, una cena di famiglia. Alle 22:30 il vecchio Conte Ugo viene trovato addormentato in biblioteca, impossibile svegliarlo: SONNIFERO. Dalla scrivania è sparito il nuovo testamento, che domattina il notaio avrebbe letto a tutti. Il Conte sta bene. Il testamento, chissà.",
 "domanda": "Chi ha addormentato il Conte?", "domandaDove": "Dove ha nascosto il testamento?",
 "sospettati": [S("livia","Contessa Livia","👸","La moglie del Conte"), S("lapo","Lapo","🏌️","Il figlio, pieno di debiti"), S("beatrice","Beatrice","📚","La figlia ribelle"), S("ernesto","Ernesto","📋","Il segretario"), S("ricci","Dottor Ricci","🩺","Il medico di famiglia"), S("gaston","Chef Gaston","👨‍🍳","Il cuoco permaloso")],
 "come": [O("caffe","Nel caffè","☕"), O("vino","Nel vino rosso","🍷"), O("zuppa","Nella zuppa","🥣"), O("cioccolatino","Nel cioccolatino","🍫"), O("te","Nel tè","🫖")],
 "perche": [O("testamento","Era stato tolto dal testamento","📜"), O("debiti","Debiti di gioco","🎲"), O("amore","Un amore proibito","💌"), O("vendetta","Vendetta per un vecchio torto","😤"), O("segreto","Proteggere un segreto di famiglia","🤐")],
 "stanze": [R("pranzo","Sala da pranzo","🍽️"), R("biblioteca","Biblioteca","📚"), R("cucina","Cucina","👨‍🍳"), R("serra","Serra delle orchidee","🌿"), R("studio","Studio del segretario","📋"), R("camera","Camera del Conte","🛏️", chiusa=True), R("biliardo","Sala biliardo","🎱")],
 "indizi": [
  I("pranzo","🥣","Zuppa e vino rosso erano gli stessi per tutti gli otto commensali: nessuno, a parte il Conte, ha avuto sonno."),
  I("pranzo","☕","Lo chef: 'il Conte non beve MAI caffè dopo le sei di sera, gli fa venire le palpitazioni'."),
  I("pranzo","🤕","La Contessa Livia ha lasciato la tavola alle 21:30: 'vado a letto, ho l'emicrania'."),
  I("biblioteca","🍫","Il Conte dormiva sulla poltrona; sul tavolino, la carta argentata di un cioccolatino ripiegata con cura."),
  I("biblioteca","✉️","Il cassetto della scrivania è aperto: c'è solo la busta vuota, 'NUOVO TESTAMENTO – da leggere domani davanti al notaio'."),
  I("biblioteca","🌱","Sul tappeto della biblioteca, briciole di terriccio scuro, umido."),
  I("cucina","🫖","Stasera nessuno ha preparato il tè: la teiera è pulita e asciutta nella credenza."),
  I("cucina","🍽️","Dalle 21:30 alle 22:30 Gaston lavava i piatti con due aiutanti: non è uscito dalla cucina."),
  I("cucina","😤","Gaston è stato licenziato e riassunto tre volte: 'un giorno gliela faccio pagare, al Conte'.", dep=True),
  I("studio","📞","Ernesto dalle 21:30 alle 22:30 era al telefono col notaio per sistemare l'appuntamento di domani: il notaio lo conferma."),
  I("studio","📄","Nel cestino di Ernesto, una bozza strappata del testamento: '…e voglio che si sappia la verità: Lapo non è mio figlio di sangue…'."),
  I("studio","🗝️","Ernesto custodisce la chiave della camera del Conte. Ve la presta.", apre="camera"),
  I("biliardo","🎱","Segnapunti del biliardo: Lapo contro il Dottor Ricci, partita dalle 21:40 alle 22:30, con gli orari di ogni buca."),
  I("biliardo","🎲","Nella giacca di Lapo, una lettera minacciosa: 'O paghi i 30.000 euro entro venerdì…'.", dep=True),
  I("biliardo","💊","Nella borsa del dottore c'è il sonnifero, ovviamente. Ne manca una pastiglia: 'l'ho data ieri alla Contessa, diceva di non dormire'."),
  I("serra","🌸","Le orchidee sono la passione della Contessa: nessuno, nemmeno il giardiniere, può toccarle."),
  I("serra","🪴","Nel vaso della grande orchidea bianca, la terra è stata smossa di fresco."),
  I("serra","💌","Beatrice scrive lettere d'amore al giardiniere: il Conte ha minacciato di diseredarla.", dep=True),
  I("serra","🎹","La governante ha sentito Beatrice suonare il pianoforte in camera sua, senza interruzioni, dalle 21:30 alle 22:30. Era la sonata che studia da mesi, con gli stessi errori di sempre."),
  I("camera","🍬","Sul comodino del Conte, la scatola dei suoi cioccolatini: 'ogni sera alle 21:45 la Contessa me ne porta uno', dice la dedica. Un cioccolatino è stato aperto e richiuso."),
  I("camera","👣","Sulla moquette della camera, impronte di pantofole sporche di terriccio."),
 ],
 "soluzione": {"chi": "livia", "come": "cioccolatino", "perche": "segreto", "dove": "serra"},
 "epilogo": "Il nuovo testamento avrebbe rivelato a tutti che Lapo non era figlio del Conte. Per proteggere il segreto, la Contessa Livia finge l'emicrania, mette nel cioccolatino della sera la pastiglia presa dal dottore, aspetta che il Conte si addormenti e seppellisce il testamento nel vaso della sua orchidea preferita. Il terriccio sulle pantofole l'ha tradita."
})

# ------------------------------------------------------------------ 10
CASI.append({
 "id": "startup", "titolo": "Blackout alla Startup", "emoji": "🚀", "livello": 3,
 "intro": "PizzaChain, la startup che 'rivoluzionerà la pizza'. Ore 11:00, demo davanti agli investitori: il CEO preme INVIO e sullo schermo compare 'FILE NON TROVATO'. Il server è vuoto. Qualcuno ha sabotato la demo da dentro l'ufficio.",
 "domanda": "Chi ha sabotato la demo?", "domandaDove": "Dove ha agito?",
 "sospettati": [S("matteo","Matteo","🚀","Il CEO"), S("silvia","Silvia","💻","La CTO"), S("enea","Enea","☕","Lo stagista"), S("frida","Frida","🎨","La designer"), S("ferraris","Ferraris","💼","L'investitore rivale"), S("oreste","Oreste","🧽","Addetto alle pulizie")],
 "come": [O("spina","Staccando la spina","🔌"), O("chiavetta","Cancellando i file con una chiavetta","💾"), O("caffe","Rovesciando caffè sul portatile","☕"), O("wifi","Cambiando la password del wifi","📶"), O("virus","Con un virus via email","📧")],
 "perche": [O("concorrenza","Farsi assumere dalla concorrenza","🏢"), O("prezzo","Comprarla a poco","📉"), O("idea","Vendetta per un'idea rubata","💡"), O("bug","Nascondere un bug enorme","🐛"), O("ringraziata","Nessuno la ringrazia mai","😤")],
 "stanze": [R("open","Open space","🖥️"), R("riunioni","Sala riunioni","📊"), R("cucinetta","Cucinetta","☕"), R("terrazzo","Terrazzo","🌆"), R("sgabuzzino","Sgabuzzino","🧹"), R("server","Sala server","🗄️", chiusa=True)],
 "indizi": [
  I("riunioni","💡","La corrente non è mai andata via: il proiettore, le luci e la macchinetta del caffè hanno funzionato per tutta la mattina."),
  I("riunioni","💻","Il portatile della demo è asciutto e funziona benissimo: è il server che è vuoto."),
  I("riunioni","🎥","Registrazione della call: dalle 10:30 alle 11:00 Frida e il CEO sistemano le slide in sala riunioni, senza mai uscire."),
  I("riunioni","📉","Ferraris agli altri investitori: 'se la demo va male, questa startup me la compro per due soldi'.", dep=True),
  I("open","📶","Il wifi non è mai saltato: gli investitori hanno twittato in diretta il disastro."),
  I("open","📧","L'antivirus: nessuna email sospetta in arrivo, nessun virus trovato."),
  I("open","🐱","Frida ha adesivi di gattini dappertutto: tutti ROSA, sono il suo marchio."),
  I("open","🟣","Sul portatile della CTO, un adesivo di gattino VIOLA. Accanto, il segno di un altro adesivo staccato."),
  I("open","😤","Frida, giorni fa: 'nessuno mi ringrazia mai per il logo!'.", dep=True),
  I("cucinetta","☕","Lo scontrino del bar sotto l'ufficio: 12 cappuccini alle 10:41. 'Li ho presi io', dice Enea, e il barista lo conferma."),
  I("cucinetta","🏢","Sul frigo, un'email stampata: Enea ha un colloquio domani con la concorrenza.", dep=True),
  I("cucinetta","🪪","Sulla macchinetta del caffè, dimenticato: il badge dello stagista. Apre la sala server.", apre="server"),
  I("sgabuzzino","🧽","Il cartellino di Oreste: entrata 6:00, uscita 9:00. Poi è andato via."),
  I("sgabuzzino","💡","Oreste brontola: 'l'idea della pizza col blockchain era mia, me l'hanno rubata a una cena!'.", dep=True),
  I("sgabuzzino","📋","Elenco dei badge: 01 CEO, 03 stagista, 05 designer, 07 CTO, 09 pulizie."),
  I("terrazzo","🗑️","Nel cestino del terrazzo, un foglio stampato: 'BUG CRITICO: l'app crasha dopo 30 secondi. NON DIRE NIENTE AGLI INVESTITORI'."),
  I("terrazzo","🗣️","La CTO dice che dalle 10:30 alle 11:00 era in terrazzo a ripassare il discorso. Nessuno l'ha vista."),
  I("terrazzo","💼","Reception: Ferraris è arrivato alle 10:55. Gli ospiti non hanno badge per la sala server."),
  I("server","📟","Registro accessi della sala server: badge 09 alle 8:00, badge 07 alle 10:42."),
  I("server","💾","Infilata nel server: una chiavetta USB vuota, con un adesivo a forma di gattino VIOLA."),
 ],
 "soluzione": {"chi": "silvia", "come": "chiavetta", "perche": "bug", "dove": "server"},
 "epilogo": "Silvia, la CTO, sapeva che l'app crashava dopo trenta secondi: davanti agli investitori sarebbe stato un disastro, e tutta colpa sua. Alle 10:42 entra in sala server col suo badge e cancella la demo con una chiavetta, così la colpa sarebbe stata di un 'sabotaggio misterioso'. Ma il gattino viola veniva dal suo portatile."
})

json.dump({"casi": CASI}, open("/home/claude/giochi/giochi/caso-chiuso/casi.json", "w"), ensure_ascii=False, indent=1)

# controlli
for c in CASI:
    st = {s["id"]: s for s in c["stanze"]}
    ids = {k: {x["id"] for x in c[k]} for k in ("sospettati", "come", "perche")}
    sol = c["soluzione"]
    assert sol["chi"] in ids["sospettati"] and sol["come"] in ids["come"] and sol["perche"] in ids["perche"] and sol["dove"] in st, c["id"]
    for i in c["indizi"]:
        assert i["stanza"] in st, (c["id"], i)
        if "apre" in i: assert st[i["apre"]].get("chiusa"), (c["id"], i)
    # ogni stanza chiusa ha una chiave raggiungibile (catena aciclica dalle aperte)
    aperte = {k for k, v in st.items() if not v.get("chiusa")}
    cambiato = True
    while cambiato:
        cambiato = False
        for i in c["indizi"]:
            if i["stanza"] in aperte and i.get("apre") and i["apre"] not in aperte: aperte.add(i["apre"]); cambiato = True
    assert aperte == set(st), (c["id"], set(st) - aperte)
    for s in st: assert any(i["stanza"] == s for i in c["indizi"]), (c["id"], s)
    print(c["id"], len(c["indizi"]), "indizi", len(c["stanze"]), "stanze")
