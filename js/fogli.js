// ============================================================
//  fogli.js — le pagine che si aprono sotto la testata del telefono:
//  👑 comandi del capo lobby · 🛍️ shop e guardaroba · 🛠️ pannello del creatore.
//  Stile in css/fogli.css. Il telefono (phone.js) passa i suoi dati con initFogli(H).
// ============================================================
import { $, esc, sfx, vibrate, toast } from './ui.js';
import { renderAvatar, renderBust, PG, elencoSkin } from './avatar.js';
import { SFONDI, htmlIcona, apriPaginaIcona } from './icona.js';
import { LIVELLI, classiLook } from './albo.js';
import { soloAttesa } from './scuro.js';
import { mountPalco } from './palco.js';

let H = null, aperto = null, bloccaFino = 0;
const box = k => $('#fg-' + k);
export const foglioAperto = () => aperto;

export function initFogli(h) {
  H = h;
  for (const [k, fai] of [['capo', toccoCapo], ['shop', toccoShop], ['admin', toccoAdmin]]) {
    const b = box(k);
    // si ridisegna solo a dito alzato: se il tasto sparisce mentre lo premi, il tocco va perso
    b.addEventListener('pointerdown', () => { b._giu = true; });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (b._giu) setTimeout(() => { b._giu = false; if (b._dopo) { b._dopo = false; disegna(); } }, 60); });
    b.addEventListener('click', e => { if (Date.now() > bloccaFino) fai(e); });
    b.addEventListener('scroll', e => e.target.classList?.toggle('fg-giu', e.target.scrollTop > 4), true);   // sfuma in alto solo se si è scorso
  }
}
export function apriFoglio(k, daSolo = false) {
  if (!aperto) document.activeElement?.blur?.();
  if (k !== 'admin') chiudiVetrina();
  aperto = k; sh.su = null; document.body.classList.add('fg-aperto');
  if (daSolo) bloccaFino = Date.now() + 450;   // stavi toccando altro: quel dito non deve premere un comando
  if (k === 'admin') adAprendo();
  disegna();
  const b = box(k); b.classList.remove('fg-entra'); void b.offsetWidth; b.classList.add('fg-entra');
}
export function chiudiFoglio() {
  if (!aperto) return;
  chiudiVetrina(); aperto = null; sh.su = null; document.body.classList.remove('fg-aperto'); disegna();
}
export const giraFoglio = k => aperto === k ? chiudiFoglio() : apriFoglio(k);

export function disegna() {
  if (!H) return;
  if ((aperto === 'capo' && !H.sonoCapo) || (aperto === 'admin' && !H.admin)) { aperto = null; document.body.classList.remove('fg-aperto'); }
  for (const [id, k, e] of [['b-ng', 'shop', '🛍️'], ['b-capo', aperto === 'admin' ? 'admin' : 'capo', '👑'], ['b-pil', aperto === 'admin' && !H.sonoCapo ? 'admin' : '-', '⚙️']]) {
    const b = $('#' + id), su = aperto === k, t = su ? '✕' : e;
    b.classList.toggle('fg-x', su); if (b.textContent !== t) b.textContent = t;
  }
  const fatto = { capo: htmlCapo, shop: htmlShop, admin: htmlAdmin };
  for (const k of ['capo', 'shop', 'admin']) { const b = box(k); b.hidden = aperto !== k; if (aperto === k) metti(b, fatto[k]); else if (b._h) { b._h = null; b.innerHTML = ''; } }
  if (aperto === 'admin') { adPin(); adVetrina(); }
  provaTema();
}
const SCORRE = '.fg-voci, .fg-lista, .fg-scorri, .fg-gio, .fg-pag, .fg-gioco';
function metti(b, crea) {
  if (b._giu) { b._dopo = true; return; }
  const h = crea(); if (b._h === h) return;
  const y = b._pos === posto() ? $(SCORRE, b)?.scrollTop : 0, x = $('.fg-tipi', b)?.scrollLeft || 0;
  const scritti = b._pos === posto() ? [...b.querySelectorAll('input[id]')].map(i => [i.id, i.value, i === document.activeElement]) : [];
  b._h = h; b._pos = posto(); b.innerHTML = h;
  const l = $(SCORRE, b); if (l && y) { l.scrollTop = y; l.classList.add('fg-giu'); }
  for (const [id, v, f] of scritti) { const i = $('#' + id, b); if (i) { i.value = v; if (f) i.focus(); } }
  const v = $('.fg-voci .on', b); if (v) v.scrollIntoView({ block: 'nearest' });   // 🗣️ la schermata di adesso si vede sempre
  const c = $('.fg-tipi', b);
  if (c) { c.scrollLeft = x; const s = $('.on', c); if (s && (s.offsetLeft < c.scrollLeft + 14 || s.offsetLeft + s.offsetWidth > c.scrollLeft + c.clientWidth - 14)) c.scrollLeft = s.offsetLeft - 60; }
}
const posto = () => [aperto, sh.tab, sh.tipo, sh.tab === 'icona' && sh.ic?.pg, ad.tab].join();
// ✓ sul tasto premuto: niente avvisi "mandato alla TV" (Marco, 27/12)
function segno(b) { b.classList.remove('fg-fatto'); void b.offsetWidth; b.classList.add('fg-fatto'); setTimeout(() => b.classList.remove('fg-fatto'), 700); }
const barra = (voci, attr) => `<div class="fg-barra">${voci.filter(Boolean).map(([k, e, t, cl = '', x = '']) => `<button data-${attr}="${k}" class="${cl}" ${x}><i>${e}</i>${t}</button>`).join('')}</div>`;
// finestrella con due o più tasti: si chiude toccando fuori
function finestra(html) {
  return new Promise(ok => {
    const v = document.createElement('div'); v.className = 'fg-velo'; v.innerHTML = `<div>${html}</div>`;
    v.onclick = e => { const b = e.target.closest('[data-k]'); if (!b && e.target !== v) return; v.remove(); if (b) sfx.pop(); ok(b?.dataset.k); };
    document.body.appendChild(v);
  });
}
const chiedi = (titolo, testo, si, cl = 'corallo') => finestra(`<h3>${esc(titolo)}</h3>${testo ? `<p>${esc(testo)}</p>` : ''}<div class="fg-due"><button class="btn panna" data-k="">No</button><button class="btn ${cl}" data-k="si">${si}</button></div>`).then(k => k === 'si');

