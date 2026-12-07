# CACIARA — note per Claude

Progetto di Marco: web app di party games per serate con amici. Lingua: **italiano** (UI, commenti, messaggi).
Pubblicata con GitHub Pages dal branch `main` (sito statico, nessun build step, ES modules puri).

## Architettura
- `index.html` + `js/host.js`: schermo principale (Mac/TV). Tela fissa 1600×900 scalata (`--scale`). Contiene stato giocatori/punteggi, timer, classifica, podio, overlay, gestione game master.
- `play.html` + `js/phone.js`: controller telefono (tema chiaro panna). Identità in localStorage (`caciara-pid`, `caciara-profilo`), sessionStorage in modalità `?local=1`.
- `gm.html` + `js/gm.js`: pannello iPad (punti, timer, comandi). Riceve `gm-state` dall'host, manda `{t:'gm', cmd}`.
- `js/net.js`: PeerJS da CDN (id host = `caciara-v1-<CODICE>`), oppure BroadcastChannel con `?local=1`. Heartbeat ping/pong, riconnessione automatica.
- `js/avatar.js`: mostriciattoli SVG originali `{specie, colore, occhi, bocca, accessorio}`; `renderAvatar(av, {size, animato, umore, emote})` corpo intero, `renderBust(av, {size, emote})` mezzo busto nel cerchio. Emote: esulta, balla, ride, saluta, triste, arrabbiato, sorpreso, corre (CSS in theme.css). `js/umani.js` = bozza personaggi umani (scartata per ora, non usata).
- Personaggi disegnati: avatar `{pg, skin}`; immagini in `personaggi/<pg>/<skin>.webp` + `personaggi/personaggi.json` (generati da `tools/prepara_personaggi.py`, anche via GitHub Action `.github/workflows/personaggi.yml` quando si caricano file in `personaggi/originali/` nominati `pg__skin.ext`). `renderAvatar/renderBust` gestiscono anche i pg (HTML con img, emote = CSS sull'immagine + emoji). Marco preferisce questi ai mostrini. Clip animate per emote: `pg__skin__emote.(mp4|png|gif|webp)` → `tools/prepara_animazioni.py` (chroma verde/bianco, tela clip 640 col quadrato 512 in basso al centro) → `personaggi/<pg>/<skin>/<emote>.webp`, `skin.anim` nel json; avatar.js usa la clip dell'emote (o `fermo`). (Esperimento pupazzi a pezzi: foglio `pg__skin__pezzi.ext`, scartato perché buggato; codice ancora presente) → `tools/prepara_pupazzo.py` → `personaggi/<pg>/<skin>/*.webp` + `<skin>.rig.json` (parti con x,y,w,h e perni testa/braccia in coordinate tela 1024); `skin.rig` nel json → `rigHTML()` in avatar.js, animazioni `.pg.rig` in theme.css.
- `js/creator.js`: scelta avatar (tab Personaggi / Mostrino). `js/ui.js`: toast, coriandoli, suoni sintetizzati (WebAudio), QR (qrcode-generator da CDN), wakeLock.
- `css/theme.css`: variabili colore, font (Fredoka titoli, Nunito testo), `.btn` cicciotti, `.card`, animazioni.

## Aggiungere un gioco
1. Cartella `giochi/<id>/` con `game.js` (export default) + `style.css` + dati JSON.
2. Aggiungi `'<id>'` in `giochi/elenco.js` (gli oggetti lì sono carte "Presto").
3. `game.js` esporta: `nome, icona, colore, descrizione, collegamento (bool: usa i telefoni), minGiocatori, timerProprio (bool: nasconde il cronometro generico sull'iPad)`,
   `async host(ctx)` → ritorna handler `{ onInput(player, data), onAction(id), onTimerEnd(), onPlayerJoin(p), onPause(bool), onKey(e), destroy() }`,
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

## Schermo intero
`bottoneSchermoIntero(btn)` in ui.js (telefono header, GM header): Fullscreen API (anche webkit per iPad); su iPhone, dove non esiste, spiega "Aggiungi alla schermata Home" (meta apple-mobile-web-app-capable, icona.png, manifest.webmanifest).

## Test
`python3 -m http.server` nella root, poi `index.html?local=1`, `play.html?c=CODICE&local=1`, `gm.html?c=CODICE&pin=PIN&local=1` in schede dello stesso browser.

## Workflow concordato
Prima il nucleo, poi un gioco alla volta. Una chat nuova per ogni gioco: leggere questo file invece di rileggere tutto il codice.
