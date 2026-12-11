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
export const NEGOZIO = [
  { id: 'c-cappello', tipo: 'cappello', e: '🎩', nome: 'Cilindro', prezzo: 40 },
  { id: 'c-cappellino', tipo: 'cappello', e: '🧢', nome: 'Cappellino', prezzo: 30 },
  { id: 'c-laurea', tipo: 'cappello', e: '🎓', nome: 'Tocco del Cervellone', prezzo: 80 },
  { id: 'c-elmetto', tipo: 'cappello', e: '🪖', nome: 'Elmetto', prezzo: 45 },
  { id: 'c-cantiere', tipo: 'cappello', e: '⛑️', nome: 'Casco da cantiere', prezzo: 35 },
  { id: 'c-fiocco', tipo: 'cappello', e: '🎀', nome: 'Fiocco', prezzo: 40 },
  { id: 'c-albero', tipo: 'cappello', e: '🎄', nome: 'Alberello in testa', prezzo: 60 },
  { id: 'c-pizza', tipo: 'cappello', e: '🍕', nome: 'Pizza in testa', prezzo: 90 },
  { id: 'c-papera', tipo: 'cappello', e: '🦆', nome: 'Papera in testa', prezzo: 120 },
  { id: 'c-razzo', tipo: 'cappello', e: '🚀', nome: 'Razzo in testa', prezzo: 160 },
  { id: 'f-oro', tipo: 'cornice', e: '🟨', nome: 'Cornice d\'oro', prezzo: 100, css: 'oro' },
  { id: 'f-fuoco', tipo: 'cornice', e: '🔥', nome: 'Cornice di fuoco', prezzo: 140, css: 'fuoco' },
  { id: 'f-arcobaleno', tipo: 'cornice', e: '🌈', nome: 'Cornice arcobaleno', prezzo: 180, css: 'arcobaleno' },
  { id: 'f-ghiaccio', tipo: 'cornice', e: '🧊', nome: 'Cornice di ghiaccio', prezzo: 120, css: 'ghiaccio' },
  { id: 't-caos', tipo: 'titolo', e: '🌪️', nome: 'Re del Caos', prezzo: 70 },
  { id: 't-cervello', tipo: 'titolo', e: '🧠', nome: 'Il Cervellone', prezzo: 70 },
  { id: 't-sfiga', tipo: 'titolo', e: '🐈‍⬛', nome: 'Gatto Nero', prezzo: 50 },
  { id: 't-leggenda', tipo: 'titolo', e: '🐐', nome: 'La Leggenda', prezzo: 250 },
  { id: 't-maranza', tipo: 'titolo', e: '🛵', nome: 'Maranza Ufficiale', prezzo: 90 },
  { id: 't-boomer', tipo: 'titolo', e: '👴', nome: 'Boomer', prezzo: 40 },
];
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
// look da mostrare sulla TV: { cappello: '🎩', cornice: 'oro', titolo: '🌪️ Re del Caos' }
export function look(pid) {
  const g = A.giocatori[pid]; if (!g) return {};
  const i = g.indossa || {}, l = {};
  if (i.cappello) l.cappello = oggetto(i.cappello)?.e;
  if (i.cornice) l.cornice = oggetto(i.cornice)?.css;
  if (i.titolo) { const o = oggetto(i.titolo); if (o) l.titolo = `${o.e} ${o.nome}`; }
  return l;
}
export function portafoglio(pid) {
  const g = A.giocatori[pid] || { monete: 0, possiede: [], indossa: {} };
  return { monete: g.monete || 0, possiede: g.possiede || [], indossa: g.indossa || {}, negozio: NEGOZIO };
}
