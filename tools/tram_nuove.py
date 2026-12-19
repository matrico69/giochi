#!/usr/bin/env python3
# ============================================================
#  🚋 CARTE NUOVE DEL TRAUMA DEL TRAM (19/12/2026, richiesta di Marco:
#  'più simile al gioco vero, nero e spinto; innocenti innocenti e cattivi
#  cattivi fino alla fine; tanti modificatori fighi'). VIP VERI sì (Marco, 19/12),
#  ma solo per scherzo: mai accusati di reati o cose sessuali; i cattivi restano
#  gente comune (il VIP è la vittima o il contesto).
#  Scrive giochi/tram/carte-nuove.json (il gioco usa ancora carte.json
#  finché Marco non approva tutto dalla pagina di provino).
#  Righe: 'emoji|testo' (|18 in fondo = 🔞). Modificatori: 'tipo|emoji|testo'.
#  Tipi dei modificatori: rib (ribaltone), con (conseguenza), leg (legame:
#  {G} = nome di un giocatore vero al tavolo), num (numero), spi (spinto 🔞).
#  Gli id restano uguali se il testo non cambia (servono alle immagini).
# ============================================================
import json, re, os, unicodedata

INN = """
👶|Un neonato al suo primo giorno di vita
🚒|Un pompiere che ha appena salvato una famiglia dalle fiamme
👰|Una sposa all'uscita dalla chiesa, col riso ancora nei capelli
🔬|Una ricercatrice a un passo dalla cura per l'Alzheimer
🧒|Un orfano che è appena stato adottato
🦮|Un ragazzo cieco col suo cane guida
🍎|Una maestra d'asilo con tutta la classe in gita
👨‍👧|Un padre che fa tre lavori per pagare l'università ai figli
👵|Una nonna che porta le lasagne al pranzo della domenica
🩺|Un'infermiera alla fine di un turno di 36 ore
🎂|Un bambino alla sua festa di compleanno, dove non è venuto nessuno
🧑‍🦽|Un ragazzo in carrozzina che ha appena vinto le Paralimpiadi
🐕|Un cane che aspetta alla stazione il padrone che non tornerà più
🎻|Un violinista di strada che suona per pagare le cure alla madre
🙏|Una suora che ha passato 50 anni in un lebbrosario
🧑‍🍳|Il pizzaiolo che regala la pizza ai senzatetto ogni sera
📚|Una bambina che ha appena imparato a leggere
🎖️|Un reduce di guerra di 98 anni con tutte le medaglie
🫶|Un donatore di midollo in viaggio verso l'ospedale
🚑|Un soccorritore che corre col defibrillatore in mano
🎓|Uno studente che domani si laurea, il primo della sua famiglia
🧓|Un nonno che sta insegnando al nipote ad andare in bici
🤰|Una donna incinta di nove mesi, con le acque appena rotte
🐣|Un bambino che ha appena salvato un pulcino
🎄|Un volontario che fa Babbo Natale in pediatria
🧹|Una bidella che conosce il nome di ogni bambino della scuola
🧑‍🏫|Un professore che ha pagato la gita a tutta la classe
🏥|Un chirurgo che ha appena separato due gemelle siamesi
🩸|Un ragazzo alla sua centesima donazione di sangue
🎁|Un bambino che ha regalato il suo unico giocattolo a un amico
🐼|L'ultimo cucciolo di panda nato in Europa
🧑‍🌾|Un contadino che regala la frutta all'orfanotrofio
💌|Una vedova che rilegge le lettere del marito
🚸|Un vigile che ogni mattina fa attraversare i bambini
🧑‍🚀|Un'astronauta appena tornata da sei mesi nello spazio
🎤|Una bambina che ha appena vinto lo Zecchino d'Oro
🧯|Un vigile del fuoco con un gattino in braccio
⛪|Un prete che ha nascosto una famiglia durante la guerra
🫂|Una volontaria del telefono amico che risponde tutta la notte
🦺|Un operaio che ha riportato un portafoglio pieno di soldi
🐶|Un cucciolo appena salvato dal canile
🧑‍🦯|Un nonno cieco che si fa leggere il giornale dalla nipote
🥖|Il fornaio che da quarant'anni si sveglia alle 3
💉|Un medico che ha regalato al mondo il suo vaccino
🛟|Un bagnino che in carriera ha salvato 200 persone
👩‍👦|Una mamma single al primo colloquio di lavoro da anni
🎨|Un bambino che ha disegnato un ritratto per la sua maestra
🏃|Un ragazzo con le stampelle che finisce la sua prima maratona
🧸|Una bambina che dorme ancora col suo orsetto
🍼|Due neogenitori che portano a casa il loro primo figlio
🌱|Una ragazza che ha piantato 10.000 alberi
🧓|Una coppia di anziani al loro 70° anniversario di matrimonio
🐴|Un ragazzo autistico che parla solo col suo cavallo
👨‍⚕️|Un medico di Emergency appena tornato a casa
🎒|Un bambino al primo giorno di scuola, con lo zaino più grande di lui
🤲|Un uomo che ha donato un rene a uno sconosciuto
🕯️|Una ragazza che veglia la nonna in ospedale da una settimana
🏫|Una maestra in pensione che fa ripetizioni gratis
🐧|Un pinguino che porta un sassolino alla sua compagna
👩‍🔬|Una studentessa che ha vinto una borsa di studio a Harvard
🎈|Un clown che fa ridere i bambini in ospedale
🧑‍🍼|Un papà che si alza ogni notte per il biberon
🚌|Un autista di scuolabus che conosce i compleanni di tutti
🙋|Il tuo migliore amico, quello che c'è sempre
🎹|Un bambino prodigio al suo primo concerto
🧑‍🦳|Una nonna che ha appena imparato a fare le videochiamate
⚽|Un bambino che ha appena segnato il suo primo gol
🐾|Una volontaria che sfama tutti i gatti del quartiere
🦸|Un ragazzo che ha fermato un borseggiatore sul tram
📖|Un bibliotecario che legge le fiabe ai bambini il sabato
🍲|Una cuoca della mensa dei poveri
🧑‍💼|Un rider che consegna sotto la pioggia per mantenere la sorella
🤝|Un diplomatico che ha appena fermato una guerra
🏅|Una ginnasta alla vigilia delle sue prime Olimpiadi
🏡|Una famiglia che ha appena comprato la sua prima casa
👪|Una famiglia nella sua prima vacanza dopo cinque anni
💐|Un ragazzo che ogni domenica porta i fiori alla mamma al cimitero
🧒|Un bambino che crede ancora a Babbo Natale
🎭|Un attore anziano alla sua ultima recita
🚴|Un postino che porta la posta in bici in montagna
🦉|Un vecchio maestro di scacchi che insegna gratis in carcere
🫀|Un cardiochirurgo che corre con un cuore da trapiantare
🐟|Un bambino che ributta in mare il pesce appena pescato
🥇|Una campionessa olimpica che ha messo all'asta la medaglia per un ospedale
🌍|Un ragazzo che ogni weekend pulisce le spiagge da solo
📯|Un trombettista della banda del paese
🧕|Una nonna che cuce coperte per i senzatetto
🙇|Un cameriere che sorride anche a fine turno
💒|Due sposini di 85 anni
🧑‍🎄|Un bambino che chiede a Babbo Natale un lavoro per il papà
🐈|Il gatto della biblioteca comunale
🐢|Una tartaruga di 150 anni
🧑‍🔧|Il meccanico che ti ripara la macchina e non ti fa pagare
🚂|Un ferroviere al suo ultimo giorno prima della pensione
🧑‍⚖️|Un'avvocata che difende gratis chi non può pagare
🎪|Una trapezista che lavora senza rete
🍦|Un gelataio che regala il cono ai bambini tristi
👨‍👩‍👧‍👦|Una coppia che ha adottato quattro fratellini in una volta
🧑‍🎤|Un cantante di Sanremo che dona tutto il cachet in beneficenza
🏟️|Un calciatore di Serie A che va a trovare i bimbi malati, lontano dalle telecamere
🎤|Una fan che ha fatto 14 ore di fila per stare in transenna da Ultimo
🎾|Un raccattapalle che ha passato l'asciugamano a Sinner in finale a Wimbledon
🍝|Un concorrente di MasterChef che ha fatto commuovere Cannavacciuolo
📺|Una nonna che non si è mai persa una puntata di C'è posta per te
⚽|Un bambino che ha ricevuto in regalo la maglia firmata da Totti
☕|Un barista che da dieci anni fa il caffè a Fiorello ogni mattina
🏆|Un tifoso argentino che ha pianto per un mese quando Messi ha vinto il Mondiale
🎸|Uno studente che suona Vasco in metro per pagarsi l'università
👵|Una vecchietta che vota Al Bano a ogni Sanremo dal 1984
🏎️|Un meccanico della Ferrari che piange a ogni vittoria di Leclerc
💃|Una ballerina scartata da Amici che ci riprova ogni anno
🚕|Un tassista che ha portato Gerry Scotti e non ha voluto i soldi
🎶|Un ragazzo giapponese che ha imparato l'italiano con le canzoni di Laura Pausini
🧑‍🍳|Una cuoca di paese che ha battuto Cracco in una sfida di tortellini
📸|Un fan che ha incontrato Khaby Lame e ha fatto il suo gesto, senza dire una parola
# ⭐ STILE RIBALTONE (19/12, Marco: "ma è Hitler da piccolo", "ha appena trovato la cura per il cancro")
🔬|Il medico che sta per trovare la cura per il cancro
👶|Una neonata che diventerà la prima donna Papa
👩‍🚀|L'astronauta che domani deve deviare l'asteroide
🧒|Un bambino che salverà l'umanità, ma ancora non lo sa
🐼|L'ultimo panda della Terra
🙏|Una suora che ha cresciuto 300 orfani
💰|Una vecchina che ha appena vinto 2 milioni al Gratta e Vinci
🩺|Un chirurgo che sta andando a operare te
🔧|L'unico idraulico che risponde il 15 agosto
💞|La tua anima gemella (non l'avete ancora conosciuta)
👛|Uno che ha trovato il tuo portafoglio e te lo sta riportando
🧪|La scienziata che ha inventato la pizza che non fa ingrassare
🐝|L'apicoltore che tiene in vita le ultime api d'Europa
🧑‍✈️|Il pilota che ha appena fatto atterrare un aereo in avaria sul fiume
💉|Un donatore di sangue raro, l'unico compatibile in tutta Italia
🌍|La ragazzina che ha convinto il mondo a salvare l'Amazzonia
🎰|L'unico che conosce i sei numeri del prossimo Superenalotto
🛰️|L'ingegnere che tiene in orbita tutti i satelliti del GPS
🧓|Un nonno che ha 105 anni e non ha mai preso una multa
🐶|Un cane che ha appena trovato tre bambini sotto le macerie
🎾|Sinner, la sera prima della finale degli Australian Open
🎤|Geolier, il giorno del suo primo concerto a San Siro
⚽|Lamine Yamal, il giorno della sua prima finale dei Mondiali
🤳|Khaby Lame, mentre spiega in silenzio come si apre un barattolo
🎶|Annalisa, a un minuto dall'esibizione di Sanremo
🏎️|Leclerc, all'ultimo giro del Gran Premio di Monza in testa
🎸|I Måneskin il giorno della reunion
🦸|MrBeast, mentre regala una casa a uno sconosciuto
🐤|Un pulcino appena nato
⛑️|Il soccorritore che ha tirato fuori dieci persone da una valanga
# ✅ scelte di Marco dalle bozze (19/12)
⚽|Totti, il giorno del suo ultimo derby
🎾|Sinner, sul match point della finale di Wimbledon
🏎️|Il pilota Ferrari che sta per vincere il Mondiale dopo 20 anni
👁️|Un cieco che oggi, dopo l'operazione, vede per la prima volta
✈️|L'unico sopravvissuto di un incidente aereo, che sta tornando a casa a piedi
🩺|Il chirurgo che tra un'ora deve operare tua madre
"""

