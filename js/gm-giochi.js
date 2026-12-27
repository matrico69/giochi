// ============================================================
//  gm-giochi.js — il centro del pannello game master (js/gm-nuovo.js) per TUTTI i giochi e per la lobby
//  I giochi non devono fare niente: mandano i comandi di sempre (ctx.setControls, setQuestion, setInfo) e qui si decide DOVE vanno:
//   - `next`, via, inizia… o il primo comando giallo/lilla/menta senza ":" → tasto grande in basso (`primo`)
//   - giusto / sbagliato / passo e simili (GIUDIZI) → tasti giganti     - end → "Termina" in basso a sinistra
//   - "p:<giocatore>" (dopo i ":" c'è l'id di un giocatore) → carta con la faccia
//   - gruppo con ✅ ⬜ 👉 (stessa lettera prima dei ":") → scelte accese o spente     - "Giri: 2" → impostazione
//   - img → figurine da sfogliare     - tutto il resto → tasti piccoli sotto (o grandi, se al centro non c'è altro)
//  Il Quiz di Fabio (`pannelloNuovo: true`) ha le sue regole in gm-nuovo.js.
// ============================================================
import { esc } from './ui.js';

const GIUDIZI = /^((si|no)(:\d+)?|giust[oa]|sbagliat[oa]|valida|bocciata|indovinata|parlato|errore|passo|bip|voto-si|voto-no)$/;
const PRIMI = /^(via|inizia|avanti-cat|via-sfida|via-gioco|reveal)$/;
const FORTI = ['giallo', 'lilla', 'menta'];
const ACCESO = ['✅', '🟢', '👉'], SPENTO = ['⬜', '⚪'];
const LETTERE = 'ABCDEF';
const prefisso = id => id.slice(0, id.indexOf(':'));

/** divide i comandi di un gioco per ruolo */
export function smista(tutti, giocatori) {
  const next = tutti.find(x => x.id === 'next'), ctl = tutti.filter(x => x !== next), liberi = new Set(ctl);
  const prendi = f => { const l = ctl.filter(x => liberi.has(x) && f(x)); l.forEach(x => liberi.delete(x)); return l; };
  const persona = x => x.id.includes(':') && !x.chiedi && giocatori.find(p => p.id === x.id.slice(x.id.indexOf(':') + 1));
  const [fine] = prendi(x => x.id === 'end' && x.style === 'corallo');
  const voto = prendi(x => GIUDIZI.test(x.id));
  const nextForte = next && next.style !== 'panna';
  const primo = nextForte ? next : prendi(x => PRIMI.test(x.id)).slice(0, 1)[0]
    || (c => { liberi.delete(c); return c; })(ctl.find(x => liberi.has(x) && FORTI.includes(x.style) && !x.id.includes(':') && !x.chiedi && !x.foto));
  const facce = prendi(persona).map(x => ({ x, p: persona(x) })), figure = prendi(x => x.img);
  const conPunti = prendi(x => x.id.includes(':') && !x.chiedi);
  const gruppi = new Map();
  for (const x of conPunti) { const k = prefisso(x.id); gruppi.set(k, [...(gruppi.get(k) || []), x]); }
  const scelte = [], opzioni = [];
  for (const l of gruppi.values()) (l.length > 1 && l.some(x => ACCESO.includes(x.icon) || SPENTO.includes(x.icon)) || l.length > 6 ? scelte : opzioni).push(l);
  if (opzioni.flat().length > 1) opzioni.push(prendi(x => /: (sì|no)$/.test(x.label)));
  return { primo, fine, voto, facce, figure, scelte, opzioni: opzioni.flat(), piccoli: [...(next && !nextForte ? [next] : []), ...liberi] };
}

const colonne = n => n > 24 ? 'cinque' : n > 8 ? 'quattro' : n > 4 || n === 3 ? 'tre' : 'due';
const QUANTE = { cinque: 5, quattro: 4, tre: 3, due: 2, una: 1 };
// ogni griglia chiede l'altezza che le serve (`alta` = una riga) e si stringe se non ci sta tutto: il gruppo resta unito al centro
const griglia = (l, html, cl = '', col = colonne(l.length), alta = 84) => l.length ? `<section class="gn-gr gn-fisso ${col} ${cl}" style="--h:${Math.ceil(l.length / QUANTE[col]) * (alta + 15) - 9}px">${l.map(html).join('')}</section>` : '';
const tocco = x => x.id === 'next' ? 'data-f="next"' : `data-a="${esc(x.id)}"`;

