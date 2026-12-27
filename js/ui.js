// ============================================================
//  ui.js — piccoli aiuti: elementi, toast, coriandoli, suoni, QR
// ============================================================

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// cache dei file (sw.js): immagini, suoni e librerie si scaricano una volta sola
try {
  if ('serviceWorker' in navigator && window.isSecureContext)
    navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
} catch (e) {}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** crea un elemento da una stringa HTML */
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- toast ----------
export function toast(html, ms = 2600) {
  let box = $('.toasts');
  if (!box) { box = el('<div class="toasts"></div>'); document.body.appendChild(box); }
  const t = el(`<div class="toast">${html}</div>`);
  box.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s, transform .3s'; t.style.opacity = 0; t.style.transform = 'translateY(-10px)'; }, ms);
  setTimeout(() => t.remove(), ms + 400);
}

// ---------- coriandoli ----------
export function confetti({ count = 160, duration = 3500 } = {}) {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  const dpr = devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.appendChild(c);
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
  const colors = ['#FF8FB8', '#FFD25C', '#5ED6A8', '#63B8FF', '#B98BFF', '#FF7A6B', '#FFF7EC'];
  const ps = Array.from({ length: count }, () => ({
    x: innerWidth / 2 + (Math.random() - .5) * innerWidth * .4, y: innerHeight * .55,
    vx: (Math.random() - .5) * 18, vy: -Math.random() * 22 - 8,
    s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
    c: colors[Math.floor(Math.random() * colors.length)], shape: Math.random() < .5 ? 0 : 1,
  }));
  const t0 = performance.now();
  (function frame(t) {
    const k = (t - t0) / duration;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += .55; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - k * k);
      ctx.fillStyle = p.c;
      if (p.shape) { ctx.beginPath(); ctx.arc(0, 0, p.s / 2, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); ctx.roundRect(-p.s / 2, -p.s / 4, p.s, p.s / 2, 2); ctx.fill(); }
      ctx.restore();
    }
    if (k < 1) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

// ---------- suoni sintetizzati (niente file audio) ----------
let actx = null, audioDorme = false, tDorme;
let muted = localStorage.getItem('caciara-muto') === '1';
export const audio = {
  get muted() { return muted; },
  toggle() { muted = !muted; localStorage.setItem('caciara-muto', muted ? '1' : '0'); return muted; },
  unlock() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended' || audioDorme) { audioDorme = false; actx.resume(); }
    // 🔋 telefono: l'audio acceso a vuoto consuma batteria. Dopo 10 s senza suoni (il più lungo ne dura 6) si addormenta,
    // al suono dopo si risveglia da solo. TV e iPad restano come prima (musica, suoni a sorpresa).
    if (document.body.classList.contains('phone')) { clearTimeout(tDorme); tDorme = setTimeout(() => { audioDorme = true; actx.suspend(); }, 10000); }
  },
  // lo Studio deve sentire SEMPRE i suoni: il muto della TV (salvato nello stesso browser) non vale lì
  ignoraMuto() { muted = false; },
};
// volume dei suoni sintetizzati: le emote passano da conScala() e suonano più basse
let scalaVol = 1;
function conScala(s, f) { if (!s) return; const p = scalaVol; scalaVol = s; try { return f(); } finally { scalaVol = p; } }
function tone(freq, { dur = .12, type = 'sine', vol = .18, when = 0, slide = 0 } = {}) {
  if (muted) return;
  vol *= scalaVol;
  audio.unlock();
  const t = actx.currentTime + when;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + .05);
}
// rumore filtrato (applausi, fuoco, scorreggia…)
function noise({ dur = .3, vol = .2, when = 0, freq = 1000, q = 1, type = 'bandpass', slide = 0 } = {}) {
  if (muted) return;
  vol *= scalaVol;
  audio.unlock();
  const t = actx.currentTime + when, n = Math.ceil(actx.sampleRate * dur);
  const buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = actx.createBufferSource(); src.buffer = buf;
  const f = actx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
  if (slide) f.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  const g = actx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f).connect(g).connect(actx.destination); src.start(t); src.stop(t + dur + .05);
}
// pernacchia: oscillatore basso con vibrato irregolare + soffio
function prrr(when = 0) {
  if (muted) return;
  audio.unlock();
  const t = actx.currentTime + when, dur = .55 + Math.random() * .35;
  const o = actx.createOscillator(), lfo = actx.createOscillator(), lg = actx.createGain(), f = actx.createBiquadFilter(), g = actx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(95 + Math.random() * 30, t); o.frequency.exponentialRampToValueAtTime(55, t + dur);
  lfo.type = 'square'; lfo.frequency.setValueAtTime(22 + Math.random() * 10, t); lg.gain.value = 35;
  lfo.connect(lg).connect(o.frequency);
  f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 4;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32 * scalaVol, t + .03); g.gain.setValueAtTime(.3 * scalaVol, t + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(f).connect(g).connect(actx.destination);
  o.start(t); lfo.start(t); o.stop(t + dur + .05); lfo.stop(t + dur + .05);
  noise({ dur: dur * .8, vol: .05, when, freq: 300, type: 'lowpass' });
}
// un suono per ogni emote (partono insieme all'emote sulla TV)
const SUONI_EMOTE = {
  ride: () => [0, .13, .26, .39].forEach((w, i) => tone(620 - i * 40, { dur: .1, type: 'triangle', vol: .16, when: w, slide: .8 })),
  esulta: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: .14, type: 'triangle', when: i * .06, vol: .15 })); noise({ dur: .4, vol: .04, when: .2, freq: 6000, type: 'highpass' }); },
  applausi: () => { for (let i = 0; i < 14; i++) noise({ dur: .05, vol: .22, when: i * .07 + Math.random() * .03, freq: 1800 + Math.random() * 900, q: .8 }); },
  sorpreso: () => tone(380, { dur: .55, type: 'sine', vol: .2, slide: 2.6 }),
  balla: () => [[392, 0], [523, .15], [440, .3], [587, .45]].forEach(([f, w]) => { tone(f, { dur: .12, type: 'square', vol: .06, when: w }); tone(f / 2, { dur: .1, type: 'triangle', vol: .12, when: w }); }),
  triste: () => [0, .32, .64].forEach((w, i) => tone(330 - i * 30, { dur: .32, type: 'sawtooth', vol: .07, when: w, slide: .88 })),
  arrabbiato: () => { tone(110, { dur: .5, type: 'sawtooth', vol: .14, slide: .7 }); tone(116, { dur: .5, type: 'square', vol: .06 }); },
  fuoco: () => { noise({ dur: .7, vol: .16, freq: 400, slide: 6, q: .6 }); tone(200, { dur: .5, type: 'sawtooth', vol: .04, slide: 3 }); },
  scorreggia: () => prrr(),
  saluta: () => { tone(880, { dur: .12, type: 'sine', vol: .14 }); tone(1175, { dur: .2, type: 'sine', vol: .14, when: .1 }); },
};
// theremin: nota con vibrato (fantasma)
function vibrato(freq, { dur = 1, vol = .15, when = 0, slide = 1, rate = 6, depth = 18, type = 'sine' } = {}) {
  if (muted) return;
  vol *= scalaVol;
  audio.unlock();
  const t = actx.currentTime + when;
  const o = actx.createOscillator(), l = actx.createOscillator(), lg = actx.createGain(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  l.frequency.value = rate; lg.gain.value = depth; l.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .15); g.gain.setValueAtTime(vol, t + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); l.start(t); o.stop(t + dur + .05); l.stop(t + dur + .05);
}
// suoni delle emote speciali (più lunghi e "da protagonista")
const SUONI_SPECIALI = {
  fanfara: () => { [[523, 0], [523, .12], [523, .24], [659, .36], [784, .6], [659, .78], [784, .9], [1047, 1.02]].forEach(([f, w]) => { tone(f, { dur: .2, type: 'square', vol: .07, when: w }); tone(f, { dur: .22, type: 'triangle', vol: .15, when: w }); }); noise({ dur: .8, vol: .05, when: 1, freq: 7000, type: 'highpass' }); },
  magia: () => { for (let i = 0; i < 14; i++) tone(660 * Math.pow(2, i / 7), { dur: .25, type: 'sine', vol: .1, when: i * .05 }); tone(1760, { dur: .9, type: 'triangle', vol: .08, when: .75 }); },
  cuore: () => { [0, .5].forEach(w => { tone(90, { dur: .14, type: 'sine', vol: .45, when: w }); tone(80, { dur: .16, type: 'sine', vol: .4, when: w + .17 }); }); [1047, 1319, 1568].forEach((f, i) => tone(f, { dur: .4, type: 'sine', vol: .08, when: 1 + i * .08 })); },
  razzo: () => { noise({ dur: 1.4, vol: .2, freq: 200, slide: 12, q: .7 }); tone(120, { dur: 1.4, type: 'sawtooth', vol: .06, slide: 8 }); tone(1568, { dur: .5, type: 'triangle', vol: .1, when: 1.3 }); },
  disco: () => { [0, .25, .5, .75, 1, 1.25].forEach((w, i) => { tone([110, 110, 165, 147, 110, 196][i], { dur: .2, type: 'square', vol: .12, when: w }); noise({ dur: .05, vol: .08, when: w + .125, freq: 8000, type: 'highpass' }); }); [659, 784, 880].forEach((f, i) => tone(f, { dur: .25, type: 'triangle', vol: .08, when: .5 + i * .25 })); },
  boom: () => { noise({ dur: 1.6, vol: .45, freq: 900, slide: .08, type: 'lowpass', q: .5 }); tone(70, { dur: 1.2, type: 'sine', vol: .4, slide: .4 }); },
  fantasma: () => { vibrato(500, { dur: 1.1, slide: .6, vol: .14 }); vibrato(350, { dur: 1, slide: 1.6, vol: .12, when: 1 }); },
  ninja: () => { noise({ dur: .18, vol: .25, freq: 3000, slide: .3, q: .8 }); noise({ dur: .18, vol: .25, when: .3, freq: 3000, slide: .3, q: .8 }); tone(196, { dur: 1.3, type: 'sine', vol: .2, when: .6 }); tone(294, { dur: 1.2, type: 'sine', vol: .08, when: .6 }); },
  cassa: () => { noise({ dur: .12, vol: .15, freq: 2500 }); [2637, 3136].forEach((f, i) => tone(f, { dur: .5, type: 'sine', vol: .12, when: .12 + i * .09 })); for (let i = 0; i < 8; i++) tone(2000 + Math.random() * 2000, { dur: .08, type: 'triangle', vol: .05, when: .5 + i * .08 }); },
  bolla: () => { tone(180, { dur: 1.3, type: 'sine', vol: .22, slide: 3.2 }); tone(360, { dur: 1.3, type: 'triangle', vol: .05, slide: 3.2 }); noise({ dur: .25, vol: .5, when: 1.35, freq: 1800, q: .6 }); tone(900, { dur: .12, type: 'sine', vol: .2, when: 1.35, slide: .3 }); },
  galoppo: () => { for (let i = 0; i < 8; i++) { const w = i * .19; noise({ dur: .05, vol: .3, when: w, freq: 900, q: 3 }); noise({ dur: .05, vol: .22, when: w + .08, freq: 650, q: 3 }); } tone(1400, { dur: .25, type: 'sine', vol: .14, when: 1.55, slide: 1.5 }); tone(2100, { dur: .35, type: 'sine', vol: .14, when: 1.8, slide: .6 }); },
  // risata furba che scende + sibilo di serpente
  inganno: () => { [784, 740, 659, 622, 523].forEach((f, i) => tone(f, { dur: .16, type: 'triangle', vol: .12, when: i * .13 })); vibrato(330, { dur: .6, slide: .7, vol: .08, when: .7 }); noise({ dur: .7, vol: .12, when: 1.1, freq: 6000, type: 'highpass' }); },
  // trombetta da stadio: tre colpi e uno lungo
  trombetta: () => { [[0, .14], [.2, .14], [.4, .14], [.62, .7]].forEach(([w, d]) => { tone(466, { dur: d, type: 'sawtooth', vol: .1, when: w }); tone(698, { dur: d, type: 'sawtooth', vol: .06, when: w }); }); noise({ dur: 1.2, vol: .05, when: .2, freq: 1200, q: .5 }); },
  // arpa elegante che sale
  arpa: () => { [523, 659, 784, 988, 1175, 1319, 1568].forEach((f, i) => tone(f, { dur: .9, type: 'sine', vol: .1, when: i * .07 })); tone(2093, { dur: 1, type: 'triangle', vol: .05, when: .55 }); },
  // motore F1: sgasata che sale, cambio marcia, sale ancora
  motore: () => { tone(110, { dur: .6, type: 'sawtooth', vol: .1, slide: 3.2 }); tone(220, { dur: .6, type: 'square', vol: .04, slide: 3.2 }); tone(180, { dur: .7, type: 'sawtooth', vol: .1, when: .62, slide: 3.4 }); tone(360, { dur: .7, type: 'square', vol: .04, when: .62, slide: 3.4 }); noise({ dur: 1.3, vol: .06, freq: 500, q: .6 }); },
  // ronzio che si carica + zap
  reattore: () => { tone(220, { dur: 1, type: 'sine', vol: .14, slide: 5 }); tone(440, { dur: 1, type: 'triangle', vol: .05, slide: 5 }); noise({ dur: .35, vol: .22, when: 1, freq: 4000, q: .8 }); tone(1760, { dur: .4, type: 'square', vol: .06, when: 1, slide: .4 }); },
  // "eh?" che sale, due volte
  spiego: () => { vibrato(260, { dur: .35, slide: 1.5, vol: .14 }); vibrato(280, { dur: .5, slide: 1.8, vol: .14, when: .5 }); tone(660, { dur: .15, type: 'triangle', vol: .08, when: 1.05 }); },
  // urlo nel megafono: ruvido e gracchiante
  megafono: () => { tone(330, { dur: 1, type: 'sawtooth', vol: .14, slide: .8 }); tone(347, { dur: 1, type: 'square', vol: .07, slide: .8 }); noise({ dur: 1, vol: .12, freq: 1500, q: 1.5 }); },
  // schiocco del bacio + tintinnio
  bacio: () => { noise({ dur: .06, vol: .35, freq: 2200, q: 2 }); tone(700, { dur: .12, type: 'sine', vol: .2, slide: 1.8 }); [1319, 1568, 2093].forEach((f, i) => tone(f, { dur: .35, type: 'sine', vol: .07, when: .25 + i * .08 })); },
  // pallina da tennis: pock, fruscio, pock
  pallina: () => { tone(420, { dur: .05, type: 'triangle', vol: .3 }); noise({ dur: .05, vol: .2, freq: 1800, q: 2 }); noise({ dur: .4, vol: .06, when: .08, freq: 3000, slide: .5 }); tone(380, { dur: .05, type: 'triangle', vol: .25, when: .55 }); noise({ dur: .05, vol: .16, when: .55, freq: 1600, q: 2 }); },
  // accordi in levare, alla reggae
  reggae: () => { [0, .4, .8, 1.2].forEach((w, i) => { tone(82, { dur: .3, type: 'sine', vol: .25, when: w }); [392, 494, 587].forEach(f => tone(f * (i % 2 ? 1.122 : 1), { dur: .08, type: 'square', vol: .03, when: w + .2 })); }); },
  // fischio dell'arbitro + boato dello stadio
  stadio: () => { [0, .18].forEach(w => vibrato(2800, { dur: .14, vol: .07, when: w })); noise({ dur: 1.6, vol: .22, when: .35, freq: 800, q: .4 }); noise({ dur: 1.4, vol: .08, when: .45, freq: 2500, q: .6 }); },
  // steel drum estivo
  estate: () => { [784, 988, 1175, 988, 1319].forEach((f, i) => { tone(f, { dur: .25, type: 'sine', vol: .12, when: i * .13 }); tone(f * 2.01, { dur: .15, type: 'sine', vol: .04, when: i * .13 }); }); },
  // ding positivo
  pollice: () => { tone(988, { dur: .4, type: 'sine', vol: .16 }); tone(1319, { dur: .6, type: 'sine', vol: .14, when: .12 }); },
  // curva: tamburi + coro "oh oh"
  curva: () => { [0, .3, .45, .75, .9].forEach(w => noise({ dur: .08, vol: .3, when: w, freq: 150, q: .8 })); [0, .45, .9].forEach(w => { tone(220, { dur: .3, type: 'sawtooth', vol: .05, when: w + .05 }); tone(277, { dur: .3, type: 'sawtooth', vol: .04, when: w + .05 }); }); noise({ dur: 1.3, vol: .08, when: .1, freq: 900, q: .4 }); },
  // scatto fotografico
  selfie: () => { noise({ dur: .04, vol: .35, freq: 3000, q: 1 }); noise({ dur: .05, vol: .25, when: .09, freq: 2000, q: 1 }); tone(1760, { dur: .1, type: 'sine', vol: .05, when: .2 }); },
  // battiti di mani a ritmo + "hey"
  pompon: () => { [0, .15, .3, .6, .75, .9].forEach(w => noise({ dur: .05, vol: .3, when: w, freq: 2500, q: 1.2 })); vibrato(523, { dur: .3, vol: .1, when: 1.1, slide: 1.3 }); },
  // valzer di campanelli (3/4)
  valzer: () => { [[523, 0], [659, .25], [784, .5], [587, .8], [698, 1.05], [880, 1.3]].forEach(([f, w], i) => tone(f, { dur: .35, type: 'sine', vol: i % 3 ? .07 : .13, when: w })); },
  // tema da detective che scende
  mistero: () => { [440, 415, 392, 370].forEach((f, i) => tone(f, { dur: .3, type: 'triangle', vol: .12, when: i * .22 })); tone(587, { dur: .6, type: 'sine', vol: .08, when: .95 }); },
  // vapore che esce + sospiro
  vapore: () => { noise({ dur: 1, vol: .16, freq: 5000, q: .5 }); vibrato(300, { dur: .7, slide: .5, vol: .1, when: .4 }); },
  // fischietto pazzo su e giù
  pazzo: () => { tone(400, { dur: .25, type: 'sine', vol: .13, slide: 3 }); tone(1200, { dur: .25, type: 'sine', vol: .13, when: .25, slide: .33 }); tone(400, { dur: .3, type: 'sine', vol: .13, when: .5, slide: 2.5 }); noise({ dur: .08, vol: .2, when: .85, freq: 800, q: 2 }); },
  // miao + bau
  miao: () => { vibrato(700, { dur: .5, slide: .7, vol: .12 }); tone(260, { dur: .1, type: 'square', vol: .1, when: .7 }); tone(240, { dur: .12, type: 'square', vol: .1, when: .85 }); },
  // accordo lo-fi morbido
  lofi: () => { [[262, 330, 392, 494], [220, 277, 330, 415]].forEach((ch, j) => ch.forEach(f => tone(f, { dur: .7, type: 'triangle', vol: .05, when: j * .6 }))); noise({ dur: 1.2, vol: .03, freq: 4000, q: .3 }); },
  // organo da vampiro, minore
  morso: () => { [[220, 262, 330], [208, 247, 311]].forEach((ch, j) => ch.forEach(f => { tone(f, { dur: .6, type: 'sawtooth', vol: .04, when: j * .55 }); tone(f / 2, { dur: .6, type: 'sine', vol: .06, when: j * .55 }); })); },
  // carne che sfrigola
  sfrigola: () => { for (let i = 0; i < 8; i++) noise({ dur: .12, vol: .1 + Math.random() * .08, when: i * .12 + Math.random() * .05, freq: 6000, q: .7 }); },
  // bass drop
  bassi: () => { tone(110, { dur: .7, type: 'sine', vol: .3, slide: .4 }); tone(55, { dur: .5, type: 'sine', vol: .3, when: .5 }); noise({ dur: .05, vol: .25, when: .5, freq: 100, q: 1 }); },
  // fiammata
  fuoco: () => { noise({ dur: .9, vol: .2, freq: 400, q: .5, slide: 4 }); tone(150, { dur: .5, type: 'sawtooth', vol: .06, slide: 2 }); for (let i = 0; i < 5; i++) noise({ dur: .03, vol: .15, when: .3 + i * .12, freq: 3000, q: 2 }); },
  // fischietto dell'allenatore: due fischi corti e uno lungo
  fischio: () => { [[0, .12], [.18, .12], [.4, .5]].forEach(([w, d]) => vibrato(2600, { dur: d, vol: .08, when: w })); },
  // braccio di metallo: clang + ronzio meccanico
  metallo: () => { [0, .25].forEach(w => { tone(880, { dur: .35, type: 'square', vol: .06, when: w, slide: .7 }); tone(1320, { dur: .25, type: 'triangle', vol: .08, when: w }); noise({ dur: .08, vol: .25, when: w, freq: 3500, q: 3 }); }); tone(120, { dur: .5, type: 'sawtooth', vol: .06, when: .5, slide: 1.6 }); },
  // trombone triste: wah wah wah waaah
  trombone: () => { [[392, 0, .35], [370, .4, .35], [349, .8, .35], [330, 1.2, .9]].forEach(([f, w, d]) => { tone(f, { dur: d, type: 'sawtooth', vol: .08, when: w, slide: .97 }); tone(f / 2, { dur: d, type: 'triangle', vol: .08, when: w }); }); },
  // tuono: crack + rimbombo lungo
  tuono: () => { noise({ dur: .15, vol: .4, freq: 2500, q: .7 }); noise({ dur: 1.6, vol: .3, when: .08, freq: 120, type: 'lowpass', q: .5 }); tone(55, { dur: 1.4, type: 'sine', vol: .25, when: .1, slide: .7 }); },
  mandolino: () => { [[659, 0], [587, .3], [523, .6], [587, .9], [659, 1.2]].forEach(([f, w]) => { for (let k = 0; k < 5; k++) tone(f, { dur: .05, type: 'triangle', vol: .13, when: w + k * .055 }); }); },
};
export const sfx = {
  click: () => tone(660, { dur: .06, type: 'triangle', vol: .12 }),
  pop: () => tone(520, { dur: .14, type: 'sine', slide: 2.2, vol: .2 }),
  join: () => { tone(523, { dur: .12, type: 'triangle' }); tone(784, { dur: .18, type: 'triangle', when: .09 }); },
  leave: () => { tone(500, { dur: .15, type: 'triangle', slide: .6 }); },
  tick: () => tone(1100, { dur: .04, type: 'square', vol: .05 }),
  tock: () => tone(1500, { dur: .06, type: 'square', vol: .08 }),
  whoosh: () => tone(200, { dur: .3, type: 'sawtooth', vol: .05, slide: 4 }),
  correct: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: .16, type: 'triangle', when: i * .07 })); },
  wrong: () => { tone(300, { dur: .25, type: 'sawtooth', vol: .1, slide: .7 }); tone(220, { dur: .35, type: 'sawtooth', vol: .1, when: .15, slide: .7 }); },
  buzz: () => tone(180, { dur: .35, type: 'square', vol: .12 }),
  // buzzer da quiz show: basso, ruvido, lungo
  buzzer: () => { tone(140, { dur: .9, type: 'sawtooth', vol: .22 }); tone(147, { dur: .9, type: 'square', vol: .12 }); noise({ dur: .9, vol: .06, freq: 400, type: 'lowpass' }); },
  // ticchettio che sale: i = 0..1 quanto manca alla fine
  tickSu: i => tone(900 + i * 900, { dur: .05, type: 'square', vol: .06 + i * .08 }),
  bip: () => { [0, .18, .36].forEach(w => { tone(1250, { dur: .14, type: 'square', vol: .16, when: w }); tone(940, { dur: .14, type: 'sawtooth', vol: .08, when: w }); }); tone(320, { dur: .5, type: 'sawtooth', vol: .1, when: .55, slide: .55 }); },
  fanfare: () => { [[523, 0], [659, .12], [784, .24], [1047, .36], [784, .52], [1047, .64]].forEach(([f, w]) => tone(f, { dur: .22, type: 'triangle', when: w, vol: .2 })); },
  timeUp: () => { tone(880, { dur: .5, type: 'square', vol: .1 }); tone(660, { dur: .6, type: 'square', vol: .1, when: .25 }); },
};

