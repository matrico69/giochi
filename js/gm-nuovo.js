// ============================================================
//  gm-nuovo.js — pannello del game master "tutto in una schermata" (dicembre 2026)
//  Lo usano la lobby e TUTTI i giochi, su schermi da iPad in su (sul telefono resta il pannello di sempre, js/gm.js).
//  Il centro dei giochi e la lobby stanno in js/gm-giochi.js; qui ci sono la cornice e il Quiz di Fabio (`pannelloNuovo: true`).
//  Niente scorrimento: titolo e menù in alto, il gioco al centro, tempo e giocatori a destra (si chiudono),
//  in basso Annulla, Pausa, Classifica e il tasto giallo con la prossima cosa da fare.
//
//  Quiz di Fabio: i comandi sono quelli di sempre (ctx.setControls), qui si decide solo DOVE vanno:
//   - giallo senza ":" nell'id → tasto grande in basso (il primo)
//   - si / no / ok / sale / scende → i due tasti grandi      - con ":" nell'id, o `altra` → griglia
//   - tempo → riquadro del tempo   - annulla, classifica → in basso   - modo, scambio, file… → "Prepara la partita"
//   - tutto il resto → tasti piccoli
//  Campi in più di un comando: pid (faccia), nome, sotto. Secondo argomento di setControls = `vista`:
//   { testa, passi, fatti, ora, conta: [n, tot], carte: [{ c: id del comando, pid, sotto, on }], aperto }
// ============================================================
import { renderBust } from './avatar.js';
import { el, esc, sfx } from './ui.js';
import { smista, domandaGioco, centroGioco, centroLobby, piccolo } from './gm-giochi.js';

const LETTERE = 'ABCDEF';
const VOTO = ['si', 'no', 'ok', 'sale', 'scende'], PREPARA = ['modo', 'scambio', 'file', 'prova', 'dacapo', 'abito', 'cambia', 'esci'];
const schermo = matchMedia('(min-width: 740px) and (min-height: 560px)');