// ============================================================
//  👑 CAPO LOBBY
// ============================================================
const attende = st => st.waitingNext || st.overlay === 'scores' || st.overlay === 'podium';
const finale = c => c.style === 'corallo' && (c.id === 'end' || /🏁|🚪/u.test(c.icon || ''));
// il tasto grande = la cosa da fare adesso: il comando verde del gioco, se no Avanti
const primo = st => { const c = st.game?.controls || []; return c.find(x => x.style === 'menta') || c.find(x => /^(Inizia|Si parte|Si gioca|Arma)/.test(x.label) || x.id === 'avanti') || c.find(x => x.style === 'lilla' && !finale(x)) || null; };
const testa = (g, sotto, extra = '') => `<div class="fg-chi" style="--gc:${g?.colore || '#B98BFF'}"><i>${g?.icona || '🎮'}</i><div><b>${esc(g?.nome || 'Scegli il gioco')}</b>${sotto ? `<small>${esc(sotto)}</small>` : ''}</div>${extra}</div>`;
const grande = (attr, e, t, cl = 'menta', x = '') => `<button class="btn ${cl} fg-go" ${attr} ${x}><i>${e}</i><span>${esc(t)}</span></button>`;

function htmlCapo() {
  const st = H.capo?.stato;
  if (!st) return '<div class="fg-vuoto">Aspetto la TV…</div>';
  if (st.spiega) return htmlSpiega(st);
  const riv = st.rivincita ? `<button class="btn giallo fg-riv" data-c="rivincita">🔁 Rivincita</button>` : '';
  if (st.screen === 'lobby' && !st.waitingNext) {
    const g = st.games.find(x => x.id === st.selected), no = st.overlay ? 'disabled' : '';
    const manca = g && !st.puoIniziare && !st.overlay && (g.gm ? 'Serve l\'iPad' : st.giocatori < g.min ? `Servono ${g.min} giocatori` : '');
    return `<div class="fg-ora fg-carta">${testa(g, manca || `${st.giocatori} ${st.giocatori === 1 ? 'giocatore' : 'giocatori'}`, `<button class="fg-caso" data-c="slot" aria-label="Gioco a caso" ${no}>🎰</button>${st.vetrina ? '<button class="fg-caso" data-c="griglia" aria-label="Tutti i giochi sulla TV">📺</button>' : ''}`)}
        <div class="fg-via">${riv}${g?.spiega ? `<button class="btn cielo fg-spi" data-c="spiega" ${no}>🗣️ Spiega</button>` : ''}<button class="btn menta fg-go" data-c="start" ${st.puoIniziare && !st.overlay ? '' : 'disabled'}>▶ Inizia</button></div></div>
      <div class="fg-giochi">${st.games.map(x => `<button class="fg-g fg-carta ${x.id === st.selected ? 'on' : ''}" data-g="${x.id}" style="--gc:${x.colore || '#B98BFF'}"><i>${x.icona}</i><small lang="it">${esc(CORTI[x.id] || x.nome)}</small></button>`).join('')}</div>`
      + barra([['torneo', '🏆', 'Torneo', st.torneo === null ? '' : 'acceso'], ['foto-ricordo', '📸', 'Foto', '', no], ['wrapped', '🎁', 'Wrapped', '', no]], 'c')
        .replace('</div>', `${(st.strumenti || []).map(s => `<button data-str="${s.id}" ${s.ok ? '' : 'disabled'}><i>${s.icona}</i>${esc(s.nome)}</button>`).join('')}</div>`);
  }
  const g = st.game && { ...st.game, colore: st.game.colore }, giu = st.screen !== 'game' ? '' : barra([['pause', st.paused ? '▶️' : '⏸️', st.paused ? 'Riprendi' : 'Pausa', st.paused ? 'acceso' : ''], ['scores', '📊', 'Classifica', st.overlay === 'scores' ? 'on' : ''], ['lobby', '🏠', 'Lobby']], 'c');
  if (st.paused) return `<div class="fg-gioco"><div class="fg-ora fg-carta">${testa(g, 'In pausa')}</div>${grande('data-c="pause"', '▶️', 'Riprendi', 'giallo')}</div>${giu}`;
  if (attende(st)) return `<div class="fg-gioco"><div class="fg-ora fg-carta">${testa(g || { nome: 'Sulla TV', icona: '📺' }, st.overlay === 'podium' ? 'Podio' : st.overlay === 'scores' ? 'Classifica' : '')}</div>${grande('data-c="next"', '⏭️', 'Avanti')}${riv}</div>${giu}`;
  if (!g) return '<div class="fg-vuoto">Aspetto la TV…</div>';
  const p = primo(st), altri = g.controls.filter(c => c !== p && !finale(c)), fine = g.controls.filter(finale);
  const tasto = (c, cl) => `<button class="btn ${cl || c.style || 'panna'}" data-a="${esc(c.id)}">${c.icon ? c.icon + ' ' : ''}${esc(c.label)}</button>`;
  return `<div class="fg-gioco"><div class="fg-ora fg-carta">${testa(g, '')}</div>
    ${p ? grande(`data-a="${esc(p.id)}"`, p.icon || '▶️', p.label, p.style) : grande('data-c="next"', '⏭️', 'Avanti')}
    <div class="fg-ctl ${altri.length > 5 ? 'tanti' : ''}">${altri.map(c => tasto(c)).join('')}${p ? '<button class="btn panna" data-c="next">⏭️ Avanti</button>' : ''}</div>
    ${fine.map(c => `<button class="btn corallo fg-fine" data-fine="${esc(c.id)}">${c.icon ? c.icon + ' ' : ''}${esc(c.label)}</button>`).join('')}</div>${giu}`;
}
// 🗣️ Spiega il gioco: la TV mostra le schermate vere, da qui si va avanti e indietro
function htmlSpiega(st) {
  const { id, i, voci } = st.spiega, g = st.games.find(x => x.id === id), n = voci.length;
  return `<div class="fg-gioco"><div class="fg-ora fg-carta">${testa(g, `${i + 1} di ${n}`, '<button class="fg-caso" data-sp="chiudi" aria-label="Chiudi">✕</button>')}</div>
      <div class="fg-voci">${voci.map(([e, t], k) => `<button class="fg-carta ${k === i ? 'on' : ''}" data-sp="${k}"><i>${e}</i><b>${esc(t)}</b></button>`).join('')}</div>
      <div class="fg-frecce"><button class="btn panna" data-sp="${i - 1}" ${i ? '' : 'disabled'} aria-label="Indietro">◀</button><button class="btn giallo" data-sp="${i + 1}" ${i < n - 1 ? '' : 'disabled'}>Avanti ▶</button></div></div>
    <button class="btn menta fg-inizia" data-c="start" ${st.puoIniziare ? '' : 'disabled'}>▶ Inizia a giocare</button>`;
}
// nomi più corti solo per le caselle piccole
const CORTI = { prezzo: 'Prezzo Giusto', onda: 'Stessa onda', tram: 'Trauma del Tram', emoji: 'Indovina dall\'Emoji', stage: 'Quiz di Fabio', fuga: 'Fuga dal Pianeta', montagna: 'Sopravvi\u00ADvenza' };