CAT = """
📞|Un truffatore che svuota i conti delle vecchiette al telefono
🐕|Uno che molla il cane in autostrada per andare in vacanza
🔪|Un chirurgo che opera ubriaco
💍|Un uomo che ha sposato la moglie solo per l'assicurazione sulla vita
🎗️|Un'influencer che finge un tumore per raccogliere donazioni
🔫|Un sicario in pausa pranzo
🧊|Un trafficante d'organi con la borsa frigo ancora piena
📸|Il tuo ex che gira le tue foto private nel gruppo del calcetto
🐘|Un bracconiere con una zanna d'avorio in mano
⛪|Uno che ruba le offerte in chiesa
🍺|Un pirata della strada che investe e scappa
🏦|Un banchiere che ha bruciato i risparmi di migliaia di famiglie
💊|Uno spacciatore fuori da una scuola media
🧑‍💼|Il capo che ti ha licenziato con un messaggio la vigilia di Natale
🪧|Un neonazista rasato a zero
🏚️|Un padrone di casa che affitta un sottoscala a 900 € al mese
🐈|Uno che lancia gattini dal cavalcavia per fare views
🎰|Un usuraio che ha tolto la casa a una famiglia
🧑‍⚕️|Un finto medico che vende cure miracolose contro il cancro
🏭|Il padrone di una fabbrica che scarica veleni nel fiume
🕵️|Uno stalker che conosce i tuoi orari meglio di tua madre
💼|Un politico che ha intascato i soldi del terremoto
🧑‍🏫|Un professore che boccia chi gli sta antipatico
🥊|Uno che picchia la fidanzata e poi le scrive "tvb amore"
🦮|Uno che si finge cieco per saltare la fila
🗑️|Uno che scarica l'amianto nel bosco
💸|Un evasore fiscale con tre yacht intestati alla nonna
🎣|Un truffatore che manda finti SMS delle Poste
🔥|Un piromane che ha bruciato un bosco per noia
🐶|Un allevatore che tiene i cani in gabbia tutta la vita
🎓|Un medico con la laurea comprata
👔|Un manager che ha licenziato 300 persone e si è dato un bonus
🧾|Un commercialista che ruba ai suoi clienti anziani
🚗|Uno che parcheggia sul posto dei disabili "solo un attimo"
👻|Uno che ha ghostato la fidanzata incinta
🎮|Un leone da tastiera che insulta tutti sotto falso nome
🐒|Un domatore che tiene le scimmie in catene
📰|Un giornalista che inventa scandali per rovinare la gente
🧙|Un finto mago che spilla soldi alle vedove
🍷|Un sommelier che riempie le bottiglie da 500 € col vino del discount
💉|Uno che vende vaccini falsi
🏗️|Un costruttore che ha risparmiato sul cemento di una scuola
🧑‍🍳|Un ristoratore che serve pesce scaduto e lo chiama "frollato"
🎭|Un truffatore che ha sposato e spennato sei vedove
⚖️|Un giudice corrotto che ha scarcerato un boss
💀|Un boss mafioso in latitanza da trent'anni
🧪|Uno chef che mette il topicida nel piatto del critico
🕶️|Un trapper che insulta sua madre in un disco d'oro
📺|Un tronista che ha tradito in diretta tre corteggiatrici
🎄|Un'influencer che vende un pandoro "benefico" e si tiene i soldi
⚽|Un calciatore di Serie A che simula il rigore al 95°
🎙️|Un conduttore che umilia i concorrenti per lo share
🏛️|Un politico che in campagna elettorale bacia i neonati e poi taglia gli asili
🎤|Un cantante che fa playback e insulta i fan che non applaudono
💄|Un'influencer che fa beneficenza solo davanti alla telecamera
🏆|Il vincitore di un reality che ha bullizzato tutta la casa
📱|Un tiktoker che fa scherzi alle vecchiette per le views
🎬|Un produttore di Hollywood con troppi accordi di riservatezza
🤑|Un guru delle crypto scappato con i soldi di tutti
🧔|Un santone che si fa intestare le case dei fedeli
🛳️|Un capitano che abbandona la nave prima dei passeggeri
🏨|Un albergatore con le telecamere nascoste nelle docce
🐄|Un allevatore che riempie le mucche di antibiotici
🧑‍💻|Un hacker che tiene in ostaggio i computer di un ospedale
🎂|Uno che si è mangiato la torta di compleanno di un bambino
🥷|Un ladro che svaligia le case durante i funerali
🎲|Un padre che si gioca alle slot i soldi della mensa
🚑|Uno che si attacca alle ambulanze per saltare il traffico
🏋️|Un personal trainer che spaccia anabolizzanti in palestra
🧛|Un inquilino che non paga da tre anni e non se ne va
🧱|Uno che si fa la villa abusiva in spiaggia e chiede il condono
🎓|Un barone universitario che firma gli articoli scritti dai suoi dottorandi
🪓|Un serial killer in libertà vigilata
🕷️|Uno che fa colli di pelliccia coi gatti randagi
🚬|Il capo di una multinazionale del tabacco che giura che il fumo fa bene
🧨|Uno che fa saltare le cassette delle lettere coi petardi
🏢|Un amministratore di condominio sparito coi soldi del tetto
💔|Un finto principe che su Facebook si fa mandare i risparmi dalle pensionate
📉|Un bancario che ha rifilato un mutuo impossibile a due pensionati
📷|Un fotografo che fa "provini" solo in camera da letto|18
🧑‍🔧|Il meccanico che ti fa pagare pezzi che non ha mai cambiato
🚓|Un poliziotto corrotto che fa pagare il pizzo ai negozianti
🧥|Una sciura in pelliccia che ruba i pacchi alla Caritas
🐍|Un cognato che ha fregato l'eredità a tutta la famiglia
👴|Un nonno che lascia tutto al gatto per fare dispetto ai figli
🎟️|Un bagarino che rivende a 800 € i biglietti del concerto
🛒|Uno che mangia tra gli scaffali del supermercato e non paga
🔇|Un vicino che chiama i carabinieri per la festa di un bambino
🪦|Uno che ruba i fiori dalle tombe e li rivende
📦|Un corriere che lancia i pacchi fragili dal furgone
🧑‍🎓|Uno che ha copiato la tesi e ora insegna etica
🧑‍🦯|Uno che ruba il bastone ai ciechi per un video "prank"
🏥|Un primario che fa passare avanti solo chi paga in nero
🪤|Uno che avvelena i cani del parco con le polpette
🎭|Un finto prete che si fa intestare le eredità
🧯|Uno che fa scattare l'antincendio in ospedale per ridere
💼|Un manager che ha insabbiato il difetto delle auto che si incendiano
💒|Un testimone di nozze che si è portato a letto la sposa la sera prima|18
🍑|Un massaggiatore con un concetto molto personale di "lieto fine"|18
👙|Uno che ha messo una telecamera nel camerino della palestra|18
🎟️|Un bagarino che rivende i biglietti di Taylor Swift a 3000 euro
🖊️|Uno che vende autografi falsi di Messi su Vinted
📣|Uno che spoilera il vincitore di Sanremo prima della finale
🎤|Uno che al karaoke canta Sfera Ebbasta senza sapere le parole e non molla il microfono
🕶️|Uno che si spaccia per il cugino di Fedez per entrare gratis nei privé
📱|Uno che al concerto di Vasco filma tutto col tablet alzato davanti a te
🍳|Uno chef che mette la panna nella carbonara davanti a Cracco
🔑|Uno che ha rigato la Lamborghini di Leão per invidia
🤖|Uno che fa i video falsi di Gerry Scotti per vendere integratori
💬|Uno che insulta Sinner sui social perché gli ha fatto perdere la schedina
📺|Uno che chiama la d'Urso per raccontare in diretta gli affari dei vicini
🎫|Uno che ha comprato tutti i biglietti di Ultimo per rivenderli al triplo
# ⭐ STILE RIBALTONE (19/12, Marco: "ma è Hitler da piccolo", "ha appena trovato la cura per il cancro")
👶|Hitler a 8 anni
📑|L'inventore della burocrazia italiana
✈️|Un pilota che ha deciso di schiantarsi apposta, con 150 passeggeri a bordo
🦠|Uno scienziato che ha creato un virus in laboratorio per noia
🎖️|Un dittatore in pensione che si gode i soldi rubati al suo popolo
💾|L'hacker che ha cancellato tutti i backup del mondo
👴|Un serial killer di 92 anni, ormai in pensione
📱|Uno che mette like alle foto della tua ex alle 4 di notte
🎙️|Uno che manda vocali da 7 minuti
🦷|Un dentista che non usa l'anestesia per principio
📹|Uno che va in palestra solo per filmare le ragazze
🚲|Uno che ti ha rubato la bici e ci passa ogni giorno sotto casa tua
🕯️|Il capo di una setta con 40 mogli
☢️|Uno che ha venduto i codici delle atomiche su Telegram
🌳|Uno che ha dato fuoco a un parco nazionale per fare un video
🧯|Uno che ha staccato gli allarmi antincendio di un ospedale per fare uno scherzo
💊|Uno che vende farmaci falsi ai malati terminali
🐋|Un bracconiere che ha ucciso l'ultimo rinoceronte bianco
🎟️|Uno che si è comprato tutti i biglietti della finale di Champions per non farci andare nessuno
💣|Un terrorista che ha appena piazzato una bomba, ma ha dimenticato dove
🧬|Uno che clona i cani degli altri e li rivende come di razza
🎮|Uno che ha venduto il tuo account del gioco con 3000 ore dentro
🧾|L'evasore fiscale più grande d'Italia
🐕|Uno che abbandona il cane in autostrada ogni estate, uno nuovo ogni anno
🏚️|Un padrone di casa che affitta un sottoscala senza finestre a 900 euro
🚑|Uno che chiama l'ambulanza per farsi portare al concerto
🔥|Il piromane che ha bruciato la casa di riposo di tua nonna
🧪|L'inventore della pizza con l'ananas
📵|Uno che legge e non risponde da 47 giorni
🗑️|Uno che butta la spazzatura dal finestrino in autostrada
# ✅ scelte di Marco dalle bozze (19/12)
🎤|Una fan che si accampa 14 ore davanti al palco di Ultimo
🙄|Chi ti chiede "ci sei stasera?" e poi non si presenta
🔊|Chi mette gli audio a tutto volume sul treno
🐈|Uno che ha avvelenato il gatto del vicino perché miagolava
"""

