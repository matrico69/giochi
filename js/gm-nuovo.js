// ============================================================
//  gm-nuovo.js — pannello del game master "tutto in una schermata" (dicembre 2026)
//  Lo usano i giochi con `pannelloNuovo: true` (per ora solo il Quiz di Fabio), su schermi da iPad in su.
//  Niente scorrimento: titolo e menù in alto, il gioco al centro, tempo e giocatori a destra (si chiudono),
//  in basso Annulla, Pausa, Classifica e il tasto giallo con la prossima cosa da fare.
//
//  I comandi sono quelli di sempre (ctx.setControls): qui si decide solo DOVE vanno:
//   - giallo senza ":" nell'id → tasto grande in basso (il primo)
//   - si / no / ok / sale / scende → i due tasti grandi      - con ":" nell'id, o `altra` → griglia
//   - tempo → riquadro del tempo   - annulla, classifica → in basso   - modo, scambio, file… → "Prepara la partita"
//   - tutto il resto → tasti piccoli
//  Campi in più di un comando: pid (faccia), nome, sotto. Secondo argomento di setControls = `vista`:
//   { testa, passi, fatti, ora, conta: [n, tot], carte: [{ c: id del comando, pid, sotto, on }], aperto }
// ============================================================
import { renderBust } from './avatar.js';
import { el, esc, sfx } from './ui.js';

const LETTERE = 'ABCDEF';
const VOTO = ['si', 'no', 'ok', 'sale', 'scende'], PREPARA = ['modo', 'scambio', 'file', 'prova', 'dacapo', 'abito', 'cambia', 'esci'];
const schermo = matchMedia('(min-width: 740px) and (min-height: 560px)');

