// ============================================================
//  SPIE 🕵️ — a squadre, stile "nomi in codice" (17/12/2026, richiesta di Marco)
//  - Sulla TV una griglia 5×5 di parole. Ogni parola nasconde un agente rosso, blu,
//    un passante o l'ASSASSINO.
//  - Ogni squadra ha un CAPITANO (cambia a ogni partita) che vede la mappa segreta sul
//    telefono e dà un indizio: UNA parola + un numero (quante carte c'entrano).
//  - I compagni toccano le carte sul telefono: quando la maggioranza della squadra sceglie
//    la stessa carta, si gira. Proprio agente = si continua (fino a numero+1 tentativi),
//    agente avversario o passante = turno finito, ASSASSINO = partita persa.
//  - Vince chi trova per primo tutti i suoi agenti.
//  Punti in classifica: +1 a ogni membro per ogni suo agente trovato, +3 a chi vince la partita.
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MAIU = w => String(w || '').trim().toLocaleUpperCase('it-IT');
const senzaAccenti = w => MAIU(w).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const EMO = { 0: '🕵️', 1: '🕵️', n: '🧍', x: '💀' };

import { mescolaNuovi, visto, giaVisto } from '../../js/mazzo.js';
import { nomiSquadre, salvaNomeSquadra, nomiBaseSquadre, controlliNomi } from '../../js/squadre.js';