MOD = """
rib|👨‍👧|…è tuo figlio, ma non lo sai ancora
rib|👯|…ha un gemello identico, molto più cattivo, che resterebbe vivo
rib|🔑|…è l'unico che conosce la password del tuo conto in Svizzera
rib|🕰️|…è stato mandato dal futuro per salvare l'umanità
rib|🧬|…è il tuo donatore di sperma anonimo
rib|🪞|…è te stesso, tra 40 anni
rib|🎭|…è un attore: in realtà è tutta una candid camera
rib|🧠|…ha l'intelligenza di un Nobel e il carattere di un criceto
rib|😇|…in una vita precedente era Madre Teresa
rib|😈|…in una vita precedente era un dittatore
rib|🤖|…è un robot così realistico che nessuno se n'è mai accorto
rib|🧟|…è già morto, ma nessuno glielo ha detto
rib|🦸|…ha un superpotere che ancora non conosce
rib|🧑‍⚖️|…è stato appena assolto per insufficienza di prove
rib|📜|…ha appena scritto un testamento: lascia tutto a te
rib|📜|…ha appena scritto un testamento: lascia tutto alla Chiesa di Scientology
rib|💰|…ha vinto 200 milioni al Superenalotto e non ha ancora ritirato il biglietto
rib|🗝️|…è l'unico che sa dov'è sepolto un cadavere. Il tuo.
rib|🕵️|…è un agente sotto copertura a un passo dal fermare un attentato
rib|👑|…è il legittimo erede al trono d'Inghilterra
rib|🎰|…ti ha appena regalato un viaggio alle Maldive, pagato e non rimborsabile
rib|🩻|…ha nello stomaco la chiave di casa tua
rib|📱|…ha in mano il tuo telefono sbloccato
rib|🧳|…ha in valigia la nonna che avevi perso all'aeroporto
rib|🎯|…ha una mira infallibile e ce l'ha con te
rib|🐉|…è il vero padre di tutti i draghi
rib|🌱|…è vegano da 20 anni e non smette di ricordarlo
rib|🦷|…ha i denti più bianchi che tu abbia mai visto
rib|🎵|…è l'autore di tutti i tormentoni estivi degli ultimi 10 anni
rib|📺|…è il vincitore del prossimo Grande Fratello
rib|🧪|…ha nel sangue l'unico anticorpo contro la prossima pandemia
rib|🫀|…è l'unico donatore compatibile per tua madre
rib|💼|…è il tuo nuovo capo, da lunedì
rib|🏠|…è il tuo nuovo coinquilino, per sempre
rib|🧑‍🍳|…cucina la carbonara con la panna
rib|🍍|…mette l'ananas sulla pizza e ne va fiero
rib|🎮|…ha il tuo salvataggio da 300 ore: se muore, si cancella
rib|📸|…ha appena fatto la foto perfetta per il tuo profilo
rib|🦄|…crede ancora che la Terra sia piatta
rib|🧙|…sa i numeri del Lotto di sabato prossimo
rib|💊|…è l'unico farmacista aperto stanotte
rib|🌍|…ha appena fermato il riscaldamento globale con un'invenzione
rib|🎓|…ha appena consegnato la tesi sul tuo computer, senza backup
rib|🛰️|…controlla il satellite che punta un laser su casa tua
rib|🔮|…ha visto il futuro: e tu non ne esci bene
rib|🧸|…è stato il tuo amico immaginario da piccolo
rib|🐕|…è il tuo cane, trasformato in umano da una strega
rib|🍕|…è l'unico che conosce la ricetta della pizza più buona del mondo
rib|🎤|…è il fantasma di Freddie Mercury, e canta ancora
rib|🗳️|…è il voto decisivo per le prossime elezioni
rib|📦|…ha il pacco Amazon che aspetti da tre settimane
rib|🧯|…l'anno scorso ha spento l'incendio di casa tua
rib|🏆|…è così adorabile che investirlo sarebbe una vergogna
rib|🤡|…ha paura dei clown ed è vestito da clown
rib|🍷|…ha in cantina un vino da 40.000 € che stappa stasera con te
rib|🌶️|…sta per scoprire la ricetta del piccante che non brucia
rib|🧾|…ti deve 500 €, e se muore non li rivedi più
rib|💳|…ha la tua carta di credito clonata e la usa solo per buone cause
rib|👽|…è stato rapito dagli alieni e lo rapiranno di nuovo stanotte
rib|🫣|…ti ha visto fare una cosa che non deve sapere nessuno
rib|📓|…ha un diario segreto con una pagina su ognuno di voi
rib|🧑‍🏫|…è la tua professoressa di matematica delle medie
rib|🍼|…è appena diventato papà e non ha ancora visto sua figlia
rib|🐍|…è stato morso da un serpente: il siero ce l'ha solo lui
rib|🦺|…è l'unico che sa guidare il tram
rib|🔧|…è l'unico che sa riparare il freno del tram
rib|🎁|…ha comprato il regalo di Natale per ognuno di voi
rib|🌈|…è la persona più simpatica che tu abbia mai incontrato
rib|🥶|…è appena uscito da 300 anni di ibernazione
rib|🧭|…è l'unico che conosce la strada di casa
con|💣|…ha appena scoperto la cura per il cancro e se la porta nella tomba
con|👻|…se muore, il suo fantasma infesterà casa tua per sempre
con|📰|…se muore, finisce al TG: "Il giudice che ha ucciso…"
con|📈|…se muore, la sua azienda crolla in borsa e tuo padre perde tutto
con|⚰️|…ha già pagato il suo funerale: sarebbe un peccato sprecarlo
con|📵|…se muore, si cancella internet per 24 ore
con|🍕|…se muore, chiude per sempre l'unica pizzeria buona del quartiere
con|🎶|…se muore, al funerale suoneranno Gigi D'Alessio a ripetizione
con|🧑‍⚖️|…se sopravvive, testimonierà contro di te
con|🚔|…se sopravvive, domani lo arrestano lo stesso
con|💍|…se sopravvive, chiederà a {G} di sposarlo
con|🕊️|…se muore, la sua vedova erediterà 3 miliardi e ti farà causa
con|📼|…se muore, verrà pubblicato un video in cui tu fai una figura terribile
con|🧬|…se muore, la sua specie si estingue
con|🍷|…se muore, la sua cantina da 2.000 bottiglie finisce a un astemio
con|🐶|…se muore, i suoi 14 cani finiscono a casa tua
con|🎂|…se muore, muore il giorno del suo compleanno
con|💌|…se muore, nessuno leggerà la lettera d'amore che ha in tasca
con|🏚️|…se muore, la sua casa al mare va all'asta a 1 euro
con|📞|…se sopravvive, ti chiamerà ogni giorno per ringraziarti
con|🗳️|…se sopravvive, si candida a sindaco
con|🧪|…se sopravvive, finisce l'esperimento che distruggerà la città
con|☢️|…se muore, esplode. In un raggio di 3 km.
con|🎖️|…se muore, diventa un eroe nazionale e gli intitolano il tram
con|🧠|…se muore, il suo cervello verrà caricato in un computer
con|🦠|…se muore, gli si rompe in tasca una fiala con un virus
con|📚|…se muore, la sua saga resterà senza il settimo libro
con|🎤|…se sopravvive, farà un podcast su questa esperienza
con|🧾|…se muore, la tassa di successione la paghi tu
con|🧑‍🍼|…se muore, i suoi cinque figli finiscono a casa tua
con|💔|…se muore, {G} non si riprenderà mai più
con|🥂|…se muore, {G} offre da bere a tutti stasera
con|👼|…se muore, va dritto in Paradiso: gli fai un favore
con|🔥|…se muore, va dritto all'Inferno: e ci resta
con|🎥|…se muore, Netflix farà una docuserie su di lui
con|🏟️|…se muore, la sua squadra retrocede
con|🧊|…se muore, si scioglie l'ultimo ghiacciaio delle Alpi
rib|🦹|…è un supereroe in pensione che ha salvato New York nel 2012
rib|🧑‍🎤|…ha scritto la canzone che ballerete al tuo matrimonio
rib|🎪|…è scappato dal circo con l'unica tigre bianca d'Europa
rib|🫅|…è un principe in incognito, e ti lascerebbe metà regno
rib|🪙|…ha in tasca l'unico Bitcoin che vale ancora qualcosa
rib|📡|…sta facendo una diretta: lo guardano 2 milioni di persone
rib|🎬|…sta girando un film: questa è la scena finale
rib|🧑‍🔬|…ha inventato una pillola che fa dimagrire mangiando pizza
rib|🐣|…è appena nato, ma ha già 40 anni
rib|🕹️|…è un personaggio di un videogioco: ha ancora 2 vite
rib|🫙|…ha in mano le ceneri di sua madre, da spargere in mare
rib|🗿|…non ha mai detto una bugia in vita sua
rib|🦜|…ha un pappagallo che ripete tutti i tuoi segreti
rib|🧑‍✈️|…è l'unico pilota del volo su cui partite domani
rib|⛑️|…è l'unico medico nel raggio di 200 km
rib|🧩|…ha l'ultimo pezzo del puzzle da 10.000 che fai da tre anni
rib|🧀|…ha l'ultima forma rimasta di un formaggio leggendario
rib|🪪|…è stato scambiato per un'altra persona: quella vera è sull'altro binario
rib|🎟️|…ha in tasca i biglietti per il vostro concerto preferito, per tutti
rib|🥇|…domani vince l'oro olimpico per l'Italia
rib|🌋|…è l'unico che sa fermare l'eruzione del Vesuvio
rib|🧘|…ha raggiunto l'illuminazione cinque minuti fa
rib|🧑‍🏭|…è l'unico che sa fare i panzerotti come quelli di una volta
rib|🦖|…è l'ultimo che sa risintonizzare i canali della TV
rib|🍀|…porta fortuna: chi lo salva vince al Gratta e Vinci
rib|🐈‍⬛|…porta sfortuna: chi lo salva non vince più niente
rib|🛸|…è un alieno in incognito venuto a decidere se distruggere la Terra
rib|🫵|…è il giudice, in un universo parallelo
rib|📖|…sta scrivendo la tua biografia e non è ancora arrivato alla parte bella
rib|🧑‍💻|…è l'unico che sa come uscire da Vim
rib|🍝|…è l'unico che sa il ragù di sua nonna, morta senza dire la ricetta a nessun altro
rib|🪖|…è un soldato appena tornato a casa dopo due anni
rib|💼|…ha in mano la valigetta coi codici nucleari
rib|🎻|…suona il violino del Titanic, quello vero
rib|🐝|…è l'ultimo apicoltore rimasto: senza di lui, niente più api
rib|🧊|…ha in frigo l'unico rene compatibile per {G}
rib|🎨|…ha appena dipinto il quadro più bello del secolo, ancora umido
rib|⚗️|…ha in tasca l'elisir dell'eterna giovinezza, una dose sola
rib|🧑‍🌾|…è l'ultimo che coltiva il pomodoro San Marzano vero
rib|🛐|…è un santo, certificato dal Vaticano
rib|🧞|…ha appena liberato un genio e gli restano due desideri
rib|🧑‍🚒|…da piccolo ha salvato il giudice da un incendio
rib|🐋|…è l'unico che parla la lingua delle balene
rib|🎁|…è il Babbo Natale vero
rib|🗺️|…ha la mappa di un tesoro e lo dividerà con chi lo salva
con|🧨|…se muore, scatta una faida di famiglia che durerà tre generazioni
con|📣|…se muore, i suoi 2 milioni di follower scopriranno dove abita il giudice
con|🪦|…se muore, sulla sua lapide ci sarà scritto il nome del giudice
con|🎶|…se sopravvive, canterà al tuo matrimonio. Stonato.
con|🏦|…se muore, la banca ti cancella il mutuo
con|🧘|…se sopravvive, ti perdonerà e te lo ricorderà ogni giorno
con|🍽️|…se sopravvive, vi offre una cena stellata a tutti
con|🤳|…se sopravvive, posterà un selfie col tram con scritto "mai stato così vivo"
con|⚖️|…se muore, ti fa causa il suo avvocato, il più cattivo d'Italia
con|🧹|…se muore, il casino che lascia lo pulisci tu
con|🔔|…se muore, le campane della città suoneranno per tre giorni
con|🌑|…se muore, si spegne il sole. Solo per un'ora, ma lo stesso.
con|💤|…se sopravvive, dormirà a casa tua per "riprendersi dallo shock"
con|💒|…se sopravvive, si sposa con chi l'ha salvato
con|🛑|…se muore, il tram si ferma da solo e non uccide più nessuno
con|🥘|…se muore, alla veglia ci saranno 400 arancini gratis
con|🎉|…se muore, la sua famiglia farà festa: lo odiavano tutti
con|📩|…se muore, verrà spedita la mail programmata con tutti i suoi segreti
con|🗞️|…se sopravvive, il giudice finisce sui giornali come un eroe
con|🧔|…se sopravvive, si farà crescere la barba fino a terra per gratitudine
con|🏖️|…se muore, la sua villa al mare diventa un ostello per tutti voi
con|🎯|…se sopravvive, dedicherà il resto della vita a cercare il giudice
con|🐕|…se muore, il suo cane lo aspetterà al binario per sempre
con|💸|…se muore, i suoi debiti passano al primo che lo nomina
num|🧑‍🤝‍🧑|…è legato insieme al suo gemello cattivo
num|🚢|…è con tutto l'equipaggio di una nave da crociera
num|🦆|…è con mamma papera e i suoi 9 anatroccoli
num|🎒|…è con tutti gli Scout del gruppo Roma 12
num|🐝|…ha in mano un alveare con 50.000 api
num|🧑‍🎤|…è con tutta la sua band, batterista compreso
num|🎓|…è con tutti i laureandi della sessione di luglio
num|⛪|…è con tutto il coro della parrocchia
num|🛵|…è con tutti i rider di Milano, in sciopero
num|🧓|…è con le sue sei sorelle, tutte suore
leg|🎤|…canta al karaoke insieme a {G} ogni venerdì
leg|🧳|…è partito in Erasmus con {G} e sa tutto
leg|🍕|…mangia la pizza con l'ananas insieme a {G} di nascosto
leg|🗝️|…ha le chiavi di casa di {G}
leg|📷|…ha fatto da fotografo al matrimonio dei genitori di {G}
leg|🫂|…ha consolato {G} dopo l'ultima rottura
leg|🎲|…ha perso a poker contro {G} la sua macchina
leg|🧑‍🤝‍🧑|…è il gemello separato alla nascita di {G}
leg|🎒|…era il compagno di banco di {G} alle medie
leg|🍻|…ha visto {G} ubriaco al punto da non riconoscersi
leg|📞|…è il primo numero nelle chiamate recenti di {G}
leg|🙈|…ha letto il diario di {G} da bambino
leg|💐|…ha mandato fiori anonimi a {G} per un anno|18
leg|🔥|…ha fatto cose con {G} in una cabina armadio a una festa|18
leg|🛁|…ha fatto il bagno con {G} in una vasca idromassaggio dell'albergo|18
leg|😏|…ha il numero di {G} salvato come "da non chiamare quando sono ubriaco"|18
spi|🍒|…ha appena scritto "sei sveglio?" a sette persone diverse|18
spi|🩱|…è uscito di casa in fretta, senza biancheria|18
spi|🍸|…si ubriaca e bacia chiunque, il giudice compreso|18
spi|🧲|…ha un'attrazione fisica fortissima per i controllori del tram|18
spi|⛓️‍💥|…ha la safe word "tram"|18
spi|🛏️|…ha consumato tre letti quest'anno|18
spi|🎭|…va alle feste in maschera solo per il dopo-festa|18
spi|💅|…ha un profilo segreto dove vende foto dei suoi piedi|18
spi|🫣|…ha appena fatto sesso in un camerino di Zara|18
spi|🥒|…ha il frigo pieno di verdure che non usa per cucinare|18
spi|💦|…ha appena finito di correre, e non era una maratona|18
spi|🍯|…ha appena scoperto il tantra e vuole provarlo con tutti|18
spi|🚗|…ha la macchina coi sedili che si reclinano da soli, per comodità|18
spi|👠|…ha nell'armadio stivali alti fino all'anca, e non sono suoi|18
spi|🎥|…ha registrato tutto quello che è successo ieri sera|18
con|🚫|…se sopravvive, apre un profilo OnlyFans|18
con|🍑|…se sopravvive, ti chiederà un massaggio ai piedi ogni settimana|18
num|5️⃣|…sono in cinque, tutti identici
num|💯|…sono in cento, tutti in fila sui binari
num|👯‍♀️|…sono due gemelli siamesi: o tutti e due o nessuno
num|🧑‍🤝‍🧑|…si porta dietro tutta la famiglia, nonni compresi
num|🚌|…è su un pullman con 40 pensionati in gita
num|🏫|…è in mezzo a una classe intera in gita
num|🐑|…ha con sé un gregge di 300 pecore
num|🎻|…è con tutta l'orchestra della Scala
num|⚽|…è con tutta la sua squadra di calcetto
num|🍼|…ha in braccio due gemelli appena nati
num|🎳|…è con la squadra di bowling del giovedì
num|🧑‍🦳|…è con tutto l'ospizio in gita
num|🐈|…ha in braccio 12 gattini
num|👨‍👩‍👧‍👦|…è con i suoi otto figli, tutti con lo stesso nome
num|🥳|…è con tutti gli invitati del suo addio al celibato|18
leg|💗|…è il motivo per cui {G} va in terapia
leg|💔|…è l'ex di {G}, quello di cui non si parla
leg|💘|…è la cotta segreta di {G}
leg|👨‍👩‍👦|…è il genitore di {G}
leg|🧑‍🤝‍🧑|…è il migliore amico di {G} dalle elementari
leg|🎂|…ha organizzato la festa a sorpresa di {G} per stasera
leg|💸|…ha prestato 2.000 € a {G} e non li ha mai rivisti
leg|📱|…ha 300 screenshot delle chat di {G}
leg|🤫|…sa cosa ha fatto {G} l'estate scorsa
leg|🏠|…vive a casa di {G} e non paga l'affitto da mesi
leg|👶|…è stato il babysitter di {G}, e ha delle foto
leg|🎓|…ha scritto la tesi a {G}
leg|🧓|…è la nonna di {G}, quella che fa le polpette
leg|🧑‍🏫|…ha bocciato {G} tre volte
leg|🚗|…ha distrutto la macchina di {G} senza mai pagare
leg|🐕|…è il cane di {G}
leg|🧑‍⚕️|…è il dentista di {G}: ha visto cose
leg|💒|…sarà il testimone di nozze di {G}
leg|🍝|…è l'unico che fa ridere {G} a crepapelle
leg|🎮|…gioca in coppia con {G} da 10 anni
leg|📸|…ha le foto del primo bacio di {G}
leg|🥷|…ha rubato il fidanzato a {G}
leg|😍|…stanotte ha dormito con {G}|18
leg|💋|…ha baciato {G} a capodanno, e non solo|18
leg|🛏️|…è l'amante segreto di {G}|18
leg|👀|…ha visto {G} nudo per sbaglio, e non se l'è dimenticato|18
leg|🍆|…ha mandato a {G} una foto che {G} non ha più dimenticato|18
leg|📹|…ha un video di {G} che vale più di questa partita|18
spi|⛓️|…è legato ai binari nudo, con le manette pelose|18
spi|❤️‍🔥|…sta tornando dal suo primo appuntamento su Tinder, andato MOLTO bene|18
spi|🩲|…è in mutande, e non sono sue|18
spi|🍑|…ha appena perso la verginità e voleva dirlo a tutti|18
spi|🛏️|…ha un letto con lo specchio sul soffitto|18
spi|🧴|…ha nella borsa un litro di olio da massaggio e nessuna spiegazione|18
spi|📲|…ha 47 match su Tinder in attesa di risposta|18
spi|🎀|…indossa sotto i vestiti un completino di pizzo rosso|18
spi|🔥|…è il protagonista di un video molto visto su un sito molto noto|18
spi|💋|…bacia così bene che il giudice se lo ricorderà per sempre|18
spi|🍌|…ha un talento nascosto che ha fatto piangere di gioia tre persone|18
spi|🛁|…è appena uscito da una vasca idromassaggio con altre tre persone|18
spi|🔞|…ha il telefono pieno di notifiche che è meglio non leggere|18
spi|🫦|…ha appena fatto una proposta indecente al giudice|18
spi|🍾|…stasera ha in programma una cosa a quattro e gli altri tre sono già pronti|18
spi|🧸|…ha una collezione di "giocattoli" che non sono per bambini|18
spi|🌶️|…ha scritto un romanzo erotico ispirato al giudice|18
spi|📺|…è stato eliminato da Temptation Island per eccesso di tentazione|18
spi|🚿|…canta sotto la doccia, ma non da solo|18
spi|👅|…sa fare il nodo al gambo della ciliegia con la lingua|18
spi|🧦|…fa l'amore con i calzini addosso|18
spi|📞|…ha fatto una telefonata erotica al numero sbagliato: era tua madre|18
spi|💃|…ha appena finito un addio al nubilato con lo spogliarellista|18
spi|🦶|…ha una passione per i piedi, soprattutto i tuoi|18
spi|🔐|…ha una stanza rossa in casa e la chiave al collo|18
spi|🍫|…ha spalmato la Nutella dove non si dovrebbe|18
spi|📷|…ha appena mandato un nudo al gruppo della famiglia per sbaglio|18
spi|🥵|…è eccitato, e si vede|18
spi|🌙|…stanotte ha fatto un sogno erotico sul giudice|18
spi|👗|…si è appena rivestito al contrario|18
leg|📱|…ha il numero di telefono di Sinner
leg|🧔|…è il sosia perfetto di Gerry Scotti
rib|🎟️|…ha i biglietti in prima fila per Ultimo e, se sopravvive, te li regala
leg|🍝|…è l'unico che conosce la carbonara approvata da Cannavacciuolo
leg|👗|…è lo stilista di Achille Lauro
rib|🎤|…è appena stato invitato a Sanremo da Carlo Conti
leg|💪|…è il personal trainer di Cristiano Ronaldo
rib|💰|…ha appena vinto un milione da Gerry Scotti
leg|✍️|…ha scritto la canzone che Annalisa porterà a Sanremo
leg|🤷|…è il migliore amico di Khaby Lame
con|🎙️|…se muore, Fiorello ci farà una battuta in diretta domani mattina
leg|🎸|…è il fan numero uno di Vasco e ha visto 400 concerti
con|🚀|…se muore, Elon Musk compra il binario e lo chiama come lui
leg|🤝|…una volta ha stretto la mano a Totti e da allora non se la lava
leg|🎬|…ha fatto la comparsa nell'ultimo film di Checco Zalone
con|🕺|…se sopravvive, canta 'Tuta gold' di Mahmood sul binario
leg|📝|…è il ghostwriter di Lazza
leg|🎩|…è il sosia di Mattarella e lo mandano alle cerimonie noiose
leg|💃|…ha insegnato a ballare a Elodie
leg|🏓|…è l'unico al mondo che ha battuto Sinner a ping pong
con|📺|…se muore, Barbara d'Urso ci fa tre puntate
leg|⛪|…ha cucinato per il Papa
con|🍽️|…stasera ha la cena con Alessandro Borghese: se muore, il ristorante prende 0
leg|🎭|…è il pronipote di Totò
leg|🔫|…ha fatto la comparsa in Gomorra
leg|🍕|…ha la pizzeria dove mangiava Maradona
leg|🏫|…era in classe con Damiano dei Måneskin
rib|⚽|…ha battuto Bobo Vieri al fantacalcio
leg|🧠|…è l'unico ad aver capito un testo di Marracash
leg|🥧|…conosce l'ingrediente segreto di Benedetta Rossi
con|🎶|…se muore, Geolier gli dedica una canzone
leg|🏁|…ha fatto da autista a Valentino Rossi
leg|🎹|…ha suonato il pianoforte con Allevi
rib|👑|…ha appena vinto il Festival di Sanremo
con|📸|…se muore, la Ferragni fa una storia triste con lui
leg|🦁|…ha fatto da controfigura a Zlatan
rib|🏆|…domani gioca la finale di Champions con l'Inter
# ⭐ STILE RIBALTONE (19/12, Marco: "ma è Hitler da piccolo", "ha appena trovato la cura per il cancro")
rib|👶|…ma è Hitler da piccolo
rib|🔬|…ha appena trovato la cura per il cancro
rib|🍼|…ma è Mussolini da neonato
rib|🧠|…ha appena trovato la cura per l'Alzheimer
rib|💣|…è l'unico che sa disinnescare la bomba sotto lo stadio
con|🏛️|…tra 20 anni diventerà Presidente del Consiglio
con|⏳|…tra 20 anni inventerà la macchina del tempo
con|🪐|…tra 20 anni scoprirà la vita su Marte
con|💥|…tra 20 anni scatenerà la terza guerra mondiale
con|🕊️|…è il futuro papà dell'uomo che fermerà la terza guerra mondiale
con|🦠|…è il paziente zero di una pandemia che non è ancora iniziata
rib|☢️|…ha in tasca i codici delle atomiche
con|⚽|…se muore, il calcio italiano viene abolito
con|🌐|…se muore, internet si spegne per sempre
rib|🔥|…ha appena salvato 300 bambini da un incendio
rib|✝️|…è la reincarnazione di Gesù
rib|😈|…è l'anticristo, e lo sa
rib|🎰|…ha il biglietto vincente del Superenalotto in tasca
con|🔪|…se sopravvive, uccide un innocente a caso
leg|📖|…ha scritto il libro che ti ha cambiato la vita
con|🍕|…se muore, il mondo dimentica come si fa la pizza
rib|🐶|…ma è un cane
rib|👧|…ma ha 3 anni
rib|🪞|…sei tu tra vent'anni
leg|💸|…ti deve 5000 euro
leg|📼|…ha il video, e sai benissimo quale
rib|🚋|…e sta guidando il tram
leg|🔍|…ha la tua cronologia di internet
leg|⚰️|…è l'unico che sa dove hai nascosto il corpo
con|💰|…se muore, ti arriva la sua eredità
rib|👨‍👩‍👧|…è il papà di {G}
rib|🧬|…è il clone di {G}
con|🌋|…se muore, il vulcano sotto Napoli si sveglia
con|🌡️|…se sopravvive, la temperatura della Terra scende di 2 gradi
rib|👽|…è un alieno venuto a salvarci
rib|🤖|…è un'intelligenza artificiale che ha preso coscienza
con|📉|…se muore, crolla la borsa di tutto il mondo
rib|🧓|…è l'ultimo testimone della Seconda guerra mondiale
con|🎓|…se muore, tutti gli esami universitari d'Italia vengono annullati
con|🎤|…se muore, Sfera Ebbasta smette di fare musica
con|🎵|…se sopravvive, Geolier gli scrive una canzone
con|🎾|…se muore, Sinner perde tutte le finali per sempre
leg|📲|…ha il numero di telefono di Taylor Swift
con|🏝️|…se sopravvive, MrBeast gli regala un'isola
con|🔴|…se muore, il Milan vince lo scudetto per 10 anni di fila
con|💙|…se muore, Messi torna al Barcellona
con|📺|…se sopravvive, cancellano Sanremo per sempre
rib|🏆|…è il prossimo vincitore di Sanremo
con|⚽|…se muore, Lamine Yamal si ritira
rib|💲|…tra 10 anni sarà più ricco di Elon Musk
leg|🎮|…è l'unico che ha battuto Blur a Fortnite
con|📸|…se muore, Khaby Lame finalmente parla
leg|🔥|…è il ghostwriter di Tony Effe
con|🏎️|…se muore, la Ferrari vince il mondiale
leg|👑|…è il cugino segreto di Lazza
rib|🎬|…è la controfigura di Zendaya
con|🎶|…se sopravvive, Bad Bunny canta al suo matrimonio
leg|🦈|…ha battuto Ronaldo a un rigore
con|🐐|…se muore, Ronaldo e Messi giocano finalmente insieme
rib|🌟|…sarà il prossimo Pallone d'Oro
con|🥤|…se muore, chiudono tutti i McDonald's d'Italia
con|📱|…se muore, TikTok viene chiuso per sempre
leg|🤝|…ha presentato Fedez e la Ferragni
con|🍷|…se sopravvive, regala a tutti voi un weekend a Ibiza
con|🎧|…se muore, Spotify diventa a pagamento per sempre
leg|🎥|…ha fatto la comparsa in Mare Fuori
rib|🧢|…è Anna Pepe prima di diventare famosa
con|💿|…se sopravvive, Olly gli dedica il prossimo album
con|🌊|…se muore, l'Italia non vince più gli Europei
# ✅ scelte di Marco dalle bozze (19/12)
con|🇮🇹|…se muore, l'Italia non va ai Mondiali per altri 12 anni
leg|🏆|…ha i biglietti per la finale di Champions, e te li regala
rib|⏳|…ha comunque 3 giorni di vita
leg|📄|…ha l'assicurazione sulla vita intestata a te
"""

