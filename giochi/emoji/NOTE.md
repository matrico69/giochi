# Note per Claude: emoji

- `emoji`: Indovina dall'Emoji (22/12/2026, regole riviste da Marco la sera stessa). TV `.ej-`, telefono `.ejp-`. SOLO COL GAME MASTER (`serveGm: true` nel game.js: `canStart` in host.js non lo fa partire senza GM; chip '🎛️ GM'). Si risponde A VOCE, il GM segna `si:<passo>` / `no:<passo>` (controlli `segreto`, il capo lobby non li vede; il passo nell'id scarta i doppi tocchi) e vede la soluzione + 'Vale anche' con setQuestion.
- Giro: con la 1ª emoji rispondono TUTTI uno alla volta, se nessuno indovina si scopre la 2ª e si rifà il giro, poi la 3ª. L'indovinello dopo comincia dal concorrente dopo (`inizia`). Punti 3/2/1 con 1/2/3 emoji. Non si può passare. Tempo finito = solo suono, decide il GM.
- Carte (1/2/3 a testa, base 2), scelte dal telefono prima del verdetto, `{a:'carta', carta, chi, k}` → `armata` (si vede subito su TV e iPad, si può cambiare; si consuma al verdetto): `x2` raddoppia se giusta; `atk` se giusta = punti normali + −1 a chi scegli, se sbagliata −1 a te. I punti non vanno sotto 0 (addPoints).
- `indovinelli.json`: categorie film, serie, cartoni, canzoni, modi; voce = `{ e: [3 emoji, dalla più vaga alla più chiara], titolo, anche: [altri nomi validi] }`. Solo cose che conoscono tutti, niente emoji Unicode ≥ 14-15.
- Dopo la soluzione va avanti da solo in 6,5 s (o Avanti). Impostazioni ricordate per la rivincita.
