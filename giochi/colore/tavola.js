// ============================================================
//  La tavola dei 480 colori (30 colonne × 16 righe), uguale su TV e telefono.
//  Colonne = tinta (giro dell'arcobaleno), righe = dal chiaro (A) allo scuro (P).
//  I colori nascono in OKLCH: così il salto tra due caselle vicine è simile dappertutto.
// ============================================================
export const COL = 30, RIG = 16, TOT = COL * RIG;
export const colonna = c => c % COL, riga = c => Math.floor(c / COL);
export const lettera = r => String.fromCharCode(65 + r);
export const nomeCasella = c => lettera(riga(c)) + (colonna(c) + 1);
/** distanza in caselle (le diagonali contano 1) */
export const distanza = (a, b) => Math.max(Math.abs(colonna(a) - colonna(b)), Math.abs(riga(a) - riga(b)));

function rgbLineare(L, C, h) {
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
function colore(c) {
  const L = .93 - riga(c) * (.93 - .34) / (RIG - 1), h = (colonna(c) * 360 / COL + 8) * Math.PI / 180;
  // il colore più vivo che lo schermo sa mostrare a quella luce e a quella tinta
  let sotto = 0, sopra = .4;
  for (let i = 0; i < 18; i++) { const C = (sotto + sopra) / 2; if (rgbLineare(L, C, h).every(v => v >= 0 && v <= 1)) sotto = C; else sopra = C; }
  return '#' + rgbLineare(L, sotto, h).map(v => { v = Math.max(0, Math.min(1, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055; return Math.round(v * 255).toString(16).padStart(2, '0'); }).join('');
}
export const COLORI = Array.from({ length: TOT }, (_, c) => colore(c));
/** scritta leggibile sopra la casella */
export const inchiostro = c => riga(c) < 8 ? '#2E2A3A' : '#fff';
