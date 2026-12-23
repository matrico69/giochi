// ============================================================
//  orologio.js — ⏯️ il tempo del LABORATORIO (note/laboratorio-segnalazioni.md, "Regia")
//  Script normale (non modulo), caricato PRIMA di tutto da index/play/gm. Senza ?lab non fa niente.
//  Con ?lab: timer, orologi e animazioni passano da qui, così la regia può fermarli (0),
//  rallentarli (.25) o correre (8). Tutti i giochi, senza toccarli.
//    window.__orologio.velocita(v)
//  In più: quello che si salva resta in memoria (monete, statistiche, domande già viste…):
//  dal laboratorio non si scrive mai nei dati veri, né qui né su GitHub.
// ============================================================
(() => {
  if (!new URLSearchParams(location.search).has('lab')) return;
  const w = window;

  // ---------- dati veri: si leggono, non si scrivono ----------
  try {
    const vero = w.localStorage, mem = new Map(), NASCOSTE = ['caciara-gh-token'];
    const leggi = k => { k = String(k); return mem.has(k) ? mem.get(k) : NASCOSTE.includes(k) ? null : vero.getItem(k); };
    const chiavi = () => [...new Set([...Object.keys(vero).filter(k => !NASCOSTE.includes(k)), ...mem.keys()])].filter(k => leggi(k) !== null);
    Object.defineProperty(w, 'localStorage', { configurable: true, value: {
      getItem: leggi,
      setItem(k, v) { mem.set(String(k), String(v)); },
      removeItem(k) { mem.set(String(k), null); },
      clear() { for (const k of chiavi()) mem.set(k, null); },
      key: i => chiavi()[i] ?? null,
      get length() { return chiavi().length; },
    } });
  } catch (e) { console.warn('laboratorio: dati non isolati', e); }

  // ---------- tempo ----------
  const perf = performance.now.bind(performance), dataVera = Date.now.bind(Date);
  const rafVero = w.requestAnimationFrame.bind(w), ogniVero = w.setInterval.bind(w);
  const scarto = dataVera() - perf();
  let vel = 1, ora = perf(), ultimo = perf(), id = 1, gira = false;
  const coda = new Map(), quadri = new Map();   // timer in attesa, requestAnimationFrame in attesa
  performance.now = () => ora;
  Date.now = () => Math.round(ora + scarto);
  const metti = (f, ms, ogni, a) => { ms = Math.max(ogni ? 4 : 0, Number(ms) || 0); coda.set(++id, { f, quando: ora + ms, ogni: ogni ? ms : 0, a }); return id; };
  w.setTimeout = (f, ms, ...a) => metti(f, ms, false, a);
  w.setInterval = (f, ms, ...a) => metti(f, ms, true, a);
  w.clearTimeout = w.clearInterval = i => { coda.delete(i); };
  w.requestAnimationFrame = f => { quadri.set(++id, f); return id; };
  w.cancelAnimationFrame = i => { quadri.delete(i); };
  const chiama = (f, a) => { try { typeof f === 'function' ? f.apply(w, a) : (0, eval)(f); } catch (e) { w.reportError ? w.reportError(e) : console.error(e); } };

  // un timer alla volta, in ordine, lasciando finire le promesse in mezzo: come nel tempo vero
  async function avanza() {
    const t = perf(), d = Math.min(t - ultimo, 250); ultimo = t;
    if (gira || !vel) return;
    gira = true;
    const fine = ora + d * vel;
    while (vel) {
      let n = null, k = 0;
      for (const [i, x] of coda) if (x.quando <= fine && (!n || x.quando < n.quando)) { n = x; k = i; }
      if (!n) break;
      ora = Math.max(ora, n.quando);
      if (n.ogni) n.quando = ora + n.ogni; else coda.delete(k);
      chiama(n.f, n.a);
      for (let i = 0; i < 6; i++) await null;
      if (perf() - t > 60) break;   // il computer non ce la fa: si resta un po' indietro
    }
    if (vel && perf() - t <= 60) ora = Math.max(ora, fine);
    gira = false;
  }
  ogniVero(avanza, 8);
  (function quadro() {
    rafVero(quadro);
    if (!vel) return;
    const l = [...quadri.values()]; quadri.clear();
    for (const f of l) chiama(f, [ora]);
    if (vel !== 1) ritma();
  })();

  // ---------- animazioni CSS, video e suoni ----------
  const base = new WeakMap();
  function ritma() {
    for (const a of document.getAnimations?.() || []) {
      if (!base.has(a)) base.set(a, a.playbackRate);
      const v = base.get(a) * vel; if (a.playbackRate !== v) a.playbackRate = v;
    }
  }
  const uscite = new Set(), media = new Set(), fermati = new Set();
  const AC = w.AudioContext || w.webkitAudioContext;
  if (AC) w.AudioContext = w.webkitAudioContext = class extends AC {
    constructor(...a) {
      super(...a);
      const g = this.createGain(), fuori = super.destination; g.gain.value = vel === 1 ? 1 : 0; g.connect(fuori); uscite.add(g);
      Object.defineProperty(this, 'destination', { value: g });
    }
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    media.add(this);
    if (!vel) { fermati.add(this); return Promise.resolve(); }
    ritmaMedia(this); return play.call(this);
  };
  const muti = new WeakMap();
  function ritmaMedia(m) {
    if (vel !== 1) { if (!muti.has(m)) muti.set(m, m.muted); m.muted = true; } else if (muti.has(m)) { m.muted = muti.get(m); muti.delete(m); }
    try { m.playbackRate = Math.min(16, Math.max(.1, vel || 1)); } catch (e) {}
  }

  // YouTube (Sarabanda) sta in un iframe suo: gli si mandano i comandi
  let ytFermi = [];
  const yt = (f, func) => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*'); } catch (e) {} };
  function ritmaYT(v) {
    const l = [...document.querySelectorAll('iframe[src*="youtube"]')];
    if (!v) { ytFermi = l; l.forEach(f => yt(f, 'pauseVideo')); return; }
    l.forEach(f => yt(f, v === 1 ? 'unMute' : 'mute'));
    ytFermi.filter(f => f.isConnected).forEach(f => yt(f, 'playVideo')); ytFermi = [];
  }

  w.__orologio = {
    get vel() { return vel; },
    get ora() { return ora; },
    velocita(v) {
      if (v === vel) return;
      vel = v; ultimo = perf();
      ritma(); ritmaYT(v);
      for (const g of uscite) g.gain.value = v === 1 ? 1 : 0;
      for (const m of media) {
        ritmaMedia(m);
        if (!v && !m.paused) { m.pause(); fermati.add(m); }
        if (v && fermati.delete(m)) play.call(m).catch(() => {});
      }
    },
  };
})();
