# Schermata iniziale, manutenzione, iPad, QR, TV su iPad, schermo intero

## Schermata iniziale
- Titolo: NIENTE codice/QR (tolto su richiesta di Marco); nel laboratorio si entra col tasto 📲.
- `titleScreen()` in host.js: personaggi disegnati interi (`.floaters`), ognuno una volta sola con skin a caso, al massimo 8, posti in base al numero; senza personaggi torna ai mostrini.

## Manutenzione
- Lobby TV (`#b-aggiorna`, `#b-codice`) e iPad (`#g-agg`, `#g-cod`) → cmd `aggiorna` / `nuovo-codice`. `aggiorna`: host manda `{t:'aggiorna'}` a tutti, ognuno chiama `ricaricaTutto()` (ui.js: riscarica con `cache:'reload'` ogni risorsa in `performance` + personaggi.json e le sue webp, poi reload). `nuovo-codice`: host manda `{t:'trasloco', code}`, telefoni/iPad cambiano `?c=` e ricaricano. Dopo questi riavvii la TV va dritta in lobby (`caciara-dritto` in sessionStorage); giocatori e punti restano (sessionStorage).
- Robot personaggi: `concurrency` + push con riprova (prima falliva se nello stesso momento si pubblicava altro → busti non aggiornati).

## Avviso aggiornamento (23/12)
- `js/versione.js` (`V` numero, `COSA` novità in poche parole, tra apici singoli) si pubblica insieme alla modifica. `js/avviso.js` ogni 30 s (e quando si torna sulla pagina) lo rilegge dalla rete: se `V` è più alta di quella aperta mostra `.avviso-agg` in alto. Quindi compare solo quando GitHub Pages ha davvero pubblicato.
- Non ricarica mai da solo. Si vede solo fuori dalle partite: TV titolo/lobby, telefono codice/lobby senza finestre aperte, iPad senza gioco. In lobby il tocco sulla TV aggiorna tutti gli schermi; su telefono e iPad solo quello. ✕ = nascosto fino alla versione dopo. Spento negli iframe (laboratorio, collaudo).
- L'albo e i robot non toccano `versione.js`: niente avvisi per quelli.
- Pubblicazione finita? `gh api 'repos/matrico69/giochi/actions/runs?per_page=5' --jq '.workflow_runs[]|[.name,.status,.conclusion,.head_sha[:7]]|@tsv'`: "pages build and deployment" `completed success` sul proprio commit o su uno successivo (`cancelled` = superato da un push dopo).

## iPad: layout
- 27/12: aperto dalla schermata Home, iPadOS 26 SFOCA una striscia di ~60 px in alto (bug di sistema, WebKit 301994, non si spegne da CSS). Quindi con `body.da-home` il contenuto parte a 56-58 px. Sul singolo iPad si può provare Impostazioni → Accessibilità → Riduci trasparenza. Sempre da Home la pagina è 32 px più bassa dello schermo: `--alto` (js/gm.js) allunga lo sfondo, se no sotto resta una fascia scura.
- 27/12: pannello senza scorrimento per la LOBBY e per TUTTI i giochi, da 740×560 px in su (sul telefono resta quello vecchio di `js/gm.js`). `js/gm-nuovo.js` = cornice (testata, tempo, giocatori, tasti in basso, menù) + regole del Quiz di Fabio (`pannelloNuovo: true` → `game.suo`); `js/gm-giochi.js` = centro degli altri giochi e della lobby.
- Un gioco nuovo non deve fare niente: `smista()` legge i comandi di sempre e decide dove vanno (regole in testa a `gm-giochi.js`). Per aiutarlo: comando principale con id `next`/`via`/`inizia` o stile giallo/lilla/menta; `end` corallo = Termina; `p:<id giocatore>` = carta con la faccia; scelte accese/spente con icona ✅/⬜ e lo stesso prefisso; impostazioni scritte "Nome: valore". Giudizi (`giusto`, `sbagliato`, `passo`…) sono in `GIUDIZI`: un id nuovo si aggiunge lì.
- Se non c'è niente da fare il tasto in basso resta "Avanti" (di vetro): salta le attese come il vecchio Avanti.
Colonna sinistra: schermo/domanda + gioco. Colonna destra: giocatori + cronometro (spostato lì su richiesta).

