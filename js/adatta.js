// ============================================================
//  adatta.js — 📏 scritte che si fanno stare da sole (dicembre 2026)
//  Rete di sicurezza per TV, iPad e telefoni: se una scritta esce dal suo
//  riquadro (riga unica che sborda, o testo tagliato da overflow:hidden)
//  le abbassa il carattere finché ci sta (al minimo il 55%).
//  - adattaTesto(el, {min}) → per usarla a mano in un gioco
//  - adattaAuto(root) → controlla da solo quando cambia qualcosa + ogni 2 s
//  Per escludere un elemento: classe `no-adatta` (vale anche per i figli).
//  Testi con i "…" (text-overflow: ellipsis) sono voluti: non si toccano.
// ============================================================

const ESCLUSI = '.no-adatta, .em-vola, .pioggia-tv, .coriandoli, .confetti, svg, input, textarea, select, script, style, [contenteditable]';
const MIN = .55;

// ha testo suo (non solo figli a blocchi) e almeno 2 caratteri veri?
function haTesto(el) {
  let t = '';
  for (const n of el.childNodes) {
    if (n.nodeType === 3) t += n.textContent;
    else if (n.nodeType === 1) {
      const d = getComputedStyle(n).display;
      if (d === 'block' || d === 'flex' || d === 'grid' || d === 'list-item' || d === 'table') return false;
      t += n.textContent;
    }
  }
  return [...t.trim()].length >= 2;
}

// riga unica più larga del riquadro del padre (es. nome centrato in una pillola
// flex: lo scrollWidth non lo vede perché sborda da entrambi i lati)
function largoDelPadre(el, cs) {
  const p = el.parentElement;
  if (!p || !/nowrap|pre/.test(cs.whiteSpace) || /absolute|fixed/.test(cs.position)) return 0;
  if (el.offsetWidth <= p.clientWidth - 30) return 0;
  const pc = getComputedStyle(p);
  if (/auto|scroll/.test(pc.overflowX)) return 0;
  const spazio = p.clientWidth - parseFloat(pc.paddingLeft) - parseFloat(pc.paddingRight);
  return el.offsetWidth > spazio + 2 ? spazio : 0;
}

function sborda(el, cs) {
  if (largoDelPadre(el, cs)) return true;
  const w = el.scrollWidth - el.clientWidth, h = el.scrollHeight - el.clientHeight;
  const nasconde = /hidden|clip/.test(cs.overflowX + cs.overflowY);
  if (/auto|scroll/.test(cs.overflowX + cs.overflowY)) return false;      // scorre apposta
  if (w > 2 && (nasconde || /nowrap|pre/.test(cs.whiteSpace))) return true;
  if (h > 5 && nasconde && cs.webkitLineClamp === 'none') return true;
  return false;
}

/** abbassa il carattere di `el` finché il testo ci sta. Ritorna true se l'ha cambiato. */
export function adattaTesto(el, { min = MIN } = {}) {
  if (!el || !el.isConnected || el.closest(ESCLUSI)) return false;
  // testo cambiato da quando l'avevamo rimpicciolito → si riparte dalla misura vera
  const testo = el.textContent;
  if (el.__adatta && el.__adatta.testo !== testo) { el.style.fontSize = el.__adatta.inline; el.__adatta = null; }
  if (el.clientWidth < 8 || el.clientHeight < 6) return false;
  let cs = getComputedStyle(el);
  if (cs.display === 'inline') return false;
  // con i "…": solo le scritte corte (nomi, etichette) si rimpiccioliscono un po' prima
  // dei puntini (MARCO… è peggio di un nome intero un po' più piccolo)
  if (cs.textOverflow === 'ellipsis') { if ([...testo.trim()].length > 16) return false; min = Math.max(min, .72); }
  if (!sborda(el, cs)) return false;
  if (!el.__adatta) el.__adatta = { inline: el.style.fontSize, base: parseFloat(cs.fontSize), testo };
  const base = el.__adatta.base;
  let fs = parseFloat(cs.fontSize);
  const spazio = largoDelPadre(el, cs);
  const rapp = Math.min(spazio ? spazio / el.offsetWidth : 1, el.clientWidth / Math.max(el.scrollWidth, 1), el.clientHeight / Math.max(el.scrollHeight, 1), 1);
  fs = Math.max(base * min, fs * Math.max(rapp, .5) * .98);
  for (let i = 0; i < 6; i++) {
    el.style.fontSize = fs.toFixed(1) + 'px';
    cs = getComputedStyle(el);
    if (!sborda(el, cs) || fs <= base * min + .1) break;
    fs = Math.max(base * min, fs * .92);
  }
  el.__adatta.testo = el.textContent;
  return true;
}

function controlla(root) {
  if (!root || root.nodeType !== 1) return 0;
  if (root.closest?.(ESCLUSI)) return 0;
  let n = 0;
  const lista = [root, ...root.querySelectorAll('*')];
  if (lista.length > 3000) lista.length = 3000;
  for (const el of lista) {
    if (!el.firstChild || el.matches(ESCLUSI)) continue;
    // controllo veloce prima (niente getComputedStyle se non sborda)
    const sw = el.scrollWidth > el.clientWidth + 2 || (el.parentElement && el.offsetWidth > el.parentElement.clientWidth - 30), sh = el.scrollHeight > el.clientHeight + 5;
    if (!sw && !sh && !el.__adatta) continue;
    // già rimpicciolito: si rimette la misura vera e si rimisura (il riquadro può
    // essere cresciuto, es. dopo un'animazione di larghezza). Tutto nello stesso
    // frame: non si vede nessuno sfarfallio.
    if (el.__adatta) { el.style.fontSize = el.__adatta.inline; el.__adatta = null; adattaTesto(el); n++; continue; }
    if ((sw || sh) && haTesto(el) && adattaTesto(el)) n++;
  }
  return n;
}

let attivo = false;
/** accende la rete di sicurezza sul documento (una volta per pagina) */
export function adattaAuto(root = document.body) {
  if (attivo || typeof MutationObserver === 'undefined') return;
  attivo = true;
  const da = new Set();
  let t = 0;
  const giro = () => {
    t = 0;
    const lista = [...da]; da.clear();
    try { for (const r of lista) if (r.isConnected) controlla(r); } catch (e) {}
  };
  new MutationObserver(ms => {
    for (const m of ms) {
      const r = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (r) da.add(r);
    }
    if (!t) t = setTimeout(() => requestAnimationFrame(giro), 180);
  }).observe(root, { childList: true, subtree: true, characterData: true });
  // giro completo ogni 2 s (cose che compaiono cambiando solo una classe)
  setInterval(() => { if (!document.hidden) { da.add(root); if (!t) t = setTimeout(() => requestAnimationFrame(giro), 0); } }, 2000);
  window.__adatta = { controlla: () => controlla(root), adattaTesto };
}