function opzione(x) {
  const t = x.label.replace(' (cambia)', ''), m = /^([^:]{2,24}): (.+)$/.exec(t);
  return `<button class="btn ${x.style || 'panna'} gn-opz" ${tocco(x)}><i>${x.icon || ''}</i><span>${m ? `<small>${esc(m[1])}</small><b>${esc(m[2])}</b>` : `<b>${esc(t)}</b>`}</span></button>`;
}
function scelta(x) {
  const su = ACCESO.includes(x.icon) || x.style === 'menta';
  return `<button class="btn ${su ? 'menta' : x.style === 'cielo' ? 'cielo' : 'panna'} gn-v" ${tocco(x)}><span>${su || SPENTO.includes(x.icon) ? '' : x.icon + ' '}${esc(x.label.replace(/: (sì|no)$/, ''))}</span></button>`;
}
function volto({ x, p }, faccia) {
  const i = x.label.indexOf(p.name), prima = x.label.slice(0, Math.max(0, i)).trim();
  let dopo = i < 0 ? x.label : x.label.slice(i + p.name.length).replace(/^[\s:·]+/, '').replace(/^\((.*)\)$/, '$1');
  if (dopo.startsWith('→')) dopo = `${x.icon} ${dopo}`;
  return `<button class="btn ${x.style || 'panna'} gn-c" ${tocco(x)}>${x.img ? `<img src="${esc(x.img)}" alt="">` : faccia(p.id, 56)}<span class="gn-cn"><b>${esc(p.name)}</b>${prima || dopo ? `<small>${esc([prima, dopo].filter(Boolean).join(' · '))}</small>` : ''}</span></button>`;
}

/** la domanda: titolo, testo, risposta giusta, parole vietate, prossima */
export function domandaGioco(q) {
  if (!q) return '';
  const unica = q.risposte?.length === 1 ? q.risposte[0] : '';
  let sopra = q.titolo || (q.numero ? `Domanda ${q.numero}` : ''), testo = q.testo || '';
  if (testo.startsWith('Mima ')) [sopra, testo] = [testo, sopra];            // Mimo: la frase da mimare conta più di chi mima
  if (!testo && !unica && !q.nota && !q.vietate?.length) return `<h3 class="gn-tit">${esc(sopra)}</h3>`;
  const l = testo.length, cl = l > 150 ? 'lungo' : l > 60 ? 'medio' : l < 27 ? 'grossa' : '';
  return `<section class="gn-dom"><div>${sopra ? `<h3>${esc(sopra)}</h3>` : ''}
    ${unica ? `<p class="${l > 150 ? 'lunga' : ''}">${esc(testo)}</p><h2 class="gn-ris">${esc(unica)}</h2>` : testo ? `<h2 class="${cl}">${esc(testo)}</h2>` : ''}
    ${q.vietate?.length ? `<div class="qviet">${q.vietate.map(v => `<span>⛔ ${esc(v)}</span>`).join('')}</div>` : ''}
    ${q.nota ? `<small>💡 ${esc(q.nota)}</small>` : ''}${q.prossima ? `<small class="gn-pros">Prossima: ${esc(q.prossima)}</small>` : ''}</div></section>`;
}

/** tutto quello che si tocca (e gli elenchi) sotto la domanda */
export function centroGioco(q, s, faccia) {
  const pezzi = [];
  let { scelte, opzioni, piccoli } = s;
  if (q?.risposte?.length > 1) pezzi.push(griglia(q.risposte, (t, i) => `<button class="btn panna gn-op ${i === q.corretta ? 'ok' : ''}" disabled><b>${LETTERE[i]}</b><span>${esc(t)}</span>${i === q.corretta ? '<i>✓ giusta</i>' : ''}</button>`, '', 'due', 150));
  if (q?.griglia?.length) pezzi.push(`<section class="qgrid gn-mappa">${q.griglia.map(x => `<span class="g-${esc(x.c)} ${x.ok ? 'ok' : ''}">${x.c === 'x' ? '💀 ' : ''}${esc(x.t)}</span>`).join('')}</section>`);
  let righe = q?.elenco || [];
  if (righe.length) {
    // riga e tasto insieme: "r:2" è la terza riga; o tanti tasti quante sono le righe (Meme: chi vince)
    const tasti = [...scelte.flat(), ...opzioni], r = tasti.filter(x => /^r:\d+$/.test(x.id)), v = tasti.filter(x => x.id.startsWith('v:'));
    const di = i => r.find(x => x.id === 'r:' + i) || (v.length === righe.length ? v[i] : null);
    if (r.length || v.length === righe.length) {
      const usati = new Set(righe.map((_, i) => di(i)).filter(Boolean));
      scelte = scelte.map(l => l.filter(x => !usati.has(x))).filter(l => l.length); opzioni = opzioni.filter(x => !usati.has(x));
      pezzi.push(griglia(righe, (t, i) => { const x = di(i); return `<button class="btn ${t.ok ? 'menta' : 'panna'} gn-r" ${x ? tocco(x) : 'disabled'}><b>${i + 1}</b><span>${esc(t.t.replace(/^\d+\. /, ''))}</span></button>`; }, '', righe.length > 12 ? 'tre' : 'due', 104));
    } else {
      righe = righe.filter(t => !s.facce.some(f => t.t.startsWith(f.p.name + ':')));     // già scritto sotto la faccia
      const lunghe = righe.some(t => t.t.length > 44);
      if (righe.length) pezzi.push(`<ul class="gn-el ${lunghe && righe.length < 6 ? '' : 'due'}" data-scorre="elenco">${righe.map(t => `<li class="${t.ok ? 'ok' : ''}">${esc(t.t)}</li>`).join('')}</ul>`);
    }
  }
  pezzi.push(griglia(opzioni, opzione, 'gn-opzioni', opzioni.length === 4 ? 'due' : opzioni.length > 2 ? 'tre' : opzioni.length === 1 ? 'una' : 'due', 88));
  if (s.facce.length) { const n = s.facce.length; pezzi.push(griglia(s.facce, f => volto(f, faccia), 'carte', n > 8 ? 'cinque' : n > 3 ? 'quattro' : n === 3 ? 'tre' : 'due', 165)); }
  for (const l of scelte) pezzi.push(griglia(l, scelta));
  if (s.figure.length) pezzi.push(`<section class="gn-fig" data-scorre="figure">${s.figure.map(x => `<button class="${x.style === 'menta' ? 'on' : ''}" ${tocco(x)}><img src="${esc(x.img)}" alt="" loading="lazy"><small>${esc(x.label)}</small></button>`).join('')}</section>`);
  const pieno = pezzi.some(Boolean);
  // niente al centro: i comandi rimasti si prendono lo spazio
  if (!pieno && !q && piccoli.length > 1 && !s.voto.length) { pezzi.push(griglia(piccoli, x => `<button class="btn ${x.style || 'panna'} gn-v gn-grande" ${tocco(x)}><span>${x.icon || ''} ${esc(x.label)}</span></button>`, '', piccoli.length > 4 ? 'tre' : 'due', 140)); piccoli = []; }
  return { corpo: pezzi.join(''), piccoli };
}
export const piccolo = x => `<button class="btn ${x.style || 'panna'}" ${tocco(x)}><span>${x.icon || ''} ${esc(x.label)}</span></button>`;

