// Pagina per decidere cosa tenere nello shop (non tocca il gioco): gli oggetti veri di albo.js, disegnati con i CSS del gioco.
import { NEGOZIO, COLLEZIONI, SET } from '../../js/albo.js';
import * as AV from '../../js/avatar.js';
import { TOGLI, NUOVI } from './consigli.js';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
if (!AV.haPersonaggi()) await (AV.caricaPersonaggi?.());
const IO = { pg: 'marco', skin: 'maranza' };
const TIPI = { cornice: '🖼️ Cornici', nome: '🌈 Nomi', mossa: '💃 Movenze', titolo: '🏷️ Titoli', animale: '🐾 Animali', podio: '🏆 Podi', tema: '📱 Temi', sfondo: '🎨 Sfondi', aura: '✨ Aure', fumetto: '💬 Fumetti', festa: '🎆 Feste' };
const LARGHI = /^(nome|titolo|fumetto)$/, nuovi = NUOVI.flatMap(n => n[1]);
const legame = new Map(); for (const c of [...COLLEZIONI, ...SET]) for (const id of c.pezzi) legame.set(id, c.nome);
// scelte: { id: { v: 'tieni' | 'togli' | 'modifica' | 'si' | 'no', nota } } — solo quelle diverse dal consiglio
const K = 'caciara-prova-negozio'; let S = {}; try { S = JSON.parse(localStorage.getItem(K)) || {}; } catch (e) {}
const base = o => o.nuovo ? 'no' : TOGLI[o.id] ? 'togli' : 'tieni', stato = o => S[o.id]?.v || base(o);
const salva = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };
const metti = (o, v, nota) => { if (v === base(o)) delete S[o.id]; else S[o.id] = nota ? { v, nota } : { v }; };
let tipo = 'cornice';

function disegno(o) {
  const t = o.tipo, busto = () => `<div class="fg-bub">${AV.renderBust(IO, { size: 64 })}</div>`;
  if (t === 'titolo') return `<span class="tit">${o.e} ${esc(o.nome)}</span>`;
  if (t === 'fumetto') return `<span class="bal">${esc(o.frase || o.nome)}</span>`;
  if (t === 'nome') return `<div class="fg-pl nome-${o.css}"><div class="fg-nm"><span>bomber</span></div></div>`;
  if (t === 'podio' || t === 'festa') return `<div class="fg-podio ${t === 'podio' ? 'podio-' + o.css : ''}">${t === 'festa' ? `<div class="festa festa-${o.css}">${'<i></i>'.repeat(9)}</div>` : ''}${AV.renderAvatar(IO, { size: 128, emote: 'esulta' })}<div class="fg-blk"><span>1</span></div></div>`;
  if (t === 'tema') return `<div class="fg-tel"><span class="ng-tel tematel-${o.css} ${o.scuro ? 'scuro' : ''}"><u></u></span><div>${AV.renderAvatar(IO, { size: 78 })}Sei dentro!</div></div>`;
  if (t === 'animale') return `<div class="fg-pl">${busto()}<i class="pet pet-${o.anim || 'salta'}"${o.tinta ? ` style="filter:${o.tinta}"` : ''}>${o.e}</i></div>`;
  return `<div class="fg-pl ${t}-${o.css}">${t === 'aura' ? `<span class="aura aura-${o.css}">${'<i></i>'.repeat(6)}</span>` : ''}${busto()}</div>`;
}
const SCRITTE = { tieni: 'Tieni', togli: 'Togli', modifica: 'Modifica', si: 'Lo voglio', no: 'Aggiungi?' };
function sotto(o) {
  const v = stato(o); if (S[o.id]?.nota) return `“${esc(S[o.id].nota)}”`;
  if (v === 'togli' && TOGLI[o.id]) return esc(TOGLI[o.id]);
  return [o.solo ? '👑 Solo tuo' : o.raro ? '💎 Raro' : o.premio || o.impresa ? '🏆 Premio' : o.prezzo + ' 💰', legame.has(o.id) ? 'Serve per ' + esc(legame.get(o.id)) : ''].filter(Boolean).join('<br>');
}
const carta = o => { const v = stato(o); return `<div class="og ${v}" data-id="${o.id}"><button class="tocca" aria-label="${esc(o.nome)}: ${SCRITTE[v]}"><span class="vis">${disegno(o)}</span><span class="dati"><b>${o.tipo === 'titolo' || o.tipo === 'fumetto' ? '' : esc(o.nome)}</b><small>${sotto(o)}</small></span></button><div class="piede"><span>${SCRITTE[v]}</span><button data-nota aria-label="Modifica ${esc(o.nome)}">✏️</button></div></div>`; };
const griglia = (l, larga) => `<div class="gri ${larga ? 'larga' : ''}">${l.map(carta).join('')}</div>`;
const sez = (t, extra = '') => `<div class="sez"><h2>${t}</h2>${extra}</div>`;
const dati = t => NEGOZIO.filter(o => o.tipo === t);
function lista() {
  let h;
  if (tipo === 'nuovi') h = NUOVI.map(([t, l]) => sez(t, `<button data-tutti="${NUOVI.findIndex(n => n[0] === t)}">Tutti</button>`) + [l.filter(o => !LARGHI.test(o.tipo)), l.filter(o => LARGHI.test(o.tipo))].map((g, i) => g.length ? griglia(g, i) : '').join('<div style="height:9px"></div>')).join('');
  else {
    const l = dati(tipo), via = l.filter(o => TOGLI[o.id]), altri = l.filter(o => !TOGLI[o.id]), larga = LARGHI.test(tipo);
    const g = [['Toglierei questi', via, '<button data-tieni>Tienili tutti</button>'], ['Terrei questi', altri.filter(o => !o.solo)], ['👑 Terrei questi, solo tuoi', altri.filter(o => o.solo)]];
    h = g.filter(x => x[1].length).map(([t, x, b]) => sez(t, b) + griglia(x, larga)).join('');
  }
  $('#lista').innerHTML = h;
}
function conti() {
  const n = v => NEGOZIO.filter(o => stato(o) === v).length, si = nuovi.filter(o => stato(o) !== 'no').length;
  $('#conto').innerHTML = `${n('togli')} da togliere<br>${n('modifica')} da modificare<br>${si} da aggiungere`;
  $('#tipi').innerHTML = [...Object.entries(TIPI), ['nuovi', '💡 Idee nuove']].map(([k, t]) => { const q = k === 'nuovi' ? 0 : dati(k).filter(o => stato(o) === 'togli').length; return `<button data-tipo="${k}" class="${k === tipo ? 'on' : ''}">${t}${q ? `<em>−${q}</em>` : ''}</button>`; }).join('');
}
const og = id => NEGOZIO.find(o => o.id === id) || nuovi.find(o => o.id === id);
function rifai(o) { const c = document.querySelector(`[data-id="${o.id}"]`), v = stato(o); c.className = 'og ' + v; c.querySelector('small').innerHTML = sotto(o); c.querySelector('.piede span').textContent = SCRITTE[v]; c.querySelector('.tocca').setAttribute('aria-label', `${o.nome}: ${SCRITTE[v]}`); }
function fatto(l) { l.forEach(rifai); salva(); const x = $('#tipi').scrollLeft; conti(); $('#tipi').scrollLeft = x; }

