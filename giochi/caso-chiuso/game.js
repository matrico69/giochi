// ============================================================
//  CASO CHIUSO 🕵️  — investigazione COOPERATIVA
//  Sulla TV: il caso, le stanze, la lavagna (chi/come/perché/dove)
//  e il diario. Sui telefoni: gli indizi, ognuno vede SOLO i suoi →
//  bisogna raccontarli a voce e incastrarli. A turno si perquisisce
//  una stanza: 2 indizi, uno a chi cerca e uno a un compagno. Alcune
//  stanze sono CHIUSE: si aprono trovando l'indizio con la chiave.
//  Taccuino condiviso: si barrano sospettati, modi, moventi e luoghi.
//  Accusa: CHI, COME, PERCHÉ e DOVE (voto dai telefoni), 1-4 ⭐
//  (serve il colpevole giusto). Casi in casi.json; i casi risolti
//  restano nell'archivio (localStorage del Mac 'caciara-casi').
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
const CAMPI = [['chi', 'sospettati', '🕵️', 'Chi'], ['come', 'come', '🔧', 'Come'], ['perche', 'perche', '💭', 'Perché'], ['dove', 'luoghi', '📍', 'Dove']];
const CHIAVE_ARCHIVIO = 'caciara-casi';
const archivio = () => { try { return JSON.parse(localStorage.getItem(CHIAVE_ARCHIVIO) || '{}'); } catch (e) { return {}; } };
const salvaArchivio = a => { try { localStorage.setItem(CHIAVE_ARCHIVIO, JSON.stringify(a)); } catch (e) {} };
const lente = n => '🔍'.repeat(n || 1);

let ERA_TURNO = false;   // telefono: il riquadro 'Tocca a te' entra animato solo la prima volta

