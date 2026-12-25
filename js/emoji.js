// ============================================================
//  emoji.js — emoji sempre CENTRATE
//  Sul Mac l'emoji è disegnata più a destra dello spazio che occupa: dentro un cerchietto resta storta
//  (e copre lo spazio della parola dopo). Qui si disegna su un canvas, si guarda dove sono DAVVERO i pixel
//  e si ritaglia a filo: l'immagine che esce è centrata su ogni computer e telefono.
//  eimg('🎲') → <img class="eimg"> col lato più lungo di 1em (la misura la decide il font-size attorno)
// ============================================================
const FATTE = new Map();
export function eimg(e, classe = '') {
  if (!FATTE.has(e)) FATTE.set(e, ritaglia(e));
  const r = FATTE.get(e);
  return r ? `<img class="eimg ${classe}" alt="${e}" draggable="false" src="${r.src}" style="width:${r.w}em;height:${r.h}em">` : `<span class="${classe}">${e}</span>`;
}
function ritaglia(e) {
  try {
    const L = 200, c = document.createElement('canvas'); c.width = c.height = L;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = '110px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, L / 2, L / 2);
    const d = x.getImageData(0, 0, L, L).data; let a = L, b = -1, s = L, g = -1;
    for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i] > 40) { const px = n % L, py = (n - px) / L; if (px < a) a = px; if (px > b) b = px; if (py < s) s = py; if (py > g) g = py; }
    if (b < 0) return null;
    const w = b - a + 1, h = g - s + 1, m = Math.max(w, h), o = document.createElement('canvas'); o.width = w; o.height = h;
    o.getContext('2d').drawImage(c, a, s, w, h, 0, 0, w, h);
    return { src: o.toDataURL(), w: +(w / m).toFixed(3), h: +(h / m).toFixed(3) };
  } catch (x) { return null; }
}