export default {
  nome: 'Spie',
  icona: '🕵️',
  colore: '#5AA9FF',
  descrizione: 'A squadre: il capitano vede la mappa segreta e dà UNA parola e un numero. Trovate i vostri agenti… ma non l\'assassino!',
  collegamento: true,
  minGiocatori: 4,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('sx-on');
    const cfg = await ctx.loadJSON('parole.json');
    const PAROLE = [...new Set(cfg.parole.map(MAIU))];
    const SQ = nomiSquadre();
    const { esc, sfx, renderBust } = ctx;

    const squadra = new Map();          // pid -> 0 | 1
    const capGiro = [0, 0];             // chi fa il capitano, a giro
    const capitano = [null, null];      // pid
    const vinte = [0, 0];
    const stats = new Map();            // pid -> { trovati, indizi, assassino }
    let fase = 'squadre';               // squadre | indizio | cerca | fineboard | fine
    let board = [], attiva = 0, chiInizia = Math.random() < .5 ? 0 : 1, partite = 0;
    let indizio = null, resti = 0, tentati = 0, k = 0;   // k = numero del turno (per scartare tocchi vecchi)
    let segni = new Map();              // pid -> indice carta
    let storia = [];                    // indizi dati: {s, w, n}
    let appena = -1, esitoT = null, giraT = null, msgFine = '';

    const st = pid => { if (!stats.has(pid)) stats.set(pid, { trovati: 0, indizi: 0, assassino: 0 }); return stats.get(pid); };
    const conTel = p => p && !p.local && p.connected !== false;
    const membri = s => ctx.players().filter(p => squadra.get(p.id) === s);
    const cap = s => ctx.player(capitano[s]);
    const cercatori = s => membri(s).filter(p => conTel(p) && p.id !== capitano[s]);
    const pronteSquadre = () => [0, 1].every(s => membri(s).filter(conTel).length >= 2);
    const restanti = s => board.filter(c => c.c === s && !c.rev).length;
    const nomeN = n => n === 'inf' ? '∞' : String(n);

    function assicura(p) {
      if (squadra.has(p.id)) return;
      const a = membri(0).length, b = membri(1).length;
      squadra.set(p.id, a <= b ? 0 : 1);
    }
    function mischia() { shuffle(ctx.players()).forEach((p, i) => squadra.set(p.id, i % 2)); }
    function scegliCapitani() {
      for (const s of [0, 1]) {
        const lista = membri(s).filter(conTel);
        capitano[s] = lista.length ? lista[capGiro[s]++ % lista.length].id : null;
      }
    }
    const squadreBarra = () => ctx.squadre?.(Object.fromEntries(ctx.players().map(p => [p.id, { i: squadra.get(p.id), emoji: SQ[squadra.get(p.id)]?.emoji }])));

    // ======================================================
    //  SQUADRE
    // ======================================================
    function schermataSquadre() {
      fase = 'squadre';
      ctx.players().forEach(assicura);
      squadreBarra();
      ctx.setQuestion(null); ctx.markPlayers({});
      const ok = pronteSquadre();
      ctx.stage.innerHTML = `<div class="sx"><div class="sx-setup">
        <h1 class="sx-title">🕵️ Spie</h1>
        <p class="sx-sub">Formate due squadre! Tocca un giocatore per cambiarlo di squadra</p>
        <div class="sx-teams">${[0, 1].map(s => `
          <div class="sx-team t${s}">
            <h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2>
            <div class="sx-mem">${membri(s).map(p => `<button class="sx-pl" data-id="${p.id}">${renderBust(p.avatar, { size: 84 })}<span>${esc(p.name)}</span>${p.local ? '<i title="senza telefono">📺</i>' : ''}</button>`).join('') || '<p class="sx-empty">Nessuno…</p>'}</div>
          </div>`).join('<div class="sx-vs">VS</div>')}</div>
        <p class="sx-warn">${ok ? 'A ogni partita il capitano cambia · il capitano vede la mappa segreta sul telefono' : '⚠️ Servono almeno 2 giocatori col telefono per squadra'}</p>
        <div class="sx-row">
          <button class="btn panna" data-a="mischia">🔀 Mischia</button>
          <button class="btn big menta" data-a="inizia" ${ok ? '' : 'disabled'}>▶ ${partite ? 'Riprendi' : 'Inizia'}</button>
        </div>
      </div></div>`;
      ctx.stage.querySelectorAll('.sx-pl').forEach(b => b.onclick = () => cambia(b.dataset.id));
      ctx.stage.querySelectorAll('.sx-team h2').forEach((h, i) => { h.title = 'Clicca per cambiare nome'; h.style.cursor = 'pointer'; h.onclick = () => { const v = prompt(`Nome della squadra ${SQ[i].emoji} (vuoto = nome base)`, SQ[i].nome); if (v !== null) rinomina(i, v); }; });
      ctx.stage.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`Squadre: ${SQ[0].nome} ${membri(0).length} · ${SQ[1].nome} ${membri(1).length}`);
      ctx.setControls([
        ...ctx.players().map(p => { const s = squadra.get(p.id); return { id: 'p:' + p.id, label: `${p.name} → ${SQ[1 - s].nome}`, icon: SQ[s].emoji, style: s ? 'cielo' : 'rosa' }; }),
        ...controlliNomi(SQ),
        { id: 'mischia', label: 'Mischia squadre', icon: '🔀', style: 'panna' },
        { id: 'inizia', label: partite ? 'Riprendi' : 'Inizia la partita', icon: '▶️', style: ok ? 'menta' : 'panna' },
        { id: 'end', label: partite ? 'Termina partita' : 'Esci dal gioco', icon: partite ? '🏁' : '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players()) inviaVista(p);
    }
    function cambia(pid) {
      if (!squadra.has(pid)) return;
      squadra.set(pid, 1 - squadra.get(pid));
      sfx.click(); schermataSquadre();
    }
    function rinomina(i, v) {
      salvaNomeSquadra(i, v ?? '');
      Object.assign(SQ[i], nomiSquadre()[i]);
      sfx.pop(); schermataSquadre();
    }

    // ======================================================
    //  PARTITA (una griglia)
    // ======================================================
    async function nuovaPartita() {
      if (!pronteSquadre()) { ctx.toast?.('Servono 2 giocatori col telefono per squadra'); return schermataSquadre(); }
      partite++;
      scegliCapitani();
      squadreBarra();
      const parole = shuffle(mescolaNuovi('spie', PAROLE).slice(0, 25));   // prima le parole mai uscite
      parole.forEach(w => visto('spie', w));
      const colori = shuffle([...Array(9).fill(chiInizia), ...Array(8).fill(1 - chiInizia), ...Array(7).fill('n'), 'x']);
      board = parole.map((w, i) => ({ w, c: colori[i], rev: false, da: null }));
      attiva = chiInizia; chiInizia = 1 - chiInizia;
      storia = []; indizio = null; segni = new Map(); appena = -1;
      fase = 'intro';
      ctx.setControls([]); ctx.setQuestion(null);
      ctx.phoneWait(null, { title: `Partita ${partite}`, text: 'Guarda la TV 📺', emoji: '🕵️' });
      await ctx.intermezzo('round', { titolo: `Partita ${partite}`, sottotitolo: `Capitani: ${cap(0)?.name || '?'} e ${cap(1)?.name || '?'} · inizia ${SQ[attiva].nome}`, durata: 2600 });
      if (!ctx.alive || fase !== 'intro') return;
      chiediIndizio();
    }

    function chiediIndizio() {
      fase = 'indizio'; indizio = null; segni = new Map(); tentati = 0; k++;
      if (!conTel(cap(attiva))) scegliCapitanoAttivo();
      disegna();
      for (const p of ctx.players()) inviaVista(p);
      controlliGM();
      sfx.whoosh();
    }
    function scegliCapitanoAttivo() {
      const lista = membri(attiva).filter(conTel);
      if (lista.length) capitano[attiva] = lista[capGiro[attiva]++ % lista.length].id;
    }

    function daiIndizio(wRaw, nRaw, da) {
      if (fase !== 'indizio') return 'Non è il momento';
      const w = MAIU(wRaw).replace(/\s+/g, ' ');
      if (!w) return 'Scrivi una parola';
      if (w.includes(' ')) return 'Una parola sola!';
      if (w.length > 20) return 'Troppo lunga';
      const ws = senzaAccenti(w);
      const vietata = board.find(c => !c.rev && (senzaAccenti(c.w) === ws || (ws.length >= 4 && senzaAccenti(c.w).startsWith(ws)) || (senzaAccenti(c.w).length >= 4 && ws.startsWith(senzaAccenti(c.w)))));
      if (vietata) return `Non puoi usare ${vietata.w} (o un pezzo di una parola sul tavolo)`;
      const n = nRaw === 'inf' ? 'inf' : Math.max(0, Math.min(9, Math.round(Number(nRaw)) || 0));
      indizio = { w, n, s: attiva, chi: da };
      storia.push({ s: attiva, w, n });
      if (da) st(da).indizi++;
      resti = n === 'inf' || n === 0 ? Infinity : n + 1;
      fase = 'cerca'; k++; segni = new Map();
      sfx.pop();
      ctx.emote(capitano[attiva], 'saluta', 1500);
      disegna(true);
      for (const p of ctx.players()) inviaVista(p);
      controlliGM();
      return null;
    }

    function segna(p, i, kk) {
      if (fase !== 'cerca' || kk !== k) return;
      if (squadra.get(p.id) !== attiva || p.id === capitano[attiva]) return;
      const c = board[i]; if (!c || c.rev) return;
      if (segni.get(p.id) === i) segni.delete(p.id); else segni.set(p.id, i);
      sfx.pop();
      const n = cercatori(attiva).length;
      const serve = Math.floor(n / 2) + 1;
      const quanti = [...segni.values()].filter(x => x === i).length;
      if (segni.get(p.id) === i && quanti >= serve) return gira(i, p.id);
      disegnaSegni();
      for (const q of membri(attiva)) inviaVista(q);
    }

    function gira(i, chi) {
      const c = board[i]; if (!c || c.rev || fase !== 'cerca') return;
      fase = 'gira';
      // un attimo di suspense: la carta trema, poi si gira
      disegnaSegni();
      ctx.stage.querySelector(`.sx-card[data-i="${i}"]`)?.classList.add('trema');
      sfx.tick?.();
      for (const q of ctx.players()) ctx.phoneWait(q.id, { title: c.w, text: 'Si gira…', emoji: '🤞' });
      clearTimeout(giraT);
      giraT = setTimeout(() => {
        if (!ctx.alive) return;
        c.rev = true; c.da = attiva; appena = i; tentati++;
        segni = new Map();
        const mio = c.c === attiva;
        if (c.c === 0 || c.c === 1) membri(c.c).forEach(p => ctx.addPoints(p.id, 1, { silent: true }));
        if (mio) {
          if (chi) st(chi).trovati++;
          if (indizio?.chi) st(indizio.chi).trovati++;
          sfx.correct(); membri(attiva).forEach(p => ctx.emote(p.id, 'esulta', 1500));
          resti--;
          if (!restanti(attiva)) return fineBoard(attiva, `${SQ[attiva].nome} hanno trovato tutti i loro agenti!`);
          if (resti <= 0) return fineTurno('Tentativi finiti!');
          fase = 'cerca'; k++;
          disegna();
          for (const p of ctx.players()) inviaVista(p);
          controlliGM();
        } else if (c.c === 'x') {
          if (chi) st(chi).assassino++;
          sfx.buzzer ? sfx.buzzer() : sfx.wrong();
          membri(attiva).forEach(p => ctx.emote(p.id, 'triste', 3000));
          fineBoard(1 - attiva, `💀 ${SQ[attiva].nome} hanno trovato l'ASSASSINO!`);
        } else if (c.c === 'n') {
          sfx.wrong(); fineTurno('Un passante innocente 🧍');
        } else {
          sfx.wrong(); membri(c.c).forEach(p => ctx.emote(p.id, 'ride', 1500));
          if (!restanti(c.c)) return fineBoard(c.c, `${SQ[attiva].nome} hanno trovato l'ultimo agente… degli avversari!`);
          fineTurno(`Agente di ${SQ[c.c].nome}!`);
        }
      }, 1300);
    }

    function fineTurno(perche) {
      fase = 'cambio'; msgFine = perche;
      disegna();
      ctx.stage.querySelector('.sx')?.insertAdjacentHTML('beforeend', `<div class="sx-msg"><b>${esc(perche)}</b><span>Tocca a ${esc(SQ[1 - attiva].nome)}</span></div>`);
      ctx.phoneWait(null, { title: perche, text: `Tocca a ${SQ[1 - attiva].nome}`, emoji: '🔁' });
      ctx.setControls([]);
      clearTimeout(esitoT);
      esitoT = setTimeout(() => { if (!ctx.alive || fase !== 'cambio') return; attiva = 1 - attiva; chiediIndizio(); }, 2600);
    }

    function fineBoard(vince, perche) {
      fase = 'fineboard'; vinte[vince]++;
      board.forEach(c => { if (!c.rev) c.fine = true; });
      membri(vince).forEach(p => { ctx.addPoints(p.id, 3, { silent: true }); ctx.emote(p.id, 'balla', 3000); });
      disegna();
      ctx.stage.querySelector('.sx')?.insertAdjacentHTML('beforeend', `<div class="sx-msg vince t${vince}"><b>${SQ[vince].emoji} Vincono ${esc(SQ[vince].nome)}!</b><span>${esc(perche)}</span></div>`);
      sfx.fanfare(); ctx.confetti({ count: 80 });
      for (const p of ctx.players()) {
        const s = squadra.get(p.id);
        ctx.phoneWait(p.id, s === vince ? { title: 'Avete vinto!', text: perche, emoji: '🏆', mood: 'felice' } : { title: 'Avete perso…', text: perche, emoji: '😢', mood: 'triste' });
      }
      ctx.setInfo(`Partite vinte: ${SQ[0].nome} ${vinte[0]} – ${vinte[1]} ${SQ[1].nome}`);
      ctx.setQuestion(null);
      ctx.setControls([
        { id: 'altra', label: 'Un\'altra partita', icon: '🔁', style: 'menta' },
        { id: 'squadre', label: 'Modifica squadre', icon: '👥', style: 'panna' },
        { id: 'end', label: 'Classifica e podio', icon: '🏆', style: 'corallo' },
      ]);
    }

    async function finale() {
      if (fase === 'fine') return;
      clearTimeout(esitoT); clearTimeout(giraT);
      fase = 'fine';
      const list = ctx.players().map(p => ({ p, s: st(p.id) }));
      const best = (f, min) => { const m = Math.max(0, ...list.map(x => f(x.s))); return m >= min ? list.filter(x => f(x.s) === m) : []; };
      best(s => s.trovati, 2).forEach(x => ctx.medaglia(x.p.id, { emoji: '🔎', nome: 'Occhio di lince', desc: `${x.s.trovati} agenti trovati` }));
      list.filter(x => x.s.assassino).forEach(x => ctx.medaglia(x.p.id, { emoji: '💀', nome: 'Amico dell\'assassino', desc: 'Ha trovato l\'assassino' }));
      ctx.setControls([]); ctx.setQuestion(null);
      ctx.end();
    }

    // ======================================================
    //  DISEGNO TV
    // ======================================================
    function disegna(nuovoIndizio) {
      const v = (fase === 'fineboard');
      ctx.stage.innerHTML = `<div class="sx sx-gioco">
        ${[0, 1].map(s => `<div class="sx-lato t${s} ${attiva === s && !v ? 'on' : ''}">
          <h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2>
          <div class="sx-resta"><b>${restanti(s)}</b><span>agenti da trovare</span></div>
          ${cap(s) ? `<div class="sx-cap">${renderBust(cap(s).avatar, { size: 64 })}<div><small>capitano</small><b>${esc(cap(s).name)}</b></div></div>` : ''}
          <div class="sx-storia">${storia.filter(x => x.s === s).map(x => `<span>${esc(x.w)} <i>${nomeN(x.n)}</i></span>`).join('')}</div>
          ${vinte[0] + vinte[1] ? `<div class="sx-vinte">🏆 ${vinte[s]}</div>` : ''}
        </div>`).join('')}
        <div class="sx-centro">
          <div class="sx-indizio t${attiva} ${nuovoIndizio ? 'nuovo' : ''}">${fase === 'indizio'
            ? `<span class="pensa">🤔 <b>${esc(cap(attiva)?.name || 'Il capitano')}</b> sta pensando all'indizio…</span>`
            : indizio && !v ? `<small>${SQ[attiva].emoji} indizio</small><b>${esc(indizio.w)}</b><i>${nomeN(indizio.n)}</i><em>${resti === Infinity ? 'tentativi liberi' : `ancora ${resti} ${resti === 1 ? 'tentativo' : 'tentativi'}`}</em>`
            : v ? '<span class="pensa">🗺️ Ecco la mappa segreta!</span>' : ''}</div>
          <div class="sx-board">${board.map((c, i) => carta(c, i)).join('')}</div>
        </div>
      </div>`;
      disegnaSegni();
      appena = -1;
    }
    function carta(c, i) {
      const cls = c.rev ? `rev c${c.c}${i === appena ? ' appena' : ''}` : c.fine ? `fine c${c.c}` : '';
      return `<div class="sx-card ${cls}" data-i="${i}" style="--fs:${Math.min(25, 168 / Math.max(1, c.w.length)).toFixed(1)}px">${c.rev ? `<span class="em">${EMO[c.c]}</span>` : ''}<b>${esc(c.w)}</b><div class="seg"></div></div>`;
    }
    function disegnaSegni() {
      ctx.stage.querySelectorAll('.sx-card .seg').forEach(s => { s.innerHTML = ''; });
      for (const [pid, i] of segni) {
        const p = ctx.player(pid), box = ctx.stage.querySelector(`.sx-card[data-i="${i}"] .seg`);
        if (p && box) box.insertAdjacentHTML('beforeend', renderBust(p.avatar, { size: 34 }));
      }
      ctx.stage.querySelectorAll('.sx-card').forEach(e => e.classList.toggle('segnata', !!e.querySelector('.seg *')));
    }

    // ======================================================
    //  iPad (mappa) e telefoni
    // ======================================================
    function controlliGM() {
      ctx.setQuestion({
        titolo: `🗺️ Mappa segreta · tocca a ${SQ[attiva].nome}`,
        testo: indizio && fase !== 'indizio' ? `${indizio.w} · ${nomeN(indizio.n)}` : 'Il capitano sta pensando…',
        griglia: board.map(c => ({ t: c.w, c: String(c.c), ok: c.rev })),   // tabellone colorato (segnalazione 17/12)
      });
      ctx.setInfo(`${SQ[0].nome} ${restanti(0)} · ${SQ[1].nome} ${restanti(1)} da trovare · tocca a ${SQ[attiva].nome}`);
      const c = [];
      if (fase === 'indizio') {
        c.push({ id: 'gm-indizio', label: 'Scrivi l\'indizio (es. FRUTTA 2)', icon: '✏️', style: 'menta', chiedi: `Indizio per ${SQ[attiva].nome}: PAROLA e numero (es. FRUTTA 2)`, segreto: true });
        c.push({ id: 'cambia-cap', label: 'Cambia capitano', icon: '🔁', style: 'panna' });
      }
      if (fase === 'cerca') c.push({ id: 'basta', label: 'Basta così (fine turno)', icon: '✋', style: 'cielo' });
      c.push({ id: 'squadre', label: 'Modifica squadre', icon: '👥', style: 'panna' });
      c.push({ id: 'end', label: 'Termina partita', icon: '🏁', style: 'corallo' });
      ctx.setControls(c);
    }

    const griglia = mappa => board.map(c => ({ w: c.w, rev: c.rev, c: c.rev || mappa || c.fine ? c.c : null }));
    const conti = () => { const a = new Array(25).fill(0); for (const i of segni.values()) a[i]++; return a; };
    function inviaVista(p, errore) {
      if (!p || !conTel(p)) return;
      const s = squadra.get(p.id);
      if (fase === 'squadre') return ctx.sendTo(p.id, 'squadra', { sq: s, nome: SQ[s]?.nome, emoji: SQ[s]?.emoji, compagni: membri(s).filter(x => x.id !== p.id).map(x => x.name) });
      if (!['indizio', 'cerca'].includes(fase)) return;
      const sonoCap = capitano[s] === p.id;
      const base = { sq: s, attiva, nomeAtt: SQ[attiva].nome, emojiAtt: SQ[attiva].emoji, indizio: indizio && fase === 'cerca' ? { w: indizio.w, n: nomeN(indizio.n) } : null, resti: resti === Infinity ? null : resti, rest: [restanti(0), restanti(1)], k };
      if (sonoCap) {
        if (fase === 'indizio' && s === attiva) return ctx.sendTo(p.id, 'capitano', { ...base, griglia: griglia(true), errore: errore || null, scrivi: true });
        return ctx.sendTo(p.id, 'capitano', { ...base, griglia: griglia(true), conti: s === attiva ? conti() : null });
      }
      if (fase === 'cerca' && s === attiva) return ctx.sendTo(p.id, 'cerca', { ...base, griglia: griglia(false), conti: conti(), mio: segni.has(p.id) ? segni.get(p.id) : -1, tentati, serve: Math.floor(cercatori(attiva).length / 2) + 1 });
      return ctx.sendTo(p.id, 'guarda', { ...base, griglia: griglia(false), conti: fase === 'cerca' ? conti() : null, pensa: fase === 'indizio' ? cap(attiva)?.name : null });
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id, valore) {
      if (id.startsWith('nome:') && fase === 'squadre') return rinomina(+id.slice(5), valore ?? '');
      if (id === 'nomi-base' && fase === 'squadre') { nomiBaseSquadre(); [0, 1].forEach(i => Object.assign(SQ[i], nomiSquadre()[i])); sfx.pop(); return schermataSquadre(); }
      if (id.startsWith('p:')) return fase === 'squadre' && cambia(id.slice(2));
      switch (id) {
        case 'mischia': if (fase === 'squadre') { mischia(); sfx.whoosh(); schermataSquadre(); } break;
        case 'inizia':
          if (fase !== 'squadre' || !pronteSquadre()) break;
          if (board.length && board.some(c => !c.rev && !c.fine) && partite) { scegliCapitanoAttivo(); chiediIndizio(); }
          else nuovaPartita();
          break;
        case 'gm-indizio': {
          if (fase !== 'indizio') break;
          const m = String(valore || '').trim().match(/^(\S+)\s*(\d|∞|inf)?$/i);
          if (!m) { ctx.toast?.('Scrivi PAROLA e numero, es. FRUTTA 2'); break; }
          const err = daiIndizio(m[1], m[2] === '∞' || /inf/i.test(m[2] || '') ? 'inf' : (m[2] ?? 1), null);
          if (err) ctx.toast?.(err);
          break;
        }
        case 'cambia-cap': if (fase === 'indizio') { scegliCapitanoAttivo(); disegna(); for (const p of ctx.players()) inviaVista(p); controlliGM(); } break;
        case 'basta': if (fase === 'cerca') fineTurno('Basta così!'); break;
        case 'altra': if (fase === 'fineboard') nuovaPartita(); break;
        case 'squadre':
          if (['indizio', 'cerca', 'fineboard'].includes(fase)) { clearTimeout(esitoT); if (fase === 'fineboard') board = []; schermataSquadre(); }
          break;
        case 'end':
          if (fase === 'squadre' && !partite) ctx.end({ podio: false });
          else finale();
          break;
        case 'next':
          if (fase === 'squadre') azione('inizia');
          else if (fase === 'fineboard') nuovaPartita();
          break;
      }
    }
    schermataSquadre();

    return {
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'cambia' && fase === 'squadre') return cambia(p.id);
        if (d.a === 'indizio' && fase === 'indizio' && p.id === capitano[attiva]) {
          const err = daiIndizio(d.w, d.n, p.id);
          if (err) inviaVista(p, err);
          return;
        }
        if (d.a === 'segna') return segna(p, Math.round(Number(d.i)), d.k);
        if (d.a === 'basta' && fase === 'cerca' && d.k === k && squadra.get(p.id) === attiva && p.id !== capitano[attiva] && tentati >= 1) return fineTurno(`${p.name}: basta così!`);
      },
      onAction(id, valore) { azione(id, valore); },
      onPlayerJoin(p) {
        assicura(p);
        if (fase === 'squadre') schermataSquadre();
        else { squadreBarra(); inviaVista(p); }
      },
      destroy() {
        clearTimeout(esitoT); clearTimeout(giraT);
        document.body.classList.remove('sx-on');
      },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    // carte strette (5 per riga): la parola deve stare su UNA riga, il carattere si rimpicciolisce con la lunghezza
    const dim = w => `style="--fs:${Math.min(12, 88 / Math.max(1, w.length)).toFixed(1)}px"`;
    const cella = (c, i, extra = '') => `<button class="sxp-c ${c.rev ? 'rev' : ''} ${c.c != null ? 'k' + c.c : ''} ${extra}" ${dim(c.w)} data-i="${i}" ${c.rev ? 'disabled' : ''}>${c.rev ? `<span class="em">${c.c === 'x' ? '💀' : c.c === 'n' ? '🧍' : '🕵️'}</span>` : ''}<b>${esc(c.w)}</b>${d.conti?.[i] ? `<i class="n">${d.conti[i]}</i>` : ''}</button>`;
    const testa = () => `<div class="sxp-testa t${d.attiva}">${d.indizio
      ? `<small>${d.emojiAtt} indizio</small><b>${esc(d.indizio.w)}</b><i>${esc(d.indizio.n)}</i>`
      : `<span>${d.emojiAtt} tocca a <b>${esc(d.nomeAtt)}</b></span>`}</div>`;
    const conto = () => `<p class="sxp-conto"><span class="t0">🔴 ${d.rest[0]}</span> da trovare <span class="t1">🔵 ${d.rest[1]}</span></p>`;

    if (view === 'squadra') {
      root.innerHTML = `<div class="sxp sxp-msg sq${d.sq}">
        <div class="sxp-big">${d.emoji || '❔'}</div>
        <h1>Sei in ${esc(d.nome || '…')}</h1>
        <p>${d.compagni?.length ? 'Con ' + d.compagni.map(esc).join(', ') : 'Per ora sei da solo 😅'}</p>
        <button class="btn panna" id="sxp-cambia">🔁 Cambia squadra</button>
      </div>`;
      root.querySelector('#sxp-cambia').onclick = () => { api.vibrate(30); api.send({ a: 'cambia' }); };
    } else if (view === 'capitano') {
      // la mappa segreta: i colori di tutte le carte
      root.innerHTML = `<div class="sxp sxp-cap t${d.sq}">
        <p class="sxp-ruolo">🗺️ Sei il CAPITANO · i tuoi sono ${d.sq ? '🔵 BLU' : '🔴 ROSSI'}</p>
        ${d.scrivi ? '' : testa()}
        <div class="sxp-griglia mappa">${d.griglia.map((c, i) => cella(c, i)).join('')}</div>
        ${d.scrivi ? `<div class="sxp-ind">
          ${d.errore ? `<p class="sxp-err">⚠️ ${esc(d.errore)}</p>` : ''}
          <input id="sxp-w" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="UNA PAROLA">
          <div class="sxp-num">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 'inf'].map(n => `<button data-n="${n}" class="${n === 1 ? 'sel' : ''}">${n === 'inf' ? '∞' : n}</button>`).join('')}</div>
          <button class="btn big menta" id="sxp-manda">📣 Manda l'indizio</button>
          <p class="sxp-nota">Il numero = quante carte c'entrano. Non puoi dire parole che sono sul tavolo.</p>
        </div>` : `<p class="sxp-nota">${d.sq === d.attiva ? '🤫 Zitto e muto: i tuoi stanno cercando!' : 'Tocca agli avversari: guarda e soffri 😬'}</p>`}
        ${conto()}
      </div>`;
      if (d.scrivi) {
        let n = 1;
        const inp = root.querySelector('#sxp-w');
        root.querySelectorAll('.sxp-num button').forEach(b => b.onclick = () => { n = b.dataset.n === 'inf' ? 'inf' : +b.dataset.n; root.querySelectorAll('.sxp-num button').forEach(x => x.classList.toggle('sel', x === b)); api.vibrate(10); });
        root.querySelector('#sxp-manda').onclick = e => {
          const w = inp.value.trim();
          if (!w) { inp.focus(); return; }
          e.target.disabled = true; api.vibrate(40); api.send({ a: 'indizio', w, n });
        };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') root.querySelector('#sxp-manda').click(); });
      }
    } else if (view === 'cerca') {
      root.innerHTML = `<div class="sxp sxp-cerca t${d.sq}">
        ${testa()}
        <p class="sxp-istr">Tocca la carta giusta · si gira quando la sceglie la maggioranza (${d.serve}) ${d.resti != null ? `· ancora <b>${d.resti}</b>` : ''}</p>
        <div class="sxp-griglia">${d.griglia.map((c, i) => cella(c, i, i === d.mio ? 'mio' : '')).join('')}</div>
        ${d.tentati >= 1 ? '<button class="btn cielo" id="sxp-basta">✋ Basta così, passiamo</button>' : ''}
        ${conto()}
      </div>`;
      root.querySelectorAll('.sxp-c:not(.rev)').forEach(b => b.onclick = () => { api.vibrate(20); b.classList.toggle('mio'); api.send({ a: 'segna', i: +b.dataset.i, k: d.k }); });
      const bs = root.querySelector('#sxp-basta');
      if (bs) bs.onclick = () => { if (bs.dataset.ok) { bs.disabled = true; api.send({ a: 'basta', k: d.k }); } else { bs.dataset.ok = 1; bs.textContent = '✋ Sicuro? Tocca ancora'; api.vibrate(30); } };
    } else if (view === 'guarda') {
      root.innerHTML = `<div class="sxp sxp-cerca guarda t${d.sq}">
        ${d.pensa ? `<div class="sxp-testa t${d.attiva}"><span>🤔 <b>${esc(d.pensa)}</b> sta pensando…</span></div>` : testa()}
        <p class="sxp-istr">${d.sq === d.attiva ? 'Aspetta l\'indizio del tuo capitano' : 'Tocca agli avversari: guarda e basta 👀'}</p>
        <div class="sxp-griglia">${d.griglia.map((c, i) => cella(c, i)).join('')}</div>
        ${conto()}
      </div>`;
      root.querySelectorAll('.sxp-c').forEach(b => { b.disabled = true; });
    }
  },
};
