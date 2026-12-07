# 🎉 CACIARA — party games per le serate con gli amici

Una "mega app" di minigiochi: il **Mac/TV** è lo schermo principale, i **telefoni** sono i controller, l'**iPad** fa da game master.
Niente app da installare, niente account: si entra scansionando un QR.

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

La ruota dell'alfabeto: a turno ognuno ha la sua ruota (21 lettere) e 150 secondi. Si risponde **a voce**.
- Dall'iPad: ✅ Giusta, ❌ Sbagliata, ⏭️ Passaparola (l'iPad mostra la risposta giusta). Dal Mac: `G` giusta, `X` sbagliata, `SPAZIO` passaparola.
- Chi gioca può anche premere **Passaparola** sul proprio telefono.
- Ogni risposta giusta vale 100 punti; ruota tutta giusta = +500 di bonus.
- Domande in [`giochi/passaparola/domande.json`](giochi/passaparola/domande.json): 3 definizioni per lettera (`"tipo": "inizia"` oppure `"contiene"`). Il 1°, 2° e 3° giocatore ricevono definizioni diverse; aggiungine altre per più giocatori.

## Provare senza internet / con più schede

Aggiungi `?local=1` all'indirizzo: TV, telefoni e iPad si possono aprire come **schede dello stesso browser** (utile per provare da soli).

## Struttura

```
index.html        schermo principale (Mac/TV)
play.html         telefono del giocatore
gm.html           iPad game master
css/              stili (theme.css = colori e font di tutto)
js/               il "nucleo": rete, avatar, punteggi, timer…
giochi/elenco.js  elenco e ordine dei giochi nella lobby
giochi/<nome>/    un gioco = game.js + style.css + i suoi dati
```
