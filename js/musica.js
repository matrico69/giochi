// ============================================================
//  musica.js — musica di sottofondo della TV (lobby e giochi)
//  Niente file: ogni brano è composto dal vivo con WebAudio (basso, accordi, melodia, batteria),
//  con tempo, scala e strumenti diversi per ogni gioco. Melodia "a seme": sempre uguale per lo stesso gioco.
//  Se nello studio/GitHub c'è un suono personalizzato `musica:<id>` (file suoni/musica--<id>.mp3) si usa quello, in loop.
//  musica.suona(id) · musica.ferma() · musica.volume(v 0..1) · musica.attenua(0..1) per abbassarla un momento
// ============================================================
import { contestoAudio, audioMuto, suoniCustom, volumeDi } from './ui.js';

// note: semitoni sopra il La 440 → Hz
const hz = n => 440 * Math.pow(2, n / 12);
const SCALE = {
  maggiore: [0, 2, 4, 5, 7, 9, 11], minore: [0, 2, 3, 5, 7, 8, 10], dorica: [0, 2, 3, 5, 7, 9, 10],
  misolidia: [0, 2, 4, 5, 7, 9, 10], pentatonica: [0, 2, 4, 7, 9],
};
// gradi degli accordi (0 = primo grado) per battuta
// brani: bpm, scala, tonica (semitoni da La4 -> la tonica del basso è 2 ottave sotto), progressione, timbri, ritmo
export const BRANI = {
  lobby:            { bpm: 92,  scala: 'maggiore',  tonica: -9, prog: [0, 5, 3, 4], lead: 'triangle', pad: 'sine',     basso: 'triangle', batt: 'morbida', arp: false, densita: .45 },
  'quiz-lampo':     { bpm: 140, scala: 'maggiore',  tonica: -7, prog: [0, 4, 5, 3], lead: 'square',   pad: 'triangle', basso: 'square',   batt: 'veloce',  arp: true,  densita: .7 },
  passaparola:      { bpm: 118, scala: 'misolidia', tonica: -2, prog: [0, 6, 3, 0], lead: 'square',   pad: 'triangle', basso: 'triangle', batt: 'quiz',    arp: true,  densita: .55 },
  tabu:             { bpm: 124, scala: 'dorica',    tonica: -5, prog: [0, 3, 0, 4], lead: 'sawtooth', pad: 'triangle', basso: 'square',   batt: 'funky',   arp: false, densita: .6 },
  'cinque-secondi': { bpm: 150, scala: 'minore',    tonica: -4, prog: [0, 5, 6, 4], lead: 'square',   pad: 'sawtooth', basso: 'sawtooth', batt: 'veloce',  arp: true,  densita: .65 },
  sarabanda:        { bpm: 112, scala: 'maggiore',  tonica: 0,  prog: [0, 3, 4, 3], lead: 'triangle', pad: 'sine',     basso: 'triangle', batt: 'morbida', arp: false, densita: .5, gioco: false },
  'family-feud':    { bpm: 116, scala: 'maggiore',  tonica: -2, prog: [0, 3, 4, 0], lead: 'sawtooth', pad: 'square',   basso: 'square',   batt: 'quiz',    arp: false, densita: .6 },
  impostore:        { bpm: 90,  scala: 'minore',    tonica: -10, prog: [0, 5, 3, 4], lead: 'sine',    pad: 'triangle', basso: 'sine',     batt: 'misteri', arp: true,  densita: .35 },
  'caso-chiuso':    { bpm: 84,  scala: 'minore',    tonica: -12, prog: [0, 3, 5, 4], lead: 'sine',    pad: 'triangle', basso: 'sine',     batt: 'misteri', arp: true,  densita: .3 },
  bomba:            { bpm: 150, scala: 'minore',    tonica: -7,  prog: [0, 0, 5, 4], lead: 'square',  pad: 'sawtooth', basso: 'square',   batt: 'veloce',  arp: true,  densita: .55 },
  fuga:             { bpm: 138, scala: 'maggiore',  tonica: -3,  prog: [0, 4, 5, 3], lead: 'square',  pad: 'sawtooth', basso: 'sawtooth', batt: 'veloce',  arp: true,  densita: .6 },
  montagna:         { bpm: 76,  scala: 'minore',    tonica: -5,  prog: [0, 5, 3, 4], lead: 'triangle', pad: 'sine',    basso: 'sine',     batt: 'morbida', arp: true,  densita: .3 },
  prezzo:           { bpm: 118, scala: 'maggiore',  tonica: 0,   prog: [0, 3, 4, 3], lead: 'square',  pad: 'triangle', basso: 'sine',     batt: 'funky',   arp: false, densita: .5 },
  tram:             { bpm: 132, scala: 'minore',    tonica: 2,   prog: [0, 5, 3, 4], lead: 'sawtooth', pad: 'triangle', basso: 'square',   batt: 'piena',   arp: true,  densita: .6,  swing: 0 },
  mimo:             { bpm: 104, scala: 'maggiore',  tonica: 5,   prog: [0, 3, 4, 3], lead: 'square',   pad: 'triangle', basso: 'triangle', batt: 'morbida', arp: false, densita: .5,  swing: .2 },
  onda:             { bpm: 88,  scala: 'maggiore',  tonica: 2,   prog: [0, 4, 5, 3], lead: 'sine',     pad: 'triangle', basso: 'sine',     batt: 'morbida', arp: true,  densita: .4,  swing: .1 },
  colore:           { bpm: 98,  scala: 'pentatonica', tonica: 4,  prog: [0, 3, 4, 1], lead: 'triangle', pad: 'sine',    basso: 'sine',     batt: 'morbida', arp: true,  densita: .45, swing: .12 },
  spie:             { bpm: 96,  scala: 'minore',    tonica: -5,  prog: [0, 5, 6, 4], lead: 'triangle', pad: 'sine',     basso: 'triangle', batt: 'morbida', arp: true,  densita: .45, swing: .12 },
  emoji:            { bpm: 114, scala: 'maggiore',  tonica: -4,  prog: [0, 5, 3, 4], lead: 'square',   pad: 'triangle', basso: 'triangle', batt: 'funky',   arp: true,  densita: .5 },
  stage:            { bpm: 120, scala: 'maggiore',  tonica: -3,  prog: [0, 3, 4, 5], lead: 'square',   pad: 'triangle', basso: 'square',   batt: 'quiz',    arp: true,  densita: .55 },
  pavimento:        { bpm: 128, scala: 'minore',    tonica: 2,   prog: [0, 5, 3, 4], lead: 'sawtooth', pad: 'triangle', basso: 'square',   batt: 'funky',   arp: true,  densita: .6 },
  'indovina-chi':   { bpm: 104, scala: 'pentatonica', tonica: -3, prog: [0, 3, 1, 4], lead: 'triangle', pad: 'sine',   basso: 'triangle', batt: 'morbida', arp: true,  densita: .55, pizz: true },
  buzzer:           { bpm: 132, scala: 'maggiore',  tonica: -8, prog: [0, 4, 3, 4], lead: 'square',   pad: 'triangle', basso: 'square',   batt: 'veloce',  arp: true,  densita: .6 },
  meme:             { bpm: 100, scala: 'dorica',    tonica: -6, prog: [0, 3, 4, 3], lead: 'triangle', pad: 'sawtooth', basso: 'square',   batt: 'funky',   arp: false, densita: .5, swing: .18 },
  party:            { bpm: 126, scala: 'maggiore',  tonica: -5, prog: [0, 3, 4, 5], lead: 'square',   pad: 'triangle', basso: 'square',   batt: 'veloce',  arp: true,  densita: .7 },
  'dj-guerra':      { bpm: 124, scala: 'minore',    tonica: -7, prog: [0, 5, 2, 6], lead: 'sawtooth', pad: 'sawtooth', basso: 'sawtooth', batt: 'cassa',   arp: true,  densita: .55, gioco: false },
};
// giochi che hanno già il loro audio: niente musica durante la partita (solo nel trailer in lobby)
export const suonaInGioco = id => (BRANI[id] || BRANI.lobby).gioco !== false;

