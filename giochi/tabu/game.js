// ============================================================
//  TABÙ 🤐 — a squadre
//  - Si formano due squadre (dal game master, dalla TV o dal telefono).
//  - A turno una squadra gioca: uno descrive (vede la carta sul telefono),
//    i compagni indovinano a voce.
//  - Gli avversari vedono la stessa carta con le parole vietate e possono
//    premere BIP: il tempo si ferma e TUTTI votano se togliere il punto.
//    La carta bippata viene comunque scartata (come nel Taboo vero).
//  - Sulla TV: solo timer, punteggi e le parole già indovinate.
//  Le carte stanno in parole.json.
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

import { nomiSquadre, salvaNomeSquadra, nomiBaseSquadre, controlliNomi } from '../../js/squadre.js';

export default {
  nome: 'Tabù',
  icona: '🤐',
  colore: '#FF8FB8',
  descrizione: 'A squadre: fai indovinare la parola senza dire quelle vietate. Gli avversari ti controllano!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('tb-on');
    const cfg = await ctx.loadJSON('parole.json');
    const TEMPO = cfg.tempo || 60;
    const TURNI = cfg.turniPerSquadra || 3;
    const PASSI = cfg.passiPerTurno ?? 3;          // 0 = illimitati
    const PUNTI = cfg.puntiParola ?? 1;             // punti a ogni membro della squadra per ogni parola
    const PEN = cfg.penalitaBip ?? 1;
    const TEMPO_VOTO = cfg.tempoVoto || 15;
    const SQ = nomiSquadre(cfg.squadre);   // 🔴/🔵 con i nomi scelti dal GM (o Rossi/Blu)
    const { esc, sfx, renderBust } = ctx;

    // tutte le parole in MAIUSCOLO
    const MAIU = w => String(w).toLocaleUpperCase('it-IT');
    const CARTE = cfg.carte.map(c => ({ parola: MAIU(c.parola), vietate: c.vietate.map(MAIU) }));
    let mazzo = shuffle(CARTE), im = 0;
    const pesca = () => { if (im >= mazzo.length) { mazzo = shuffle(CARTE); im = 0; } return mazzo[im++]; };

    const squadra = new Map();        // pid -> 0 | 1
    const punti = [0, 0];
    const giro = [0, 0];              // a chi tocca descrivere, per squadra
    const stats = new Map();          // pid -> { descritte, bipOk }
    let turniFatti = 0, attiva = 0;
    let fase = 'squadre';             // squadre | pronto | gioco | voto | esito | fineturno | fine
    let carta = null, nCarta = 0, desc = null, passi = 0, indovinate = [];
    let voti = new Map(), bipper = null, votoRest = 0;
    const tmr = { tot: TEMPO, rest: TEMPO, run: false };
    let tickInt = null, votoInt = null, esitoT = null;
    let turniTot = TURNI * 2;
    let riprendi = false;          // squadre modificate a partita iniziata

    const st = pid => { if (!stats.has(pid)) stats.set(pid, { descritte: 0, bipOk: 0 }); return stats.get(pid); };
    const conTel = p => p && !p.local && p.connected !== false;
    const membri = s => ctx.players().filter(p => squadra.get(p.id) === s);
    const votanti = () => ctx.players().filter(conTel);
    const ruolo = p => !desc ? 'pubblico' : p.id === desc.id ? 'desc' : squadra.get(p.id) === attiva ? 'compagno' : 'avversario';
    const pronteSquadre = () => [0, 1].every(s => membri(s).some(conTel));

    function assicura(p) {
      if (squadra.has(p.id)) return;
      const a = membri(0).length, b = membri(1).length;
      squadra.set(p.id, a <= b ? 0 : 1);
    }
    function mischia() { shuffle(ctx.players()).forEach((p, i) => squadra.set(p.id, i % 2)); }

    // ======================================================
    //  SETUP: squadre
    // ======================================================
    function schermataSquadre() {
      fase = 'squadre'; desc = null;
      ctx.players().forEach(assicura);
      ctx.squadre?.(Object.fromEntries(ctx.players().map(p => [p.id, { i: squadra.get(p.id), emoji: SQ[squadra.get(p.id)]?.emoji }])));
      ctx.setQuestion(null); ctx.markPlayers({});
      const ok = pronteSquadre();
      ctx.stage.innerHTML = `<div class="tb"><div class="tb-setup">
        <h1 class="tb-title">🤐 Tabù</h1>
        <p class="tb-sub">Formate le squadre! Tocca un giocatore per cambiarlo di squadra</p>
        <div class="tb-teams">${[0, 1].map(s => `
          <div class="tb-team t${s}">
            <h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2>
            <div class="tb-mem">${membri(s).map(p => `<button class="tb-pl" data-id="${p.id}">${renderBust(p.avatar, { size: 84 })}<span>${esc(p.name)}</span>${p.local ? '<i title="senza telefono">📺</i>' : ''}</button>`).join('') || '<p class="tb-empty">Nessuno…</p>'}</div>
          </div>`).join('<div class="tb-vs">VS</div>')}</div>
        <p class="tb-warn">${ok ? `${TURNI} turni a testa · ${TEMPO} secondi a turno · ${PASSI ? `${PASSI} ${PASSI === 1 ? 'passo' : 'passi'} a turno` : 'passi illimitati'}` : '⚠️ Serve almeno un giocatore col telefono per squadra'}</p>
        <div class="tb-row">
          <button class="btn panna" data-a="mischia">🔀 Mischia</button>
          <button class="btn big menta" data-a="inizia" ${ok ? '' : 'disabled'}>▶ ${riprendi ? 'Riprendi' : 'Inizia'}</button>
        </div>
      </div></div>`;
      ctx.stage.querySelectorAll('.tb-pl').forEach(b => b.onclick = () => cambia(b.dataset.id));
      ctx.stage.querySelectorAll('.tb-team h2').forEach((h, i) => { h.title = 'Clicca per cambiare nome'; h.style.cursor = 'pointer'; h.onclick = () => { const v = prompt(`Nome della squadra ${SQ[i].emoji} (vuoto = nome base)`, SQ[i].nome); if (v !== null) rinomina(i, v); }; });
      ctx.stage.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`Squadre: ${SQ[0].nome} ${membri(0).length} · ${SQ[1].nome} ${membri(1).length}`);
      ctx.setControls([
        ...ctx.players().map(p => { const s = squadra.get(p.id); return { id: 'p:' + p.id, label: `${p.name} → ${SQ[1 - s].nome}`, icon: SQ[s].emoji, style: s ? 'cielo' : 'rosa' }; }),
        ...controlliNomi(SQ),
        { id: 'mischia', label: 'Mischia squadre', icon: '🔀', style: 'panna' },
        { id: 'inizia', label: riprendi ? 'Riprendi la partita' : 'Inizia la partita', icon: '▶️', style: ok ? 'menta' : 'panna' },
        riprendi ? { id: 'end', label: 'Termina partita', icon: '🏁', style: 'corallo' } : { id: 'end', label: 'Esci dal gioco', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players()) if (!p.local) inviaVista(p);
    }
    function cambia(pid) {
      if (!squadra.has(pid)) return;
      squadra.set(pid, 1 - squadra.get(pid));
      sfx.click(); schermataSquadre();
    }

    // ======================================================
    //  TURNO
    // ======================================================
    function prossimoDescrittore(s) {
      const list = membri(s).filter(conTel);
      if (!list.length) return null;
      return list[giro[s]++ % list.length];
    }

    async function nuovoTurno() {
      if (!ctx.alive) return;
      if (!pronteSquadre()) { ctx.toast('Manca un giocatore col telefono in una squadra'); return schermataSquadre(); }
      desc = prossimoDescrittore(attiva);
      fase = 'pronto'; indovinate = []; passi = 0; carta = null;
      tmr.tot = tmr.rest = TEMPO; tmr.run = false;
      ctx.setControls([]); ctx.setQuestion(null);
      ctx.phoneWait(null, { title: `Tocca a ${SQ[attiva].nome}!`, text: 'Guarda la TV 📺', emoji: SQ[attiva].emoji });
      await ctx.intermezzo('round', { titolo: `Tocca a ${SQ[attiva].nome}!`, sottotitolo: `Descrive ${desc.name}`, durata: 2000 });
      if (!ctx.alive || fase !== 'pronto') return;
      disegnaGioco();
      for (const p of ctx.players()) if (!p.local) inviaVista(p);
      ctx.setInfo(`Turno ${turniFatti + 1}/${turniTot} · ${SQ[attiva].nome} · descrive ${desc.name}`);
      ctx.setControls([
        { id: 'via', label: 'Via! Parte il tempo', icon: '▶️', style: 'menta' },
        { id: 'cambia-desc', label: 'Fai descrivere un altro', icon: '🔁', style: 'panna' },
        { id: 'squadre', label: 'Modifica squadre', icon: '👥', style: 'panna' },
        { id: 'end', label: 'Termina partita', icon: '🏁', style: 'corallo' },
      ]);
    }

    function via() {
      if (fase !== 'pronto') return;
      fase = 'gioco'; tmr.run = true;
      sfx.whoosh();
      clearInterval(tickInt); tickInt = setInterval(tick, 1000);
      aggiornaTV();
      nuovaCarta();
    }

    function tick() {
      if (!ctx.alive) { clearInterval(tickInt); return; }
      if (!tmr.run || ctx.paused) return;
      tmr.rest = Math.max(0, tmr.rest - 1);
      if (tmr.rest <= 5 && tmr.rest > 0) sfx.tick();
      disegnaTimer();
      if (tmr.rest === 0) { tmr.run = false; clearInterval(tickInt); sfx.timeUp(); fineTurno(); }
      else if (tmr.rest % 5 === 0) controlliGioco();
    }

    function nuovaCarta() {
      carta = pesca(); nCarta++;
      for (const p of ctx.players()) if (!p.local) inviaVista(p);
      controlliGioco();
    }

    function controlliGioco() {
      if (fase !== 'gioco' || !carta) return;
      ctx.setQuestion({ titolo: `${SQ[attiva].emoji} ${SQ[attiva].nome} · descrive ${desc.name}`, testo: carta.parola, vietate: carta.vietate, nota: `Indovinate ${indovinate.length} · ⏱ ${tmr.rest}s` });
      ctx.setInfo(`Turno ${turniFatti + 1}/${turniTot} · ${SQ[attiva].nome} · ⏱ ${tmr.rest}s`);
      const passiLeft = PASSI ? PASSI - passi : null;
      ctx.setControls([
        { id: 'giusta', label: 'Indovinata!', icon: '✅', style: 'menta' },
        { id: 'passo', label: passiLeft === null ? 'Passo' : `Passo (${passiLeft})`, icon: '⏭️', style: passiLeft === 0 ? 'panna' : 'cielo' },
        { id: 'bip', label: 'BIP! (fai votare)', icon: '🚨', style: 'corallo' },
        { id: 'tempo+', label: '+15 secondi', icon: '⏱️', style: 'panna' },
        { id: 'fine-turno', label: 'Chiudi il turno', icon: '⏹️', style: 'panna' },
        { id: 'end', label: 'Termina partita', icon: '🏁', style: 'corallo' },
      ]);
    }

    function giusta() {
      if (fase !== 'gioco' || !carta) return;
      indovinate.push(carta.parola);
      punti[attiva]++;
      membri(attiva).forEach(p => ctx.addPoints(p.id, PUNTI, { silent: true }));
      st(desc.id).descritte++;
      sfx.correct(); ctx.emote(desc.id, 'esulta', 1600);
      mostraParola(carta.parola);
      aggiornaTV();
      nuovaCarta();
    }
    function passo() {
      if (fase !== 'gioco' || !carta) return;
      if (PASSI && passi >= PASSI) return;
      passi++; sfx.whoosh();
      nuovaCarta();
    }

    // ---------- BIP e votazione ----------
    function bip(pid) {
      if (fase !== 'gioco' || !carta) return;
      fase = 'voto'; tmr.run = false;
      bipper = pid ? ctx.player(pid) : null;
      voti = new Map(); votoRest = TEMPO_VOTO; gmUlt = '';
      sfx.bip ? sfx.bip() : sfx.buzz();
      if (bipper) ctx.emote(bipper.id, 'arrabbiato', 2500);
      disegnaTimer();
      disegnaVoto();
      for (const p of ctx.players()) if (!p.local) inviaVista(p);
      ctx.setInfo(`🚨 BIP${bipper ? ' di ' + bipper.name : ''} · votazione in corso`);
      gmVoto();
      clearInterval(votoInt);
      votoInt = setInterval(() => {
        if (!ctx.alive) return clearInterval(votoInt);
        if (ctx.paused || fase !== 'voto') return;
        votoRest--;
        aggiornaVoto();
        if (votoRest <= 0) chiudiVoto();
      }, 1000);
    }
    function vota(p, v) {
      if (fase !== 'voto' || !conTel(p)) return;
      voti.set(p.id, !!v);
      ctx.sendTo(p.id, 'votato', { v: !!v });
      sfx.pop();
      aggiornaVoto();
      if (votanti().every(x => voti.has(x.id))) setTimeout(() => chiudiVoto(), 700);
    }
    function chiudiVoto(forza) {
      if (fase !== 'voto') return;
      clearInterval(votoInt);
      const si = [...voti.values()].filter(Boolean).length, no = voti.size - si;
      const pen = forza !== undefined ? forza : si > no;   // parità = niente penalità
      fase = 'esito';
      if (pen) {
        punti[attiva]--;
        membri(attiva).forEach(p => ctx.addPoints(p.id, -PEN, { silent: true }));
        if (bipper) st(bipper.id).bipOk++;
        sfx.wrong(); ctx.emote(desc.id, 'triste', 2500);
      } else { sfx.correct(); ctx.emote(desc.id, 'esulta', 2000); }
      aggiornaTV();
      const box = ctx.stage.querySelector('.tb-bip');
      if (box) {
        box.classList.add('fatto', pen ? 'pen' : 'salvo');
        box.querySelector('.tb-esito').innerHTML = pen
          ? `<b>−1</b> a ${esc(SQ[attiva].nome)}`
          : forza === false ? 'Non vale: si continua! 😇' : si === no && voti.size ? 'Parità: niente penalità 😇' : 'Niente penalità 😇';
      }
      ctx.phoneWait(null, { title: pen ? 'Punto tolto!' : 'Niente penalità', text: 'Si riparte…', emoji: pen ? '🚨' : '😇', mood: pen ? 'triste' : 'felice' });
      ctx.setControls([]);
      clearTimeout(esitoT);
      esitoT = setTimeout(() => {
        if (!ctx.alive || fase !== 'esito') return;
        ctx.stage.querySelector('.tb-bip')?.remove();
        fase = 'gioco'; tmr.run = tmr.rest > 0;
        clearInterval(tickInt); tickInt = setInterval(tick, 1000);
        disegnaTimer();
        nuovaCarta();   // la carta bippata si scarta sempre
      }, 4800);   // il risultato resta sulla TV ~5 secondi
    }

    // ---------- fine turno / partita ----------
    function fineTurno() {
      if (!['gioco', 'voto', 'esito', 'pronto'].includes(fase)) return;
      clearInterval(tickInt); clearInterval(votoInt); clearTimeout(esitoT);
      tmr.run = false; fase = 'fineturno'; carta = null;
      turniFatti++;
      const n = indovinate.length;
      ctx.stage.querySelector('.tb-bip')?.remove();
      const ultimo = turniFatti >= turniTot;
      const centro = ctx.stage.querySelector('.tb-center');
      if (centro) centro.innerHTML = `<div class="tb-fine card">
        <div class="tb-fine-e">${n ? '🎉' : '😬'}</div>
        <h2>Tempo!</h2>
        <p>I <b class="c${attiva}">${esc(SQ[attiva].nome)}</b> hanno indovinato <b>${n}</b> ${n === 1 ? 'parola' : 'parole'}</p>
        <p class="tb-next">${ultimo ? 'Ultimo turno finito: vediamo chi ha vinto!' : `Prossimi: <b class="c${1 - attiva}">${esc(SQ[1 - attiva].nome)}</b>`}</p>
      </div>`;
      ctx.stage.querySelector('.tb-words')?.classList.add('fine');
      membri(attiva).forEach(p => ctx.emote(p.id, n ? 'esulta' : 'triste', 2500));
      if (n) ctx.confetti({ count: 60 });
      ctx.phoneWait(null, { title: 'Tempo scaduto!', text: `${SQ[attiva].nome}: ${n} ${n === 1 ? 'parola' : 'parole'}`, emoji: '⏰' });
      ctx.setQuestion(null);
      ctx.setInfo(`Fine turno ${turniFatti}/${turniTot} · ${SQ[0].nome} ${punti[0]} – ${punti[1]} ${SQ[1].nome}`);
      ctx.setControls([
        { id: 'prossimo', label: ultimo ? 'Risultati finali' : `Tocca a ${SQ[1 - attiva].nome}`, icon: ultimo ? '🏆' : '▶️', style: 'menta' },
        ...(ultimo ? [{ id: 'altro-giro', label: 'Ancora un giro a testa', icon: '🔁', style: 'cielo' }] : []),
        { id: 'squadre', label: 'Modifica squadre', icon: '👥', style: 'panna' },
        { id: 'end', label: 'Termina partita', icon: '🏁', style: 'corallo' },
      ]);
    }
    function prossimo() {
      if (fase !== 'fineturno') return;
      if (turniFatti >= turniTot) return finale();
      attiva = 1 - attiva;
      nuovoTurno();
    }

    async function finale() {
      if (fase === 'fine') return;
      clearInterval(tickInt); clearInterval(votoInt); clearTimeout(esitoT);
      fase = 'fine'; desc = null;
      const v = punti[0] === punti[1] ? -1 : punti[0] > punti[1] ? 0 : 1;
      // medaglie
      const list = ctx.players().map(p => ({ p, s: st(p.id) }));
      const best = (f, min) => { const m = Math.max(0, ...list.map(x => f(x.s))); return m >= min ? list.filter(x => f(x.s) === m) : []; };
      best(s => s.descritte, 1).forEach(x => ctx.medaglia(x.p.id, { emoji: '🗣️', nome: 'Oratore', desc: `${x.s.descritte} parole fatte indovinare` }));
      best(s => s.bipOk, 1).forEach(x => ctx.medaglia(x.p.id, { emoji: '🚨', nome: 'Sceriffo', desc: `${x.s.bipOk} bip a segno` }));
      if (v >= 0) membri(v).forEach(p => ctx.medaglia(p.id, { emoji: SQ[v].emoji, nome: `Campioni ${SQ[v].nome}` }));

      ctx.setQuestion(null); ctx.setControls([{ id: 'chiudi', label: 'Classifica e podio', icon: '🏆', style: 'menta' }]);
      ctx.setInfo(`Finale · ${SQ[0].nome} ${punti[0]} – ${punti[1]} ${SQ[1].nome}`);
      ctx.phoneWait(null, { title: 'Fine partita!', text: 'Guarda la TV 🏆', emoji: '🏁' });
      await ctx.intermezzo('classifica', { titolo: 'E vincono…' });
      if (!ctx.alive) return;
      ctx.stage.innerHTML = `<div class="tb"><div class="tb-final">
        <h1 class="tb-title">${v < 0 ? '🤝 Pareggio!' : `${SQ[v].emoji} Vince ${esc(SQ[v].nome)}!`}</h1>
        <div class="tb-fscore"><span class="c0">${punti[0]}</span><i>–</i><span class="c1">${punti[1]}</span></div>
        <div class="tb-teams">${[0, 1].map(s => `
          <div class="tb-team t${s} ${v === s ? 'win' : v >= 0 ? 'lose' : ''}">
            <h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2>
            <div class="tb-mem">${membri(s).map(p => `<div class="tb-pl">${renderBust(p.avatar, { size: 96, emote: v === s || v < 0 ? 'balla' : 'triste' })}<span>${esc(p.name)}</span></div>`).join('')}</div>
          </div>`).join('<div class="tb-vs">VS</div>')}</div>
      </div></div>`;
      sfx.fanfare(); ctx.confetti();
      for (const p of ctx.players()) {
        if (p.local) continue;
        const s = squadra.get(p.id);
        ctx.phoneWait(p.id, v < 0 ? { title: 'Pareggio!', emoji: '🤝', mood: 'felice' } : s === v ? { title: 'Avete vinto!', emoji: '🏆', mood: 'felice' } : { title: 'Avete perso…', text: 'La rivincita?', emoji: '😢', mood: 'triste' });
      }
    }

    // ======================================================
    //  DISEGNO TV
    // ======================================================
    const RING = 2 * Math.PI * 88;
    function disegnaGioco() {
      ctx.stage.innerHTML = `<div class="tb tb-game">
        <div class="tb-turno">Turno ${turniFatti + 1} / ${turniTot}</div>
        ${[0, 1].map(s => `<div class="tb-score t${s}"><span class="e">${SQ[s].emoji}</span><b>${esc(SQ[s].nome)}</b><span class="n">${punti[s]}</span></div>`).join('')}
        <div class="tb-center">
          <div class="tb-ring"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="88"/><circle class="fg" cx="100" cy="100" r="88" style="stroke-dasharray:${RING}"/></svg>
            <div class="tb-sec">${tmr.rest}</div><div class="tb-lab">secondi</div></div>
          <div class="tb-who">${renderBust(desc.avatar, { size: 86 })}<div><small>descrive</small><b>${esc(desc.name)}</b></div></div>
          <div class="tb-ready">Pronti? <span>Parte quando ${esc(desc.name)} preme <b>Via</b></span></div>
        </div>
        <div class="tb-words"></div>
      </div>`;
      aggiornaTV(); disegnaTimer();
    }
    function aggiornaTV() {
      const root = ctx.stage.querySelector('.tb-game');
      if (!root) return;
      root.classList.toggle('in-gioco', fase !== 'pronto');
      [0, 1].forEach(s => {
        const b = root.querySelector(`.tb-score.t${s}`);
        b.classList.toggle('on', s === attiva);
        const n = b.querySelector('.n');
        if (n.textContent !== String(punti[s])) { n.textContent = punti[s]; n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }
      });
    }
    function disegnaTimer() {
      const r = ctx.stage.querySelector('.tb-ring');
      if (!r) return;
      r.querySelector('.fg').style.strokeDashoffset = RING * (1 - tmr.rest / tmr.tot);
      r.querySelector('.tb-sec').textContent = tmr.rest;
      r.classList.toggle('low', tmr.rest <= 10);
      r.classList.toggle('fermo', !tmr.run && fase !== 'pronto');
    }
    function mostraParola(w) {
      const box = ctx.stage.querySelector('.tb-words');
      if (!box) return;
      box.insertAdjacentHTML('beforeend', `<span class="tb-w">${esc(w)}</span>`);
      const f = ctx.el(`<div class="tb-flash">✅ ${esc(w)}</div>`);
      ctx.stage.querySelector('.tb-game').appendChild(f);
      setTimeout(() => f.remove(), 1700);
    }
    function disegnaVoto() {
      const root = ctx.stage.querySelector('.tb-game');
      if (!root) return;
      root.querySelector('.tb-bip')?.remove();
      root.insertAdjacentHTML('beforeend', `<div class="tb-bip">
        <div class="tb-bip-h">🚨 BIP!</div>
        <p class="tb-bip-s">${bipper ? `<b>${esc(bipper.name)}</b> dice` : 'Il game master dice'} che ${esc(desc.name)} ha detto una parola vietata</p>
        <div class="tb-card card"><div class="w">${esc(carta.parola)}</div><ul>${carta.vietate.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div>
        <div class="tb-votes">
          <div class="tb-v si"><div class="lab">👎 Togli il punto</div><div class="n">0</div><div class="who"></div></div>
          <div class="tb-v no"><div class="lab">👍 Non vale</div><div class="n">0</div><div class="who"></div></div>
        </div>
        <div class="tb-esito">Votate dal telefono! <span class="t">${votoRest}</span></div>
      </div>`);
      aggiornaVoto();
    }
    function aggiornaVoto() {
      const b = ctx.stage.querySelector('.tb-bip');
      if (!b || fase !== 'voto') return;
      for (const [cls, val] of [['si', true], ['no', false]]) {
        const ids = [...voti].filter(([, v]) => v === val).map(([id]) => id);
        b.querySelector(`.tb-v.${cls} .n`).textContent = ids.length;
        b.querySelector(`.tb-v.${cls} .who`).innerHTML = ids.map(id => ctx.player(id)).filter(Boolean).map(p => renderBust(p.avatar, { size: 46 })).join('');
      }
      const t = b.querySelector('.tb-esito .t');
      if (t) t.textContent = `${voti.size}/${votanti().length} · ${votoRest}s`;
      gmVoto();
    }
    // sull'iPad: quanti votano cosa, chi manca, e i due bottoni per decidere subito
    let gmUlt = '';
    function gmVoto() {
      if (fase !== 'voto' || !carta) return;
      const nomi = v => [...voti].filter(([, x]) => x === v).map(([id]) => ctx.player(id)?.name).filter(Boolean);
      const si = nomi(true), no = nomi(false), manca = votanti().filter(p => !voti.has(p.id)).map(p => p.name);
      const chiave = si.join() + '|' + no.join() + '|' + manca.join();
      ctx.setInfo(`🚨 Votazione · 👎 ${si.length} togli · 👍 ${no.length} non vale · ⏱ ${votoRest}s`);
      if (chiave === gmUlt) return;
      gmUlt = chiave;
      ctx.setQuestion({
        titolo: `🚨 BIP${bipper ? ' di ' + bipper.name : ''} · votazione ${voti.size}/${votanti().length}`,
        testo: carta.parola, vietate: carta.vietate,
        nota: `👎 Togli il punto: ${si.length}${si.length ? ' (' + si.join(', ') + ')' : ''}  ·  👍 Non vale: ${no.length}${no.length ? ' (' + no.join(', ') + ')' : ''}${manca.length ? '  ·  ⏳ Mancano: ' + manca.join(', ') : ''}`,
      });
      ctx.setControls([
        { id: 'voto-si', label: `Togli il punto · ${si.length} vot${si.length === 1 ? 'o' : 'i'}`, icon: '👎', style: 'corallo' },
        { id: 'voto-no', label: `Non vale · ${no.length} vot${no.length === 1 ? 'o' : 'i'}`, icon: '👍', style: 'menta' },
      ]);
    }

    // ======================================================
    //  TELEFONI
    // ======================================================
    function inviaVista(p) {
      if (!p || p.local) return;
      const s = squadra.get(p.id);
      const io = s === undefined ? null : SQ[s];
      if (fase === 'squadre') {
        return ctx.sendTo(p.id, 'squadra', { sq: s, nome: io?.nome, emoji: io?.emoji, compagni: membri(s).filter(x => x.id !== p.id).map(x => x.name) });
      }
      if (fase === 'pronto') {
        if (p.id === desc.id) return ctx.sendTo(p.id, 'pronto', { tempo: TEMPO, passi: PASSI });
        return ctx.phoneWait(p.id, ruolo(p) === 'compagno'
          ? { title: `Descrive ${desc.name}`, text: 'Tocca alla tua squadra: preparati a indovinare!', emoji: '👂' }
          : { title: `Tocca a ${SQ[attiva].nome}`, text: 'Tu controlli le parole vietate: tieniti pronto a bippare!', emoji: '🕵️' });
      }
      if (fase === 'gioco' && carta) {
        const r = ruolo(p);
        if (r === 'desc') return ctx.sendTo(p.id, 'descrivi', { carta, n: nCarta, passi: PASSI ? PASSI - passi : null, fatte: indovinate.length });
        if (r === 'compagno') return ctx.sendTo(p.id, 'indovina', { chi: desc.name, fatte: indovinate.length, sq: attiva });
        return ctx.sendTo(p.id, 'controlla', { carta, n: nCarta, chi: desc.name, sq: attiva });
      }
      if (fase === 'voto' && carta) {
        if (voti.has(p.id)) return ctx.sendTo(p.id, 'votato', { v: voti.get(p.id) });
        return ctx.sendTo(p.id, 'vota', { carta, chi: desc.name, da: bipper?.name || 'Il game master', sq: SQ[attiva].nome });
      }
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function rinomina(i, v) {
      if (v === null) salvaNomeSquadra(i, ''); else salvaNomeSquadra(i, v);
      Object.assign(SQ[i], nomiSquadre(cfg.squadre)[i]);
      sfx.pop(); schermataSquadre();
    }
    function azione(id, valore) {
      if (id.startsWith('nome:') && fase === 'squadre') return rinomina(+id.slice(5), valore ?? '');
      if (id === 'nomi-base' && fase === 'squadre') { nomiBaseSquadre(); [0, 1].forEach(i => Object.assign(SQ[i], nomiSquadre(cfg.squadre)[i])); sfx.pop(); return schermataSquadre(); }
      if (id.startsWith('p:')) return fase === 'squadre' && cambia(id.slice(2));
      switch (id) {
        case 'mischia': if (fase === 'squadre') { mischia(); sfx.whoosh(); schermataSquadre(); } break;
        case 'inizia':
          if (fase !== 'squadre' || !pronteSquadre()) break;
          if (riprendi) { riprendi = false; if (turniFatti >= turniTot) finale(); else nuovoTurno(); }
          else { attiva = 0; nuovoTurno(); }
          break;
        case 'via': via(); break;
        case 'cambia-desc': if (fase === 'pronto') { const n = prossimoDescrittore(attiva); if (n) { desc = n; sfx.click(); disegnaGioco(); for (const p of ctx.players()) if (!p.local) inviaVista(p); ctx.setInfo(`Turno ${turniFatti + 1}/${turniTot} · ${SQ[attiva].nome} · descrive ${desc.name}`); } } break;
        case 'squadre':
          if (fase === 'pronto') giro[attiva] = Math.max(0, giro[attiva] - 1);
          else if (fase === 'fineturno') attiva = 1 - attiva;
          else break;
          riprendi = true; clearInterval(tickInt); schermataSquadre();
          break;
        case 'giusta': giusta(); break;
        case 'passo': passo(); break;
        case 'bip': bip(null); break;
        case 'tempo+': if (fase === 'gioco' || fase === 'voto') { tmr.rest += 15; tmr.tot = Math.max(tmr.tot, tmr.rest); disegnaTimer(); controlliGioco(); } break;
        case 'fine-turno': if (fase === 'gioco') { sfx.timeUp(); fineTurno(); } break;
        case 'voto-si': chiudiVoto(true); break;
        case 'voto-no': chiudiVoto(false); break;
        case 'prossimo': prossimo(); break;
        case 'altro-giro': if (fase === 'fineturno') { turniTot += 2; prossimo(); } break;
        case 'chiudi': if (fase === 'fine') ctx.end(); break;
        case 'end':
          if (fase === 'squadre' && !riprendi) ctx.end({ podio: false });
          else if (fase === 'fine') ctx.end();
          else finale();
          break;
        case 'next':
          if (fase === 'squadre') azione('inizia');
          else if (fase === 'pronto') via();
          else if (fase === 'fineturno') prossimo();
          else if (fase === 'fine') ctx.end();
          break;
      }
    }
    schermataSquadre();

    return {
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'cambia' && fase === 'squadre') return cambia(p.id);
        if (d.a === 'via' && fase === 'pronto' && p.id === desc?.id) return via();
        if ((d.a === 'giusta' || d.a === 'passo') && fase === 'gioco' && p.id === desc?.id && d.n === nCarta) return d.a === 'giusta' ? giusta() : passo();
        if (d.a === 'bip' && fase === 'gioco' && d.n === nCarta && ruolo(p) === 'avversario') return bip(p.id);
        if (d.a === 'voto') return vota(p, d.v);
      },
      onAction(id, valore) { azione(id, valore); },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (k === 'g') giusta();
        else if (k === 'n') passo();
        else if (k === 'b') bip(null);
        else if (k === 'y' && fase === 'voto') chiudiVoto(true);
        else if (k === 'x' && fase === 'voto') chiudiVoto(false);
      },
      onPlayerJoin(p) {
        assicura(p);
        if (fase === 'squadre') schermataSquadre();
        else inviaVista(p);
      },
      destroy() {
        clearInterval(tickInt); clearInterval(votoInt); clearTimeout(esitoT);
        document.body.classList.remove('tb-on');
      },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, data, api) {
    css();
    const root = api.root, esc = api.esc;
    const cartaHTML = c => `<div class="tp-card"><div class="w">${esc(c.parola)}</div><ul>${c.vietate.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div>`;
    const tap = (sel, fn) => { const b = root.querySelector(sel); if (b) b.onclick = () => { api.vibrate(35); fn(b); }; };

    if (view === 'squadra') {
      root.innerHTML = `<div class="tp tp-msg sq${data.sq}">
        <div class="tp-big">${data.emoji || '❔'}</div>
        <h1>Sei in ${esc(data.nome || '…')}</h1>
        <p>${data.compagni?.length ? 'Con ' + data.compagni.map(esc).join(', ') : 'Per ora sei da solo 😅'}</p>
        <button class="btn panna" id="tp-c">🔁 Cambia squadra</button>
      </div>`;
      tap('#tp-c', () => api.send({ a: 'cambia' }));
    } else if (view === 'pronto') {
      root.innerHTML = `<div class="tp tp-msg">
        <div class="tp-av">${api.renderAvatar(api.me.avatar, { size: 140, emote: 'saluta' })}</div>
        <h1>Tocca a te descrivere!</h1>
        <p>Hai <b>${data.tempo} secondi</b>. Non dire le parole vietate: gli avversari ti controllano 👀</p>
        <button class="btn big menta" id="tp-via">▶ Via!</button>
      </div>`;
      tap('#tp-via', b => { b.disabled = true; api.sfx.pop(); api.send({ a: 'via' }); });
    } else if (view === 'descrivi') {
      root.innerHTML = `<div class="tp tp-play">
        <p class="tp-top">Fai indovinare · <b>${data.fatte}</b> fatte</p>
        ${cartaHTML(data.carta)}
        <div class="tp-btns">
          <button class="btn corallo" id="tp-p" ${data.passi === 0 ? 'disabled' : ''}>⏭️ Passo${data.passi !== null ? ` (${data.passi})` : ''}</button>
          <button class="btn big menta" id="tp-g">✅ Indovinata!</button>
        </div>
      </div>`;
      tap('#tp-g', b => { b.disabled = true; api.send({ a: 'giusta', n: data.n }); });
      tap('#tp-p', b => { b.disabled = true; api.send({ a: 'passo', n: data.n }); });
    } else if (view === 'indovina') {
      root.innerHTML = `<div class="tp tp-msg">
        <div class="tp-big">👂</div>
        <h1>Indovina!</h1>
        <p>Ascolta <b>${esc(data.chi)}</b> e urla la risposta</p>
        <div class="tp-count">${data.fatte} ${data.fatte === 1 ? 'parola indovinata' : 'parole indovinate'}</div>
      </div>`;
    } else if (view === 'controlla') {
      root.innerHTML = `<div class="tp tp-play">
        <p class="tp-top">Controlla <b>${esc(data.chi)}</b>: non deve dire…</p>
        ${cartaHTML(data.carta)}
        <button class="tp-bip" id="tp-b">🚨 BIP!</button>
      </div>`;
      tap('#tp-b', b => { b.disabled = true; api.vibrate([120, 60, 120]); (api.sfx.bip || api.sfx.buzz)(); api.send({ a: 'bip', n: data.n }); });
    } else if (view === 'vota') {
      root.innerHTML = `<div class="tp tp-play">
        <p class="tp-top">🚨 <b>${esc(data.da)}</b> ha bippato ${esc(data.chi)}</p>
        ${cartaHTML(data.carta)}
        <p class="tp-q">Ha detto una parola vietata?</p>
        <div class="tp-btns">
          <button class="btn big corallo" id="tp-si">👎 Sì, via il punto</button>
          <button class="btn big menta" id="tp-no">👍 No, non vale</button>
        </div>
      </div>`;
      tap('#tp-si', () => api.send({ a: 'voto', v: true }));
      tap('#tp-no', () => api.send({ a: 'voto', v: false }));
    } else if (view === 'votato') {
      root.innerHTML = `<div class="tp tp-msg">
        <div class="tp-big">${data.v ? '👎' : '👍'}</div>
        <h1>Voto inviato!</h1>
        <p>Aspettiamo gli altri…</p>
      </div>`;
    }
  },
};