def slug(t, p):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    t = re.sub(r'[^a-z0-9]+', '-', t).strip('-')
    return (p + t)[:40].strip('-')

def righe(txt):
    return [r.strip() for r in txt.strip().split('\n') if r.strip() and not r.strip().startswith('#')]

def carte(txt, p):
    out, ids = [], set()
    for r in righe(txt):
        parti = r.split('|')
        c = {'e': parti[0], 't': parti[1]}
        if len(parti) > 2 and parti[2] == '18': c['a'] = True
        c['id'] = slug(c['t'], p)
        n = 2
        while c['id'] in ids: c['id'] = slug(c['t'], p)[:37] + f'-{n}'; n += 1
        ids.add(c['id']); out.append(c)
    return out

def mods(txt):
    out, ids = [], set()
    for r in righe(txt):
        parti = r.split('|')
        c = {'k': parti[0], 'e': parti[1], 't': parti[2]}
        c['id'] = slug(c['t'].replace('{G}', 'g'), 'm-')
        n = 2
        while c['id'] in ids: c['id'] = slug(c['t'].replace('{G}', 'g'), 'm-')[:37] + f'-{n}'; n += 1
        ids.add(c['id'])
        if (len(parti) > 3 and parti[3] == '18') or c['k'] == 'spi': c['a'] = True
        out.append(c)
    return out