// ------------------------------------------------------------
//  Suoni personalizzati (studio.html): file audio al posto dei
//  suoni sintetizzati. Chiavi:
//   emote:<id> · speciale:<pg>__<skin> · fusione:<id> · gioco:<nome>
//  Fonti: cartella suoni/ su GitHub (file "emote--ride.mp3" ecc.)
//  e quelli salvati su questo browser (IndexedDB "caciara-suoni"),
//  che vincono sugli altri.
// ------------------------------------------------------------
export const ETICHETTE_GIOCO = {
  correct: '✅ Risposta giusta', wrong: '❌ Risposta sbagliata', buzzer: '🚨 Buzzer (tempo finito, 5 secondi)', bip: '📢 BIP (Tabù)',
  fanfare: '🎺 Fanfara / vittoria', timeUp: '⏰ Tempo scaduto', join: '👋 Entra un giocatore', leave: '🚪 Esce un giocatore',
  whoosh: '💨 Cambio schermata', pop: '🫧 Pop', click: '🖱️ Click', tick: '⏱️ Tic', tock: '⏱️ Toc', buzz: '🔔 Buzz',
};
const ORIGINALI = { ...sfx };
const CUSTOM = new Map();                 // chiave -> { buf, vol, fonte, url? }
export const suoniCustom = CUSTOM;
const DURATA_MAX = 6;
const nuovoCtx = () => (actx ||= new (window.AudioContext || window.webkitAudioContext)());
// ---- volume uniforme ----
// Ogni file personalizzato viene "normalizzato" quando si carica: si misura il volume medio delle parti
// che suonano (RMS, silenzi esclusi) e si calcola il guadagno per portarlo a VOLUME_GIUSTO, senza
// mai far saturare il picco. Vale per tutti i suoni dello studio, vecchi e nuovi.
// Le emote (anche speciali e fusioni) poi suonano molto più basse: VOL_EMOTE.
export const VOLUME_GIUSTO = .16;           // ~ -16 dBFS
export const VOL_EMOTE = .3;
// volume delle emote scelto dal game master o dal capo: 1 = quello di sempre, 2 = il doppio, 0 = zitte
let volEmote = 1;
export const impostaVolEmote = v => { volEmote = v; };
export function guadagnoNormale(buf, obiettivo = VOLUME_GIUSTO) {
  try {
    const ch = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i));
    const n = buf.length, passo = Math.max(1, Math.floor(n / 400000));   // brani lunghi: un campione ogni tanto
    let picco = 0;
    for (const d of ch) for (let i = 0; i < n; i += passo) { const v = Math.abs(d[i]); if (v > picco) picco = v; }
    if (picco < 1e-4) return 1;
    const soglia = Math.max(.003, picco * .05);
    let somma = 0, conta = 0;
    for (const d of ch) for (let i = 0; i < n; i += passo) { const v = d[i]; if (Math.abs(v) > soglia) { somma += v * v; conta++; } }
    if (!conta) return 1;
    const rms = Math.sqrt(somma / conta);
    return Math.max(.05, Math.min(obiettivo / rms, 1 / picco, 12));
  } catch (e) { return 1; }
}
const categoria = k => String(k).slice(0, String(k).indexOf(':'));
const fattore = k => ['emote', 'speciale', 'fusione'].includes(categoria(k)) ? VOL_EMOTE : 1;
/** guadagno finale di un suono personalizzato (normalizzazione × regolazione dello studio × categoria) */
export function volumeDi(k) {
  const c = CUSTOM.get(k);
  if (!c?.buf) return 1;
  if (c.norm == null) c.norm = guadagnoNormale(c.buf);
  return c.norm * (c.vol ?? 1) * fattore(k);
}
function suonaCustom(chiave) {
  const c = CUSTOM.get(chiave);
  if (!c?.buf || muted) return false;
  audio.unlock();
  const src = actx.createBufferSource(), g = actx.createGain();
  src.buffer = c.buf; g.gain.value = volumeDi(chiave) * (fattore(chiave) === 1 ? 1 : volEmote);
  src.connect(g).connect(actx.destination); src.start(); src.stop(actx.currentTime + DURATA_MAX);
  return true;
}
for (const k of Object.keys(ORIGINALI)) if (k !== 'tickSu') sfx[k] = (...a) => suonaCustom('gioco:' + k) || ORIGINALI[k](...a);
const emoteFabbrica = id => conScala(VOL_EMOTE * volEmote, () => (SUONI_EMOTE[id] || SUONI_EMOTE.saluta)());
const specialeFabbrica = nome => conScala(VOL_EMOTE * volEmote, () => (SUONI_SPECIALI[nome] || SUONI_SPECIALI.fanfara)());
sfx.emote = id => suonaCustom('emote:' + id) || emoteFabbrica(id);
sfx.speciale = (nome, skin) => (skin && suonaCustom('speciale:' + skin)) || specialeFabbrica(nome);
sfx.fusione = (id, nome) => suonaCustom('fusione:' + id) || specialeFabbrica(nome);
// il suono "di fabbrica", anche se ce n'è uno personalizzato
export function suonaOriginale(chiave, extra) {
  const [tipo, nome] = [chiave.slice(0, chiave.indexOf(':')), chiave.slice(chiave.indexOf(':') + 1)];
  if (tipo === 'emote') return emoteFabbrica(nome);
  if (tipo === 'speciale' || tipo === 'fusione') return specialeFabbrica(extra);
  if (tipo === 'gioco') return ORIGINALI[nome]?.();
}
export const suonaChiave = chiave => suonaCustom(chiave);
// per la musica di sottofondo (js/musica.js): stesso AudioContext e stesso "muto" della TV
export const contestoAudio = () => { audio.unlock(); return actx; };
export const audioMuto = () => muted;

