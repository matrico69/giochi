# 🎉 CACIARA — party games per le serate con gli amici

Una "mega app" di minigiochi: il **Mac/TV** è lo schermo principale, i **telefoni** sono i controller, l'**iPad** fa da game master.
Niente app da installare, niente account: si entra scansionando un QR.

**🔗 Link utili**
- 🎮 **Gioca**: https://matrico69.github.io/giochi/
- 🎯 **Sistema i busti dei personaggi**: https://matrico69.github.io/giochi/busto.html
- 🎛️ **Studio suoni, emote speciali e fusioni**: https://matrico69.github.io/giochi/studio.html
- 🎨 **Tram: griglie per Gemini, carte di prova, idee**: https://matrico69.github.io/giochi/tram-griglie.html
- 📝 **Tram: provino delle carte**: https://matrico69.github.io/giochi/provino.html
- 🧪 **Laboratorio** (solo Marco): https://matrico69.github.io/giochi/laboratorio.html
- 📱 **Telefono**: https://matrico69.github.io/giochi/play.html · 🕹️ **iPad game master**: https://matrico69.github.io/giochi/gm.html

## 🔊 Suoni personalizzati (Studio)
Tutto da **studio.html**, scheda 🔊 Suoni. Su ogni suono (emote, emote speciali, fusioni, suoni dei giochi):
- **✂️ Da un tuo video o audio**: scegli un file (anche un video dal rullino del telefono), ascolta, premi **✂️ Inizia da qui** nel punto giusto, sistema la fine con le maniglie gialle, **✓**.
- **🎙️ Registra** col microfono e taglia allo stesso modo.
- **📺 Da YouTube** (Chrome o Edge sul computer): incolla il link, porta il video un po' prima del punto giusto, premi **📼 Registra** (la prima volta Chrome chiede cosa condividere: **questa scheda** + **"Condividi anche l'audio"**). Il video parte e lo Studio ne prende l'audio; premi **⏹️ Fine** dopo il pezzo e lo ritagli con la forma d'onda come i tuoi video.
  In alternativa c'è **🤖 il robot** (nel riquadro sotto il video): scarica da solo da YouTube, ma di solito serve dargli i cookie del tuo account (vedi sotto).

Ogni suono diventa un **mp3 leggero** (~50 KB, max 6 s) col **volume uniformato** e senza silenzio iniziale, e lo Studio lo **salva su GitHub da solo**: vale per tutti i dispositivi. Il gioco usa solo questi file: niente YouTube durante la serata.

**Lavorare in due (o più)**: chi apre lo Studio con la chiave compare in alto in **👥 Chi c'è adesso**, con il nome e cosa sta facendo. Il suono che un altro sta toccando si colora col suo colore ("✋ Luca · ✂️ taglia") e quando qualcuno salva gli altri lo vedono subito. In alto c'è anche il conteggio dei suoni personalizzati, con il filtro *Tutti / Personalizzati / Di fabbrica*.