// numeri "a caso" ma sempre uguali per lo stesso seme
function semeRandom(str) {
  let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

let ctx = null, master = null;
let vol = Number(localStorage.getItem('caciara-musica') ?? .35);
if (!Number.isFinite(vol)) vol = .35;
let attenuazione = 1;
let corrente = null;   // { id, stop() }
const LIVELLO = .22;
const DISSOLVENZA = .45;   // s: brevissima dissolvenza incrociata tra un brano e l'altro (es. cambiando gioco nella vetrina)   // sottofondo: anche al 100% resta bassa rispetto agli effetti

function prepara() {
  ctx = contestoAudio();
  if (!ctx) return false;
  if (!master) {
    master = ctx.createGain(); master.gain.value = 0;
    // un filtro dolce: suona più "ovattata", da sottofondo
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    master.connect(lp).connect(ctx.destination);
  }
  return true;
}
const livello = () => (audioMuto() ? 0 : vol * LIVELLO * attenuazione);
function applicaVolume(t = .4) {
  if (!master) return;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setTargetAtTime(livello(), now, t / 3);
}

// ---------- strumenti ----------
function nota(dest, f, t, dur, { onda = 'triangle', v = .2, att = .01, rel = .12, filtro = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = onda; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + att);
  g.gain.setTargetAtTime(0, t + Math.max(att, dur - rel), rel / 3);
  let n = o;
  if (filtro) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filtro; n = o.connect(fl); }
  n.connect(g).connect(dest);
  o.start(t); o.stop(t + dur + rel + .05);
}
function rumore(dest, t, dur, { v = .15, freq = 8000, tipo = 'highpass' } = {}) {
  const n = Math.ceil(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = tipo; f.frequency.value = freq; g.gain.value = v;
  s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + dur + .02);
}
function cassa(dest, t, v = .55) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .14);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
  o.connect(g).connect(dest); o.start(t); o.stop(t + .25);
}
const rullante = (dest, t, v = .16) => rumore(dest, t, .14, { v, freq: 1800, tipo: 'bandpass' });
const charleston = (dest, t, v = .06) => rumore(dest, t, .04, { v, freq: 7000 });

