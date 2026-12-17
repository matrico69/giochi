// ============================================================
//  5 SECONDI ⏱️
//  1. Il game master sceglie chi tocca.
//  2. Sulla TV compare la domanda e partono subito 5 secondi
//     (ticchettio che accelera + buzzer).
//  3. Il giocatore urla 3 risposte a voce.
//  4. Il tribunale: gli altri votano dal telefono VALIDA 👍 / BOCCIATA 👎
//     (maggioranza = +1 punto). Oppure, in modalità "decide il GM",
//     il game master dà il punto dall'iPad.
//  Versioni: normale, senza censure, mista. Domande in domande.json.
// ============================================================

import { mescolaNuovi, visto, giaVisto } from '../../js/mazzo.js';
function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const VERSIONI = {
  normale: { nome: 'Normale', emoji: '😇', desc: 'Per tutti, anche con i parenti' },
  senzaCensure: { nome: 'Senza censure', emoji: '😈', desc: 'Solo adulti, niente filtri' },
  mista: { nome: 'Mista', emoji: '🎲', desc: 'Un po\' e un po\'' },
};

export default {
  nome: '5 Secondi',
  icona: '⏱️',
  colore: '#FF7A6B',
  descrizione: 'Dì 3 cose in 5 secondi. Gli altri giudicano: valida o bocciata?',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('cs-on');
    const cfg = await ctx.loadJSON('domande.json');
    const TEMPO = cfg.tempo || 5;
    const TEMPO_VOTO = cfg.tempoVoto || 10;
    const PUNTI = cfg.punti ?? 1;
    const { esc, sfx, renderBust, renderAvatar } = ctx;

    let versione = 'normale';
    let votazione = true;                 // true: votano i telefoni · false: decide il GM
    // 🔁 impostazioni ricordate per la rivincita
    ({ versione = versione, votazione = votazione } = ctx.ricordo || {});
    ctx.ricorda(() => ({ versione, votazione }));
    let fase = 'impostazioni';            // impostazioni | scelta | tempo | giudizio | esito
    let mazzo = [], im = 0, domanda = null;
    let chi = null, prossimo = null;
    let voti = new Map(), votoRest = 0;
    let tInt = null, vInt = null, tOut = null, tickT = [];
    const giri = new Map();               // pid -> volte giocato
    const stats = new Map();              // pid -> { valide, giocate }
    const st = pid => { if (!stats.has(pid)) stats.set(pid, { valide: 0, giocate: 0 }); return stats.get(pid); };

    const conTel = p => p && !p.local && p.connected !== false;
    const giudici = () => ctx.players().filter(p => conTel(p) && p.id !== chi?.id);

    function preparaMazzo() {
      const n = cfg.normale || [], s = cfg.senzaCensure || [];
      mazzo = mescolaNuovi('cinque-secondi', versione === 'normale' ? n : versione === 'senzaCensure' ? s : [...n, ...s]);
      im = 0;
    }
    const pesca = () => { if (im >= mazzo.length) preparaMazzo(); const q = mazzo[im++]; visto('cinque-secondi', q); return q; };
    const sbircia = () => mazzo[im] ?? mazzo[0];
    function suggerito() {
      // chi ha giocato meno volte (a parità, a caso)
      const list = shuffle(ctx.players());
      list.sort((a, b) => (giri.get(a.id) || 0) - (giri.get(b.id) || 0));
      return list[0] || null;
    }
    function pulisci() {
      clearInterval(tInt); clearInterval(vInt); clearTimeout(tOut);
      tickT.forEach(clearTimeout); tickT = [];
    }

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function schermataImpostazioni() {
      pulisci(); fase = 'impostazioni'; chi = null;
      ctx.setQuestion(null); ctx.markPlayers({});
      ctx.stage.innerHTML = `<div class="cs"><div class="cs-setup">
        <h1 class="cs-title">⏱️ 5 Secondi</h1>
        <p class="cs-sub">3 risposte, 5 secondi. Pronti a urlare?</p>
        <div class="cs-opts">
          <div class="cs-box"><h3>Versione</h3><div class="cs-row">${Object.entries(VERSIONI).map(([id, v]) =>
            `<button class="cs-opt ${versione === id ? 'on' : ''}" data-v="${id}"><span class="e">${v.emoji}</span><b>${v.nome}</b><small>${v.desc}</small></button>`).join('')}</div></div>
          <div class="cs-box"><h3>Chi decide se vale?</h3><div class="cs-row">
            <button class="cs-opt ${votazione ? 'on' : ''}" data-m="voto"><span class="e">⚖️</span><b>Il tribunale</b><small>Votano gli altri dal telefono</small></button>
            <button class="cs-opt ${!votazione ? 'on' : ''}" data-m="gm"><span class="e">🎛️</span><b>Il game master</b><small>Niente voto: il punto lo dai tu</small></button>
          </div></div>
        </div>
        <button class="btn big menta" data-a="via">▶ Si gioca</button>
      </div></div>`;
      ctx.stage.querySelectorAll('[data-v]').forEach(b => b.onclick = () => azione('v:' + b.dataset.v));
      ctx.stage.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      ctx.stage.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(`Impostazioni · ${VERSIONI[versione].nome} · ${votazione ? 'votano i telefoni' : 'decide il GM'}`);
      ctx.setControls([
        ...Object.entries(VERSIONI).map(([id, v]) => ({ id: 'v:' + id, label: v.nome, icon: versione === id ? '✅' : v.emoji, style: versione === id ? 'menta' : 'panna' })),
        { id: 'm:voto', label: 'Votano i telefoni', icon: votazione ? '✅' : '⚖️', style: votazione ? 'menta' : 'panna' },
        { id: 'm:gm', label: 'Decide il game master', icon: !votazione ? '✅' : '🎛️', style: !votazione ? 'menta' : 'panna' },
        { id: 'via', label: 'Si gioca!', icon: '▶️', style: 'lilla' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: '5 Secondi', text: 'Il game master sta preparando…', emoji: '⏱️' });
    }

    // ======================================================
    //  SCELTA DEL BERSAGLIO
    // ======================================================
    function schermataScelta() {
      pulisci(); fase = 'scelta'; chi = null;
      prossimo = suggerito();
      const list = ctx.players();
      ctx.stage.innerHTML = `<div class="cs"><div class="cs-scelta">
        <h1 class="cs-title small">Chi tocca? 🎯</h1>
        <div class="cs-pick">${list.map((p, i) => `<button class="cs-pl ${p.id === prossimo?.id ? 'sug' : ''}" data-id="${p.id}">
          ${renderBust(p.avatar, { size: 104 })}<span class="nm">${esc(p.name)}</span><span class="pt">${p.score} ${p.score === 1 ? 'punto' : 'punti'}</span>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`).join('')}</div>
        <p class="cs-hint">${VERSIONI[versione].emoji} ${VERSIONI[versione].nome} · ${votazione ? '⚖️ votano gli altri' : '🎛️ decide il game master'} · tocca un giocatore (o dall'iPad)</p>
      </div></div>`;
      ctx.stage.querySelectorAll('.cs-pl').forEach(b => b.onclick = () => lancia(b.dataset.id));
      ctx.setInfo('Scegli chi tocca');
      ctx.setQuestion({ titolo: 'Prossima domanda (solo tu la vedi)', testo: sbircia() || '—', nota: 'Non ti piace? “Cambia domanda”. Scegli un giocatore e parte subito.' });
      ctx.setControls([
        ...list.map(p => ({ id: 'p:' + p.id, label: `${p.name} · ${p.score}`, icon: p.id === prossimo?.id ? '👉' : '🎯', style: p.id === prossimo?.id ? 'lilla' : 'panna' })),
        { id: 'caso', label: 'A caso', icon: '🎲', style: 'cielo' },
        { id: 'cambia', label: 'Cambia domanda', icon: '🔄', style: 'panna' },
        { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      for (const p of list) if (!p.local) ctx.phoneWait(p.id, { title: 'Chi sarà?', text: 'Il game master sta scegliendo… 👀', emoji: '🎯' });
    }

    // ======================================================
    //  5 SECONDI!
    // ======================================================
    const RING = 2 * Math.PI * 92;
    function lancia(pid) {
      if (fase !== 'scelta') return;
      chi = ctx.player(pid); if (!chi) return;
      domanda = pesca();
      fase = 'tempo';
      giri.set(chi.id, (giri.get(chi.id) || 0) + 1);
      st(chi.id).giocate++;
      ctx.stage.innerHTML = `<div class="cs cs-gioco">
        <div class="cs-who">${renderBust(chi.avatar, { size: 96, emote: 'sorpreso' })}<div><small>tocca a</small><b>${esc(chi.name)}</b></div></div>
        <div class="cs-q card"><span class="cs-tag">Dimmi 3…</span><h1>${esc(domanda)}</h1></div>
        <div class="cs-clock"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="92"/><circle class="fg" cx="100" cy="100" r="92" style="stroke-dasharray:${RING}"/></svg><span>${TEMPO}</span></div>
      </div>`;
      ctx.emote(chi.id, 'sorpreso', TEMPO * 1000);
      ctx.setInfo(`⏱️ ${chi.name} · ${TEMPO} secondi!`);
      ctx.setQuestion({ titolo: `⏱️ Tocca a ${chi.name}`, testo: domanda, nota: 'Ascolta le 3 risposte!' });
      ctx.setControls([{ id: 'stop', label: 'Ferma subito il tempo', icon: '⏹️', style: 'corallo' }]);
      if (!chi.local) ctx.sendTo(chi.id, 'tocca', { domanda });
      for (const p of ctx.players()) if (!p.local && p.id !== chi.id) ctx.phoneWait(p.id, { title: `Tocca a ${chi.name}!`, text: 'Ascolta bene le 3 risposte… poi giudichi tu ⚖️', emoji: '👂' });
      sfx.whoosh();
      // ticchettio che accelera: sempre più fitto e più acuto
      const ms = TEMPO * 1000;
      for (let t = 0, gap = 480; t < ms - 60; t += gap, gap = Math.max(70, gap * .86)) tickT.push(setTimeout(() => !ctx.paused && sfx.tickSu(t / ms), t));
      // conto alla rovescia
      let rest = TEMPO * 10;  // decimi
      const ring = ctx.stage.querySelector('.cs-clock');
      const draw = () => {
        if (!ring.isConnected) return;
        ring.querySelector('.fg').style.strokeDashoffset = RING * (1 - rest / (TEMPO * 10));
        ring.querySelector('span').textContent = Math.ceil(rest / 10);
        ring.classList.toggle('low', rest <= 20);
      };
      draw();
      tInt = setInterval(() => {
        if (!ctx.alive) return pulisci();
        if (ctx.paused) return;
        rest--; draw();
        if (rest <= 0) tempoScaduto();
      }, 100);
    }

    function tempoScaduto() {
      if (fase !== 'tempo') return;
      pulisci();
      sfx.buzzer();
      const g = ctx.stage.querySelector('.cs-gioco');
      g?.classList.add('scaduto');
      const clock = g?.querySelector('.cs-clock span'); if (clock) clock.textContent = '0';
      g?.insertAdjacentHTML('beforeend', '<div class="cs-buzz">TEMPO!</div>');
      fase = 'giudizio';
      tOut = setTimeout(giudizio, 900);
    }

    // ---------- il tribunale ----------
    function giudizio() {
      if (fase !== 'giudizio' || !ctx.alive) return;
      ctx.stage.querySelector('.cs-buzz')?.remove();
      const g = ctx.stage.querySelector('.cs-gioco');
      const usaVoto = votazione && giudici().length > 0;
      g?.insertAdjacentHTML('beforeend', `<div class="cs-trib">
        <h2>${usaVoto ? '⚖️ Il tribunale decide' : '🎛️ Decide il game master'}</h2>
        ${usaVoto ? `<div class="cs-votes">
          <div class="cs-v si"><b>👍 Valida</b><span class="n">0</span><div class="who"></div></div>
          <div class="cs-v no"><b>👎 Bocciata</b><span class="n">0</span><div class="who"></div></div>
        </div><p class="cs-vt">Votate dal telefono! <span></span></p>` : '<p class="cs-vt">Valida o bocciata? 🤔</p>'}
      </div>`);
      ctx.setQuestion({ titolo: `⚖️ ${chi.name}: vale?`, testo: domanda, nota: usaVoto ? 'Votano i telefoni: puoi anche decidere tu subito.' : 'Decidi tu: valida (+1) o bocciata.' });
      ctx.setControls([
        { id: 'valida', label: `Valida · +${PUNTI} a ${chi.name}`, icon: '👍', style: 'menta' },
        { id: 'bocciata', label: 'Bocciata', icon: '👎', style: 'corallo' },
        { id: 'rifai', label: 'Rifai (stessa domanda)', icon: '🔁', style: 'panna' },
      ]);
      if (!usaVoto) {
        ctx.setInfo(`${chi.name}: valida o bocciata?`);
        for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, { title: 'Decide il game master', text: 'Valida o bocciata? 🤔', emoji: '🎛️' });
        return;
      }
      voti = new Map(); votoRest = TEMPO_VOTO;
      for (const p of giudici()) ctx.sendTo(p.id, 'vota', { chi: chi.name, domanda });
      if (!chi.local) ctx.phoneWait(chi.id, { title: 'Il tribunale vota…', text: 'Incrocia le dita 🤞', emoji: '⚖️' });
      aggiornaVoti();
      vInt = setInterval(() => {
        if (!ctx.alive) return pulisci();
        if (ctx.paused) return;
        votoRest--; aggiornaVoti();
        if (votoRest <= 0) chiudiVoto();
      }, 1000);
    }
    function aggiornaVoti() {
      const t = ctx.stage.querySelector('.cs-trib');
      if (!t || fase !== 'giudizio') return;
      for (const [cls, val] of [['si', true], ['no', false]]) {
        const ids = [...voti].filter(([, v]) => v === val).map(([id]) => id);
        const box = t.querySelector(`.cs-v.${cls}`); if (!box) continue;
        box.querySelector('.n').textContent = ids.length;
        box.querySelector('.who').innerHTML = ids.map(id => ctx.player(id)).filter(Boolean).map(p => renderBust(p.avatar, { size: 44 })).join('');
      }
      const sp = t.querySelector('.cs-vt span'); if (sp) sp.textContent = `${voti.size}/${giudici().length} · ${votoRest}s`;
      const si = [...voti.values()].filter(Boolean).length, no = voti.size - si;
      ctx.setInfo(`⚖️ ${chi.name} · 👍 ${si} · 👎 ${no} · mancano ${giudici().length - voti.size}`);
      ctx.setQuestion({ titolo: `⚖️ ${chi.name}: votazione ${voti.size}/${giudici().length}`, testo: domanda, nota: `👍 Valida: ${si} · 👎 Bocciata: ${no} — puoi anche decidere tu subito.` });
    }
    function vota(p, v) {
      if (fase !== 'giudizio' || !votazione || p.id === chi?.id || !conTel(p)) return;
      voti.set(p.id, !!v);
      ctx.sendTo(p.id, 'votato', { v: !!v });
      sfx.pop(); aggiornaVoti();
      if (giudici().every(x => voti.has(x.id))) { clearTimeout(tOut); tOut = setTimeout(() => chiudiVoto(), 600); }
    }
    function chiudiVoto(forza) {
      if (fase !== 'giudizio') return;
      pulisci();
      const si = [...voti.values()].filter(Boolean).length, no = voti.size - si;
      esito(forza !== undefined ? forza : si > no, forza === undefined && votazione ? { si, no } : null);
    }
    function esito(ok, conta) {
      fase = 'esito';
      if (ok) { ctx.addPoints(chi.id, PUNTI); st(chi.id).valide++; sfx.correct(); ctx.emote(chi.id, 'esulta', 2500); ctx.confetti({ count: 70 }); }
      else { sfx.wrong(); ctx.emote(chi.id, 'triste', 2500); }
      const t = ctx.stage.querySelector('.cs-trib');
      if (t) {
        t.classList.add('fatto', ok ? 'ok' : 'ko');
        t.querySelector('h2').innerHTML = ok ? `👍 Valida! <b>+${PUNTI}</b> a ${esc(chi.name)}` : '👎 Bocciata!';
        const vt = t.querySelector('.cs-vt'); if (vt) vt.textContent = conta ? (conta.si === conta.no ? `Parità ${conta.si}–${conta.no}: non passa` : `${conta.si} valida · ${conta.no} bocciata`) : 'Ha deciso il game master';
      }
      ctx.setControls([]);
      ctx.setInfo(`${chi.name}: ${ok ? 'valida ✓' : 'bocciata ✗'}`);
      for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, p.id === chi.id
        ? (ok ? { title: 'Valida! +' + PUNTI, emoji: '🎉', mood: 'felice' } : { title: 'Bocciata…', text: 'Sarà per la prossima', emoji: '😬', mood: 'triste' })
        : { title: ok ? `${chi.name}: valida 👍` : `${chi.name}: bocciata 👎`, emoji: ok ? '👍' : '👎' });
      tOut = setTimeout(() => { if (ctx.alive && fase === 'esito') schermataScelta(); }, 4500);
    }

    // ======================================================
    //  FINE
    // ======================================================
    function fine() {
      pulisci(); fase = 'fine';
      const list = ctx.players().map(p => ({ p, s: st(p.id) })).filter(x => x.s.giocate);
      const best = list.length ? Math.max(...list.map(x => x.s.valide)) : 0;
      if (best > 0) list.filter(x => x.s.valide === best).forEach(x => ctx.medaglia(x.p.id, { emoji: '🗣️', nome: 'Lingua lunga', desc: `${x.s.valide} valide` }));
      list.filter(x => x.s.giocate >= 2 && x.s.valide === x.s.giocate).forEach(x => ctx.medaglia(x.p.id, { emoji: '💯', nome: 'Mai bocciato' }));
      list.filter(x => x.s.giocate >= 1 && x.s.valide === 0).forEach(x => ctx.medaglia(x.p.id, { emoji: '🫠', nome: 'Panico totale' }));
      ctx.setControls([]); ctx.setQuestion(null);
      ctx.end();
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id) {
      if (id.startsWith('v:') && fase === 'impostazioni') { versione = id.slice(2); sfx.click(); return schermataImpostazioni(); }
      if (id.startsWith('m:') && fase === 'impostazioni') { votazione = id === 'm:voto'; sfx.click(); return schermataImpostazioni(); }
      if (id.startsWith('p:')) return lancia(id.slice(2));
      switch (id) {
        case 'via': if (fase === 'impostazioni') { preparaMazzo(); schermataScelta(); } break;
        case 'caso': if (fase === 'scelta') { const l = ctx.players(); if (l.length) lancia(l[Math.floor(Math.random() * l.length)].id); } break;
        case 'cambia': if (fase === 'scelta') { im++; if (im >= mazzo.length) preparaMazzo(); sfx.whoosh(); schermataScelta(); } break;
        case 'impostazioni': if (fase === 'scelta') schermataImpostazioni(); break;
        case 'stop': tempoScaduto(); break;
        case 'valida': if (fase === 'giudizio') chiudiVoto(true); break;
        case 'bocciata': if (fase === 'giudizio') chiudiVoto(false); break;
        case 'rifai':
          if (fase === 'giudizio' && chi) { pulisci(); fase = 'scelta'; im--; giri.set(chi.id, giri.get(chi.id) - 1); st(chi.id).giocate--; lancia(chi.id); }
          break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
        case 'next':
          if (fase === 'impostazioni') azione('via');
          else if (fase === 'scelta' && prossimo) lancia(prossimo.id);
          else if (fase === 'esito') { pulisci(); schermataScelta(); }
          break;
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onInput(p, d) { if (d?.a === 'voto') vota(p, d.v); },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (fase === 'scelta' && /^[1-9]$/.test(k)) { const p = ctx.players()[Number(k) - 1]; if (p) lancia(p.id); }
        else if (k === 'v') azione('valida');
        else if (k === 'b') azione('bocciata');
        else if (k === 'c') azione('cambia');
      },
      onPlayerJoin() { if (fase === 'scelta') schermataScelta(); },
      destroy() { pulisci(); document.body.classList.remove('cs-on'); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, data, api) {
    css();
    const root = api.root, esc = api.esc;
    if (view === 'tocca') {
      api.vibrate([200, 80, 200]);
      root.innerHTML = `<div class="csp csp-msg tocca">
        <div class="csp-big">⏱️</div>
        <h1>TOCCA A TE!</h1>
        <p class="csp-q">${esc(data.domanda)}</p>
        <p>Urla <b>3 risposte</b> prima del buzzer! 🗣️</p>
      </div>`;
    } else if (view === 'vota') {
      api.vibrate(60);
      root.innerHTML = `<div class="csp">
        <p class="csp-top">⚖️ Il tribunale: <b>${esc(data.chi)}</b></p>
        <p class="csp-q">${esc(data.domanda)}</p>
        <div class="csp-btns">
          <button class="csp-b si" data-v="1"><span>👍</span>VALIDA</button>
          <button class="csp-b no" data-v="0"><span>👎</span>BOCCIATA</button>
        </div>
      </div>`;
      root.querySelectorAll('.csp-b').forEach(b => b.onclick = () => {
        api.vibrate(30); api.sfx.pop();
        root.querySelectorAll('.csp-b').forEach(x => { x.disabled = true; x.classList.toggle('picked', x === b); });
        api.send({ a: 'voto', v: b.dataset.v === '1' });
      });
    } else if (view === 'votato') {
      root.innerHTML = `<div class="csp csp-msg"><div class="csp-big">${data.v ? '👍' : '👎'}</div><h1>Voto inviato!</h1><p>Aspettiamo gli altri giudici…</p></div>`;
    }
  },
};
