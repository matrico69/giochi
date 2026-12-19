#!/usr/bin/env python3
# ============================================================
#  🚋 CARTE NUOVE DEL TRAUMA DEL TRAM (19/12/2026, richiesta di Marco:
#  'più simile al gioco vero, nero e spinto; innocenti innocenti e cattivi
#  cattivi fino alla fine; tanti modificatori fighi; VIP per tipo').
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
🚒|Un pompiere che ha appena tirato fuori una famiglia da un incendio
👰|Una sposa all'uscita dalla chiesa, col riso ancora nei capelli
🔬|Una ricercatrice a un passo dalla cura per l'Alzheimer
🧒|Un orfano che è appena stato adottato
🦮|Un ragazzo cieco col suo cane guida
🍎|Una maestra d'asilo con tutta la classe in gita
👨‍👧|Un padre che fa tre lavori per pagare l'università ai figli
👵|Una nonna che porta le lasagne al pranzo della domenica
🩺|Un'infermiera alla fine di un turno di 36 ore
🎂|Un bambino che va alla sua festa di compleanno, ma non è venuto nessuno
🧑‍🦽|Un ragazzo in carrozzina che ha appena vinto le Paralimpiadi
🐕|Un cane che aspetta alla stazione il padrone che non tornerà più
🎻|Un violinista di strada che suona per pagarsi le cure della madre
🙏|Una suora che ha passato 50 anni in un lebbrosario
🧑‍🍳|Il pizzaiolo che regala la pizza ai senzatetto ogni sera
📚|Una bambina che ha appena imparato a leggere
🎖️|Un reduce di guerra di 98 anni con tutte le medaglie
🫶|Un donatore di midollo in viaggio verso l'ospedale
🚑|Un soccorritore che corre col defibrillatore in mano
🎓|Uno studente che domani discute la tesi, primo laureato della famiglia
🧓|Un nonno che sta insegnando al nipote ad andare in bici
🤰|Una donna incinta di nove mesi, con le acque appena rotte
🐣|Un bambino con il pulcino che ha appena salvato
🎄|Un volontario vestito da Babbo Natale per i bambini dell'ospedale
🧹|Una bidella che conosce il nome di ogni bambino della scuola
🧑‍🏫|Un professore che ha pagato di tasca sua la gita a tutta la classe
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
🫂|Una psicologa che risponde al telefono antisuicidio di notte
🦺|Un operaio che ha trovato un portafoglio e lo ha riportato
🐶|Un cucciolo appena salvato dal canile
🧑‍🦯|Un nonno cieco che si fa leggere il giornale dalla nipote
🥖|Il fornaio che si alza alle 3 da quarant'anni
💉|Il medico che ha inventato un vaccino senza brevettarlo
🛟|Un bagnino che ha salvato 200 persone in carriera
👩‍👦|Una mamma single al primo colloquio di lavoro da anni
🎨|Un bambino che ha disegnato un ritratto per la sua maestra
🏃|Un ragazzo con le stampelle che finisce la sua prima maratona
🧸|Una bambina che dorme ancora col suo orsetto
🍼|Due genitori che portano a casa il primo figlio dall'ospedale
🌱|Una ragazza che ha piantato 10.000 alberi
🧓|Una coppia di anziani al loro 70° anniversario di matrimonio
🐴|Un ragazzo autistico che parla solo col suo cavallo
👨‍⚕️|Un medico di Emergency appena tornato a casa
🎒|Un bambino al primo giorno di scuola, con lo zaino più grande di lui
🤲|Un uomo che ha dato un rene a uno sconosciuto
🕯️|Una ragazza che veglia la nonna in ospedale da una settimana
🏫|Una maestra in pensione che fa ripetizioni gratis
🐧|Un pinguino che porta un sassolino alla sua compagna
👩‍🔬|Una studentessa che ha vinto una borsa di studio a Harvard
🎈|Un clown che fa ridere i bambini in oncologia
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
🤝|Un mediatore che ha appena fermato una guerra
🏅|Una ginnasta di 16 anni alla vigilia delle Olimpiadi
🏡|Una famiglia che ha appena comprato la sua prima casa
👪|Una famiglia in vacanza, la prima dopo cinque anni
💐|Un ragazzo che porta i fiori sulla tomba della madre ogni domenica
🧒|Un bambino che crede ancora a Babbo Natale
🎭|Un attore anziano alla sua ultima recita
🚴|Un postino in bicicletta che fa le consegne in montagna
🦉|Un vecchio maestro di scacchi che insegna nel carcere minorile
🫀|Un cardiochirurgo con un cuore da trapianto nella borsa frigo
🐟|Un bambino che libera il pesce appena pescato
🥇|Una campionessa olimpica che ha donato la medaglia all'ospedale
🌍|Un ragazzo di 15 anni che pulisce le spiagge da solo
📯|Un trombettista della banda del paese
🧕|Una nonna che cuce coperte per i senzatetto
🙇|Un cameriere che lavora con un sorriso a fine turno
💒|Due fidanzati di 85 anni appena sposati
🧑‍🎄|Un bambino che scrive la letterina a Babbo Natale per i genitori
🐈|Il gatto della biblioteca comunale
🐢|Una tartaruga di 150 anni
🧑‍🔧|Il meccanico che ti ripara la macchina e non ti fa pagare
🚂|Un ferroviere al suo ultimo giorno prima della pensione
🧑‍⚖️|Un'avvocata che difende gratis chi non può pagare
🎪|Una trapezista che lavora senza rete
🍦|Un gelataio che regala il cono ai bambini tristi
👨‍👩‍👧‍👦|Una coppia che ha adottato quattro fratellini insieme
🧑‍🎤|Un cantante di Sanremo che dona tutto il cachet in beneficenza
🏟️|Un calciatore di Serie A che va a trovare i bambini malati senza telecamere
"""

CAT = """
📞|Un truffatore che svuota i conti delle vecchiette al telefono
🐕|Uno che abbandona il cane in autostrada prima delle vacanze
🔪|Un chirurgo che opera ubriaco
💍|Un uomo che ha sposato la moglie solo per l'assicurazione sulla vita
🎗️|Un'influencer che finge un tumore per raccogliere donazioni
🔫|Un sicario in pausa pranzo
🧊|Un trafficante d'organi con la borsa frigo ancora piena
📸|Il tuo ex che gira le tue foto private nel gruppo del calcetto
🐘|Un bracconiere con una zanna d'avorio in mano
⛪|Uno che ruba le offerte in chiesa
🍺|Un pirata della strada che ha investito qualcuno ed è scappato
🏦|Un banchiere che ha fatto fallire i risparmi di migliaia di famiglie
💊|Uno spacciatore fuori da una scuola media
🧑‍💼|Il capo che ti ha licenziato con un messaggio la vigilia di Natale
🪧|Un neonazista con la testa rasata e un tatuaggio di cui si pentirà
🏚️|Un padrone di casa che affitta un sottoscala a 900 € al mese
🐈|Uno che lancia i gattini dal cavalcavia per i video
🎰|Un usuraio che si è preso la casa a una famiglia
🧑‍⚕️|Un finto medico che vende cure miracolose contro il cancro
🏭|Il padrone di una fabbrica che scarica veleni nel fiume
🕵️|Uno stalker che conosce i tuoi orari meglio di tua madre
💼|Un politico che ha rubato i soldi della ricostruzione dopo il terremoto
🧑‍🏫|Un professore che boccia apposta chi non gli sta simpatico
🥊|Uno che picchia la fidanzata e poi posta "tvb amore mio"
🦮|Uno che si finge cieco per saltare la fila
🗑️|Uno che scarica l'amianto nel bosco
💸|Un evasore fiscale con tre yacht intestati alla nonna
🎣|Un truffatore che fa phishing con finti messaggi delle Poste
🔥|Un piromane che ha bruciato un bosco per noia
🐶|Un allevatore di cani che li tiene in gabbia per tutta la vita
🎓|Uno che ha comprato la laurea e ora fa il medico
👔|Un manager che ha licenziato 300 persone e si è dato un bonus
🧾|Un commercialista che ruba ai suoi clienti anziani
🚗|Uno che parcheggia sul posto dei disabili "solo un attimo"
👻|Uno che ha ghostato la fidanzata dopo che lei è rimasta incinta
🎮|Uno che insulta i bambini online per sentirsi forte
🐒|Un circo che tiene le scimmie incatenate
📰|Un giornalista che inventa notizie per far licenziare la gente
🧙|Un finto mago che spilla soldi alle vedove
🍷|Un sommelier che riempie le bottiglie da 500 € col vino del discount
💉|Uno che vende vaccini falsi
🏗️|Un costruttore che ha usato cemento depotenziato in una scuola
🧑‍🍳|Un ristoratore che serve pesce scaduto e lo chiama "frollato"
🎭|Un truffatore di matrimoni che ha sposato sei vedove
⚖️|Un giudice corrotto che ha fatto uscire un boss
💀|Un boss mafioso in latitanza da trent'anni
🧪|Uno chef che mette il topicida nel piatto del critico
🕶️|Un trapper che fa dissing a sua madre in un pezzo da disco d'oro
📺|Un tronista che ha tradito in diretta tre corteggiatrici
🎄|Un influencer che vende un pandoro "benefico" e tiene tutto
⚽|Un calciatore di Serie A che simula il rigore al 95°
🎙️|Un conduttore che umilia i concorrenti per lo share
🏛️|Un politico in campagna elettorale che bacia neonati e taglia gli asili
🎤|Un cantante che fa playback e insulta i fan che non applaudono
💄|Un'influencer che fa la beneficenza solo con la telecamera accesa
🏆|Il vincitore di un reality che ha bullizzato tutti nella casa
📱|Un tiktoker che fa scherzi alle vecchiette per le views
🎬|Un produttore di Hollywood con troppi accordi di riservatezza
🤑|Un guru delle criptovalute che è scappato con i soldi di tutti
🧔|Un santone che si fa intestare le case dei fedeli
🛳️|Un capitano che abbandona la nave prima dei passeggeri
🏨|Un hotel che mette le telecamere nelle docce
🐄|Un allevatore che riempie le mucche di antibiotici
🧑‍💻|Un hacker che ha bloccato i computer di un ospedale per un riscatto
🎂|Uno che si è mangiato la torta del compleanno di un bambino
🥷|Un ladro che svaligia le case durante i funerali
🎲|Un genitore che si gioca alle slot i soldi della mensa dei figli
🚑|Uno che segue le ambulanze per arrivare prima nel traffico
🏋️|Un personal trainer che vende anabolizzanti ai sedicenni
🧛|Un affittuario che non paga da tre anni e non se ne va
🧱|Uno che costruisce abusivo sulla spiaggia e poi chiede il condono
🎓|Un barone universitario che fa firmare i suoi articoli agli schiavi dottorandi
🪓|Un serial killer in libertà vigilata
🕷️|Uno che scuoia i gatti randagi per farne colli di pelliccia
🚬|Un dirigente delle sigarette che dice che fanno bene
🧨|Uno che fa esplodere i petardi nelle cassette delle lettere
🏢|Un amministratore di condominio che ha sparito i soldi del tetto
💔|Uno che fa catfishing alle pensionate e si fa mandare i risparmi
📉|Uno che ha venduto un mutuo impossibile a una famiglia di pensionati
📷|Un fotografo che fa "provini" solo in camera da letto|18
🧑‍🔧|Il meccanico che ti cambia pezzi che funzionano ancora
🚓|Un poliziotto corrotto che fa pagare il pizzo ai negozianti
🧥|Una sciura in pelliccia che fa la fila davanti alla Caritas per rubare i pacchi
🐍|Un cognato che ha fregato l'eredità a tutta la famiglia
👴|Un nonno che lascia l'eredità al gatto per fare dispetto ai figli
🎟️|Un bagarino che ha comprato tutti i biglietti del concerto per rivenderli a 800 €
🛒|Uno che apre i pacchi al supermercato e mangia senza pagare
🔇|Un vicino che chiama la polizia per una festa di compleanno di un bambino
🪦|Un tombarolo che ruba i fiori dai cimiteri e li rivende
📦|Un corriere che lancia i pacchi fragili dal furgone
🧑‍🎓|Uno che ha copiato la tesi e ora insegna etica
🧑‍🦯|Uno che ruba il bastone ai ciechi per fare il video "prank"
🏥|Un primario che fa saltare la fila solo a chi paga in nero
🪤|Uno che avvelena i cani del parco con le polpette
🎭|Un truffatore che si finge prete per farsi lasciare le eredità
🧯|Uno che fa scattare l'allarme antincendio negli ospedali per divertimento
💼|Un dirigente che ha nascosto che le sue auto prendevano fuoco da sole
💒|Un testimone di nozze che si è portato a letto la sposa la sera prima|18
🍑|Un massaggiatore con un concetto molto personale di "lieto fine"|18
👙|Uno che ha messo una telecamera nel camerino della palestra|18
"""

MOD = """
rib|👨‍👧|…è tuo figlio, ma non lo sai ancora
rib|👯|…ha un gemello identico, molto più cattivo, che resterebbe vivo
rib|🔑|…è l'unico che conosce la password del conto in Svizzera dove hai tutti i soldi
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
rib|🎰|…ha già prenotato, pagato e non rimborsabile un viaggio alle Maldive per te
rib|🩻|…ha nello stomaco la chiave di casa tua
rib|📱|…ha in mano il tuo telefono sbloccato
rib|🧳|…ha in valigia la tua nonna, che hai perso all'aeroporto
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
rib|🎮|…ha il tuo salvataggio di 300 ore e lo cancella se muore
rib|📸|…ha appena fatto la foto perfetta per il tuo profilo
rib|🦄|…crede ancora che la Terra sia piatta
rib|🧙|…sa i numeri del Lotto di sabato prossimo
rib|💊|…è l'unico farmacista aperto stanotte
rib|🌍|…ha appena fermato il riscaldamento globale con un'invenzione
rib|🎓|…ha appena consegnato la tesi sul tuo computer, senza backup
rib|🛰️|…controlla l'unico satellite che punta un laser sulla tua casa
rib|🔮|…ha visto il futuro: e tu non ne esci bene
rib|🧸|…è stato il tuo amico immaginario da piccolo
rib|🐕|…è il tuo cane, trasformato in umano da una strega
rib|🍕|…è l'unico che sa la ricetta segreta della pizza più buona del mondo
rib|🎤|…è il fantasma di Freddie Mercury, e canta ancora
rib|🗳️|…è il voto decisivo per le prossime elezioni
rib|📦|…ha il pacco Amazon che aspetti da tre settimane
rib|🧯|…è l'unico che ha spento l'incendio di casa tua l'anno scorso
rib|🏆|…ha già vinto: questa carta non si può investire senza vergogna
rib|🤡|…ha paura dei clown ed è vestito da clown
rib|🍷|…ha in cantina un vino da 40.000 € che stappa stasera con te
rib|🌶️|…sta per scoprire la ricetta del piccante che non brucia
rib|🧾|…ti deve 500 €, e se muore non li rivedi più
rib|💳|…ha la tua carta di credito clonata e la usa solo per buone cause
rib|👽|…è stato rapito dagli alieni e lo rapiranno di nuovo stanotte
rib|🫣|…ti ha visto fare una cosa che non deve sapere nessuno
rib|📓|…ha un diario segreto con una pagina su ognuno di voi
rib|🧑‍🏫|…è la tua professoressa di matematica delle medie
rib|🍼|…ha appena avuto una figlia, ma non è ancora andato in ospedale a conoscerla
rib|🐍|…è stato morso da un serpente: il siero ce l'ha solo lui
rib|🦺|…è l'unico che sa guidare il tram
rib|🔧|…è l'unico che sa riparare il freno del tram
rib|🎁|…ha comprato il regalo di Natale per ognuno di voi
rib|🌈|…è la persona più simpatica che tu abbia mai incontrato
rib|🥶|…è appena uscito da 300 anni di ibernazione
rib|🧭|…è l'unico che sa la strada per tornare a casa
con|💣|…ha appena scoperto la cura per il cancro e se la porta nella tomba
con|👻|…se muore, il suo fantasma infesterà casa tua per sempre
con|📰|…se muore, finisce al TG: "Il giudice che ha ucciso…"
con|📈|…se muore, le azioni della sua azienda crollano e tuo padre perde tutto
con|⚰️|…ha già pagato il funerale e sarebbe un peccato sprecarlo
con|📵|…se muore, si cancella internet per 24 ore
con|🍕|…se muore, chiude per sempre l'unica pizzeria buona del quartiere
con|🎶|…se muore, al funerale suonerà la canzone di Gigi D'Alessio a ripetizione
con|🧑‍⚖️|…se sopravvive, testimonierà contro di te
con|🚔|…se sopravvive, domani lo arrestano lo stesso
con|💍|…se sopravvive, chiederà a {G} di sposarlo
con|🕊️|…se muore, la sua vedova erediterà 3 miliardi e ti farà causa
con|📼|…se muore, verrà pubblicato un video in cui tu fai una figura terribile
con|🧬|…se muore, la sua specie si estingue
con|🍷|…se muore, la cantina con 2.000 bottiglie va a un astemio
con|🐶|…se muore, i suoi 14 cani finiscono a casa tua
con|🎂|…se muore, è oggi il suo compleanno
con|💌|…se muore, nessuno leggerà la lettera d'amore che ha in tasca
con|🏚️|…se muore, la sua casa al mare va all'asta a 1 euro
con|📞|…se sopravvive, ti chiamerà ogni giorno per ringraziarti
con|🗳️|…se sopravvive, si candida a sindaco
con|🧪|…se sopravvive, finisce l'esperimento che distruggerà la città
con|☢️|…se muore, esplode. In un raggio di 3 km.
con|🎖️|…se muore, diventa un eroe nazionale e gli intitolano il tram
con|🧠|…se muore, il suo cervello verrà caricato in un computer
con|🦠|…se muore, libera un virus che aveva in tasca
con|📚|…se muore, non finirà mai il settimo libro della sua saga
con|🎤|…se sopravvive, farà un podcast su questa esperienza
con|🧾|…se muore, la sua tassa di successione la paghi tu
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
rib|🫙|…ha in mano le ceneri di sua madre, da spargere al mare
rib|🗿|…non ha mai detto una bugia in vita sua
rib|🦜|…ha un pappagallo che ripete tutti i tuoi segreti
rib|🧑‍✈️|…è l'unico pilota del volo su cui partite domani
rib|⛑️|…è l'unico medico nel raggio di 200 km
rib|🧩|…ha l'ultimo pezzo del puzzle da 10.000 che fai da tre anni
rib|🧀|…ha l'ultima forma di un formaggio che non esiste più
rib|🪪|…è stato scambiato per un'altra persona: quella vera è sull'altro binario
rib|🎟️|…ha in tasca i biglietti per il vostro concerto preferito, per tutti
rib|🥇|…domani vince l'oro olimpico per l'Italia
rib|🌋|…è l'unico che sa fermare l'eruzione del Vesuvio
rib|🧘|…ha raggiunto l'illuminazione cinque minuti fa
rib|🧑‍🏭|…è l'unico che sa fare i panzerotti come quelli di una volta
rib|🦖|…è l'ultimo che si ricorda come si fa a sintonizzare i canali della TV
rib|🍀|…porta fortuna: chi lo salva vince al Gratta e Vinci
rib|🐈‍⬛|…porta sfortuna: chi lo salva non vince più niente
rib|🛸|…è un alieno in incognito venuto a decidere se distruggere la Terra
rib|🫵|…è il giudice, in un universo parallelo
rib|📖|…sta scrivendo la tua biografia e non è ancora arrivato alla parte bella
rib|🧑‍💻|…è l'unico che sa come uscire da Vim
rib|🍝|…fa il ragù di sua nonna, e la nonna è morta senza dare la ricetta a nessun altro
rib|🪖|…è un soldato appena tornato a casa dopo due anni
rib|💼|…ha in mano la valigetta coi codici nucleari
rib|🎻|…suona il violino del Titanic, quello vero
rib|🐝|…è l'unico apicoltore rimasto: senza di lui, niente api
rib|🧊|…ha in frigo l'unico rene compatibile per {G}
rib|🎨|…ha appena dipinto il quadro più bello del secolo, ancora umido
rib|⚗️|…ha in tasca l'elisir dell'eterna giovinezza, una dose sola
rib|🧑‍🌾|…è l'ultimo che coltiva il pomodoro San Marzano vero
rib|🛐|…è un santo, certificato dal Vaticano
rib|🧞|…ha appena liberato un genio e gli restano due desideri
rib|🧑‍🚒|…ha salvato il giudice da un incendio quando era piccolo
rib|🐋|…è l'unico che parla la lingua delle balene
rib|🎁|…è il Babbo Natale vero
rib|🗺️|…ha la mappa di un tesoro, e vuole dividerlo con chi lo salva
con|🧨|…se muore, scatta una vendetta di famiglia che durerà tre generazioni
con|📣|…se muore, i suoi 2 milioni di follower scopriranno dove abita il giudice
con|🪦|…se muore, sulla sua lapide ci sarà scritto il nome del giudice
con|🎶|…se sopravvive, canterà al tuo matrimonio. Stonato.
con|🏦|…se muore, la banca ti cancella il mutuo
con|🧘|…se sopravvive, ti perdonerà e te lo ricorderà ogni giorno
con|🍽️|…se sopravvive, vi offre una cena stellata a tutti
con|🤳|…se sopravvive, posterà un selfie col tram con scritto "mai stato così vivo"
con|⚖️|…se muore, il suo avvocato è il più cattivo d'Italia
con|🧹|…se muore, chi pulisce il casino che lascia sei tu
con|🔔|…se muore, le campane della città suoneranno per tre giorni
con|🌑|…se muore, si spegne il sole. Solo per un'ora, ma lo stesso.
con|💤|…se sopravvive, dormirà a casa tua per "riprendersi dallo shock"
con|💒|…se sopravvive, si sposa con chi l'ha salvato
con|🛑|…se muore, il tram si ferma da solo e non uccide più nessuno
con|🥘|…se muore, alla veglia ci saranno 400 arancini gratis
con|🎉|…se muore, la sua famiglia farà festa: lo odiavano tutti
con|📩|…se muore, verrà spedita la mail programmata con tutti i suoi segreti
con|🗞️|…se sopravvive, il giudice diventa un eroe sui giornali
con|🧔|…se sopravvive, si fa crescere la barba fino a terra in segno di gratitudine
con|🏖️|…se muore, la sua villa al mare diventa un ostello per tutti voi
con|🎯|…se sopravvive, dedicherà il resto della vita a cercare il giudice
con|🐕|…se muore, il suo cane lo aspetterà al binario per sempre
con|💸|…se muore, i suoi debiti passano al primo che lo nomina
num|🧑‍🤝‍🧑|…è con il suo gemello cattivo, legati insieme
num|🚢|…è con tutto l'equipaggio di una nave da crociera
num|🦆|…è con mamma papera e i suoi 9 anatroccoli
num|🎒|…è con tutti gli Scout del gruppo Roma 12
num|🐝|…ha in mano un alveare con 50.000 api
num|🧑‍🎤|…è con la sua band, e il batterista è appena entrato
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
spi|🚗|…ha i sedili della macchina che si reclinano da soli, per comodità|18
spi|👠|…ha nell'armadio stivali alti fino all'anca, non suoi|18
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
leg|🏠|…vive in affitto a casa di {G} e non paga da mesi
leg|👶|…è stato il babysitter di {G}, e ha delle foto
leg|🎓|…ha scritto la tesi a {G}
leg|🧓|…è la nonna di {G}, quella che fa le polpette
leg|🧑‍🏫|…ha bocciato {G} tre volte
leg|🚗|…ha distrutto la macchina di {G} e non ha pagato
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
spi|🛁|…è appena uscito da una vasca con altre tre persone|18
spi|🔞|…ha lo schermo del telefono pieno di notifiche che è meglio non leggere|18
spi|🫦|…ha appena fatto una proposta indecente al giudice|18
spi|🍾|…stasera ha in programma una cosa a quattro e tre sono già pronti|18
spi|🧸|…ha una collezione di "giocattoli" che non sono per bambini|18
spi|🌶️|…ha scritto un romanzo erotico ispirato al giudice|18
spi|📺|…è stato eliminato da Temptation Island per eccesso di tentazione|18
spi|🚿|…canta sotto la doccia, ma non da solo|18
spi|👅|…sa fare il nodo al gambo della ciliegia con la lingua|18
spi|🧦|…fa l'amore con i calzini addosso|18
spi|📞|…ha fatto una telefonata erotica al numero sbagliato: tua madre|18
spi|💃|…ha appena finito un addio al nubilato con lo spogliarellista|18
spi|🦶|…ha una passione per i piedi, soprattutto i tuoi|18
spi|🔐|…ha una stanza rossa in casa e la chiave al collo|18
spi|🍫|…ha spalmato la Nutella dove non si dovrebbe|18
spi|📷|…ha appena mandato un nudo al gruppo della famiglia per sbaglio|18
spi|🥵|…è eccitato, e si vede|18
spi|🌙|…stanotte ha fatto un sogno erotico sul giudice|18
spi|👗|…si è appena rivestito al contrario|18
"""

def slug(t, p):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    t = re.sub(r'[^a-z0-9]+', '-', t).strip('-')
    return (p + t)[:40].strip('-')

def righe(txt):
    return [r.strip() for r in txt.strip().split('\n') if r.strip()]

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

if __name__ == '__main__':
    d = {'innocenti': carte(INN, 'i-'), 'cattivi': carte(CAT, 'c-'), 'modificatori': mods(MOD)}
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
