// ============================================================
//  INDOVINA CHI 🔍
//  Sul telefono compare un tabellone di 24 mostriciattoli.
//  A turno si fa UNA domanda (sì/no) scelta dalla lista: la
//  risposta la dà il gioco, in automatico, ed esce sulla TV.
//  Si abbattono le facce col dito (o con la bacchetta 🪄).
//  Quando sei sicuro: "Indovino!" e tocchi la faccia.
//  Modalità:
//   - Sfida 1 contro 1: ognuno ha il suo personaggio segreto,
//     indovina per primo quello dell'altro. Se sbagli, perdi.
//   - Tutti contro il mistero: un solo personaggio segreto per
//     tutti; chi indovina per primo vince, chi sbaglia è fuori.
// ============================================================
import { renderBust, renderAvatar, COLORI } from '../../js/avatar.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const N = 24;

// ---------- caratteristiche e domande ----------
const TRATTI = {
  specie: {
    nome: 'Chi è', e: '🐾', v: {
      blob: 'È una Polpetta?', gatto: 'È un Micio?', orso: 'È un Orsetto?', coniglio: 'È un Coniglio?',
      mostro: 'È un Mostrino?', alieno: 'È un Alieno?', fantasma: 'È un Fantasmino?', goccia: 'È una Goccia?',
    },
  },
  colore: {
    nome: 'Colore', e: '🎨', v: {
      rosa: 'È rosa?', corallo: 'È rosso?', pesca: 'È arancione?', giallo: 'È giallo?',
      prato: 'È verde?', cielo: 'È azzurro?', lilla: 'È viola?', nuvola: 'È bianco?',
    },
  },
  occhi: {
    nome: 'Occhi', e: '👀', v: {
      tondi: 'Ha gli occhi tondi?', grandi: 'Ha gli occhioni luccicanti?', felici: 'Ha gli occhi felici ad arco?',
      stelline: 'Ha gli occhi a stella?', assonnati: 'Ha gli occhi assonnati?', occhiolino: "Fa l'occhiolino?",
    },
  },
  bocca: {
    nome: 'Bocca', e: '👄', v: {
      sorriso: 'Fa un sorriso?', aperta: 'Ha la bocca spalancata?', gatto: 'Ha la bocca da gattino?',
      dentino: 'Ha un dentino fuori?', o: 'Ha la bocca a O?', lingua: 'Fa la linguaccia?',
    },
  },
  accessorio: {
    nome: 'Accessori', e: '🎩', v: {
      corona: 'Ha la corona?', fiocco: 'Ha un fiocco?', festa: 'Ha il cappellino da festa?', occhiali: 'Ha gli occhiali?',
      cuffie: 'Ha le cuffie?', fiore: 'Ha un fiore?', berretto: 'Ha un berretto?', aureola: "Ha l'aureola?",
    },
  },
};
const EXTRA = { 'acc:si': 'Ha qualche accessorio?' };
const NOMI = ['Gigi', 'Pino', 'Tina', 'Ugo', 'Lalla', 'Bubu', 'Zeno', 'Nina', 'Otto', 'Mimì', 'Pepe', 'Rita', 'Tato', 'Lulù', 'Dodo', 'Fufi', 'Gegè', 'Bice',
  'Ciro', 'Elsa', 'Furio', 'Gaia', 'Ivo', 'Kiki', 'Lino', 'Mina', 'Nico', 'Olga', 'Rocco', 'Sisi', 'Teo', 'Vale', 'Wanda', 'Zoe', 'Brio', 'Cocò', 'Tobia', 'Pia', 'Ernesto', 'Fiamma'];

// vero se il mostrino av risponde "sì" alla domanda q
export function risponde(av, q) {
  if (q === 'acc:si') return av.accessorio !== 'nessuno';
  const [k, v] = q.split(':');
  return av[k] === v;
}
export const testoDomanda = q => EXTRA[q] || TRATTI[q.split(':')[0]]?.v[q.split(':')[1]] || q;

