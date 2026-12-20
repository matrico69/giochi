// ============================================================
//  sudoku.js — 🧩 sudoku sul telefono, solo per chi ha il permesso
//  (l'admin lo accende dal pannello 🛠️) e solo in modalità spettatore.
//  Tutto sul telefono: niente rete, la partita si salva da sola.
// ============================================================
import { $, el, sfx, vibrate, confetti } from './ui.js';

const CHIAVE = 'caciara-sudoku';
const LIVELLI = { facile: { nome: 'Facile', e: '🌱', indizi: 40 }, medio: { nome: 'Medio', e: '🌼', indizi: 32 }, difficile: { nome: 'Difficile', e: '🔥', indizi: 26 } };
const riga = i => Math.floor(i / 9), col = i => i % 9, box = i => Math.floor(riga(i) / 3) * 3 + Math.floor(col(i) / 3);
// le 20 caselle che "vedono" ognuna (stessa riga, colonna o quadrato)
const VICINI = Array.from({ length: 81 }, (_, i) => Array.from({ length: 81 }, (_, j) => j).filter(j => j !== i && (riga(j) === riga(i) || col(j) === col(i) || box(j) === box(i))));
const mescola = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- generatore ----------
// risolve g (array di 81, 0 = vuota); conta le soluzioni fino a "max"; se casuale riempie in ordine sparso
function risolvi(g, max = 1, casuale = false) {
  let n = 0;
  const R = new Array(9).fill(0), C = new Array(9).fill(0), B = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) if (g[i]) { const b = 1 << g[i]; R[riga(i)] |= b; C[col(i)] |= b; B[box(i)] |= b; }
  const passo = () => {
    // la casella vuota con meno possibilità
    let mi = -1, mc = 10, mm = 0;
    for (let i = 0; i < 81; i++) if (!g[i]) {
      const m = ~(R[riga(i)] | C[col(i)] | B[box(i)]) & 0x3FE;
      let c = 0; for (let x = m; x; x &= x - 1) c++;
      if (c < mc) { mc = c; mi = i; mm = m; if (!c) return false; }
    }
    if (mi < 0) { n++; return n >= max; }
    const cifre = [];
    for (let v = 1; v <= 9; v++) if (mm & (1 << v)) cifre.push(v);
    if (casuale) mescola(cifre);
    for (const v of cifre) {
      const b = 1 << v, r = riga(mi), c = col(mi), q = box(mi);
      g[mi] = v; R[r] |= b; C[c] |= b; B[q] |= b;
      if (passo()) return true;
      g[mi] = 0; R[r] &= ~b; C[c] &= ~b; B[q] &= ~b;
    }
    return false;
  };
  passo();
  return n;
}
function genera(livello) {
  const sol = new Array(81).fill(0);
  risolvi(sol, 1, true);
  const g = sol.slice();
  let pieni = 81;
  // tolgo caselle a coppie simmetriche finché la soluzione resta UNA sola
  for (const i of mescola(Array.from({ length: 41 }, (_, k) => k))) {
    if (pieni <= LIVELLI[livello].indizi) break;
    const j = 80 - i, a = g[i], b = g[j];
    g[i] = 0; g[j] = 0;
    if (risolvi(g.slice(), 2) !== 1) { g[i] = a; g[j] = b; }
    else pieni -= i === j ? 1 : 2;
  }
  return { livello, sol, fisse: g.map(v => v > 0), val: g, note: new Array(81).fill(0), errori: 0, aiuti: 0, tempo: 0, finita: false };
}