export const fileDaChiave = k => k.replace(/:/g, '--');
export const chiaveDaFile = f => f.replace(/\.[a-z0-9]+$/i, '').replace(/--/g, ':');
export async function decodifica(arrayBuffer) {
  const c = nuovoCtx();
  return await new Promise((ok, ko) => { const r = c.decodeAudioData(arrayBuffer.slice(0), ok, ko); if (r?.then) r.then(ok, ko); });
}
export const SuoniDB = {
  apri() {
    return this._db ||= new Promise((ok, ko) => {
      const r = indexedDB.open('caciara-suoni', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('suoni', { keyPath: 'chiave' });
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    });
  },
  async tutti() { const db = await this.apri(); return new Promise(ok => { const r = db.transaction('suoni').objectStore('suoni').getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ok([]); }); },
  async metti(x) { const db = await this.apri(); return new Promise(ok => { const t = db.transaction('suoni', 'readwrite'); t.objectStore('suoni').put(x); t.oncomplete = ok; t.onerror = ok; }); },
  async togli(k) { const db = await this.apri(); return new Promise(ok => { const t = db.transaction('suoni', 'readwrite'); t.objectStore('suoni').delete(k); t.oncomplete = ok; t.onerror = ok; }); },
};
// dove sta il sito su GitHub (utente.github.io/repo) → elenco dei file in suoni/
export function repoGitHub() {
  const h = location.hostname;
  if (!h.endsWith('.github.io')) return null;
  return { owner: h.split('.')[0], repo: location.pathname.split('/').filter(Boolean)[0] || '' };
}
// opz.repo / opz.token: lo studio passa il repo e la sua chiave (vede subito i file appena salvati)
export async function caricaSuoniCustom(opz = {}) {
  CUSTOM.clear();
  const base = new URL('../', import.meta.url);
  const gh = opz.repo || repoGitHub();
  if (gh?.repo) {
    try {
      const r = await fetch(`https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/suoni`, { cache: 'no-store', headers: opz.token ? { Authorization: `Bearer ${opz.token}` } : {} });
      if (r.ok) {
        // se per la stessa chiave ci sono più file (es. .wav appena caricato e .mp3 vecchio), vince l'mp3 solo se non c'è niente di più nuovo:
        // il robot trasforma i .wav in .mp3 e cancella il .wav, quindi un .wav presente è sempre il più recente
        const tutti = (await r.json()).filter(f => f.type === 'file' && /\.(mp3|m4a|aac|wav|ogg|oga|webm|mp4)$/i.test(f.name));
        const scelti = new Map();
        for (const f of tutti) { const k = chiaveDaFile(f.name), x = scelti.get(k); if (!x || /\.wav$/i.test(f.name)) scelti.set(k, f); }
        const files = [...scelti.values()];
        await Promise.all(files.map(async f => {
          try {
            // raw.githubusercontent: subito aggiornato (le Pages ci mettono un minuto); ?v=sha evita la cache
            const url = f.download_url ? `${f.download_url}?v=${f.sha}` : new URL('suoni/' + f.name, base).href;
            const buf = await decodifica(await (await fetch(url)).arrayBuffer());
            CUSTOM.set(chiaveDaFile(f.name), { buf, vol: 1, fonte: 'github', url, file: f.name });
          } catch (e) {}
        }));
      }
    } catch (e) {}
  }
  for (const x of await SuoniDB.tutti().catch(() => [])) {
    try {
      const buf = await decodifica(await x.blob.arrayBuffer());
      const prima = CUSTOM.get(x.chiave);
      CUSTOM.set(x.chiave, { buf, vol: x.vol ?? 1, fonte: 'mac', nome: x.nome, blob: x.blob, github: prima?.fonte === 'github' });
    } catch (e) {}
  }
  return CUSTOM;
}

// il telefono non scarica tutti i suoni dello studio: solo quello della skin che si sta guardando
const chiesti = new Set();
export async function caricaSpeciale(skin) {
  const k = 'speciale:' + skin; if (!skin || chiesti.has(k) || CUSTOM.has(k)) return;
  chiesti.add(k);
  try {
    const url = new URL('../suoni/' + fileDaChiave(k) + '.mp3', import.meta.url).href, r = await fetch(url);
    if (r.ok) { const buf = await decodifica(await r.arrayBuffer()); if (!CUSTOM.has(k)) CUSTOM.set(k, { buf, vol: 1, fonte: 'github', url }); }
  } catch (e) {}   // niente suono suo: si usa quello di fabbrica
}

// ---------- QR code ----------
let qrLib = null;
function loadQR() {
  if (window.qrcode) return Promise.resolve();
  if (!qrLib) qrLib = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  return qrLib;
}
/** SVG del QR per un testo (con colori personalizzabili) */
export async function qrSvg(text, { dark = '#2A1840', light = 'transparent' } = {}) {
  try {
    await loadQR();
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
  } catch (e) {
    return `<div style="font-size:12px;padding:8px;color:${dark}">QR non disponibile</div>`;
  }
}

// ---------- schermo sempre acceso (telefoni) ----------
let wakeLock = null;
export async function keepAwake() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) {}
}
export function lasciaDormire() { try { wakeLock?.release(); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && wakeLock === null && window.__wantAwake) keepAwake(); });

