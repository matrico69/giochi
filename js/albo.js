// ============================================================
//  albo.js — memoria di CACIARA tra una serata e l'altra
//  Albo d'oro (partite, vittorie, podi, medaglie, record),
//  serate (per la Wrapped) e monete/cosmetici dei giocatori.
//
//  Si salva sul Mac (localStorage 'caciara-albo') e, se in quel
//  browser c'è la chiave GitHub dello studio, anche in albo.json
//  sul repository (così non si perde cambiando browser/computer).
//  Al caricamento vince la copia aggiornata più di recente.
//  I giocatori sono riconosciuti dal loro id (fisso per telefono).
// ============================================================
import * as GH from './github.js';

const CHIAVE = 'caciara-albo';
const FILE = 'albo.json';
const PAUSA_SERATA = 6 * 3600e3;    // oltre 6 ore senza partite = serata nuova

const vuoto = () => ({ v: 1, aggiornato: 0, giocatori: {}, serate: [], record: {} });
let A = vuoto();
let tSalva = null, inSalvataggio = false, daRisalvare = false;

const leggiLocale = () => { try { return JSON.parse(localStorage.getItem(CHIAVE) || 'null'); } catch (e) { return null; } };

export async function caricaAlbo() {
  let loc = leggiLocale(), rem = null;
  try {
    if (GH.token()) rem = await GH.leggiJSON(FILE);
    else rem = await (await fetch(new URL('../' + FILE, import.meta.url), { cache: 'no-store' })).json();
  } catch (e) { rem = null; }
  const ok = x => x && typeof x === 'object' && x.giocatori;
  A = [loc, rem].filter(ok).sort((a, b) => (b.aggiornato || 0) - (a.aggiornato || 0))[0] || vuoto();
  A.giocatori ||= {}; A.serate ||= []; A.record ||= {};
  rimborsaCappelli();
  return A;
}
export const albo = () => A;

export function salvaAlbo() {
  A.aggiornato = Date.now();
  // le serate vecchie si riassumono: tengo il dettaglio delle ultime 30
  if (A.serate.length > 30) A.serate = A.serate.slice(-30);
  try { localStorage.setItem(CHIAVE, JSON.stringify(A)); } catch (e) {}
  clearTimeout(tSalva);
  tSalva = setTimeout(salvaSuGitHub, 4000);
}
async function salvaSuGitHub() {
  if (!GH.token()) return;
  if (inSalvataggio) { daRisalvare = true; return; }
  inSalvataggio = true;
  try { await GH.scrivi(FILE, A, 'Albo d\'oro aggiornato'); }
  catch (e) { console.warn('albo non salvato su GitHub', e); }
  inSalvataggio = false;
  if (daRisalvare) { daRisalvare = false; salvaSuGitHub(); }
}

// ---------- giocatori ----------
export function scheda(p) {
  const g = A.giocatori[p.id] ||= { nome: p.name, avatar: p.avatar, partite: 0, vittorie: 0, podi: 0, ultimi: 0, punti: 0, medaglie: {}, monete: 0, possiede: [], indossa: {}, serie: 0, serieMax: 0 };
  g.nome = p.name || g.nome; if (p.avatar) g.avatar = p.avatar;
  g.medaglie ||= {}; g.possiede ||= []; g.indossa ||= {};
  return g;
}

// ---------- serata ----------
export function serataCorrente(crea = true) {
  const s = A.serate[A.serate.length - 1];
  if (s && Date.now() - (s.ultima || s.inizio) < PAUSA_SERATA && !s.chiusa) return s;
  if (!crea) return null;
  const n = { id: new Date().toISOString().slice(0, 10) + '-' + Math.random().toString(36).slice(2, 6), inizio: Date.now(), ultima: Date.now(), partite: [], emote: {}, emotePreferite: {}, fusioni: [] };
  A.serate.push(n);
  return n;
}
export function chiudiSerata() { const s = serataCorrente(false); if (s) { s.chiusa = true; salvaAlbo(); } return s; }

// monete: partecipazione + piazzamento + medaglie
export const MONETE = { partecipa: 5, posti: [20, 12, 8], medaglia: 5 };

/**
 * Registra una partita finita.
 * classifica: [{ p, punti }] in ordine; medaglie: Map(pid → [{emoji, nome}])
 * ritorna Map(pid → monete guadagnate)
 */