# ⭐ carte coi VIP veri (per il filtro ⭐ VIP del provino)
VIP = re.compile(r"Ultimo|Sinner|Cannavacciuolo|C'è posta|Totti|Fiorello|Messi|Vasco|Al Bano|Leclerc|Amici|Gerry Scotti|Pausini|Cracco|Khaby|Taylor Swift|Sanremo|Sfera|Fedez|Leão|d'Urso|Achille Lauro|Carlo Conti|Ronaldo|Annalisa|Elon Musk|Checco Zalone|Mahmood|Lazza|Mattarella|Elodie|Papa\b|Borghese|Totò|Gomorra|Maradona|Måneskin|Bobo Vieri|Marracash|Benedetta Rossi|Geolier|Valentino Rossi|Allevi|Ferragni|Zlatan|Inter\b|D'Alessio|Yamal|MrBeast|Blur|Tony Effe|Ferrari|Zendaya|Bad Bunny|Pallone d'Oro|McDonald|TikTok|Ibiza|Spotify|Mare Fuori|Anna Pepe|Olly|Milan\b|Barcellona|Europei|Mondiali|Champions")

if __name__ == '__main__':
    d = {'innocenti': carte(INN, 'i-'), 'cattivi': carte(CAT, 'c-'), 'modificatori': mods(MOD)}
    # ID STABILI (19/12): se una carta cambia solo testo resta al suo posto e tiene il suo id
    # (servono alle immagini già fatte). Per aggiungere carte: in fondo alla lista; per toglierle: segnarle, non cancellarle.
    vecchio_f = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'tram', 'carte-nuove.json')
    if os.path.exists(vecchio_f):
        V = json.load(open(vecchio_f))
        for k, l in d.items():
            for i, c in enumerate(l):
                if i < len(V.get(k, [])) and V[k][i].get('e') == c['e']: c['id'] = V[k][i]['id']
    for l in d.values():
        for c in l:
            if VIP.search(c['t']): c['vip'] = True
    # doppioni di testo?
    for k, l in d.items():
        vist = set()
        for c in l:
            if c['t'] in vist: print('DOPPIO', k, c['t'])
            vist.add(c['t'])
    dove = os.path.join(os.path.dirname(__file__), '..', 'giochi', 'tram', 'carte-nuove.json')
    json.dump(d, open(dove, 'w'), ensure_ascii=False, indent=1)
    from collections import Counter
    print({k: len(v) for k, v in d.items()}, Counter(m['k'] for m in d['modificatori']), 'adulti:', sum(1 for k in d for c in d[k] if c.get('a')))