function creaTabellone() {
  const scegli = (obj, n) => shuffle(Object.keys(obj)).slice(0, n);
  const specie = scegli(TRATTI.specie.v, 5), colori = scegli(TRATTI.colore.v, 6);
  const occhi = scegli(TRATTI.occhi.v, 4), bocca = scegli(TRATTI.bocca.v, 4), acc = scegli(TRATTI.accessorio.v, 5);
  const visti = new Set(), board = [];
  const r = a => a[Math.floor(Math.random() * a.length)];
  for (let tent = 0; board.length < N && tent < 5000; tent++) {
    const av = { specie: r(specie), colore: r(colori), occhi: r(occhi), bocca: r(bocca), accessorio: Math.random() < .3 ? 'nessuno' : r(acc) };
    const k = Object.values(av).join('|');
    if (visti.has(k)) continue;
    visti.add(k); board.push(av);
  }
  const nomi = shuffle(NOMI);
  return board.map((av, i) => ({ av, nome: nomi[i] }));
}
// domande utili per questo tabellone (escluse quelle che dicono sempre sì o sempre no)
function domandeDi(board) {
  const out = [];
  for (const [k, t] of Object.entries(TRATTI)) for (const v of Object.keys(t.v)) {
    const q = `${k}:${v}`, n = board.filter(b => risponde(b.av, q)).length;
    if (n > 0 && n < board.length) out.push({ q, g: k });
  }
  const n = board.filter(b => risponde(b.av, 'acc:si')).length;
  if (n > 0 && n < board.length) out.push({ q: 'acc:si', g: 'accessorio' });
  return out;
}

