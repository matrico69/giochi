// ============================================================
//  FAMILY FEUD 👨‍👩‍👧‍👦 — due squadre, un tabellone da 10 risposte
//  - Il game master sceglie quale squadra gioca il round.
//  - La squadra dice le risposte a voce: il GM le scopre dall'iPad
//    (i punti vanno nel "piatto" del round) oppure segna ❌.
//  - Al terzo errore scatta lo STEAL: l'altra squadra ha UNA risposta
//    per rubare tutto il piatto. Se sbaglia, il piatto va alla squadra di turno.
//  - Se la squadra di turno scopre tutto il tabellone, prende il piatto.
//  Domande in domande.json (punti: 10 alla 1ª, 9 alla 2ª… o punti propri).
// ============================================================

import { nomiSquadre, salvaNomeSquadra, nomiBaseSquadre, controlliNomi } from '../../js/squadre.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export default {
  nome: 'Family Feud',
  icona: '👨‍👩‍👧‍👦',
  colore: '#FFAE6B',
  descrizione: 'Due squadre, un tabellone: indovina le risposte più popolari e occhio allo steal!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: false,

  async host(ctx) {
    css();
    const cfg = await ctx.loadJSON('domande.json');
    const ROUND = cfg.round || 5, MAXERR = cfg.errori || 3;
    const SQ = nomiSquadre(cfg.squadre);   // 🔴/🔵 con i nomi scelti dal GM (o Rossi/Blu)
    const { esc, sfx, renderBust, renderAvatar } = ctx;

    const squadra = new Map();
    const punti = [0, 0];
    let mostraCat = !!cfg.mostraCategoria;
    let mazzo = shuffle(cfg.domande), im = 0;
    let fase = 'squadre';           // squadre | intro | gioco | steal | esito | fine
    let r = 0, q = null, rivelate = new Set(), attiva = 0, errori = 0, stealErr = false, piatto = 0, chiPrende = -1;
    let tOut = null;

    const membri = s => ctx.players().filter(p => squadra.get(p.id) === s);
    const ptsDi = (q, i) => (q.punti?.[i] ?? (10 - i));
    const pesca = () => { if (im >= mazzo.length) { mazzo = shuffle(cfg.domande); im = 0; } return mazzo[im++]; };
    function assicura(p) { if (!squadra.has(p.id)) { const a = membri(0).length, b = membri(1).length; squadra.set(p.id, a <= b ? 0 : 1); } }

    // ======================================================
    //  SQUADRE
    // ======================================================
    function schermataSquadre() {
      fase = 'squadre';
      ctx.players().forEach(assicura);
      const ok = membri(0).length && membri(1).length;
      ctx.setQuestion(null);
      ctx.stage.innerHTML = `<div class="ff"><div class="ff-setup">
        <h1 class="ff-title">👨‍👩‍👧‍👦 Family Feud</h1>
        <p class="ff-sub">Formate le squadre! Tocca un giocatore per cambiarlo</p>
        <div class="ff-teams">${[0, 1].map(s => `<div class="ff-team t${s}"><h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2>
          <div class="ff-mem">${membri(s).map(p => `<button class="ff-pl" data-id="${p.id}">${renderBust(p.avatar, { size: 80 })}<span>${esc(p.name)}</span></button>`).join('') || '<p class="ff-empty">Nessuno…</p>'}</div></div>`).join('<div class="ff-vs">VS</div>')}</div>
        <p class="ff-sub small">${ROUND} round · ${MAXERR} errori e poi STEAL</p>
        <div class="ff-row"><button class="btn panna" data-a="mischia">🔀 Mischia</button><button class="btn big menta" data-a="inizia" ${ok ? '' : 'disabled'}>▶ Inizia</button></div>
      </div></div>`;
      ctx.stage.querySelectorAll('.ff-pl').forEach(b => b.onclick = () => azione('p:' + b.dataset.id));
      ctx.stage.querySelectorAll('.ff-team h2').forEach((h, i) => { h.title = 'Clicca per cambiare nome'; h.style.cursor = 'pointer'; h.onclick = () => { const v = prompt(`Nome della squadra ${SQ[i].emoji} (vuoto = nome base)`, SQ[i].nome); if (v !== null) rinomina(i, v); }; });
      ctx.stage.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`Squadre · ${SQ[0].nome} ${membri(0).length} · ${SQ[1].nome} ${membri(1).length}`);
      ctx.setControls([
        ...ctx.players().map(p => { const s = squadra.get(p.id); return { id: 'p:' + p.id, label: `${p.name} → ${SQ[1 - s].nome}`, icon: SQ[s].emoji, style: s ? 'cielo' : 'rosa' }; }),
        ...controlliNomi(SQ),
        { id: 'mischia', label: 'Mischia squadre', icon: '🔀', style: 'panna' },
        { id: 'inizia', label: 'Inizia', icon: '▶️', style: ok ? 'menta' : 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players()) if (!p.local) { const s = squadra.get(p.id); ctx.sendTo(p.id, 'squadra', { sq: s, nome: SQ[s].nome, emoji: SQ[s].emoji, compagni: membri(s).filter(x => x.id !== p.id).map(x => x.name) }); }
    }

    // ======================================================
    //  TABELLONE
    // ======================================================
    function disegna() {
      const n = q.risposte.length;
      ctx.stage.innerHTML = `<div class="ff ff-gioco">
        <div class="ff-head"><span class="ff-pill">Round ${r} / ${ROUND}</span></div>
        ${[0, 1].map(s => `<div class="ff-score t${s}"><span class="e">${SQ[s].emoji}</span><b>${esc(SQ[s].nome)}</b><span class="n">${punti[s]}</span><div class="ff-x"></div></div>`).join('')}
        <div class="ff-piatto">Punti in palio <b>0</b></div>
        <div class="ff-cat"></div>
        <div class="ff-board">${q.risposte.map((t, i) => `<div class="ff-c" data-i="${i}"><div class="in">
            <div class="fr"><span class="num">${i + 1}</span></div>
            <div class="bk"><span class="num">${i + 1}</span><span class="tx">${esc(t)}</span><span class="pt">${ptsDi(q, i)}</span></div>
          </div></div>`).join('')}${n % 2 ? '<div class="ff-c vuota"></div>' : ''}</div>
        <div class="ff-banner"></div>
      </div>`;
      aggiorna();
    }
    function aggiorna() {
      const root = ctx.stage.querySelector('.ff-gioco'); if (!root) return;
      [0, 1].forEach(s => {
        const c = root.querySelector(`.ff-score.t${s}`);
        c.classList.toggle('on', ['gioco', 'intro'].includes(fase) ? s === attiva : fase === 'steal' ? s === 1 - attiva : chiPrende === s);
        const nn = c.querySelector('.n'); if (nn.textContent !== String(punti[s])) { nn.textContent = punti[s]; nn.classList.remove('bump'); void nn.offsetWidth; nn.classList.add('bump'); }
        const xs = s === attiva ? errori : (stealErr ? 1 : 0), max = s === attiva ? MAXERR : 1;
        c.querySelector('.ff-x').innerHTML = fase === 'squadre' ? '' : Array.from({ length: max }, (_, i) => `<i class="${i < xs ? 'on' : ''}">✕</i>`).join('');
      });
      root.querySelector('.ff-piatto b').textContent = piatto;
      root.querySelector('.ff-cat').innerHTML = mostraCat || fase === 'esito' ? esc(q.domanda) : '<span>❓ Categoria nascosta</span>';
      root.querySelectorAll('.ff-c[data-i]').forEach(c => { const i = +c.dataset.i; c.classList.toggle('su', rivelate.has(i) || (fase === 'esito' && c.classList.contains('grigia'))); });
    }

    function infoGM(extra) {
      ctx.setQuestion({
        titolo: `Round ${r}/${ROUND} · ${fase === 'steal' ? `🦹 STEAL di ${SQ[1 - attiva].nome}` : `tocca a ${SQ[attiva].nome}`} · errori ${errori}/${MAXERR}`,
        testo: q.domanda,
        elenco: q.risposte.map((t, i) => ({ t: `${t} · ${ptsDi(q, i)}`, ok: rivelate.has(i) })),
        nota: extra || `In palio: ${piatto} · ${SQ[0].nome} ${punti[0]} – ${punti[1]} ${SQ[1].nome}`,
      });
    }
    const bottoniRisposte = () => q.risposte.map((t, i) => rivelate.has(i) ? null : { id: 'r:' + i, label: `${i + 1}. ${t} (${ptsDi(q, i)})`, icon: '✅', style: 'menta' }).filter(Boolean);

    // ---------- inizio round ----------
    function nuovoRound() {
      clearTimeout(tOut);
      r++; q = pesca(); rivelate = new Set(); errori = 0; stealErr = false; piatto = 0; chiPrende = -1;
      attiva = (r - 1) % 2;
      fase = 'intro';
      disegna();
      banner(`Round ${r}`, `${mostraCat ? esc(q.domanda) : 'Categoria nascosta… 🤫'}`, 'intro');
      sfx.whoosh();
      ctx.setInfo(`Round ${r}: chi gioca?`);
      infoGM('Scegli quale squadra gioca questo round');
      ctx.setControls([
        { id: 'gioca:0', label: `Gioca ${SQ[0].nome}`, icon: SQ[0].emoji, style: attiva === 0 ? 'menta' : 'panna' },
        { id: 'gioca:1', label: `Gioca ${SQ[1].nome}`, icon: SQ[1].emoji, style: attiva === 1 ? 'menta' : 'panna' },
        { id: 'cambia', label: 'Cambia domanda', icon: '🔄', style: 'panna' },
        { id: 'cat', label: `Categoria sulla TV: ${mostraCat ? 'sì' : 'no'}`, icon: '👁️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: `Round ${r}`, text: 'Guarda il tabellone 📺', emoji: '👨‍👩‍👧‍👦' });
    }
    function banner(t, sub, cls = '') {
      const b = ctx.stage.querySelector('.ff-banner'); if (!b) return;
      b.className = 'ff-banner on ' + cls;
      b.innerHTML = `<h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}`;
      clearTimeout(b._t);
      if (cls !== 'intro') b._t = setTimeout(() => b.isConnected && b.classList.add('mini'), 2200);
    }
    const togliBanner = () => { const b = ctx.stage.querySelector('.ff-banner'); if (b) b.className = 'ff-banner'; };

    function gioca(s) {
      if (fase !== 'intro') return;
      attiva = s; fase = 'gioco';
      togliBanner(); aggiorna();
      sfx.pop();
      controlliGioco();
      for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, squadra.get(p.id) === s
        ? { title: 'Tocca a voi!', text: 'Dite le risposte più popolari 🗣️', emoji: SQ[s].emoji }
        : { title: `Gioca ${SQ[s].nome}`, text: `Se sbagliano ${MAXERR} volte potete rubare! 🦹`, emoji: '👀' });
    }
    function controlliGioco() {
      ctx.setInfo(`Round ${r} · ${SQ[attiva].nome} · errori ${errori}/${MAXERR} · in palio ${piatto}`);
      infoGM();
      ctx.setControls([
        ...bottoniRisposte(),
        { id: 'errore', label: 'Errore', icon: '❌', style: 'corallo' },
        { id: 'scambia', label: 'Passa il turno all\'altra squadra', icon: '🔁', style: 'panna' },
        { id: 'cat', label: `Categoria sulla TV: ${mostraCat ? 'sì' : 'no'}`, icon: '👁️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
    }

    function scopri(i) {
      if (rivelate.has(i) || !q.risposte[i]) return;
      if (fase === 'gioco') {
        rivelate.add(i); piatto += ptsDi(q, i);
        sfx.correct(); flip(i); aggiorna();
        membri(attiva).forEach(p => ctx.emote(p.id, 'esulta', 1500));
        if (rivelate.size === q.risposte.length) return chiudi(attiva, `Tabellone completo! 🎉`);
        controlliGioco();
      } else if (fase === 'steal') {
        rivelate.add(i); piatto += ptsDi(q, i);
        sfx.correct(); flip(i); aggiorna();
        chiudi(1 - attiva, `🦹 Rubato! ${esc(SQ[1 - attiva].nome)} si prende tutto`);
      } else if (fase === 'esito') {
        // a round finito: scopri le altre (in grigio, niente punti)
        rivelate.add(i); flip(i, true);
      }
    }
    function flip(i, grigia) {
      const c = ctx.stage.querySelector(`.ff-c[data-i="${i}"]`); if (!c) return;
      if (grigia) c.classList.add('grigia');
      c.classList.add('su');
    }
    function errore() {
      if (fase === 'gioco') {
        errori++;
        bigX(errori); aggiorna();
        membri(attiva).forEach(p => ctx.emote(p.id, 'triste', 1500));
        if (errori >= MAXERR) {
          tOut = setTimeout(() => steal(), 1400);
          ctx.setControls([]);
        } else controlliGioco();
      } else if (fase === 'steal') {
        stealErr = true; bigX(1); aggiorna();
        tOut = setTimeout(() => chiudi(attiva, `Steal fallito! ${esc(SQ[attiva].nome)} si tiene il piatto`), 1400);
        ctx.setControls([]);
      }
    }
    function bigX(n) {
      sfx.buzzer ? sfx.buzzer() : sfx.wrong();
      const g = ctx.stage.querySelector('.ff-gioco'); if (!g) return;
      g.querySelector('.ff-bigx')?.remove();
      g.insertAdjacentHTML('beforeend', `<div class="ff-bigx">${'✕'.repeat(Math.max(1, n))}</div>`);
      setTimeout(() => g.querySelector('.ff-bigx')?.remove(), 1300);
    }
    function steal() {
      if (fase !== 'gioco') return;
      fase = 'steal'; aggiorna();
      const s = 1 - attiva;
      banner(`🦹 STEAL!`, `${esc(SQ[s].nome)} può rubare <b>${piatto}</b> punti con una sola risposta`, 'steal');
      sfx.bip ? sfx.bip() : sfx.whoosh();
      ctx.setInfo(`🦹 STEAL di ${SQ[s].nome}: una sola risposta`);
      infoGM(`Una sola risposta: se è sul tabellone toccala (rubano ${piatto}+), altrimenti “Steal fallito”`);
      ctx.setControls([
        ...bottoniRisposte(),
        { id: 'errore', label: 'Steal fallito', icon: '❌', style: 'corallo' },
      ]);
      for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, squadra.get(p.id) === s
        ? { title: 'STEAL! 🦹', text: 'Mettetevi d\'accordo: avete UNA risposta', emoji: '🦹' }
        : { title: 'Steal in corso…', text: 'Incrociate le dita 🤞', emoji: '😬' });
    }
    function chiudi(s, testo) {
      clearTimeout(tOut);
      fase = 'esito'; chiPrende = s;
      punti[s] += piatto;
      membri(s).forEach(p => { if (piatto) ctx.addPoints(p.id, piatto, { silent: true }); ctx.emote(p.id, 'esulta', 3000); });
      aggiorna();
      banner(testo, `+${piatto} a ${esc(SQ[s].nome)}`, s ? 'b' : 'a');
      if (piatto) { sfx.fanfare(); ctx.confetti({ count: 90 }); }
      const ultimo = r >= ROUND;
      ctx.setInfo(`Round ${r} a ${SQ[s].nome} (+${piatto}) · ${SQ[0].nome} ${punti[0]} – ${punti[1]} ${SQ[1].nome}`);
      infoGM('Puoi scoprire le risposte rimaste (in grigio, senza punti)');
      ctx.setControls([
        { id: 'prossimo', label: ultimo ? 'Risultato finale' : 'Prossimo round', icon: ultimo ? '🏆' : '▶️', style: 'menta' },
        { id: 'tutte', label: 'Scopri le risposte rimaste', icon: '👁️', style: 'cielo' },
        ...bottoniRisposte().map(b => ({ ...b, icon: '👁️', style: 'panna' })),
        ...(ultimo ? [{ id: 'altro', label: 'Ancora un round', icon: '➕', style: 'panna' }] : []),
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, squadra.get(p.id) === s ? { title: `+${piatto} punti!`, emoji: '🎉', mood: 'felice' } : { title: `Round a ${SQ[s].nome}`, text: `+${piatto}`, emoji: '😤', mood: 'triste' });
    }

    // ======================================================
    //  FINALE
    // ======================================================
    async function finale() {
      clearTimeout(tOut);
      fase = 'fine';
      const v = punti[0] === punti[1] ? -1 : punti[0] > punti[1] ? 0 : 1;
      if (v >= 0) membri(v).forEach(p => ctx.medaglia(p.id, { emoji: SQ[v].emoji, nome: `Famiglia vincente`, desc: `${punti[v]} punti` }));
      ctx.setQuestion(null);
      ctx.setControls([{ id: 'chiudi', label: 'Classifica e podio', icon: '🏆', style: 'menta' }]);
      ctx.phoneWait(null, { title: 'Fine partita!', text: 'Guarda la TV 🏆', emoji: '🏁' });
      await ctx.intermezzo('classifica', { titolo: 'E la famiglia vincente è…' });
      if (!ctx.alive) return;
      ctx.stage.innerHTML = `<div class="ff"><div class="ff-setup">
        <h1 class="ff-title">${v < 0 ? '🤝 Pareggio!' : `${SQ[v].emoji} Vince ${esc(SQ[v].nome)}!`}</h1>
        <div class="ff-fscore"><span class="c0">${punti[0]}</span><i>–</i><span class="c1">${punti[1]}</span></div>
        <div class="ff-teams">${[0, 1].map(s => `<div class="ff-team t${s} ${v === s ? 'win' : v >= 0 ? 'lose' : ''}"><h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2>
          <div class="ff-mem">${membri(s).map(p => `<div class="ff-pl">${renderAvatar(p.avatar, { size: 110, emote: v === s || v < 0 ? 'balla' : 'triste' })}<span>${esc(p.name)}</span></div>`).join('')}</div></div>`).join('<div class="ff-vs">VS</div>')}</div>
      </div></div>`;
      sfx.fanfare(); ctx.confetti();
      ctx.setInfo(v < 0 ? 'Pareggio' : `Vince ${SQ[v].nome} · ${punti[0]} – ${punti[1]}`);
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function rinomina(i, v) {
      salvaNomeSquadra(i, v || '');
      Object.assign(SQ[i], nomiSquadre(cfg.squadre)[i]);
      sfx.pop(); schermataSquadre();
    }
    function azione(id, valore) {
      if (id.startsWith('nome:') && fase === 'squadre') return rinomina(+id.slice(5), valore ?? '');
      if (id === 'nomi-base' && fase === 'squadre') { nomiBaseSquadre(); [0, 1].forEach(i => Object.assign(SQ[i], nomiSquadre(cfg.squadre)[i])); sfx.pop(); return schermataSquadre(); }
      if (id.startsWith('p:') && fase === 'squadre') { const pid = id.slice(2); if (squadra.has(pid)) { squadra.set(pid, 1 - squadra.get(pid)); sfx.click(); schermataSquadre(); } return; }
      if (id.startsWith('gioca:')) return gioca(+id.slice(6));
      if (id.startsWith('r:')) return scopri(+id.slice(2));
      switch (id) {
        case 'mischia': if (fase === 'squadre') { shuffle(ctx.players()).forEach((p, i) => squadra.set(p.id, i % 2)); sfx.whoosh(); schermataSquadre(); } break;
        case 'inizia': if (fase === 'squadre' && membri(0).length && membri(1).length) nuovoRound(); break;
        case 'cambia': if (fase === 'intro') { r--; nuovoRound(); } break;
        case 'cat': mostraCat = !mostraCat; aggiorna(); if (fase === 'intro') { r--; im--; nuovoRound(); } else if (fase === 'gioco') controlliGioco(); break;
        case 'errore': errore(); break;
        case 'scambia': if (fase === 'gioco') { attiva = 1 - attiva; errori = 0; aggiorna(); controlliGioco(); sfx.whoosh(); } break;
        case 'tutte': if (fase === 'esito') { q.risposte.forEach((_, i) => { if (!rivelate.has(i)) setTimeout(() => scopri(i), 150 * i); }); setTimeout(() => ctx.setControls(ctx.alive ? [
          { id: 'prossimo', label: r >= ROUND ? 'Risultato finale' : 'Prossimo round', icon: r >= ROUND ? '🏆' : '▶️', style: 'menta' }, { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' }] : []), 1600); } break;
        case 'prossimo': if (fase === 'esito') { if (r >= ROUND) finale(); else nuovoRound(); } break;
        case 'altro': if (fase === 'esito') nuovoRound(); break;
        case 'chiudi': if (fase === 'fine') ctx.end(); break;
        case 'end': if (fase === 'squadre') ctx.end({ podio: false }); else if (fase === 'fine') ctx.end(); else finale(); break;
        case 'next':
          if (fase === 'squadre') azione('inizia');
          else if (fase === 'intro') gioca(attiva);
          else if (fase === 'esito') azione('prossimo');
          else if (fase === 'fine') ctx.end();
          break;
      }
    }

    schermataSquadre();

    return {
      onAction: (id, valore) => azione(id, valore),
      onInput(p, d) { if (d?.a === 'cambia' && fase === 'squadre') azione('p:' + p.id); },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (/^[0-9]$/.test(k) && ['gioco', 'steal', 'esito'].includes(fase)) scopri(k === '0' ? 9 : +k - 1);
        else if (k === 'x') errore();
      },
      onPlayerJoin(p) { assicura(p); if (fase === 'squadre') schermataSquadre(); },
      destroy() { clearTimeout(tOut); },
    };
  },

  phone(view, data, api) {
    css();
    if (view !== 'squadra') return;
    api.root.innerHTML = `<div class="ffp sq${data.sq}">
      <div class="big">${data.emoji}</div><h1>Sei in ${api.esc(data.nome)}</h1>
      <p>${data.compagni?.length ? 'Con ' + data.compagni.map(api.esc).join(', ') : 'Per ora sei da solo 😅'}</p>
      <button class="btn panna" id="ffp-c">🔁 Cambia squadra</button></div>`;
    api.root.querySelector('#ffp-c').onclick = () => { api.vibrate(30); api.send({ a: 'cambia' }); };
  },
};
