// ============================================================
//  CASO CHIUSO 🕵️  — investigazione COOPERATIVA
//  Sulla TV: il caso, le stanze, i sospettati e il diario.
//  Sui telefoni: gli indizi, ognuno vede SOLO i suoi → bisogna
//  raccontarli a voce. A turno si perquisisce una stanza: 2 indizi,
//  uno a chi cerca e uno a un compagno. Si scartano i sospettati
//  insieme, poi l'accusa: CHI, COME e PERCHÉ (voto dai telefoni).
//  Si vince o si perde tutti insieme: 1-3 ⭐ (serve il colpevole).
//  Casi in casi.json (stanze, indizi, soluzione, epilogo).
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

let ERA_TURNO = false;   // telefono: il riquadro 'Tocca a te' entra animato solo la prima volta

export default {
  nome: 'Caso Chiuso',
  icona: '🔍',
  colore: '#7C8CFF',
  descrizione: 'Un mistero da risolvere TUTTI INSIEME: ognuno ha indizi diversi sul telefono. Parlate, scartate i sospettati e accusate il colpevole!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const CASI = (await ctx.loadJSON('casi.json')).casi;
    const conTel = p => p && !p.local && p.connected !== false;

    // impostazioni
    let casoId = CASI[0].id, minuti = 20;
    // partita
    let fase = 'impostazioni', C = null;
    let giocanti = [], turno = 0, resto = 0, inPausa = false, tInt = null;
    let mazzi = {};                     // stanza → [indizi non ancora trovati]
    let mani = new Map();               // pid → [indizi]
    let scartati = new Set(), pronti = new Set();
    let diario = [], trovati = 0;
    let voti = new Map(), tVoto = null, restoVoto = 0;
    const stat = new Map();             // pid → { trovati }

    const caso = () => CASI.find(c => c.id === casoId) || CASI[0];
    const ilTurno = () => giocanti[turno % Math.max(1, giocanti.length)];
    const totIndizi = () => C.indizi.length;
    const rimasti = id => (mazzi[id] || []).length;
    const pulisci = () => { clearInterval(tInt); clearInterval(tVoto); };

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null); ctx.markPlayers({});
      const n = ctx.players().filter(conTel).length;
      ctx.stage.innerHTML = `<div class="cc"><div class="cc-setup">
        <h1 class="cc-logo">🔍 Caso Chiuso</h1>
        <p class="cc-sub">Un mistero, tutti contro il colpevole. Ognuno ha indizi diversi: <b>raccontateli a voce!</b></p>
        <div class="cc-casi">${CASI.map(c => `<button class="cc-caso ${c.id === casoId ? 'on' : ''}" data-c="${c.id}"><span class="e">${c.emoji}</span><b>${esc(c.titolo)}</b><small>${c.sospettati.length} sospettati · ${c.stanze.length} stanze</small></button>`).join('')}</div>
        <div class="cc-box"><h3>⏱️ Tempo per indagare</h3><div class="cc-seg">${[15, 20, 25, 30].map(m => `<button class="${minuti === m ? 'on' : ''}" data-m="${m}">${m} min</button>`).join('')}</div></div>
        ${n < 2 ? `<p class="cc-warn">Servono almeno 2 detective col telefono (ora ${n})</p>` : ''}
        <button class="btn big menta" data-a="via">🕵️ Apri il caso</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-c]').forEach(b => b.onclick = () => azione('c:' + b.dataset.c));
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Caso Chiuso · scegli il caso');
      ctx.setControls([
        { id: 'via', label: 'Apri il caso', icon: '🕵️', style: 'lilla' },
        ...CASI.map(c => ({ id: 'c:' + c.id, label: c.titolo, icon: c.id === casoId ? '✅' : c.emoji, style: 'panna' })),
        { id: 'm:' + ({ 15: 20, 20: 25, 25: 30, 30: 15 }[minuti]), label: `Tempo: ${minuti} minuti`, icon: '⏱️', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Caso Chiuso 🔍', text: 'Si sta scegliendo il caso…', emoji: '🕵️' });
    }

    // ======================================================
    //  INTRO
    // ======================================================
    async function apri() {
      giocanti = shuffle(ctx.players().filter(conTel));
      if (giocanti.length < 2) { sfx.wrong(); return impostazioni(); }
      C = caso();
      mazzi = {}; for (const s of C.stanze) mazzi[s.id] = shuffle(C.indizi.filter(i => i.stanza === s.id));
      mani = new Map(giocanti.map(p => [p.id, []]));
      scartati = new Set(); pronti = new Set(); diario = []; trovati = 0; turno = 0; voti = new Map();
      resto = minuti * 60; inPausa = false;
      fase = 'intro';
      sfx.whoosh();
      ctx.stage.innerHTML = `<div class="cc cc-intro">
        <div class="cc-dossier">
          <div class="cc-timbro">TOP SECRET</div>
          <span class="cc-ie">${C.emoji}</span>
          <h1>${esc(C.titolo)}</h1>
          <p>${esc(C.intro)}</p>
          <h3>I sospettati</h3>
          <div class="cc-cast">${C.sospettati.map((s, i) => `<div class="cc-s" style="animation-delay:${.4 + i * .15}s"><span>${s.emoji}</span><b>${esc(s.nome)}</b></div>`).join('')}</div>
          <p class="cc-reg">Ognuno riceverà indizi <b>segreti</b> sul telefono: non mostrateli, <b>raccontateli</b>. A turno si perquisisce una stanza. Alla fine: <b>CHI, COME e PERCHÉ</b>.</p>
        </div>
      </div>`;
      ctx.setInfo(`${C.titolo} · intro`);
      ctx.setControls([{ id: 'next', label: 'Inizia l\'indagine', icon: '▶️', style: 'lilla' }, { id: 'impostazioni', label: 'Cambia caso', icon: '⚙️', style: 'panna' }]);
      for (const p of giocanti) ctx.phoneWait(p.id, { title: C.titolo, text: 'Leggete il caso sulla TV 📺', emoji: C.emoji });
      ctx.setQuestion({ titolo: `🔒 Soluzione (solo per te)`, testo: `${nomeDi('sospettati', C.soluzione.chi)} · ${nomeDi('come', C.soluzione.come)} · ${nomeDi('perche', C.soluzione.perche)}` });
    }
    const nomeDi = (lista, id) => { const x = C[lista].find(y => y.id === id); return x ? `${x.emoji} ${x.nome}` : '?'; };

    // ======================================================
    //  INDAGINE
    // ======================================================
    function indagine() {
      fase = 'indagine';
      sfx.fanfare?.();
      disegna();
      mandaTutti();
      pulisci();
      tInt = setInterval(() => {
        if (inPausa || fase !== 'indagine') return;
        resto--;
        const t = ctx.stage.querySelector('.cc-tempo b'); if (t) t.textContent = mmss(resto);
        ctx.stage.querySelector('.cc-tempo')?.classList.toggle('poco', resto <= 60);
        if (resto === 60) { sfx.tick?.(); log('⏰', 'Ultimo minuto! Preparatevi ad accusare'); }
        if (resto <= 0) { log('⌛', 'Tempo scaduto: si accusa!'); accusa(); }
      }, 1000);
      aggiornaGM();
    }

    function log(e, testo) {
      diario.unshift({ e, testo }); diario = diario.slice(0, 5);
      const d = ctx.stage.querySelector('.cc-diario');
      if (d) d.innerHTML = righeDiario();
    }
    const righeDiario = () => diario.map((x, i) => `<div class="cc-dr ${i === 0 ? 'nuovo' : ''}"><span>${x.e}</span>${x.testo}</div>`).join('') || '<div class="cc-dr vuoto">Il diario dell\'indagine è vuoto… per ora.</div>';

    function disegna() {
      const chi = ilTurno();
      ctx.stage.innerHTML = `<div class="cc cc-gioco">
        <div class="cc-top">
          <div class="cc-tit"><span>${C.emoji}</span><b>${esc(C.titolo)}</b></div>
          <div class="cc-turno">${chi ? `${renderBust(chi.avatar, { size: 54 })}<span>🔎 Tocca a <b>${esc(chi.name)}</b>: scegli una stanza</span>` : ''}</div>
          <div class="cc-tempo ${resto <= 60 ? 'poco' : ''}">⏱️ <b>${mmss(resto)}</b></div>
        </div>
        <div class="cc-main">
          <div class="cc-stanze">${C.stanze.map(s => `<div class="cc-st ${rimasti(s.id) ? '' : 'vuota'}" data-s="${s.id}"><span class="e">${s.emoji}</span><b>${esc(s.nome)}</b><small>${rimasti(s.id) ? `${rimasti(s.id)} ${rimasti(s.id) === 1 ? 'indizio' : 'indizi'}` : 'perquisita ✓'}</small></div>`).join('')}</div>
          <div class="cc-centro">
            <h2>${esc(C.domanda)}</h2>
            <div class="cc-sosp">${C.sospettati.map(s => `<div class="cc-so ${scartati.has(s.id) ? 'via' : ''}" data-id="${s.id}"><span class="e">${s.emoji}</span><b>${esc(s.nome)}</b><small>${esc(s.desc)}</small><i class="x">✕</i></div>`).join('')}</div>
            <div class="cc-diario">${righeDiario()}</div>
          </div>
          <div class="cc-squadra">
            <h3>🕵️ Detective</h3>
            ${giocanti.map(p => `<div class="cc-dt ${chi?.id === p.id ? 'turno' : ''} ${pronti.has(p.id) ? 'pronto' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 46 })}<span><b>${esc(p.name)}</b><small>📄 ${mani.get(p.id)?.length || 0} indizi${pronti.has(p.id) ? ' · ⚖️ pronto' : ''}</small></span></div>`).join('')}
            <div class="cc-prog"><div style="width:${Math.round(trovati / totIndizi() * 100)}%"></div></div>
            <small class="cc-progt">${trovati}/${totIndizi()} indizi trovati</small>
          </div>
        </div>
      </div>`;
      ctx.setInfo(`${C.titolo} · ${trovati}/${totIndizi()} indizi · ${mmss(resto)}`);
    }

    // cosa vede ogni telefono
    function vista(p, nuovi = []) {
      const chi = ilTurno();
      return {
        titolo: C.titolo, emoji: C.emoji,
        turno: chi?.id === p.id, chi: chi?.name || '',
        stanze: C.stanze.map(s => ({ id: s.id, nome: s.nome, emoji: s.emoji, n: rimasti(s.id) })),
        indizi: (mani.get(p.id) || []).map(i => ({ e: i.emoji, t: i.testo, s: C.stanze.find(s => s.id === i.stanza)?.nome || '', nuovo: nuovi.includes(i) })),
        sospettati: C.sospettati.map(s => ({ id: s.id, nome: s.nome, emoji: s.emoji, via: scartati.has(s.id) })),
        pronto: pronti.has(p.id), pronti: pronti.size, tot: giocanti.length,
      };
    }
    function mandaTutti(nuoviPer = new Map()) {
      for (const p of giocanti) if (conTel(ctx.player(p.id) || p)) ctx.sendTo(p.id, 'indagine', vista(p, nuoviPer.get(p.id) || []));
    }

    function perquisisci(p, sid) {
      if (fase !== 'indagine' || ilTurno()?.id !== p.id || !rimasti(sid)) return;
      const st = C.stanze.find(s => s.id === sid);
      const presi = mazzi[sid].splice(0, 2);
      // il primo a chi cerca, il secondo a un compagno (quello con meno indizi)
      const altri = giocanti.filter(x => x.id !== p.id).sort((a, b) => (mani.get(a.id).length - mani.get(b.id).length) || Math.random() - .5);
      const dest = [p, altri[0] || p];
      const nuoviPer = new Map();
      presi.forEach((ind, k) => {
        const q = dest[k];
        mani.get(q.id).push(ind);
        nuoviPer.set(q.id, [...(nuoviPer.get(q.id) || []), ind]);
        stat.set(q.id, (stat.get(q.id) || 0) + 1);
      });
      trovati += presi.length;
      sfx.pop();
      const a = dest[1] && presi.length > 1 && dest[1].id !== p.id ? ` (uno a ${esc(dest[1].name)})` : '';
      log(st.emoji, `<b>${esc(p.name)}</b> ha perquisito ${esc(st.nome)}: ${presi.length} ${presi.length === 1 ? 'indizio' : 'indizi'}${a}`);
      turno++;
      // salta chi non è più collegato
      for (let i = 0; i < giocanti.length && !conTel(ctx.player(ilTurno()?.id)); i++) turno++;
      disegna();
      mandaTutti(nuoviPer);
      ctx.stage.querySelector(`.cc-st[data-s="${sid}"]`)?.classList.add('flash');
      if (!C.stanze.some(s => rimasti(s.id))) log('📂', 'Tutte le stanze perquisite: quando siete pronti, <b>accusate!</b>');
      aggiornaGM();
    }

    function scarta(id) {
      if (fase !== 'indagine' || !C.sospettati.some(s => s.id === id)) return;
      scartati.has(id) ? scartati.delete(id) : scartati.add(id);
      sfx.click();
      ctx.stage.querySelector(`.cc-so[data-id="${id}"]`)?.classList.toggle('via', scartati.has(id));
      mandaTutti();
    }
    function pronto(p) {
      if (fase !== 'indagine') return;
      pronti.has(p.id) ? pronti.delete(p.id) : pronti.add(p.id);
      const conn = giocanti.filter(x => conTel(ctx.player(x.id)));
      if (pronti.size > conn.length / 2) { log('⚖️', 'La maggioranza è pronta: <b>si accusa!</b>'); return accusa(); }
      disegna(); mandaTutti();
    }

    // ======================================================
    //  ACCUSA
    // ======================================================
    function accusa() {
      if (fase !== 'indagine') return;
      pulisci(); fase = 'accusa'; voti = new Map(); restoVoto = 60;
      sfx.whoosh();
      ctx.stage.innerHTML = `<div class="cc cc-acc">
        <h1 class="cc-logo">⚖️ L'accusa</h1>
        <p class="cc-sub">Decidete insieme, poi votate dal telefono: <b>CHI</b>, <b>COME</b> e <b>PERCHÉ</b></p>
        <div class="cc-tre">
          <div><h3>🕵️ Chi</h3>${C.sospettati.map(s => `<span class="${scartati.has(s.id) ? 'via' : ''}">${s.emoji} ${esc(s.nome)}</span>`).join('')}</div>
          <div><h3>🔧 Come</h3>${C.come.map(s => `<span>${s.emoji} ${esc(s.nome)}</span>`).join('')}</div>
          <div><h3>💭 Perché</h3>${C.perche.map(s => `<span>${s.emoji} ${esc(s.nome)}</span>`).join('')}</div>
        </div>
        <div class="cc-voti">${giocanti.map(p => `<div class="cc-v" data-id="${p.id}">${renderBust(p.avatar, { size: 64 })}<b>${esc(p.name)}</b><i>✅</i></div>`).join('')}</div>
        <div class="cc-tempo cc-tv">⏱️ <b>${restoVoto}</b></div>
      </div>`;
      const dati = { sospettati: C.sospettati.map(s => ({ ...s, via: scartati.has(s.id) })), come: C.come, perche: C.perche };
      for (const p of giocanti) ctx.sendTo(p.id, 'accusa', dati);
      tVoto = setInterval(() => {
        if (inPausa) return;
        restoVoto--;
        const t = ctx.stage.querySelector('.cc-tv b'); if (t) t.textContent = restoVoto;
        if (restoVoto <= 0) verdetto();
      }, 1000);
      ctx.setControls([{ id: 'verdetto', label: 'Chiudi il voto', icon: '⚖️', style: 'lilla' }, { id: 'torna', label: 'Torna a indagare', icon: '🔎', style: 'panna' }]);
      ctx.setInfo('Accusa: votate dal telefono');
    }
    function vota(p, d) {
      if (fase !== 'accusa' || !giocanti.some(x => x.id === p.id)) return;
      const ok = (lista, id) => C[lista].some(x => x.id === id);
      if (!ok('sospettati', d.chi) || !ok('come', d.come) || !ok('perche', d.perche)) return;
      voti.set(p.id, { chi: d.chi, come: d.come, perche: d.perche });
      sfx.pop();
      ctx.stage.querySelector(`.cc-v[data-id="${p.id}"]`)?.classList.add('ok');
      ctx.phoneWait(p.id, { title: 'Accusa mandata! ⚖️', text: 'Aspettiamo gli altri detective…', emoji: '🕵️' });
      if (giocanti.filter(x => conTel(ctx.player(x.id))).every(x => voti.has(x.id))) setTimeout(verdetto, 900);
    }
    // il più votato per campo (pari = a sorte tra i pari)
    function piuVotato(campo) {
      const c = {};
      for (const v of voti.values()) c[v[campo]] = (c[v[campo]] || 0) + 1;
      const max = Math.max(0, ...Object.values(c));
      const top = Object.keys(c).filter(k => c[k] === max);
      return top[Math.floor(Math.random() * top.length)] || null;
    }

    async function verdetto() {
      if (fase !== 'accusa') return;
      pulisci(); fase = 'verdetto';
      const scelta = { chi: piuVotato('chi'), come: piuVotato('come'), perche: piuVotato('perche') };
      const S = C.soluzione;
      const giusto = { chi: scelta.chi === S.chi, come: scelta.come === S.come, perche: scelta.perche === S.perche };
      const stelle = giusto.chi ? 1 + giusto.come + giusto.perche : 0;
      const voce = (lista, id, ok) => `<div class="cc-ver ${ok ? 'ok' : 'ko'}"><span class="e">${C[lista].find(x => x.id === id)?.emoji || '❓'}</span><b>${esc(C[lista].find(x => x.id === id)?.nome || 'nessuno')}</b><i>${ok ? '✅' : '❌'}</i></div>`;
      ctx.stage.innerHTML = `<div class="cc cc-fine">
        <h1 class="cc-logo">${stelle ? '🎉 CASO CHIUSO!' : '💨 Il colpevole l\'ha fatta franca…'}</h1>
        <div class="cc-tre cc-tre-ver">
          <div><h3>🕵️ Chi</h3>${voce('sospettati', scelta.chi, giusto.chi)}</div>
          <div><h3>🔧 Come</h3>${voce('come', scelta.come, giusto.come)}</div>
          <div><h3>💭 Perché</h3>${voce('perche', scelta.perche, giusto.perche)}</div>
        </div>
        <div class="cc-stelle">${[1, 2, 3].map(i => `<span class="${i <= stelle ? 'su' : ''}" style="animation-delay:${1.2 + i * .35}s">⭐</span>`).join('')}</div>
        <div class="cc-epi"><h3>📜 Com'è andata davvero</h3><p>${esc(C.epilogo)}</p>
          ${!giusto.chi || !giusto.come || !giusto.perche ? `<p class="cc-sol">Soluzione: <b>${nomeDi('sospettati', S.chi)}</b> · ${nomeDi('come', S.come)} · ${nomeDi('perche', S.perche)}</p>` : ''}</div>
      </div>`;
      stelle ? (sfx.fanfare?.(), ctx.confetti?.()) : sfx.wrong?.();
      // punti: coop, uguali per tutti (⭐)
      for (const p of giocanti) if (stelle) ctx.addPoints(p.id, stelle);
      // medaglie
      for (const [pid, v] of voti) if (v.chi === S.chi && v.come === S.come && v.perche === S.perche) ctx.medaglia(pid, { emoji: '🔎', nome: 'Sherlock', desc: 'Accusa perfetta' });
      const best = Math.max(0, ...stat.values());
      if (best) for (const [pid, n] of stat) if (n === best) ctx.medaglia(pid, { emoji: '📂', nome: 'Archivista', desc: `${n} indizi trovati` });
      for (const p of giocanti) ctx.phoneWait(p.id, { title: stelle ? `Caso chiuso! ${'⭐'.repeat(stelle)}` : 'Fatta franca… 💨', text: `Era ${C.sospettati.find(x => x.id === S.chi)?.nome}`, emoji: stelle ? '🎉' : '🕵️', mood: stelle ? 'felice' : 'triste' });
      ctx.setInfo(`Verdetto: ${stelle} ⭐`);
      ctx.setControls([{ id: 'next', label: 'Fine partita', icon: '🏁', style: 'lilla' }, { id: 'altro', label: 'Un altro caso', icon: '🔄', style: 'panna' }]);
      await ctx.waitNext();
      if (fase === 'verdetto') fine();
    }

    function fine() { pulisci(); fase = 'fine'; ctx.setControls([]); ctx.setQuestion(null); ctx.end(); }

    function aggiornaGM() {
      if (fase !== 'indagine') return;
      ctx.setControls([
        { id: 'accusa', label: 'Si accusa!', icon: '⚖️', style: 'lilla' },
        { id: 'piu', label: '+3 minuti', icon: '⏱️', style: 'panna' },
        { id: 'salta', label: 'Salta il turno', icon: '⏭️', style: 'panna' },
        { id: 'impostazioni', label: 'Abbandona il caso', icon: '🚪', style: 'corallo' },
      ]);
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('c:')) { casoId = id.slice(2); sfx.click(); return impostazioni(); }
        if (id.startsWith('m:')) { minuti = Number(id.slice(2)) || 20; sfx.click(); return impostazioni(); }
      }
      switch (id) {
        case 'via': if (fase === 'impostazioni') apri(); break;
        case 'accusa': accusa(); break;
        case 'verdetto': verdetto(); break;
        case 'torna': if (fase === 'accusa') { fase = 'indagine'; resto = Math.max(resto, 120); indagine(); } break;
        case 'piu': if (fase === 'indagine') { resto += 180; log('⏱️', '+3 minuti per indagare'); } break;
        case 'salta': if (fase === 'indagine') { turno++; disegna(); mandaTutti(); } break;
        case 'altro': if (fase === 'verdetto') { fase = 'impostazioni'; impostazioni(); } break;
        case 'impostazioni': if (fase !== 'impostazioni') impostazioni(); break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
        case 'next':
          if (fase === 'impostazioni') apri();
          else if (fase === 'intro') indagine();
          else if (fase === 'accusa') verdetto();
          break;
      }
    }

    impostazioni();

    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'stanza') perquisisci(p, String(d.id));
        else if (d.a === 'scarta') scarta(String(d.id));
        else if (d.a === 'pronto') pronto(p);
        else if (d.a === 'accusa') vota(p, d);
      },
      onPlayerJoin(p) {
        if (!giocanti.some(x => x.id === p.id)) {
          if (fase === 'impostazioni') return impostazioni();
          return ctx.phoneWait(p.id, { title: 'Indagine in corso 🔍', text: 'Entri nel prossimo caso', emoji: '🕵️' });
        }
        if (fase === 'indagine') ctx.sendTo(p.id, 'indagine', vista(p));
        else if (fase === 'accusa' && !voti.has(p.id)) ctx.sendTo(p.id, 'accusa', { sospettati: C.sospettati.map(s => ({ ...s, via: scartati.has(s.id) })), come: C.come, perche: C.perche });
      },
      onPause(on) { inPausa = !!on; },
      destroy() { pulisci(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    if (view !== 'indagine') ERA_TURNO = false;
    css();
    const root = api.root, esc = api.esc;
    if (view === 'indagine') {
      const nuovi = d.indizi.filter(i => i.nuovo).length;
      if (nuovi) api.vibrate([60, 40, 60]);
      const turnoNuovo = d.turno && !ERA_TURNO; ERA_TURNO = !!d.turno;
      if (turnoNuovo) api.vibrate([150, 60, 150]);
      root.innerHTML = `<div class="ccp">
        ${d.turno ? `<div class="ccp-turno ${turnoNuovo ? 'entra' : ''}"><h2>🔎 Tocca a te!</h2><p>Scegli una stanza da perquisire</p>
          <div class="ccp-stanze">${d.stanze.map(s => `<button data-s="${s.id}" ${s.n ? '' : 'disabled'}><span>${s.emoji}</span><b>${esc(s.nome)}</b><small>${s.n ? s.n + ' indizi' : 'vuota ✓'}</small></button>`).join('')}</div></div>`
          : `<p class="ccp-st">🔎 Tocca a <b>${esc(d.chi)}</b></p>`}
        <h3>🤫 I tuoi indizi <small>(non mostrarli: raccontali!)</small></h3>
        <div class="ccp-indizi">${d.indizi.length ? d.indizi.slice().reverse().map(i => `<div class="ccp-i ${i.nuovo ? 'nuovo' : ''}"><span>${i.e}</span><p>${esc(i.t)}<small>${esc(i.s)}</small></p></div>`).join('') : '<p class="ccp-vuoto">Ancora nessun indizio. Aspetta il tuo turno o quello dei compagni!</p>'}</div>
        <h3>🧑‍🤝‍🧑 Sospettati <small>(tocca per scartare)</small></h3>
        <div class="ccp-sosp">${d.sospettati.map(s => `<button class="${s.via ? 'via' : ''}" data-x="${s.id}"><span>${s.emoji}</span>${esc(s.nome)}</button>`).join('')}</div>
        <button class="btn ${d.pronto ? 'panna' : 'giallo'} ccp-pronto">${d.pronto ? '↩️ Non ancora' : '⚖️ Sono pronto ad accusare'} <small>${d.pronti}/${d.tot}</small></button>
      </div>`;
      root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-s]').forEach(x => x.disabled = true); api.sfx.pop(); api.send({ a: 'stanza', id: b.dataset.s }); });
      root.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { b.classList.toggle('via'); api.vibrate(15); api.send({ a: 'scarta', id: b.dataset.x }); });
      root.querySelector('.ccp-pronto').onclick = () => { api.sfx.pop(); api.send({ a: 'pronto' }); };
    } else if (view === 'accusa') {
      const sc = {};
      const gruppo = (k, titolo, lista) => `<h3>${titolo}</h3><div class="ccp-scelte" data-k="${k}">${lista.map(x => `<button data-v="${x.id}" class="${x.via ? 'via' : ''}"><span>${x.emoji}</span>${esc(x.nome)}</button>`).join('')}</div>`;
      root.innerHTML = `<div class="ccp ccp-acc"><h2>⚖️ L'accusa</h2><p class="ccp-st">Mettetevi d'accordo e votate</p>
        ${gruppo('chi', '🕵️ Chi è stato?', d.sospettati)}${gruppo('come', '🔧 Come?', d.come)}${gruppo('perche', '💭 Perché?', d.perche)}
        <button class="btn big menta ccp-manda" disabled>Scegli tutte e tre</button></div>`;
      const btn = root.querySelector('.ccp-manda');
      root.querySelectorAll('.ccp-scelte').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
        sc[g.dataset.k] = b.dataset.v;
        g.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b));
        api.vibrate(15);
        const ok = sc.chi && sc.come && sc.perche;
        btn.disabled = !ok; btn.textContent = ok ? '⚖️ Accuso!' : 'Scegli tutte e tre';
      }));
      btn.onclick = () => { btn.disabled = true; api.sfx.pop(); api.send({ a: 'accusa', ...sc }); };
    }
  },
};