export default {
  nome: 'Indovina Chi',
  icona: '🔍',
  colore: '#63B8FF',
  descrizione: 'Domande sì/no per scoprire il mostriciattolo segreto. 1 contro 1 o tutti insieme',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('ich-on');
    const { esc, sfx } = ctx;
    const PUNTI = 1;

    let modo = 'sfida';               // sfida | tutti
    let sfidanti = [];                // id dei due in sfida
    let fase = 'impostazioni';        // impostazioni | gioco | fine-round
    let round = 0, board = [], domande = [];
    let gioc = [];                    // [{ id, target, mio, piedi, fuori }]
    let turno = 0, storia = [], mistero = null;
    let tOut = null;
    const vinte = new Map();

    const conTel = p => p && !p.local && p.connected !== false;
    const G = id => gioc.find(g => g.id === id);
    const P = id => ctx.player(id);
    const attivi = () => gioc.filter(g => !g.fuori);
    const chiTurno = () => gioc[turno];
    const nomeDi = i => board[i]?.nome || '?';

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function schermataImpostazioni() {
      clearTimeout(tOut); fase = 'impostazioni';
      ctx.setQuestion(null); ctx.markPlayers({});
      const list = ctx.players().filter(conTel);
      sfidanti = sfidanti.filter(id => list.some(p => p.id === id));
      ctx.stage.innerHTML = `<div class="ich"><div class="ich-setup">
        <h1 class="ich-title">🔍 Indovina Chi</h1>
        <p class="ich-sub">Domande sì/no per scoprire il mostriciattolo segreto</p>
        <div class="ich-modi">
          <button class="ich-modo ${modo === 'sfida' ? 'on' : ''}" data-m="sfida"><span>⚔️</span><b>Sfida 1 contro 1</b><small>Ognuno ha il suo segreto: indovina quello dell'altro</small></button>
          <button class="ich-modo ${modo === 'tutti' ? 'on' : ''}" data-m="tutti"><span>👥</span><b>Tutti contro il mistero</b><small>Un solo segreto per tutti: chi indovina per primo vince</small></button>
        </div>
        ${modo === 'sfida' ? `<p class="ich-hint">Scegli i due sfidanti (${sfidanti.length}/2)</p>
          <div class="ich-pick">${list.map(p => `<button class="ich-pl ${sfidanti.includes(p.id) ? 'on' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 84 })}<span>${esc(p.name)}</span></button>`).join('') || '<p class="ich-hint">Nessun telefono collegato</p>'}</div>`
          : `<p class="ich-hint">Giocano tutti i ${list.length} telefoni collegati</p>`}
        <button class="btn big menta" data-a="via">▶ Si gioca</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      S.querySelectorAll('.ich-pl').forEach(b => b.onclick = () => azione('p:' + b.dataset.id));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(modo === 'sfida' ? `Sfida 1 contro 1 · scelti ${sfidanti.length}/2` : 'Tutti contro il mistero');
      ctx.setControls([
        { id: 'via', label: 'Si gioca!', icon: '▶️', style: 'lilla' },
        { id: 'm:sfida', label: 'Sfida 1 contro 1', icon: modo === 'sfida' ? '✅' : '⚔️', style: modo === 'sfida' ? 'menta' : 'panna' },
        { id: 'm:tutti', label: 'Tutti contro il mistero', icon: modo === 'tutti' ? '✅' : '👥', style: modo === 'tutti' ? 'menta' : 'panna' },
        ...(modo === 'sfida' ? [
          ...list.map(p => ({ id: 'p:' + p.id, label: p.name, icon: sfidanti.includes(p.id) ? '✅' : '⚔️', style: sfidanti.includes(p.id) ? 'menta' : 'panna' })),
          { id: 'caso', label: 'Due a caso', icon: '🎲', style: 'cielo' },
        ] : []),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: 'Indovina Chi', text: 'Il game master sta preparando… 🔍', emoji: '🔍' });
    }

    // ======================================================
    //  NUOVO ROUND
    // ======================================================
    function nuovoRound() {
      clearTimeout(tOut);
      const list = ctx.players().filter(conTel);
      let ids;
      if (modo === 'sfida') {
        ids = sfidanti.filter(id => list.some(p => p.id === id));
        if (ids.length !== 2) { sfx.wrong(); ctx.setInfo('Scegli due sfidanti col telefono'); return schermataImpostazioni(); }
      } else {
        ids = list.map(p => p.id);
        if (ids.length < 1) { sfx.wrong(); return schermataImpostazioni(); }
      }
      round++; board = creaTabellone(); domande = domandeDi(board); storia = [];
      const segreti = shuffle([...board.keys()]);
      if (modo === 'sfida') {
        const [a, b] = ids;
        gioc = [{ id: a, mio: segreti[0], target: segreti[1] }, { id: b, mio: segreti[1], target: segreti[0] }];
        mistero = null;
      } else {
        mistero = segreti[0];
        gioc = shuffle(ids).map(id => ({ id, mio: null, target: mistero }));
      }
      gioc.forEach(g => { g.piedi = N; g.fuori = false; });
      turno = Math.floor(Math.random() * gioc.length);
      fase = 'gioco';
      sfx.whoosh();
      disegna();
      inviaTutti();
      for (const p of ctx.players()) if (!G(p.id) && !p.local) ctx.phoneWait(p.id, { title: 'Guardi la sfida 🍿', text: 'Segui le domande sulla TV', emoji: '🔍' });
      aggiornaGM();
    }

    function datiTel(g, extra = {}) {
      const c = chiTurno();
      return {
        round, modo, board, domande, mio: g.mio, fuori: g.fuori,
        turno: fase === 'gioco' && c?.id === g.id, chiTurno: P(c?.id)?.name || '',
        avversario: modo === 'sfida' ? P(gioc.find(x => x.id !== g.id)?.id)?.name : null,
        ultima: storia[0] || null, ...extra,
      };
    }
    function inviaTutti(extra) { for (const g of gioc) if (conTel(P(g.id))) ctx.sendTo(g.id, 'board', datiTel(g, extra)); }

    // ======================================================
    //  TV
    // ======================================================
    function disegna() {
      const c = chiTurno();
      const latoHTML = (g, i) => {
        const p = P(g.id); if (!p) return '';
        return `<div class="ich-lato l${i} ${c?.id === g.id && fase === 'gioco' ? 'on' : ''}" data-id="${g.id}">
          <div class="ich-fig">${renderAvatar(p.avatar, { size: 230, animato: true })}</div>
          <b>${esc(p.name)}</b><span class="ich-piedi"><i>${g.piedi}</i> in piedi</span>
          ${c?.id === g.id && fase === 'gioco' ? '<span class="ich-tocca">TOCCA A TE</span>' : ''}</div>`;
      };
      const tab = `<div class="ich-tab">${board.map((b, i) => `<div class="ich-m" data-i="${i}">${renderBust(b.av, { size: 70, animato: false })}<span>${esc(b.nome)}</span></div>`).join('')}</div>`;
      const q = `<div class="ich-q"></div><div class="ich-storia"></div>`;
      if (modo === 'sfida') {
        ctx.stage.innerHTML = `<div class="ich ich-gioco sfida">${latoHTML(gioc[0], 0)}<div class="ich-centro">${tab}${q}</div>${latoHTML(gioc[1], 1)}</div>`;
      } else {
        ctx.stage.innerHTML = `<div class="ich ich-gioco tutti">
          <div class="ich-fila">${gioc.map(g => { const p = P(g.id); return p ? `<div class="ich-chip ${c?.id === g.id ? 'on' : ''} ${g.fuori ? 'fuori' : ''}" data-id="${g.id}">${renderBust(p.avatar, { size: 56 })}<div><b>${esc(p.name)}</b><small>${g.fuori ? '❌ fuori' : `<i>${g.piedi}</i> in piedi`}</small></div></div>` : ''; }).join('')}</div>
          <div class="ich-centro">${tab}${q}</div></div>`;
      }
      disegnaDomanda();
      ctx.markPlayers(Object.fromEntries(gioc.map(g => [g.id, c?.id === g.id])));
    }
    function disegnaDomanda(nuova) {
      const box = ctx.stage.querySelector('.ich-q'); if (!box) return;
      const u = storia[0], c = chiTurno();
      box.className = 'ich-q' + (u ? (u.r ? ' si' : ' no') : '') + (nuova ? ' nuova' : '');
      box.innerHTML = u
        ? `<small>${esc(u.chi)} chiede</small><h2>${esc(u.t)}</h2><div class="ich-r">${u.r ? 'SÌ ✅' : 'NO ❌'}</div>`
        : `<small>Si comincia!</small><h2>${esc(P(c?.id)?.name || '')} fa la prima domanda</h2>`;
      const s = ctx.stage.querySelector('.ich-storia');
      if (s) s.innerHTML = storia.slice(1, 6).map(x => `<span class="${x.r ? 'si' : 'no'}">${esc(x.chi)}: ${esc(x.t)} <b>${x.r ? 'Sì' : 'No'}</b></span>`).join('');
    }
    function aggiornaPiedi(g) {
      const el = ctx.stage.querySelector(`[data-id="${g.id}"] i`);
      if (el) { el.textContent = g.piedi; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      aggiornaGM();
    }

    // ======================================================
    //  MOSSE
    // ======================================================
    function chiedi(p, q) {
      const g = G(p.id);
      if (fase !== 'gioco' || chiTurno()?.id !== p.id || !domande.some(d => d.q === q)) return;
      const r = risponde(board[g.target].av, q);
      storia.unshift({ chi: p.name, id: p.id, q, t: testoDomanda(q), r });
      r ? sfx.correct() : sfx.wrong();
      ctx.emote(p.id, r ? 'esulta' : 'sorpreso', 1500);
      prossimo(true);
    }
    function prossimo(nuova) {
      const n = gioc.length;
      for (let k = 1; k <= n; k++) { const i = (turno + k) % n; if (!gioc[i].fuori) { turno = i; break; } }
      disegna(); disegnaDomanda(nuova);
      inviaTutti();
      aggiornaGM();
    }
    function indovina(p, i) {
      const g = G(p.id);
      if (fase !== 'gioco' || chiTurno()?.id !== p.id || !(i >= 0 && i < board.length)) return;
      const giusto = i === g.target;
      storia.unshift({ chi: p.name, id: p.id, q: 'indovina', t: `È ${nomeDi(i)}?`, r: giusto });
      if (giusto) return fineRound(g, i);
      sfx.buzzer(); ctx.emote(p.id, 'triste', 2500);
      if (modo === 'sfida') return fineRound(gioc.find(x => x.id !== g.id), i, g);
      g.fuori = true;
      ctx.sendTo(p.id, 'board', datiTel(g));
      if (!attivi().length) return fineRound(null, i, g);
      prossimo(true);
    }

    function fineRound(vincitore, provato, sbagliato) {
      fase = 'fine-round'; clearTimeout(tOut);
      if (vincitore) { ctx.addPoints(vincitore.id, PUNTI); vinte.set(vincitore.id, (vinte.get(vincitore.id) || 0) + 1); ctx.emote(vincitore.id, 'esulta', 3500); }
      if (vincitore) { sfx.fanfare(); ctx.confetti({ count: 90 }); }
      const vp = vincitore && P(vincitore.id), sp = sbagliato && P(sbagliato.id);
      const rivela = modo === 'sfida' ? gioc.map(g => ({ p: P(g.id), i: g.mio })) : [{ p: null, i: mistero }];
      ctx.stage.innerHTML = `<div class="ich"><div class="ich-fine">
        ${sp ? `<p class="ich-sbagli">❌ ${esc(sp.name)} ha detto ${esc(nomeDi(provato))}… sbagliato!</p>` : ''}
        <h1 class="ich-title small">${vp ? `🏆 Vince ${esc(vp.name)}!` : '😶 Nessuno ci è arrivato'}</h1>
        <div class="ich-segreti">${rivela.map(x => `<div class="ich-seg">
          ${x.p ? `<small>il segreto di ${esc(x.p.name)}</small>` : '<small>il mistero era</small>'}
          <div class="ich-segfig">${renderAvatar(board[x.i].av, { size: 220, emote: 'saluta' })}</div>
          <b>${esc(nomeDi(x.i))}</b></div>`).join('')}</div>
        ${vp ? `<p class="ich-sub">+${PUNTI} punto a ${esc(vp.name)}</p>` : ''}
      </div></div>`;
      for (const g of gioc) {
        const vinto = vincitore?.id === g.id;
        ctx.phoneWait(g.id, { title: vinto ? 'Hai vinto! 🏆' : vp ? `Vince ${vp.name}` : 'Nessuno ci è arrivato', text: modo === 'sfida' ? `Il segreto dell'avversario era ${nomeDi(g.target)}` : `Il mistero era ${nomeDi(mistero)}`, emoji: vinto ? '🏆' : '🔍', mood: vinto ? 'felice' : 'triste' });
      }
      ctx.markPlayers({});
      ctx.setQuestion(null);
      ctx.setInfo(vp ? `Vince ${vp.name}` : 'Round finito');
      ctx.setControls([
        { id: 'nuovo', label: 'Un altro round', icon: '🔄', style: 'lilla' },
        ...(modo === 'sfida' ? [{ id: 'scambia', label: 'Nuovi sfidanti', icon: '⚔️', style: 'panna' }] : []),
        { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
    }

    // ======================================================
    //  iPad
    // ======================================================
    function aggiornaGM() {
      if (fase !== 'gioco') return;
      const c = chiTurno();
      ctx.setInfo(`🔍 Tocca a ${P(c?.id)?.name || '?'} · ${gioc.map(g => `${P(g.id)?.name}: ${g.fuori ? 'fuori' : g.piedi}`).join(' · ')}`);
      ctx.setQuestion({
        titolo: modo === 'sfida' ? '🤫 I segreti' : `🤫 Il mistero: ${nomeDi(mistero)}`,
        testo: modo === 'sfida' ? gioc.map(g => `${P(g.id)?.name}: ${nomeDi(g.mio)}`).join(' · ') : nomeDi(mistero),
        elenco: storia.slice(0, 8).map(s => ({ t: `${s.chi}: ${s.t} → ${s.r ? 'Sì' : 'No'}`, ok: s.r })),
        nota: 'Le risposte le dà il gioco da solo. Puoi saltare il turno se qualcuno si blocca.',
      });
      ctx.setControls([
        { id: 'salta', label: `Salta il turno di ${P(c?.id)?.name || '?'}`, icon: '⏭️', style: 'panna' },
        { id: 'nuovo', label: 'Ricomincia il round', icon: '🔄', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
    }

    function fine() {
      clearTimeout(tOut); fase = 'fine';
      const best = Math.max(0, ...vinte.values());
      if (best > 0) for (const [id, n] of vinte) if (n === best) ctx.medaglia(id, { emoji: '🔍', nome: 'Detective', desc: `${n} ${n === 1 ? 'round vinto' : 'round vinti'}` });
      ctx.setControls([]); ctx.setQuestion(null); ctx.markPlayers({});
      ctx.end();
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('m:')) { modo = id.slice(2); sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('p:')) {
          const pid = id.slice(2);
          sfidanti = sfidanti.includes(pid) ? sfidanti.filter(x => x !== pid) : [...sfidanti, pid].slice(-2);
          sfx.click(); return schermataImpostazioni();
        }
        if (id === 'caso') { sfidanti = shuffle(ctx.players().filter(conTel)).slice(0, 2).map(p => p.id); sfx.click(); return schermataImpostazioni(); }
      }
      switch (id) {
        case 'via': if (fase === 'impostazioni') nuovoRound(); break;
        case 'nuovo': if (fase === 'gioco' || fase === 'fine-round') nuovoRound(); break;
        case 'scambia': case 'impostazioni': if (fase === 'fine-round') { if (id === 'scambia') sfidanti = []; schermataImpostazioni(); } break;
        case 'salta': if (fase === 'gioco') { sfx.whoosh(); prossimo(false); } break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
        case 'next':
          if (fase === 'impostazioni') nuovoRound();
          else if (fase === 'fine-round') nuovoRound();
          break;
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'chiedi') chiedi(p, d.q);
        else if (d.a === 'indovina') indovina(p, Number(d.i));
        else if (d.a === 'piedi' && fase === 'gioco' && d.round === round) { const g = G(p.id); if (g) { g.piedi = Math.max(0, Math.min(N, Number(d.n) || 0)); aggiornaPiedi(g); } }
      },
      onPlayerJoin(p) {
        if (fase === 'impostazioni') schermataImpostazioni();
        else if (fase === 'gioco' && G(p.id)) ctx.sendTo(p.id, 'board', datiTel(G(p.id)));
      },
      destroy() { clearTimeout(tOut); document.body.classList.remove('ich-on'); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, data, api) { telefono(view, data, api); },
};

// ----------------------------------------------------------
//  TELEFONO
// ----------------------------------------------------------
function telefono(view, data, api) {
  css();
  const root = api.root, esc = api.esc;
  if (view !== 'board') return;
  const S = (window.__icTel ||= { round: null, giu: new Set(), sheet: false, prova: false });
  if (S.round !== data.round) { S.round = data.round; S.giu = new Set(); S.prova = false; S.sheet = false; }
  if (!data.turno) { S.prova = false; S.sheet = false; }
  const d = data, B = d.board;
  const manda = () => api.send({ a: 'piedi', n: B.length - S.giu.size, round: d.round });
  const mia = d.ultima && d.ultima.q !== 'indovina' && (d.modo === 'tutti' || d.ultima.id === api.me?.id) && d.ultima;
  if (d.turno && !S._avvisato) { api.vibrate([120, 60, 120]); }
  S._avvisato = d.turno;

  const gruppi = {};
  for (const x of d.domande) (gruppi[x.g] ||= []).push(x.q);

  root.innerHTML = `<div class="icp ${d.turno ? 'turno' : ''} ${d.fuori ? 'fuori' : ''} ${S.prova ? 'prova' : ''}">
    <div class="icp-top">
      ${d.mio != null ? `<div class="icp-mio">${renderBust(B[d.mio].av, { size: 46, animato: false })}<div><small>il tuo segreto</small><b>${esc(B[d.mio].nome)}</b></div></div>` : ''}
      <div class="icp-st">${d.fuori ? '❌ Sei fuori da questo round' : d.turno ? (S.prova ? '🎯 Tocca chi pensi che sia' : '👉 <b>Tocca a te!</b>') : `⏳ Tocca a <b>${esc(d.chiTurno)}</b>`}</div>
    </div>
    ${d.ultima ? `<div class="icp-ult ${d.ultima.r ? 'si' : 'no'}"><span>${esc(d.ultima.chi)}: ${esc(d.ultima.t)}</span><b>${d.ultima.r ? 'SÌ' : 'NO'}</b>${mia ? '<button class="icp-magia" title="Abbatti chi non c\'entra">🪄</button>' : ''}</div>` : ''}
    <div class="icp-tab">${B.map((b, i) => `<button class="icp-m ${S.giu.has(i) ? 'giu' : ''}" data-i="${i}">${renderBust(b.av, { size: 58, animato: false })}<span>${esc(b.nome)}</span></button>`).join('')}</div>
    ${d.turno && !d.fuori ? (S.prova
      ? '<div class="icp-bar"><button class="btn panna" data-b="annulla">↩️ Annulla</button></div>'
      : '<div class="icp-bar"><button class="btn lilla" data-b="domanda">❓ Fai una domanda</button><button class="btn corallo" data-b="indovino">🎯 Indovino!</button></div>') : '<p class="icp-nota">Tocca le facce per abbatterle</p>'}
    ${S.sheet ? `<div class="icp-sheet"><div class="icp-sh">
      <div class="icp-shh"><b>Che domanda fai?</b><button data-b="chiudi">✕</button></div>
      ${Object.entries(gruppi).map(([g, qs]) => `<h4>${TRATTI[g].e} ${TRATTI[g].nome}</h4><div class="icp-qs">${qs.map(q => {
        const [k, v] = q.split(':');
        const ico = k === 'colore' ? `<i class="sw" style="background:${COLORI[v]}"></i>` : '';
        return `<button class="icp-qb" data-q="${q}">${ico}${esc(testoDomanda(q))}</button>`;
      }).join('')}</div>`).join('')}
    </div></div>` : ''}
    <div class="icp-conf" hidden></div>
  </div>`;

  const ridisegna = () => telefono(view, data, api);
  root.querySelectorAll('.icp-m').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.i);
    if (S.prova) {
      const c = root.querySelector('.icp-conf');
      c.hidden = false;
      c.innerHTML = `<div class="icp-cbox">${renderAvatar(B[i].av, { size: 150, emote: 'sorpreso' })}<h3>È ${esc(B[i].nome)}?</h3>
        <p>${d.modo === 'sfida' ? 'Se sbagli, perdi il round!' : 'Se sbagli, sei fuori dal round!'}</p>
        <div class="icp-cb"><button class="btn panna" data-c="no">No, aspetta</button><button class="btn menta" data-c="si">Sì, è lui!</button></div></div>`;
      c.querySelector('[data-c="no"]').onclick = () => { c.hidden = true; };
      c.querySelector('[data-c="si"]').onclick = () => { api.vibrate(40); api.send({ a: 'indovina', i }); S.prova = false; c.innerHTML = '<div class="icp-cbox"><h3>🥁 Vediamo…</h3></div>'; };
      return;
    }
    if (d.fuori) return;
    S.giu.has(i) ? S.giu.delete(i) : S.giu.add(i);
    b.classList.toggle('giu', S.giu.has(i));
    api.vibrate(12); manda();
  });
  const btn = (k, f) => { const b = root.querySelector(`[data-b="${k}"]`); if (b) b.onclick = f; };
  btn('domanda', () => { S.sheet = true; api.sfx.pop(); ridisegna(); });
  btn('chiudi', () => { S.sheet = false; ridisegna(); });
  btn('indovino', () => { S.prova = true; api.sfx.pop(); ridisegna(); });
  btn('annulla', () => { S.prova = false; ridisegna(); });
  root.querySelectorAll('.icp-qb').forEach(b => b.onclick = () => { S.sheet = false; api.vibrate(30); api.send({ a: 'chiedi', q: b.dataset.q }); root.querySelector('.icp-sheet')?.remove(); });
  const mg = root.querySelector('.icp-magia');
  if (mg) mg.onclick = () => {
    // abbatte chi non è compatibile con la risposta (e con tutte le mie risposte prima)
    B.forEach((b, i) => { if (risponde(b.av, mia.q) !== mia.r) S.giu.add(i); });
    api.vibrate([20, 30, 20]); api.sfx.pop(); manda(); ridisegna();
  };
}
