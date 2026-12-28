// ============================================================
//  albo.js — memoria di CACIARA tra una serata e l'altra
//  Albo d'oro (partite, vittorie, podi, medaglie, record),
//  serate (per la Wrapped) e monete/cosmetici dei giocatori.
//
//  Si salva sul Mac (localStorage 'caciara-albo') e, se in quel
//  browser c'è la chiave GitHub dello studio, anche in albo.json
//  sul repository (così non si perde cambiando browser/computer).
//  Al caricamento vince la copia aggiornata più di recente.
//  I giocatori sono salvati col loro NICKNAME (chiave = nome in minuscolo, senza accenti):
//  stesso nome = stessa persona. Ogni voce ricorda i telefoni che ha usato (`telefoni`: pid)
//  e `pid` = il telefono "principale" (sale del PIN). Chi ha il PIN protegge il suo nome.
// ============================================================
import * as GH from './github.js';

const CHIAVE = 'caciara-albo';
const FILE = 'albo.json';
const PAUSA_SERATA = 6 * 3600e3;    // oltre 6 ore senza partite = serata nuova

const vuoto = () => ({ v: 2, aggiornato: 0, giocatori: {}, serate: [], record: {} });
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
  migraNickname();
  rimborsaRitirati();
  return A;
}

// ---------- chiavi = nickname ----------
export const chiaveNome = nome => (String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\s+/g, ' ').trim().slice(0, 24)) || 'giocatore';
let IDX = new Map();   // pid del telefono → chiave
function indicizza() {
  IDX = new Map();
  for (const [k, g] of Object.entries(A.giocatori)) for (const t of g.telefoni || []) IDX.set(t, k);
}
// x = chiave (nickname) o pid di un telefono
export const chiaveDi = x => (x in A.giocatori ? x : IDX.get(x)) || null;
export const voce = x => { if (LAB.has(x)) return LAB.get(x); const k = chiaveDi(x); return k ? A.giocatori[k] : null; };
// 🧪 giocatori del laboratorio (robot, MARCO🧪): voce solo in memoria, MAI nell'albo (restano nel laboratorio)
const LAB = new Map();
function unisci(a, b) {   // b dentro a
  for (const n of ['partite', 'vittorie', 'podi', 'ultimi', 'punti', 'monete']) a[n] = (a[n] || 0) + (b[n] || 0);
  a.serieMax = Math.max(a.serieMax || 0, b.serieMax || 0);
  a.medaglie ||= {}; for (const [m, n] of Object.entries(b.medaglie || {})) a.medaglie[m] = (a.medaglie[m] || 0) + n;
  a.possiede = [...new Set([...(a.possiede || []), ...(b.possiede || [])])];
  a.indossa = { ...(b.indossa || {}), ...(a.indossa || {}) };
  a.telefoni = [...new Set([...(a.telefoni || []), ...(b.telefoni || [])])];
  if (!a.pin && b.pin) { a.pin = b.pin; a.pid = b.pid; }
}
// albo vecchio (chiavi = pid del telefono) → chiavi = nickname, doppioni uniti
function migraNickname() {
  if ((A.v || 1) < 2) {
    const nuovi = {};
    // prima chi ha più partite: il suo telefono resta il principale
    for (const [pid, g] of Object.entries(A.giocatori).sort((a, b) => (b[1].partite || 0) - (a[1].partite || 0))) {
      g.telefoni ||= [pid]; g.pid ||= pid;
      const k = chiaveNome(g.nome);
      if (nuovi[k]) unisci(nuovi[k], g); else nuovi[k] = g;
    }
    A.giocatori = nuovi; A.v = 2;
    indicizza(); salvaAlbo();
  } else indicizza();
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
const nuovaVoce = p => ({ nome: p.name, avatar: p.avatar, pid: p.id, telefoni: [p.id], partite: 0, vittorie: 0, podi: 0, ultimi: 0, punti: 0, medaglie: {}, monete: 0, possiede: [], indossa: {}, serie: 0, serieMax: 0 });
// voce dell'albo di un giocatore (p = {id, name, avatar}); la crea se serve
export function scheda(p) {
  if (p.lab) {
    let g = LAB.get(p.id); if (!g) { g = nuovaVoce(p); LAB.set(p.id, g); }
    g.nome = p.name || g.nome; if (p.avatar) g.avatar = p.avatar;
    return g;
  }
  let k = chiaveDi(p.id);
  const kn = chiaveNome(p.name);
  if (!k) {
    const g0 = A.giocatori[kn];
    if (g0 && !g0.pin) { k = kn; g0.telefoni = [...new Set([...(g0.telefoni || []), p.id])]; g0.pid ||= p.id; }   // stesso nome, niente PIN: è lui
    else if (!g0) { k = kn; A.giocatori[k] = nuovaVoce(p); }
    else { let n = 2; while (A.giocatori[`${kn} ${n}`]) n++; k = `${kn} ${n}`; A.giocatori[k] = nuovaVoce(p); }   // nome protetto da un altro
    IDX.set(p.id, k);
  } else if (p.name && kn !== k && !A.giocatori[kn] && !/ \d+$/.test(k)) {
    // ha cambiato nome e quel nome è libero: la voce si sposta sotto il nome nuovo
    A.giocatori[kn] = A.giocatori[k]; delete A.giocatori[k]; k = kn; indicizza();
  }
  const g = A.giocatori[k];
  g.nome = p.name || g.nome; if (p.avatar) g.avatar = p.avatar;
  g.medaglie ||= {}; g.possiede ||= []; g.indossa ||= {}; g.telefoni ||= [p.id]; g.pid ||= p.id;
  return g;
}
// il nome che vuole usare questo telefono è già di qualcuno col PIN? → {id: chiave, nome, avatar}
export function nomeProtetto(pid, nome) {
  if (chiaveDi(pid)) return null;
  const k = chiaveNome(nome), g = A.giocatori[k];
  return g?.pin ? { id: k, nome: g.nome, avatar: g.avatar } : null;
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
  const soloLab = classifica.every(r => r.p.lab);   // partita del laboratorio coi soli robot: monete sì (in memoria), serata/record no
  const s = soloLab ? { partite: [] } : serataCorrente();
  const righe = classifica.map((r, i) => ({ pid: r.p.id, nome: r.p.name, avatar: r.p.avatar, punti: r.punti, pos: i + 1, lab: !!r.p.lab }));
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
    if (vince) { g.vittorie++; g.serie++; g.serieMax = Math.max(g.serieMax, g.serie); (g.vintePer ||= {})[meta.id] = (g.vintePer[meta.id] || 0) + 1; } else g.serie = 0;
    if (r.pos <= 3 && nGiocatori > 1) g.podi++;
    if (r.pos === righe[righe.length - 1].pos && nGiocatori > 2 && r.pos > 1) g.ultimi++;
    let m = MONETE.partecipa + (nGiocatori > 1 ? (MONETE.posti[r.pos - 1] || 0) : 0);
    for (const x of med.filter(x => x.pid === r.pid)) { g.medaglie[x.nome] = (g.medaglie[x.nome] || 0) + 1; m += MONETE.medaglia; }
    g.monete += m; guadagni.set(r.pid, m);
    // record: più punti in una partita di questo gioco
    const k = 'punti:' + meta.id, rec = A.record[k];
    if (!r.lab && (r.punti || 0) > 0 && (!rec || r.punti > rec.valore)) A.record[k] = { valore: r.punti, pid: r.pid, nome: r.nome, avatar: r.avatar, gioco: meta.nome, icona: meta.icona, quando: Date.now() };
  }
  s.partite[s.partite.length - 1].monete = Object.fromEntries(guadagni);
  // 🎯 imprese sbloccate da questa partita (pid → oggetti)
  guadagni.imprese = new Map();
  for (const r of righe) { const g = voce(r.pid); if (!g) continue; const n = controllaImprese(g); if (n.length) guadagni.imprese.set(r.pid, n); }
  // record: serie di vittorie più lunga
  for (const r of righe) {
    const g = voce(r.pid), rec = A.record.serie;
    if (!g || r.lab) continue;
    if (g.serieMax > 1 && (!rec || g.serieMax > rec.valore)) A.record.serie = { valore: g.serieMax, pid: r.pid, nome: r.nome, avatar: r.avatar, quando: Date.now() };
  }
  salvaAlbo();
  return guadagni;
}

export function contaEmote(p, id) {
  if (p.lab) return;
  const s = serataCorrente(); s.ultima = Date.now();
  s.emote[p.id] = (s.emote[p.id] || 0) + 1;
  { const g = scheda(p); g.emoteTot = (g.emoteTot || 0) + 1; const n = controllaImprese(g); if (n.length) contaEmote.sbloccati?.(p, n); }
  const pr = s.emotePreferite[p.id] ||= {}; pr[id] = (pr[id] || 0) + 1;
  // nomi e avatar per la Wrapped anche se poi il giocatore esce
  scheda(p);
  clearTimeout(contaEmote._t); contaEmote._t = setTimeout(salvaAlbo, 5000);
}
export function contaFusione(f, lista) {
  if (lista.every(x => x.lab)) return;
  const s = serataCorrente();
  s.fusioni.push({ id: f.id, nome: f.nome, emoji: f.emoji, chi: lista.map(x => x.id) });
  salvaAlbo();
}

