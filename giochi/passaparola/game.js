// ============================================================
//  PASSAPAROLA 🎡 — la ruota dell'alfabeto
//  Modalità: "Da solo" oppure "1 contro 1" (a turni: prima uno, poi l'altro,
//  con il punteggio del primo in sovraimpressione).
//  Il game master sceglie modalità, giocatori e categorie delle domande.
//  Si risponde a voce; il game master giudica dall'iPad (o dalla tastiera).
//  - Errore: il tempo si ferma e la TV mostra la risposta; "Riprendi" riparte.
//  - Passaparola: la lettera torna al giro dopo.
//  Chi guarda manda emote dal telefono: compaiono nella colonna "Pubblico".
//  Domande in domande.json, divise per categoria.
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const etichetta = q => (q.tipo === 'contiene' ? 'Contiene la' : 'Inizia con');
const ALFABETO = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'Z'];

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
  timerProprio: true, // cronometro per giocatore: l'iPad nasconde il cronometro generico

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('pp-on');
    const cfg = await ctx.loadJSON('domande.json');
    const TEMPO = cfg.tempo || 150, PUNTI = cfg.puntiGiusta || 100, BONUS = cfg.bonusPerfetto || 500, VITTORIA = cfg.bonusVittoria || 300;
    const CAT = cfg.categorie || { Generale: { emoji: '🎲', lettere: cfg.lettere } };
    const NOMI_CAT = Object.keys(CAT);
    const LETTERE = ALFABETO.filter(l => NOMI_CAT.some(c => CAT[c].lettere[l]?.length));
    const { esc, sfx, renderBust } = ctx;

    // varianti mescolate per categoria e lettera, usate a rotazione
    const varianti = {}, usate = {};
    for (const c of NOMI_CAT) for (const l of LETTERE) { varianti[c + l] = shuffle(CAT[c].lettere[l] || []); usate[c + l] = 0; }
    const storico = [];

    let fase = 'modo';                 // modo | giocatori | categorie | gioco | fine
    let modo = null;                   // solo | sfida
    let scelti = [];
    let categorie = [NOMI_CAT[0]];
    let mostraDef = cfg.mostraDefinizione !== false;
    let match = null;                  // { g: [entry], a, stato: run|stop|tra|fine, avviso }
    const ultimaEmote = new Map();

    const inPartita = pid => !!match && match.stato !== 'fine' && match.g.some(e => e.p.id === pid);
    const pubblico = () => ctx.players().filter(p => !inPartita(p.id));
    const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const defBtn = () => ({ id: 'def', label: `Definizione sulla TV: ${mostraDef ? 'sì' : 'no'}`, icon: '👁️', style: 'panna' });

    // ---------- base: area di gioco + colonna pubblico ----------
    function shell(inner) {
      ctx.stage.innerHTML = `<div class="pp"><div class="pp-main">${inner}</div>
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
    function aggiornaTelefoni(escludi = []) {
      const chi = match && match.stato !== 'fine' ? match.g.map(e => e.p.name).join(' vs ') : '';
      for (const p of ctx.players()) {
        if (p.local || escludi.includes(p.id)) continue;
        ctx.sendTo(p.id, 'pubblico', { gioca: !!match && match.stato !== 'fine' && match.g[match.a]?.p.id === p.id, emote: EMOTE_TEL, chi });
      }
    }

    // ---------- SETUP 1: modalità ----------
    function schermataModo() {
      fase = 'modo'; modo = null; scelti = []; match = null;
      ctx.setQuestion(null); ctx.markPlayers({});
      shell(`<div class="pp-setup">
        <h1 class="pp-title">🎡 Passaparola</h1>
        <p class="pp-sub">Come si gioca questa volta?</p>
        <div class="pp-modes">
          <button class="pp-mode" data-m="solo"><span class="e">🧍</span><b>Da solo</b><small>Un giocatore, una ruota, ${TEMPO} secondi</small></button>
          <button class="pp-mode" data-m="sfida"><span class="e">⚔️</span><b>1 contro 1</b><small>Prima uno, poi l'altro: vince chi fa più lettere</small></button>
        </div>
        <p class="pp-hint">Scegli dall'iPad, cliccando, o con i tasti <kbd>1</kbd> <kbd>2</kbd></p>
      </div>`);
      ctx.stage.querySelectorAll('.pp-mode').forEach(b => b.onclick = () => scegliModo(b.dataset.m));
      ctx.setInfo('Passo 1 di 3 · scegli la modalità');
      ctx.setControls([
        { id: 'modo-solo', label: 'Da solo', icon: '🧍', style: 'cielo' },
        { id: 'modo-sfida', label: '1 contro 1', icon: '⚔️', style: 'rosa' },
        defBtn(),
        { id: 'end', label: 'Fine gioco', icon: '🏁', style: 'corallo' },
      ]);
      aggiornaTelefoni();
    }
    function scegliModo(m) { modo = m; sfx.pop(); schermataGiocatori(); }

    // ---------- SETUP 2: giocatori ----------
    function schermataGiocatori() {
      fase = 'giocatori';
      const serve = modo === 'sfida' ? 2 : 1;
      scelti = scelti.filter(id => ctx.player(id)).slice(0, serve);
      const list = ctx.players();
      shell(`<div class="pp-setup">
        <h1 class="pp-title">${modo === 'sfida' ? '⚔️ Chi si sfida?' : '🧍 Chi gioca?'}</h1>
        <p class="pp-sub">${serve === 2 ? 'Scegli 2 giocatori: il n° 1 gioca per primo' : 'Scegli 1 giocatore'}</p>
        <div class="pp-pick">${list.map(p => `<button class="pp-pl ${scelti.includes(p.id) ? 'on' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 96, emote: scelti.includes(p.id) ? 'saluta' : 'idle' })}<span>${esc(p.name)}</span>${scelti.includes(p.id) ? `<i>${scelti.indexOf(p.id) + 1}</i>` : ''}</button>`).join('')}</div>
        <div class="pp-row">
          <button class="btn panna" data-a="indietro">↩ Modalità</button>
          <button class="btn big menta" data-a="avanti-cat" ${scelti.length === serve ? '' : 'disabled'}>Categorie ▶</button>
        </div>
      </div>`);
      ctx.stage.querySelectorAll('.pp-pl').forEach(b => b.onclick = () => toggleGiocatore(b.dataset.id));
      ctx.stage.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`Passo 2 di 3 · ${modo === 'sfida' ? '1 contro 1: scegli 2 giocatori' : 'Da solo: scegli il giocatore'}`);
      ctx.setControls([
        ...list.map(p => ({ id: 'p:' + p.id, label: p.name + (scelti.includes(p.id) && serve === 2 ? ` (${scelti.indexOf(p.id) + 1}°)` : ''), icon: scelti.includes(p.id) ? '🟢' : '⚪', style: scelti.includes(p.id) ? 'menta' : 'panna' })),
        { id: 'avanti-cat', label: 'Avanti: categorie', icon: '▶️', style: scelti.length === serve ? 'lilla' : 'panna' },
        { id: 'indietro', label: 'Cambia modalità', icon: '↩️', style: 'panna' },
      ]);
    }
    function toggleGiocatore(pid) {
      const serve = modo === 'sfida' ? 2 : 1;
      if (scelti.includes(pid)) scelti = scelti.filter(x => x !== pid);
      else { scelti.push(pid); if (scelti.length > serve) scelti.shift(); }
      sfx.click(); schermataGiocatori();
    }

    // ---------- SETUP 3: categorie ----------
    function schermataCategorie() {
      if (scelti.length !== (modo === 'sfida' ? 2 : 1)) return;
      fase = 'categorie';
      categorie = categorie.filter(c => CAT[c]);
      if (!categorie.length) categorie = [NOMI_CAT[0]];
      const nomi = scelti.map(id => ctx.player(id)?.name).join(' vs ');
      shell(`<div class="pp-setup">
        <h1 class="pp-title">🗂️ Categorie</h1>
        <p class="pp-sub">${esc(nomi)} · puoi sceglierne anche più di una</p>
        <div class="pp-cats">${NOMI_CAT.map(c => `<button class="pp-cat ${categorie.includes(c) ? 'on' : ''}" data-c="${esc(c)}"><span class="e">${CAT[c].emoji || '🎲'}</span><b>${esc(c)}</b></button>`).join('')}</div>
        <div class="pp-row">
          <button class="btn panna" data-a="indietro-gioc">↩ Giocatori</button>
          <button class="btn ${mostraDef ? 'menta' : 'panna'}" data-a="def">👁️ Definizione sulla TV: ${mostraDef ? 'sì' : 'no'}</button>
          <button class="btn big menta" data-a="via">▶ Inizia</button>
        </div>
      </div>`);
      ctx.stage.querySelectorAll('.pp-cat').forEach(b => b.onclick = () => toggleCategoria(b.dataset.c));
      ctx.stage.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`Passo 3 di 3 · categorie: ${categorie.join(', ')}`);
      ctx.setControls([
        ...NOMI_CAT.map(c => ({ id: 'c:' + c, label: c, icon: categorie.includes(c) ? '✅' : (CAT[c].emoji || '🎲'), style: categorie.includes(c) ? 'menta' : 'panna' })),
        { id: 'c:*', label: categorie.length === NOMI_CAT.length ? 'Solo la prima' : 'Tutte mischiate', icon: '🔀', style: 'cielo' },
        { id: 'via', label: 'Inizia la partita', icon: '▶️', style: 'lilla' },
        { id: 'indietro-gioc', label: 'Cambia giocatori', icon: '↩️', style: 'panna' },
        defBtn(),
      ]);
    }
    function toggleCategoria(c) {
      if (c === '*') categorie = categorie.length === NOMI_CAT.length ? [NOMI_CAT[0]] : [...NOMI_CAT];
      else if (categorie.includes(c)) { if (categorie.length > 1) categorie = categorie.filter(x => x !== c); }
      else categorie.push(c);
      sfx.click(); schermataCategorie();
    }

    // ---------- PARTITA ----------
    function nuovaRuota() {
      return LETTERE.map(l => {
        let cats = categorie.filter(c => varianti[c + l]?.length);
        if (!cats.length) cats = NOMI_CAT.filter(c => varianti[c + l]?.length);
        const c = pick(cats);
        const v = varianti[c + l];
        return { l, q: { ...v[(usate[c + l]++) % v.length], cat: c }, stato: 'attesa' };
      });
    }
    async function iniziaPartita() {
      const gioc = scelti.map(id => ctx.player(id)).filter(Boolean);
      if (gioc.length !== (modo === 'sfida' ? 2 : 1)) return;
      match = { g: gioc.map(p => ({ p, ruota: nuovaRuota(), i: 0, giuste: 0, sbagliate: 0, rem: TEMPO, done: false })), a: 0, stato: 'tra', avviso: null };
      fase = 'gioco';
      drawPubblico(); aggiornaTelefoni();
      if (modo === 'sfida') {
        ctx.setControls([]);
        await ctx.intermezzo('round', { titolo: `${gioc[0].name} vs ${gioc[1].name}`, sottotitolo: categorie.map(c => (CAT[c].emoji || '') + ' ' + c).join(' · '), durata: 2400 });
      }
      if (ctx.alive && match) iniziaTurno(0);
    }

    async function iniziaTurno(a) {
      match.a = a; match.stato = 'tra'; match.avviso = null;
      const e = match.g[a];
      ctx.markPlayers(Object.fromEntries(ctx.players().map(p => [p.id, p.id === e.p.id])));
      aggiornaTelefoni();
      ctx.setControls([]); ctx.setQuestion(null);
      const prima = a > 0 ? match.g[0] : null;
      await ctx.intermezzo('round', { titolo: `Tocca a ${e.p.name}!`, sottotitolo: prima ? `Da battere: ${prima.giuste} lettere di ${prima.p.name}` : `${LETTERE.length} lettere · ${TEMPO} secondi`, durata: 2200 });
      if (!ctx.alive || !match) return;
      drawTurno();
      attiva();
    }

    function prossimo(e, k) {
      const r = e.ruota;
      for (let s = 1; s <= r.length; s++) { const j = (k + s) % r.length; if (r[j].stato === 'attesa' || r[j].stato === 'passata') return j; }
      return -1;
    }
    const cur = () => match.g[match.a];

    function attiva() {
      const e = cur();
      match.stato = 'run'; match.avviso = null;
      ctx.timer.start(e.rem, { onEnd: () => { e.rem = 0; fineTurno('tempo'); }, onTick: r => { e.rem = r; aggiornaOrologio(); } });
      sfx.whoosh();
      update(); syncGM();
    }
    function ferma(avviso) {
      const e = cur();
      e.rem = ctx.timer.remaining;
      ctx.timer.pause();
      match.stato = 'stop'; match.avviso = avviso;
      update(); syncGM();
    }
    function riprendi() {
      if (!match || match.stato !== 'stop') return;
      if (cur().done) return fineTurno('completo');
      attiva();
    }

    function giudica(esito) {
      if (!match || match.stato !== 'run') return;
      const e = cur(), x = e.ruota[e.i];
      if (esito === 'giusta') { x.stato = 'giusta'; e.giuste++; ctx.addPoints(e.p.id, PUNTI); ctx.emote(e.p.id, 'esulta', 1200); sfx.correct(); }
      else if (esito === 'sbagliata') { x.stato = 'sbagliata'; e.sbagliate++; ctx.emote(e.p.id, 'triste', 2000); sfx.wrong(); }
      else { x.stato = 'passata'; sfx.whoosh(); }
      const n = prossimo(e, e.i);
      if (n < 0) e.done = true; else e.i = n;
      // errore: il tempo si ferma, si riparte dal game master
      if (esito === 'sbagliata') return ferma({ tipo: 'errore', testo: `Era: ${x.q.risposta}` });
      if (e.done) return fineTurno('completo');
      update(); syncGM();
    }

    function fineTurno(motivo) {
      if (!match || match.stato === 'tra' || match.stato === 'fine') return;
      const e = cur();
      if (motivo !== 'tempo') e.rem = ctx.timer.remaining;
      ctx.timer.stop();
      e.done = true;
      if (e.giuste === LETTERE.length) { ctx.addPoints(e.p.id, BONUS); ctx.medaglia(e.p.id, { emoji: '⭐', nome: 'Ruota perfetta' }); ctx.confetti(); }
      const altri = match.g.slice(match.a + 1);
      if (!altri.length) return fineSfida(motivo);
      // tra un turno e l'altro (1 contro 1)
      match.stato = 'tra';
      sfx.fanfare();
      update();
      const o = altri[0];
      ctx.stage.querySelector('.pp-main').insertAdjacentHTML('beforeend', `<div class="pp-final card">
        <div class="pp-tag">${motivo === 'tempo' ? '⏰ Tempo finito' : '🏁 Turno finito'}</div>
        <div class="pp-win">${renderBust(e.p.avatar, { size: 90, emote: 'saluta' })}<b>${esc(e.p.name)}</b></div>
        <div class="pp-res"><div><b>${e.giuste}</b><span>giuste</span></div><div><b>${e.sbagliate}</b><span>errori</span></div><div><b>${fmt(e.rem)}</b><span>avanzati</span></div></div>
        <p class="pp-wait">Ora tocca a <b>${esc(o.p.name)}</b> · ▶ dal game master</p>
      </div>`);
      ctx.setQuestion(null);
      ctx.setInfo(`${e.p.name}: ${e.giuste} giuste, ${e.sbagliate} errori`);
      ctx.setControls([{ id: 'prossimo', label: `Tocca a ${o.p.name}`, icon: '▶️', style: 'menta' }, { id: 'chiudi', label: 'Chiudi partita', icon: '🏁', style: 'panna' }]);
      if (!e.p.local) ctx.phoneWait(e.p.id, { title: `${e.giuste} giuste!`, text: `Ora tocca a ${o.p.name}`, emoji: '🎡', mood: 'felice' });
    }

    function fineSfida(motivo) {
      if (!match || match.stato === 'fine') return;
      ctx.timer.stop();
      match.stato = 'fine';
      const g = match.g;
      let vince = null;
      if (g.length === 2) {
        const [a, b] = g;
        vince = a.giuste !== b.giuste ? (a.giuste > b.giuste ? a : b) : a.sbagliate !== b.sbagliate ? (a.sbagliate < b.sbagliate ? a : b) : a.rem !== b.rem ? (a.rem > b.rem ? a : b) : null;
        if (vince) { ctx.addPoints(vince.p.id, VITTORIA); ctx.emote(vince.p.id, 'esulta', 4000); }
      }
      storico.push({ g: g.map(e => ({ pid: e.p.id, giuste: e.giuste, sbagliate: e.sbagliate })), vince: vince?.p.id });
      sfx.fanfare(); ctx.confetti({ count: 120 });
      update(); drawPubblico();
      ctx.stage.querySelector('.pp-final')?.remove();
      ctx.stage.querySelector('.pp-main').insertAdjacentHTML('beforeend', `<div class="pp-final card">
        <div class="pp-tag">${g.length === 2 ? (vince ? '🏆 Vince la sfida' : '🤝 Pareggio perfetto!') : motivo === 'tempo' ? '⏰ Tempo finito' : '🏁 Ruota finita'}</div>
        ${vince ? `<div class="pp-win">${renderBust(vince.p.avatar, { size: 90, emote: 'esulta' })}<b>${esc(vince.p.name)}</b><span>+${VITTORIA} bonus</span></div>`
          : g.length === 1 ? `<div class="pp-win">${renderBust(g[0].p.avatar, { size: 90, emote: 'esulta' })}<b>${esc(g[0].p.name)}</b></div>` : ''}
        <div class="pp-res">${g.map(e => `<div><span class="n">${esc(e.p.name)}</span><b>${e.giuste}</b><span>giuste · ${e.sbagliate} errori</span></div>`).join('')}</div>
        <p class="pp-wait">Dal game master: 🔁 Nuova partita oppure 🏁 Fine gioco</p>
      </div>`);
      ctx.setQuestion(null); ctx.setInfo('Partita finita');
      ctx.setControls([
        { id: 'nuova', label: 'Nuova partita', icon: '🔁', style: 'menta' },
        { id: 'end', label: 'Fine gioco e podio', icon: '🏁', style: 'corallo' },
      ]);
      for (const e of g) if (!e.p.local) ctx.phoneWait(e.p.id, { title: vince ? (vince === e ? 'Hai vinto! 🏆' : 'Sfida persa') : `${e.giuste} giuste!`, text: `${e.giuste} giuste · ${e.sbagliate} errori`, emoji: '🎡', mood: !vince || vince === e ? 'felice' : 'triste' });
      aggiornaTelefoni(g.map(e => e.p.id));
    }

    // ---------- disegno del turno: ruota al centro, timer dentro ----------
    const CX = 695, CY = 380, R = 305, B = 72;
    function drawTurno() {
      const e = cur();
      shell(`<div class="pp-wheel">
          ${e.ruota.map((x, j) => {
            const a = (j / e.ruota.length) * Math.PI * 2 - Math.PI / 2;
            return `<div class="pp-l" data-j="${j}" style="left:${CX + R * Math.cos(a) - B / 2}px;top:${CY + R * Math.sin(a) - B / 2}px;width:${B}px;height:${B}px;font-size:${B * .5}px;animation-delay:${j * .025}s">${x.l}</div>`;
          }).join('')}
          <div class="pp-center" style="left:${CX - 225}px;top:${CY - 225}px;width:450px;height:450px"></div>
        </div>
        <div class="pp-left"></div>
        <div class="pp-right"><div class="pp-clue card"></div></div>`);
      update();
    }
    function aggiornaOrologio() {
      const e = cur();
      const t = ctx.stage.querySelector('.pp-center .pp-time');
      if (!t) return;
      t.textContent = fmt(e.rem);
      t.classList.toggle('low', e.rem <= 10 && match.stato === 'run');
      const bar = ctx.stage.querySelector('.pp-center .pp-bar i');
      if (bar) bar.style.width = (e.rem / TEMPO) * 100 + '%';
      const left = ctx.stage.querySelector('.pp-left .rest');
      if (left) left.textContent = `${e.ruota.filter(x => x.stato === 'attesa' || x.stato === 'passata').length} da fare`;
    }
    function update() {
      if (!match || !ctx.stage.querySelector('.pp-wheel')) return;
      const e = cur(), x = e.ruota[e.i];
      const live = match.stato === 'run' || match.stato === 'stop';
      ctx.stage.querySelectorAll('.pp-l').forEach(el => {
        const y = e.ruota[el.dataset.j];
        el.className = `pp-l st-${y.stato} ${Number(el.dataset.j) === e.i && !e.done && live ? 'cur' : ''}`;
      });
      const da = e.ruota.filter(y => y.stato === 'attesa' || y.stato === 'passata').length;
      // centro: categoria, lettera, cronometro
      ctx.stage.querySelector('.pp-center').innerHTML = live && !e.done
        ? `<div class="pp-cc">${CAT[x.q.cat]?.emoji || ''} ${esc(x.q.cat)}</div><div class="pp-big">${x.l}</div>
           <div class="pp-timebox ${match.stato === 'run' ? '' : 'paused'}"><div class="pp-time">${fmt(e.rem)}</div><div class="pp-bar"><i style="width:${(e.rem / TEMPO) * 100}%"></i></div></div>`
        : `<div class="pp-big small">${e.giuste}/${e.ruota.length}</div><div class="pp-cc">lettere giuste</div>`;
      // sinistra: chi gioca (+ chi ha giocato prima, in piccolo)
      const prima = match.a > 0 ? match.g[0] : null;
      ctx.stage.querySelector('.pp-left').innerHTML = `
        <div class="pp-who">${renderBust(e.p.avatar, { size: 120 })}<div class="pp-name">${esc(e.p.name)}</div>
          <div class="pp-count"><span class="ok">✓ ${e.giuste}</span><span class="ko">✗ ${e.sbagliate}</span></div><div class="rest">${da} da fare</div></div>
        ${prima ? `<div class="pp-beat"><span class="t">🎯 Da battere</span>${renderBust(prima.p.avatar, { size: 40, animato: false })}<b>${esc(prima.p.name)}</b><span class="s">✓ ${prima.giuste} · ✗ ${prima.sbagliate}</span></div>` : ''}`;
      // destra: definizione
      const clue = ctx.stage.querySelector('.pp-clue');
      if (!live || e.done) { clue.classList.add('hidden'); return; }
      const av = match.avviso;
      clue.className = `pp-clue card ${av?.tipo === 'errore' ? 'err' : ''}`;
      clue.innerHTML = av
        ? `<div class="pp-tag">❌ Sbagliato!</div><div class="pp-def">${esc(av.testo)}</div><div class="pp-wait">⏸️ Tempo fermo · si riparte dal game master</div>`
        : `<div class="pp-tag">${etichetta(x.q)} <b>${x.l}</b></div>
           ${mostraDef ? `<div class="pp-def">${esc(x.q.definizione)}</div>` : '<div class="pp-def muted">Ascolta il game master… 🎙️</div>'}`;
    }

    // ---------- iPad ----------
    function syncGM() {
      if (!match || (match.stato !== 'run' && match.stato !== 'stop')) return;
      const e = cur(), x = e.ruota[e.i], n = prossimo(e, e.i);
      ctx.setQuestion(e.done ? null : {
        numero: `${x.l} · ${e.p.name} · ${x.q.cat}`,
        testo: `${etichetta(x.q)} ${x.l}: ${x.q.definizione}`,
        risposte: [x.q.risposta], corretta: 0,
        nota: x.stato === 'passata' ? 'Lettera già passata una volta' : '',
        prossima: n >= 0 && n !== e.i ? `${e.ruota[n].l} — ${e.ruota[n].q.definizione}` : '',
      });
      const prima = match.a > 0 ? match.g[0] : null;
      ctx.setInfo(`${e.p.name}: ✓${e.giuste} ✗${e.sbagliate} · ${fmt(e.rem)}${prima ? `   |   da battere: ${prima.p.name} ✓${prima.giuste}` : ''}`);
      const fine = { id: 'chiudi-turno', label: 'Chiudi turno', icon: '🏁', style: 'panna' };
      if (match.stato === 'run') ctx.setControls([
        { id: 'giusta', label: 'Giusta', icon: '✅', style: 'menta' },
        { id: 'sbagliata', label: 'Sbagliata', icon: '❌', style: 'corallo' },
        { id: 'passo', label: 'Passaparola', icon: '⏭️', style: 'cielo' },
        defBtn(), fine,
      ]);
      else ctx.setControls([{ id: 'riprendi', label: 'Riprendi il tempo', icon: '▶️', style: 'menta' }, defBtn(), fine]);
    }

    // ---------- azioni (iPad, tastiera, click) ----------
    function azione(id) {
      if (id.startsWith('p:')) return fase === 'giocatori' && toggleGiocatore(id.slice(2));
      if (id.startsWith('c:')) return fase === 'categorie' && toggleCategoria(id.slice(2));
      switch (id) {
        case 'modo-solo': return fase === 'modo' && scegliModo('solo');
        case 'modo-sfida': return fase === 'modo' && scegliModo('sfida');
        case 'indietro': return schermataModo();
        case 'indietro-gioc': return schermataGiocatori();
        case 'avanti-cat': return fase === 'giocatori' && schermataCategorie();
        case 'via': return fase === 'categorie' && iniziaPartita();
        case 'def':
          mostraDef = !mostraDef; sfx.click();
          if (fase === 'gioco') { update(); syncGM(); } else if (fase === 'categorie') schermataCategorie(); else if (fase === 'modo') schermataModo();
          return;
        case 'giusta': case 'sbagliata': return giudica(id);
        case 'passo': return giudica('passo');
        case 'riprendi': return riprendi();
        case 'prossimo': return match?.stato === 'tra' && match.a + 1 < match.g.length && iniziaTurno(match.a + 1);
        case 'chiudi-turno': return match && (match.stato === 'run' || match.stato === 'stop') && fineTurno('stop');
        case 'chiudi': return match && match.stato === 'tra' && fineSfida('stop');
        case 'nuova': if (match?.stato === 'fine') { scelti = match.g.map(e => e.p.id); schermataGiocatori(); } return;
        case 'next':
          if (fase === 'giocatori') return schermataCategorie();
          if (fase === 'categorie') return iniziaPartita();
          if (match?.stato === 'run') return giudica('passo');
          if (match?.stato === 'stop') return riprendi();
          if (match?.stato === 'tra' && match.a + 1 < match.g.length && ctx.stage.querySelector('.pp-final')) return iniziaTurno(match.a + 1);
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
        if (fase === 'giocatori' && /^[1-9]$/.test(k)) { const p = ctx.players()[Number(k) - 1]; if (p) toggleGiocatore(p.id); return; }
        if (fase === 'categorie' && /^[1-9]$/.test(k)) { const c = NOMI_CAT[Number(k) - 1]; if (c) toggleCategoria(c); return; }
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
  //  TELEFONO: chi gioca risponde a voce; gli altri mandano emote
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