export function pannelloNuovo({ cmd, tocca, fmt }) {
  let st = null, root = null, lato = true, scelto = null, menu = false, prepara = false, principale = null;
  const html = {};                          // ultimo disegno di ogni zona: si tocca il DOM solo se cambia (se no il dito perde il tasto)

  function crea() {
    root = el('<div class="gn"><header data-z="testa"></header><div class="gn-mezzo"><main data-z="centro"></main><aside><div data-z="tempo"></div><div data-z="gente"></div></aside></div><footer data-z="piede"></footer><div data-z="menu"></div></div>');
    document.body.append(root);
    root.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-f]'); if (b && !b.disabled) b.dataset.f ? fai(b.dataset.f, b.dataset.v) : tocca(trova(b.dataset.a)); });
    root.addEventListener('input', e => { if (e.target.type === 'range') { const v = document.querySelector('#g-musica'); v.value = e.target.value; v.dispatchEvent(new Event(e.type)); } });
  }
  const metti = (z, h) => { if (html[z] !== h) { html[z] = h; root.querySelector(`[data-z="${z}"]`).innerHTML = h; } };
  const comandi = () => (st.game.controls || []).filter(x => x.id !== 'next');
  const trova = id => comandi().find(x => x.id === id);

  function fai(f, v) {
    if (f === 'menu') { menu = !menu; sfx.click(); }
    else if (f === 'lato') { lato = !lato; scelto = null; sfx.click(); }
    else if (f === 'prepara') { prepara = !prepara; sfx.click(); }
    else if (f === 'gente') { scelto = scelto === v ? null : v; lato = true; sfx.click(); }
    else if (f === 'punti') return cmd('points', { pid: scelto, delta: +v });
    else if (f === 'timer') { const [action, sec] = v.split(' '); return cmd('timer', { action, sec: +sec || 10 }); }
    else if (f === 'vecchio') return document.querySelector(v).click();     // emote, tema, aggiorna, codice, schermo intero
    else if (f === 'lobby') { if (!confirm('Tornare alla lobby? Il gioco finisce.')) return; menu = false; return cmd('lobby'); }
    else return cmd(f);
    disegna();
  }

  // ---------------- pezzi ----------------
  const faccia = (pid, size) => { const p = st.players.find(x => x.id === pid); return p ? renderBust(p.avatar, { size, animato: false }) : '<i class="gn-vuoto">❓</i>'; };
  const nomeDi = pid => st.players.find(x => x.id === pid)?.name || '';
  const tasto = (x, cl = '') => `<button class="gn-t ${cl} ${x.style || ''}" data-a="${esc(x.id)}"><span>${x.icon || ''} ${esc(x.label)}</span></button>`;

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
        return `<button class="gn-op ${i === q.corretta ? 'ok' : ''} ${su ? 'su' : ''}" ${x ? `data-a="${x.id}"` : 'disabled'}><b>${LETTERE[i]}</b><span>${esc(t)}</span>${su ? '<i>👈 detta</i>' : i === q.corretta ? '<i>✓ giusta</i>' : ''}</button>`; }).join('')}</section>`);
    } else {
      const altri = g.filter(x => !x.nome), n = altri.length;
      // elenco della domanda e tasti insieme: "b:2" o "v:2" è il tasto della terza riga
      const righe = q?.elenco, uniti = righe && altri.some(x => /^[bv]:/.test(x.id));
      if (righe && (uniti || !n) && !vista?.aperto) pezzi.push(`<section class="gn-gr ${righe.length > 12 ? 'tre' : righe.length > 1 ? 'due' : ''}">${righe.map((r, i) => { const x = altri.find(k => k.id === 'b:' + i || k.id === 'v:' + i);
        return `<button class="gn-r ${r.ok ? 'si' : ''}" ${x ? `data-a="${x.id}"` : 'disabled'}><b>${x && x.id[0] === 'v' ? x.icon : i + 1}</b><span>${esc(r.t)}</span></button>`; }).join('')}</section>`);
      else {
        if (righe) pezzi.push(`<section class="gn-avvisi">${righe.map(r => `<p>⚠️ ${esc(r.t)}</p>`).join('')}</section>`);
        if (n) pezzi.push(`<section class="gn-gr ${n > 24 ? 'cinque' : n > 8 ? 'quattro' : n > 4 ? 'tre' : 'due'}">${[...altri.filter(x => x.id !== 'altra'), ...altri.filter(x => x.id === 'altra')].map(x =>
          `<button class="gn-v ${x.style === 'menta' ? 'si' : ''} ${x.id === 'altra' ? 'altra' : ''}" data-a="${esc(x.id)}"><span>${x.icon === '⬜' ? '' : x.icon + ' '}${esc(x.label)}</span></button>`).join('')}</section>`);
      }
    }
    return pezzi.join('');
  }
  const carte = l => `<section class="gn-gr carte ${l.length > 8 ? 'cinque' : l.length > 4 ? 'quattro' : l.length === 4 ? 'quattro' : l.length === 2 ? 'due' : 'tre'}">${l.map(k => `<button class="gn-c ${k.on ? 'on' : ''}" ${k.x ? `data-a="${esc(k.x.id)}"` : 'disabled'}>${k.senza ? `<i class="gn-vuoto">${k.x.icon}</i>` : faccia(k.pid, 84)}<b>${esc(k.nome)}</b>${k.sotto ? `<small>${esc(k.sotto)}</small>` : ''}</button>`).join('')}</section>`;

  // ---------------- zone ----------------
  function disegna() {
    const g = st.game, v = g.vista, q = g.question, ctl = comandi();
    const usati = new Set(), prendi = f => { const l = ctl.filter(x => !usati.has(x.id) && f(x)); l.forEach(x => usati.add(x.id)); return l; };
    const [tempo] = prendi(x => x.id === 'tempo'), [annulla] = prendi(x => x.id === 'annulla'), [classifica] = prendi(x => x.id === 'classifica');
    const [primo] = prendi(x => x.style === 'giallo' && !x.id.includes(':')).slice(0, 1);
    const voto = prendi(x => VOTO.includes(x.id)), prep = prendi(x => PREPARA.includes(x.id));
    const gr = prendi(x => x.id.includes(':') || x.id === 'altra'), piccoli = ctl.filter(x => !usati.has(x.id) || (x.style === 'giallo' && x !== primo && !gr.includes(x) && !voto.includes(x) && !prep.includes(x)));
    root.classList.toggle('stretto', !lato);

    metti('testa', `<h1>${esc(v?.testa || `${g.icona} ${g.nome}`)}</h1>${v?.passi ? `<div class="gn-passi">${v.passi.map(n => `<i class="${n === v.ora ? 'ora' : v.fatti?.includes(n) ? 'si' : ''}">${n}</i>`).join('')}</div>` : ''}
      <span class="gn-buco"></span><button class="gn-b" data-f="menu">☰ Menù</button>`);

    const aperto = v?.aperto || prepara, info = g.info && !(v?.passi && q) && g.info !== v?.testa ? `<p class="gn-info">${esc(g.info)}</p>` : '';
    const corpo = griglia(q, gr, v), dom = v?.aperto && q ? `<section class="gn-dom"><div><h2 class="medio">${esc(q.testo)}</h2></div></section>` : domanda(q, v?.conta);
    metti('centro', `${st.rivincita ? `<button class="gn-t giallo gn-riv" data-f="rivincita"><span>🔁 Rivincita · ${esc(st.rivincita.nome)}</span></button>` : ''}${info}${dom}
      ${corpo || (dom ? '<span class="gn-buco"></span>' : `<div class="gn-tv"><b>📺</b>${st.overlay === 'podium' ? 'C\'è il podio sulla TV' : 'Guardate la TV'}</div>`)}
      ${piccoli.length ? `<section class="gn-pic">${piccoli.map(x => tasto(x)).join('')}</section>` : ''}
      ${voto.length ? `<section class="gn-voto">${voto.map(x => tasto(x, x.id === 'no' && voto.length > 1 && x.label.length > 14 ? 'lungo' : x.label.length > 14 ? 'lungo' : '')).join('')}</section>` : ''}
      ${prep.length ? `<section class="gn-prep">${v?.aperto ? '' : `<button data-f="prepara"><span>⚙️ Prepara la partita</span><span>${aperto ? 'Chiudi ▴' : 'Apri ▾'}</span></button>`}${aperto ? `<div>${prep.map(x => tasto(x)).join('')}</div>` : ''}</section>` : ''}`);

    // tempo
    const t = st.timer, corre = t.total > 0;
    metti('tempo', `<b class="${corre && t.remaining <= 5 ? 'poco' : ''}">${corre ? fmt(t.remaining) : tempo ? fmt(+/(\d+) s/.exec(tempo.label)?.[1] || 0) : '–:––'}</b>
      ${corre ? `<button class="gn-t cielo" data-f="timer" data-v="${t.running ? 'pause' : 'resume'}"><span>${t.running ? '✋ Stop' : '▶️ Riprendi'}</span></button><button class="gn-b p" data-f="timer" data-v="add 10">+10 s</button><button class="gn-b p" data-f="timer" data-v="stop">✕ Azzera</button>`
        : `<button class="gn-t cielo" ${tempo ? 'data-a="tempo"' : 'data-f="timer" data-v="start 30"'}><span>⏱️ ${tempo ? 'Via' : '30 s'}</span></button><button class="gn-b p" data-f="timer" data-v="start 60">60 s</button><button class="gn-b p" data-f="timer" data-v="start 90">90 s</button>`}`);

    // giocatori
    if (scelto && !st.players.some(p => p.id === scelto)) scelto = null;
    metti('gente', `<div class="gn-gt">${scelto ? `${[-5, -1, 1, 5].map(n => `<button class="${n > 0 ? 'piu' : 'meno'}" data-f="punti" data-v="${n}">${n > 0 ? '+' + n : '−' + -n}</button>`).join('')}<button data-f="gente" data-v="${scelto}" aria-label="Chiudi">✕</button>`
        : `<span>Tocca un nome per i punti</span><button data-f="lato" aria-label="Mostra o nascondi i giocatori">${lato ? '»' : '«'}</button>`}</div>
      <div class="gn-gl">${st.players.map(p => `<button class="${p.id === scelto ? 'su' : ''} ${p.connected ? '' : 'via'}" data-f="gente" data-v="${p.id}">${faccia(p.id, 38)}<span>${esc(p.name)}${p.connected ? '' : ' 💤'}</span><b>${p.score}</b></button>`).join('')}</div>`);

    // in basso: il tasto giallo dice sempre la prossima cosa da fare
    const p = st.paused ? { f: 'pause', t: '▶️ Riprendi' } : st.overlay === 'scores' ? { f: 'scores', t: '✕ Chiudi la classifica' } : st.waitingNext ? { f: 'next', t: '▶️ Avanti' }
      : primo ? { a: primo.id, t: `${primo.icon || ''} ${primo.label}` } : tempo && !corre ? { a: 'tempo', t: `⏱️ ${tempo.label}` } : { t: voto.length ? '👆 Tocca com\'è andata' : gr.length ? '👆 Tocca qui sopra' : '📺 Un attimo…' };
    metti('piede', `<button class="gn-b" ${annulla ? 'data-a="annulla"' : 'disabled'}>↩️ Annulla</button><button class="gn-b" data-f="pause">${st.paused ? '▶️ Riprendi' : '⏸️ Pausa'}</button>
      <button class="gn-b" ${classifica ? 'data-a="classifica"' : 'data-f="scores"'}>📊 Classifica</button><button class="gn-t giallo gn-via" ${p.a ? `data-a="${esc(p.a)}"` : p.f ? `data-f="${p.f}"` : 'disabled'}><span>${esc(p.t)}</span></button>`);

    metti('menu', !menu ? '' : `<button class="gn-velo" data-f="menu" aria-label="Chiudi il menù"></button><section class="gn-menu"><h2>Menù</h2><button class="gn-b" data-f="menu">✕ Chiudi</button>
      <label>🎵 Musica <input type="range" min="0" max="100" value="${document.querySelector('#g-musica').value}"></label>
      <button class="gn-b" data-f="vecchio" data-v="#g-emote">${st.emoteMute ? '🔇 Emote mute' : '🔊 Emote accese'}</button><button class="gn-b" data-f="vecchio" data-v="#g-tema">🎨 Tema: ${esc(st.tema || 'notte')}</button>
      <button class="gn-b" data-f="vecchio" data-v="#g-agg">🔄 Aggiorna</button><button class="gn-b" data-f="vecchio" data-v="#g-cod">🔑 Codice ${esc(st.code)}</button>
      <button class="gn-b" data-f="vecchio" data-v="#g-fs">⛶ Schermo intero</button><button class="gn-t corallo" data-f="lobby"><span>🏠 Torna alla lobby</span></button></section>`);
  }

  /** true se questo stato lo disegna il pannello nuovo */
  return stato => {
    st = stato;
    const si = st.screen === 'game' && !!st.game?.nuovo && schermo.matches;
    if (si && !root) crea();
    document.body.classList.toggle('nuovo', si);
    if (si) disegna(); else { menu = false; scelto = null; }
    return si;
  };
}