// ---------- classifiche dell'albo ----------
export function classificaSempre() {
  return Object.entries(A.giocatori).map(([k, g]) => ({ ...g, pid: k, nMedaglie: Object.values(g.medaglie || {}).reduce((a, b) => a + b, 0) }))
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
// titoli: al massimo 2 parole corte, devono stare in 96 px nella lobby piena (12 giocatori)
const T = (id, e, nome, prezzo) => ({ id: 't-' + id, tipo: 'titolo', e, nome, prezzo });
const P = (id, e, nome, prezzo) => ({ id: 'p-' + id, tipo: 'podio', e, nome, prezzo, css: id });   // sfondo del tuo gradino sul podio
const TT = (id, e, nome, prezzo) => ({ id: 'h-' + id, tipo: 'tema', e, nome, prezzo, css: id });   // tema del TUO telefono
// 🐾 animale da compagnia: sta accanto al tuo personaggio sulla TV (anim: salta | vola | nuota | fluttua)
const AN = (id, e, nome, prezzo, anim = 'salta') => ({ id: 'a-' + id, tipo: 'animale', e, nome, prezzo, anim });
const SC = (id, e, nome, prezzo, scatola) => ({ id: 's-' + id, tipo: 'scatola', e, nome, prezzo, scatola });   // 🎁 si "consuma": dentro c'è un oggetto a caso
export const NEGOZIO = [
  C('bronzo', '🥉', 'Bronzo', 40), C('argento', '🥈', 'Argento', 50), C('oro', '🥇', 'Oro', 60),
  C('foresta', '🌲', 'Foresta', 110), C('oceano', '🌊', 'Oceano', 110), C('menta', '🍃', 'Menta', 100),
  C('ghiaccio', '🧊', 'Ghiaccio', 180), C('fuoco', '🔥', 'Fuoco', 180), C('lava', '🌋', 'Lava', 60),
  C('caramella', '🍬', 'Caramella', 50), C('zebra', '🦓', 'Zebra', 50), C('retro', '👾', 'Retrò 8-bit', 180),
  C('neonrosa', '💗', 'Neon rosa', 70), C('tossico', '☢️', 'Tossico', 180), C('cuori', '💘', 'Batticuore', 120),
  C('arcobaleno', '🌈', 'Arcobaleno', 70), { ...C('galassia', '🌌', 'Galassia', 0), raro: true }, C('glitch', '📺', 'Glitch', 70),
  C('diamante', '💎', 'Diamante', 300),
  N('oro', '✨', 'Nome d\'oro', 60), N('argento', '🪩', 'Nome d\'argento', 50), N('fuoco', '🔥', 'Nome di fuoco', 70),
  N('ghiaccio', '❄️', 'Nome di ghiaccio', 50), N('tramonto', '🌅', 'Tramonto', 50), N('menta', '🌿', 'Menta', 100),
  N('neon', '💗', 'Neon', 70), N('tossico', '🧪', 'Tossico', 70), N('galassia', '🌌', 'Galassia', 70),
  N('arcobaleno', '🌈', 'Arcobaleno che scorre', 200),
  M('galleggia', '🎈', 'Galleggia', 60), M('dondola', '🎵', 'Dondola', 60), M('saltella', '🐰', 'Saltella', 80),
  M('batticuore', '💓', 'Batticuore', 80), M('giravolta', '🌀', 'Giravolta', 120), M('trema', '🥶', 'Tremarella', 90),
  M('ubriaco', '🥴', 'Ubriaco', 100), M('disco', '🕺', 'Disco', 140),
  T('caos', '🌪️', 'Re del Caos', 70), T('cervello', '🧠', 'Cervellone', 70), T('sfiga', '🐈‍⬛', 'Gatto Nero', 50),
  T('leggenda', '🐐', 'Leggenda', 250), T('maranza', '🛵', 'Maranza', 90), T('boomer', '👴', 'Boomer', 40),
  T('campione', '🏆', 'Campione', 150), T('rosicone', '😤', 'Rosicone', 40), T('furbetto', '🦊', 'Il Furbetto', 60),
  T('lento', '🐢', 'Ritardatario', 30), T('pantofolaio', '🛋️', 'Pantofolaio', 40), T('drama', '🎭', 'Drama', 60),
  T('chef', '👨‍🍳', 'Chef', 60), T('nerd', '🤓', 'Nerd', 50), T('dj', '🎧', 'DJ', 70),
  T('bomber', '⚽', 'Bomber', 60), T('influencer', '📸', 'Influencer', 80), T('mistero', '🕵️', 'Misterioso', 70),
  T('pagliaccio', '🤡', 'Pagliaccio', 40), T('principe', '👑', 'Sua Maestà', 200), T('fantasma', '👻', 'Il Fantasma', 50),
  T('dormiglione', '😴', 'Dormiglione', 30), T('fortunato', '🍀', 'Fortunato', 90), T('stratega', '♟️', 'Stratega', 80),
  T('karaoke', '🎤', 'Ugola d\'oro', 70), T('bugiardo', '🤥', 'Bugiardo', 60), T('detective', '🔎', 'Detective', 60),
  T('pizza', '🍕', 'Pizza Lover', 40), T('vichingo', '🪓', 'Vichingo', 80), T('alieno', '👽', 'Marziano', 90),
  // 👑 esclusivi del CREATORE (solo estetica, gratis, visibili solo a lui)
  { ...C('creatore', '👑', 'Creatore', 0), solo: true }, { ...N('creatore', '🌟', 'Nome olografico', 0), solo: true },
  { ...M('trono', '🛸', 'Levitazione', 0), solo: true }, { ...T('creatore', '🧪', 'Il Creatore', 0), solo: true },
  T('saggio', '🧙', 'Il Saggio', 120), T('gattaro', '🐱', 'Gattaro/a', 40), T('palestrato', '💪', 'Palestrato', 60),
  T('nonno', '🧓', 'Nonno', 50), T('caciarone', '📣', 'Caciarone', 100), T('immortale', '🦄', 'Immortale', 300),
  // nuovi (dicembre 2026)
  C('sakura', '🌸', 'Sakura', 120), C('tramonto', '🌅', 'Tramonto', 50), C('pizza', '🍕', 'Margherita', 180), C('mimetica', '🪖', 'Mimetica', 40),
  C('orosa', '🌷', 'Oro rosa', 60), C('vapor', '📼', 'Vaporwave', 70), C('aurora', '🌠', 'Aurora boreale', 70), C('stellata', '✨', 'Notte stellata', 180),
  C('radar', '📡', 'Radar', 60), C('ape', '🐝', 'Ape operosa', 120),
  N('orosa', '🌷', 'Oro rosa', 60), N('oceano', '🌊', 'Oceano', 100), N('lava', '🌋', 'Lava', 60), N('vapor', '📼', 'Vaporwave', 60),
  N('aurora', '🌠', 'Aurora', 130), N('glitch', '📺', 'Glitch', 180),
  M('rimbalzo', '🏀', 'Rimbalzo', 90), M('pendolo', '🕰️', 'Pendolo', 70), M('gelatina', '🍮', 'Gelatina', 110), M('headbang', '🤘', 'Headbang', 120),
  M('fantasma', '👻', 'Fantasmino', 130), M('elicottero', '🚁', 'Elicottero', 160),
  T('pigiama', '🩳', 'In pigiama', 40), T('vip', '🎟️', 'VIP', 120), T('genio', '💡', 'Genio', 80), T('sirena', '🧜', 'Sirena', 70),
  T('robot', '🤖', 'Mezzo robot', 70), T('tifoso', '📢', 'Ultrà', 60), T('mago', '🪄', 'Il Mago', 90), T('pirata', '🏴‍☠️', 'Pirata', 70),
  T('cowboy', '🤠', 'Sceriffo', 70), T('panda', '🐼', 'Panda', 40), T('squalo', '🦈', 'Lo Squalo', 110), T('poeta', '🪶', 'Poeta', 60),
  T('ninja', '🥷', 'Ninja', 90), T('scienziato', '🔬', 'Scienziato', 80), T('re-pizza', '🍝', 'Carbonara', 50),
  T('zombie', '🧟', 'Zombie', 40), T('leone', '🦁', 'Leone', 100), T('diva', '💅', 'La Diva', 90),
  // 🏆 sfondi del podio
  P('oro', '🥇', 'Podio d\'oro', 140), P('neve', '❄️', 'Neve', 120), P('cuori', '💘', 'Cuoricini', 120), P('pixel', '👾', 'Pixel', 180),
  P('fiamme', '🔥', 'Fiamme', 200), P('arcobaleno', '🌈', 'Arcobaleno', 180), P('spazio', '🚀', 'Spazio', 200), P('fulmini', '⚡', 'Fulmini', 220),
  // 🎁 scatole a sorpresa: un oggetto che non hai, a volte RARO (i rari si trovano solo qui)
  SC('base', '🎁', 'Scatola a sorpresa', 60, { max: 140, raro: .07 }), SC('oro', '🌟', 'Scatola d\'oro', 150, { max: 1e9, raro: .3 }),
  // 💎 rari: solo nelle scatole
  { ...C('unicorno', '🦄', 'Unicorno', 0), raro: true }, { ...N('fantasma', '👻', 'Nome fantasma', 0), raro: true },
  { ...M('moonwalk', '🌙', 'Moonwalk', 0), raro: true }, { ...T('fortunello', '🍀', 'Fortunello', 0), raro: true },
  { ...P('diamanti', '💎', 'Pioggia di diamanti', 0), raro: true },
  // 🏆 premi delle collezioni: arrivano da soli quando completi la collezione
  { ...C('elementi', '🌀', 'Quattro elementi', 0), premio: 'elementi' }, { ...T('collezionista', '🏅', 'Metallaro', 0), premio: 'metalli' },
  { ...M('breakdance', '🤸', 'Breakdance', 0), premio: 'ballerino' }, { ...N('prisma', '🔮', 'Prisma', 0), premio: 'colori' },
  { ...T('millefacce', '🎭', 'Mille facce', 0), premio: 'facce' }, { ...P('leggenda', '🏛️', 'Podio leggendario', 0), premio: 'podi' },
  { ...C('macedonia', '🍧', 'Macedonia', 0), premio: 'frutta' }, { ...N('gioielliere', '💍', 'Nome del gioielliere', 0), premio: 'gemme' }, { ...M('giungla', '🦍', 'Re della giungla', 0), premio: 'zoo' },
  { ...TT('frullato', '🥤', 'Frullato', 0), premio: 'frullati' }, { ...P('pasticceria', '🎂', 'Podio pasticceria', 0), premio: 'dolci' }, { ...T('tuttofare', '🧰', 'Tuttofare', 0), premio: 'mestieri' },
  // 📱 temi del telefono (si vedono solo sul tuo telefono)
  TT('pesca', '🍑', 'Pesca', 60), TT('menta', '🌿', 'Menta', 60), TT('cielo', '☁️', 'Cielo', 60), TT('lavanda', '💜', 'Lavanda', 70),
  TT('limone', '🍋', 'Limone', 70), TT('anguria', '🍉', 'Anguria', 80), TT('bubblegum', '🍬', 'Bubblegum', 80), TT('spiaggia', '🏖️', 'Spiaggia', 90),
  TT('neve', '❄️', 'Neve', 90), TT('sakura', '🌸', 'Sakura', 100), TT('quadretti', '🧺', 'Picnic', 100), TT('cuori', '💕', 'Cuoricini', 110),
  TT('stelline', '⭐', 'Stelline', 110), TT('onde', '🌊', 'Onde', 120), TT('pixel', '👾', 'Pixel', 130), TT('pois', '🔴', 'Pois', 120),
  TT('oro', '✨', 'Oro', 180), TT('arcobaleno', '🌈', 'Arcobaleno', 200),
  // 🌙 temi scuri (css/temi.css + js/tema.js); gli ultimi cinque sono del creatore
  ...[['nero', '🖤', 'Nero', 100], ['notte', '🌙', 'Notte', 110], ['rossoscuro', '🍷', 'Rosso scuro', 110], ['lucciole', '🌿', 'Lucciole', 120], ['abissi', '🐙', 'Abissi', 130], ['brace', '🌋', 'Brace', 130], ['pipistrelli', '🦇', 'Pipistrelli', 140], ['neon', '🕹️', 'Neon', 170], ['galassia', '🌌', 'Galassia', 190]].map(x => ({ ...TT(...x), scuro: true })),
  ...[['oronero', '⚜️', 'Oro nero'], ['matrice', '💻', 'Matrice'], ['boreale', '🌠', 'Aurora boreale'], ['notteregale', '👑', 'Notte regale'], ['scuderia', '🏎️', 'Scuderia']].map(x => ({ ...TT(...x, 0), scuro: true, solo: true })),
  // 🎭 set a tema: se indossi TUTTI e 4 i pezzi, sulla TV brilli e il titolo diventa d'oro
  C('corsaro', '🏴‍☠️', 'Corsaro', 180), N('corsaro', '🦜', 'Nome corsaro', 120), M('corsaro', '⚓', 'Mare mosso', 90), T('corsaro', '☠️', 'Corsaro', 80),
  C('astronauta', '🚀', 'Astronauta', 180), N('astronauta', '🪐', 'Nome stellare', 120), M('astronauta', '🧑‍🚀', 'Gravità zero', 90), T('astronauta', '🛰️', 'Cadetto', 80),
  C('vampiro', '🦇', 'Vampiro', 180), N('vampiro', '🩸', 'Nome del conte', 120), M('vampiro', '🦇', 'Svolazzo', 90), T('vampiro', '🧛', 'Dracula', 80),
  C('eroe', '🦸', 'Supereroe', 180), N('eroe', '💥', 'Nome eroico', 180), M('eroe', '💪', 'Volo eroico', 90), T('eroe', '🦸', 'Eroe', 80),
  // 🎯 imprese: si sbloccano da sole giocando (`impresa: '<id>'`, non si comprano)
  { ...T('veterano', '🎖️', 'Veterano', 0), impresa: 'partite10' }, { ...C('veterano', '🎖️', 'Veterano', 0), impresa: 'partite50' },
  { ...N('campione', '🏆', 'Nome del campione', 0), impresa: 'vittorie10' }, { ...P('campione', '👑', 'Podio del campione', 0), impresa: 'vittorie30' },
  { ...M('inarrestabile', '🔥', 'Inarrestabile', 0), impresa: 'serie3' }, { ...TT('trofei', '🏆', 'Sala dei trofei', 0), impresa: 'podi20' },
  { ...T('medagliere', '🏅', 'Medagliere', 0), impresa: 'medaglie10' }, { ...C('acciaio', '✂️', 'Acciaio', 0), impresa: 'bomba' },
  { ...T('capitano', '🧑‍🚀', 'Capitano', 0), impresa: 'fuga' }, { ...T('enciclopedia', '📚', 'Enciclopedia', 0), impresa: 'quiz5' },
  { ...M('chiacchierone', '🗣️', 'Chiacchierone', 0), impresa: 'emote100' }, { ...T('cucchiaio', '🥄', 'Cucchiaio', 0), impresa: 'ultimi10' },
  { ...TT('festaiolo', '🎉', 'Festaiolo', 0), impresa: 'serate5' }, { ...N('collezionista', '🗄️', 'Nome del collezionista', 0), impresa: 'collezioni3' },
  // 🛍️ terza ondata per tutti (dicembre 2026)
  C('tigre', '🐯', 'Tigre', 130), C('caffe', '☕', 'Caffè', 100), C('nuvola', '☁️', 'Nuvoletta', 100), C('tropicale', '🌴', 'Tropicale', 180),
  C('rubino', '❤️', 'Rubino', 180), C('smeraldo', '💚', 'Smeraldo', 180), C('zaffiro', '💙', 'Zaffiro', 180), C('pavone', '🦚', 'Pavone', 200),
  N('rubino', '❤️', 'Nome rubino', 180), N('smeraldo', '💚', 'Nome smeraldo', 180), N('zaffiro', '💙', 'Nome zaffiro', 180), N('caramello', '🍮', 'Caramello', 100),
  N('pistacchio', '🌰', 'Pistacchio', 100), N('tigre', '🐯', 'Tigrato', 120), N('bubble', '🫧', 'Bubblegum', 50), N('notte', '🌙', 'Notte stellata', 120),
  M('robot', '🤖', 'Robot', 100), M('yoga', '🧘', 'Yoga', 70), M('twist', '🕺', 'Twist', 110), M('molla', '🪀', 'Molla', 90), M('ninja', '🥷', 'Scatto ninja', 130), M('saluto', '👋', 'Saluto', 50),
  T('rapper', '🎤', 'Rapper', 70), T('sushi', '🍣', 'Sushi lover', 50), T('gamer', '🎮', 'Gamer', 60),
  T('filosofo', '🤔', 'Filosofo', 60), T('ballerino', '💃', 'Ballerino', 80), T('spia', '🕵️', 'Spia', 90),
  T('astrologo', '🔮', 'Astrologo', 70), T('bradipo', '🦥', 'Bradipo', 40), T('unicorno', '🦄', 'Unicorno', 150),
  P('cioccolato', '🍫', 'Podio di cioccolato', 120), P('prato', '🌱', 'Podio prato', 100), P('oceano', '🌊', 'Podio oceano', 180), P('caramelle', '🍬', 'Podio caramelle', 140), P('notte', '🌙', 'Podio notturno', 200),
  TT('ciliegia', '🍒', 'Ciliegia', 80), TT('cotone', '🍭', 'Zucchero filato', 100), TT('ortensia', '💐', 'Ortensia', 90), TT('bosco', '🌲', 'Bosco', 90),
  // 🛍️ quarta ondata per tutti (dicembre 2026)
  C('limone', '🍋', 'Limonata', 100), C('mirtillo', '🫐', 'Mirtillo', 110), C('fragola', '🍓', 'Fragola', 110), C('anguria', '🍉', 'Anguria', 110),
  C('cocco', '🥥', 'Cocco', 110), C('lavanda', '💜', 'Lavanda', 110), C('pesca', '🍑', 'Pesca', 50), C('notte', '🌙', 'Mezzanotte', 60),
  C('alba', '🌅', 'Alba', 120), C('vulcano', '🌋', 'Vulcano', 180), C('tempesta', '⛈️', 'Tempesta', 200), C('arcobaleno2', '🌈', 'Arcobaleno pastello', 200),
  C('neve', '☃️', 'Pupazzo di neve', 180), C('pirata2', '🦜', 'Pappagallo', 200), C('cyber', '🤖', 'Cyberpunk', 220), C('vinile', '💿', 'Vinile', 220),
  C('foglie', '🍂', 'Autunno', 100), C('perla', '🦪', 'Perla', 110), C('oro-rosso', '🧧', 'Fortuna', 180), C('meduse', '🐙', 'Abisso', 220),
  N('limone', '🍋', 'Nome limone', 100), N('mirtillo', '🫐', 'Nome mirtillo', 100), N('fragola', '🍓', 'Nome fragola', 120), N('lavanda', '💜', 'Nome lavanda', 100),
  N('pesca', '🍑', 'Nome pesca', 50), N('alba', '🌅', 'Nome alba', 50), N('cyber', '🤖', 'Nome cyberpunk', 180),
  N('perla', '🦪', 'Nome perla', 130), N('abisso', '🐙', 'Nome abisso', 70), N('fortuna', '🧧', 'Nome fortuna', 60),
  N('pastello', '🌈', 'Nome pastello', 60), N('cioccolato', '🍫', 'Nome cioccolato', 100), N('pop', '🍿', 'Nome pop art', 200),
  M('altalena', '🎠', 'Altalena', 70), M('sbadiglio', '🥱', 'Sbadiglio', 50), M('pinguino', '🐧', 'Passo pinguino', 90), M('canguro', '🦘', 'Canguro', 110),
  M('rap', '🎤', 'Rapper', 100), M('timido', '🙈', 'Timido', 60), M('mago', '🪄', 'Abracadabra', 130),
  M('nuoto', '🏊', 'Nuotata', 90), M('zombi', '🧟', 'Zombi', 80), M('farfalla', '🦋', 'Farfalla', 110), M('trottola', '🌀', 'Trottola', 150),
  T('tiktoker', '🤳', 'TikToker', 50),
  T('rockstar', '🎸', 'Rockstar', 90), T('poeta2', '✒️', 'Poeta social', 50),
  T('pizzaiolo', '🍕', 'Pizzaiolo', 60), T('sindaco', '🎖️', 'Sindaco', 90),
  T('lupo', '🐺', 'Lupo', 70), T('pilota', '🏎️', 'Pilota F1', 110),
  T('astronomo', '🔭', 'Astronomo', 70), T('chef3', '🥐', 'Cornetto', 40), T('golosone', '🍩', 'Golosone', 40),
  T('fotografo', '📷', 'Fotografo', 60), T('regista', '🎬', 'Regista', 90), T('pittore', '🎨', 'Picasso', 60), T('tennista', '🎾', 'Tennista', 60),
  T('cavaliere', '🛡️', 'Cavaliere', 100), T('principessa', '👸', 'Principessa', 100), T('capoclan', '🪓', 'Capo clan', 90), T('drago', '🐲', 'Domadraghi', 140),
  T('gelato', '🍦', 'Gelataio', 40), T('ufo', '🛸', 'Rapito', 80),
  T('torta', '🎂', 'Festeggiato', 50), T('tesoro', '💎', 'Cercatesori', 120), T('ombra', '🌑', 'L\'Ombra', 110),
  T('re-quiz', '🧠', 'Re del quiz', 100), T('bara', '⚰️', 'Cotto', 40), T('topo', '🐭', 'Secchione', 50), T('bebe', '🍼', 'Il piccolo', 30),
  P('limone', '🍋', 'Podio limonata', 100), P('fragola', '🍓', 'Podio fragola', 100), P('anguria', '🍉', 'Podio anguria', 120),
  P('ghiaccio', '🧊', 'Podio di ghiaccio', 180), P('pastello', '🌈', 'Podio pastello', 140), P('cyber', '🤖', 'Podio cyberpunk', 220), P('vinile', '💿', 'Podio vinile', 140),
  P('mare', '🏖️', 'Podio spiaggia', 140), P('fortuna', '🧧', 'Podio fortuna', 220), TT('cocco', '🥥', 'Cocco', 60), TT('mirtillo', '🫐', 'Mirtillo', 70),
  TT('fragola', '🍓', 'Fragola', 70), TT('mare', '🐚', 'Conchiglie', 80), TT('autunno', '🍂', 'Autunno', 80),
  TT('righe', '🍬', 'Caramelle a righe', 80), TT('lime', '🍈', 'Lime', 60), TT('gelato', '🍦', 'Gelato', 90),
  // 🛍️ quinta ondata per tutti (dicembre 2026)
  C('bubble', '🫧', 'Bolle di sapone', 110), C('cuoricini', '💕', 'Cuoricini', 100), C('ninja', '🥷', 'Ombra ninja', 200), C('mais', '🌽', 'Pop-corn', 110),
  C('pinguino', '🐧', 'Polo Nord', 120), C('cactus', '🌵', 'Deserto', 120), C('carbone', '🪨', 'Carbone', 40), C('elettrico', '⚡', 'Alta tensione', 200),
  C('bosco2', '🍄', 'Bosco incantato', 200), C('mare2', '⛵', 'Timone', 180), { ...C('cristallo', '🔮', 'Sfera di cristallo', 0), raro: true },
  N('elettrico', '⚡', 'Nome elettrico', 200), N('bosco', '🍄', 'Nome bosco incantato', 120),
  N('pinguino', '🐧', 'Nome polo nord', 100), N('fumo', '🌫️', 'Nome nebbia', 50), { ...N('cristallo', '🔮', 'Nome di cristallo', 0), raro: true },
  M('pollo', '🐔', 'Danza del pollo', 80), M('pugile', '🥊', 'Pugile', 110), M('surf', '🏄', 'Surfista', 100), M('gatto', '🐈', 'Stiracchiata', 70),
  M('lampo', '💡', 'Idea geniale', 90), { ...M('stella', '🌟', 'Stella cadente', 0), raro: true }, { ...T('patatina', '🍟', 'Patatina fritta', 250), raro: true },
  T('spaghetto', '🍝', 'Scotto', 30), T('calzino', '🧦', 'Spaiato', 30), T('ascensore', '🛗', 'Musichetta', 40), T('wifi', '📶', 'Senza Wi-Fi', 40),
  T('ciabatta', '🩴', 'Ciabatta', 40), T('motorino', '🛵', 'Motorino', 50), T('tifoso2', '📣', 'Da divano', 50), T('nonna', '👵', 'Nonna', 60),
  T('parcheggio', '🅿️', 'Posteggio', 50), T('selfie', '🤳', 'Selfie mania', 50), T('meme', '😂', 'Un meme', 60),
  T('esploratore', '🧭', 'Esploratore', 80), T('samurai', '⚔️', 'Samurai', 110),
  { ...T('leggendario', '🌠', 'Leggendario', 0), raro: true },
  { ...T('miracolato', '🍀', 'Miracolato', 0), raro: true }, P('bolle', '🫧', 'Podio bolle', 120), P('deserto', '🌵', 'Podio deserto', 120),
  P('bosco', '🍄', 'Podio bosco', 140), { ...P('cristallo', '🔮', 'Podio di cristallo', 0), raro: true }, TT('bolle', '🫧', 'Bolle', 80),
  TT('deserto', '🌵', 'Deserto', 70), TT('funghetti', '🍄', 'Funghetti', 80), TT('confetti', '🎊', 'Coriandoli', 100),
  { ...TT('cristallo', '🔮', 'Cristallo', 0), raro: true },
  // 🐾 animali da compagnia (dicembre 2026)
  AN('cagnolino', '🐶', 'Cagnolino', 50), AN('gattino', '🐱', 'Gattino', 50), AN('criceto', '🐹', 'Criceto', 40), AN('coniglio', '🐰', 'Coniglietto', 45),
  AN('pulcino', '🐤', 'Pulcino', 40, 'vola'), AN('ranocchio', '🐸', 'Ranocchio', 45), AN('tartaruga', '🐢', 'Tartaruga', 55), AN('coccinella', '🐞', 'Coccinella', 40, 'vola'),
  AN('pesciolino', '🐠', 'Pesciolino', 50, 'nuota'), AN('maialino', '🐷', 'Maialino', 60),
  AN('volpe', '🦊', 'Volpe', 110), AN('panda', '🐼', 'Panda', 130), AN('koala', '🐨', 'Koala', 120), AN('gufo', '🦉', 'Gufo', 120, 'vola'),
  AN('pinguino', '🐧', 'Pinguino', 110), AN('lontra', '🦦', 'Lontra', 140, 'nuota'), AN('riccio', '🦔', 'Riccio', 100), AN('polpo', '🐙', 'Polpo', 130, 'nuota'),
  AN('pappagallo', '🦜', 'Pappagallo', 150, 'vola'), AN('ape', '🐝', 'Ape operaia', 100, 'vola'), AN('bradipo', '🦥', 'Bradipo', 160),
  AN('leone', '🦁', 'Leone', 220), AN('tigre', '🐯', 'Tigre', 220), AN('delfino', '🐬', 'Delfino', 200, 'nuota'), AN('fenicottero', '🦩', 'Fenicottero', 190, 'vola'),
  AN('pavone', '🦚', 'Pavone', 240), AN('squalo', '🦈', 'Squalo', 260, 'nuota'), AN('balena', '🐳', 'Balena', 280, 'nuota'), AN('farfalla', '🦋', 'Farfalla magica', 180, 'vola'),
  { ...AN('unicorno', '🦄', 'Unicorno', 0, 'fluttua'), raro: true }, { ...AN('drago', '🐉', 'Drago', 0, 'fluttua'), raro: true },
  { ...AN('trex', '🦖', 'T-Rex', 0), raro: true }, { ...AN('mammut', '🦣', 'Mammut', 0), raro: true },
  { ...AN('barboncino', '🐩', 'Barboncino da concorso', 0), premio: 'cuccioli' }, { ...AN('foca', '🦭', 'Foca', 0, 'nuota'), premio: 'abissi' },
  // 🆕 settima ondata per tutti (dicembre 2026)
  { ...C('sherbet', '🍧', 'Sorbetto', 180), },
  { ...C('lagoon', '🏝️', 'Laguna', 180), },
  { ...C('corallo', '🐠', 'Corallo', 120), },
  { ...C('miele', '🍯', 'Miele', 110), },
  { ...C('lampone', '🍓', 'Lampone', 110), },
  { ...C('bosco27', '🌲', 'Sottobosco', 120), },
  { ...C('tramonto2', '🌆', 'Città al tramonto', 200), },
  T('capoufficio', '📎', 'Capoufficio', 40),
  T('nottambulo', '🦉', 'Nottambulo', 50),
  T('caffeinomane', '☕', 'Caffeina', 70),
  T('sbruffone', '😏', 'Sbruffone', 60),
  T('perdente', '🥴', 'Perdente', 70),
  T('rockstar7', '🎸', 'Chitarrista', 60),
  T('detective7', '🕵️', 'Sherlock', 70),
  T('pirata2', '🏴‍☠️', 'Cap. Caciara', 80),
  T('studente', '🎒', 'Fuoricorso', 40),
  T('turista', '🧳', 'Turista', 50),
  T('cuccioli2', '🐣', 'Pulcino', 40),
  T('bomber7', '💣', 'Bombarolo', 50),
  T('speedy', '⚡', 'Velocista', 60),
  { id: 'b-arancia', tipo: 'sfondo', e: '🍊', nome: 'Sfondo Arancia', prezzo: 60, css: 'arancia' },
  { id: 'b-uva', tipo: 'sfondo', e: '🍇', nome: 'Sfondo Uva', prezzo: 100, css: 'uva' },
  { id: 'b-anguria', tipo: 'sfondo', e: '🍉', nome: 'Sfondo Anguria', prezzo: 100, css: 'anguria' },
  { id: 'b-cielo', tipo: 'sfondo', e: '☁️', nome: 'Sfondo Cielo', prezzo: 120, css: 'cielo' },
  { id: 'b-rosa', tipo: 'sfondo', e: '🌸', nome: 'Sfondo Rosa', prezzo: 100, css: 'rosa' },
  { id: 'b-cioccolato', tipo: 'sfondo', e: '🍫', nome: 'Sfondo Cioccolato', prezzo: 100, css: 'cioccolato' },
  { id: 'b-mare', tipo: 'sfondo', e: '🌊', nome: 'Sfondo Mare', prezzo: 180, css: 'mare' },
  { id: 'b-prato', tipo: 'sfondo', e: '🌿', nome: 'Sfondo Prato', prezzo: 120, css: 'prato' },
  { id: 'b-cenere', tipo: 'sfondo', e: '🌫️', nome: 'Sfondo Cenere', prezzo: 60, css: 'cenere' },
  { id: 'b-rubino', tipo: 'sfondo', e: '♦️', nome: 'Sfondo Rubino', prezzo: 100, css: 'rubino' },
  AN('lama', '🦙', 'Lama', 85, 'trotta'),
  // 👑 settima ondata del creatore: 10 temi completi (dicembre 2026)
  { ...C('angelico', '😇', 'Cornice Angelico', 0), solo: true },
  { ...N('angelico', '😇', 'Nome Angelico', 0), solo: true },
  { ...T('angelico', '😇', 'Angelo', 0), solo: true },
  { id: 'u-angelico', tipo: 'aura', e: '🕊️', nome: 'Aura: Angelico', prezzo: 0, css: 'angelico', solo: true },
  { id: 'b-angelico', tipo: 'sfondo', e: '😇', nome: 'Sfondo Angelico', prezzo: 0, css: 'angelico', solo: true },
  { ...C('cyber7', '🤖', 'Cornice Cyber', 0), solo: true },
  { ...N('cyber7', '🤖', 'Nome Cyber', 0), solo: true },
  { ...T('cyber', '🤖', 'Hacker', 0), solo: true },
  { id: 'u-cyber', tipo: 'aura', e: '💾', nome: 'Aura: Cyber', prezzo: 0, css: 'cyber', solo: true },
  { id: 'b-cyber', tipo: 'sfondo', e: '🤖', nome: 'Sfondo Cyber', prezzo: 0, css: 'cyber', solo: true },
  { ...C('ghiaccio2', '🥶', 'Cornice Re dei Ghiacci', 0), solo: true },
  { ...N('ghiaccio2', '🥶', 'Nome Re dei Ghiacci', 0), solo: true },
  { ...T('ghiaccio2', '🥶', 'Re Ghiaccio', 0), solo: true },
  { id: 'u-ghiaccio2', tipo: 'aura', e: '🧊', nome: 'Aura: Re dei Ghiacci', prezzo: 0, css: 'ghiaccio2', solo: true },
  { id: 'b-ghiaccio2', tipo: 'sfondo', e: '🥶', nome: 'Sfondo Re dei Ghiacci', prezzo: 0, css: 'ghiaccio2', solo: true },
  { ...C('vampiro2', '🧛', 'Cornice Vampiro', 0), solo: true },
  { ...N('vampiro2', '🧛', 'Nome Vampiro', 0), solo: true },
  { ...T('vampiro2', '🧛', 'Il Conte', 0), solo: true },
  { id: 'u-vampiro2', tipo: 'aura', e: '🦇', nome: 'Aura: Vampiro', prezzo: 0, css: 'vampiro2', solo: true },
  { id: 'b-vampiro2', tipo: 'sfondo', e: '🧛', nome: 'Sfondo Vampiro', prezzo: 0, css: 'vampiro2', solo: true },
  { ...C('tossico7', '☢️', 'Cornice Tossico', 0), solo: true },
  { ...N('tossico7', '☢️', 'Nome Tossico', 0), solo: true },
  { ...T('tossico', '☢️', 'Radioattivo', 0), solo: true },
  { id: 'u-tossico', tipo: 'aura', e: '☣️', nome: 'Aura: Tossico', prezzo: 0, css: 'tossico', solo: true },
  { id: 'b-tossico', tipo: 'sfondo', e: '☢️', nome: 'Sfondo Tossico', prezzo: 0, css: 'tossico', solo: true },
  { ...C('reale2', '👸', 'Cornice Reale', 0), solo: true },
  { ...N('reale2', '👸', 'Nome Reale', 0), solo: true },
  { id: 'u-reale2', tipo: 'aura', e: '💎', nome: 'Aura: Reale', prezzo: 0, css: 'reale2', solo: true },
  { id: 'b-reale2', tipo: 'sfondo', e: '👸', nome: 'Sfondo Reale', prezzo: 0, css: 'reale2', solo: true },
  { ...C('cosmico2', '👽', 'Cornice Cosmico', 0), solo: true },
  { ...N('cosmico2', '👽', 'Nome Cosmico', 0), solo: true },
  { ...T('cosmico2', '👽', 'Alieno', 0), solo: true },
  { id: 'u-cosmico2', tipo: 'aura', e: '🪐', nome: 'Aura: Cosmico', prezzo: 0, css: 'cosmico2', solo: true },
  { id: 'b-cosmico2', tipo: 'sfondo', e: '👽', nome: 'Sfondo Cosmico', prezzo: 0, css: 'cosmico2', solo: true },
  { ...C('samurai', '🥷', 'Cornice Samurai', 0), solo: true },
  { ...N('samurai', '🥷', 'Nome Samurai', 0), solo: true },
  { ...T('samurai7', '🥷', 'Shogun', 0), solo: true },
  { id: 'u-samurai', tipo: 'aura', e: '🌸', nome: 'Aura: Samurai', prezzo: 0, css: 'samurai', solo: true },
  { id: 'b-samurai', tipo: 'sfondo', e: '🥷', nome: 'Sfondo Samurai', prezzo: 0, css: 'samurai', solo: true },
  { ...C('oro2', '🏆', 'Cornice Oro Massiccio', 0), solo: true },
  { ...N('oro2', '🏆', 'Nome Oro Massiccio', 0), solo: true },
  { ...T('oro2', '🏆', 'Il Magnate', 0), solo: true },
  { id: 'u-oro2', tipo: 'aura', e: '💰', nome: 'Aura: Oro Massiccio', prezzo: 0, css: 'oro2', solo: true },
  { id: 'b-oro2', tipo: 'sfondo', e: '🏆', nome: 'Sfondo Oro Massiccio', prezzo: 0, css: 'oro2', solo: true },
  { ...C('arcobaleno27', '🌈', 'Cornice Prisma', 0), solo: true },
  { ...N('arcobaleno2', '🌈', 'Nome Prisma', 0), solo: true },
  { ...T('arcobaleno2', '🌈', 'Prisma', 0), solo: true },
  { id: 'u-arcobaleno2', tipo: 'aura', e: '🦄', nome: 'Aura: Prisma', prezzo: 0, css: 'arcobaleno2', solo: true },
  { id: 'b-arcobaleno2', tipo: 'sfondo', e: '🌈', nome: 'Sfondo Prisma', prezzo: 0, css: 'arcobaleno2', solo: true },
  { ...AN('angioletto', '😇', 'Angioletto', 0, 'aureola'), solo: true },
  { ...AN('robottino', '🤖', 'Robottino', 0, 'robot'), solo: true },
  { ...AN('vampirino', '🦇', 'Pipistrello', 0, 'battiali'), solo: true },
  { ...AN('fantasmino', '👻', 'Fantasmino', 0, 'fantasma'), solo: true },
  { ...AN('ufo', '🛸', 'Disco volante', 0, 'rapimento'), solo: true },
  { ...AN('scheletro', '💀', 'Scheletrino', 0, 'danza'), solo: true },
  { ...AN('fenice2', '🔥', 'Fiamma viva', 0, 'fiamma'), solo: true },
  { ...T('c2', '🔱', 'Tridente', 0), solo: true },
  { ...T('c4', '💫', 'La Stella', 0), solo: true },
  { ...T('c5', '🧨', 'Distruttore', 0), solo: true },
  { ...T('c7', '🎖️', 'Generale', 0), solo: true },
  // 👑 altri esclusivi del creatore (dicembre 2026)
  { ...C('buconero', '🕳️', 'Buco nero', 0), solo: true }, { ...C('olimpo', '⚡', 'Olimpo', 0), solo: true },
  { ...N('oroliquido', '🥴', 'Oro liquido', 0), solo: true }, { ...M('teletrasporto', '🌀', 'Teletrasporto', 0), solo: true },
  { ...P('creatore', '👑', 'Podio del Creatore', 0), solo: true }, { ...T('boss', '😎', 'Il Boss', 0), solo: true }, { ...T('dio', '🌩️', 'Dio Caciara', 0), solo: true }, { ...T('admin', '🛠️', 'Admin', 0), solo: true },
  // 👑 altri esclusivi del creatore (dicembre 2026)
  ...[['supernova', '💥', 'Supernova'], ['matrix', '🟩', 'Matrix'], ['fenice', '🦅', 'Fenice'], ['corona', '👑', 'Corona di stelle'], ['ologramma', '🪩', 'Ologramma']].map(([id, e, n]) => ({ ...C(id, e, n, 0), solo: true })),
  ...[['supernova', '💥', 'Nome supernova'], ['matrix', '🟩', 'Nome Matrix'], ['fenice', '🦅', 'Nome fenice'], ['diamante', '💎', 'Nome di diamante'], ['neonreale', '🌈', 'Neon reale']].map(([id, e, n]) => ({ ...N(id, e, n, 0), solo: true })),
  ...[['vortice', '🌪️', 'Vortice'], ['inchino', '🙇', 'Inchino reale'], ['astronave', '🚀', 'Decollo'], ['glitchreale', '📺', 'Glitch'], ['supereroe', '🦸', 'Posa da eroe']].map(([id, e, n]) => ({ ...M(id, e, n, 0), solo: true })),
  ...[['viva', '🦄', 'Il Mito'], ['mente', '🧠', 'La Mente'], ['designer', '🎮', 'Designer'], ['imperatore', '🔥', 'Imperatore'], ['goat', '🐐', 'Il GOAT'], ['futuro', '🛸', 'Dal futuro'], ['padrone', '🏰', 'Padrone'], ['codice', '💻', 'Il Codice']].map(([id, e, n]) => ({ ...T(id, e, n, 0), solo: true })),
  ...[['supernova', '💥', 'Podio supernova'], ['matrix', '🟩', 'Podio Matrix'], ['trono', '🪑', 'Trono di velluto']].map(([id, e, n]) => ({ ...P(id, e, n, 0), solo: true })),
  ...[['reale', '👑', 'Tema reale'], ['olografico', '🪩', 'Tema olografico'], ['stelleoro', '⭐', 'Stelle d\'oro']].map(([id, e, n]) => ({ ...TT(id, e, n, 0), solo: true })),
  // 👑 terza ondata del creatore
  ...[['dragone', '🐉', 'Drago'], ['eclissi', '🌑', 'Eclissi'], ['portale', '🌀', 'Portale']].map(([id, e, n]) => ({ ...C(id, e, n, 0), solo: true })),
  ...[['plasma', '⚡', 'Nome al plasma'], ['eclissi', '🌑', 'Nome eclissi'], ['cosmo', '🌌', 'Nome cosmico']].map(([id, e, n]) => ({ ...N(id, e, n, 0), solo: true })),
  ...[['meteora', '☄️', 'Meteora'], ['ologramma', '📡', 'Ologramma'], ['carica', '🔋', 'Supercarica']].map(([id, e, n]) => ({ ...M(id, e, n, 0), solo: true })),
  ...[['architetto', '📐', 'L\'Architetto'], ['rederere', '👑', 'Re dei Re'], ['fondatore', '🏛️', 'Il Fondatore'], ['mrcaciara', '🎩', 'Mr. Caciara'], ['incognito', '🥸', 'Incognito']].map(([id, e, n]) => ({ ...T(id, e, n, 0), solo: true })),
  ...[['eclissi', '🌑', 'Podio eclissi'], ['arcobalenoreale', '🌈', 'Arcobaleno reale']].map(([id, e, n]) => ({ ...P(id, e, n, 0), solo: true })),
  ...[['diamante', '💎', 'Tema diamante'], ['aurorareale', '🌠', 'Aurora reale']].map(([id, e, n]) => ({ ...TT(id, e, n, 0), solo: true })),
  // 👑 quarta ondata del creatore
  { ...C('infinito', '♾️', 'Infinito', 0), solo: true }, { ...C('sole', '☀️', 'Sole nero', 0), solo: true }, { ...C('galassia2', '🌌', 'Via Lattea', 0), solo: true }, { ...N('infinito', '♾️', 'Nome infinito', 0), solo: true },
  { ...N('sole', '☀️', 'Nome sole nero', 0), solo: true }, { ...N('vialattea', '🌌', 'Nome Via Lattea', 0), solo: true }, { ...M('regale', '👑', 'Ingresso regale', 0), solo: true }, { ...M('fulmine', '⚡', 'Fulmine', 0), solo: true },
  { ...M('levita2', '🧞', 'Genio della lampada', 0), solo: true }, { ...T('sommo', '🎇', 'Il Sommo', 0), solo: true },
 { ...T('patch', '🩹', 'Patch', 0), solo: true }, { ...P('infinito', '♾️', 'Podio infinito', 0), solo: true }, { ...P('trono2', '💺', 'Podio d\'oro massiccio', 0), solo: true },
  { ...TT('trono', '👑', 'Sala del trono', 0), solo: true }, { ...TT('cielo-oro', '🌤️', 'Cielo d\'oro', 0), solo: true },
  // 👑 quinta ondata del creatore
  { ...C('re-sole', '🌞', 'Re Sole', 0), solo: true }, { ...C('mondo', '🌍', 'Il mondo è mio', 0), solo: true }, { ...N('re-sole', '🌞', 'Nome Re Sole', 0), solo: true }, { ...N('mondo', '🌍', 'Nome globale', 0), solo: true },
  { ...M('imperatore', '🏯', 'Passo dell\'imperatore', 0), solo: true }, { ...M('cometa', '☄️', 'Cometa del creatore', 0), solo: true }, { ...T('caciaraverse', '🪐', 'Multiverso', 0), solo: true },
  { ...T('fuorilegge', '🤠', 'Fuorilegge', 0), solo: true }, { ...P('mondo', '🌍', 'Podio del mondo', 0), solo: true }, { ...TT('olimpo', '🏛️', 'Monte Olimpo', 0), solo: true },
  // 👑 🐾 animali del creatore
  { ...AN('draghetto', '🐲', 'Draghetto reale', 0, 'fluttua'), solo: true }, { ...AN('aquila', '🦅', 'Aquila imperiale', 0, 'vola'), solo: true }, { ...AN('alieno', '👽', 'Alieno domestico', 0, 'fluttua'), solo: true },
  // 👑 sesta ondata del creatore (dicembre 2026): tipi NUOVI, solo estetica
  // ✨ aure (particelle attorno al busto), 🎆 festa sul podio, 🎨 sfondo del cerchio, 💬 fumetti, 👑 firma nelle foto
  ...[['scintille', '✨', 'Scintille'], ['petali', '🌸', 'Pioggia di petali'], ['neve', '❄️', 'Neve'], ['fulmini', '⚡', 'Fulmini'], ['note', '🎵', 'Note musicali'], ['fiamme', '🔥', 'Fiammelle'], ['cuori', '💖', 'Cuoricini'], ['stelle', '⭐', 'Stelle']].map(([id, e, n]) => ({ id: 'u-' + id, tipo: 'aura', e, nome: 'Aura: ' + n, prezzo: 0, css: id, solo: true })),
  ...[['fuochi', '💥', 'Fuochi d\'artificio'], ['oro', '💰', 'Pioggia d\'oro'], ['coriandoli', '🎊', 'Coriandoli'], ['cuori', '💖', 'Cuori in volo']].map(([id, e, n]) => ({ id: 'e-' + id, tipo: 'festa', e, nome: n, prezzo: 0, css: id, solo: true })),
  // 🖼️ sfondi e cornici disegnati (28/12/2026); regola della rarità: più è elaborato, più è raro (note/serata-negozio.md)
  ...[['monti', '🏔️', 'Montagna', 120], ['pizza', '🍕', 'Pizza', 110], ['leopardo', '🐆', 'Leopardato', 100], ['fumetto', '💥', 'Fumetto', 120], ['fuji', '🗻', 'Giappone', 140], ['temporale', '⛈️', 'Temporale', 130], ['zucche', '🎃', 'Halloween', 140], ['stadio', '🏟️', 'Stadio', 140], ['citta', '🌃', 'Città di notte', 140], ['gaming', '🎮', 'Cameretta', 130], ['casino', '🎲', 'Casinò', 180], ['synth', '🕹️', 'Anni 80', 200], ['disco', '🎶', 'Discoteca', 200], ['lunapark', '🎡', 'Luna park', 0]].map(([id, e, n, pr]) => ({ id: 'b-' + id, tipo: 'sfondo', e, nome: 'Sfondo ' + n, prezzo: pr, css: id, ...(pr ? {} : { raro: true }) })),
  C('gatto', '🐱', 'Gatto nero', 120), C('ragnatela', '🕸️', 'Ragnatela', 130), C('lucine', '🎄', 'Lucine', 130), C('cuffie', '🎧', 'Cuffie', 200), C('roulette', '🎰', 'Roulette', 220), C('spade', '⚔️', 'Spade', 180), C('saturno', '🪐', 'Saturno', 220), { ...C('serpente', '🐍', 'Serpente', 0), raro: true },
  ...[['aurora', '🌈', 'Aurora'], ['fuoco', '🔥', 'Fuoco'], ['galassia', '🌌', 'Galassia'], ['oro', '🏅', 'Oro liquido'], ['arcobaleno', '🦄', 'Arcobaleno'], ['matrix', '🟩', 'Matrix'], ['tramonto', '🌇', 'Tramonto']].map(([id, e, n], i) => ({ id: 'b-' + id, tipo: 'sfondo', e, nome: 'Sfondo ' + n, prezzo: [180, 180, 200, 70, 60, 180, 130][i], css: id })),
  { id: 'x-libero', tipo: 'fumetto', e: '✍️', nome: 'Fumetto a piacere', frase: 'Ciao a tutti!', libero: true, prezzo: 0, solo: true },
  // 🎨 sfondi nuovi per tutti (dicembre 2026)
  ...[['caramella', '🍬', 'Caramella', 60], ['foresta', '🌲', 'Foresta', 120], ['ghiaccio', '🧊', 'Ghiaccio', 130], ['lava', '🌋', 'Lava', 200], ['pesca', '🍑', 'Pesca', 60], ['menta', '🍃', 'Menta', 60], ['limone', '🍋', 'Limone', 60], ['viola', '🔮', 'Magia viola', 70], ['sabbia', '🏜️', 'Deserto', 130]].map(([id, e, n, pr]) => ({ id: 'b-' + id, tipo: 'sfondo', e, nome: 'Sfondo ' + n, prezzo: pr, css: id })),
  // 😈 stile demoniaco, solo creatore
  { ...C('inferno', '😈', 'Cornice infernale', 0), solo: true }, { ...N('demone', '😈', 'Nome demoniaco', 0), solo: true },
  { ...T('redemoni', '😈', 'Re Demoni', 0), solo: true },  { id: 'u-demoni', tipo: 'aura', e: '😈', nome: 'Aura: Diavoletti', prezzo: 0, css: 'demoni', solo: true },
  { id: 'b-inferno', tipo: 'sfondo', e: '🔥', nome: 'Sfondo Inferno', prezzo: 0, css: 'inferno', solo: true },
  { id: 'b-sangue', tipo: 'sfondo', e: '🩸', nome: 'Sfondo Sangue', prezzo: 0, css: 'sangue', solo: true },
  { ...AN('diavoletto', '👹', 'Diavoletto', 0, 'forcone'), solo: true },
  // 🐱 gattini di altre razze
  { ...AN('gatto-nero', '🐈‍⬛', 'Gattino nero', 55), }, { ...AN('gatto-tigrato', '🐈', 'Gattino tigrato', 55) },
  { ...AN('gatto-rosso', '🐱', 'Gattino rosso', 55), tinta: 'hue-rotate(-22deg) saturate(1.8)' },
  { ...AN('gatto-grigio', '🐱', 'Gattino grigio', 55), tinta: 'grayscale(1)' },
  { ...AN('gatto-bianco', '🐱', 'Gattino bianco', 60), tinta: 'grayscale(1) brightness(1.6)' },
  { ...AN('gatto-siamese', '🐱', 'Gattino siamese', 60), tinta: 'sepia(.8) brightness(.85)' },
  { ...AN('gatto-blu', '🐱', 'Gattino blu', 60), tinta: 'hue-rotate(150deg) saturate(1.6)' },
  { ...AN('gatto-rosa', '😺', 'Gattino felice', 55) },
  { ...AN('mutaforma', '🦄', 'Animale mutaforma', 0, 'salta'), solo: true, cicla: ['🐶', '🐱', '🦊', '🐼', '🐸', '🐙', '🦁', '🐧', '🦄', '🐲'] },
  { ...T('libero', '✍️', 'A piacere', 0), solo: true, libero: true },
  // 🆕 28/12/2026: scelti da Marco nella pagina mock/negozio
  C('disco', '🪩', 'Palla da discoteca', 180), N('disco', '🪩', 'Nome da pista', 200), M('pista', '🕺', 'Mani in alto', 90),
  C('calcio', '⚽', 'Pallone', 180), N('calcio', '🏟️', 'Nome da stadio', 50), M('calcio', '⚽', 'Palleggio', 90),
  { ...TT('discoteca', '🪩', 'Discoteca', 170), scuro: true }, { ...TT('stadio', '⚽', 'Stadio', 130), scuro: true },
  T('arrivo', '🛵', '5 minuti', 50), T('autista', '🚗', 'Autista', 50), T('regole', '📜', 'Regole boh', 50), T('bonifico', '💸', 'Ti bonifico', 70),
  // 🏎️ Scuderia, solo creatore (il tema è con gli altri temi scuri)
  ...[C('scuderia', '🏎️', 'Rosso corsa', 0), N('scuderia', '🏁', 'Nome da corsa', 0), M('sgommata', '🛞', 'Sgommata', 0), P('scuderia', '🏁', 'Podio del Gran Premio', 0), AN('monoposto', '🏎️', 'Monoposto', 0, 'scatta'),
    T('poleposition', '🏁', 'In pole', 0), T('caposcuderia', '🏎️', 'Team boss', 0),
    { id: 'b-scuderia', tipo: 'sfondo', e: '🏁', nome: 'Bandiera a scacchi', prezzo: 0, css: 'scuderia' }, { id: 'u-scuderia', tipo: 'aura', e: '🏁', nome: 'Aura: Traguardo', prezzo: 0, css: 'scuderia' }].map(o => ({ ...o, solo: true })),
];
// 💎 RARITÀ A LIVELLI (dicembre 2026): comune · raro · epico · leggendario (+ creatore per gli esclusivi)
// leggendario = solo dalle scatole (raro: true); se ha anche un prezzo si può pure comprare (Patatina fritta); epico = premi di collezioni/imprese e oggetti cari; raro = prezzo medio
export const LIVELLI = { comune: { nome: 'Comune', col: '#9AA3B2' }, raro: { nome: 'Raro', col: '#3E8EF7' }, epico: { nome: 'Epico', col: '#A35CFF' }, leggendario: { nome: 'Leggendario', col: '#F5B800' }, creatore: { nome: 'Creatore', col: '#FF5A8A' } };
export function livello(o) {
  if (o.solo) return 'creatore';
  if (o.raro) return 'leggendario';
  if (o.premio || o.impresa) return 'epico';
  if (o.tipo === 'scatola') return o.prezzo >= 300 ? 'epico' : 'raro';
  return o.prezzo >= 180 ? 'epico' : o.prezzo >= 100 ? 'raro' : 'comune';
}
for (const o of NEGOZIO) o.liv = livello(o);
// oggetti tolti dallo shop: chi li aveva riceve indietro le monete, una volta sola (prezzi di allora). 28/12/2026: revisione di Marco
const RITIRATI = { 'c-cappello': 40, 'c-cappellino': 30, 'c-laurea': 80, 'c-elmetto': 45, 'c-cantiere': 35, 'c-fiocco': 40, 'c-albero': 60, 'c-pizza': 90, 'c-papera': 120, 'c-razzo': 160,
  't-ritardatario': 40, 't-cuoco': 50, 't-surfista': 60, 'h-pistacchio': 70, 'h-albicocca': 60, 'n-vulcano': 140, 'n-autunno': 70, 'n-menta2': 50, 'm-freddo': 70, 't-cuoco2': 60, 't-sonnambulo': 40, 't-calciatore': 60, 't-ciclone': 70, 't-meteo': 40, 't-tartaruga': 70, 't-gufo': 50, 't-coniglio': 60, 't-sirena2': 80, 't-chimico': 80, 't-cactus': 50, 't-vulcano': 90, 't-oracolo': 130, 'p-lava': 170, 'h-nuvole': 70, 'h-arcobaleno2': 90, 'n-bolle': 80, 'n-ciliegia': 60, 'n-mare': 70, 'n-deserto': 60, 'm-altalena2': 90, 't-narratore': 70, 't-vichingo2': 70, 't-aquila': 100, 't-volpe': 90, 't-tigre': 110, 't-panda2': 60, 'p-polo': 120, 'p-elettrico': 170, 'h-polo': 90, 'f-vulcano7': 95, 'f-viola2': 90, 'f-limonata': 70, 'f-carbone7': 60, 'f-neve2': 85, 'n-sherbet': 55, 'n-vulcano7': 65, 'n-lagoon': 60, 'n-viola2': 60, 'n-limonata': 55, 'n-corallo': 60, 'n-miele': 55, 'n-lampone': 60, 'n-bosco2': 55, 'n-tramonto2': 65, 't-divano': 60, 't-dormiglione7': 80, 't-pizzaiolo7': 40, 't-gelataio': 50, 't-fortunato7': 80, 't-ninja7': 40, 't-cuoco7': 50, 't-mago2': 60, 't-influencer7': 70, 't-nonno7': 80, 't-filosofo7': 70, 'a-pinguino2': 60, 'a-volpe2': 65, 'a-panda3': 65, 'a-rana': 45, 'a-polpo7': 70, 'a-delfino7': 80, 'a-farfalla7': 70, 'a-gufo7': 75, 'a-ape2': 55, 'a-riccio7': 60, 'a-tartaruga7': 50, 'a-pulcino7': 40, 'a-koala7': 70, 'a-fenicottero7': 90, 'a-squalo7': 100, 't-reale2': 0, 't-c0': 0, 't-c1': 0, 't-c3': 0, 't-c6': 0, 't-onnipotente': 0, 't-sviluppatore': 0, 't-padreterno': 0, 't-bigboss': 0, 't-mastermind': 0, 'b-oceano': 70, 'x-pizza': 0, 'x-vinco': 0, 'x-perdere': 0, 'x-rispetto': 0, 'x-silenzio': 0, 'x-fatto': 0, 'b-notte': 80, 't-diavolo': 0 };
function rimborsaRitirati() {
  let cambiato = false;
  for (const g of Object.values(A.giocatori)) {
    const vecchi = (g.possiede || []).filter(id => id in RITIRATI);
    if (!vecchi.length && !g.indossa?.cappello) continue;
    g.monete = (g.monete || 0) + vecchi.reduce((t, id) => t + RITIRATI[id], 0);
    g.possiede = g.possiede.filter(id => !(id in RITIRATI));
    if (g.indossa) { delete g.indossa.cappello; for (const t in g.indossa) if (g.indossa[t] in RITIRATI) delete g.indossa[t]; }
    cambiato = true;
  }
  if (cambiato) salvaAlbo();
}
export const oggetto = id => NEGOZIO.find(o => o.id === id);
// 🏆 collezioni: chi le completa riceve il premio (che non si compra)
export const COLLEZIONI = [
  { id: 'elementi', e: '🌀', nome: 'Gli elementi', pezzi: ['f-fuoco', 'f-ghiaccio', 'f-lava', 'f-oceano'], premio: 'f-elementi' },
  { id: 'metalli', e: '🥇', nome: 'I metalli', pezzi: ['f-bronzo', 'f-argento', 'f-oro', 'n-oro', 'n-argento'], premio: 't-collezionista' },
  { id: 'ballerino', e: '🕺', nome: 'Il ballerino', pezzi: ['m-disco', 'm-dondola', 'm-headbang', 'm-giravolta'], premio: 'm-breakdance' },
  { id: 'colori', e: '🎨', nome: 'Pittore', pezzi: ['n-arcobaleno', 'n-neon', 'n-tossico', 'n-vapor'], premio: 'n-prisma' },
  { id: 'facce', e: '🎭', nome: 'Mille facce', pezzi: ['t-maranza', 't-boomer', 't-nerd', 't-pagliaccio', 't-drama'], premio: 't-millefacce' },
  { id: 'podi', e: '🏛️', nome: 'Architetto', pezzi: ['p-oro', 'p-neve', 'p-fiamme', 'p-spazio'], premio: 'p-leggenda' },
  { id: 'frutta', e: '🍓', nome: 'Fruttivendolo', pezzi: ['f-limone', 'f-mirtillo', 'f-fragola', 'f-anguria'], premio: 'f-macedonia' },
  { id: 'gemme', e: '💎', nome: 'Gioielliere', pezzi: ['f-rubino', 'f-smeraldo', 'f-zaffiro', 'f-perla'], premio: 'n-gioielliere' },
  { id: 'zoo', e: '🦘', nome: 'Lo zoo', pezzi: ['m-pinguino', 'm-canguro', 'm-farfalla', 'm-nuoto'], premio: 'm-giungla' },
  { id: 'frullati', e: '🥤', nome: 'Frullatore', pezzi: ['h-fragola', 'h-mirtillo', 'h-lime', 'h-cocco'], premio: 'h-frullato' },
  { id: 'dolci', e: '🧁', nome: 'Pasticcere', pezzi: ['p-cioccolato', 'p-caramelle', 'p-fragola', 'p-limone'], premio: 'p-pasticceria' },
  { id: 'mestieri', e: '🧰', nome: 'Tuttofare', pezzi: ['t-pizzaiolo', 't-fotografo', 't-regista', 't-pilota', 't-astronomo'], premio: 't-tuttofare' },
  { id: 'cuccioli', e: '🐾', nome: 'Cuccioli', pezzi: ['a-cagnolino', 'a-gattino', 'a-criceto', 'a-coniglio'], premio: 'a-barboncino' },
  { id: 'abissi', e: '🌊', nome: 'Negli abissi', pezzi: ['a-pesciolino', 'a-polpo', 'a-delfino', 'a-squalo'], premio: 'a-foca' },
];
// 🎭 set a tema: tutti i pezzi indossati = bonus sulla TV (brillano + titolo d'oro)
export const SET = [
  { id: 'corsaro', e: '🏴‍☠️', nome: 'Corsaro', pezzi: ['f-corsaro', 'n-corsaro', 'm-corsaro', 't-corsaro'] },
  { id: 'astronauta', e: '🚀', nome: 'Astronauta', pezzi: ['f-astronauta', 'n-astronauta', 'm-astronauta', 't-astronauta'] },
  { id: 'vampiro', e: '🦇', nome: 'Vampiro', pezzi: ['f-vampiro', 'n-vampiro', 'm-vampiro', 't-vampiro'] },
  { id: 'eroe', e: '🦸', nome: 'Supereroe', pezzi: ['f-eroe', 'n-eroe', 'm-eroe', 't-eroe'] },
  { id: 'disco', e: '🪩', nome: 'Discoteca', pezzi: ['f-disco', 'n-disco', 'm-pista'] },
  { id: 'calcio', e: '⚽', nome: 'Calcio', pezzi: ['f-calcio', 'n-calcio', 'm-calcio'] },
];
// 🎯 imprese: val(g, x) = a che punto sei; ob = obiettivo; il premio è l'oggetto con `impresa: id`
const serateDi = g => { const t = new Set(g.telefoni || [g.pid]); return (A.serate || []).filter(s => (s.partite || []).some(pa => pa.classifica?.some(r => t.has(r.pid)))).length; };
export const IMPRESE = [
  { id: 'partite10', e: '🎮', nome: 'Gioca 10 partite', ob: 10, val: g => g.partite || 0 },
  { id: 'partite50', e: '🎮', nome: 'Gioca 50 partite', ob: 50, val: g => g.partite || 0 },
  { id: 'vittorie10', e: '🏆', nome: 'Vinci 10 partite', ob: 10, val: g => g.vittorie || 0 },
  { id: 'vittorie30', e: '🏆', nome: 'Vinci 30 partite', ob: 30, val: g => g.vittorie || 0 },
  { id: 'serie3', e: '🔥', nome: 'Vinci 3 partite di fila', ob: 3, val: g => g.serieMax || 0 },
  { id: 'podi20', e: '🥇', nome: 'Sali sul podio 20 volte', ob: 20, val: g => g.podi || 0 },
  { id: 'medaglie10', e: '🏅', nome: 'Prendi 10 medaglie', ob: 10, val: g => Object.values(g.medaglie || {}).reduce((a, b) => a + b, 0) },
  { id: 'bomba', e: '✂️', nome: 'Medaglia "Mani d\'acciaio" a Bomba', ob: 1, val: g => (g.medaglie || {})['Mani d\'acciaio'] || 0 },
  { id: 'fuga', e: '🧑‍🚀', nome: 'Medaglia "Capitano" a Fuga dal Pianeta', ob: 1, val: g => (g.medaglie || {})['Capitano'] || 0 },
  { id: 'quiz5', e: '📚', nome: 'Vinci 5 volte a Quiz Lampo', ob: 5, val: g => (g.vintePer || {})['quiz-lampo'] || 0 },
  { id: 'emote100', e: '🗣️', nome: 'Manda 100 emote', ob: 100, val: g => g.emoteTot || 0 },
  { id: 'ultimi10', e: '🥄', nome: 'Arriva ultimo 10 volte', ob: 10, val: g => g.ultimi || 0 },
  { id: 'serate5', e: '🎉', nome: 'Gioca 5 serate', ob: 5, val: g => serateDi(g) },
  { id: 'collezioni3', e: '🗄️', nome: 'Completa 3 collezioni', ob: 3, val: g => COLLEZIONI.filter(c => (g.possiede || []).includes(c.premio)).length },
];
const premioImpresa = id => NEGOZIO.find(o => o.impresa === id);
// imprese appena completate → l'oggetto premio entra nel tuo armadio (non lo indosso da solo: decidi tu)
export function controllaImprese(g) {
  const nuovi = [];
  g.possiede ||= [];
  for (const im of IMPRESE) {
    const o = premioImpresa(im.id);
    if (o && !g.possiede.includes(o.id) && im.val(g) >= im.ob) { g.possiede.push(o.id); nuovi.push(o); }
  }
  return nuovi;
}
// dopo ogni acquisto/regalo: premi delle collezioni appena completate
function premiCollezioni(g) {
  const nuovi = [];
  for (const c of COLLEZIONI) if (!g.possiede.includes(c.premio) && c.pezzi.every(id => g.possiede.includes(id))) { g.possiede.push(c.premio); nuovi.push(oggetto(c.premio)); }
  return nuovi;
}
const msgPremi = nuovi => nuovi.length ? ` · 🏆 Sbloccato: ${nuovi.map(o => o.e + ' ' + o.nome).join(', ')}!` : '';
// cosa può uscire da una scatola
const pescabile = o => !o.solo && !o.premio && !o.impresa && o.tipo !== 'scatola';

export function compra(p, id, creatore = false) {
  const o = oggetto(id), g = scheda(p);
  if (!o || (o.solo && !creatore)) return { ok: false, msg: 'Oggetto sconosciuto' };
  if (g.possiede.includes(id)) return indossa(p, id);
  if (o.raro && !o.prezzo) return { ok: false, msg: '🎁 Si trova solo nelle scatole a sorpresa' };
  if (o.premio) return { ok: false, msg: '🏆 Completa la collezione per averlo' };
  if (o.impresa) return { ok: false, msg: '🎯 Si sblocca con un\'impresa' };
  if (g.monete < o.prezzo) return { ok: false, msg: `Ti mancano ${o.prezzo - g.monete} 💰` };
  if (o.tipo === 'scatola') return apriScatola(g, o);
  g.monete -= o.prezzo; g.possiede.push(id); g.indossa[o.tipo] = id;
  const nuovi = [...premiCollezioni(g), ...controllaImprese(g)];
  salvaAlbo();
  return { ok: true, msg: `${o.e} ${o.nome} comprato!${msgPremi(nuovi)}`, premi: nuovi };
}
// 🎁 scatola: un oggetto che non hai, pescato per LIVELLO di rarità
// base: comune 60% · raro 30% · epico 7% · leggendario 3% (solo oggetti fino a 140 💰, più i leggendari)
// d'oro: comune 10% · raro 35% · epico 35% · leggendario 20%
const PROB_SCATOLA = { base: { comune: .6, raro: .3, epico: .07, leggendario: .03 }, oro: { comune: .1, raro: .35, epico: .35, leggendario: .2 } };
function apriScatola(g, sc) {
  const oro = sc.scatola.max > 1000;
  const manca = NEGOZIO.filter(o => pescabile(o) && !g.possiede.includes(o.id) && (oro || o.raro || o.prezzo <= sc.scatola.max));
  if (!manca.length) return { ok: false, msg: 'Hai già tutto quello che può uscire! 🤯' };
  const per = {}; for (const o of manca) (per[o.liv] ||= []).push(o);
  const prob = PROB_SCATOLA[oro ? 'oro' : 'base'], livs = Object.keys(prob).filter(l => per[l]);
  let r = Math.random() * livs.reduce((t, l) => t + prob[l], 0), liv = livs[livs.length - 1];
  for (const l of livs) { r -= prob[l]; if (r <= 0) { liv = l; break; } }
  const lista = per[liv], vinto = lista[Math.floor(Math.random() * lista.length)];
  g.monete -= sc.prezzo; g.possiede.push(vinto.id); g.indossa[vinto.tipo] = vinto.id;
  const nuovi = [...premiCollezioni(g), ...controllaImprese(g)];
  salvaAlbo();
  return { ok: true, msg: `${vinto.e} ${vinto.nome}!${msgPremi(nuovi)}`, scatola: { sc, vinto, raro: !!vinto.raro, liv: vinto.liv }, premi: nuovi };
}
// 🎁 regalo dell'admin: un oggetto a caso (non esclusivo) che non ha ancora, e lo indossa
export function regalaOggetto(p) {
  const g = scheda(p), liberi = NEGOZIO.filter(o => pescabile(o) && !o.raro && !g.possiede.includes(o.id));
  if (!liberi.length) return null;
  const o = liberi[Math.floor(Math.random() * liberi.length)];
  g.possiede.push(o.id); g.indossa[o.tipo] = o.id; premiCollezioni(g); salvaAlbo();
  return o;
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
  const g = voce(pid); if (!g) return {};
  const i = g.indossa || {}, l = {};
  for (const t of ['cornice', 'nome', 'mossa', 'podio', 'aura', 'festa', 'sfondo']) if (i[t]) { const c = oggetto(i[t])?.css; if (c) l[t] = c; }
  if (i.titolo) { const o = oggetto(i.titolo); if (o) l.titolo = o.libero ? (g.titoloLibero ? `✍️ ${g.titoloLibero}` : `${o.e} Il Boss`) : `${o.e} ${o.nome}`; }
  if (i.fumetto) { const o = oggetto(i.fumetto); if (o) l.fumetto = o.libero ? (g.fumettoLibero || o.frase) : o.frase; }
  if (i.animale) { const o = oggetto(i.animale); if (o) l.animale = { e: o.e, anim: o.anim || 'salta', ...(o.cicla ? { cicla: o.cicla } : {}), ...(o.tinta ? { tinta: o.tinta } : {}) }; }
  const set = SET.find(st => st.pezzi.every(id => Object.values(i).includes(id)));
  if (set) l.set = set.id;   // il titolo diventa d'oro (.set-on): niente ✨ attorno, in lobby non ci starebbe
  return l;
}
// classi da mettere sulla riga del giocatore (lobby .pl, barra .sb)
export const classiLook = l => [...['cornice', 'nome', 'mossa', 'sfondo'].filter(t => l[t]).map(t => `${t}-${l[t]}`), l.set ? 'set-on set-' + l.set : ''].join(' ').trim();
export function portafoglio(pid, creatore = false) {
  const g = voce(pid) || { monete: 0, possiede: [], indossa: {} };
  return { monete: g.monete || 0, possiede: g.possiede || [], indossa: g.indossa || {}, negozio: creatore ? NEGOZIO : NEGOZIO.filter(o => !o.solo), collezioni: COLLEZIONI, set: SET,
    sudoku: !!(g.sudoku && g.pin), pin: !!g.pin, imprese: voce(pid) ? IMPRESE.map(im => ({ id: im.id, e: im.e, nome: im.nome, ob: im.ob, val: Math.min(im.ob, im.val(g)), premio: premioImpresa(im.id)?.id })) : [], creatore };
}

// ---------- 📊 statistiche personali (telefono) ----------
export function statistiche(pid) {
  const g = voce(pid);
  if (!g) return null;
  const miei = new Set(g.telefoni || [g.pid]);
  const perGioco = {}, contro = {};   // contro[nome] = { sopra: volte che ti ha battuto, sotto: volte che l'hai battuto }
  let serate = 0;
  for (const s of A.serate || []) {
    let c = false;
    for (const pa of s.partite || []) {
      const io = pa.classifica?.find(r => miei.has(r.pid)); if (!io) continue;
      c = true;
      const x = perGioco[pa.id] ||= { nome: pa.nome, icona: pa.icona, n: 0, vinte: 0 };
      x.n++; if (io.pos === 1 && pa.classifica.length > 1 && io.punti > 0) x.vinte++;
      for (const r of pa.classifica) {
        if (miei.has(r.pid) || r.lab) continue;
        const k = r.nome || '?', y = contro[k] ||= { nome: k, avatar: r.avatar, sopra: 0, sotto: 0 };
        if (r.pos < io.pos) y.sopra++; else if (r.pos > io.pos) y.sotto++;
      }
    }
    if (c) serate++;
  }
  const giochi = Object.values(perGioco).sort((a, b) => b.n - a.n);
  const nemesi = Object.values(contro).filter(x => x.sopra > 0).sort((a, b) => b.sopra - a.sopra || a.sotto - b.sotto)[0] || null;
  const vittima = Object.values(contro).filter(x => x.sotto > 0).sort((a, b) => b.sotto - a.sotto || a.sopra - b.sopra)[0] || null;
  const migliore = giochi.filter(x => x.vinte).sort((a, b) => b.vinte / b.n - a.vinte / a.n || b.vinte - a.vinte)[0] || null;
  const medaglie = Object.entries(g.medaglie || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([nome, n]) => ({ nome, n }));
  const collezionabili = NEGOZIO.filter(o => !o.solo && o.tipo !== 'scatola');
  return {
    nome: g.nome, avatar: g.avatar, partite: g.partite || 0, vittorie: g.vittorie || 0, podi: g.podi || 0, ultimi: g.ultimi || 0,
    punti: g.punti || 0, serie: g.serie || 0, serieMax: g.serieMax || 0, monete: g.monete || 0, serate,
    oggetti: (g.possiede || []).filter(id => collezionabili.some(o => o.id === id)).length, oggettiTot: collezionabili.length,
    collezioni: COLLEZIONI.filter(c => (g.possiede || []).includes(c.premio)).length, collezioniTot: COLLEZIONI.length,
    preferito: giochi[0] || null, migliore, giochi: giochi.slice(0, 5), nemesi, vittima, medaglie,
  };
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
// x = chiave o pid; il sale è il telefono principale della voce (non cambia se cambia il nome)
export const haPin = x => !!voce(x)?.pin;
// 🧩 sudoku da spettatore: lo accende/spegne l'admin per un giocatore col PIN (serve il PIN, se no chiunque col suo nome lo avrebbe)
export const haSudoku = x => { const g = voce(x); return !!(g?.sudoku && g.pin); };
export function impostaSudoku(x, on) { const g = voce(x); if (!g || LAB.has(x)) return; if (on) g.sudoku = true; else delete g.sudoku; salvaAlbo(); }
export async function impostaPin(p, pin) { const g = scheda(p); g.pin = await hashPin(g.pid, pin); salvaAlbo(); }
export async function controllaPin(x, pin) { const g = voce(x); return !!g?.pin && g.pin === await hashPin(g.pid, pin); }
export function azzeraPin(x) { const g = voce(x); if (g?.pin) { delete g.pin; salvaAlbo(); } }
// chi si può "riprendere" da un telefono nuovo: profili con PIN
export function profiliConPin() {
  return Object.entries(A.giocatori).filter(([, g]) => g.pin)
    .sort((a, b) => (b[1].partite || 0) - (a[1].partite || 0)).slice(0, 40)
    .map(([k, g]) => ({ id: k, pid: g.pid, nome: g.nome, avatar: g.avatar, monete: g.monete || 0 }));
}

// ✍️ titolo e fumetto scritti dal creatore (pannello 🛠️): restano nella sua voce, max 30 / 60 lettere
export function impostaTestoLibero(p, quale, testo) {
  const g = scheda(p), t = String(testo || '').replace(/\s+/g, ' ').trim();
  if (quale === 'titolo') g.titoloLibero = t.slice(0, 30);
  else if (quale === 'fumetto') g.fumettoLibero = t.slice(0, 60);
  else return false;
  salvaAlbo(); return true;
}
export const testiLiberi = pid => { const g = voce(pid) || {}; return { titolo: g.titoloLibero || '', fumetto: g.fumettoLibero || '' }; };
