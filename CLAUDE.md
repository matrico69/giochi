# CACIARA — note per Claude

Progetto di Marco: web app di party games per serate con amici (TV + telefoni + iPad del game master).
Pubblicata con GitHub Pages dal branch `main`: sito statico, nessun build step, ES modules puri.

**Questo file è corto apposta.** I dettagli stanno nelle note qui sotto: leggi SOLO quelle che servono al lavoro di adesso, non tutte. Quando impari qualcosa di nuovo, scrivilo nella nota giusta, non qui.

## Regole di Marco (valgono sempre)
- Tutto in **italiano** (UI, commenti, messaggi), linguaggio semplice.
- Parole importanti nei giochi (risposte, parola segreta, nomi da indovinare) in **MAIUSCOLO**.
- Monete = **💰** ovunque, mai 🪙 (sul Mac di Marco sembra una luna). Nel Trauma del Tram le 💀 si chiamano "monete morte".
- Emoji iOS sì (gli piacciono), niente icone al loro posto. Niente emoji Unicode ≥ 15 (sugli iPhone vecchi escono a pezzi).
- Repo PUBBLICO: mai PIN, chiavi o segreti nel codice o in `albo.json`.
- Il creatore (Marco) ha solo estetica e comandi, MAI vantaggi in partita.
- Tempi morti generosi tra le fasi, niente scritte di spiegazione inutili.
- A ogni modifica che Marco può vedere nel gioco: in `js/versione.js` alza `V` di 1 e scrivi la novità in `COSA`, nello STESSO push (fa comparire l'avviso ✨ sugli schermi). Prima di dire "è online" controlla che la pubblicazione sia finita (`note/varie.md`).
- Mai `[skip ci]` nei commit normali (blocca GitHub Pages).

## Mappa del codice
- `index.html` + `js/host.js` = TV · `play.html` + `js/phone.js` = telefono · `gm.html` + `js/gm.js` = iPad · `js/net.js` = rete (PeerJS / `?local=1`).
- Giochi in `giochi/<id>/` (`game.js`, `style.css`, dati JSON), elenco in `giochi/elenco.js`.
- Controllare i moduli con `node --input-type=module --check < file` (il semplice `node --check` non basta).

## Dove sono le note
| Lavoro | Nota da leggere |
| --- | --- |
| Un gioco specifico | `giochi/<id>/NOTE.md` |
| Gioco nuovo, regole comuni (ctx, CSS, rivincita, mazzo, veli, spettatori) | `note/giochi-regole-comuni.md` |
| TV/telefono/iPad, rete, cache, avatar, emote, musica | `note/architettura.md` |
| Albo d'oro, Wrapped, slot, foto ricordo, 💰, negozio, PIN, creatore/admin | `note/serata-negozio.md` |
| Capo lobby senza game master, "Spiega il gioco" | `note/capo-lobby.md` |
| Studio, suoni, fusioni | `note/studio.md` |
| Laboratorio, robot, "guarda le segnalazioni" | `note/laboratorio-segnalazioni.md` |
| Collaudo automatico (robot di GitHub, Playwright) | `note/collaudo.md` |
| Schermata iniziale, aggiorna/nuovo codice, iPad, QR, schermo intero | `note/varie.md` |

## Segnalazioni
Quando Marco dice "guarda le segnalazioni": leggi `segnalazioni/*.md` con `stato: aperta` (anche il .png), sistema, poi metti `stato: risolta` e una riga `nota: <cosa hai fatto>`. Non cancellarle. Dettagli in `note/laboratorio-segnalazioni.md`.

## Test
`python3 -m http.server` nella root, poi `index.html?local=1`, `play.html?c=CODICE&local=1`, `gm.html?c=CODICE&pin=PIN&local=1` in schede dello stesso browser. Per le cose piccole (un testo, un colore) basta controllare il codice; le prove con Playwright solo per i cambi grossi.

## Workflow concordato
Una chat nuova per ogni lavoro grosso. Leggere questo file + la nota del gioco invece di rileggere tutto il codice.
