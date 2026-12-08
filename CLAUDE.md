# CACIARA — note per Claude

Progetto di Marco: web app di party games per serate con amici. Lingua: **italiano** (UI, commenti, messaggi).
Pubblicata con GitHub Pages dal branch `main` (sito statico, nessun build step, ES modules puri).

## Architettura
- `index.html` + `js/host.js`: schermo principale (Mac/TV). Tela fissa 1600×900 scalata (`--scale`). Contiene stato giocatori/punteggi, timer, classifica, podio, overlay, gestione game master.
- `play.html` + `js/phone.js`: controller telefono (tema chiaro panna). Identità in localStorage (`caciara-pid`, `caciara-profilo`), sessionStorage in modalità `?local=1`.
- `gm.html` + `js/gm.js`: pannello iPad (punti, timer, comandi). Riceve `gm-state` dall'host, manda `{t:'gm', cmd}`.
- `js/net.js`: PeerJS da CDN (id host = `caciara-v1-<CODICE>`), oppure BroadcastChannel con `?local=1`. Heartbeat ping/pong, riconnessione automatica.
- `js/avatar.js`: mostriciattoli SVG originali `{specie, colore, occhi, bocca, accessorio}`; `renderAvatar(av, {size, animato, umore, emote})` corpo intero, `renderBust(av, {size, emote})` mezzo busto nel cerchio. Emote: esulta, balla, ride, saluta, triste, arrabbiato, sorpreso, corre (CSS in theme.css). 
- Personaggi disegnati: avatar `{pg, skin}`; immagini ferme in `personaggi/<pg>/<skin>.webp` + `personaggi/personaggi.json` (generati da `tools/prepara_personaggi.py`, anche via GitHub Action `.github/workflows/personaggi.yml` quando si caricano file in `personaggi/originali/` nominati `pg__skin.ext`). Scala: la tela originale (lato lungo) → 1024, NON più per bounding box (personaggi grandi uguali restano uguali). Mezzo busto = cerchio unico `busto {x,y,r}` in personaggi.json (da `_busto` in regolazioni.json, scelto da Marco: x 506, y 275, r 245), `bustoDi()` in avatar.js; `busto.html`: cursori base + "Cerchio suo" per singola skin, genera regolazioni.json da incollare su GitHub (link edit). `faccia` [x,y,r] solo come eccezione per una skin. Animazioni SOLO CSS leggere (respiro, emote piccole `pg-*` in theme.css + emoji `::after`). Clip video e pupazzi a pezzi: rimossi (dicembre 2026), Marco ha ricominciato da zero; ora nessun personaggio caricato. Profilo con pg non più esistente → mostrino a caso (phone.js).
- Emote globali: `js/emote.js` (lista, ATTESA_EMOTE 2 s). Telefono: tasto 😀 in header → vassoio, `{t:'emote', id}`; `api.emote(id)`, `api.EMOTE` per i giochi. Host `riceviEmote`: 1 ogni 2 s per giocatore (quella in più parte allo scadere, tiene l'ultima), suono `sfx.emote(id)`, avatar + emoji volante su scorebar (gioco) o riga giocatori (lobby), poi `handlers.onEmote(p, em)` del gioco. GM: chip `#g-emote` → cmd `emote-mute`; host manda `{t:'emote-stato', on}` ai telefoni.
- Emote speciale per skin (scelte in `personaggi/regolazioni.json` → `speciale`, preset in `SPECIALI` di emote.js, suoni in `SUONI_SPECIALI` di ui.js, animazioni `em-sp-*` in theme.css; 7 personaggi: Antonio Mi Spiego, Chiara, Fabio, Gaia, Giulia, Luca, Marco, 32 skin; Giulia ha faccia [506,290,245]): `specialeDi(avatar)` in emote.js (preset SPECIALI o `skin.speciale` da regolazioni.json → personaggi.json; mostrini/skin senza scelta = preset per hash). Telefono: bottone `#em-sp` in cima al vassoio, manda id `speciale`; come le altre emote: avatar con classe `em-sp-<anim>` (theme.css) + emoji volante + `sfx.speciale(suono)`. Niente overlay grande né pioggia (tolti su richiesta).
- Punteggi: ogni partita riparte da 0 (startGame). Quiz = velocità, altri 1 punto a risposta. Torneo (`S.torneo`, salvato in sessionStorage): attivato in lobby (TV `#b-torneo` o GM cmd `torneo` azione inizia/classifica/chiudi); a fine partita (ctx.end dopo podio) `torneoDopoPartita` dà punti per posizione [10,8,6,5,4,3,2,1]; `chiudiTorneo` = podio finale (`podium({righe, titolo, unita})`).
- `js/creator.js`: scelta avatar (tab Personaggi / Mostrino). `js/ui.js`: toast, coriandoli, suoni sintetizzati (WebAudio), QR (qrcode-generator da CDN), wakeLock.
- `css/theme.css`: variabili colore, font (Fredoka titoli, Nunito testo), `.btn` cicciotti, `.card`, animazioni.

## Aggiungere un gioco
1. Cartella `giochi/<id>/` con `game.js` (export default) + `style.css` + dati JSON.
2. Aggiungi `'<id>'` in `giochi/elenco.js` (niente più carte "Presto"). Lobby: ≤8 giochi 4 per riga, ≤12 6 per riga compatti, oltre pagine da 12 con ‹ ›.
3. `game.js` esporta: `nome, icona, colore, descrizione, collegamento (bool: usa i telefoni), minGiocatori, timerProprio (bool: nasconde il cronometro generico sull'iPad)`,
   `async host(ctx)` → ritorna handler `{ onInput(player, data), onAction(id), onTimerEnd(), onPlayerJoin(p), onPause(bool), onKey(e), onEmote(p, em), destroy() }`,
   `phone(view, data, api)` → disegna in `api.root`; `api.send(data)` manda input; `api.me`, `api.sfx`, `api.vibrate`, `api.renderAvatar`, `api.esc`.
4. `ctx` (host): `stage, players({conTelefono}), player(id), addPoints(id,n), sendTo(id,view,data), sendAll(view,data,filter), phoneWait(id|null,{title,text,emoji,mood}), timer.start(sec,{onEnd}), waitNext(), setControls([{id,label,icon,style}]), setInfo(txt), setQuestion({numero,testo,risposte,corretta,nota,prossima}) (solo sull'iPad del GM), showScores({title}), markPlayers({id:bool}), emote(id, emote, ms) (sulla barra punti), medaglia(id, {emoji, nome, desc}) (mostrate sul podio), intermezzo('via'|'round'|'classifica', {titolo, sottotitolo, durata}) → Promise, loadJSON(file), end({podio}), alive, sfx, confetti, esc, renderAvatar`.
   - "Avanti" (spazio / iPad): risolve `waitNext()` se in attesa, altrimenti `onAction('next')`.
   - Il CSS del gioco va caricato dal gioco stesso (vedi `css()` in quiz-lampo).
   - Prefissi classi CSS per gioco (es. `.ql-` TV, `.qp-` telefono) per non pestare altri giochi.

## Rifiniture
- Temi colore (`data-tema` su html: notte, tramonto, oceano, bosco, caramella): tasto T o 🎨 dal GM. Sfondo con `.blobs`. Frecce in lobby per scegliere il gioco. Stile: carte color panna, colori caramella, emoji iOS (a Marco piacciono: NON sostituirle con icone).

## Giochi
- `quiz-lampo`: quiz 4 risposte coi telefoni.
- `passaparola`: ruota alfabeto, solo TV + GM. Modalità da solo / 1 contro 1 a turni (punteggio del primo in piccolo), categorie multi-selezione dal GM (domande.json → categorie → lettere), timer al centro della ruota che si ferma sull'errore, pubblico laterale con emote dal telefono.

- `tabu`: Tabù a squadre (Rossi/Blu, nomi in parole.json). Parole sempre in MAIUSCOLO (convertite al caricamento). Suono `sfx.bip`. Sull iPad durante il voto: conteggi e nomi per voto. Esito voto ~5 s sulla TV. Fasi squadre → pronto → gioco → voto/esito → fineturno → fine. Chi descrive vede la carta sul telefono (Indovinata/Passo), i compagni "Indovina!", gli avversari la carta + tasto BIP. BIP ferma il tempo e fa votare tutti i telefoni (parità = niente penalità; il GM può decidere subito); la carta bippata si scarta sempre. TV: solo timer, punteggi squadre, parole indovinate. Punti in classifica: ±100 a ogni membro della squadra. GM vede la carta con `setQuestion({titolo, testo, vietate})`.

- `cinque-secondi`: 5 Secondi. Impostazioni (versione normale/senzaCensure/mista; giudizio "tribunale" = voto telefoni o "game master" = decide il GM) → scelta bersaglio (GM `p:<id>`, `caso`, `cambia` domanda vista in anteprima sull'iPad) → 5 s con ticchettio crescente (`sfx.tickSu`) e `sfx.buzzer` → giudizio (voto 10 s, maggioranza = +1, parità = bocciata; GM può sempre forzare valida/bocciata/rifai) → esito → scelta. Domande in domande.json (`normale`, `senzaCensure`), testo che segue "Dimmi 3…".

- `sarabanda`: basi karaoke da playlist YouTube (categorie.json, 19 categorie dai canali "Karaoke Italiano", Sing King, Disney di Carlo Corvino). Player YouTube IFrame nascosto (`#sb-yt-box`, opacity 0) creato fuori dalla tela; `leggiPlaylist` = cuePlaylist + getPlaylist (max 200 id). Titolo da `getVideoData().title` → `pulisciTitolo()` → iPad (setQuestion). Fasi impostazioni → carico → pronto → ascolto (30 s di musica) → prenotato (telefono "PRENOTA", primo che arriva) → giusta (+1, rivela) / sbagliata (bloccato, riparte) → rivela. Autoplay: se il browser blocca, bottone/qualsiasi tocco o tasto sul Mac sblocca. Nel browser integrato di Claude le canzoni dopo la prima non partivano da sole (policy autoplay): da verificare su Chrome/Safari di Marco. Debug: `window.__sarabanda`. Modalità `gioco`: 'tutti' (prenota) o 'sfida' = 1 contro 1 come la versione di Marco: 8 caselle a testa, 90 s a testa (scorre solo mentre suona la sua canzone), ordine G1 1-4, G2 1-4, G1 5-8, G2 5-8 poi caselle 'passo' una a testa alternate; GM Giusto/Sbagliato/Passo; vince più verdi, a parità più tempo. TV: avatar interi ai lati (`.sbs-lato`), caselle (`.sbs-cas`), disco al centro; cambio giocatore = attesa "Via" del GM.

- `family-feud`: Family Feud a squadre (Rossi/Blu come Tabù). Tabellone 2×5 con carte che si girano; punti per posizione 10…1 (o `punti` propri) in domande.json (45 round). Round: intro (categoria nascosta o no, `cat`) → GM sceglie chi gioca (`gioca:0/1`, alterna di default) → GM scopre risposte `r:<i>` (piatto) o `errore` (X giganti); a `errori` (3) → STEAL: una risposta dell'altra squadra (scopri = rubano il piatto, errore = piatto alla squadra di turno); tabellone completo = piatto a chi gioca. Esito: scopri le rimaste in grigio. Punti: piatto a ogni membro. GM vede le risposte con `setQuestion({elenco:[{t,ok}]})` (nuovo in gm.js). Messaggi grandi → dopo 2,2 s `mini` in alto.

- `impostore`: L'Impostore. Fasi impostazioni → carte (telefono: carta "tieni premuto", `{a:'visto'}`) → giro (ordine a caso, mai impostore primo; `{a:'fatto'}` o Avanti) → discussione (timer proprio, +30 s) → voto (`{a:'voto', id}`) → rivela (barre voti, smaschera) → ultima (GM indovinata/sbagliata) → esito. Punti in parole.json (puntiImpostore 2, puntiIndovina 1, puntiCiurma 1). Parità = vince l'impostore. GM vede parola + impostore.

- `indovina-chi`: Indovina Chi stile "Chi sono?" (TV `.ich-`, telefono `.icp-`): immagine sul telefono in fronte, la vedono gli altri; domande sì/no a voce; il GM segna `ok:<pid>` (+1). Fasi impostazioni (fonti: categorie emoji di immagini.json, mostrini random con nome `nomeMostro`, personaggi CACIARA, foto) → assegna (iPad: `sel:<pid>` → griglia `img:<i>` con miniature, `caso1`, `rimescola`, `nome:<pid>` con `chiedi` per dare un nome alle foto) → gioco (telefono: velo "Non guardare!", tocca → 3 s → immagine; tocca = copre; TV: carte "?" e turno `turno`, tempo) → fine-round (svela tutti). Foto in IndexedDB `caciara-chisono` (Mac, iPad `{foto:true}`, telefoni vista 'foto'). Controlli GM possono avere `img` (miniatura nel bottone, nuovo in gm.js).

- `buzzer`: app buzzer "libera" per inventare giochi (TV `.bz-`, telefono `.bzp-`). Modi `primo` (vince il primo, gli altri "troppo tardi"; Sbagliato = escluso dal giro e riapre agli altri) e `ordine` (fila con distacchi +0,19 s; Sbagliato = passa al prossimo, 🎤 su chi risponde). Ordine = arrivo all'host (performance.now). Telefono: pulsante gigante col colore del giocatore, manda `{a:'buzz'}` su pointerdown. GM: Giusto (+punti, scelta 1/2/3/5/10, riapre dopo 2,2 s), Sbagliato, Riapri, Apri/Chiudi, Modalità. Tasti Mac: spazio riapri, G giusto, X sbagliato, C chiudi/apri, M modalità. Medaglie Cervellone e Dito più veloce.

- `meme`: Che Meme? (stile What Do You Meme; TV `.mm-`, telefono `.mmp-`). carte.json: 151 didascalie originali + 40 scene emoji. Immagini: scene, GitHub (`meme/originali/` → robot `.github/workflows/meme.yml` + `tools/prepara_meme.py` → `meme/pronte/*.webp`, `mini/`, `meme/elenco.json`), caricate (Mac: bottone/trascina; iPad: controllo `{foto:true}` → cmd `foto` → `handlers.onFoto({dati, mini})`; telefoni: vista 'foto' in impostazioni → input `{a:'foto', dati, mini}`); `preparaFoto(file)` in ui.js (JPEG 1280 + mini 360). Caricate salvate sul Mac in IndexedDB `caciara-meme` (✕ per togliere, "Cancella le foto caricate"). Modi `giudice` (a turno, sceglie dal telefono; GM `v:<k>`) e `voto` (tutti, non la propria; pareggio = punti a tutti i pari). Mano 7, +1 a round, si vince a 3/5/7/∞.

- Nomi squadre: `js/squadre.js` (`nomiSquadre`, `salvaNomeSquadra`, `controlliNomi`), salvati in localStorage del Mac (`caciara-squadre`), valgono per tutti i giochi a squadre (Tabù, Family Feud); di base 🔴 Rossi / 🔵 Blu. Frasi neutre ("Tocca a X", "Vince X"). iPad: un controllo con `foto: true` apre la scelta immagini e manda `{cmd:'foto', dati, mini}` → `handlers.onFoto`. Un controllo con `chiedi` apre un prompt e manda `{cmd:'action', id, valore}` → `onAction(id, valore)`. Anche clic sul nome squadra sulla TV.

## Studio, suoni custom e fusioni
- `studio.html` (link nel README): tab 🔊 Suoni (per ogni chiave: ▶️, 🎹 originale, 📁 file, 🎙️ registra 5 s, volume, ⬇️ scarica col nome per GitHub, ✕), ⭐ Emote speciali (select preset per skin + prova), 🤝 Fusioni (editor); speciali+fusioni → regolazioni.json completo da incollare su GitHub (come busto.html).
- Suoni custom (ui.js): chiavi `emote:<id>`, `speciale:<pg>__<skin>`, `fusione:<id>`, `gioco:<nome sfx>` (ETICHETTE_GIOCO). `caricaSuoniCustom()` (host all'avvio): cartella `suoni/` su GitHub via API contents (file `emote--ride.mp3`, `--` = `:`) + IndexedDB `caciara-suoni` del browser (vince). Ogni `sfx.x()` prova prima il custom (max 6 s), poi il sintetizzato. `sfx.speciale(nome, chiaveSkin)`, `sfx.fusione(id, nome)`.
- Fusioni: `_fusioni` in regolazioni.json → `fusioni` in personaggi.json (`{id, skin:[a,b], nome, emoji, suono, anim}`). emote.js `fusioniPer(p, tutti)`. Host `inviaFusioni()` (da renderPlayers) manda `{t:'fusioni', lista}`; telefono: sezione `#em-fus` nel vassoio → `{t:'fusione', id, con}` → host chiede all'altro `{t:'fusione-chiede'}` (modale `#fus-chiede`, 15 s) → `{t:'fusione-ok', si}` → `mostraFusione` (suono, anim su entrambi, banner `.fus-banner`), esiti `{t:'fusione-esito'}`. Pausa 8 s per coppia; rispetta mute emote.

## Schermata iniziale
- `titleScreen()` in host.js: personaggi disegnati interi (`.floaters`), ognuno una volta sola con skin a caso, al massimo 8, posti in base al numero; senza personaggi torna ai mostrini.

## Manutenzione
- Lobby TV (`#b-aggiorna`, `#b-codice`) e iPad (`#g-agg`, `#g-cod`) → cmd `aggiorna` / `nuovo-codice`. `aggiorna`: host manda `{t:'aggiorna'}` a tutti, ognuno chiama `ricaricaTutto()` (ui.js: riscarica con `cache:'reload'` ogni risorsa in `performance` + personaggi.json e le sue webp, poi reload). `nuovo-codice`: host manda `{t:'trasloco', code}`, telefoni/iPad cambiano `?c=` e ricaricano. Dopo questi riavvii la TV va dritta in lobby (`caciara-dritto` in sessionStorage); giocatori e punti restano (sessionStorage).
- Robot personaggi: `concurrency` + push con riprova (prima falliva se nello stesso momento si pubblicava altro → busti non aggiornati).

## iPad: layout
Colonna sinistra: schermo/domanda + gioco. Colonna destra: giocatori + cronometro (spostato lì su richiesta).

## Lettore QR
`js/scanner.js`: `scansionaQR()` apre la fotocamera a schermo intero (overlay `.qr-scan`, CSS in theme.css), usa `BarcodeDetector` se c'è, altrimenti jsQR da jsdelivr; `leggiCodice(testo)` → `{code, pin}`. Telefono: `#b-scan` nella schermata del codice; iPad: `#b-scan` nel login (col QR del game master entra da solo). Serve HTTPS (GitHub Pages ok).

## Schermo intero
`bottoneSchermoIntero(btn)` in ui.js (telefono header, GM header): Fullscreen API (anche webkit per iPad); su iPhone, dove non esiste, spiega "Aggiungi alla schermata Home" (meta apple-mobile-web-app-capable, icona.png, manifest.webmanifest).

## Test
`python3 -m http.server` nella root, poi `index.html?local=1`, `play.html?c=CODICE&local=1`, `gm.html?c=CODICE&pin=PIN&local=1` in schede dello stesso browser.

## Workflow concordato
Prima il nucleo, poi un gioco alla volta. Una chat nuova per ogni gioco: leggere questo file invece di rileggere tutto il codice.