// ---------- stato ----------
let P = null, sel = -1, matita = false, timer = null, inizio = 0, storia = [];
let dati = (() => { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch (e) { return {}; } })();
const salva = () => { try { if (P) { P.tempo = tempoOra(); dati.partita = P; } localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch (e) {} };
const tempoOra = () => P ? P.tempo + (inizio ? (Date.now() - inizio) / 1000 : 0) : 0;
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function apriSudoku() {
  let d = $('#sudoku');
  if (!d) { d = el('<div id="sudoku"><div class="sdk-box"></div></div>'); document.body.appendChild(d); }
  d.classList.remove('hidden');
  P = dati.partita && !dati.partita.finita ? dati.partita : null;
  if (P) gioca(); else menu();
}
export function chiudiSudoku() {
  const d = $('#sudoku'); if (!d || d.classList.contains('hidden')) return;
  ferma(); salva();
  d.classList.add('hidden');
}
// 😀 le emote restano a portata di mano: apre lo stesso vassoio del telefono (sta sopra il sudoku)
const apriEmote = () => document.getElementById('b-em')?.click();
function ferma() { if (inizio && P) { P.tempo = tempoOra(); inizio = 0; } clearInterval(timer); timer = null; }

function menu() {
  ferma();
  const b = $('#sudoku .sdk-box');
  const rec = dati.record || {};
  b.innerHTML = `<div class="sdk-top"><b>🧩 Sudoku</b><button class="sdk-x" data-a="emote" aria-label="Emote">😀</button><button class="sdk-x" data-a="x" aria-label="Chiudi">✕</button></div>
    <div class="sdk-menu"><div class="sdk-logo">🧩</div><h2>Che sudoku facciamo?</h2>
    ${Object.entries(LIVELLI).map(([k, l]) => `<button class="btn big sdk-liv sdk-${k}" data-l="${k}"><span>${l.e} ${l.nome}</span>${rec[k] ? `<small>🏆 ${mmss(rec[k])}</small>` : ''}</button>`).join('')}
    ${dati.fatti ? `<p class="sdk-fatti">Sudoku finiti: <b>${dati.fatti}</b></p>` : ''}</div>`;
  b.onclick = e => {
    const t = e.target.closest('[data-a],[data-l]'); if (!t) return;
    sfx.pop(); vibrate(10);
    if (t.dataset.a === 'emote') return apriEmote();
    if (t.dataset.a === 'x') return chiudiSudoku();
    b.innerHTML = '<div class="sdk-menu"><div class="spinner"></div></div>';
    // lascio disegnare lo spinner prima di generare
    setTimeout(() => { P = genera(t.dataset.l); storia = []; sel = -1; salva(); gioca(); }, 30);
  };
}

function gioca() {
  const b = $('#sudoku .sdk-box');
  const l = LIVELLI[P.livello];
  b.innerHTML = `<div class="sdk-top"><button class="sdk-x" data-a="menu" aria-label="Nuovo sudoku">☰</button><b>${l.e} ${l.nome}</b>
      <span class="sdk-info"><span id="sdk-err"></span><span id="sdk-t">0:00</span></span><button class="sdk-x" data-a="emote" aria-label="Emote">😀</button><button class="sdk-x" data-a="x" aria-label="Chiudi">✕</button></div>
    <div class="sdk-griglia" id="sdk-g">${P.val.map((_, i) => `<button class="sdk-c" data-i="${i}"></button>`).join('')}</div>
    <div class="sdk-tasti"><button data-a="annulla"><span>↩️</span>Annulla</button><button data-a="cancella"><span>⌫</span>Cancella</button>
      <button data-a="matita" id="sdk-matita"><span>✏️</span>Note</button><button data-a="aiuto"><span>💡</span>Aiuto</button></div>
    <div class="sdk-num">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}</div>`;
  b.onclick = e => {
    const c = e.target.closest('.sdk-c');
    if (c) { sel = +c.dataset.i; vibrate(5); return disegna(); }
    const n = e.target.closest('[data-n]');
    if (n) return metti(+n.dataset.n);
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    sfx.pop();
    if (a === 'emote') return apriEmote();
    if (a === 'x') return chiudiSudoku();
    if (a === 'menu') { salva(); return menu(); }
    if (a === 'matita') { matita = !matita; vibrate(10); return disegna(); }
    if (a === 'cancella') return cancella();
    if (a === 'annulla') return annulla();
    if (a === 'aiuto') return aiuto();
  };
  if (!P.finita) { inizio = Date.now(); clearInterval(timer); timer = setInterval(() => { const t = $('#sdk-t'); if (t) t.textContent = mmss(tempoOra()); }, 1000); }
  disegna();
}

function disegna() {
  const g = $('#sdk-g'); if (!g) return;
  const sv = sel >= 0 ? P.val[sel] : 0;
  g.querySelectorAll('.sdk-c').forEach((c, i) => {
    const v = P.val[i];
    const cls = ['sdk-c'];
    if (P.fisse[i]) cls.push('fissa');
    else if (v && v !== P.sol[i]) cls.push('sbagliata');
    if (i === sel) cls.push('sel');
    else if (sel >= 0 && (riga(i) === riga(sel) || col(i) === col(sel) || box(i) === box(sel))) cls.push('vede');
    if (sv && v === sv && i !== sel) cls.push('uguale');
    if (col(i) % 3 === 2 && col(i) < 8) cls.push('bd-r');
    if (riga(i) % 3 === 2 && riga(i) < 8) cls.push('bd-b');
    c.className = cls.join(' ');
    c.innerHTML = v ? String(v) : P.note[i] ? `<span class="sdk-note">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<i>${P.note[i] & (1 << n) ? n : ''}</i>`).join('')}</span>` : '';
  });
  // numeri finiti (tutti e 9 giusti al loro posto): il tasto si spegne
  document.querySelectorAll('.sdk-num [data-n]').forEach(b => {
    const n = +b.dataset.n;
    b.classList.toggle('finito', P.val.filter((v, i) => v === n && P.sol[i] === n).length === 9);
    b.classList.toggle('uguale', !!sv && n === sv);
  });
  $('#sdk-matita')?.classList.toggle('on', matita);
  const e = $('#sdk-err'); if (e) e.textContent = P.errori ? `❌ ${P.errori}` : '';
  const t = $('#sdk-t'); if (t) t.textContent = mmss(tempoOra());
}

function ricorda() { storia.push({ i: sel, val: P.val[sel], note: P.note.slice() }); if (storia.length > 200) storia.shift(); }
function metti(n) {
  if (P.finita || sel < 0 || P.fisse[sel]) { vibrate(30); return; }
  sfx.pop();
  if (matita) {
    if (P.val[sel]) return;
    ricorda(); P.note[sel] ^= 1 << n; vibrate(5);
  } else {
    if (P.val[sel] === n) return;
    ricorda(); P.val[sel] = n; P.note[sel] = 0;
    if (n !== P.sol[sel]) { P.errori++; vibrate([60, 40, 60]); }
    else { vibrate(15); for (const j of VICINI[sel]) P.note[j] &= ~(1 << n); }
  }
  salva(); disegna(); controllaFine();
}
function cancella() {
  if (P.finita || sel < 0 || P.fisse[sel] || (!P.val[sel] && !P.note[sel])) return;
  ricorda(); P.val[sel] = 0; P.note[sel] = 0; salva(); disegna();
}
function annulla() {
  const s = storia.pop(); if (!s || P.finita) return;
  P.val[s.i] = s.val; P.note = s.note; sel = s.i; salva(); disegna();
}
function aiuto() {
  if (P.finita) return;
  // la casella scelta (se è vuota o sbagliata), se no una a caso tra quelle da fare
  let i = sel >= 0 && !P.fisse[sel] && P.val[sel] !== P.sol[sel] ? sel : -1;
  if (i < 0) { const vuote = P.val.map((v, k) => k).filter(k => P.val[k] !== P.sol[k]); if (!vuote.length) return; i = vuote[Math.floor(Math.random() * vuote.length)]; }
  sel = i; ricorda();
  P.val[i] = P.sol[i]; P.note[i] = 0; P.aiuti++;
  for (const j of VICINI[i]) P.note[j] &= ~(1 << P.sol[i]);
  vibrate(20); salva(); disegna(); controllaFine();
}
function controllaFine() {
  if (!P.val.every((v, i) => v === P.sol[i])) return;
  ferma();
  P.finita = true;
  const t = Math.round(P.tempo);
  dati.fatti = (dati.fatti || 0) + 1;
  dati.record ||= {};
  const record = !P.aiuti && (!dati.record[P.livello] || t < dati.record[P.livello]);
  if (record) dati.record[P.livello] = t;
  salva();
  sel = -1; disegna();
  sfx.fanfare?.(); confetti({ count: 160 }); vibrate([60, 40, 60, 40, 200]);
  const b = $('#sudoku .sdk-box');
  b.appendChild(el(`<div class="sdk-fine"><div class="sdk-fine-box"><div class="sdk-logo">🎉</div><h2>FATTO!</h2>
    <p>⏱️ ${mmss(t)}${P.errori ? ` · ❌ ${P.errori}` : ''}${P.aiuti ? ` · 💡 ${P.aiuti}` : ''}</p>${record ? '<p class="sdk-rec">🏆 Nuovo record!</p>' : ''}
    <button class="btn big menta" data-a="menu">🧩 Un altro!</button><button class="btn panna" data-a="x">Chiudi</button></div></div>`));
}
