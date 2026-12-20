# Schermata iniziale, manutenzione, iPad, QR, TV su iPad, schermo intero

## Schermata iniziale
- Titolo: NIENTE codice/QR (tolto su richiesta di Marco); nel laboratorio si entra col tasto 📲.
- `titleScreen()` in host.js: personaggi disegnati interi (`.floaters`), ognuno una volta sola con skin a caso, al massimo 8, posti in base al numero; senza personaggi torna ai mostrini.

## Manutenzione
- Lobby TV (`#b-aggiorna`, `#b-codice`) e iPad (`#g-agg`, `#g-cod`) → cmd `aggiorna` / `nuovo-codice`. `aggiorna`: host manda `{t:'aggiorna'}` a tutti, ognuno chiama `ricaricaTutto()` (ui.js: riscarica con `cache:'reload'` ogni risorsa in `performance` + personaggi.json e le sue webp, poi reload). `nuovo-codice`: host manda `{t:'trasloco', code}`, telefoni/iPad cambiano `?c=` e ricaricano. Dopo questi riavvii la TV va dritta in lobby (`caciara-dritto` in sessionStorage); giocatori e punti restano (sessionStorage).
- Robot personaggi: `concurrency` + push con riprova (prima falliva se nello stesso momento si pubblicava altro → busti non aggiornati).

## iPad: layout
Colonna sinistra: schermo/domanda + gioco. Colonna destra: giocatori + cronometro (spostato lì su richiesta).

## Lettore QR
`js/scanner.js`: `scansionaQR()` apre la fotocamera a schermo intero (overlay `.qr-scan`, CSS in theme.css), usa `BarcodeDetector` se c'è, altrimenti jsQR da jsdelivr; `leggiCodice(testo)` → `{code, pin}`. Telefono: `#b-scan` nella schermata del codice; iPad: `#b-scan` nel login (col QR del game master entra da solo). Serve HTTPS (GitHub Pages ok).

## TV su iPad (dicembre 2026)
- index.html ha i meta da web app (`apple-mobile-web-app-capable`, viewport senza zoom) e `manifest-tv.webmanifest` (start_url index.html, fullscreen, orizzontale): da Safari → Condividi → Aggiungi a Home = 'Caciara TV' senza barre (memoria separata: l'albo arriva comunque da albo.json).
- `#b-fs` e `#b-fs-titolo` (solo su touch) usano `bottoneSchermoIntero(btn, {tv:true})`: Mac = Fullscreen API, iPad = finestrella con 'Aggiungi a Home' + 'Usa lo schermo intero di Safari'.
- Touch (`html.tv-touch`, pointer coarse o maxTouchPoints > 1): tocco sul titolo = entra; bottone fisso `#b-avanti` 'Avanti ▶' in basso a destra in gioco e quando la TV aspetta (fa `next()`, come lo spazio); `touch-action: manipulation`, niente selezione. Premi start → `keepAwake()` (schermo sempre acceso).

## Schermo intero
`bottoneSchermoIntero(btn)` in ui.js (telefono: bottone '⛶ Schermo intero' `#b-fs2` nella LOBBY, quello nell'header `#b-fs` è nascosto perché schiacciava il nome; GM header): Fullscreen API (anche webkit per iPad); su iPhone, dove non esiste, spiega "Aggiungi alla schermata Home" (meta apple-mobile-web-app-capable, icona.png, manifest.webmanifest).