// ---------------- lobby ----------------
// 🗣️ Spiega il gioco: le schermate sulla TV, si toccano per saltare a quella che serve
const centroSpiega = st => `<section class="gn-gr ${st.spiega.voci.length > 6 ? 'tre' : 'due'} gn-voci">${st.spiega.voci.map(([e, t], k) => `<button class="btn ${k === st.spiega.i ? 'giallo' : 'panna'}" data-f="spiega-vai" data-v="${k}"><i>${e}</i><span>${esc(t)}</span></button>`).join('')}</section>
  <section class="gn-pic"><button class="btn panna" data-f="spiega-chiudi"><span>✕ Chiudi</span></button><button class="btn menta" data-f="avvia" data-v="${esc(st.spiega.id)}" ${st.puoIniziare ? '' : 'disabled'}><span>▶️ Inizia a giocare</span></button></section>`;

export function centroLobby(st) {
  if (st.spiega) return centroSpiega(st);
  if (st.screen === 'title') return '<div class="gn-tv"><b>📺</b>La TV è sul titolo</div>';
  const t = st.torneo, conf = 'data-conf';
  const extra = [...(st.vetrina ? ['<button class="btn cielo" data-f="griglia"><span>▦ Tutti i giochi sulla TV</span></button>'] : []),
    ...(st.strumenti || []).map(s => `<button class="btn panna" data-f="avvia" data-v="${esc(s.id)}" ${s.ok ? '' : 'disabled'}><span>${s.icona} ${esc(s.nome)}</span></button>`),
    '<button class="btn panna" data-f="foto-ricordo"><span>📸 Foto</span></button>', `<button class="btn panna" data-f="wrapped" ${conf}="Chiudere la serata e mostrare la CACIARA Wrapped sulla TV?"><span>🎁 Wrapped</span></button>`,
    ...(t ? [] : ['<button class="btn panna" data-f="torneo" data-v="inizia"><span>🏆 Torneo</span></button>'])];
  return `<section class="gn-giochi">${st.games.map(g => `<button class="${st.selected === g.id ? 'on' : ''}" data-f="scegli" data-v="${esc(g.id)}" style="--gc:${esc(g.colore)}"><i>${g.icona}</i><span>${esc(g.nome)}</span></button>`).join('')}</section>
    ${t ? `<section class="gn-torneo"><div><b>🏆 Torneo · ${t.partite.length} ${t.partite.length === 1 ? 'partita' : 'partite'}</b><small>${t.classifica.slice(0, 4).map((r, i) => `${i + 1}° ${esc(r.name)} ${r.punti}`).join(' · ')}</small></div>
      <button class="btn cielo" data-f="torneo" data-v="classifica"><span>📊 Sulla TV</span></button><button class="btn corallo" data-f="torneo" data-v="chiudi" ${conf}="Chiudere il torneo e mostrare il podio finale?"><span>🏁 Chiudi e premia</span></button></section>` : ''}
    <section class="gn-pic">${extra.join('')}</section>`;
}