export function registraPartita(meta, classifica, medaglie = new Map()) {
  const s = serataCorrente();
  const righe = classifica.map((r, i) => ({ pid: r.p.id, nome: r.p.name, avatar: r.p.avatar, punti: r.punti, pos: i + 1 }));
  // a pari punti, stessa posizione
  righe.forEach((r, i) => { if (i && r.punti === righe[i - 1].punti) r.pos = righe[i - 1].pos; });
  const med = [];
  for (const [pid, ms] of medaglie) for (const m of ms) med.push({ pid, emoji: m.emoji, nome: m.nome });
  s.partite.push({ id: meta.id, nome: meta.nome, icona: meta.icona, quando: Date.now(), classifica: righe, medaglie: med });
  s.ultima = Date.now();

  const guadagni = new Map();
  const nGiocatori = righe.length;
  for (const r of righe) {
    const p = classifica.find(x => x.p.id === r.pid).p, g = scheda(p);
    g.partite++; g.punti += Math.max(0, r.punti || 0);
    const vince = r.pos === 1 && nGiocatori > 1 && (r.punti || 0) > 0;
    if (vince) { g.vittorie++; g.serie++; g.serieMax = Math.max(g.serieMax, g.serie); } else g.serie = 0;
    if (r.pos <= 3 && nGiocatori > 1) g.podi++;
    if (r.pos === righe[righe.length - 1].pos && nGiocatori > 2 && r.pos > 1) g.ultimi++;
    let m = MONETE.partecipa + (nGiocatori > 1 ? (MONETE.posti[r.pos - 1] || 0) : 0);
    for (const x of med.filter(x => x.pid === r.pid)) { g.medaglie[x.nome] = (g.medaglie[x.nome] || 0) + 1; m += MONETE.medaglia; }
    g.monete += m; guadagni.set(r.pid, m);
    // record: più punti in una partita di questo gioco
    const k = 'punti:' + meta.id, rec = A.record[k];
    if ((r.punti || 0) > 0 && (!rec || r.punti > rec.valore)) A.record[k] = { valore: r.punti, pid: r.pid, nome: r.nome, avatar: r.avatar, gioco: meta.nome, icona: meta.icona, quando: Date.now() };
  }
  s.partite[s.partite.length - 1].monete = Object.fromEntries(guadagni);
  // record: serie di vittorie più lunga
  for (const r of righe) {
    const g = A.giocatori[r.pid], rec = A.record.serie;
    if (g.serieMax > 1 && (!rec || g.serieMax > rec.valore)) A.record.serie = { valore: g.serieMax, pid: r.pid, nome: r.nome, avatar: r.avatar, quando: Date.now() };
  }
  salvaAlbo();
  return guadagni;
}

export function contaEmote(p, id) {
  const s = serataCorrente(); s.ultima = Date.now();
  s.emote[p.id] = (s.emote[p.id] || 0) + 1;
  const pr = s.emotePreferite[p.id] ||= {}; pr[id] = (pr[id] || 0) + 1;
  // nomi e avatar per la Wrapped anche se poi il giocatore esce
  scheda(p);
  clearTimeout(contaEmote._t); contaEmote._t = setTimeout(salvaAlbo, 5000);
}
export function contaFusione(f, lista) {
  const s = serataCorrente();
  s.fusioni.push({ id: f.id, nome: f.nome, emoji: f.emoji, chi: lista.map(x => x.id) });
  salvaAlbo();
}

// ---------- classifiche dell'albo ----------
export function classificaSempre() {
  return Object.entries(A.giocatori).map(([pid, g]) => ({ pid, ...g, nMedaglie: Object.values(g.medaglie || {}).reduce((a, b) => a + b, 0) }))
    .filter(g => g.partite > 0)
    .sort((a, b) => b.vittorie - a.vittorie || b.podi - a.podi || b.nMedaglie - a.nMedaglie || b.punti - a.punti);
}

