// ============================================================
//  PASSAPAROLA 🎡 — la ruota dell'alfabeto
//  Modalità: "Da solo" (un giocatore alla volta) o "1 contro 1".
//  Si risponde a voce; il game master giudica dall'iPad (o dalla tastiera).
//  - Errore: il tempo si ferma, sulla TV compare la risposta; "Riprendi" fa
//    ripartire (nell'1 contro 1 tocca all'altro).
//  - Passaparola: la lettera torna al giro dopo (nell'1 contro 1 passa la mano).
//  Chi guarda manda emote dal telefono: compaiono nella colonna "Pubblico".
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const etichetta = q => (q.tipo === 'contiene' ? 'Contiene la' : 'Inizia con');

// emote del pubblico (telefono -> TV)
const EMOTE = [
  { id: 'ride', emoji: '😂', label: 'Ahah' },
  { id: 'esulta', emoji: '🎉', label: 'Evvai' },
  { id: 'applausi', emoji: '👏', label: 'Bravo', av: 'esulta' },
  { id: 'sorpreso', emoji: '😮', label: 'Wow' },
  { id: 'balla', emoji: '💃', label: 'Balla' },
  { id: 'triste', emoji: '😢', label: 'Nooo' },
  { id: 'arrabbiato', emoji: '😡', label: 'Grrr' },
  { id: 'fuoco', emoji: '🔥', label: 'Fuoco', av: 'esulta' },
];
const EMOTE_TEL = EMOTE.map(({ id, emoji, label }) => ({ id, emoji, label }));

