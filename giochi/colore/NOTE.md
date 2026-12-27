# Note per Claude: colore

- `colore`: Che colore è?, stile Hues and Cues (27/12/2026, richiesta di Marco: da 2 giocatori, 480 colori, chi dà gli indizi vede il colore solo TENENDO PREMUTO). Nome proposto da Claude, da confermare. TV `.cl-`, telefono `.clp-`.
- `tavola.js` (TV + telefono): 30 colonne (tinta) × 16 righe (A chiaro → P scuro), colori OKLCH al massimo della vivacità; casella = indice 0-479, `nomeCasella` → 'F7', `distanza` = Chebyshev.
- Fasi: impostazioni (giri 1/2/3, tempo 30/45/60 s; ricordate) → (indizio → punta) × 2 → svela. Gli indizi si dicono A VOCE (UNA PAROLA, poi DUE): il telefono manda solo `{a:'detto', k}`; `{a:'cambia', k}` una volta, solo prima del primo indizio. Scelte nascoste fino alla fine: `{a:'scegli', c, ok, k}` parte già al tocco (ok false: vale se scade il tempo) e di nuovo con la conferma. Il secondo segnalino deve stare su una casella diversa dal primo.
- Punti: 3 in pieno, 2 attaccato, 1 a due caselle, sommati sui due segnalini; chi dà gli indizi +1 per ogni segnalino in pieno o attaccato. Medaglie Occhio di falco (≥2 in pieno) e Vero artista (≥3 punti da indizi).
- Vista 'scegli': mappa intera con la lente da trascinare + ingrandimento 8×6 da toccare. Il GM vede la casella con setQuestion.