export default {
  nome: 'Caso Chiuso',
  icona: '🔍',
  colore: '#7C8CFF',
  descrizione: 'Un mistero da risolvere TUTTI INSIEME: ognuno ha indizi diversi sul telefono. Incastrateli, aprite le stanze chiuse e accusate: chi, come, perché e dove!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,
  senzaPunti: true,   // cooperativo: niente numeri nella barra e niente podio

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const CASI = (await ctx.loadJSON('casi.json')).casi;
    for (const c of CASI) c.luoghi = c.stanze.filter(s => !s.noDove).map(s => ({ id: s.id, nome: s.nome, emoji: s.emoji }));
    const conTel = p => p && !p.local && p.connected !== false;
    const haDove = c => !!c.soluzione.dove;
    const campi = c => CAMPI.filter(([k]) => k !== 'dove' || haDove(c));

    // impostazioni
    const arch0 = archivio();
    let casoId = (CASI.find(c => !arch0[c.id]) || CASI[0]).id, minuti = 25;
    // 🔁 impostazioni ricordate per la rivincita
    ({ minuti = minuti } = ctx.ricordo || {});
    ctx.ricorda(() => ({ minuti }));
    // partita
    let fase = 'impostazioni', C = null;
    let giocanti = [], turno = 0, resto = 0, inPausa = false, tInt = null;
    let mazzi = {};                     // stanza → [indizi non ancora trovati]
    let aperte = new Set();             // stanze aperte (quelle chiuse si aprono con la chiave)
    let mani = new Map();               // pid → [indizi]
    let via = new Set(), pronti = new Set();   // taccuino: 'chi:gino', 'come:tupper'…
    let diario = [], trovati = 0;
    let voti = new Map(), tVoto = null, restoVoto = 0;
    let archIdx = 0;
    const stat = new Map();             // pid → indizi trovati

    const caso = () => CASI.find(c => c.id === casoId) || CASI[0];
    const ilTurno = () => giocanti[turno % Math.max(1, giocanti.length)];
    const totIndizi = () => C.indizi.length;
    const rimasti = id => (mazzi[id] || []).length;
    const chiusa = s => s.chiusa && !aperte.has(s.id);
    const cercabili = () => C.stanze.filter(s => !chiusa(s) && rimasti(s.id));
    const pulisci = () => { clearInterval(tInt); clearInterval(tVoto); };
    const nomeDi = (lista, id) => { const x = C[lista].find(y => y.id === id); return x ? `${x.emoji} ${x.nome}` : '?'; };

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null); ctx.markPlayers({});
      const n = ctx.players().filter(conTel).length;
      const A = archivio();
      const risolti = CASI.filter(c => A[c.id]).length;
      ctx.stage.innerHTML = `<div class="cc"><div class="cc-setup">
        <h1 class="cc-logo">🔍 Caso Chiuso</h1>
        <p class="cc-sub">Ognuno ha indizi diversi: <b>raccontateli e incastrateli</b>. Alla fine: chi, come, perché e dove.</p>
        <div class="cc-casi">${CASI.map(c => { const a = A[c.id]; return `<button class="cc-caso ${c.id === casoId ? 'on' : ''} ${a ? 'fatto' : ''}" data-c="${c.id}">
          ${a ? `<i class="cc-fatto">✅ ${'⭐'.repeat(a.stelle || 0)}</i>` : ''}
          <span class="e">${c.emoji}</span><b>${esc(c.titolo)}</b><small>${lente(c.livello)}</small></button>`; }).join('')}</div>
        <div class="cc-riga">
          <div class="cc-box"><h3>⏱️ Tempo</h3><div class="cc-seg">${[15, 20, 25, 30, 40].map(m => `<button class="${minuti === m ? 'on' : ''}" data-m="${m}">${m}'</button>`).join('')}</div></div>
          <button class="btn panna" data-a="nuovo">🎲 Un caso mai fatto</button>
          <button class="btn panna" data-a="archivio" ${risolti ? '' : 'disabled'}>📂 Archivio (${risolti}/${CASI.length})</button>
          <button class="btn big menta" data-a="via">🕵️ Apri il caso</button>
        </div>
        ${n < 2 ? `<p class="cc-warn">Servono almeno 2 detective col telefono (ora ${n})</p>` : ''}
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-c]').forEach(b => b.onclick = () => azione('c:' + b.dataset.c));
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      S.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`Caso Chiuso · ${caso().titolo}`);
      ctx.setControls([
        { id: 'via', label: 'Apri il caso', icon: '🕵️', style: 'lilla' },
        { id: 'nuovo', label: 'Un caso mai fatto', icon: '🎲', style: 'panna' },
        ...(risolti ? [{ id: 'archivio', label: `Archivio (${risolti})`, icon: '📂', style: 'panna' }] : []),
        ...CASI.map(c => ({ id: 'c:' + c.id, label: `${c.titolo} ${lente(c.livello)}${A[c.id] ? ' ✅' : ''}`, icon: c.id === casoId ? '👉' : c.emoji, style: 'panna' })),
        { id: 'm:' + ({ 15: 20, 20: 25, 25: 30, 30: 40, 40: 15 }[minuti]), label: `Tempo: ${minuti} minuti`, icon: '⏱️', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Caso Chiuso 🔍', text: 'Si sta scegliendo il caso…', emoji: '🕵️' });
    }

    // ======================================================
    //  ARCHIVIO dei casi risolti
    // ======================================================
    function mostraArchivio(d = 0) {
      const A = archivio();
      const lista = CASI.filter(c => A[c.id]);
      if (!lista.length) return impostazioni();
      fase = 'archivio';
      archIdx = (archIdx + d + lista.length) % lista.length;
      const c = lista[archIdx], a = A[c.id];
      C = c;
      const max = haDove(c) ? 4 : 3;
      ctx.stage.innerHTML = `<div class="cc cc-arch">
        <h1 class="cc-logo">📂 Archivio dei casi chiusi</h1>
        <div class="cc-arch-riga">
          <button class="cc-fr" data-d="-1">‹</button>
          <div class="cc-fascicolo">
            <div class="cc-timbro">RISOLTO</div>
            <div class="cc-fa-top"><span class="e">${c.emoji}</span><div><h2>${esc(c.titolo)}</h2>
              <p>${lente(c.livello)} · ${'⭐'.repeat(a.stelle || 0)}${'☆'.repeat(Math.max(0, max - (a.stelle || 0)))} · ${a.volte || 1} ${a.volte > 1 ? 'volte' : 'volta'} · ${new Date(a.data || Date.now()).toLocaleDateString('it-IT')}</p></div></div>
            <div class="cc-fa-sol">${campi(c).map(([k, lista, e, t]) => `<div><small>${e} ${t}</small><b>${nomeDi(lista, c.soluzione[k])}</b></div>`).join('')}</div>
            <p class="cc-fa-epi">${esc(c.epilogo)}</p>
          </div>
          <button class="cc-fr" data-d="1">›</button>
        </div>
        <p class="cc-arch-n">${archIdx + 1} / ${lista.length}</p>
      </div>`;
      ctx.stage.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { sfx.click(); mostraArchivio(Number(b.dataset.d)); });
      ctx.setInfo(`Archivio · ${c.titolo}`);
      ctx.setControls([
        { id: 'arch-prec', label: 'Caso precedente', icon: '◀️', style: 'panna' },
        { id: 'arch-succ', label: 'Caso successivo', icon: '▶️', style: 'panna' },
        { id: 'impostazioni', label: 'Torna ai casi', icon: '↩️', style: 'lilla' },
      ]);
    }

    // ======================================================
    //  INTRO
    // ======================================================
    async function apri() {
      giocanti = shuffle(ctx.players().filter(conTel));
      if (giocanti.length < 2) { sfx.wrong(); return impostazioni(); }
      C = caso();
      mazzi = {}; for (const s of C.stanze) mazzi[s.id] = shuffle(C.indizi.filter(i => i.stanza === s.id));
      aperte = new Set(C.stanze.filter(s => !s.chiusa).map(s => s.id));
      mani = new Map(giocanti.map(p => [p.id, []]));
      via = new Set(); pronti = new Set(); diario = []; trovati = 0; turno = 0; voti = new Map(); stat.clear();
      parlato = new Map(); pubblici = []; risolte = new Set(); fumetto = null; prova = null; sub = 'voto'; proposte = new Map();
      resto = minuti * 60; inPausa = false;
      fase = 'intro';
      sfx.whoosh();
      ctx.stage.innerHTML = `<div class="cc cc-intro">
        <div class="cc-dossier">
          <div class="cc-timbro">TOP SECRET</div>
          <span class="cc-ie">${C.emoji}</span>
          <h1>${esc(C.titolo)} <small>${lente(C.livello)}</small></h1>
          <p>${esc(C.intro)}</p>
          <div class="cc-cast">${C.sospettati.map((s, i) => `<div class="cc-s" style="animation-delay:${.4 + i * .12}s"><span>${s.emoji}</span><b>${esc(s.nome)}</b><small>${esc(s.desc)}</small></div>`).join('')}</div>
          <p class="cc-reg">Ogni mossa si <b>vota</b> dal telefono: 🔍 perquisire una stanza, 🗣️ interrogare un sospettato (<b>il colpevole mente</b>), 🔒 aprire un lucchetto col codice giusto, ❓ rispondere a una domanda. Codice o risposta sbagliati = <b>−1 minuto</b>.<br>Gli indizi delle stanze sono <b>segreti</b>: raccontateli e incastrateli. Alla fine: <b>CHI, COME, PERCHÉ${haDove(C) ? ' e DOVE' : ''}</b>.</p>
        </div>
      </div>`;
      ctx.setInfo(`${C.titolo} · intro`);
      ctx.setControls([{ id: 'next', label: 'Inizia l\'indagine', icon: '▶️', style: 'lilla' }, { id: 'impostazioni', label: 'Cambia caso', icon: '⚙️', style: 'panna' }]);
      for (const p of giocanti) ctx.phoneWait(p.id, { title: C.titolo, text: 'Leggete il caso sulla TV 📺', emoji: C.emoji });
      ctx.setQuestion({ titolo: `🔒 Soluzione (solo per te)`, testo: campi(C).map(([k, lista]) => nomeDi(lista, C.soluzione[k])).join(' · ') + ' · codici: ' + C.stanze.filter(s => s.lucchetto).map(s => `${s.nome} ${s.lucchetto.codice}`).join(', ') + ' · risposte: ' + (C.domande || []).map(d => d.opzioni[d.giusta]).join(', ') });
    }

    // ======================================================
    //  INDAGINE (dicembre 2026): la squadra VOTA ogni mossa dal telefono.
    //  Mosse: 🔍 perquisire una stanza · 🗣️ interrogare un sospettato (il colpevole mente)
    //  · 🔒 provare un lucchetto (codice ricavato dagli indizi) · ❓ rispondere a una domanda
    //  (apre una stanza o dà un indizio premio) · ⚖️ accusare. Codice o risposta sbagliati = −1 minuto.
    // ======================================================
    const TURNO = 35, PENALE = 60, T_PROVA = 30;
    let proposte = new Map(), restoTurno = TURNO, sub = 'voto', prova = null;
    let parlato = new Map(), pubblici = [], risolte = new Set(), fumetto = null;

    function mosse() {
      const m = [];
      for (const s of C.stanze) {
        if (chiusa(s)) { if (s.lucchetto) m.push({ id: 'l:' + s.id, e: '🔒', t: `Lucchetto: ${s.nome}`, sub: 'codice a 4 cifre' }); }
        else if (rimasti(s.id)) m.push({ id: 's:' + s.id, e: s.emoji, t: `Perquisisci: ${s.nome}`, sub: `${rimasti(s.id)} ${rimasti(s.id) === 1 ? 'indizio' : 'indizi'}` });
      }
      (C.domande || []).forEach((d, k) => { if (!risolte.has(k)) m.push({ id: 'q:' + k, e: '❓', t: d.apre ? `Domanda: aprire ${C.stanze.find(s => s.id === d.apre)?.nome}` : 'Domanda bonus', sub: d.apre ? 'risposta giusta = stanza aperta' : 'premio: un indizio' }); });
      for (const so of C.sospettati) { const n = parlato.get(so.id) || 0, tot = (C.interrogatori?.[so.id] || []).length; if (n < tot) m.push({ id: 'i:' + so.id, e: '🗣️', t: `Interroga ${so.nome}`, sub: `${tot - n} ${tot - n === 1 ? 'domanda rimasta' : 'domande rimaste'}` }); }
      m.push({ id: 'accusa', e: '⚖️', t: 'Accusiamo!', sub: 'si passa all\'accusa' });
      return m;
    }
    const contaVoti = () => { const c = {}; for (const v of proposte.values()) c[v] = (c[v] || 0) + 1; return c; };
    const connessi = () => giocanti.filter(x => conTel(ctx.player(x.id)));

    function indagine() {
      fase = 'indagine'; sub = 'voto'; prova = null; proposte = new Map(); restoTurno = TURNO;
      sfx.fanfare?.();
      disegna();
      mandaTutti();
      pulisci();
      tInt = setInterval(() => {
        if (inPausa || fase !== 'indagine') return;
        resto--;
        aggiornaTempo();
        if (resto === 60) { sfx.tick?.(); log('⏰', 'Ultimo minuto! Preparatevi ad accusare'); }
        if (resto <= 0) { log('⌛', 'Tempo scaduto: si accusa!'); return accusa(); }
        if (sub === 'voto') {
          restoTurno--;
          const t = ctx.stage.querySelector('.cc-turno b.t'); if (t) t.textContent = restoTurno;
          if (restoTurno <= 0) { if (proposte.size) decidi(); else restoTurno = TURNO; }
        } else if (sub === 'codice' || sub === 'domanda') {
          prova.resto--;
          const t = ctx.stage.querySelector('.cc-prova .t'); if (t) t.textContent = prova.resto;
          if (prova.resto <= 0) sub === 'codice' ? fineCodice(null) : fineDomanda();
        }
      }, 1000);
      aggiornaGM();
    }
    function aggiornaTempo() {
      const t = ctx.stage.querySelector('.cc-tempo b'); if (t) t.textContent = mmss(resto);
      ctx.stage.querySelector('.cc-tempo')?.classList.toggle('poco', resto <= 60);
    }
    function penale(motivo) {
      resto = Math.max(1, resto - PENALE);
      sfx.wrong?.();
      log('⏱️', `${motivo} <b>−1 minuto!</b>`);
      aggiornaTempo();
      const t = ctx.stage.querySelector('.cc-tempo'); t?.classList.remove('meno'); void t?.offsetWidth; t?.classList.add('meno');
    }

    function log(e, testo) {
      diario.unshift({ e, testo }); diario = diario.slice(0, 3);
      const d = ctx.stage.querySelector('.cc-diario');
      if (d) d.innerHTML = righeDiario();
    }
    const righeDiario = () => diario.slice(0, 2).map((x, i) => `<div class="cc-dr ${i === 0 ? 'nuovo' : ''}"><span>${x.e}</span><p>${x.testo}</p></div>`).join('') || '<div class="cc-dr vuoto"><span>📓</span><p>Il diario dell\'indagine è vuoto… per ora.</p></div>';

    const chip = (k, x) => `<span class="cc-ch ${via.has(k + ':' + x.id) ? 'via' : ''}" data-k="${k}:${x.id}">${x.emoji} ${esc(x.nome)}</span>`;
    // busti di chi ha votato una mossa
    const votanti = id => giocanti.filter(p => proposte.get(p.id) === id).map(p => renderBust(p.avatar, { size: 26, animato: false })).join('');
    function disegna() {
      const vc = contaVoti(), M = mosse();
      const rigaMossa = m => `<div class="cc-mo ${vc[m.id] ? 'votata' : ''}" data-m="${m.id}"><span class="e">${m.e}</span><div><b>${esc(m.t)}</b><small>${esc(m.sub)}</small></div><span class="vv">${votanti(m.id)}</span></div>`;
      const extra = M.filter(m => m.id.startsWith('q:'));
      ctx.stage.innerHTML = `<div class="cc cc-gioco">
        <div class="cc-top">
          <div class="cc-tit"><span>${C.emoji}</span><b>${esc(C.titolo)}</b></div>
          <div class="cc-turno">${sub === 'voto' ? `<span>🗳️ Votate la prossima mossa dal telefono · <b class="t">${restoTurno}</b> s</span>` : sub === 'codice' ? '<span>🔒 Provate il codice!</span>' : sub === 'domanda' ? '<span>❓ Rispondete alla domanda!</span>' : '<span>🔎 …</span>'}</div>
          <div class="cc-tempo ${resto <= 60 ? 'poco' : ''}">⏱️ <b>${mmss(resto)}</b></div>
        </div>
        <div class="cc-main">
          <div class="cc-stanze">${C.stanze.map(s => { const n = rimasti(s.id), ch = chiusa(s), id = (ch ? (s.lucchetto ? 'l:' : '') : 's:') + s.id;
            return `<div class="cc-st ${ch ? 'chiusa' : n ? '' : 'vuota'} ${vc[id] ? 'votata' : ''}" data-s="${s.id}"><span class="e">${ch ? (s.lucchetto ? '🔒' : s.domanda ? '❓' : '🔐') : s.emoji}</span><b>${esc(s.nome)}</b><small>${ch ? (s.lucchetto ? 'lucchetto a codice' : s.domanda ? 'serve una risposta' : 'serve la chiave') : n ? `${n} ${n === 1 ? 'indizio' : 'indizi'}` : 'perquisita ✓'}</small><span class="vv">${ch && !s.lucchetto ? '' : votanti(id)}</span></div>`; }).join('')}
            ${extra.map(rigaMossa).join('')}</div>
          <div class="cc-centro">
            <h2>${esc(C.domanda)}</h2>
            <div class="cc-sosp" style="--n:${C.sospettati.length}">${C.sospettati.map(s => { const tot = (C.interrogatori?.[s.id] || []).length, n = parlato.get(s.id) || 0;
              return `<div class="cc-so ${via.has('chi:' + s.id) ? 'via' : ''} ${vc['i:' + s.id] ? 'votata' : ''}" data-k="chi:${s.id}"><span class="e">${s.emoji}</span><b>${esc(s.nome)}</b><small>${esc(s.desc)}</small><i class="x">✕</i><em class="parla">${'🗣️'.repeat(n)}${'·'.repeat(tot - n)}</em><span class="vv">${votanti('i:' + s.id)}</span></div>`; }).join('')}</div>
            <div class="cc-lavagna">
              <div class="cc-lr"><h4>🔧 Come</h4><div>${C.come.map(x => chip('come', x)).join('')}</div></div>
              <div class="cc-lr"><h4>💭 Perché</h4><div>${C.perche.map(x => chip('perche', x)).join('')}</div></div>
              ${haDove(C) ? `<div class="cc-lr"><h4>📍 Dove</h4><div>${C.luoghi.map(x => chip('dove', x)).join('')}</div></div>` : ''}
            </div>
            <div class="cc-diario">${righeDiario()}</div>
          </div>
          <div class="cc-squadra">
            <h3>🕵️ Detective</h3>
            ${giocanti.map(p => `<div class="cc-dt ${proposte.has(p.id) ? 'votato' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 46 })}<span><b>${esc(p.name)}</b><small>📄 ${(n => `${n} ${n === 1 ? 'indizio' : 'indizi'}`)(mani.get(p.id)?.length || 0)}${sub === 'voto' ? (proposte.has(p.id) ? ' · ✅ votato' : ' · 🤔 sceglie…') : ''}</small></span></div>`).join('')}
            <div class="cc-prog"><div style="width:${Math.round(trovati / totIndizi() * 100)}%"></div></div>
            <small class="cc-progt">${trovati}/${totIndizi()} indizi · ${pubblici.length} scoperte</small>
          </div>
        </div>
        ${prova ? disegnaProva() : ''}
        ${fumetto ? `<div class="cc-fumetto"><span class="e">${fumetto.e}</span><div><b>${esc(fumetto.chi)}</b><p>«${esc(fumetto.t)}»</p></div></div>` : ''}
      </div>`;
      ctx.stage.querySelectorAll('[data-k]').forEach(e => e.onclick = () => scarta(e.dataset.k));   // si barra anche cliccando sulla TV
      ctx.setInfo(`${C.titolo} · ${trovati}/${totIndizi()} indizi · ${mmss(resto)}`);
    }
    function disegnaProva() {
      if (prova.tipo === 'codice') {
        const s = C.stanze.find(x => x.id === prova.stanza);
        return `<div class="cc-prova"><div class="cc-pbox"><h2>🔒 ${esc(s.nome)}</h2><p>${esc(s.lucchetto.scritta)}</p><div class="cc-cod">${prova.tentativo ? [...prova.tentativo].map(c => `<i>${c}</i>`).join('') : '<i>?</i><i>?</i><i>?</i><i>?</i>'}</div><small>Il primo codice mandato da un telefono è quello che si prova · <b class="t">${prova.resto}</b> s</small></div></div>`;
      }
      const d = C.domande[prova.k], c = {};
      for (const v of prova.voti.values()) c[v] = (c[v] || 0) + 1;
      return `<div class="cc-prova"><div class="cc-pbox"><h2>❓ Domanda</h2><p>${esc(d.testo)}</p><div class="cc-opz">${d.opzioni.map((o, i) => `<div class="${prova.esito != null ? (i === d.giusta ? 'ok' : prova.scelta === i ? 'ko' : '') : ''}"><b>${'ABCD'[i]}</b>${esc(o)}<span>${giocanti.filter(p => prova.voti.get(p.id) === i).map(p => renderBust(p.avatar, { size: 26, animato: false })).join('')}</span></div>`).join('')}</div><small>Votate dal telefono · <b class="t">${prova.resto}</b> s</small></div></div>`;
    }

    // cosa vede ogni telefono
    function vista(p, nuovi = []) {
      const vc = contaVoti();
      return {
        titolo: C.titolo, emoji: C.emoji, sub,
        mosse: sub === 'voto' ? mosse().map(m => ({ ...m, n: vc[m.id] || 0 })) : [],
        mia: proposte.get(p.id) || null, resto: restoTurno,
        prova: prova ? (prova.tipo === 'codice' ? { tipo: 'codice', scritta: C.stanze.find(s => s.id === prova.stanza).lucchetto.scritta, stanza: C.stanze.find(s => s.id === prova.stanza).nome }
          : { tipo: 'domanda', testo: C.domande[prova.k].testo, opzioni: C.domande[prova.k].opzioni, mia: prova.voti.get(p.id) ?? null }) : null,
        indizi: (mani.get(p.id) || []).map(i => ({ e: i.emoji, t: i.testo, s: C.stanze.find(s => s.id === i.stanza)?.nome || '', nuovo: nuovi.includes(i) })),
        pubblici: pubblici.slice().reverse(),
        taccuino: campi(C).map(([k, lista, e, t]) => ({ k, e, t, voci: C[lista].map(x => ({ id: x.id, nome: x.nome, emoji: x.emoji, via: via.has(k + ':' + x.id) })) })),
      };
    }
    function mandaTutti(nuoviPer = new Map()) {
      for (const p of giocanti) if (conTel(ctx.player(p.id) || p)) ctx.sendTo(p.id, 'indagine', vista(p, nuoviPer.get(p.id) || []));
    }

    // ---- voto della mossa
    function proponi(p, id) {
      if (fase !== 'indagine' || sub !== 'voto' || !giocanti.some(x => x.id === p.id)) return;
      if (!mosse().some(m => m.id === id)) return;
      proposte.set(p.id, id);
      sfx.click?.();
      disegna(); mandaTutti();
      if (connessi().every(x => proposte.has(x.id))) { sub = 'esegui'; setTimeout(decidi, 900); }
    }
    function decidi() {
      if (fase !== 'indagine') return;
      const vc = contaVoti(), max = Math.max(0, ...Object.values(vc));
      const top = Object.keys(vc).filter(k => vc[k] === max);
      const id = top[Math.floor(Math.random() * top.length)];
      proposte = new Map(); restoTurno = TURNO; sub = 'voto';
      if (!id) { disegna(); mandaTutti(); return; }
      const [tipo, x] = id.includes(':') ? id.split(':') : [id, ''];
      if (tipo === 's') return perquisisci(x);
      if (tipo === 'i') return interroga(x);
      if (tipo === 'l') return iniziaCodice(x);
      if (tipo === 'q') return iniziaDomanda(Number(x));
      if (tipo === 'accusa') { log('⚖️', 'La squadra ha deciso: <b>si accusa!</b>'); return accusa(); }
    }
    function dopoMossa(nuoviPer) {
      sub = 'voto'; prova = null; proposte = new Map(); restoTurno = TURNO;
      disegna(); mandaTutti(nuoviPer); aggiornaGM();
    }

    // ---- 🔍 perquisizione: 2 indizi a due detective diversi (quelli con meno indizi)
    function perquisisci(sid) {
      const st = C.stanze.find(s => s.id === sid);
      if (!st || chiusa(st) || !rimasti(sid)) return dopoMossa();
      const presi = mazzi[sid].splice(0, 2);
      const dest = connessi().sort((a, b) => (mani.get(a.id).length - mani.get(b.id).length) || Math.random() - .5);
      const nuoviPer = new Map(), sbloccate = [];
      presi.forEach((ind, k) => {
        const q = dest[k % dest.length] || giocanti[0];
        mani.get(q.id).push(ind);
        nuoviPer.set(q.id, [...(nuoviPer.get(q.id) || []), ind]);
        stat.set(q.id, (stat.get(q.id) || 0) + 1);
        if (ind.apre && !aperte.has(ind.apre)) { aperte.add(ind.apre); sbloccate.push(C.stanze.find(s => s.id === ind.apre)); }
      });
      trovati += presi.length;
      sfx.pop();
      const a = [...new Set(presi.map((_, k) => dest[k % dest.length]?.name).filter(Boolean))].map(esc).join(' e ');
      log(st.emoji, `Perquisita <b>${esc(st.nome)}</b>: ${presi.length} ${presi.length === 1 ? 'indizio' : 'indizi'} (a ${a}, sul telefono)`);
      for (const s of sbloccate) if (s) { log('🔓', `Trovata la chiave: <b>${esc(s.nome)}</b> ora è aperta!`); sfx.correct?.(); }
      dopoMossa(nuoviPer);
      ctx.stage.querySelector(`.cc-st[data-s="${sid}"]`)?.classList.add('flash');
      for (const s of sbloccate) if (s) ctx.stage.querySelector(`.cc-st[data-s="${s.id}"]`)?.classList.add('aperta');
    }
    // ---- 🗣️ interrogatorio: la risposta la sentono TUTTI (sulla TV e nella lista "scoperte" dei telefoni)
    function interroga(id) {
      const so = C.sospettati.find(x => x.id === id), righe = C.interrogatori?.[id] || [], n = parlato.get(id) || 0;
      if (!so || n >= righe.length) return dopoMossa();
      parlato.set(id, n + 1);
      pubblici.push({ e: '🗣️', chi: `${so.emoji} ${so.nome}`, t: `«${righe[n]}»` });
      sfx.pop();
      log('🗣️', `<b>${esc(so.nome)}</b>: «${esc(righe[n])}»`);
      fumetto = { e: so.emoji, chi: so.nome, t: righe[n] };
      dopoMossa();
      clearTimeout(interroga._t); interroga._t = setTimeout(() => { fumetto = null; ctx.stage.querySelector('.cc-fumetto')?.remove(); }, 7000);
    }
    // ---- 🔒 lucchetto: il primo codice che arriva è il tentativo
    function iniziaCodice(sid) {
      const st = C.stanze.find(s => s.id === sid);
      if (!st?.lucchetto || !chiusa(st)) return dopoMossa();
      sub = 'codice'; prova = { tipo: 'codice', stanza: sid, resto: T_PROVA, tentativo: '' };
      sfx.whoosh?.();
      disegna(); mandaTutti();
    }
    function codice(p, v) {
      if (fase !== 'indagine' || sub !== 'codice' || !prova || prova.tentativo) return;
      const cod = String(v || '').replace(/\D/g, '').slice(0, 4);
      if (cod.length !== 4) return;
      prova.tentativo = cod;
      disegna();
      setTimeout(() => fineCodice(cod, p), 1200);
    }
    function fineCodice(cod, p) {
      if (sub !== 'codice' || !prova) return;
      const st = C.stanze.find(s => s.id === prova.stanza);
      if (cod == null) { log('🔒', `Nessun codice per <b>${esc(st.nome)}</b>: il lucchetto resta chiuso.`); return dopoMossa(); }
      if (cod === st.lucchetto.codice) {
        aperte.add(st.id); sfx.correct?.();
        log('🔓', `${p ? `<b>${esc(p.name)}</b> ha` : 'Avete'} trovato il codice <b>${cod}</b>: ${esc(st.nome)} è aperta!`);
        dopoMossa();
        ctx.stage.querySelector(`.cc-st[data-s="${st.id}"]`)?.classList.add('aperta');
      } else { penale(`Codice <b>${cod}</b> sbagliato per ${esc(st.nome)}:`); dopoMossa(); }
    }
    // ---- ❓ domanda: votano tutti, vince la risposta più votata
    function iniziaDomanda(k) {
      if (!C.domande?.[k] || risolte.has(k)) return dopoMossa();
      sub = 'domanda'; prova = { tipo: 'domanda', k, resto: T_PROVA, voti: new Map(), esito: null };
      sfx.whoosh?.();
      disegna(); mandaTutti();
    }
    function risposta(p, i) {
      if (fase !== 'indagine' || sub !== 'domanda' || !prova || prova.esito != null || !giocanti.some(x => x.id === p.id)) return;
      const d = C.domande[prova.k]; i = Number(i);
      if (!(i >= 0 && i < d.opzioni.length)) return;
      prova.voti.set(p.id, i); sfx.click?.();
      disegna(); mandaTutti();
      if (connessi().every(x => prova.voti.has(x.id))) setTimeout(fineDomanda, 900);
    }
    async function fineDomanda() {
      if (sub !== 'domanda' || !prova || prova.esito != null) return;
      const d = C.domande[prova.k], c = {};
      for (const v of prova.voti.values()) c[v] = (c[v] || 0) + 1;
      if (!prova.voti.size) { log('❓', 'Nessuna risposta: la domanda resta lì.'); return dopoMossa(); }
      const max = Math.max(...Object.values(c)), top = Object.keys(c).filter(k => c[k] === max).map(Number);
      prova.scelta = top[Math.floor(Math.random() * top.length)];
      prova.esito = prova.scelta === d.giusta;
      disegna();
      await new Promise(r => setTimeout(r, 2200));
      if (fase !== 'indagine') return;
      if (prova.esito) {
        risolte.add(prova.k); sfx.correct?.();
        if (d.apre) { aperte.add(d.apre); log('🔓', `Risposta giusta: <b>${esc(C.stanze.find(s => s.id === d.apre)?.nome)}</b> è aperta!`); }
        if (d.premio) { pubblici.push({ e: d.premio.emoji, chi: '🎁 Premio', t: d.premio.testo }); log(d.premio.emoji, `Risposta giusta! Nuova scoperta: ${esc(d.premio.testo)}`); }
        const apre = d.apre;
        dopoMossa();
        if (apre) ctx.stage.querySelector(`.cc-st[data-s="${apre}"]`)?.classList.add('aperta');
      } else { penale('Risposta sbagliata:'); dopoMossa(); }
    }

    function scarta(k) {
      if (fase !== 'indagine') return;
      const [campo, id] = String(k).split(':');
      const def = campi(C).find(([c]) => c === campo);
      if (!def || !C[def[1]].some(x => x.id === id)) return;
      via.has(k) ? via.delete(k) : via.add(k);
      sfx.click();
      ctx.stage.querySelectorAll(`[data-k="${k}"]`).forEach(e => e.classList.toggle('via', via.has(k)));
      mandaTutti();
    }

    // ======================================================
    //  ACCUSA
    // ======================================================
    function datiAccusa() {
      return { domandaDove: C.domandaDove || 'Dove?', campi: campi(C).map(([k, lista, e, t]) => ({ k, e, t: k === 'dove' ? (C.domandaDove || 'Dove?') : t, voci: C[lista].map(x => ({ id: x.id, nome: x.nome, emoji: x.emoji, via: via.has(k + ':' + x.id) })) })) };
    }
    function accusa() {
      if (fase !== 'indagine') return;
      pulisci(); fase = 'accusa'; voti = new Map(); restoVoto = 90;
      sfx.whoosh();
      const cc = campi(C);
      ctx.stage.innerHTML = `<div class="cc cc-acc">
        <h1 class="cc-logo">⚖️ L'accusa</h1>
        <p class="cc-sub">Mettetevi d'accordo, poi votate dal telefono: ${cc.map(([, , , t]) => `<b>${t.toUpperCase()}</b>`).join(', ')}</p>
        <div class="cc-tre" style="--n:${cc.length}">
          ${cc.map(([k, lista, e, t]) => `<div><h3>${e} ${k === 'dove' ? esc(C.domandaDove || t) : t}</h3>${C[lista].map(s => `<span class="${via.has(k + ':' + s.id) ? 'via' : ''}">${s.emoji} ${esc(s.nome)}</span>`).join('')}</div>`).join('')}
        </div>
        <div class="cc-voti">${giocanti.map(p => `<div class="cc-v" data-id="${p.id}">${renderBust(p.avatar, { size: 80 })}<b>${esc(p.name)}</b><i>✅</i></div>`).join('')}</div>
        <div class="cc-tempo cc-tv">⏱️ <b>${restoVoto}</b></div>
      </div>`;
      const dati = datiAccusa();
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
      const v = {};
      for (const [k, lista] of campi(C)) { if (!C[lista].some(x => x.id === d[k])) return; v[k] = d[k]; }
      voti.set(p.id, v);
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
      const cc = campi(C), S = C.soluzione;
      const scelta = {}, giusto = {};
      for (const [k] of cc) { scelta[k] = piuVotato(k); giusto[k] = scelta[k] === S[k]; }
      const max = cc.length;
      const stelle = giusto.chi ? cc.filter(([k]) => giusto[k]).length : 0;
      const voce = (k, lista) => { const x = C[lista].find(y => y.id === scelta[k]); return `<div class="cc-ver ${giusto[k] ? 'ok' : 'ko'}"><span class="e">${x?.emoji || '❓'}</span><b>${esc(x?.nome || 'nessuno')}</b><i>${giusto[k] ? '✅' : '❌'}</i></div>`; };
      ctx.stage.innerHTML = `<div class="cc cc-fine">
        <h1 class="cc-logo">${stelle ? '🎉 CASO CHIUSO!' : '💨 Il colpevole l\'ha fatta franca…'}</h1>
        <div class="cc-tre cc-tre-ver" style="--n:${max}">
          ${cc.map(([k, lista, e, t]) => `<div><h3>${e} ${t}</h3>${voce(k, lista)}</div>`).join('')}
        </div>
        <div class="cc-stelle">${cc.map((_, i) => `<span class="${i < stelle ? 'su' : ''}" style="animation-delay:${1.2 + i * .35}s">⭐</span>`).join('')}</div>
        <div class="cc-epi"><h3>📜 Com'è andata davvero</h3><p>${esc(C.epilogo)}</p>
          ${cc.some(([k]) => !giusto[k]) ? `<p class="cc-sol">Soluzione: ${cc.map(([k, lista]) => `<b>${nomeDi(lista, S[k])}</b>`).join(' · ')}</p>` : ''}</div>
      </div>`;
      stelle ? (sfx.fanfare?.(), ctx.confetti?.()) : sfx.wrong?.();
      // archivio: il caso risolto resta (anche con 0 ⭐ si può rileggere, ma conta come 'fatto' solo col colpevole giusto)
      const A = archivio(), vecchio = A[C.id];
      if (stelle || vecchio) A[C.id] = { stelle: Math.max(stelle, vecchio?.stelle || 0), volte: (vecchio?.volte || 0) + 1, data: Date.now() };
      salvaArchivio(A);
      // punti: coop, uguali per tutti (⭐)
      for (const p of giocanti) if (stelle) ctx.addPoints(p.id, stelle);
      // medaglie
      for (const [pid, v] of voti) if (cc.every(([k]) => v[k] === S[k])) ctx.medaglia(pid, { emoji: '🔎', nome: 'Sherlock', desc: 'Accusa perfetta' });
      const best = Math.max(0, ...stat.values());
      if (best) for (const [pid, n] of stat) if (n === best) ctx.medaglia(pid, { emoji: '📂', nome: 'Archivista', desc: `${n} indizi trovati` });
      for (const p of giocanti) ctx.phoneWait(p.id, { title: stelle ? `Caso chiuso! ${'⭐'.repeat(stelle)}` : 'Fatta franca… 💨', text: `Era ${C.sospettati.find(x => x.id === S.chi)?.nome}`, emoji: stelle ? '🎉' : '🕵️', mood: stelle ? 'felice' : 'triste' });
      ctx.setInfo(`Verdetto: ${stelle}/${max} ⭐`);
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
        { id: 'decidi', label: 'Decidi adesso', icon: '🗳️', style: 'panna' },
        { id: 'impostazioni', label: 'Abbandona il caso', icon: '🚪', style: 'corallo' },
      ]);
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('c:')) { casoId = id.slice(2); sfx.click(); return impostazioni(); }
        if (id.startsWith('m:')) { minuti = Number(id.slice(2)) || 25; sfx.click(); return impostazioni(); }
        if (id === 'nuovo') { const A = archivio(); const mai = CASI.filter(c => !A[c.id] && c.id !== casoId); const l = mai.length ? mai : CASI.filter(c => c.id !== casoId); casoId = l[Math.floor(Math.random() * l.length)].id; sfx.pop(); return impostazioni(); }
        if (id === 'archivio') { archIdx = 0; sfx.click(); return mostraArchivio(); }
      }
      if (fase === 'archivio') {
        if (id === 'arch-prec') { sfx.click(); return mostraArchivio(-1); }
        if (id === 'arch-succ' || id === 'next') { sfx.click(); return mostraArchivio(1); }
      }
      switch (id) {
        case 'via': if (fase === 'impostazioni') apri(); break;
        case 'accusa': accusa(); break;
        case 'verdetto': verdetto(); break;
        case 'torna': if (fase === 'accusa') { fase = 'indagine'; resto = Math.max(resto, 120); indagine(); } break;
        case 'decidi': if (fase === 'indagine' && sub === 'voto' && proposte.size) decidi(); else if (fase === 'indagine' && sub === 'codice') fineCodice(null); else if (fase === 'indagine' && sub === 'domanda') fineDomanda(); break;
        case 'piu': if (fase === 'indagine') { resto += 180; log('⏱️', '+3 minuti per indagare'); } break;
        case 'altro': if (fase === 'verdetto') { fase = 'impostazioni'; impostazioni(); } break;
        case 'impostazioni': if (fase !== 'impostazioni') impostazioni(); break;
        case 'end': if (fase === 'impostazioni' || fase === 'archivio') ctx.end({ podio: false }); else fine(); break;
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
        if (d.a === 'mossa') proponi(p, String(d.id));
        else if (d.a === 'codice') codice(p, d.v);
        else if (d.a === 'risposta') risposta(p, d.i);
        else if (d.a === 'scarta') scarta(d.k || 'chi:' + d.id);
        else if (d.a === 'accusa') vota(p, d);
      },
      onPlayerJoin(p) {
        if (!giocanti.some(x => x.id === p.id)) {
          if (fase === 'impostazioni') return impostazioni();
          return ctx.phoneWait(p.id, { title: 'Indagine in corso 🔍', text: 'Entri nel prossimo caso', emoji: '🕵️' });
        }
        if (fase === 'indagine') ctx.sendTo(p.id, 'indagine', vista(p));
        else if (fase === 'accusa' && !voti.has(p.id)) ctx.sendTo(p.id, 'accusa', datiAccusa());
      },
      onPause(on) { inPausa = !!on; },
      destroy() { pulisci(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    if (view !== 'indagine') ERA_TURNO = false;
    const root = api.root, esc = api.esc;
    if (view === 'indagine') {
      const nuovi = d.indizi.filter(i => i.nuovo).length;
      if (nuovi) api.vibrate([60, 40, 60]);
      const provaNuova = d.prova && !ERA_TURNO; ERA_TURNO = !!d.prova;
      if (provaNuova) api.vibrate([150, 60, 150]);
      let top = '';
      if (d.sub === 'voto') top = `<div class="ccp-turno"><h2>🗳️ Prossima mossa?</h2><p>Votate tutti: vince la più votata (${d.resto} s)</p>
          <div class="ccp-mosse">${d.mosse.map(m => `<button data-m="${m.id}" class="${d.mia === m.id ? 'sel' : ''} ${m.id === 'accusa' ? 'acc' : ''}"><span>${m.e}</span><b>${esc(m.t)}<small>${esc(m.sub)}</small></b>${m.n ? `<i>${m.n}</i>` : ''}</button>`).join('')}</div></div>`;
      else if (d.prova?.tipo === 'codice') top = `<div class="ccp-turno ${provaNuova ? 'entra' : ''}"><h2>🔒 ${esc(d.prova.stanza)}</h2><p>${esc(d.prova.scritta)}</p>
          <div class="ccp-cod"><b>····</b></div><div class="ccp-tast">${[1,2,3,4,5,6,7,8,9,'⌫',0,'✅'].map(k => `<button data-t="${k}">${k}</button>`).join('')}</div><p class="ccp-mini">Il primo codice che arriva viene provato. Sbagliato = −1 minuto!</p></div>`;
      else if (d.prova?.tipo === 'domanda') top = `<div class="ccp-turno ${provaNuova ? 'entra' : ''}"><h2>❓ Domanda</h2><p>${esc(d.prova.testo)}</p>
          <div class="ccp-opz">${d.prova.opzioni.map((o, i) => `<button data-r="${i}" class="${d.prova.mia === i ? 'sel' : ''}"><b>${'ABCD'[i]}</b>${esc(o)}</button>`).join('')}</div><p class="ccp-mini">Vince la risposta più votata. Sbagliata = −1 minuto!</p></div>`;
      else top = `<p class="ccp-st">🔎 Guardate la TV…</p>`;
      root.innerHTML = `<div class="ccp">
        ${top}
        <h3>🤫 I tuoi indizi <small>(non mostrarli: raccontali!)</small></h3>
        <div class="ccp-indizi">${d.indizi.length ? d.indizi.slice().reverse().map(i => `<div class="ccp-i ${i.nuovo ? 'nuovo' : ''}"><span>${i.e}</span><p>${esc(i.t)}<small>${esc(i.s)}</small></p></div>`).join('') : '<p class="ccp-vuoto">Ancora nessun indizio: votate una stanza da perquisire!</p>'}</div>
        ${d.pubblici.length ? `<h3>🗣️ Scoperte di tutti <small>(interrogatori e premi)</small></h3><div class="ccp-indizi">${d.pubblici.map(i => `<div class="ccp-i pub"><span>${i.e}</span><p>${esc(i.t)}<small>${esc(i.chi)}</small></p></div>`).join('')}</div>` : ''}
        <h3>📒 Taccuino di squadra <small>(tocca per barrare: lo vedono tutti)</small></h3>
        ${d.taccuino.map(g => `<div class="ccp-tac"><h4>${g.e} ${g.t}</h4><div class="ccp-sosp">${g.voci.map(s => `<button class="${s.via ? 'via' : ''}" data-x="${g.k}:${s.id}"><span>${s.emoji}</span>${esc(s.nome)}</button>`).join('')}</div></div>`).join('')}
      </div>`;
      root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { api.sfx.pop(); api.vibrate(15); root.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('sel', x === b)); api.send({ a: 'mossa', id: b.dataset.m }); });
      root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { api.sfx.pop(); api.vibrate(15); root.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('sel', x === b)); api.send({ a: 'risposta', i: Number(b.dataset.r) }); });
      const cod = root.querySelector('.ccp-cod b');
      if (cod) {
        let v = window.__ccCod || '';
        const mostra = () => cod.textContent = (v + '····').slice(0, 4);
        mostra();
        root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
          const k = b.dataset.t; api.vibrate(10);
          if (k === '⌫') v = v.slice(0, -1);
          else if (k === '✅') { if (v.length === 4) { api.sfx.pop(); api.send({ a: 'codice', v }); root.querySelectorAll('[data-t]').forEach(x => x.disabled = true); v = ''; } }
          else if (v.length < 4) v += k;
          window.__ccCod = v; mostra();
        });
      } else window.__ccCod = '';
      root.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { b.classList.toggle('via'); api.vibrate(15); api.send({ a: 'scarta', k: b.dataset.x }); });
    } else if (view === 'accusa') {
      const sc = {};
      const gruppo = g => `<h3>${g.e} ${esc(g.t)}</h3><div class="ccp-scelte" data-k="${g.k}">${g.voci.map(x => `<button data-v="${x.id}" class="${x.via ? 'via' : ''}"><span>${x.emoji}</span>${esc(x.nome)}</button>`).join('')}</div>`;
      root.innerHTML = `<div class="ccp ccp-acc"><h2>⚖️ L'accusa</h2><p class="ccp-st">Mettetevi d'accordo e votate</p>
        ${d.campi.map(gruppo).join('')}
        <button class="btn big menta ccp-manda" disabled>Scegli tutte le risposte</button></div>`;
      const btn = root.querySelector('.ccp-manda');
      root.querySelectorAll('.ccp-scelte').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
        sc[g.dataset.k] = b.dataset.v;
        g.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b));
        api.vibrate(15);
        const ok = d.campi.every(c => sc[c.k]);
        btn.disabled = !ok; btn.textContent = ok ? '⚖️ Accuso!' : 'Scegli tutte le risposte';
      }));
      btn.onclick = () => { btn.disabled = true; api.sfx.pop(); api.send({ a: 'accusa', ...sc }); };
    }
  },
};