export default {
  nome: 'Passaparola',
  icona: '🎡',
  colore: '#63B8FF',
  descrizione: 'La ruota dell\'alfabeto: da soli o uno contro uno, contro il tempo.',
  collegamento: false,
  minGiocatori: 1,
  timerProprio: true, // cronometri per giocatore: l'iPad nasconde il cronometro generico

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('pp-on'); // nasconde il timer generico: qui ci sono i cronometri dei giocatori
    const cfg = await ctx.loadJSON('domande.json');
    const LETTERE = Object.keys(cfg.lettere);
    const TEMPO = cfg.tempo || 150, PUNTI = cfg.puntiGiusta || 100, BONUS = cfg.bonusPerfetto || 500, VITTORIA = cfg.bonusVittoria || 300;
    const { esc, sfx, renderBust } = ctx;

    const varianti = Object.fromEntries(LETTERE.map(l => [l, shuffle(cfg.lettere[l])]));
    const usate = Object.fromEntries(LETTERE.map(l => [l, 0])); // varianti già usate per lettera
    const storico = []; // risultati delle partite, per le medaglie

    let fase = 'modo';            // modo | giocatori | gioco | fine
    let modo = null;              // solo | sfida
    let scelti = [];              // pid selezionati
    let mostraDef = cfg.mostraDefinizione !== false;
    let match = null;             // { g: [entry], a, stato: 'run'|'stop'|'fine', avviso, cambio }
    const ultimaEmote = new Map();

    const inPartita = pid => !!match && match.stato !== 'fine' && match.g.some(e => e.p.id === pid);
    const pubblico = () => ctx.players().filter(p => !inPartita(p.id));

    // ---------- schermata base con colonna pubblico ----------
    function shell(inner) {
      ctx.stage.innerHTML = `<div class="pp ${fase === 'gioco' ? 'pp-' + modo : ''}"><div class="pp-main">${inner}</div>
        <aside class="pp-pub"><div class="pp-pub-h">Pubblico</div><div class="pp-pub-list"></div></aside></div>`;
      drawPubblico();
    }
    function drawPubblico() {
      const box = ctx.stage.querySelector('.pp-pub-list');
      if (!box) return;
      const list = pubblico();
      box.innerHTML = list.length ? list.map(p => `<div class="pp-sp" data-id="${p.id}"><span class="av">${renderBust(p.avatar, { size: 64 })}</span><span class="nm">${esc(p.name)}</span></div>`).join('')
        : '<p class="pp-empty">Nessuno a guardare… 👀</p>';
    }
    function mostraEmote(p, em) {
      const row = ctx.stage.querySelector(`.pp-sp[data-id="${p.id}"]`);
      if (!row) return;
      const av = row.querySelector('.av');
      av.innerHTML = renderBust(p.avatar, { size: 64, emote: em.av || em.id });
      clearTimeout(av._t); av._t = setTimeout(() => { if (av.isConnected) av.innerHTML = renderBust(p.avatar, { size: 64 }); }, 2400);
      const f = ctx.el(`<span class="pp-float" style="--x:${Math.round(Math.random() * 40 - 20)}px">${em.emoji}</span>`);
      row.appendChild(f); setTimeout(() => f.remove(), 1800);
      sfx.pop();
    }

    // ---------- telefoni ----------
    function aggiornaTelefoni(escludi = []) {
      const chi = match && match.stato !== 'fine' ? match.g.map(e => e.p.name).join(' vs ') : '';
      for (const p of ctx.players()) {
        if (p.local || escludi.includes(p.id)) continue;
        ctx.sendTo(p.id, 'pubblico', { gioca: inPartita(p.id), emote: EMOTE_TEL, chi });
      }
    }

    // ---------- SETUP: modalità ----------
    function schermataModo() {
      fase = 'modo'; modo = null; scelti = []; match = null;
      ctx.setQuestion(null); ctx.markPlayers({});
      shell(`<div class="pp-setup">
        <h1 class="pp-title">🎡 Passaparola</h1>
        <p class="pp-sub">Come si gioca questa volta?</p>
        <div class="pp-modes">
          <button class="pp-mode" data-m="solo"><span class="e">🧍</span><b>Da solo</b><small>Un giocatore, una ruota, ${TEMPO} secondi</small></button>
          <button class="pp-mode" data-m="sfida"><span class="e">⚔️</span><b>1 contro 1</b><small>Due ruote: sbagli o passi, tocca all'altro</small></button>
        </div>
        <p class="pp-hint">Scegli dall'iPad, cliccando, o con i tasti <kbd>1</kbd> <kbd>2</kbd></p>
      </div>`);
      ctx.stage.querySelectorAll('.pp-mode').forEach(b => b.onclick = () => scegliModo(b.dataset.m));
      ctx.setInfo('Scegli la modalità');
      ctx.setControls([
        { id: 'modo-solo', label: 'Da solo', icon: '🧍', style: 'cielo' },
        { id: 'modo-sfida', label: '1 contro 1', icon: '⚔️', style: 'rosa' },
        { id: 'def', label: `Definizione sulla TV: ${mostraDef ? 'sì' : 'no'}`, icon: '👁️', style: 'panna' },
        { id: 'end', label: 'Fine gioco', icon: '🏁', style: 'corallo' },
      ]);
      aggiornaTelefoni();
    }
    function scegliModo(m) { modo = m; sfx.pop(); schermataGiocatori(); }

    // ---------- SETUP: giocatori ----------
    function schermataGiocatori() {
      fase = 'giocatori';
      const serve = modo === 'sfida' ? 2 : 1;
      scelti = scelti.filter(id => ctx.player(id)).slice(0, serve);
      const list = ctx.players();
      shell(`<div class="pp-setup">
        <h1 class="pp-title">${modo === 'sfida' ? '⚔️ Chi si sfida?' : '🧍 Chi gioca?'}</h1>
        <p class="pp-sub">Scegli ${serve === 2 ? '2 giocatori' : '1 giocatore'}</p>
        <div class="pp-pick">${list.map(p => `<button class="pp-pl ${scelti.includes(p.id) ? 'on' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 96, emote: scelti.includes(p.id) ? 'saluta' : 'idle' })}<span>${esc(p.name)}</span>${scelti.includes(p.id) ? `<i>${scelti.indexOf(p.id) + 1}</i>` : ''}</button>`).join('')}</div>
        <div class="pp-row">
          <button class="btn panna" data-a="indietro">↩ Modalità</button>
          <button class="btn ${mostraDef ? 'menta' : 'panna'}" data-a="def">👁️ Definizione sulla TV: ${mostraDef ? 'sì' : 'no'}</button>
          <button class="btn big menta" data-a="via" ${scelti.length === serve ? '' : 'disabled'}>▶ Inizia</button>
        </div>
      </div>`);
      ctx.stage.querySelectorAll('.pp-pl').forEach(b => b.onclick = () => toggle(b.dataset.id));
      ctx.stage.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`${modo === 'sfida' ? '1 contro 1' : 'Da solo'}: scegli ${serve} ${serve === 2 ? 'giocatori' : 'giocatore'}`);
      ctx.setControls([
        ...list.map(p => ({ id: 'p:' + p.id, label: p.name, icon: scelti.includes(p.id) ? '🟢' : '⚪', style: scelti.includes(p.id) ? 'menta' : 'panna' })),
        { id: 'via', label: 'Inizia', icon: '▶️', style: scelti.length === serve ? 'lilla' : 'panna' },
        { id: 'indietro', label: 'Cambia modalità', icon: '↩️', style: 'panna' },
        { id: 'def', label: `Definizione sulla TV: ${mostraDef ? 'sì' : 'no'}`, icon: '👁️', style: 'panna' },
      ]);
    }
    function toggle(pid) {
      const serve = modo === 'sfida' ? 2 : 1;
      if (scelti.includes(pid)) scelti = scelti.filter(x => x !== pid);
      else { scelti.push(pid); if (scelti.length > serve) scelti.shift(); }
      sfx.click(); schermataGiocatori();
    }

    // ---------- PARTITA ----------
    function nuovaRuota() {
      return LETTERE.map(l => ({ l, q: varianti[l][(usate[l]++) % varianti[l].length], stato: 'attesa' }));
    }
    async function iniziaPartita() {
      const serve = modo === 'sfida' ? 2 : 1;
      const gioc = scelti.map(id => ctx.player(id)).filter(Boolean);
      if (gioc.length !== serve) return;
      match = { g: gioc.map(p => ({ p, ruota: nuovaRuota(), i: 0, giuste: 0, sbagliate: 0, rem: TEMPO, done: false })), a: 0, stato: 'stop', avviso: null, cambio: false };
      fase = 'gioco';
      ctx.markPlayers(Object.fromEntries(ctx.players().map(p => [p.id, inPartita(p.id)])));
      aggiornaTelefoni();
      ctx.setControls([]);
      await ctx.intermezzo('round', modo === 'sfida'
        ? { titolo: `${gioc[0].name} vs ${gioc[1].name}`, sottotitolo: `${LETTERE.length} lettere a testa · ${TEMPO} secondi`, durata: 2400 }
        : { titolo: `Tocca a ${gioc[0].name}!`, sottotitolo: `${LETTERE.length} lettere · ${TEMPO} secondi`, durata: 2200 });
      if (!ctx.alive || !match) return;
      drawPartita();
      attiva(0);
    }

    function prossimo(e, k) {
      const r = e.ruota;
      for (let s = 1; s <= r.length; s++) { const j = (k + s) % r.length; if (r[j].stato === 'attesa' || r[j].stato === 'passata') return j; }
      return -1;
    }
    const cur = () => match.g[match.a];
    const altro = () => (modo === 'sfida' ? match.g[1 - match.a] : null);

    // fa partire il cronometro del giocatore a
    function attiva(a) {
      match.a = a; match.stato = 'run'; match.avviso = null; match.cambio = false;
      const e = cur();
      ctx.timer.start(e.rem, { onEnd: tempoScaduto, onTick: r => { e.rem = r; aggiornaOrologi(); } });
      sfx.whoosh();
      update(); syncGM();
    }
    function ferma(avviso, cambio) {
      const e = cur();
      if (!e.done) e.rem = ctx.timer.remaining;
      ctx.timer.pause();
      match.stato = 'stop'; match.avviso = avviso; match.cambio = cambio;
      update(); syncGM();
    }
    function riprendi() {
      if (!match || match.stato !== 'stop') return;
      const o = altro();
      if (match.cambio && o && !o.done) return attiva(match.g.indexOf(o));
      if (!cur().done) return attiva(match.a);
      if (o && !o.done) return attiva(match.g.indexOf(o));
      fineSfida();
    }
    function tempoScaduto() {
      const e = cur();
      e.rem = 0; e.done = true;
      const o = altro();
      if (o && !o.done) ferma({ tipo: 'tempo', testo: `Tempo finito per ${e.p.name}` }, true);
      else fineSfida();
    }

    function giudica(esito) {
      if (!match || match.stato !== 'run') return;
      const e = cur(), x = e.ruota[e.i];
      if (esito === 'giusta') {
        x.stato = 'giusta'; e.giuste++; ctx.addPoints(e.p.id, PUNTI); ctx.emote(e.p.id, 'esulta', 1200); sfx.correct();
        const n = prossimo(e, e.i);
        if (n < 0) {
          e.done = true; e.rem = ctx.timer.remaining;
          const o = altro();
          return o && !o.done ? ferma({ tipo: 'ok', testo: `${e.p.name} ha finito la ruota! 🎉` }, true) : fineSfida();
        }
        e.i = n; update(); syncGM();
      } else if (esito === 'sbagliata') {
        x.stato = 'sbagliata'; e.sbagliate++; ctx.emote(e.p.id, 'triste', 2000); sfx.wrong();
        const n = prossimo(e, e.i);
        if (n < 0) e.done = true; else e.i = n;
        // il tempo si ferma: si riparte quando il game master preme "Riprendi"
        ferma({ tipo: 'errore', testo: `Era: ${x.q.risposta}` }, modo === 'sfida');
      } else { // passaparola
        x.stato = 'passata'; sfx.whoosh();
        const n = prossimo(e, e.i);
        if (n >= 0) e.i = n;
        const o = altro();
        if (o && !o.done) { e.rem = ctx.timer.remaining; ctx.timer.pause(); attiva(match.g.indexOf(o)); }
        else { update(); syncGM(); }
      }
    }

    function fineSfida() {
      if (!match || match.stato === 'fine') return;
      ctx.timer.stop();
      match.stato = 'fine';
      const g = match.g;
      for (const e of g) if (e.giuste === LETTERE.length) { ctx.addPoints(e.p.id, BONUS); ctx.medaglia(e.p.id, { emoji: '⭐', nome: 'Ruota perfetta' }); }
      let vince = null;
      if (g.length === 2) {
        const [a, b] = g;
        vince = a.giuste !== b.giuste ? (a.giuste > b.giuste ? a : b) : a.sbagliate !== b.sbagliate ? (a.sbagliate < b.sbagliate ? a : b) : null;
        if (vince) { ctx.addPoints(vince.p.id, VITTORIA); ctx.emote(vince.p.id, 'esulta', 4000); }
      }
      storico.push({ modo, g: g.map(e => ({ pid: e.p.id, giuste: e.giuste, sbagliate: e.sbagliate })), vince: vince?.p.id });
      sfx.fanfare(); ctx.confetti({ count: 120 });
      update();
      drawPubblico();
      ctx.stage.querySelector('.pp-main').insertAdjacentHTML('beforeend', `<div class="pp-final card">
        <div class="pp-tag">${g.length === 2 ? (vince ? '🏆 Vince la sfida' : '🤝 Pareggio!') : '🏁 Ruota finita'}</div>
        ${vince ? `<div class="pp-win">${renderBust(vince.p.avatar, { size: 90, emote: 'esulta' })}<b>${esc(vince.p.name)}</b><span>+${VITTORIA} bonus</span></div>` : ''}
        <div class="pp-res">${g.map(e => `<div><span class="n">${esc(e.p.name)}</span><b>${e.giuste}</b><span>giuste · ${e.sbagliate} errori</span></div>`).join('')}</div>
        <p class="pp-wait">Dal game master: 🔁 Nuova partita oppure 🏁 Fine gioco</p>
      </div>`);
      ctx.setQuestion(null);
      ctx.setInfo('Partita finita');
      ctx.setControls([
        { id: 'nuova', label: 'Nuova partita', icon: '🔁', style: 'menta' },
        { id: 'end', label: 'Fine gioco e podio', icon: '🏁', style: 'corallo' },
      ]);
      for (const e of g) if (!e.p.local) ctx.phoneWait(e.p.id, { title: vince ? (vince === e ? 'Hai vinto! 🏆' : 'Sfida persa') : `${e.giuste} giuste!`, text: `${e.giuste} giuste · ${e.sbagliate} errori`, emoji: '🎡', mood: !vince || vince === e ? 'felice' : 'triste' });
      aggiornaTelefoni(g.map(e => e.p.id));
    }

    // ---------- disegno partita ----------
    function ruotaHTML(e, k, R, CX, CY, B) {
      return `<div class="pp-wheel" data-w="${k}">
        ${e.ruota.map((x, j) => {
          const a = (j / e.ruota.length) * Math.PI * 2 - Math.PI / 2;
          return `<div class="pp-l" data-j="${j}" style="left:${CX + R * Math.cos(a) - B / 2}px;top:${CY + R * Math.sin(a) - B / 2}px;width:${B}px;height:${B}px;font-size:${B * .5}px;animation-delay:${j * .025}s">${x.l}</div>`;
        }).join('')}
        <div class="pp-center" style="left:${CX - R + B * .9}px;top:${CY - R + B * .9}px;width:${2 * R - B * 1.8}px;height:${2 * R - B * 1.8}px"></div>
      </div>`;
    }
    function drawPartita() {
      if (modo === 'sfida') {
        shell(`${ruotaHTML(match.g[0], 0, 205, 255, 250, 56)}${ruotaHTML(match.g[1], 1, 205, 1065, 250, 56)}
          <div class="pp-vs">VS</div>
          <div class="pp-clue card"></div>`);
      } else {
        shell(`${ruotaHTML(match.g[0], 0, 300, 360, 385, 72)}
          <div class="pp-side"><div class="pp-clock"></div><div class="pp-clue card"></div></div>`);
      }
      update();
    }
    const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    function aggiornaOrologi() {
      match.g.forEach((e, k) => {
        const el = modo === 'sfida' ? ctx.stage.querySelector(`[data-w="${k}"] .pp-time`) : ctx.stage.querySelector('.pp-side .pp-time');
        if (!el) return;
        el.textContent = fmt(e.rem);
        el.classList.toggle('low', e.rem <= 10 && match.a === k && match.stato === 'run');
        const bar = el.parentElement.querySelector('.pp-bar i');
        if (bar) bar.style.width = (e.rem / TEMPO) * 100 + '%';
      });
    }
    function update() {
      if (!match) return;
      match.g.forEach((e, k) => {
        const w = ctx.stage.querySelector(`[data-w="${k}"]`);
        if (!w) return;
        const attiva = match.a === k && match.stato !== 'fine';
        w.classList.toggle('attiva', attiva && modo === 'sfida');
        w.classList.toggle('spenta', modo === 'sfida' && !attiva && match.stato !== 'fine');
        w.querySelectorAll('.pp-l').forEach(el => {
          const x = e.ruota[el.dataset.j];
          el.className = `pp-l st-${x.stato} ${Number(el.dataset.j) === e.i && !e.done && attiva ? 'cur' : ''}`;
        });
        const counts = `<div class="pp-count"><span class="ok">✓ ${e.giuste}</span><span class="ko">✗ ${e.sbagliate}</span></div>`;
        const center = w.querySelector('.pp-center');
        if (modo === 'sfida') {
          center.innerHTML = `${renderBust(e.p.avatar, { size: 100 })}<div class="pp-name">${esc(e.p.name)}</div>
            <div class="pp-timebox ${attiva && match.stato === 'run' ? '' : 'paused'}"><div class="pp-time">${fmt(e.rem)}</div><div class="pp-bar"><i style="width:${(e.rem / TEMPO) * 100}%"></i></div></div>${counts}`;
        } else {
          center.innerHTML = e.done || match.stato === 'fine' ? `<div class="pp-big small">${e.giuste}/${e.ruota.length}</div>` : `<div class="pp-big">${e.ruota[e.i].l}</div>`;
        }
      });
      if (modo !== 'sfida') {
        const e = match.g[0];
        ctx.stage.querySelector('.pp-clock').innerHTML = `<div class="pp-who">${renderBust(e.p.avatar, { size: 84 })}<div><div class="pp-name">${esc(e.p.name)}</div><div class="pp-count"><span class="ok">✓ ${e.giuste}</span><span class="ko">✗ ${e.sbagliate}</span><span class="rest">${e.ruota.filter(x => x.stato === 'attesa' || x.stato === 'passata').length} da fare</span></div></div></div>
          <div class="pp-timebox ${match.stato === 'run' ? '' : 'paused'}"><div class="pp-time">${fmt(e.rem)}</div><div class="pp-bar"><i style="width:${(e.rem / TEMPO) * 100}%"></i></div></div>`;
      }
      // indizio
      const clue = ctx.stage.querySelector('.pp-clue');
      if (!clue) return;
      if (match.stato === 'fine') { clue.remove(); return; }
      const e = cur(), x = e.ruota[e.i], av = match.avviso, o = altro();
      clue.className = `pp-clue card ${av?.tipo === 'errore' ? 'err' : ''} ${av ? 'stop' : ''}`;
      clue.innerHTML = av
        ? `<div class="pp-tag">${av.tipo === 'errore' ? '❌ Sbagliato!' : av.tipo === 'tempo' ? '⏰ Tempo!' : '⏸️ Stop'}</div>
           <div class="pp-def">${esc(av.testo)}</div>
           <div class="pp-wait">⏸️ Tempo fermo · si riparte dal game master${match.cambio && o && !o.done ? ` · <b>poi tocca a ${esc(o.p.name)}</b>` : ''}</div>`
        : `<div class="pp-tag">${modo === 'sfida' ? esc(e.p.name) + ' · ' : ''}${etichetta(x.q)} <b>${x.l}</b></div>
           ${mostraDef ? `<div class="pp-def">${esc(x.q.definizione)}</div>` : '<div class="pp-def muted">Ascolta il game master… 🎙️</div>'}`;
    }

    // ---------- iPad ----------
    function syncGM() {
      if (!match || match.stato === 'fine') return;
      const o = altro();
      // da fermo, se poi tocca all'altro, all'iPad mostro già la sua prossima lettera
      const e = match.stato === 'stop' && match.cambio && o && !o.done ? o : cur();
      const x = e.ruota[e.i], n = prossimo(e, e.i);
      ctx.setQuestion(e.done ? null : {
        numero: `${x.l} · ${e.p.name}`,
        testo: `${etichetta(x.q)} ${x.l}: ${x.q.definizione}`,
        risposte: [x.q.risposta], corretta: 0,
        nota: x.stato === 'passata' ? 'Lettera già passata una volta' : '',
        prossima: n >= 0 && n !== e.i ? `${e.ruota[n].l} — ${e.ruota[n].q.definizione}` : '',
      });
      ctx.setInfo(match.g.map(g => `${g.p.name} ✓${g.giuste} ✗${g.sbagliate} · ${fmt(g.rem)}`).join('   |   '));
      const defBtn = { id: 'def', label: `Definizione sulla TV: ${mostraDef ? 'sì' : 'no'}`, icon: '👁️', style: 'panna' };
      const fine = { id: 'chiudi', label: 'Chiudi partita', icon: '🏁', style: 'panna' };
      if (match.stato === 'run') ctx.setControls([
        { id: 'giusta', label: 'Giusta', icon: '✅', style: 'menta' },
        { id: 'sbagliata', label: 'Sbagliata', icon: '❌', style: 'corallo' },
        { id: 'passo', label: 'Passaparola', icon: '⏭️', style: 'cielo' },
        defBtn, fine,
      ]);
      else ctx.setControls([
        { id: 'riprendi', label: match.cambio && o && !o.done ? `Riprendi: tocca a ${o.p.name}` : 'Riprendi il tempo', icon: '▶️', style: 'menta' },
        defBtn, fine,
      ]);
    }

    // ---------- azioni (iPad, tastiera, click) ----------
    function azione(id) {
      if (id.startsWith('p:')) return fase === 'giocatori' && toggle(id.slice(2));
      switch (id) {
        case 'modo-solo': return fase === 'modo' && scegliModo('solo');
        case 'modo-sfida': return fase === 'modo' && scegliModo('sfida');
        case 'indietro': return schermataModo();
        case 'via': return fase === 'giocatori' && iniziaPartita();
        case 'def':
          mostraDef = !mostraDef; sfx.click();
          if (fase === 'gioco') { update(); syncGM(); } else if (fase === 'giocatori') schermataGiocatori(); else if (fase === 'modo') schermataModo();
          return;
        case 'giusta': case 'sbagliata': return giudica(id);
        case 'passo': return giudica('passo');
        case 'riprendi': return riprendi();
        case 'chiudi': return fase === 'gioco' && match && match.stato !== 'fine' && fineSfida();
        case 'nuova': if (match?.stato === 'fine') { scelti = match.g.map(e => e.p.id); schermataGiocatori(); } return;
        case 'next':
          if (fase === 'giocatori') return iniziaPartita();
          if (match?.stato === 'run') return giudica('passo');
          if (match?.stato === 'stop') return riprendi();
          if (match?.stato === 'fine') { scelti = match.g.map(e => e.p.id); schermataGiocatori(); }
          return;
        case 'end': return finisci();
      }
    }

    async function finisci() {
      if (fase === 'fine') return;
      fase = 'fine';
      ctx.timer.stop(); ctx.setQuestion(null); ctx.setControls([]);
      const tot = new Map();
      for (const m of storico) for (const r of m.g) { const t = tot.get(r.pid) || { giuste: 0, sbagliate: 0, vinte: 0 }; t.giuste += r.giuste; t.sbagliate += r.sbagliate; tot.set(r.pid, t); }
      for (const m of storico) if (m.vince && tot.has(m.vince)) tot.get(m.vince).vinte++;
      const arr = [...tot].map(([pid, t]) => ({ pid, ...t }));
      if (arr.length) {
        const maxG = Math.max(...arr.map(r => r.giuste));
        if (maxG > 0) arr.filter(r => r.giuste === maxG).forEach(r => ctx.medaglia(r.pid, { emoji: '📚', nome: 'Enciclopedia', desc: `${r.giuste} giuste` }));
        arr.filter(r => r.vinte > 0).forEach(r => ctx.medaglia(r.pid, { emoji: '⚔️', nome: 'Campione della sfida', desc: r.vinte > 1 ? `${r.vinte} vinte` : '' }));
        arr.filter(r => r.sbagliate === 0 && r.giuste > 0).forEach(r => ctx.medaglia(r.pid, { emoji: '🧊', nome: 'Sangue freddo', desc: 'zero errori' }));
      }
      await ctx.intermezzo('classifica', { titolo: 'E il re dell\'alfabeto è…' });
      await ctx.showScores({ title: 'Classifica finale' });
      ctx.end();
    }

    // ---------- avvio ----------
    await ctx.intermezzo('via', { titolo: 'VIA!' });
    if (ctx.alive) schermataModo();

    return {
      onAction: azione,
      onKey(e) {
        const k = e.key.toLowerCase();
        if (fase === 'modo' && (k === '1' || k === '2')) return scegliModo(k === '1' ? 'solo' : 'sfida');
        if (fase === 'giocatori' && /^[1-9]$/.test(k)) { const p = ctx.players()[Number(k) - 1]; if (p) toggle(p.id); return; }
        if (k === 'g' || k === 'arrowup') giudica('giusta');
        else if (k === 'x' || k === 'arrowdown') giudica('sbagliata');
        else if (k === 'r') riprendi();
        else if (k === 'd') azione('def');
      },
      onInput(p, d) {
        if (!d?.emote) return;
        const em = EMOTE.find(x => x.id === d.emote);
        const now = Date.now();
        if (!em || now - (ultimaEmote.get(p.id) || 0) < 700) return;
        ultimaEmote.set(p.id, now);
        if (!inPartita(p.id)) mostraEmote(p, em);
      },
      onPlayerJoin() {
        if (fase === 'fine') return;
        drawPubblico(); aggiornaTelefoni(match?.stato === 'fine' ? match.g.map(e => e.p.id) : []);
        if (fase === 'giocatori') schermataGiocatori();
      },
      destroy() { document.body.classList.remove('pp-on'); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO: chi gioca risponde a voce; il pubblico manda emote
  // ----------------------------------------------------------
  phone(view, data, api) {
    css();
    if (view !== 'pubblico') return;
    if (data.gioca) {
      api.root.innerHTML = `<div class="ppp"><div class="ppp-l">🎡</div><h2>Tocca a te!</h2><p class="ppp-hint">Guarda la ruota sulla TV e rispondi <b>a voce</b> 🗣️</p></div>`;
      return;
    }
    api.root.innerHTML = `<div class="ppp">
      <p class="ppp-tag">${data.chi ? `In gioco: ${api.esc(data.chi)}` : 'Passaparola'}</p>
      <h2>Fai il tifo! 📣</h2>
      <div class="ppp-grid">${data.emote.map(e => `<button class="ppp-em" data-id="${e.id}"><span>${e.emoji}</span><small>${api.esc(e.label)}</small></button>`).join('')}</div>
      <p class="ppp-hint">Le tue reazioni compaiono sulla TV</p>
    </div>`;
    api.root.querySelectorAll('.ppp-em').forEach(b => b.onclick = () => {
      api.vibrate(20); api.sfx.pop();
      b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      api.send({ emote: b.dataset.id });
    });
  },
};