// ---------- negozio (solo cose estetiche) ----------
// Negozio (dicembre 2026): niente più cappelli (Marco li ha tolti, chi li aveva riceve indietro le monete).
// tipo: cornice (anello attorno al busto) · nome (colore del nome) · mossa (come si muove il busto in lobby) · titolo (scritta sotto il nome)
// css = classe in theme.css (cornice-<css>, nome-<css>, mossa-<css>)
const C = (id, e, nome, prezzo, css) => ({ id: 'f-' + id, tipo: 'cornice', e, nome, prezzo, css: css || id });
const N = (id, e, nome, prezzo) => ({ id: 'n-' + id, tipo: 'nome', e, nome, prezzo, css: id });
const M = (id, e, nome, prezzo) => ({ id: 'm-' + id, tipo: 'mossa', e, nome, prezzo, css: id });
const T = (id, e, nome, prezzo) => ({ id: 't-' + id, tipo: 'titolo', e, nome, prezzo });
export const NEGOZIO = [
  C('bronzo', '🥉', 'Bronzo', 40), C('argento', '🥈', 'Argento', 70), C('oro', '🥇', 'Oro', 100),
  C('foresta', '🌲', 'Foresta', 60), C('oceano', '🌊', 'Oceano', 60), C('menta', '🍃', 'Menta', 50),
  C('ghiaccio', '🧊', 'Ghiaccio', 120), C('fuoco', '🔥', 'Fuoco', 140), C('lava', '🌋', 'Lava', 160),
  C('caramella', '🍬', 'Caramella', 110), C('zebra', '🦓', 'Zebra', 90), C('retro', '👾', 'Retrò 8-bit', 130),
  C('neonrosa', '💗', 'Neon rosa', 150), C('tossico', '☢️', 'Tossico', 150), C('cuori', '💘', 'Batticuore', 170),
  C('arcobaleno', '🌈', 'Arcobaleno', 180), C('galassia', '🌌', 'Galassia', 220), C('glitch', '📺', 'Glitch', 240),
  C('diamante', '💎', 'Diamante', 300),
  N('oro', '✨', 'Nome d\'oro', 80), N('argento', '🪩', 'Nome d\'argento', 60), N('fuoco', '🔥', 'Nome di fuoco', 100),
  N('ghiaccio', '❄️', 'Nome di ghiaccio', 90), N('tramonto', '🌅', 'Tramonto', 90), N('menta', '🌿', 'Menta', 60),
  N('neon', '💗', 'Neon', 120), N('tossico', '🧪', 'Tossico', 120), N('galassia', '🌌', 'Galassia', 150),
  N('arcobaleno', '🌈', 'Arcobaleno che scorre', 200),
  M('galleggia', '🎈', 'Galleggia', 60), M('dondola', '🎵', 'Dondola', 60), M('saltella', '🐰', 'Saltella', 80),
  M('batticuore', '💓', 'Batticuore', 80), M('giravolta', '🌀', 'Giravolta', 120), M('trema', '🥶', 'Tremarella', 90),
  M('ubriaco', '🥴', 'Ubriaco', 100), M('disco', '🕺', 'Disco', 140),
  T('caos', '🌪️', 'Re del Caos', 70), T('cervello', '🧠', 'Il Cervellone', 70), T('sfiga', '🐈‍⬛', 'Gatto Nero', 50),
  T('leggenda', '🐐', 'La Leggenda', 250), T('maranza', '🛵', 'Maranza Ufficiale', 90), T('boomer', '👴', 'Boomer', 40),
  T('campione', '🏆', 'Campione in carica', 150), T('rosicone', '😤', 'Rosicone', 40), T('furbetto', '🦊', 'Il Furbetto', 60),
  T('lento', '🐢', 'Sempre in ritardo', 30), T('pantofolaio', '🛋️', 'Pantofolaio', 40), T('drama', '🎭', 'Drama Queen', 60),
  T('chef', '👨‍🍳', 'Chef stellato', 60), T('nerd', '🤓', 'Nerd di classe', 50), T('dj', '🎧', 'DJ della serata', 70),
  T('bomber', '⚽', 'Bomber', 60), T('influencer', '📸', 'Influencer', 80), T('mistero', '🕵️', 'Uomo del mistero', 70),
  T('pagliaccio', '🤡', 'Pagliaccio di corte', 40), T('principe', '👑', 'Sua Maestà', 200), T('fantasma', '👻', 'Il Fantasma', 50),
  T('dormiglione', '😴', 'Dormiglione', 30), T('fortunato', '🍀', 'Baciato dalla fortuna', 90), T('stratega', '♟️', 'Lo Stratega', 80),
  T('karaoke', '🎤', 'Re del karaoke', 70), T('bugiardo', '🤥', 'Bugiardo seriale', 60), T('detective', '🔎', 'Detective', 60),
  T('pizza', '🍕', 'Pizza Lover', 40), T('vichingo', '🪓', 'Vichingo', 80), T('alieno', '👽', 'Venuto da Marte', 90),
  T('saggio', '🧙', 'Il Saggio', 120), T('gattaro', '🐱', 'Gattaro/a', 40), T('palestrato', '💪', 'Palestrato', 60),
  T('nonno', '🧓', 'Nonno saggio', 50), T('caciarone', '📣', 'Caciarone', 100), T('immortale', '🦄', 'Immortale', 300),
];
// cappelli di prima: rimborsati una volta (prezzi di allora)
const CAPPELLI_VECCHI = { 'c-cappello': 40, 'c-cappellino': 30, 'c-laurea': 80, 'c-elmetto': 45, 'c-cantiere': 35, 'c-fiocco': 40, 'c-albero': 60, 'c-pizza': 90, 'c-papera': 120, 'c-razzo': 160 };
function rimborsaCappelli() {
  let cambiato = false;
  for (const g of Object.values(A.giocatori)) {
    const vecchi = (g.possiede || []).filter(id => id in CAPPELLI_VECCHI);
    if (!vecchi.length && !g.indossa?.cappello) continue;
    g.monete = (g.monete || 0) + vecchi.reduce((t, id) => t + CAPPELLI_VECCHI[id], 0);
    g.possiede = g.possiede.filter(id => !(id in CAPPELLI_VECCHI));
    if (g.indossa) delete g.indossa.cappello;
    cambiato = true;
  }
  if (cambiato) salvaAlbo();
}
export const oggetto = id => NEGOZIO.find(o => o.id === id);