// ritmi: per ogni sedicesimo (16 per battuta) → [cassa, rullante, charleston]
const RITMI = {
  morbida: i => [i % 8 === 0, i === 4 || i === 12, i % 4 === 2],
  veloce:  i => [i % 4 === 0, i === 4 || i === 12, i % 2 === 0],
  quiz:    i => [i === 0 || i === 6 || i === 8, i === 4 || i === 12, i % 2 === 0],
  funky:   i => [i === 0 || i === 3 || i === 10, i === 4 || i === 12 || i === 15, true],
  misteri: i => [i === 0 || i === 10, i === 12, i % 4 === 2],
  cassa:   i => [i % 4 === 0, i === 4 || i === 12, i % 4 === 2],
};

// ---------- un brano generato ----------
function avviaGenerato(id) {
  const B = BRANI[id] || BRANI.lobby;
  const rnd = semeRandom('caciara:' + id);
  const scala = SCALE[B.scala];
  const grado = (g, ott = 0) => { const k = scala.length, o = Math.floor(g / k); return B.tonica + scala[((g % k) + k) % k] + 12 * (o + ott); };
  // melodia: 2 frasi da 2 battute (A e B) costruite sulle note dell'accordo, poi AABA
  const frase = () => Array.from({ length: 32 }, (_, i) => {
    const forte = i % 4 === 0;
    if (rnd() > (forte ? .9 : B.densita)) return null;
    return { g: Math.floor(rnd() * 5) * (rnd() < .6 ? 2 : 1) % 9, lun: rnd() < .3 ? 2 : 1 };
  });
  const A = frase(), Bf = frase();
  const forma = [A, A, Bf, A];
  const passo = 60 / B.bpm / 4;   // un sedicesimo
  const bus = ctx.createGain(); bus.connect(master);
  bus.gain.setValueAtTime(0, ctx.currentTime); bus.gain.linearRampToValueAtTime(1, ctx.currentTime + DISSOLVENZA);
  let s = 0, prossimo = ctx.currentTime + .08, vivo = true;
  const ritmo = RITMI[B.batt] || RITMI.morbida;
  const giro = () => {
    if (!vivo) return;
    while (prossimo < ctx.currentTime + .25) {
      const i16 = s % 16, batt = Math.floor(s / 16), acc = B.prog[batt % B.prog.length];
      const t = prossimo + (B.swing && s % 2 ? passo * B.swing : 0);
      // batteria
      const [k, r, h] = ritmo(i16);
      if (k) cassa(bus, t, .42);
      if (r) rullante(bus, t, .1);
      if (h) charleston(bus, t, .035);
      // basso: tonica dell'accordo, ottava sotto, sui battiti (e qualche controtempo)
      if (i16 % 4 === 0 || (B.batt === 'funky' && i16 === 10)) nota(bus, hz(grado(acc, -2)), t, passo * 3, { onda: B.basso, v: .2, rel: .08, filtro: 900 });
      // accordo (pad) a inizio battuta, oppure arpeggio a sedicesimi
      if (B.arp) {
        if (i16 % 2 === 0) nota(bus, hz(grado(acc + [0, 2, 4, 7][(i16 / 2) % 4], 0)), t, passo * 1.5, { onda: B.pad, v: .045, rel: .08, filtro: 2600 });
      } else if (i16 === 0) {
        for (const d of [0, 2, 4]) nota(bus, hz(grado(acc + d, 0)), t, passo * 15, { onda: B.pad, v: .035, att: .08, rel: .4, filtro: 1800 });
      }
      // melodia
      const fr = forma[Math.floor(batt / 2) % 4], m = fr[s % 32];
      if (m) nota(bus, hz(grado(acc + m.g, 1)), t, passo * (B.pizz ? .8 : m.lun * 1.8), { onda: B.lead, v: B.lead === 'sine' ? .09 : .055, rel: B.pizz ? .05 : .12, filtro: 3800 });
      s++; prossimo += passo;
    }
  };
  const iv = setInterval(giro, 60); giro();
  return () => {
    vivo = false; clearInterval(iv);
    const t = ctx.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + DISSOLVENZA);
    setTimeout(() => bus.disconnect(), DISSOLVENZA * 1000 + 600);
  };
}
// ---------- un file personalizzato (suoni/musica--<id>.mp3) in loop ----------
function avviaFile(buf, guad = 1) {
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buf; src.loop = true;
  g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(guad, ctx.currentTime + DISSOLVENZA);
  src.connect(g).connect(master); src.start();
  return () => {
    const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + DISSOLVENZA);
    setTimeout(() => { try { src.stop(); } catch (e) {} g.disconnect(); }, DISSOLVENZA * 1000 + 600);
  };
}

