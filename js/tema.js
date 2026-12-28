// ============================================================
//  tema.js — 🎨 temi del telefono: i riquadri bianchi di TUTTE le schermate (anche dei giochi)
//  prendono la tinta del tema; nei temi scuri le scritte che finirebbero scure su scuro diventano chiare.
//  Vale da solo anche per i giochi nuovi. I tasti e le scelte dai colori pieni restano come sono.
//  Il tema di partenza (nessuna classe tematel-) resta bianco. Un tema è scuro se in CSS ha --tt-scuro: 1 (css/temi.css). Si accende con coloraTema() dopo aver cambiato tema.
// ============================================================
const SALTA = '.avatar, svg, canvas, img, video, .fg-scena, .ng-cor, .ng-nome, .ng-mossa, .ng-pod, .ng-tel, .ng-pet, .ng-sfo, .ng-aura, .ng-festa, .ng-firma, .icona-casa';
const COL = /rgba?\([^)]+\)/g;
// i colori mescolati (color-mix) tornano come color(srgb 0.1 0.2 0.3), con numeri da 0 a 1
const leggi = s => { const n = s.replace('color(srgb', '').match(/[\d.]+(e-?\d+)?/g).map(Number); if (s.startsWith('color(')) for (let i = 0; i < 3; i++) n[i] *= 255; return { r: n[0], g: n[1], b: n[2], a: n[3] ?? 1 }; };
const luce = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
const contrasto = (a, b) => { const x = luce(a), y = luce(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const croma = c => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
const sopra = (c, sotto) => ({ r: c.r * c.a + sotto.r * (1 - c.a), g: c.g * c.a + sotto.g * (1 - c.a), b: c.b * c.a + sotto.b * (1 - c.a), a: 1 });
const chiaro = c => c.a > .5 && luce(c) > .6 && croma(c) < 95;   // bianco, panna, pastelli
const tinta = c => { const m = Math.max(c.r, c.g, c.b), n = m - Math.min(c.r, c.g, c.b); return Math.round(60 * (((m === c.r ? (c.g - c.b) / n : m === c.g ? 2 + (c.b - c.r) / n : 4 + (c.r - c.g) / n) + 6) % 6)); };

let oss = null, base = null, scuro = false;
export function coloraTema(doc = document) {
  const b = doc.body, st = doc.defaultView.getComputedStyle(b), su = st.getPropertyValue('--tt-scuro').trim() === '1';
  oss?.disconnect(); oss = null;
  const tema = /(^| )tematel-/.test(b.className), fondoTema = st.getPropertyValue('--tt-base').trim();
  scuro = su; b.classList.toggle('tt-scuro', su); b.classList.toggle('tt-tinto', tema && !su);
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema && fondoTema || '#FFF7EC');
  if (!tema) return pulisci(b);
  // dal CSS e non dal colore che si vede: lo sfondo sfuma da un tema all'altro e si leggerebbe quello di prima
  base = { r: parseInt(fondoTema.slice(1, 3), 16), g: parseInt(fondoTema.slice(3, 5), 16), b: parseInt(fondoTema.slice(5, 7), 16), a: 1 };
  const vedi = l => {
    const radici = new Set();
    for (const m of l) { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (e?.isConnected && e !== b) radici.add(e); else if (e === b) m.addedNodes?.forEach(n => n.nodeType === 1 && n.isConnected && radici.add(n)); }
    for (const e of radici) { let p = e.parentElement, dentro = false; while (p) { if (radici.has(p)) { dentro = true; break; } p = p.parentElement; } if (!dentro) scurisci(e); }
    oss?.takeRecords();   // le classi messe da noi non contano
  };
  oss = new doc.defaultView.MutationObserver(vedi);
  scurisci(b);
  oss.observe(b, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  // i colori che cambiano piano si riguardano alla fine
  if (!b._ttFine) { b._ttFine = true; b.addEventListener('transitionend', e => { if (oss && /color|background/.test(e.propertyName) && e.target !== b) { scurisci(e.target); oss.takeRecords(); } }); }
}
function pulisci(r) { for (const e of [r, ...r.querySelectorAll('.tt-sup, .tt-chiaro')]) { e.classList.remove('tt-sup', 'tt-bor', 'tt-chiaro'); e.style.removeProperty('--tt-f'); e.style.removeProperty('--tt-o'); } }

function scurisci(radice) {
  const w = radice.ownerDocument.defaultView, G = e => w.getComputedStyle(e);
  if (radice.closest(SALTA)) return;
  const tutti = [radice, ...radice.querySelectorAll('*')].filter(e => e !== radice.ownerDocument.body && !/^(STYLE|SCRIPT|BR)$/.test(e.tagName) && !e.closest(SALTA));
  pulisci(radice);
  // chi sfuma i colori: per un attimo no, se no si legge il colore a metà strada
  const fermi = tutti.filter(e => { const s = G(e); return /all|color|background/.test(s.transitionProperty) && /[1-9]/.test(s.transitionDuration); });
  const prima = fermi.map(e => e.style.transition); fermi.forEach(e => { e.style.transition = 'none'; });
  const fondo = new Map();   // elemento → colore che si vede sotto le sue scritte (null = disegno o sfumatura: non si tocca)
  const sotto = e => { while (e && e !== radice.ownerDocument.body) { if (fondo.has(e)) return fondo.get(e); const f = proprio(e, G(e)); if (f !== undefined) return f; e = e.parentElement; } return base; };
  const proprio = (e, s) => {
    if (s.backgroundImage !== 'none') return e.classList.contains('tt-sup') ? leggi(s.backgroundColor) : null;
    const c = leggi(s.backgroundColor); if (c.a > .95) return c;
    for (const q of ['::before', '::after']) { const p = w.getComputedStyle(e, q); if (p.content !== 'none' && p.content !== 'normal' && p.position === 'absolute' && (p.backgroundImage !== 'none' || leggi(p.backgroundColor).a > .5) && parseFloat(p.width) > .8 * e.offsetWidth && parseFloat(p.height) > .8 * e.offsetHeight) return null; }
    if (c.a < .02) return undefined;
    const g = sotto(e.parentElement); return g && sopra(c, g);
  };
  // sotto c'è la pagina o un riquadro già tinto da noi? (i veli trasparenti non contano)
  const nostro = e => { for (; e && e !== radice.ownerDocument.body; e = e.parentElement) { if (e.classList.contains('tt-sup')) return true; const s = G(e); if (s.backgroundImage !== 'none' || leggi(s.backgroundColor).a > .95) return false; } return true; };
  const cambi = [];
  for (const e of tutti) {   // dall'esterno verso l'interno
    const s = G(e), stop = s.backgroundImage === 'none' ? [] : /url\(/.test(s.backgroundImage) ? null : (s.backgroundImage.match(COL) || []).map(leggi);
    const c = leggi(s.backgroundColor), tasto = e.classList.contains('btn');
    let nuovo = null;
    // colori scritti nell'elemento (caselle di "Che colore è?") = dati del gioco, e riquadri dentro una scena già colorata
    // dal gioco (la bomba, l'astronave): non si toccano MAI, se no si falsano fili, tasti e colori da indovinare
    const suo = e.style.background || e.style.backgroundColor || e.style.backgroundImage;
    if (!tasto && !suo && stop && nostro(e.parentElement) && s.webkitBackgroundClip !== 'text' && (stop.length ? stop.every(x => x.a > .9 && chiaro(x)) : chiaro(c))) {
      const x = stop[0] || c, cr = croma(x), h = cr > 14 ? tinta(x) : -1, su = e.parentElement.closest('.tt-sup');
      const base2 = su ? 'var(--sup2)' : 'var(--sup)', panna = h >= 25 && h <= 45 && cr < 35;
      if (scuro) {   // il giallino delle scelte accese, scurito, verrebbe verde oliva: usa il colore del tema
        nuovo = cr <= 42 ? base2 : h >= 30 && h <= 70 ? 'color-mix(in srgb, var(--tt-acc) 16%, var(--sup2))' : `color-mix(in srgb, hsl(${h} 55% 42%) 62%, var(--sup))`;
      } else nuovo = cr < 28 || panna ? base2 : null;   // temi chiari: i pastelli che dicono qualcosa (giusto, scelto…) restano
      if (nuovo) {
      e.style.setProperty('--tt-f', nuovo);
      const chiaraOmbra = o => o.replace(COL, k => { const y = leggi(k); return luce(y) > .45 && croma(y) < 75 ? 'var(--supb)' : k; });
      e.style.setProperty('--tt-o', s.boxShadow === 'none' ? 'none' : chiaraOmbra(s.boxShadow));
      e.classList.add('tt-sup');
      const bo = leggi(s.borderTopColor); if (parseFloat(s.borderTopWidth) && luce(bo) > .45 && croma(bo) < 75) e.classList.add('tt-bor');
      }
    }
    const f = proprio(e, G(e)); if (f !== undefined) fondo.set(e, f);
    const scrive = /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
    if (scuro && scrive) cambi.push(e);
  }
  for (const e of cambi) {
    const s = G(e), t = leggi(s.color), g = sotto(e);
    if (g && t.a > .1 && luce(g) < .3 && contrasto(sopra(t, g), g) < (croma(t) < 60 ? 5 : 3.6)) e.classList.add('tt-chiaro');
  }
  if (fermi.length) { void G(fermi[0]).color; fermi.forEach((e, i) => { void G(e).backgroundColor; e.style.transition = prima[i]; }); }
}