async function toccoCapo(e) {
  const b = e.target.closest('button'); if (!b) return;
  const { c, g, a, str, fine, sp } = b.dataset, st = H.capo?.stato; if (!st) return;
  if (sp) return H.capoCmd(sp === 'chiudi' ? { cmd: 'spiega', azione: 'chiudi' } : { cmd: 'spiega', azione: 'vai', i: Number(sp) });
  if (g) return H.capoCmd({ cmd: 'select', id: g });
  if (str) return H.capoCmd({ cmd: 'start', id: str });
  if (a) { H.capoCmd({ cmd: 'action', id: a }); return segno(b); }
  if (fine) { if (await chiedi('Finire la partita?', '', '🏁 Finisci')) H.capoCmd({ cmd: 'action', id: fine }); return; }
  if (c === 'lobby' && !await chiedi('Tornare alla lobby?', 'Il gioco in corso finisce.', '🏠 Lobby')) return;
  if (c === 'wrapped' && !await chiedi('Chiudere la serata?', 'Parte la Wrapped sulla TV.', '🎁 Wrapped', 'menta')) return;
  if (c === 'torneo') {
    if (st.torneo === null) { H.capoCmd({ cmd: 'torneo', azione: 'inizia' }); return; }
    const k = await finestra('<h3>🏆 Torneo in corso</h3><div class="fg-due"><button class="btn cielo" data-k="classifica">📊 Classifica</button><button class="btn corallo" data-k="chiudi">🏁 Chiudi torneo</button></div>');
    if (!k || (k === 'chiudi' && !await chiedi('Chiudere il torneo?', 'Si va al podio finale.', '🏁 Chiudi'))) return;
    return H.capoCmd({ cmd: 'torneo', azione: k });
  }
  if (c) { H.capoCmd({ cmd: c }); if (c !== 'pause') segno(b); }
}

// ---------- i comandi si aprono e si chiudono da soli ----------
//  - c'è qualcosa da toccare per giocare → si chiudono
//  - la TV aspetta che il capo mandi avanti e sul suo telefono non c'è niente da fare → si aprono
//  Se li chiudi tu, non si riaprono finché non c'è una cosa nuova da mandare avanti.
let vistaPrima = '', toccaPrima = false, gestita = '', tAuto;
function daToccare(m) {
  if (m?.view !== 'game' || soloAttesa(m)) return false;
  for (const e of $('#view').querySelectorAll('*')) {
    if (e.matches('button:not([disabled]), input, textarea, select, canvas, [role="button"]')) return true;
    const s = getComputedStyle(e); if (s.touchAction === 'none' || s.cursor === 'pointer') return true;
  }
  return false;
}
export function valutaCapo() {
  if (!H) return;
  const st = H.capo?.stato, m = H.schermata, chiama = $('#b-capo');
  if (!H.sonoCapo || !st) { chiama.classList.remove('fg-chiama'); return; }
  const tocca = daToccare(m), vista = [m?.view, m?.game, m?.sub].join();
  if (tocca && aperto === 'capo' && (vista !== vistaPrima || !toccaPrima)) { chiudiFoglio(); gestita = ''; }
  vistaPrima = vista; toccaPrima = tocca;
  const verde = st.screen === 'game' && st.game?.controls.find(c => c.style === 'menta');
  // se il gioco ha solo un comando verde (non aspetta "Avanti") non si copre mai una schermata del gioco, es. la carta segreta
  const serve = !st.paused && (attende(st) ? !tocca : !!verde && (m?.view !== 'game' || soloAttesa(m)));
  const chiave = serve ? JSON.stringify([st.game?.nome, st.waitingNext, st.overlay, verde?.id, verde?.label]) : '';
  chiama.classList.toggle('fg-chiama', !st.paused && (attende(st) || serve) && aperto !== 'capo');
  clearTimeout(tAuto);
  if (!serve) { if (!attende(st) && !verde) gestita = ''; return; }
  if (aperto === 'capo') { gestita = chiave; return; }
  if (chiave === gestita || aperto) return;
  tAuto = setTimeout(() => {
    if (aperto || H.occupato()) return;
    gestita = chiave; vibrate(20); apriFoglio('capo', true); chiama.classList.remove('fg-chiama');
  }, attende(st) ? 900 : 500);   // il tempo di leggere cosa è successo
}