let mia = false, voluto = null;   // musica tua al posto di quella del gioco; ultimo brano chiesto
export const musica = {
  get vol() { return vol; },
  get id() { return corrente?.id || null; },
  /** fa partire il brano `id` (lobby o id del gioco) con dissolvenza; null = silenzio */
  suona(id) {
    voluto = id;
    if (mia) id = null;              // c'è la musica di Marco (Apple Music dal telefono): il gioco sta zitto
    if (corrente?.id === id || (!corrente && !id)) return;
    if (!prepara()) return;
    corrente?.stop(); corrente = null;
    if (!id) return;
    const c = suoniCustom.get('musica:' + id);
    corrente = { id, stop: c?.buf ? avviaFile(c.buf, volumeDi('musica:' + id)) : avviaGenerato(id) };
    applicaVolume(.3);   // il volume generale resta: ogni brano sfuma da solo in entrata e in uscita
  },
  ferma() { this.suona(null); },
  /** la musica la mette qualcuno dal suo telefono (Apple Music + AirPlay/casse): quella del gioco si spegne; false = torna */
  get mia() { return mia; },
  impostaMia(on) { mia = !!on; const v = voluto; corrente?.stop(); corrente = null; this.suona(v); },
  /** volume 0..1 (salvato su questa TV) */
  volume(v) {
    vol = Math.max(0, Math.min(1, Number(v) || 0));
    localStorage.setItem('caciara-musica', String(vol));
    if (master) applicaVolume(.3);
  },
  /** abbassa (0..1) per un momento, es. mentre parla un video o c'è la pausa */
  attenua(a = 1) { attenuazione = a; if (master) applicaVolume(.6); },
  /** da chiamare quando cambia il "muto" generale della TV */
  aggiorna() { if (master) applicaVolume(.2); },
};