## Lettore QR
`js/scanner.js`: `scansionaQR()` apre la fotocamera a schermo intero (overlay `.qr-scan`, CSS in theme.css), usa `BarcodeDetector` se c'è, altrimenti jsQR da jsdelivr; `leggiCodice(testo)` → `{code, pin}`. Telefono: `#b-scan` nella schermata del codice; iPad: `#b-scan` nel login (col QR del game master entra da solo). Serve HTTPS (GitHub Pages ok).

## TV su iPad (dicembre 2026)
- index.html ha i meta da web app (`apple-mobile-web-app-capable`, viewport senza zoom) e `manifest-tv.webmanifest` (start_url index.html, fullscreen, orizzontale): da Safari → Condividi → Aggiungi a Home = 'Caciara TV' senza barre (memoria separata: l'albo arriva comunque da albo.json).
- `#b-fs` e `#b-fs-titolo` (solo su touch) usano `bottoneSchermoIntero(btn, {tv:true})`: Mac = Fullscreen API, iPad = finestrella con 'Aggiungi a Home' + 'Usa lo schermo intero di Safari'.
- Touch (`html.tv-touch`, pointer coarse o maxTouchPoints > 1): tocco sul titolo = entra; bottone fisso `#b-avanti` 'Avanti ▶' in basso a destra in gioco e quando la TV aspetta (fa `next()`, come lo spazio); `touch-action: manipulation`, niente selezione. Premi start → `keepAwake()` (schermo sempre acceso).

## Schermo intero
`bottoneSchermoIntero(btn)` in ui.js (telefono: bottone '⛶ Schermo intero' `#b-fs2` nella LOBBY, quello nell'header `#b-fs` è nascosto perché schiacciava il nome; GM header): Fullscreen API (anche webkit per iPad); su iPhone, dove non esiste, spiega "Aggiungi alla schermata Home" (meta apple-mobile-web-app-capable, icona.png, manifest.webmanifest).

## Emoji centrate (25/12)
Sul Mac di Marco le emoji sono disegnate più a destra del loro spazio: nei cerchietti restano storte e prima di una parola si attaccano al testo. Qui (Linux) non si vede. `eimg('🎲')` di `js/emoji.js` le ritaglia ai pixel veri e dà un'immagine da 1em centrata; `eimg('🎲', 'inl')` = dentro una riga di testo, con lo spazio giusto dopo. Usarla per ogni emoji in un cerchio/quadrato o attaccata a una scritta sulla TV. Non usarla dove `js/momenti.js` cerca l'emoji nel testo.

## Icona personalizzata sulla Home (28/12/2026)
- Provata da Marco sull'iPhone: `<link rel="apple-touch-icon">` cambiato da JS con un `data:` PNG funziona (l'icona si fissa quando si aggiunge).
- Shop → scheda 📱 Icona (`htmlShop` in `js/fogli.js`) e in lobby `#b-icona` "📲 Metti Caciara sulla Home" (solo dal browser, non dall'app). Tutti i personaggi e i look, 8 `SFONDI`; il centro è quello dei mezzi busti (`bustoDi`, quindi busto.html vale anche qui). `js/icona.js`: `htmlIcona` = anteprima, `pngIcona` = quella vera; se cambi una cambia anche l'altra.
- "Mettila sulla Home" apre in Safari `play.html?icona=<pg>.<skin>.<sfondo>&n=<unico>` (dall'app con `x-safari-https:`, non documentato: se non va, il link è già copiato), disegnata da `js/icona-home.js`. Lì NIENTE manifest: l'icona riparte dal suo indirizzo, diverso da ogni altra Caciara già sulla Home, senza cambi di pagina. Le due versioni prima (salto da `icona.html` a `play.html`; manifest con lo stesso `start_url` della Caciara vecchia) a Marco si aprivano quasi sempre in Safari. Così a Marco FUNZIONA (28/12): non rimettere manifest o salti di pagina. Se a qualcuno si apre in Safari, guardare l'interruttore "Apri come app web".
- Chi sei (pid, profilo, PIN sì/no, mai il PIN) passa dopo `#` e poi in un cookie di 1 ora: iOS ≥ 17.2 copia i cookie nell'app nuova, il localStorage no; li riprende `js/riprendi.js` in play.html. Se non arriva, si rientra col PIN come prima.
- TV e game master hanno icone loro, fisse: `icona-tv.png`, `icona-tv-512.png`, `icona-gm.png`. Chi le ha già sulla Home deve toglierle e rimetterle.