// ============================================================
//  🛍️ SHOP E GUARDAROBA
// ============================================================
const TIPI = { cornice: '🖼️ Cornici', nome: '🌈 Nome', mossa: '💃 Movenze', titolo: '🏷️ Titoli', animale: '🐾 Animali', podio: '🏆 Podio', tema: '📱 Tema', scatola: '🎁 Scatole', aura: '✨ Aure', sfondo: '🎨 Sfondo', fumetto: '💬 Fumetti', festa: '🎆 Festa', firma: '👑 Firma' };
const LIV = Object.keys(LIVELLI);
const sh = { tab: 'negozio', tipo: 'cornice', su: null, col: null };
const VUOTA = { monete: 0, possiede: [], indossa: {}, negozio: [], collezioni: [], set: [], imprese: [] };
const B = () => H?.borsa || VUOTA;
const og = id => B().negozio.find(o => o.id === id);
const mio = o => B().possiede.includes(o.id), messo = o => B().indossa[o.tipo] === o.id;
const frase = o => o.libero ? (H.testi().fumetto || o.frase) : o.frase;
const pet = o => `<i class="pet pet-${o.anim || 'salta'}"${o.cicla ? ` data-cicla="${o.cicla.join(' ')}"` : ''}${o.tinta ? ` style="filter:${o.tinta}"` : ''}>${o.e}</i>`;
/** anteprima piccola di un oggetto (stesse classi della TV, da theme.css) */
export const anteprima = o => ({
  cornice: () => `<span class="ng-cor cornice-${o.css}"><i>${o.e}</i></span>`,
  nome: () => `<span class="ng-nome nome-${o.css}"><i><b>${esc(H.me?.name || 'Nome')}</b></i></span>`,
  mossa: () => `<span class="ng-mossa mossa-${o.css}"><i>${o.e}</i></span>`,
  podio: () => `<span class="ng-pod podio-${o.css}"><b>1</b></span>`,
  tema: () => `<span class="ng-tel tematel-${o.css}"><u></u><i>${o.e}</i></span>`,
  animale: () => `<span class="ng-pet">${pet(o)}</span>`,
  sfondo: () => `<span class="ng-sfo sfondo-${o.css}"><i>${o.e}</i></span>`,
  fumetto: () => `<span class="ng-fum"><i>${esc(frase(o))}</i></span>`,
}[o.tipo] || (() => `<span class="e">${o.e}</span>`))();

export function apriShop(tab) {
  if (aperto === 'shop' && !tab) return chiudiFoglio();
  if (tab) sh.tab = tab;
  if (tab === 'icona') sh.ic = null;   // dalla lobby: riparte dal personaggio che hai adesso
  if (sh.tab === 'stats') H.chiediStats();
  apriFoglio('shop');
}
// quello che hai addosso + l'oggetto che stai provando (stesse regole di look() in albo.js)
function lookDi(p) {
  const b = B(), i = { ...b.indossa }; if (p && p.tipo !== 'scatola') i[p.tipo] = p.id;
  const l = {}; for (const t of ['cornice', 'nome', 'mossa', 'podio', 'aura', 'festa', 'sfondo']) { const o = i[t] && og(i[t]); if (o) l[t] = o.css; }
  const t = og(i.titolo), a = og(i.animale), f = og(i.fumetto);
  if (t) l.titolo = t.libero ? (H.testi().titolo ? `✍️ ${H.testi().titolo}` : `${t.e} Il Boss`) : `${t.e} ${t.nome}`;
  if (a) l.animale = a; if (f) l.fumetto = frase(f);
  const set = (b.set || []).find(s => s.pezzi.every(x => Object.values(i).includes(x)));
  if (set) { l.set = set.id; if (l.titolo) l.titolo = `✨ ${l.titolo} ✨`; }
  return l;
}
function scena(p, extra) {
  const l = { ...lookDi(p), ...extra }, t = p?.tipo, av = H.me?.avatar;
  if (t === 'scatola') { const oro = p.scatola?.max > 1000; return `<div class="fg-box">${p.e}</div><div class="fg-prob">${(oro ? [['comune', 10], ['raro', 35], ['epico', 35], ['leggendario', 20]] : [['comune', 60], ['raro', 30], ['epico', 7], ['leggendario', 3]]).map(([k, n]) => `<span style="--lc:${LIVELLI[k].col}">${LIVELLI[k].nome} ${n}%</span>`).join('')}</div>`; }
  if (t === 'podio' || t === 'festa') return `<div class="fg-podio ${l.podio ? 'podio-' + l.podio : ''}">${t === 'festa' ? `<div class="festa festa-${l.festa}">${'<i></i>'.repeat(9)}</div>` : ''}${renderAvatar(av, { size: 128, emote: 'esulta' })}<div class="fg-blk"><span>1</span></div></div>`;
  if (t === 'tema') return `<div class="fg-tel"><span class="ng-tel tematel-${p.css} ${p.scuro ? 'scuro' : ''}"><u></u></span><div>${renderAvatar(av, { size: 78 })}Sei dentro!</div></div>`;
  if (t === 'firma') return `<div class="fg-foto"><div><i>${p.e}</i>${renderAvatar(av, { size: 112 })}</div></div>`;
  const d = innerHeight <= 570 ? 66 : innerHeight <= 670 ? 88 : 116;
  return `<div class="fg-pl ${classiLook(l)}">${l.aura ? `<span class="aura aura-${l.aura}">${'<i></i>'.repeat(6)}</span>` : ''}<div class="fg-bub">${renderBust(av, { size: d })}</div>${l.animale ? pet(l.animale) : ''}${l.fumetto ? `<div class="fg-fumetto">${esc(l.fumetto)}</div>` : ''}<div class="fg-nm"><span>${esc(H.me?.name || '')}</span></div><div class="fg-tit">${esc(l.titolo || '')}</div></div>`;
}
const fonte = o => o.raro ? '💎 Solo nelle scatole' : o.premio ? '🏆 Premio di una collezione' : o.impresa ? '🎯 Premio di un\'impresa' : '';
const prezzo = o => o.solo ? 'Gratis' : fonte(o) ? fonte(o).split(' ')[0] : o.prezzo + ' 💰';
function riga(p) {
  if (!p) return '<div><b>Il tuo look</b><small>Tocca qualcosa per provarlo</small></div>';
  const b = B(), lv = LIVELLI[p.liv] || LIVELLI.comune;
  let sotto = `<small class="fg-liv" style="--lc:${lv.col}">${lv.nome}</small>`, t;
  if (p.tipo === 'scatola') { sotto = `<small>${b.monete < p.prezzo ? `Ti mancano ${p.prezzo - b.monete} 💰` : 'Dentro c\'è una cosa che non hai'}</small>`; t = ['compra', `Apri · ${p.prezzo} 💰`, 'giallo', b.monete < p.prezzo]; }
  else if (mio(p)) t = messo(p) ? ['compra', 'Togli', 'panna'] : ['compra', 'Indossa', 'menta'];
  else if (fonte(p)) { sotto = `<small>${fonte(p)}</small>`; t = p.raro ? ['scatole', '🎁 Scatole', 'lilla'] : ['collezioni', 'Come si vince', 'lilla']; }
  else if (!p.solo && b.monete < p.prezzo) { sotto = `<small>Ti mancano ${p.prezzo - b.monete} 💰</small>`; t = ['compra', `${p.prezzo} 💰`, 'giallo', true]; }
  else t = ['compra', p.solo ? 'Prendi' : `Compra · ${p.prezzo} 💰`, 'giallo'];
  return `<div><b>${esc(p.nome)}</b>${sotto}</div><button class="btn ${t[2]}" data-s="${t[0]}" ${t[3] ? 'disabled' : ''}>${t[1]}</button>`;
}
// 🛍️ negozio = quello che NON hai ancora (le scatole restano) · 👗 guardaroba = quello che hai. Dal più comune al più raro
const inLista = t => B().negozio.filter(o => o.tipo === t && (sh.tab === 'guardaroba' ? t !== 'scatola' && mio(o) : t === 'scatola' || !mio(o)))
  .sort((x, y) => LIV.indexOf(x.liv) - LIV.indexOf(y.liv) || (x.prezzo || 0) - (y.prezzo || 0));