let suNota = null;
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tipo) { tipo = b.dataset.tipo; const x = $('#tipi').scrollLeft; lista(); conti(); $('#tipi').scrollLeft = x; $('#tipi .on').scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo(0, 0); return; }
  if ('tieni' in b.dataset) { const l = dati(tipo).filter(o => TOGLI[o.id] && stato(o) === 'togli'); l.forEach(o => metti(o, 'tieni')); return fatto(l); }
  if (b.dataset.tutti) { const l = NUOVI[b.dataset.tutti][1], v = l.every(o => stato(o) !== 'no') ? 'no' : 'si'; l.forEach(o => metti(o, v)); return fatto(l); }
  const c = b.closest('.og'); if (!c) return; const o = og(c.dataset.id), v = stato(o);
  if ('nota' in b.dataset) { suNota = o; $('#nota h2').textContent = `${o.e} ${o.nome}`; $('#nota textarea').value = S[o.id]?.nota || ''; $('#nota').returnValue = ''; $('#nota').showModal(); return; }
  metti(o, o.nuovo ? (v === 'no' ? 'si' : 'no') : v === 'tieni' ? 'togli' : 'tieni'); fatto([o]);
});
$('#nota').addEventListener('close', () => { const t = $('#nota textarea').value.trim(); if ($('#nota').returnValue === 'ok' && suNota) { metti(suNota, t ? 'modifica' : base(suNota), t); fatto([suNota]); } suNota = null; });
function testo() {
  const con = v => NEGOZIO.filter(o => stato(o) === v), note = [...NEGOZIO, ...nuovi].filter(o => stato(o) === 'modifica');
  return ['SCELTE SHOP', `TOGLI (${con('togli').length}): ${con('togli').map(o => o.id).join(', ') || 'niente'}`, `MODIFICA (${note.length}):${note.map(o => `\n- ${o.id} (${o.nome}): ${S[o.id].nota}`).join('') || ' niente'}`, `AGGIUNGI (${nuovi.filter(o => stato(o) !== 'no').length}): ${nuovi.filter(o => stato(o) !== 'no').map(o => o.id).join(', ') || 'niente'}`].join('\n');
}
$('#copia').addEventListener('click', async () => {
  const t = testo();
  try { await navigator.clipboard.writeText(t); $('#copia').textContent = 'Copiato ✓'; setTimeout(() => { $('#copia').textContent = 'Copia le scelte'; }, 2500); }
  catch (e) { $('#testo textarea').value = t; $('#testo').showModal(); $('#testo textarea').select(); }
});
lista(); conti();
