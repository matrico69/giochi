// ============================================================
//  La tavola dei 480 colori (30 colonne × 16 righe), uguale su TV e telefono.
//  Disposta come un tabellone vero: rossi in alto, gialli a sinistra, verdi in basso, blu e viola a
//  destra, tinte chiare al centro. Si scelgono pochi colori guida e in mezzo si sfuma (in OKLab).
// ============================================================
export const COL = 30, RIG = 16, TOT = COL * RIG;
export const colonna = c => c % COL, riga = c => Math.floor(c / COL);
export const lettera = r => String.fromCharCode(65 + r);
export const nomeCasella = c => lettera(riga(c)) + (colonna(c) + 1);
/** distanza in caselle (le diagonali contano 1) */
export const distanza = (a, b) => Math.max(Math.abs(colonna(a) - colonna(b)), Math.abs(riga(a) - riga(b)));

// colori guida: righe A C F I K M P, colonne 1 6 11 16 21 26 30
const GR = [0, 2, 5, 8, 10, 12, 15], GC = [0, 5, 10, 15, 20, 25, 29];
const GUIDE = [
  '5a2a18 9c1f22 fa2028 f01848 c42a8c 863390 5c3190',
  'a85a2a dd4a2a fb3a30 f52a80 b84090 7a3a90 4d2d88',
  'fca234 ff8c3c ff7268 f06ca4 a06cac 5c4a9c 25256e',
  'ffdc38 ffd850 f0dcb0 c8dce0 86a8dc 4a72b8 1c3c94',
  'fbec3c f8ee5c c4e0a8 a8dcdc 60c4ec 3a86c8 1f52a4',
  'dde03c c8dc50 84c880 6cc8a8 3cc4c8 00a0dc 1468b4',
  '6ca040 4a9c40 00843c 00a850 3cb48c 10b0c0 00a4e0',
].map(r => r.split(' ').map(h => inLab([0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255))));
function inLab(rgb) {
  const [r, g, b] = rgb.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function inHex([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
    .map(v => { v = Math.max(0, Math.min(1, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055; return Math.round(v * 255).toString(16).padStart(2, '0'); }).join('');
}
// curva morbida che passa per tutti i valori guida (Hermite)
function curva(xs, ys, x) {
  let i = 0; while (i < xs.length - 2 && x > xs[i + 1]) i++;
  const pend = j => { const a = Math.max(0, j - 1), b = Math.min(xs.length - 1, j + 1); return (ys[b] - ys[a]) / (xs[b] - xs[a]); };
  const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * pend(i) + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * pend(i + 1);
}
const LAB = Array.from({ length: TOT }, (_, c) => [0, 1, 2].map(k => curva(GR, GUIDE.map(r => curva(GC, r.map(p => p[k]), colonna(c))), riga(c))));
export const COLORI = LAB.map(inHex);
/** scritta leggibile sopra la casella */
export const inchiostro = c => LAB[c][0] > .66 ? '#1B1726' : '#fff';