const nomeDi = id => { const o = og(id); return o ? `${o.e} ${o.nome}` : '🔒'; };
const TAB = { negozio: ['🛍️', 'Shop'], guardaroba: ['👗', 'Guardaroba'], collezioni: ['🏆', 'Collezioni'], icona: ['📱', 'Icona'], stats: ['📊', 'Tu'] };

function icona() {
  if (!PG.personaggi[sh.ic?.pg]) { const a = H.me?.avatar || {}, pg = PG.personaggi[a.pg] ? a.pg : Object.keys(PG.personaggi)[0], sk = PG.personaggi[pg]?.skin || {}; sh.ic = { pg, skin: sk[a.skin] ? a.skin : Object.keys(sk)[0], sf: 0 }; }
  return sh.ic;
}

function htmlShop() {
  const b = B(), mon = `<span class="fg-mon">${b.monete} 💰</span>`; let h;
  if (sh.tab === 'negozio' || sh.tab === 'guardaroba') {
    const tipi = Object.keys(TIPI).filter(t => inLista(t).length);
    if (!tipi.includes(sh.tipo)) sh.tipo = tipi[0];
    const p = sh.su && og(sh.su), l = sh.tipo ? inLista(sh.tipo) : [];
    h = `<div class="fg-palco fg-carta">${mon}<div class="fg-scena">${scena(p)}</div><div class="fg-riga">${riga(p)}</div></div>
      <div class="fg-tipi">${tipi.map(t => `<button data-tipo="${t}" class="${t === sh.tipo ? 'on' : ''}">${TIPI[t]}</button>`).join('')}</div>
      <div class="fg-lista ${/^(nome|titolo|fumetto)$/.test(sh.tipo) ? 'larga' : ''}">${l.map(o => `<button class="fg-o fg-carta t-${o.tipo} ${sh.su === o.id ? 'on' : ''} ${mio(o) && messo(o) ? 'su' : ''} ${!mio(o) && (fonte(o) || (!o.solo && b.monete < o.prezzo)) ? 'no' : ''}" data-o="${o.id}" style="--lc:${(LIVELLI[o.liv] || LIVELLI.comune).col}">${o.tipo === 'titolo' ? '' : anteprima(o)}<b>${o.tipo === 'titolo' ? o.e + ' ' : ''}${esc(o.nome)}</b>${mio(o) ? messo(o) ? '<small>Indossato</small>' : '' : `<small>${prezzo(o)}</small>`}</button>`).join('')
        || `<div class="fg-vuoto">${sh.tab === 'guardaroba' ? 'È ancora vuoto: compra qualcosa nello shop! 🛍️' : 'Hai già tutto! 🎉'}</div>`}</div>`;
  } else if (sh.tab === 'icona') {
    // l'icona sulla Home: parte dal tuo personaggio, ma si può scegliere qualsiasi look
    const i = icona(), pp = PG.personaggi, skin = pp[i.pg]?.skin || {};
    h = `<div class="fg-palco fg-carta"><div class="fg-scena ic-casa">${htmlIcona(i)}<b>Caciara</b></div>
        <div class="fg-riga"><div><b>${esc(pp[i.pg]?.nome || '')}</b><small>${esc(skin[i.skin]?.nome || '')}</small></div><button class="btn menta" data-s="icona">Mettila sulla Home</button></div></div>
      <div class="fg-sf">${SFONDI.map(([a, b], n) => `<button data-sf="${n}" class="${n === i.sf ? 'on' : ''}" style="background:radial-gradient(${a},${b})" aria-label="Sfondo ${n + 1}"></button>`).join('')}</div>
      <div class="fg-tipi">${Object.entries(pp).map(([k, p]) => `<button data-icpg="${k}" class="${k === i.pg ? 'on' : ''}">${esc(p.nome)}</button>`).join('')}</div>
      <div class="fg-lista">${elencoSkin(i.pg).map(k => [k, skin[k]]).map(([k, s]) => `<button class="fg-o fg-carta t-icona ${k === i.skin ? 'on' : ''}" data-icsk="${k}">${htmlIcona({ ...i, skin: k })}<b>${esc(s.nome)}</b></button>`).join('')}</div>`;
  } else if (sh.tab === 'collezioni') {
    const ha = c => c.pezzi.filter(id => b.possiede.includes(id)).length, pezzo = (id, su = '') => `<button data-pezzo="${id}" class="${b.possiede.includes(id) ? 'ok' : ''} ${su}">${esc(nomeDi(id))}</button>`;
    const fila = (id, e, nome, n, tot, sotto, ok = n >= tot, dentro = '') => `<div class="fg-col fg-carta ${ok ? 'ok' : ''}"><button data-col="${id}"><i>${e}</i><div><b>${esc(nome)}</b><u style="--p:${Math.round(n / tot * 100)}%"></u><small>${sotto}</small></div><em>${ok ? '✓' : `${n}/${tot}`}</em></button>${dentro && sh.col === id ? `<div class="fg-pezzi">${dentro}</div>` : ''}</div>`;
    h = `<div class="fg-scorri"><h3>Collezioni</h3>${(b.collezioni || []).map(c => fila(c.id, c.e, c.nome, ha(c), c.pezzi.length, `Premio: ${esc(nomeDi(c.premio))}`, b.possiede.includes(c.premio), c.pezzi.map(x => pezzo(x)).join('') + pezzo(c.premio, 'premio'))).join('')}
      <h3>Set a tema</h3>${(b.set || []).map(c => fila('s-' + c.id, c.e, c.nome, ha(c), c.pezzi.length, c.pezzi.every(x => Object.values(b.indossa).includes(x)) ? '✨ Indossato' : 'Indossali tutti insieme', ha(c) >= c.pezzi.length, c.pezzi.map(x => pezzo(x)).join(''))).join('')}
      <h3>Imprese</h3>${(b.imprese || []).map(m => fila('i-' + m.id, m.e, m.nome, m.val, m.ob, `Premio: ${esc(nomeDi(m.premio))}`, m.val >= m.ob, m.premio ? pezzo(m.premio, 'premio') : '')).join('') || '<div class="fg-vuoto">Gioca una partita per vederle</div>'}</div>`;
  } else {
    // tutto in una schermata, senza scorrere: i riquadri si dividono l'altezza che c'è (Marco, 27/12)
    const st = H.stats, pc = n => st.partite ? `<em>${Math.round(n / st.partite * 100)}%</em>` : '';
    // i quattro riquadri ci sono sempre, anche ancora vuoti: così la pagina è piena con qualsiasi profilo
    const chi = (t, e, x, sotto) => `<div class="fg-carta ${x ? '' : 'nes'}"><h4>${t}</h4><p><i>${e}</i><span>${x ? esc(x.nome) : 'Ancora nessuno'}</span></p>${x ? `<small>${sotto(x)}</small>` : ''}</div>`;
    h = !st ? `<div class="fg-vuoto fg-alto">${st === false ? 'Ancora niente: gioca una partita e torna qui! 🎲' : 'Carico…'}</div>` : `<div class="fg-tu">
      <div class="tre">${[[st.partite, 'Partite', ''], [st.vittorie, 'Vittorie', pc(st.vittorie)], [st.podi, 'Podi', pc(st.podi)]].map(([n, t, x]) => `<div class="fg-carta"><b>${n}</b><small>${t}${x}</small></div>`).join('')}</div>
      <div class="sei fg-carta">${[[st.punti, 'Punti'], [st.serate, 'Serate'], [st.serieMax, 'Vinte di fila'], [`${st.oggetti}<u>/${st.oggettiTot}</u>`, 'Oggetti'], [`${st.collezioni}<u>/${st.collezioniTot}</u>`, 'Collezioni'], [st.ultimi, 'Volte ultimo']].map(([n, t]) => `<div><b>${n}</b><small>${t}</small></div>`).join('')}</div>
      <div class="chi">${chi('Giochi di più a', st.preferito?.icona || '🎲', st.preferito, x => `${x.n} ${x.n === 1 ? 'partita' : 'partite'}`)}${chi('Vinci di più a', st.migliore?.icona || '🏆', st.migliore, x => `${x.vinte} su ${x.n}`)}${chi('Perdi spesso con', '😈', st.nemesi, x => `${x.sopra} a ${x.sotto}`)}${chi('Batti spesso', '😇', st.vittima, x => `${x.sotto} a ${x.sopra}`)}</div>
      <div class="med fg-carta"><h4>🎖️ Medaglie</h4><div>${st.medaglie.map(m => `<span>${esc(m.nome)} ×${m.n}</span>`).join('') || '<small>Ancora nessuna</small>'}</div></div>
      <div class="gio fg-carta"><h4>Partite per gioco</h4><div>${st.giochi.map(g => `<span><i>${g.icona}</i>${g.n}</span>`).join('') || '<small>Ancora nessuna</small>'}</div></div></div>`;
  }
  return h + barra(Object.entries(TAB).map(([k, [e, t]]) => [k, e, t, k === sh.tab ? 'on' : '']), 'tab');
}
// il tema che provi si vede su tutto il telefono, poi torna il tuo
function provaTema() { const p = aperto === 'shop' && sh.su && og(sh.su); H.temaTel(p?.tipo === 'tema' ? p.css : undefined); }
// toccando un oggetto cambiano solo la scena e il bordo: la lista resta ferma dov'è
function prova(id) {
  const b = box('shop'); sh.su = sh.su === id ? null : id;
  const p = sh.su && og(sh.su);
  $('.fg-scena', b).innerHTML = scena(p); $('.fg-riga', b).innerHTML = riga(p);
  b.querySelectorAll('[data-o]').forEach(x => x.classList.toggle('on', x.dataset.o === sh.su));
  b._h = htmlShop(); provaTema();
}
function vaiA(id) {
  const o = og(id); if (!o) return;
  sh.tab = mio(o) ? 'guardaroba' : 'negozio'; sh.tipo = o.tipo; sh.su = o.id; disegna();
  box('shop').querySelector(`[data-o="${id}"]`)?.scrollIntoView({ block: 'center' });
}
function toccoShop(e) {
  const b = e.target.closest('button'); if (!b) return;
  const { o, tipo, tab, col, pezzo, s, sf, icpg, icsk } = b.dataset;
  sfx.pop(); vibrate(15);
  if (o) return prova(o);
  if (pezzo) return vaiA(pezzo);
  if (tipo) { sh.tipo = tipo; sh.su = null; }
  if (tab) { sh.tab = tab; sh.su = null; if (tab === 'stats') H.chiediStats(); }
  if (sf) icona().sf = +sf;
  if (icpg) Object.assign(icona(), { pg: icpg, skin: elencoSkin(icpg)[0] });
  if (icsk) icona().skin = icsk;
  if (s === 'icona') return apriPaginaIcona(icona(), H.chiSono());
  if (col) sh.col = sh.col === col ? null : col;
  if (s === 'scatole') { sh.tab = 'negozio'; sh.tipo = 'scatola'; sh.su = null; }
  if (s === 'collezioni') { const x = sh.su, bo = B(); sh.tab = 'collezioni'; sh.su = null; const c = bo.collezioni.find(y => y.premio === x), im = bo.imprese.find(y => y.premio === x); sh.col = c?.id || (im && 'i-' + im.id) || null; disegna(); return $(`[data-col="${sh.col}"]`)?.scrollIntoView({ block: 'center' }); }
  if (s === 'compra' && sh.su) { b.disabled = true; setTimeout(() => { b.disabled = false; }, 1200); return H.manda({ t: 'negozio', id: sh.su }); }   // compra, indossa o togli: decide la TV
  disegna();
}