**Una volta sola: collegare GitHub** (nello Studio c'è la guida passo passo): crea una chiave su GitHub → *Only select repositories* → `giochi` → *Contents: Read and write* → incollala nello Studio. Resta salvata in quel browser.

**Solo se vuoi usare il robot** e YouTube lo blocca (lo Studio scrive "YouTube ha bloccato il robot"):
1. Installa nel browser l'estensione **Get cookies.txt LOCALLY**, vai su youtube.com con il tuo account, premi l'estensione → **Export** (formato Netscape).
2. Su GitHub: **Settings → Secrets and variables → Actions → New repository secret**, nome `YT_COOKIES`, incolla tutto il contenuto del file, **Add secret**.
3. Rifai 🤖 Crea suono. Ogni tanto (qualche mese) i cookie scadono: si rifà l'export.

## 🤝 Emote fusione
Quando in stanza ci sono certe skin insieme (2, 3… fino a 6 personaggi), sul telefono, nel vassoio 😀, compare la loro **emote fusione**: uno la propone, gli altri ricevono la richiesta e parte sulla TV quando **accettano tutti**. Se anche uno solo dice no, salta. Le fusioni si creano e modificano nello **Studio** (tab 🤝 Fusioni, ➕ Aggiungi skin per farle a più di due).

## Come si gioca

1. Sul Mac apri il sito (es. `https://matrico69.github.io/giochi/`) e premi **F** per lo schermo intero.
2. I giocatori scansionano il **QR** sulla TV, scelgono nome e mostrino.
3. (Facoltativo) Premi **🎛️ Game master** sulla TV e scansiona il QR con l'iPad.
4. Scegli un gioco e premi **▶ Inizia**.

### Tasti sul Mac
| Tasto | Cosa fa |
|---|---|
| `INVIO` / `SPAZIO` / `→` | Avanti |
| `S` | Classifica |
| `P` | Pausa |
| `F` | Schermo intero |
| `M` | Audio on/off |
| `ESC` | Torna alla lobby |

### Dall'iPad (game master)
- **Punti**: scegli il "passo" (1, 5, 10, 50, 100, 500) e premi − / +. Tocca il punteggio per scriverlo a mano.
- **Cronometro**: tocca un tempo per farlo partire; puoi fermarlo, aggiungere 10s, azzerarlo.
- **Comandi del gioco**: mostra risposta, salta domanda, ecc.

## 👑 Capo lobby (giocare senza game master)
Se nessuno vuole fare il game master, o volete giocare tutti: in lobby premete **"👑 Votate il capo lobby"** su un telefono (o **👑 Vota il capo** sulla TV). Tutti votano dal telefono; in caso di pareggio decide la sorte.
- Il capo ha il tasto **👑** in alto sul telefono: sceglie il gioco, lo fa partire, manda **Avanti**, mette in pausa, mostra la classifica, attiva il torneo e usa i comandi del gioco che **non svelano niente**. Non vede mai risposte, domande o immagini segrete, quindi gioca come tutti.
- Se si collega l'iPad del game master, comanda lui e il capo si mette in pausa; quando l'iPad si scollega il capo torna attivo.
- Family Feud è l'unico gioco che serve davvero al game master (deve vedere le risposte per scoprirle).

## Modificare le domande

Ogni gioco ha la sua cartella in `giochi/`. Le domande del Quiz Lampo sono in
[`giochi/quiz-lampo/domande.json`](giochi/quiz-lampo/domande.json):

```json
{ "domanda": "Qual è il simbolo chimico dell'oro?", "risposte": ["Ag", "Au", "Or", "Go"], "corretta": 1 }
```
- `corretta` è la posizione della risposta giusta **partendo da 0** (0 = prima, 1 = seconda, …).
- Puoi aggiungere `"immagine": "foto.jpg"` (metti il file nella stessa cartella).
- In alto nel file: `tempo` (secondi per domanda), `mescola` (ordine casuale), `classificaOgni` (ogni quante domande mostrare la classifica).

Si può modificare direttamente da GitHub: apri il file → matita ✏️ → "Commit changes". Dopo ~1 minuto è online.

## Passaparola 🎡

La ruota dell'alfabeto (21 lettere, 150 secondi). Si risponde **a voce**, il game master giudica.
1. **Modalità** (iPad, click sulla TV o tasti `1`/`2`): **Da solo** oppure **1 contro 1**.
2. **Giocatori**: uno, oppure due (il n° 1 gioca per primo).
3. **Categorie**: Generale, Cibo, Geografia, Sport, Animali, Cinema e TV — anche più di una insieme (le lettere vengono pescate a caso tra quelle scelte).

- Nell'**1 contro 1** si gioca a turni: prima la ruota del primo, poi quella del secondo, con in piccolo il punteggio da battere. Vince chi fa più lettere (a parità: meno errori, poi più tempo avanzato).
- **Errore**: il tempo si ferma e la TV mostra la risposta giusta; si riparte con **▶ Riprendi**.
- **Passaparola**: la lettera torna al giro dopo.
- **Definizione sulla TV** sì/no dall'iPad (tasto `D`): con "no" la legge il game master.
- Tasti sul Mac: `G` giusta, `X` sbagliata, `SPAZIO` passaparola / riprendi / avanti.
- **Pubblico**: chi guarda compare a lato e dal telefono manda emote che si vedono sulla TV.
- Punti: 100 per lettera, +500 ruota perfetta, +300 a chi vince l'1 contro 1.

**Aggiungere una categoria**: in [`giochi/passaparola/domande.json`](giochi/passaparola/domande.json), dentro `"categorie"`, copia un blocco esistente e cambia nome, `emoji` e le definizioni. Per ogni lettera puoi mettere quante definizioni vuoi: `{ "tipo": "inizia", "definizione": "...", "risposta": "..." }` (oppure `"tipo": "contiene"` per lettere difficili come H, Q, Z). Le lettere mancanti vengono prese dalle altre categorie.

## Tabù 🤐
1. **Squadre**: si dividono da sole a caso. Si cambiano toccando i giocatori (TV o iPad), con "Cambia squadra" dal telefono o con 🔀 Mischia.
2. **Turno**: chi descrive preme **Via!** sul telefono. Vede la carta con ✅ Indovinata e ⏭️ Passo (3 a turno). I compagni indovinano a voce; gli avversari vedono la stessa carta e un grosso tasto **🚨 BIP!**
3. **BIP**: il tempo si ferma e tutti votano dal telefono se togliere il punto (in caso di parità il punto resta). La carta viene scartata, poi si riparte. Il game master può decidere senza aspettare i voti.
4. **Sulla TV** ci sono solo il timer, il punteggio e le parole indovinate. Le squadre si alternano: 3 turni a testa da 60 secondi.

Carte e regole stanno in `giochi/tabu/parole.json`: tempo, turni, passi, nomi delle squadre e tutte le carte (parola + 5 vietate).
Tasti: `G` indovinata, `N` passo, `B` bip, `Y`/`X` per decidere il voto.

## Schermo intero su telefono e iPad
Usa il tasto ⛶ in alto. Su **iPhone** Safari non lo permette: il tasto spiega come aggiungere Caciara alla schermata Home, e da lì si apre senza barre.

## Provare senza internet / con più schede

Aggiungi `?local=1` all'indirizzo: TV, telefoni e iPad si possono aprire come **schede dello stesso browser** (utile per provare da soli).

## Aggiungere personaggi e skin 🧑‍🎨

1. Prepara l'immagine del personaggio intero (PNG o JPG, anche con sfondo bianco).
2. Dagli il nome **`personaggio__skin`** (due trattini bassi), per esempio `marco__re.png`, `marco__casual.png`, `giulia__base.png`.
3. Su GitHub apri la cartella **`personaggi/originali`** → **Add file → Upload files** → trascina le immagini → **Commit changes**.
4. Aspetta 1-2 minuti: un robot di GitHub (tab **Actions**) toglie lo sfondo, inquadra il personaggio e lo aggiunge al gioco. Ricarica il gioco e lo trovi nella scelta del personaggio sul telefono.

Nomi carini e regolazioni (facoltativo) in [`personaggi/regolazioni.json`](personaggi/regolazioni.json):
```json
{ "marco": { "nome": "Marco" }, "marco__re": { "skin": "Il Re" } }
```
Il cerchio del mezzo busto è **uguale per tutti**: si sceglie con la pagina [`busto.html`](https://matrico69.github.io/giochi/busto.html) (zoom, altezza) e si salva in `regolazioni.json` come `"_busto": {"x": 512, "y": 365, "r": 265}`. Solo se una skin proprio non torna, `"faccia": [x, y, raggio]` le dà un cerchio suo.

**Importante:** disegna/esporta tutti i personaggi **sulla stessa tela e alla stessa scala** (es. 1024×1024, piedi in basso): il robot non li ingrandisce più uno per uno, così restano grandi uguali.

Consigli: personaggio intero, in piedi, ben staccato dallo sfondo; tutte le immagini con lo stesso stile. Se hai già il PNG trasparente il risultato è perfetto.
Il personaggio respira e ondeggia appena. Le emote (esulta, triste, arrabbiato, sorpreso, balla, scorreggia…) muovono un po' l'immagine e aggiungono un effetto (✨ 💧 💢 ❗ 🎵 💨) senza toccare il disegno.
Per togliere un personaggio basta cancellare la sua immagine da `personaggi/originali`: il robot lo toglie dal gioco.

## 5 Secondi ⏱️
1. Dall'iPad scegli **versione** (😇 normale, 😈 senza censure, 🎲 mista) e **chi decide** (⚖️ il tribunale: votano gli altri dal telefono · 🎛️ il game master: dai tu il punto).
2. **Chi tocca?** Tocca un giocatore (TV o iPad, o 🎲 a caso): parte subito la domanda con 5 secondi, ticchettio sempre più veloce e buzzer. Sull'iPad vedi in anteprima la prossima domanda e puoi cambiarla prima di partire.
3. Il giocatore urla **3 risposte**. Poi: **VALIDA 👍 / BOCCIATA 👎** dai telefoni degli altri (maggioranza = +1, parità = bocciata), oppure decidi tu. Puoi sempre forzare il risultato o **🔁 Rifai** la stessa domanda.
Domande in `giochi/cinque-secondi/domande.json` (una per riga, seguono "Dimmi 3…"). Tasti: `1-9` giocatore, `V` valida, `B` bocciata, `C` cambia domanda.

## Sarabanda 🎵
Basi karaoke (senza voce) da playlist YouTube, suonate dal Mac; titolo e cantante arrivano da soli sull'iPad. Categorie in `giochi/sarabanda/categorie.json`.
- **🔔 Tutti contro tutti**: chi preme per primo PRENOTA sul telefono, risponde a voce; ✅ +1, ❌ resta bloccato per quella canzone.
- **⚔️ 1 contro 1**: 8 caselle e 90 secondi a testa (il tempo scorre solo mentre suona la tua canzone). Ordine: G1 caselle 1-4, G2 1-4, G1 5-8, G2 5-8, poi le caselle passate (gialle) una a testa. Dall'iPad: ✅ Giusto, ❌ Sbagliato, ⏭️ Passo. Vince chi ha più verdi; a parità chi ha più tempo. Sulla TV i due personaggi interi ai lati.
Tasti: `G` giusto, `X` sbagliato, `N` passo, `R` rivela.

## Family Feud 👨‍👩‍👧‍👦
Due squadre e un tabellone da 10 risposte (la più popolare vale 10, l'ultima 1). Dall'iPad scegli chi gioca il round (alterna da solo), poi tocchi le risposte giuste per girarle (i punti vanno "in palio") o ❌ Errore. Al 3° errore: **STEAL**, l'altra squadra ha una sola risposta per rubare tutto. A fine round puoi scoprire le risposte rimaste (in grigio). La categoria può essere nascosta o mostrata sulla TV. Tasti: `1-9`, `0` (=10) scopre, `X` errore.
Round in `giochi/family-feud/domande.json` (45 pronti).

## L'Impostore 🕵️
Tutti vedono sul telefono la stessa parola segreta (tieni premuto sulla carta per guardarla di nascosto)… tranne l'impostore, che vede solo "SEI L'IMPOSTORE" (e, se vuoi, la categoria).
A turno ognuno dice **una parola** legata alla parola segreta (spazio o "Avanti" per passare al prossimo, o il tasto "Ho detto la mia" sul telefono), poi discussione a tempo e voto segreto dal telefono.
- Accusano un innocente o finisce in parità → l'impostore vince **+2**.
- Beccano l'impostore → ultima chance: se indovina la parola a voce **+1** a lui (decide il GM), altrimenti **+1** a tutti gli altri.
Impostazioni: categorie, 1 o 2 impostori, giri di parole, categoria visibile o no all'impostore. Parole in `giochi/impostore/parole.json` (12 categorie, 360 parole).

## Caciara Party 🎲
Tabellone stile Wii Party: le pedine sono i vostri personaggi. Ogni giro:
1. **un minigioco** tutti insieme coi telefoni: 🥇 +3, 🥈 +2, 🥉 +1 passi bonus;
2. **tutti tirano il dado** scuotendo il telefono (o toccando il dado);
3. le pedine avanzano; caselle speciali: 🚀 +3, 🐌 −3, 🎲 tira ancora, 🌀 scambio di posto con qualcuno.
Vince chi arriva per primo al 🏆. Percorso corto (30), medio (40) o lungo (55).

**🎮 Solo minigiochi**: nelle impostazioni scegli "Solo minigiochi" per giocare senza tabellone: 5, 8, 12 minigiochi o senza fine, 🥇 +3, 🥈 +2, 🥉 +1 punti in classifica e podio finale.
**Minigiochi** (16, scegli dall'iPad quali usare):
- 🎈 Gonfia il palloncino (tocca a raffica), ⚡ Riflessi (tocca al verde), 🏃 Corsa scatenata (scuoti il telefono), ⏱️ Ferma a 7 secondi, 💣 Patata bollente;
- 🎯 Pallina in buca (inclina il telefono o trascina), 🍳 Gira la frittata (tocca quando l'ago è nel verde), 🎣 Pesca (tira appena abbocca), 🧘 Shhh… immobili (tieni premuto senza muoverti);
- 🔢 Conta veloce (quanti 🍕 sulla TV?), 🎨 Tocca il COLORE non la parola, 🚪 Le tre porte (dietro una c'è il 🐊), 🎰 Numero unico più alto, 🪢 Tiro alla fune (a squadre), 🧠 Rifai la sequenza.
- 🏇 Corsa delle scommesse: sulla TV corrono lumache, vecchiette col deambulatore, tartarughe… Prima puntate i vostri 10 🪙 su chi vince, poi dal telefono sabotate con i gettoni rimasti: 🚀 boost al vostro corridore (2 🪙) o 🍌 buccia di banana a chi è primo (3 🪙). Chi vince paga ×3: vince chi finisce con più gettoni.

Su iPhone, la prima volta, il telefono chiede il permesso per il movimento.

## DJ Guerra 🎧
La TV lancia una categoria strana ("la canzone perfetta per entrare al rallentatore in una stanza", "una canzone che ti vergogni di sapere a memoria"…).
- Ognuno **cerca una canzone sul telefono** (ricerca iTunes/Deezer, con 30 secondi di anteprima, senza account) e la manda di nascosto.
- La TV fa sentire tutte le anteprime **senza dire di chi sono**, poi si vota dal telefono (non la propria): **ogni voto = 1 punto** a chi l'ha scelta.
- Impostazioni: 3/5/8 round, 60/90/120 s per cercare, 15/20/30 s di ascolto per brano. Le categorie sono in `giochi/dj-guerra/categorie.json`: aggiungine quante vuoi.

## Che Meme? 🖼️
Sulla TV esce un'immagine, sul telefono hai 7 didascalie: manda quella che ci sta meglio.
- **👨‍⚖️ Un giudice a turno** sceglie la migliore dal suo telefono, oppure **🗳️ votano tutti** (non la propria). La didascalia vincente dà +1. Si vince a 3, 5, 7 punti o senza fine.
- **Immagini**: 40 scene di emoji già pronte, più le vostre:
  - **al momento**: dalla schermata iniziale del gioco con "＋ Aggiungi foto" (o trascinandole sulla TV), dall'iPad con "📷 Aggiungi foto", oppure da ogni telefono. Restano salvate sul Mac anche per le serate dopo (✕ per toglierne una).
  - **fisse per sempre**: caricale su GitHub nella cartella `meme/originali/` (Add file → Upload files → Commit changes); il robot le prepara da solo in un minuto.
- 151 didascalie in `giochi/meme/carte.json`: aggiungine quante vuoi.

## Buzzer 🔔
Non è tra le carte della TV: si apre dalla lobby col tasto 🔔 Buzzer nel menu del game master (iPad) o del capo lobby (telefono).
Un pulsantone su ogni telefono per i giochi che vi inventate (domande a voce, indovinelli, quiz fatti da voi…).
- **🥇 Solo il primo**: sulla TV compare in grande chi ha premuto per primo, gli altri telefoni si bloccano. "Sbagliato" lo esclude e riapre i buzzer agli altri.
- **📋 In ordine**: tutti possono premere, la TV mette in fila chi ha premuto con il distacco dal primo (+0,19 s…). "Sbagliato" passa la parola al prossimo.
Dall'iPad: Giusto (+1, o 2/3/5/10 punti), Sbagliato, Riapri, Apri/Chiudi i buzzer, cambia modalità. Sul Mac: spazio riapri · G giusto · X sbagliato · C chiudi/apri · M modalità.

## Indovina Chi 🤔
Come "Chi sono?": ognuno riceve un'immagine sul telefono e se lo mette sulla **fronte**, con lo schermo verso gli altri. Gli altri la vedono, tu no: fai domande sì/no e scopri chi (o cosa) sei.
- Il telefono mostra prima "🙈 Non guardare!": lo metti sulla fronte, tocchi, e dopo 3 secondi compare l'immagine. Toccando di nuovo si copre.
- **Immagini**: animali, cibo, oggetti e personaggi in emoji (con il nome scritto sotto), mostriciattoli a caso, i vostri personaggi di CACIARA, e le **vostre foto** (dal Mac, dall'iPad o dai telefoni; restano salvate sul Mac). Alle foto puoi dare un nome dall'iPad.
- **Il game master** dall'iPad vede tutto: distribuisce a caso o sceglie per ogni giocatore l'immagine (con le miniature), poi "Via!". Quando qualcuno indovina, lo segna: +1. "Prossimo turno" sposta chi fa la domanda, "Svela tutti" chiude il round.

## Punteggi e modalità torneo 🏆
Ogni partita ha la sua classifica: si parte da 0 e il podio finale è solo di quella partita.
Quiz Lampo dà punti in base alla velocità, Passaparola 1 punto per lettera, Tabù 1 punto a parola a tutta la squadra (−1 se il BIP vale).

**Torneo**: in lobby premi **🏆 Torneo** (sulla TV o dall'iPad). Da quel momento, a fine di ogni partita, la posizione vale punti torneo:
1° 10 · 2° 8 · 3° 6 · 4° 5 · 5° 4 · 6° 3 · 7° 2 · dall'8° 1 (chi fa 0 punti non prende niente).
Dopo ogni partita compare la classifica del torneo; in lobby sotto ogni giocatore vedi 🏆 i suoi punti. Il game master lo chiude con **🏁 Chiudi e premia**: podio finale e medaglie per le partite vinte.

## Emote dai telefoni 😀
Ogni telefono ha il tasto **😀** in alto: apre le emote (😂 🎉 👏 😮 💃 😢 😡 🔥 💨). Sulla TV l'avatar fa l'emote, vola l'emoji e parte un suono.
Massimo **una ogni 2 secondi** a testa: se ne mandi un'altra prima, parte appena scadono i 2 secondi. Il game master può silenziarle tutte col tasto **🔊 Emote** in alto.

**⭐ Emote speciale**: in cima al vassoio c'è quella della tua skin. Funziona come le altre (l'avatar si muove, vola l'emoji, parte il suono), ma movimento, emoji e suono sono quelli della tua skin.
Ogni skin ne ha una (per ora assegnata a sorte); per sceglierla scrivi in `personaggi/regolazioni.json`, per esempio:
```json
{ "marco__re": { "skin": "Il Re", "speciale": "corona" } }
```
Pronte: `corona`, `magia`, `cuori`, `razzo`, `disco`, `kaboom`, `fantasma`, `ninja`, `soldi`, `pizza`. Oppure su misura:
`"speciale": { "nome": "Inchino reale", "emoji": "👑", "suono": "fanfara", "anim": "gloria" }` (suoni e animazioni disponibili sono elencati in `js/emote.js`).

## Struttura

```
index.html        schermo principale (Mac/TV)
play.html         telefono del giocatore
gm.html           iPad game master
css/              stili (theme.css = colori e font di tutto)
js/               il "nucleo": rete, avatar, punteggi, timer…
giochi/elenco.js  elenco e ordine dei giochi nella lobby
giochi/<nome>/    un gioco = game.js + style.css + i suoi dati
personaggi/       personaggi disegnati (originali/ = le tue immagini; il resto lo genera il robot)
tools/            script per preparare i personaggi
```