export function pannelloNuovo({ cmd, tocca, fmt, manda }) {
  let st = null, root = null, lato = true, menu = false, prepara = false, passo = Number(localStorage.getItem('caciara-gm-passo') || 1);
  const html = {};                          // ultimo disegno di ogni zona: si tocca il DOM solo se cambia (se no il dito perde il tasto)

  function crea() {
    root = el('<div class="gn"><header><div data-z="testa"></div><div class="gn-tasti"><span class="chip dark gn-st"></span><div class="gn-pv"><div><button class="ico-vol" data-vol="musica" aria-label="Volume musica"><em>🎵</em></button><button class="ico-vol" data-vol="emote" aria-label="Volume emote">🔔</button><span><input type="range" min="0" max="100" step="1" aria-label="Volume"><small></small></span></div></div><button class="chip dark" data-f="menu">☰ Menù</button><i class="cdot"></i></div></header><div class="gn-mezzo"><main><div data-z="alto"></div><div data-z="centro"></div></main><aside><div data-z="tempo"></div><div data-z="gente"></div></aside></div><footer data-z="piede"></footer><div data-z="menu"></div></div>');
    document.body.append(root);
    root.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-f]'); if (b && !b.disabled) b.dataset.f ? (!b.dataset.conf || confirm(b.dataset.conf)) && fai(b.dataset.f, b.dataset.v) : tocca(trova(b.dataset.a)); });
    pillola();
  }
  // ---------------- 🎵 🔔 pillola del volume: come quella del capo lobby (js/phone.js) ma in orizzontale ----------------
  // toccata un'icona l'altra si chiude ed esce il cursore; si richiude ritoccandola o toccando QUALSIASI altra cosa
  const VOLUMI = { musica: ['musica-vol', () => st.musicaVol ?? .35], emote: ['emote-vol', () => st.emoteVol ?? .5] };
  let aperto = null, mosso = 0;
  function pillola() {
    const p = root.querySelector('.gn-pv > div'), r = p.querySelector('input');
    let ultimo = 0;
    const apri = k => { aperto = k; mosso = 0; p.classList.toggle('slider', !!k); if (k) p.querySelectorAll('[data-vol]').forEach(b => b.classList.toggle('su', b.dataset.vol === k)); volumi(); };
    p.addEventListener('click', e => { const k = e.target.closest('[data-vol]')?.dataset.vol; if (k) { sfx.click(); apri(aperto ? null : k); } });
    document.addEventListener('pointerdown', e => { if (aperto && !p.contains(e.target)) apri(null); }, true);
    const invia = () => { if (aperto) manda(VOLUMI[aperto][0], r.value / 100); };
    r.addEventListener('input', () => { mosso = Date.now(); p.querySelector('.su')?.classList.toggle('zero', r.value === '0'); p.querySelector('small').textContent = r.value + '%'; if (mosso - ultimo > 120) { ultimo = mosso; invia(); } });
    r.addEventListener('change', invia);
  }
  function volumi() {
    if (Date.now() - mosso < 1500) return;   // mai mentre il dito ci è sopra
    const p = root.querySelector('.gn-pv');
    for (const [k, [, leggi]] of Object.entries(VOLUMI)) p.querySelector(`[data-vol="${k}"]`).classList.toggle('zero', !Math.round(leggi() * 100));
    if (aperto) { const v = Math.round(VOLUMI[aperto][1]() * 100); p.querySelector('input').value = v; p.querySelector('small').textContent = v + '%'; }
  }
  const metti = (z, h) => { 
    if (html[z] === h) return false;
    html[z] = h;
    const d = root.querySelector(`[data-z="${z}"]`), dove = [...d.querySelectorAll('[data-scorre]')].map(x => [x.dataset.scorre, x.scrollTop]);
    d.innerHTML = h;
    for (const [k, y] of dove) { const x = d.querySelector(`[data-scorre="${k}"]`); if (x) x.scrollTop = y; }   // le liste restano dov'erano
    return true;
  };
  const comandi = () => (st.game.controls || []).filter(x => x.id !== 'next');
  const trova = id => (st.game?.controls || []).find(x => x.id === id);

  function fai(f, v) {
    if (f === 'menu') { menu = !menu; sfx.click(); }
    else if (f === 'lato') { lato = !lato; sfx.click(); }
    else if (f === 'prepara') { prepara = !prepara; sfx.click(); }
    else if (f === 'passo') { passo = +v; localStorage.setItem('caciara-gm-passo', passo); sfx.click(); }
    else if (f === 'piu' || f === 'meno') return cmd('points', { pid: v, delta: f === 'piu' ? passo : -passo });
    else if (f === 'segna') {
      const p = st.players.find(x => x.id === v), n = p && prompt(`Punteggio di ${p.name}:`, p.score);
      if (n && !isNaN(Number(n))) cmd('setScore', { pid: v, value: Number(n) });
      return;
    }
    else if (f === 'timer') { const [action, sec] = v.split(' '); return cmd('timer', { action, sec: +sec || 10 }); }
    else if (f === 'vecchio') return document.querySelector(v).click();     // tema, aggiorna, codice, schermo intero
    else if (f === 'lobby') { if (!confirm('Tornare alla lobby? Il gioco finisce.')) return; menu = false; return cmd('lobby'); }
    else if (f === 'scegli') return cmd('select', { id: v });
    else if (f === 'spiega') return cmd('spiega');
    else if (f === 'spiega-vai') return cmd('spiega', { azione: 'vai', i: +v });
    else if (f === 'spiega-chiudi') return cmd('spiega', { azione: 'chiudi' });
    else if (f === 'avvia') return cmd('start', { id: v });
    else if (f === 'torneo') return cmd('torneo', { azione: v });
    else if (f === 'via-gioco') { const p = st.players.find(x => x.id === v); if (p && confirm(`Rimuovere ${p.name}?`)) cmd('kick', { pid: v }); return; }
    else return cmd(f);
    disegna();
  }

  // ---------------- pezzi ----------------
  const faccia = (pid, size) => { const p = st.players.find(x => x.id === pid); return p ? renderBust(p.avatar, { size, animato: false }) : '<i class="gn-vuoto">❓</i>'; };
  const nomeDi = pid => st.players.find(x => x.id === pid)?.name || '';
  const tasto = (x, cl = '') => `<button class="btn ${x.style || 'panna'} ${cl}" data-a="${esc(x.id)}"><span>${x.icon || ''} ${esc(x.breve || x.label)}</span></button>`;

  function domanda(q, conta) {
    if (!q && !conta) return '';
    const r = /^Risposta: ([\s\S]+)$/.exec(q?.titolo || '')?.[1], lungo = (q?.testo || '').length;
    return `<section class="gn-dom ${r ? 'con-r' : ''}"><div>
        ${r ? `<p class="${lungo > 150 ? 'lunga' : ''}">${esc(q.testo || '')}</p><h2 class="${r.length > 38 ? 'lunga' : ''}">${esc(r.toUpperCase())}</h2>` : `<h2 class="${lungo > 150 ? 'lungo' : lungo > 70 ? 'medio' : ''}">${esc(q?.testo || q?.titolo || '')}</h2>`}
        ${q?.nota ? `<small>💡 ${esc(q.nota)}</small>` : ''}</div>
      ${conta ? `<b class="gn-conta">${conta[0]}<i>di ${conta[1]}</i></b>` : r ? '<em>🙈 la vedi solo tu</em>' : ''}</section>`;
  }

  // griglia al centro: opzioni, risposte da toccare, indizi, carte dei giocatori
  function griglia(q, ctl, vista) {
    const g = ctl.filter(x => (x.id.includes(':') || x.id === 'altra') && !vista?.carte?.some?.(k => k.c === x.id));
    const pezzi = [];
    if (vista?.carte) pezzi.push(carte(vista.carte.map(k => ({ ...k, nome: nomeDi(k.pid), x: ctl.find(x => x.id === k.c) }))));
    const facce = g.filter(x => x.nome);
    if (facce.length) pezzi.push(carte(facce.map(x => ({ pid: x.pid, nome: x.nome, sotto: x.sotto, x, senza: x.id.startsWith('l:') || x.id === 'g:' }))));
    if (q?.risposte) {
      pezzi.push(`<section class="gn-gr due">${q.risposte.map((t, i) => { const x = g.find(k => k.id === 'o:' + i), su = x?.icon === '👉';
        return `<button class="btn ${su ? 'cielo' : 'panna'} gn-op ${i === q.corretta ? 'ok' : ''}" ${x ? `data-a="${x.id}"` : 'disabled'}><b>${LETTERE[i]}</b><span>${esc(t)}</span>${su ? '<i>👈 detta</i>' : i === q.corretta ? '<i>✓ giusta</i>' : ''}</button>`; }).join('')}</section>`);
    } else {
      const altri = g.filter(x => !x.nome), n = altri.length;
      // elenco della domanda e tasti insieme: "b:2" o "v:2" è il tasto della terza riga
      const righe = q?.elenco, uniti = righe && altri.some(x => /^[bv]:/.test(x.id));
      if (righe && (uniti || !n) && !vista?.aperto) pezzi.push(`<section class="gn-gr ${righe.length > 12 ? 'tre' : righe.length > 1 ? 'due' : ''}">${righe.map((r, i) => { const x = altri.find(k => k.id === 'b:' + i || k.id === 'v:' + i);
        return `<button class="btn ${r.ok ? 'menta' : 'panna'} gn-r" ${x ? `data-a="${x.id}"` : 'disabled'}><b>${x && x.id[0] === 'v' ? x.icon : i + 1}</b><span>${esc(r.t)}</span></button>`; }).join('')}</section>`);
      else {
        if (n) pezzi.push(`<section class="gn-gr ${n > 24 ? 'cinque' : n > 8 ? 'quattro' : n > 4 ? 'tre' : 'due'}">${[...altri.filter(x => x.id !== 'altra'), ...altri.filter(x => x.id === 'altra')].map(x =>
          `<button class="btn ${x.id === 'altra' ? 'cielo' : x.style === 'menta' ? 'menta' : 'panna'} gn-v" data-a="${esc(x.id)}"><span>${x.icon === '⬜' ? '' : x.icon + ' '}${esc(x.label)}</span></button>`).join('')}</section>`);
      }
    }
    return pezzi.join('');
  }
  const carte = l => `<section class="gn-gr carte ${l.length > 8 ? 'cinque' : l.length > 4 ? 'quattro' : l.length === 4 ? 'quattro' : l.length === 2 ? 'due' : 'tre'}">${l.map(k => `<button class="btn ${k.on || k.x?.style === 'giallo' && k.x.icon === '👉' ? 'giallo' : 'panna'} gn-c ${k.on ? 'on' : ''}" ${k.x ? `data-a="${esc(k.x.id)}"` : 'disabled'}>${k.senza ? `<i class="gn-vuoto">${k.x.icon}</i>` : faccia(k.pid, 56)}<span class="gn-cn"><b>${esc(k.nome)}</b>${k.sotto ? `<small>${esc(k.sotto)}</small>` : ''}</span></button>`).join('')}</section>`;

  // carte dei giocatori: con abbastanza altezza la faccia va sopra il nome, se no accanto
  function misura() {
    const c = root.querySelector('.carte'); if (!c) return;
    const righe = getComputedStyle(c).gridTemplateRows.split(' ').length;
    root.classList.toggle('alte', (c.clientHeight - 6 - 15 * (righe - 1)) / righe >= 146);
  }

  // le scritte dei tasti che non ci stanno si rimpiccioliscono (mai sotto i 12 px)
  function stringi() {
    for (const b of root.querySelectorAll('.gn-gr > .btn, .gn-pic > .btn, .gn-voto > .btn, .gn-giochi > button')) {
      const s = b.querySelector('span'); if (!s) continue;
      let px = parseFloat(getComputedStyle(b).fontSize);
      while (px > 12 && (s.offsetHeight > b.clientHeight - 2 || s.scrollWidth > s.clientWidth + 1 || b.scrollWidth > b.clientWidth + 1)) b.style.fontSize = --px + 'px';
    }
  }

  // ---------------- zone ----------------
  const rivincita = () => st.rivincita ? `<button class="btn giallo gn-riv" data-f="rivincita"><span>🔁 Rivincita · ${esc(st.rivincita.nome)}</span></button>` : '';

  // la lobby e i giochi senza regole loro
  function disegna() {
    const g = st.game, lobby = st.screen !== 'game';
    root.classList.toggle('stretto', !lato);
    root.classList.toggle('lobby', lobby);
    if (!lobby && (g.suo ?? g.nuovo)) return fabio();
    root.classList.remove('alte');
    root.querySelector('.gn-st').hidden = false; root.querySelector('.gn-st').textContent = 'Stanza ' + st.code;
    volumi();
    metti('testa', `<div class="logo mini">CACIARA</div><h1>${st.spiega ? (k => `${k.icona} ${esc(k.nome)}`)(st.games.find(x => x.id === st.spiega.id)) : lobby ? '' : `${g.icona} ${esc(g.nome)}`}</h1>`);
    let scegli = false;
    const s = lobby ? null : smista(g.controls || [], st.players), q = g?.question;
    if (lobby) {
      metti('alto', rivincita());
      if (metti('centro', centroLobby(st))) stringi();
    } else {
      const dom = domandaGioco(q), { corpo, piccoli } = centroGioco(q, s, faccia);
      scegli = corpo.includes('data-a=');
      const su = metti('alto', `${rivincita()}${g.info ? `<p class="gn-info">${esc(g.info)}</p>` : ''}${dom}`);
      const giu = metti('centro', `${corpo || (dom && s.voto.length ? '<span class="gn-buco"></span>' : `<div class="gn-tv"><b>📺</b>${st.overlay === 'podium' ? 'C\'è il podio sulla TV' : 'Guardate la TV'}</div>`)}
        ${piccoli.length ? `<section class="gn-pic ${piccoli.length > 4 ? 'tante' : ''}">${piccoli.map(piccolo).join('')}</section>` : ''}
        ${s.voto.length ? `<section class="gn-voto">${s.voto.map(x => tasto(x, s.voto.length > 2 || s.voto.some(k => k.label.length > 14) ? 'lungo' : '')).join('')}</section>` : ''}`);
      if (su || giu) { misura(); stringi(); }
    }
    riquadroTempo(null, !lobby && g.timerProprio);
    gente(lobby);

    const p = st.screen === 'title' ? { f: 'title', t: '✨ Apri la lobby sulla TV' } : st.paused ? { f: 'pause', t: '▶️ Riprendi' } : st.overlay === 'scores' ? { f: 'scores', t: '✕ Chiudi la classifica' }
      : st.waitingNext ? { f: 'next', t: s?.primo?.id === 'next' ? `${s.primo.icon} ${s.primo.label}` : '▶️ Avanti' }
      : st.spiega ? st.spiega.i < st.spiega.voci.length - 1 ? { f: 'spiega-vai', v: String(st.spiega.i + 1), t: 'Avanti ▶' } : { t: 'Ultima schermata' }
      : lobby ? (k => k ? { f: 'avvia', v: k.id, t: `▶️ Inizia ${k.nome}` } : { t: '👆 Scegli un gioco' })(st.games.find(x => x.id === st.selected))
      : s.primo ? { [s.primo.id === 'next' ? 'f' : 'a']: s.primo.id, t: `${s.primo.icon || ''} ${s.primo.label}` }
      : s.voto.length ? { t: '👆 Tocca com\'è andata' } : scegli ? { t: '👆 Tocca qui sopra' } : { f: 'next', t: '⏭️ Avanti', calmo: true };      // niente da fare adesso: Avanti c'è lo stesso (salta le attese)
    piede(p, lobby ? st.screen === 'title' ? '' : st.spiega ? `<button class="gn-b" data-f="spiega-vai" data-v="${st.spiega.i - 1}" ${st.spiega.i ? '' : 'disabled'}>◀ Indietro</button>`
      : `<button class="gn-b" data-f="slot">🎰 A caso</button>${st.games.find(x => x.id === st.selected)?.spiega ? `<button class="gn-b" data-f="spiega" ${st.overlay ? 'disabled' : ''}>🗣️ Spiega il gioco</button>` : ''}` : s.fine ? `<button class="gn-b gn-fine" data-a="end">${s.fine.icon} ${esc(s.fine.label.replace(/ (dal gioco|partita|gioco|quiz)$/, ''))}</button>` : '', lobby, null);
    disegnaMenu(!lobby);
  }

  function fabio() {
    const g = st.game, v = g.vista, q = g.question, ctl = comandi();
    const usati = new Set(), prendi = f => { const l = ctl.filter(x => !usati.has(x.id) && f(x)); l.forEach(x => usati.add(x.id)); return l; };
    const [tempo] = prendi(x => x.id === 'tempo'), [annulla] = prendi(x => x.id === 'annulla'), [classifica] = prendi(x => x.id === 'classifica');
    const [primo] = prendi(x => x.style === 'giallo' && !x.id.includes(':')).slice(0, 1);
    const voto = prendi(x => VOTO.includes(x.id)), prep = prendi(x => PREPARA.includes(x.id));
    const gr = prendi(x => x.id.includes(':') || x.id === 'altra'), piccoli = ctl.filter(x => !usati.has(x.id) || (x.style === 'giallo' && x !== primo && !gr.includes(x) && !voto.includes(x) && !prep.includes(x)));

    metti('testa', `<div class="logo mini">CACIARA</div><h1>${esc(v?.testa || g.nome)}</h1>${v?.passi ? `<div class="gn-passi">${v.passi.map(n => `<i class="${n === v.ora ? 'ora' : v.fatti?.includes(n) ? 'si' : ''}">${n}</i>`).join('')}</div>` : ''}`);
    const stanza = root.querySelector('.gn-st'); stanza.hidden = !!v?.passi; stanza.textContent = 'Stanza ' + st.code;
    volumi();

    const aperto = v?.aperto || prepara, info = g.info && !(v?.passi && q) && g.info !== v?.testa ? `<p class="gn-info">${esc(g.info)}</p>` : '';
    const corpo = griglia(q, gr, v), dom = domanda(q, v?.conta);
    metti('alto', `${rivincita()}${info}${dom}`);
    metti('centro', `${corpo || (dom ? '<span class="gn-buco"></span>' : `<div class="gn-tv"><b>${v?.aperto ? '📄' : '📺'}</b>${v?.aperto ? 'Carica le domande' : st.overlay === 'podium' ? 'C\'è il podio sulla TV' : 'Guardate la TV'}</div>`)}
      ${piccoli.length ? `<section class="gn-pic">${piccoli.map(x => tasto(x)).join('')}</section>` : ''}
      ${voto.length ? `<section class="gn-voto">${voto.map(x => tasto(x, x.id === 'no' && voto.length > 1 && x.label.length > 14 ? 'lungo' : x.label.length > 14 ? 'lungo' : '')).join('')}</section>` : ''}
      ${prep.length ? `<section class="gn-prep">${v?.aperto ? '' : `<button data-f="prepara"><span>⚙️ Prepara la partita</span><span>${aperto ? 'Chiudi ▴' : 'Apri ▾'}</span></button>`}${aperto ? `<div>${prep.map(x => tasto(x)).join('')}</div>` : ''}</section>` : ''}`);

    misura();

    riquadroTempo(tempo);
    gente();
    // in basso: il tasto giallo dice sempre la prossima cosa da fare
    const corre = st.timer.total > 0;
    piede(st.paused ? { f: 'pause', t: '▶️ Riprendi' } : st.overlay === 'scores' ? { f: 'scores', t: '✕ Chiudi la classifica' } : st.waitingNext ? { f: 'next', t: '▶️ Avanti' }
      : primo ? { a: primo.id, t: `${primo.icon || ''} ${primo.label}` } : tempo && !corre ? { a: 'tempo', t: `⏱️ ${tempo.label}` } : { t: voto.length ? '👆 Tocca com\'è andata' : gr.length || v?.aperto ? '👆 Tocca qui sopra' : '📺 Un attimo…' },
    `<button class="gn-b" ${annulla ? 'data-a="annulla"' : 'disabled'}>↩️ Annulla</button>`, false, classifica);
    disegnaMenu(true);
  }

  function riquadroTempo(tempo, via) {
    root.querySelector('[data-z="tempo"]').hidden = !!via;
    if (via) return;
    const t = st.timer, corre = t.total > 0;
    metti('tempo', `<b class="${corre && t.remaining <= 5 ? 'poco' : corre || tempo ? '' : 'fermo'}">${corre ? fmt(t.remaining) : tempo ? fmt(+/(\d+) s/.exec(tempo.label)?.[1] || 0) : '0:00'}</b>
      ${corre ? `<button class="btn ${t.running ? 'rosa' : 'menta'}" data-f="timer" data-v="${t.running ? 'pause' : 'resume'}"><span>${t.running ? '⏸ Ferma' : '▶ Riprendi'}</span></button><div><button class="btn cielo" data-f="timer" data-v="add 10">+10 s</button><button class="btn panna" data-f="timer" data-v="stop">✕ Azzera</button></div>`
        : `<button class="btn cielo" ${tempo ? 'data-a="tempo"' : 'data-f="timer" data-v="start 30"'}><span>⏱️ ${tempo ? 'Via' : '30 s'}</span></button><div>${[10, 20, 60, 90].map(n => `<button class="btn panna" data-f="timer" data-v="start ${n}">${n}s</button>`).join('')}</div>`}`);

  }

  function gente(lobby) {
    // giocatori: come nel pannello di sempre, con il pallino del collegamento
    const lista = [...st.players].sort((a, b) => b.score - a.score);
    metti('gente', `<div class="gn-gt"><div class="steps">${[1, 5, 10, 50, 100, 500].map(n => `<button class="${n === passo ? 'on' : ''}" data-f="passo" data-v="${n}">${n}</button>`).join('')}</div><button class="gn-b" data-f="lato" aria-label="Mostra o nascondi i giocatori">${lato ? '»' : '«'}</button></div>
      <div class="gn-gl">${lista.map(p => `<div class="prow ${p.connected ? '' : 'off'}"><span class="g-av">${faccia(p.id, 40)}${p.rete ? `<i class="rete r-${p.rete}"></i>` : ''}</span><span class="nm">${esc(p.name)}${!p.connected ? '<small>offline</small>' : p.rete === 'lento' ? '<small class="lento">connessione lenta</small>' : p.spett ? '<small>👀 spettatore</small>' : ''}</span>
        <button class="sc" data-f="segna" data-v="${p.id}">${p.score}</button><button class="pm minus" data-f="meno" data-v="${p.id}">−${passo}</button><button class="pm plus" data-f="piu" data-v="${p.id}">+${passo}</button>${lobby ? `<button class="kick" data-f="via-gioco" data-v="${p.id}" aria-label="Rimuovi">✕</button>` : ''}</div>`).join('') || '<p class="gn-nessuno">Nessuno ancora: fate inquadrare il QR sulla TV</p>'}</div>`);

  }

  function piede(p, primaCosa, lobby, classifica) {
    metti('piede', `${primaCosa}${lobby ? '' : `<button class="gn-b" data-f="pause">${st.paused ? '▶️ Riprendi' : '⏸️ Pausa'}</button>`}
      <button class="gn-b" ${classifica ? 'data-a="classifica"' : 'data-f="scores"'}>📊 Classifica</button><button class="btn ${p.calmo ? 'panna' : 'giallo'} gn-via" ${p.a ? `data-a="${esc(p.a)}"` : p.f ? `data-f="${p.f}" data-v="${esc(p.v || '')}"` : 'disabled'}><span>${esc(p.t)}</span></button>`);
  }

  function disegnaMenu(inGioco) {
    metti('menu', !menu ? '' : `<button class="gn-velo" data-f="menu" aria-label="Chiudi il menù"></button><section class="gn-menu"><h2>Menù</h2><button class="gn-b" data-f="menu">✕ Chiudi</button>
      <button class="gn-b" data-f="vecchio" data-v="#g-tema">🎨 Tema: ${esc(st.tema || 'notte')}</button>
      <button class="gn-b" data-f="vecchio" data-v="#g-agg">🔄 Aggiorna</button><button class="gn-b" data-f="vecchio" data-v="#g-cod">🔑 Codice ${esc(st.code)}</button>
      <button class="gn-b" data-f="vecchio" data-v="#g-fs">⛶ Schermo intero</button>${inGioco ? '<button class="btn corallo" data-f="lobby"><span>🏠 Torna alla lobby</span></button>' : ''}</section>`);
  }

  /** true se questo stato lo disegna il pannello nuovo */
  return stato => {
    st = stato;
    const si = schermo.matches;
    if (si && !root) crea();
    document.body.classList.toggle('nuovo', si);
    if (si) disegna();
    return si;
  };
}
