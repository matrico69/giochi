// ============================================================
//  FAMILY FEUD 👨‍👩‍👧‍👦 — due squadre, un tabellone da 10 risposte
//  REGOLE DEL PROGRAMMA VERO (14/12/2026, richiesta di Marco): numeri VERI dei sondaggi
//  (100 persone, dataset ProtoQA del Family Feud americano, tradotto); ogni risposta vale
//  quante persone l'hanno data; FACCIA A FACCIA al buzzer (uno per squadra, a turno):
//  la risposta più alta vince e quella squadra sceglie GIOCA o PASSA; round doppi e
//  tripli (`moltiplicatori`), vince chi arriva a `obiettivo` (300).
//  - La squadra dice le risposte a voce: il GM le scopre dall'iPad
//    (i punti vanno nel "piatto" del round) oppure segna ❌.
//  - Al terzo errore scatta lo STEAL: l'altra squadra ha UNA risposta
//    per rubare tutto il piatto. Se sbaglia, il piatto va alla squadra di turno.
//  - Se la squadra di turno scopre tutto il tabellone, prende il piatto.
//  Domande in domande.json (punti: 10 alla 1ª, 9 alla 2ª… o punti propri).
// ============================================================

import { mescolaNuovi, visto, giaVisto } from '../../js/mazzo.js';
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
    const ROUND = cfg.round || 15, MAXERR = cfg.errori || 3, OBIETTIVO = cfg.obiettivo || 300, MOLT = cfg.moltiplicatori || [1];
    const SQ = nomiSquadre(cfg.squadre);   // 🔴/🔵 con i nomi scelti dal GM (o Rossi/Blu)
    const { esc, sfx, renderBust, renderAvatar } = ctx;

    const squadra = new Map();
    const punti = [0, 0];
    let mostraCat = !!cfg.mostraCategoria;
    let mazzo = mescolaNuovi('family-feud', cfg.domande), im = 0;
    let fase = 'squadre';           // squadre | intro | gioco | steal | esito | fine
    let r = 0, q = null, rivelate = new Set(), attiva = 0, errori = 0, stealErr = false, piatto = 0, chiPrende = -1;
    let tOut = null, mult = 1, fo = null;   // fo = faccia a faccia {pid:[a,b], primo, turno, ris:[i|-1|null, …], vince}
    const multDi = r => MOLT[Math.min(r - 1, MOLT.length - 1)] || 1;
    const NOME_MULT = { 2: 'PUNTI DOPPI', 3: 'PUNTI TRIPLI' };

    const membri = s => ctx.players().filter(p => squadra.get(p.id) === s);
    const ptsDi = (q, i) => (q.punti?.[i] ?? (10 - i));
    const pesca = () => { if (im >= mazzo.length) { mazzo = mescolaNuovi('family-feud', cfg.domande); im = 0; } const q = mazzo[im++]; visto('family-feud', q); return q; };
    function assicura(p) { if (!squadra.has(p.id)) { const a = membri(0).length, b = membri(1).length; squadra.set(p.id, a <= b ? 0 : 1); } }

    // ======================================================
    //  SQUADRE
    // ======================================================
    function schermataSquadre() {
      fase = 'squadre';
      ctx.players().forEach(assicura);
      const ok = membri(0).length && membri(1).length;
      ctx.squadre?.(Object.fromEntries(ctx.players().map(p => [p.id, { i: squadra.get(p.id), emoji: SQ[squadra.get(p.id)]?.emoji }])));
      ctx.setQuestion(null);
      ctx.stage.innerHTML = `<div class="ff"><div class="ff-setup">
        <h1 class="ff-title">👨‍👩‍👧‍👦 Family Feud</h1>
        <p class="ff-sub">Formate le squadre! Tocca un giocatore per cambiarlo</p>
        <div class="ff-teams">${[0, 1].map(s => `<div class="ff-team t${s}"><h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2>
          <div class="ff-mem">${membri(s).map(p => `<button class="ff-pl" data-id="${p.id}">${renderBust(p.avatar, { size: 80 })}<span>${esc(p.name)}</span></button>`).join('') || '<p class="ff-empty">Nessuno…</p>'}</div></div>`).join('<div class="ff-vs">VS</div>')}</div>
        <p class="ff-sub small">Faccia a faccia · gioca o passa · ${MAXERR} errori e poi STEAL · round doppi e tripli · si vince a ${OBIETTIVO}</p>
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
        <div class="ff-head"><span class="ff-pill">Round ${r}${mult > 1 ? ` · <b class="ff-mult">×${mult}</b>` : ''}</span><span class="ff-pill ob">🎯 ${OBIETTIVO}</span></div>
        ${[0, 1].map(s => `<div class="ff-score t${s}"><span class="e">${SQ[s].emoji}</span><b>${esc(SQ[s].nome)}</b><span class="n">${punti[s]}</span><div class="ff-x"></div></div>`).join('')}
        <div class="ff-piatto">Punti in palio <b>0</b>${mult > 1 ? ` <i>×${mult}</i>` : ''}</div>
        <div class="ff-cat"></div>
        <div class="ff-board" style="grid-template-rows: repeat(${Math.ceil(n / 2)}, 84px)">${q.risposte.map((t, i) => `<div class="ff-c" data-i="${i}"><div class="in">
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
        titolo: `Round ${r}${mult > 1 ? ' ×' + mult : ''} · ${fase === 'faccia' ? '⚡ Faccia a faccia' : fase === 'steal' ? `🦹 STEAL di ${SQ[1 - attiva].nome}` : `tocca a ${SQ[attiva].nome}`} · errori ${errori}/${MAXERR}`,
        testo: q.domanda,
        elenco: q.risposte.map((t, i) => ({ t: `${t} · ${ptsDi(q, i)}`, ok: rivelate.has(i) })),
        nota: extra || `In palio: ${piatto}${mult > 1 ? ' ×' + mult : ''} · ${SQ[0].nome} ${punti[0]} – ${punti[1]} ${SQ[1].nome}`,
      });
    }
    const bottoniRisposte = () => q.risposte.map((t, i) => rivelate.has(i) ? null : { id: 'r:' + i, label: `${i + 1}. ${t} (${ptsDi(q, i)})`, icon: '✅', style: 'menta' }).filter(Boolean);

    // ---------- inizio round ----------
    function nuovoRound() {
      clearTimeout(tOut);
      r++; q = pesca(); rivelate = new Set(); errori = 0; stealErr = false; piatto = 0; chiPrende = -1; fo = null;
      attiva = (r - 1) % 2; mult = multDi(r);
      fase = 'intro';
      disegna();
      banner(`Round ${r}${mult > 1 ? ` · ${NOME_MULT[mult] || '×' + mult}` : ''}`, mult > 1 ? 'Ogni risposta vale ×' + mult + '! 🔥' : 'Tra poco il faccia a faccia ⚡', 'intro');
      sfx.whoosh();
      ctx.setInfo(`Round ${r}${mult > 1 ? ' ×' + mult : ''}: faccia a faccia`);
      infoGM('Avanti = faccia a faccia (uno per squadra al buzzer)');
      ctx.setControls([
        { id: 'faccia', label: 'Faccia a faccia', icon: '⚡', style: 'menta' },
        { id: 'gioca:0', label: `Salta: gioca ${SQ[0].nome}`, icon: SQ[0].emoji, style: 'panna' },
        { id: 'gioca:1', label: `Salta: gioca ${SQ[1].nome}`, icon: SQ[1].emoji, style: 'panna' },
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

    // ---------- ⚡ FACCIA A FACCIA ----------
    const sfidante = s => { const m = membri(s); return m.length ? m[(r - 1) % m.length] : null; };
    function faccia() {
      if (fase !== 'intro') return;
      const a = sfidante(0), b = sfidante(1); if (!a || !b) return gioca(attiva);
      fase = 'faccia'; fo = { pid: [a.id, b.id], primo: null, turno: null, ris: [null, null], vince: -1 };
      togliBanner(); aggiorna();
      const g = ctx.stage.querySelector('.ff-gioco');
      g?.insertAdjacentHTML('beforeend', `<div class="ff-fo"><div class="fo-tit">⚡ Faccia a faccia</div>
        <div class="fo-riga">${[a, b].map((x, k) => `<div class="fo-gio t${k}">${renderBust(x.avatar, { size: 66 })}<div><b>${esc(x.name)}</b><small>${SQ[k].emoji} ${esc(SQ[k].nome)}</small></div></div>`).join('<div class="fo-vs">VS</div>')}</div>
        <p class="fo-msg">🔔 Chi preme per primo?</p></div>`);
      sfx.bip ? sfx.bip() : sfx.whoosh();
      ctx.setInfo(`⚡ Faccia a faccia: ${a.name} contro ${b.name}`);
      infoGM(`Faccia a faccia: ${a.name} (${SQ[0].nome}) contro ${b.name} (${SQ[1].nome}). Chi preme per primo risponde.`);
      ctx.setControls([
        { id: 'buzz:0', label: `Prima ${a.name}`, icon: SQ[0].emoji, style: 'rosa' },
        { id: 'buzz:1', label: `Prima ${b.name}`, icon: SQ[1].emoji, style: 'cielo' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      for (const p of ctx.players()) if (!p.local) {
        const k = fo.pid.indexOf(p.id);
        if (k >= 0) ctx.sendTo(p.id, 'buzz', { emoji: SQ[k].emoji, sq: k, contro: (k ? a : b).name, domanda: q.domanda });
        else ctx.phoneWait(p.id, { title: 'Faccia a faccia! ⚡', text: `${a.name} contro ${b.name} · «${q.domanda}»`, emoji: '🔔' });
      }
    }
    const foMsg = t => { const m = ctx.stage.querySelector('.ff-fo .fo-msg'); if (m) m.innerHTML = t; };
    function buzz(t) {
      if (fase !== 'faccia' || fo.primo !== null) return;
      fo.primo = fo.turno = t;
      sfx.buzzer ? sfx.buzzer() : sfx.pop();
      ctx.stage.querySelector(`.ff-fo .fo-gio.t${t}`)?.classList.add('primo');
      turnoFaccia();
    }
    function turnoFaccia() {
      const p = ctx.player(fo.pid[fo.turno]);
      foMsg(`🎤 Risponde <b>${esc(p?.name || SQ[fo.turno].nome)}</b>`);
      ctx.stage.querySelectorAll('.ff-fo .fo-gio').forEach((x, k) => x.classList.toggle('on', k === fo.turno));
      ctx.setInfo(`⚡ Risponde ${p?.name || SQ[fo.turno].nome}`);
      infoGM(`Faccia a faccia: risponde ${p?.name} (${SQ[fo.turno].nome}). La 1ª risposta vince subito, se no tocca all'altro.`);
      ctx.setControls([...bottoniRisposte(), { id: 'errore', label: 'Non è sul tabellone', icon: '❌', style: 'corallo' }]);
      for (const x of ctx.players()) if (!x.local) ctx.phoneWait(x.id, x.id === fo.pid[fo.turno] ? { title: 'Rispondi! 🎤', text: 'Di\' la risposta più popolare', emoji: '🗣️' } : { title: 'Faccia a faccia', text: `Risponde ${p?.name}`, emoji: '👀' });
    }
    function rispostaFaccia(v) {
      const t = fo.turno, o = 1 - t;
      fo.ris[t] = v;
      if (v === 0) return vinceFaccia(t);   // la risposta n°1: vince subito
      if (fo.ris[o] === null) { fo.turno = o; return turnoFaccia(); }
      const a = fo.ris[t], b = fo.ris[o];
      if (a < 0 && b < 0) { fo.ris = [null, null]; fo.turno = fo.primo; foMsg('Nessuno dei due! Si riprova…'); return setTimeout(() => fase === 'faccia' && turnoFaccia(), 1400); }
      vinceFaccia(a < 0 ? o : b < 0 ? t : (a < b ? t : o));
    }
    function vinceFaccia(t) {
      fase = 'scelta'; fo.vince = t;
      const p = ctx.player(fo.pid[t]);
      ctx.stage.querySelectorAll('.ff-fo .fo-gio').forEach((x, k) => { x.classList.toggle('on', k === t); x.classList.toggle('vinto', k === t); });
      foMsg(`${SQ[t].emoji} <b>${esc(SQ[t].nome)}</b> vince il faccia a faccia! Gioca o passa?`);
      sfx.correct();
      ctx.setInfo(`${SQ[t].nome}: gioca o passa?`);
      infoGM(`${SQ[t].nome} ha vinto il faccia a faccia: gioca o passa? (lo può scegliere ${p?.name} dal telefono)`);
      ctx.setControls([
        { id: 'gioca:' + t, label: `Gioca ${SQ[t].nome}`, icon: '▶️', style: 'menta' },
        { id: 'gioca:' + (1 - t), label: `Passa a ${SQ[1 - t].nome}`, icon: '🔁', style: 'panna' },
      ]);
      for (const x of ctx.players()) if (!x.local) {
        if (x.id === fo.pid[t]) ctx.sendTo(x.id, 'scelta', { emoji: SQ[t].emoji, sq: t, altri: SQ[1 - t].nome, domanda: q.domanda });
        else ctx.phoneWait(x.id, { title: `${SQ[t].nome} vince il faccia a faccia`, text: 'Gioca o passa?', emoji: '⚡' });
      }
    }

    function gioca(s) {
      if (!['intro', 'scelta', 'faccia'].includes(fase)) return;
      ctx.stage.querySelector('.ff-fo')?.remove();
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
      if (fase === 'faccia') {
        if (fo.turno === null) return;
        rivelate.add(i); piatto += ptsDi(q, i);
        sfx.correct(); flip(i); aggiorna();
        return rispostaFaccia(i);
      }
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
      if (fase === 'faccia') { if (fo.turno === null) return; bigX(1); return rispostaFaccia(-1); }
      if (fase === 'gioco') {
        errori++;
        bigX(errori); aggiorna();
        membri(attiva).forEach(p => ctx.emote(p.id, 'triste', 1500));
        if (errori >= MAXERR) {
          tOut = setTimeout(() => steal(), 2200);
          ctx.setControls([]);
        } else controlliGioco();
      } else if (fase === 'steal') {
        stealErr = true; bigX(1); aggiorna();
        tOut = setTimeout(() => chiudi(attiva, `Steal fallito! ${esc(SQ[attiva].nome)} si tiene il piatto`), 2200);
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
      piatto *= mult;   // round doppi/tripli: si moltiplica alla fine, come in TV
      punti[s] += piatto;
      membri(s).forEach(p => { if (piatto) ctx.addPoints(p.id, piatto, { silent: true }); ctx.emote(p.id, 'esulta', 3000); });
      aggiorna();
      banner(testo, `+${piatto} a ${esc(SQ[s].nome)}`, s ? 'b' : 'a');
      if (piatto) { sfx.fanfare(); ctx.confetti({ count: 90 }); }
      const ultimo = r >= ROUND || Math.max(...punti) >= OBIETTIVO;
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
    const fineGara = () => r >= ROUND || Math.max(...punti) >= OBIETTIVO;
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
      if (id.startsWith('buzz:')) return buzz(+id.slice(5));
      switch (id) {
        case 'mischia': if (fase === 'squadre') { shuffle(ctx.players()).forEach((p, i) => squadra.set(p.id, i % 2)); sfx.whoosh(); schermataSquadre(); } break;
        case 'inizia': if (fase === 'squadre' && membri(0).length && membri(1).length) nuovoRound(); break;
        case 'cambia': if (fase === 'intro') { r--; nuovoRound(); } break;
        case 'cat': mostraCat = !mostraCat; aggiorna(); if (fase === 'intro') { r--; im--; nuovoRound(); } else if (fase === 'gioco') controlliGioco(); break;
        case 'errore': errore(); break;
        case 'scambia': if (fase === 'gioco') { attiva = 1 - attiva; errori = 0; aggiorna(); controlliGioco(); sfx.whoosh(); } break;
        case 'tutte': if (fase === 'esito') { q.risposte.forEach((_, i) => { if (!rivelate.has(i)) setTimeout(() => scopri(i), 150 * i); }); setTimeout(() => ctx.setControls(ctx.alive ? [
          { id: 'prossimo', label: fineGara() ? 'Risultato finale' : 'Prossimo round', icon: fineGara() ? '🏆' : '▶️', style: 'menta' }, { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' }] : []), 1600); } break;
        case 'prossimo': if (fase === 'esito') { if (fineGara()) finale(); else nuovoRound(); } break;
        case 'faccia': faccia(); break;
        case 'altro': if (fase === 'esito') nuovoRound(); break;
        case 'chiudi': if (fase === 'fine') ctx.end(); break;
        case 'end': if (fase === 'squadre') ctx.end({ podio: false }); else if (fase === 'fine') ctx.end(); else finale(); break;
        case 'next':
          if (fase === 'squadre') azione('inizia');
          else if (fase === 'intro') faccia();
          else if (fase === 'scelta') gioca(fo.vince);
          else if (fase === 'esito') azione('prossimo');
          else if (fase === 'fine') ctx.end();
          break;
      }
    }

    schermataSquadre();

    return {
      onAction: (id, valore) => azione(id, valore),
      onInput(p, d) {
        if (d?.a === 'cambia' && fase === 'squadre') azione('p:' + p.id);
        else if (d?.a === 'buzz' && fase === 'faccia' && fo.pid.includes(p.id)) buzz(fo.pid.indexOf(p.id));
        else if (d?.a === 'gp' && fase === 'scelta' && p.id === fo.pid[fo.vince]) gioca(d.v === 'passa' ? 1 - fo.vince : fo.vince);
      },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (/^[0-9]$/.test(k) && ['faccia', 'gioco', 'steal', 'esito'].includes(fase)) scopri(k === '0' ? 9 : +k - 1);
        else if (k === 'x') errore();
      },
      onPlayerJoin(p) { assicura(p); if (fase === 'squadre') schermataSquadre(); },
      destroy() { clearTimeout(tOut); },
    };
  },

  phone(view, data, api) {
    css();
    if (view === 'buzz') {
      api.root.innerHTML = `<div class="ffp buzz sq${data.sq}"><div class="ffp-tit">⚡ Faccia a faccia · contro <b>${api.esc(data.contro)}</b></div>
        ${data.domanda ? `<div class="ffp-q">${api.esc(data.domanda)}</div>` : ''}
        <button class="ffp-buzz" id="ffp-b">🔔<span>PREMI!</span></button><p class="ffp-nota">Chi preme prima risponde a voce</p></div>`;
      const b = api.root.querySelector('#ffp-b');
      b.addEventListener('pointerdown', () => { if (b.disabled) return; b.disabled = true; api.vibrate(60); api.sfx?.pop?.(); api.send({ a: 'buzz' }); }, { once: true });
      return;
    }
    if (view === 'scelta') {
      api.root.innerHTML = `<div class="ffp scelta sq${data.sq ?? 0}"><div class="ffp-tit">${data.emoji} Faccia a faccia vinto!</div>
        ${data.domanda ? `<div class="ffp-q">${api.esc(data.domanda)}</div>` : ''}
        <p class="ffp-nota">Giocate voi questo tabellone o lo passate a ${api.esc(data.altri)}?</p>
        <div class="ffp-gp"><button class="ffp-sc gioca" data-v="gioca">▶️<b>Gioca</b></button><button class="ffp-sc passa" data-v="passa">🔁<b>Passa</b></button></div></div>`;
      api.root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { api.vibrate(30); api.send({ a: 'gp', v: b.dataset.v }); });
      return;
    }
    if (view !== 'squadra') return;
    api.root.innerHTML = `<div class="ffp sq${data.sq}">
      <div class="big">${data.emoji}</div><h1>Sei in ${api.esc(data.nome)}</h1>
      <p>${data.compagni?.length ? 'Con ' + data.compagni.map(api.esc).join(', ') : 'Per ora sei da solo 😅'}</p>
      <button class="btn panna" id="ffp-c">🔁 Cambia squadra</button></div>`;
    api.root.querySelector('#ffp-c').onclick = () => { api.vibrate(30); api.send({ a: 'cambia' }); };
  },
};