// ---------- schermo intero (Mac, iPad, Android; iPhone: "Aggiungi a Home") ----------
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
export const puoSchermoIntero = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
export const iPadTouch = () => iPad();
export const comeApp = () => !!navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
export function toggleFullscreen() {
  const d = document, r = d.documentElement;
  try {
    if (fsEl()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else { const x = (r.requestFullscreen || r.webkitRequestFullscreen)?.call(r); x?.catch?.(() => {}); }
  } catch (e) {}
}
// collega un bottone: schermo intero dove si può, altrimenti spiega come fare su iPhone
export function bottoneSchermoIntero(btn, { testo = '', tv = false } = {}) {
  if (!btn) return;
  if (comeApp()) { btn.remove(); return; }
  const agg = () => { btn.innerHTML = (fsEl() ? '🗗' : '⛶') + (testo ? ` ${fsEl() ? 'Esci' : testo}` : ''); btn.title = fsEl() ? 'Esci da schermo intero' : 'Schermo intero'; };
  agg();
  document.addEventListener('fullscreenchange', agg);
  document.addEventListener('webkitfullscreenchange', agg);
  btn.onclick = () => {
    if (fsEl()) return toggleFullscreen();
    if (!puoSchermoIntero() || iPad()) return spiegaHome(tv);
    toggleFullscreen();
  };
}
const iPad = () => /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function spiegaHome(tv = false) {
  if (document.querySelector('.fs-sheet')) return;
  const pad = iPad(), puo = puoSchermoIntero();
  const box = el(`<div class="fs-sheet"><div class="fs-card card">
    <div class="fs-e">📲</div>
    <h2>Schermo intero su ${pad ? 'iPad' : 'iPhone'}</h2>
    <p>${pad ? 'Lo schermo intero di Safari lascia una barra sopra. Per averlo perfetto:' : 'Safari sull\'iPhone non lo permette dal sito, ma c\'è il trucco:'}</p>
    <ol>
      <li>Tocca <b>Condividi</b> <span class="fs-ic">⬆️</span> in basso</li>
      <li>Scegli <b>Aggiungi alla schermata Home</b></li>
      <li>Apri <b>${tv ? 'Caciara TV' : 'Caciara'}</b> dall'icona: niente barre, tutto schermo 🎉</li>
    </ol>
    ${tv ? '<p class="fs-n">Tienilo in orizzontale. Dall\'icona la TV ha la sua memoria: monete e albo arrivano comunque da GitHub.</p>' : '<p class="fs-n">La prima volta ti chiederà di nuovo il personaggio.</p>'}
    <button class="btn lilla">Ok!</button>
    ${puo ? '<button class="btn panna fs-safari">Usa lo schermo intero di Safari</button>' : ''}
  </div></div>`);
  box.onclick = e => {
    if (e.target.closest('.fs-safari')) { box.remove(); toggleFullscreen(); return; }
    if (e.target === box || e.target.closest('button')) box.remove();
  };
  document.body.appendChild(box);
}

export function vibrate(p = 30) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

// ------------------------------------------------------------
//  Aggiorna davvero tutto: riscarica dal server ogni file già usato
//  dalla pagina (js, css, immagini, json dei giochi) + i personaggi,
//  scavalcando la cache del browser, poi ricarica la pagina.
// ------------------------------------------------------------
export async function aggiornaRisorse() {
  const mio = u => { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } };
  const urls = new Set(performance.getEntriesByType('resource').map(e => e.name).filter(mio));
  urls.add(location.href.split('#')[0]);
  try {
    const pj = new URL('personaggi/personaggi.json', location.href).href;
    const r = await fetch(pj, { cache: 'reload' });
    const d = await r.json();
    for (const pg of Object.values(d.personaggi || {})) for (const sk of Object.values(pg.skin || {})) if (sk.img) urls.add(new URL(sk.img + (sk.v ? '?v=' + sk.v : ''), location.href).href);
  } catch (e) {}
  await Promise.allSettled([...urls].map(u => fetch(u, { cache: 'reload' })));
}
export async function ricaricaTutto(verso) {
  try { toast('🔄 Aggiorno…', 3000); } catch (e) {}
  await aggiornaRisorse();
  if (verso) location.replace(verso); else location.reload();
}

// ------------------------------------------------------------
//  Foto caricate dai dispositivi: ridimensiona e comprime (JPEG)
//  → dataURL leggero da mandare in rete. max = lato lungo in px.
// ------------------------------------------------------------
export function fotoDaFile(file, max = 1280, q = .82) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', q));
    };
    img.onerror = e => { URL.revokeObjectURL(url); ko(e); };
    img.src = url;
  });
}
export async function preparaFoto(file) {
  return { dati: await fotoDaFile(file, 1280, .8), mini: await fotoDaFile(file, 360, .72) };
}
