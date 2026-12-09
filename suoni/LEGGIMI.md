# Suoni personalizzati

Qui ci sono i file audio che sostituiscono i suoni di fabbrica, per **tutti** i computer.
Non serve toccare niente a mano: apri **studio.html**, collega GitHub una volta (🔑) e su ogni suono usa
**✂️** (da un tuo video o audio), **🎙️** (registra) o **📺** (da YouTube). Lo studio salva qui da solo.

Il robot (`.github/workflows/suoni.yml` + `tools/prepara_suoni.py`) trasforma ogni file in un **mp3 leggero**:
mono, massimo 6 secondi, silenzio iniziale tolto, volume uniformato. Funziona anche se carichi un file qui a mano
(Add file → Upload files → Commit changes), di qualsiasi formato audio.

Nomi dei file:
- emote: `emote--ride.mp3`, `emote--scorreggia.mp3`…
- emote speciale di una skin: `speciale--marco__pilota.mp3`
- fusione: `fusione--duello.mp3`
- suoni dei giochi: `gioco--buzzer.mp3`, `gioco--correct.mp3`, `gioco--fanfare.mp3`…

Cartelle del robot: `richieste/` (pezzi da scaricare da YouTube, li crea lo studio) ed `esiti/` (risposte del robot allo studio).
Se YouTube blocca il robot ("non sei un bot"): salva i cookie del tuo account YouTube nel segreto **YT_COOKIES**
(Settings → Secrets and variables → Actions → New repository secret), vedi il README.