export function compra(p, id) {
  const o = oggetto(id), g = scheda(p);
  if (!o) return { ok: false, msg: 'Oggetto sconosciuto' };
  if (g.possiede.includes(id)) return indossa(p, id);
  if (g.monete < o.prezzo) return { ok: false, msg: `Ti mancano ${o.prezzo - g.monete} 🪙` };
  g.monete -= o.prezzo; g.possiede.push(id); g.indossa[o.tipo] = id;
  salvaAlbo();
  return { ok: true, msg: `${o.e} ${o.nome} comprato!` };
}
export function indossa(p, id) {
  const o = oggetto(id), g = scheda(p);
  if (!o || !g.possiede.includes(id)) return { ok: false, msg: 'Non ce l\'hai' };
  if (g.indossa[o.tipo] === id) delete g.indossa[o.tipo]; else g.indossa[o.tipo] = id;
  salvaAlbo();
  return { ok: true, msg: g.indossa[o.tipo] ? `${o.e} indossato` : `${o.e} tolto` };
}
// look da mostrare sulla TV: { cornice: 'oro', nome: 'fuoco', mossa: 'dondola', titolo: '🌪️ Re del Caos' }
export function look(pid) {
  const g = A.giocatori[pid]; if (!g) return {};
  const i = g.indossa || {}, l = {};
  for (const t of ['cornice', 'nome', 'mossa']) if (i[t]) { const c = oggetto(i[t])?.css; if (c) l[t] = c; }
  if (i.titolo) { const o = oggetto(i.titolo); if (o) l.titolo = `${o.e} ${o.nome}`; }
  return l;
}
// classi da mettere sulla riga del giocatore (lobby .pl, barra .sb)
export const classiLook = l => ['cornice', 'nome', 'mossa'].filter(t => l[t]).map(t => `${t}-${l[t]}`).join(' ');
export function portafoglio(pid) {
  const g = A.giocatori[pid] || { monete: 0, possiede: [], indossa: {} };
  return { monete: g.monete || 0, possiede: g.possiede || [], indossa: g.indossa || {}, negozio: NEGOZIO };
}

// ---------- 🔑 PIN personale (dicembre 2026) ----------
// Il PIN (4 cifre) fa ritrovare monete, look e storico su un telefono nuovo: il telefono sceglie la sua faccia
// dalla lista e mette il PIN, la TV controlla e gli ridà il suo pid. Nell'albo c'è solo l'hash (PBKDF2, sale = pid),
// mai il PIN in chiaro (albo.json è nel repo).
async function hashPin(pid, pin) {
  const t = new TextEncoder();
  try {
    const k = await crypto.subtle.importKey('raw', t.encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
    const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('caciara:' + pid), iterations: 60000 }, k, 256);
    return 'p1:' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (e) {   // senza WebCrypto (pagina non sicura): hash semplice
    let h = 2166136261; for (const c of `caciara:${pid}:${pin}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return 'p0:' + (h >>> 0).toString(16);
  }
}
export const haPin = pid => !!A.giocatori[pid]?.pin;
export async function impostaPin(p, pin) { const g = scheda(p); g.pin = await hashPin(p.id, pin); salvaAlbo(); }
export async function controllaPin(pid, pin) { const g = A.giocatori[pid]; return !!g?.pin && g.pin === await hashPin(pid, pin); }
export function azzeraPin(pid) { const g = A.giocatori[pid]; if (g?.pin) { delete g.pin; salvaAlbo(); } }
// chi si può "riprendere" da un telefono nuovo: profili con PIN, tranne quelli già in gioco
export function profiliConPin(esclusi = new Set()) {
  return Object.entries(A.giocatori).filter(([pid, g]) => g.pin && !esclusi.has(pid))
    .sort((a, b) => (b[1].partite || 0) - (a[1].partite || 0)).slice(0, 40)
    .map(([pid, g]) => ({ pid, nome: g.nome, avatar: g.avatar, monete: g.monete || 0 }));
}