// ============================================================
//  🛠️ PANNELLO DEL CREATORE: scegli chi, poi cosa
// ============================================================
const ad = { vetrina: false, av: null, tab: 'gente', chi: '', titolo: '', fumetto: '' };
let pad = null;
function adAprendo() { const t = H.testi(); ad.titolo = t.titolo || ''; ad.fumetto = t.fumetto || ''; }
export const adminSbagliato = () => pad?.reset('PIN sbagliato', true);
function adPin() { const p = $('.pin-box', box('admin')); if (p && !p.firstChild) pad = H.tastierino(p, pin => H.sbloccaAdmin(pin)); }
function htmlAdmin() {
  const A = H.admin;
  if (ad.vetrina && A.schermo === 'game') ad.vetrina = false;   // è partito un gioco
  if (!A.sbloccato) return '<div class="fg-pin"><h2>🛠️ Rimetti il tuo PIN</h2><div class="pin-box"></div></div>';
  const bt = (k, t, cl = 'panna', x = '') => `<button class="btn ${cl}" data-a="${k}" ${x}>${t}</button>`, alt = (k, e, t, cl = '') => `<button data-a="${k}" class="${cl}"><i>${e}</i>${t}</button>`;
  const sez = (t, d) => `<div class="fg-sez fg-carta"><b>${t}</b>${d}</div>`;
  if (ad.vetrina) return '<div class="fg-vet"></div><button class="btn panna fg-vetx" data-a="vetrina-chiudi">✕ Chiudi la vetrina</button>';
  let h;
  if (ad.tab === 'gente') {
    const g = A.lista.find(x => x.id === ad.chi); if (!g) ad.chi = '';
    h = `<div class="fg-gio"><button class="fg-p fg-carta ${g ? '' : 'on'}" data-chi=""><i>👥</i><b>TUTTI</b><small>${A.lista.length} in stanza</small></button>${A.lista.map(p => `<button class="fg-p fg-carta ${p === g ? 'on' : ''} ${p.on || p.local ? '' : 'off'}" data-chi="${esc(p.id)}">${renderBust(p.avatar, { size: 52, animato: false })}<b>${esc(p.name)}</b><small>${p.monete} 💰</small>${p.capo ? '<em>👑</em>' : ''}</button>`).join('')}</div>
      <div class="fg-fai fg-carta"><div class="fg-quale">${g ? renderBust(g.avatar, { size: 44, animato: false }) : ''}<div><b>${g ? esc(g.name) : 'TUTTI'}</b><small>${g ? `${g.monete} 💰 · ${g.local ? '📺 senza telefono' : g.pin ? '🔑 PIN' : 'niente PIN'}${g.on || g.local ? '' : ' · scollegato'}` : 'Un regalo per ognuno'}</small></div></div>
      ${g ? `<div class="fg-tre">${bt('monete', '−50 💰', 'panna', 'data-n="-50"')}${bt('monete', '+50 💰', 'giallo', 'data-n="50"')}${bt('monete', '+200 💰', 'giallo', 'data-n="200"')}</div>
        <div class="fg-alt">${g.local ? '' : alt('regalo', '🎁', 'Regalo')}${!A.gm && !g.local && !g.capo ? alt('capo', '👑', 'Capo') : ''}${g.pin && !g.local ? alt('sudoku', '🧩', 'Sudoku', g.sudoku ? 'on' : '') : ''}${g.pin ? alt('azzera-pin', '🔑', 'Via PIN') : ''}${g.io ? '' : alt('rimuovi', '🚪', 'Togli', 'rosso')}</div>` : bt('monete-tutti', '+50 💰 a tutti', 'giallo')}</div>`;
  } else if (ad.tab === 'tv') h = `<div class="fg-pag">${sez('📣 Annuncio', `<div class="fg-scr"><input id="ad-ann" maxlength="80" placeholder="Scrivi un messaggio…" autocomplete="off">${bt('annuncio', 'Manda', 'giallo')}</div>`)}
      ${sez('🌧️ Fai piovere', `<div class="fg-emo">${['🎉', '💰', '❤️', '🔥', '😂', '🍕', '⭐', '👑', '💩', '🎈'].map(e => `<button data-a="pioggia" data-e="${e}">${e}</button>`).join('')}</div>`)}
      ${A.schermo === 'game' ? '' : bt('vetrina', '🕴️ Vetrina dei personaggi', 'menta', 'style="min-height:64px;flex:none"')}
      <div class="fg-due">${bt('coriandoli', '🎊 Coriandoli', 'rosa')}${bt('tema', '🎨 Cambia tema', 'lilla')}</div></div>`;
  else if (ad.tab === 'serata') h = `<div class="fg-pag">${sez(A.schermo === 'game' ? '🎮 In gioco' : '🏠 In lobby', `<div class="fg-due">${A.schermo === 'game' ? bt('pausa', A.pausa ? '▶️ Riprendi' : '⏸️ Pausa', 'giallo') + bt('lobby', '🏠 Lobby', 'corallo') : bt('slot', '🎰 Gioco a caso', 'giallo') + bt('foto-ricordo', '📸 Foto ricordo', 'cielo') + bt('wrapped', '🎁 Wrapped', 'lilla')}</div>`)}
      ${sez('🎵 Audio', `<div class="fg-due">${A.musicaMia ? bt('musica-gioco', '🎮 Musica del gioco', 'menta') + bt('apri-music', '🍎 Apri Music') : bt('musica-mia', '🍎 Metto la mia')}${bt('emote-mute', A.emoteMute ? '🔔 Riaccendi emote' : '🔕 Zitte le emote', A.emoteMute ? 'menta' : 'panna')}</div>`)}
      ${sez('🔧 Stanza', `<div class="fg-due">${bt('aggiorna', '🔄 Aggiorna tutti')}${bt('nuovo-codice', '🔑 Nuovo codice')}</div>`)}</div>`;
  else h = `<div class="fg-pag"><div class="fg-palco fg-carta solo"><div class="fg-scena">${scenaFrasi()}</div></div>
      ${sez('🏷️ Titolo sotto il nome', `<div class="fg-scr"><input id="ad-titolo" data-t="titolo" maxlength="30" value="${esc(H.testi().titolo || '')}" autocomplete="off">${bt('titolo', 'Salva', 'giallo')}</div>`)}
      ${sez('💬 Frase del fumetto', `<div class="fg-scr"><input id="ad-fumetto" data-t="fumetto" maxlength="60" value="${esc(H.testi().fumetto || '')}" autocomplete="off">${bt('fumetto', 'Salva', 'giallo')}</div>`)}</div>`;
  return h + barra([['gente', '👥', 'Giocatori'], ['tv', '📺', 'Sulla TV'], ['serata', '🎮', 'Serata'], ['io', '✍️', 'Le tue frasi']].map(([k, e, t]) => [k, e, t, k === ad.tab ? 'on' : '']), 'tab');
}
const scenaFrasi = () => scena(null, { titolo: ad.titolo && '✍️ ' + ad.titolo, fumetto: ad.fumetto });
document.addEventListener('input', e => { const t = e.target.dataset?.t; if (aperto !== 'admin' || !t || !e.target.closest('#fg-admin')) return; ad[t] = e.target.value; $('.fg-scena', box('admin')).innerHTML = scenaFrasi(); });
// 🕴️ vetrina: il personaggio in grande sulla TV, si comanda da qui (l'emote suona dalla TV)
function adVetrina() {
  const v = $('.fg-vet', box('admin')); if (!v || v.firstChild) return;
  const manda = av => { ad.av = av; H.manda({ t: 'admin', cmd: 'passerella', av }); };
  const p = mountPalco(v, { avatar: ad.av || H.me?.avatar, nome: false, muto: true, onChange: manda, onEmote: () => H.manda({ t: 'admin', cmd: 'passerella-emote' }) });
  manda(p.avatar);
}
function chiudiVetrina() { if (ad.vetrina) { ad.vetrina = false; H.manda({ t: 'admin', cmd: 'passerella' }); } }
async function toccoAdmin(e) {
  const b = e.target.closest('button'); if (!b || b.closest('.pin-box, .vp')) return;
  const { chi, tab, a, n } = b.dataset, manda = m => H.manda({ t: 'admin', ...m });
  sfx.pop(); vibrate(20);
  if (chi !== undefined) { ad.chi = chi; return disegna(); }
  if (tab) { ad.tab = tab; if (tab === 'io') adAprendo(); return disegna(); }
  if (!a) return;
  if (a === 'vetrina') { ad.vetrina = true; return disegna(); }
  if (a === 'vetrina-chiudi') { chiudiVetrina(); return disegna(); }
  const id = ad.chi, chiE = H.admin.lista.find(x => x.id === id)?.name || '';
  if (a === 'musica-mia') { manda({ cmd: a, on: true }); setTimeout(() => { location.href = 'music://'; }, 400); return; }
  if (a === 'musica-gioco') return manda({ cmd: 'musica-mia', on: false });
  if (a === 'apri-music') { location.href = 'music://'; return; }
  if (a === 'annuncio') { const i = $('#ad-ann'), t = i.value.trim(); if (!t) return i.focus(); manda({ cmd: a, testo: t }); i.value = ''; return segno(b); }
  if (a === 'titolo' || a === 'fumetto') { const t = $('#ad-' + a).value.trim(); manda({ cmd: 'testo-libero', quale: a, testo: t }); return segno(b); }
  const D = {
    lobby: ['Tornare alla lobby?', 'La partita in corso finisce.', '🏠 Lobby'], wrapped: ['Chiudere la serata?', 'Parte la Wrapped sulla TV.', '🎁 Wrapped', 'menta'], 'monete-tutti': ['Regalare 50 💰 a tutti?', '', 'Sì, offro io', 'giallo'],
    rimuovi: [`Togliere ${chiE}?`, 'Esce dalla stanza.', '🚪 Togli'], 'azzera-pin': [`Azzerare il PIN di ${chiE}?`, 'Ne sceglierà uno nuovo.', '🔑 Azzera'], aggiorna: ['Ricaricare tutti?', 'TV, iPad e telefoni ripartono.', '🔄 Ricarica'], 'nuovo-codice': ['Cambiare il codice della stanza?', '', '🔑 Cambia'],
  }[a];
  if (D && !await chiedi(...D)) return;
  manda({ cmd: a, id, n: Number(n) || 0, e: b.dataset.e }); if (b.isConnected) segno(b);
}
