// ============================================================
//  gm.js — pannello del game master (iPad)
// ============================================================
import { adattaAuto } from './adatta.js';
adattaAuto();
import { joinRoom } from './net.js';
import { renderBust } from './avatar.js';
import { scansionaQR, leggiCodice, puoScansionare } from './scanner.js';
import { avvisaAggiornamenti } from './avviso.js';
import { pannelloNuovo } from './gm-nuovo.js';
import { $, $$, el, esc, sfx, audio, vibrate, keepAwake, toast, bottoneSchermoIntero, ricaricaTutto, preparaFoto } from './ui.js';

const params = new URLSearchParams(location.search);
let code = (params.get('c') || '').toUpperCase();
let pin = params.get('pin') || '';
let room = null, st = null, step = Number(localStorage.getItem('caciara-gm-passo') || 1), ok = false;

const screen = id => $$('.gscreen').forEach(s => s.classList.toggle('hidden', s.id !== id));
addEventListener('pointerdown', () => { audio.unlock(); window.__wantAwake = true; keepAwake(); }, { once: true });

function login(msg) {
  screen('g-login');
  $('#in-code').value = code; $('#in-pin').value = pin;
  $('#err').textContent = msg || '';
  $('#b-login').onclick = () => {
    code = $('#in-code').value.trim().toUpperCase(); pin = $('#in-pin').value.trim();
    if (code.length !== 4 || pin.length !== 4) return ($('#err').textContent = 'Servono 4 lettere e 4 cifre');
    history.replaceState(null, '', `?c=${code}&pin=${pin}${params.has('local') ? '&local=1' : ''}`);
    connect();
  };
  $('#b-scan').hidden = !puoScansionare();
  $('#b-scan').onclick = async () => {
    const t = await scansionaQR({ titolo: 'Inquadra il QR del game master sulla TV' });
    if (t === null) return;
    const l = leggiCodice(t);
    if (!l.code) return ($('#err').textContent = 'Quel QR non è di CACIARA');
    $('#in-code').value = l.code;
    if (l.pin) { $('#in-pin').value = l.pin; $('#b-login').click(); }
    else $('#err').textContent = 'Codice letto: ora scrivi il PIN (o inquadra il QR del game master)';
  };
}

function connect() {
  $('#err').textContent = 'Mi collego…';
  room?.close();
  room = joinRoom(code, {
    onOpen: () => room.send({ t: 'gm-hello', pin }),
    onClose: () => $('#g-dot')?.classList.add('off'),
    onMessage: m => {
      if (m.t === 'gm-ok') { ok = true; screen('g-panel'); $('#g-dot').classList.remove('off'); sfx.join(); }
      else if (m.t === 'gm-bad') { ok = false; room.close(); login('PIN sbagliato'); }
      else if (m.t === 'gm-state') { st = m.state; draw(); }
      else if (m.t === 'gm-file-ok') fileOk?.(m);
      else if (m.t === 'aggiorna') ricaricaTutto();
      else if (m.t === 'trasloco') {
        const u = new URL(location.href); u.searchParams.set('c', m.code); if (pin) u.searchParams.set('pin', pin);
        toast(`🔑 Nuovo codice stanza: ${m.code}`, 2000);
        setTimeout(() => location.replace(u.href), 600);
      }
    },
  });
}

const cmd = (c, extra = {}) => { vibrate(15); sfx.click(); room?.send({ t: 'gm', cmd: c, ...extra }); };
// 📂 manda file alla TV a pezzi: il prossimo parte quando la TV conferma il precedente (regge anche la rete lenta)
let fileOk = null, inviando = false;
async function mandaFile(files) {
  if (inviando || !files.length) return;
  if (files.reduce((s, f) => s + f.size, 0) > 80e6) return toast('⚠️ Troppo pesanti: massimo 80 MB in tutto', 4000);
  inviando = true;
  const invio = Date.now(), nomi = files.map(f => f.name), PEZZO = 180000;
  const lista = files.flatMap((f, n) => Array.from({ length: Math.max(1, Math.ceil(f.size / PEZZO)) }, (_, i) => ({ f: n, i })));
  try {
    for (const [k, p] of lista.entries()) {
      const b = new Uint8Array(await files[p.f].slice(p.i * PEZZO, (p.i + 1) * PEZZO).arrayBuffer());
      let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
      const msg = { t: 'gm', cmd: 'file', invio, nomi, ...p, k, dati: btoa(s), ultimo: k === lista.length - 1 };
      let ok = false;
      for (let giro = 0; giro < 5 && !ok; giro++) ok = await new Promise(si => {
        const t = setTimeout(() => si(false), 8000);
        fileOk = m => { if (m.invio === invio && m.k === k) { clearTimeout(t); si(true); } };
        room?.send(msg);
      });
      if (!ok) throw new Error('la TV non risponde');
      if (k % 8 === 0) toast(`📂 Invio alla TV… ${Math.round((k + 1) / lista.length * 100)}%`, 1500);
    }
    toast('✅ Inviati alla TV', 2000);
  } catch (e) { toast(`⚠️ Invio non riuscito: ${e.message === 'la TV non risponde' ? e.message : 'file non leggibile, scaricalo di nuovo'}`, 5000); }
  inviando = false; fileOk = null;
}
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ------------------------------------------------------------
function draw() {
  if (!st) return;
  $('#g-room').textContent = 'Stanza ' + st.code;
  if (st.tema) document.documentElement.dataset.tema = st.tema;
  $('#g-tema').textContent = '🎨 ' + (st.tema || 'notte');
  $('#g-emote').textContent = st.emoteMute ? '🔇 Audio emote spento' : '🔊 Audio emote';
  $('#g-emote').classList.toggle('muto', !!st.emoteMute);
  // volume musica: non lo sovrascrivo mentre il dito ci è sopra
  if (typeof st.musicaVol === 'number' && !musicaTocco) $('#g-musica').value = Math.round(st.musicaVol * 100);
  $('#g-screen').textContent = { title: '✨ Titolo', lobby: '🏠 Lobby', game: `${st.game?.icona || '🎮'} ${st.game?.nome || 'In gioco'}` }[st.screen] + (st.paused ? ' · ⏸ pausa' : '');
  if (nuovo(st) || musicaTocco) return;   // mentre si muove il volume non si ridisegna niente
  drawCmd(); drawScreen(); drawGame(); drawTimer(); drawPlayers();
}

// barra fissa in basso: i comandi che si usano di più, a portata di pollice
function drawCmd() {
  const c = $('#c-cmd');
  const inGame = st.screen === 'game';
  if (st.screen === 'title') {
    c.innerHTML = `<button class="btn big lilla wide" data-c="title">✨ Apri la lobby sulla TV</button>`;
  } else {
    c.innerHTML = `
      <button class="dk" data-c="lobby" ${st.screen === 'lobby' ? 'disabled' : ''}><span>🏠</span>Lobby</button>
      <button class="dk ${st.paused ? 'on' : ''}" data-c="pause" ${inGame ? '' : 'disabled'}><span>${st.paused ? '▶️' : '⏸️'}</span>${st.paused ? 'Riprendi' : 'Pausa'}</button>
      <button class="dk ${st.overlay === 'scores' ? 'on' : ''}" data-c="scores"><span>🏆</span>Classifica</button>
      <button class="btn menta next ${st.waitingNext ? 'glow' : ''}" data-c="next" ${inGame || st.waitingNext ? '' : 'disabled'}>Avanti ▶</button>`;
  }
  c.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
    if (b.dataset.c === 'lobby' && st.screen === 'game' && !confirm('Tornare alla lobby? Il gioco finisce.')) return;
    cmd(b.dataset.c);
  });
}

// cosa c'è sullo schermo: domanda e risposte (la giusta solo qui)
function drawScreen() {
  const c = $('#c-screen');
  const q = st.game?.question;
  if (st.screen !== 'game' || !q) { c.classList.add('hidden'); return; }
  c.classList.remove('hidden');
  const L = ['A', 'B', 'C', 'D', 'E', 'F'];
  c.innerHTML = `<div class="qhead"><h3>${esc(q.titolo || 'Domanda ' + (q.numero || ''))}</h3><span class="chip dark">solo tu vedi la risposta</span></div>
    <p class="qtext">${esc(q.testo || '')}</p>
    ${q.risposte?.length ? `<div class="qans">${q.risposte.map((r, i) => `<div class="qa a${i} ${i === q.corretta ? 'ok' : ''}"><b>${L[i]}</b><span>${esc(r)}</span>${i === q.corretta ? '<i>✓</i>' : ''}</div>`).join('')}</div>` : ''}
    ${q.griglia?.length ? `<div class="qgrid">${q.griglia.map(x => `<span class="g-${esc(x.c)} ${x.ok ? 'ok' : ''}">${x.c === 'x' ? '💀 ' : ''}${esc(x.t)}</span>`).join('')}</div>` : ''}
    ${q.elenco?.length ? `<ol class="qlist">${q.elenco.map(x => `<li class="${x.ok ? 'ok' : ''}">${esc(x.t)}</li>`).join('')}</ol>` : ''}
    ${q.vietate?.length ? `<div class="qviet">${q.vietate.map(v => `<span>⛔ ${esc(v)}</span>`).join('')}</div>` : ''}
    ${q.nota ? `<p class="qnote">💡 ${esc(q.nota)}</p>` : ''}
    ${q.prossima ? `<p class="qnext">Prossima: ${esc(q.prossima)}</p>` : ''}`;
}

// un comando del gioco: foto, file, testo da scrivere o tocco semplice
function tocca(x) {
  if (x.id === 'end' && !confirm('Terminare il gioco?')) return;
  if (x.foto) {                         // il gioco accetta foto (es. Che Meme?)
    const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true });
    inp.onchange = async () => {
      const files = [...inp.files].slice(0, 20);
      for (const [i, f] of files.entries()) {
        toast(`📷 Invio foto ${i + 1}/${files.length}…`, 1500);
        try { const ft = await preparaFoto(f); cmd('foto', { id: x.id, ...ft }); } catch (e) { toast('Foto non valida'); }
      }
    };
    inp.click();
    return;
  }
  if (x.file) {                         // il gioco accetta file qualsiasi (es. il foglio del quiz)
    const inp = Object.assign(document.createElement('input'), { type: 'file', multiple: true, hidden: true });
    inp.onchange = () => { mandaFile([...inp.files]); inp.remove(); };
    inp.oncancel = () => inp.remove();
    document.body.append(inp); inp.click();   // fuori dalla pagina Safari può dimenticarselo
    return;
  }
  if (x.chiedi) {                       // il gioco chiede un testo (es. nome squadra)
    const v = prompt(x.chiedi, x.valore || '');
    if (v === null) return;
    return cmd('action', { id: x.id, valore: v });
  }
  cmd('action', { id: x.id });
}

function drawGame() {
  const c = $('#c-game');
  if (st.screen === 'game' && st.game) {
    const g = st.game;
    const ctl = (g.controls || []).filter(x => x.id !== 'next');
    c.innerHTML = `${st.rivincita ? `<button class="btn big giallo" id="b-riv" style="width:100%;margin-bottom:10px">🔁 Rivincita · ${st.rivincita.icona} ${esc(st.rivincita.nome)}</button>` : ''}<h3>${g.icona} ${esc(g.nome)}</h3>
      ${g.info ? `<p class="info">${esc(g.info)}</p>` : ''}
      <div class="ctl-grid ${ctl.length > 14 ? 'tanti' : ''}">${ctl.map(x => `<button class="btn ${x.style || 'panna'} ${x.img ? 'con-img' : ''}" data-a="${esc(x.id)}">${x.img ? `<img class="ctl-img" src="${esc(x.img)}" alt="">` : (x.icon || '')} ${esc(x.label)}</button>`).join('') || '<p class="muted">Usa “Avanti” per proseguire</p>'}</div>`;
    if ($('#b-riv')) $('#b-riv').onclick = () => cmd('rivincita');
    c.querySelectorAll('[data-a]').forEach(b => b.onclick = () => tocca(ctl.find(k => k.id === b.dataset.a)));
  } else {
    c.innerHTML = `<h3>Scegli il gioco</h3>
      <div class="games">${st.games.map(g => `<button class="gbtn ${st.selected === g.id ? 'sel' : ''}" data-g="${g.id}" style="--gc:${g.colore}"><span>${g.icona}</span><div>${esc(g.nome)}<small>${g.collegamento ? '📱 con telefoni' : '📺 solo TV'}</small></div></button>`).join('')}</div>
      ${st.vetrina ? '<button class="btn panna" id="b-griglia" style="width:100%;margin-top:12px">▦ Tutti i giochi sulla TV</button>' : ''}
      <div class="tr-row" style="margin-top:12px"><button class="btn giallo" id="b-slot">🎰 Gioco a caso</button><button class="btn panna" id="b-fotor">📸 Foto</button><button class="btn panna" id="b-wrapped">🎁 Wrapped</button></div>
      <button class="btn big menta" id="b-gstart" ${st.selected && st.screen === 'lobby' ? '' : 'disabled'} style="width:100%;margin-top:12px">▶ Inizia</button>
      ${st.rivincita ? `<button class="btn big giallo" id="b-riv" style="width:100%;margin-top:10px">🔁 Rivincita · ${st.rivincita.icona} ${esc(st.rivincita.nome)}</button>` : ''}
      ${(st.strumenti || []).map(s => `<button class="btn big lilla" data-str="${s.id}" ${s.ok ? '' : 'disabled'} style="width:100%;margin-top:10px">${s.icona} ${esc(s.nome)}</button>`).join('')}
      <div class="torneo-box ${st.torneo ? 'on' : ''}">${st.torneo ? `
        <div class="tr-h"><b>🏆 Torneo in corso</b><span>${st.torneo.partite.length} ${st.torneo.partite.length === 1 ? 'partita' : 'partite'}</span></div>
        ${st.torneo.partite.length ? `<p class="tr-p">${st.torneo.partite.map(esc).join(' · ')}</p>` : '<p class="tr-p">Le partite che giocate ora si sommano</p>'}
        <ol class="tr-cl">${st.torneo.classifica.slice(0, 5).map(r => `<li><span>${esc(r.name)}</span><b>${r.punti}</b></li>`).join('')}</ol>
        <div class="tr-row"><button class="btn cielo" data-tr="classifica">📊 Classifica sulla TV</button><button class="btn corallo" data-tr="chiudi">🏁 Chiudi e premia</button></div>`
      : `<button class="btn giallo" data-tr="inizia" style="width:100%">🏆 Modalità torneo</button><p class="tr-p">Somma più partite in un'unica classifica: la chiudi tu quando volete.</p>`}</div>`;
    c.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => {
      if (b.dataset.tr === 'chiudi' && !confirm('Chiudere il torneo e mostrare il podio finale?')) return;
      cmd('torneo', { azione: b.dataset.tr });
    });
    c.querySelectorAll('[data-g]').forEach(b => b.onclick = () => cmd('select', { id: b.dataset.g }));
    c.querySelectorAll('[data-str]').forEach(b => b.onclick = () => cmd('start', { id: b.dataset.str }));
    $('#b-gstart').onclick = () => cmd('start', { id: st.selected });
    if ($('#b-riv')) $('#b-riv').onclick = () => cmd('rivincita');
    if ($('#b-griglia')) $('#b-griglia').onclick = () => cmd('griglia');
    $('#b-slot').onclick = () => cmd('slot');
    $('#b-fotor').onclick = () => cmd('foto-ricordo');
    $('#b-wrapped').onclick = () => { if (confirm('Chiudere la serata e mostrare la CACIARA Wrapped sulla TV?')) cmd('wrapped'); };
  }
}

function drawTimer() {
  const c = $('#c-timer');
  // i giochi con cronometri propri (es. Passaparola) li gestiscono dai loro comandi
  c.classList.toggle('hidden', !!(st.screen === 'game' && st.game?.timerProprio));
  if (st.screen === 'game' && st.game?.timerProprio) return;
  const t = st.timer;
  const pct = t.total ? (t.remaining / t.total) * 100 : 0;
  c.innerHTML = `<h3>Cronometro</h3>
    <div class="tbig ${t.remaining <= 5 && t.total ? 'low' : ''}">${t.total ? fmt(t.remaining) : '–:––'}</div>
    <div class="tbar"><i style="width:${pct}%"></i></div>
    <div class="trow">${[10, 20, 30, 60, 90].map(s => `<button class="btn panna sm" data-s="${s}">${s}s</button>`).join('')}</div>
    <div class="trow">
      ${t.total ? (t.running ? '<button class="btn rosa sm" data-t="pause">⏸ Ferma</button>' : '<button class="btn menta sm" data-t="resume">▶ Riprendi</button>') : ''}
      ${t.total ? '<button class="btn cielo sm" data-t="add">+10s</button><button class="btn ghost sm" data-t="stop">✕ Azzera</button>' : '<span class="muted">Tocca un tempo per farlo partire</span>'}
    </div>`;
  c.querySelectorAll('[data-s]').forEach(b => b.onclick = () => cmd('timer', { action: 'start', sec: Number(b.dataset.s) }));
  c.querySelectorAll('[data-t]').forEach(b => b.onclick = () => cmd('timer', { action: b.dataset.t, sec: 10 }));
}

function drawPlayers() {
  const c = $('#c-players');
  const list = [...st.players].sort((a, b) => b.score - a.score);
  c.innerHTML = `<div class="ph"><h3>Giocatori <span class="muted">${list.length}</span></h3>
      <div class="steps">${[1, 5, 10, 50, 100, 500].map(s => `<button class="${s === step ? 'on' : ''}" data-step="${s}">${s}</button>`).join('')}</div></div>
    <div class="plist">${list.length ? list.map((p, i) => `
      <div class="prow ${p.connected ? '' : 'off'}">
        <span class="pos">${i + 1}</span>
        <span class="g-av">${renderBust(p.avatar, { size: 52, animato: false })}${p.rete ? `<i class="rete r-${p.rete}"></i>` : ''}</span>
        <span class="nm">${esc(p.name)}${p.local ? ' 📺' : ''}${p.spett ? ' <small>👀 spettatore</small>' : ''}${p.connected ? (p.rete === 'lento' ? ' <small class="lento">connessione lenta</small>' : '') : ' <small>offline</small>'}</span>
        <button class="sc" data-set="${p.id}">${p.score}</button>
        <button class="pm minus" data-p="${p.id}" data-d="-1">−${step}</button>
        <button class="pm plus" data-p="${p.id}" data-d="1">+${step}</button>
        ${st.screen !== 'game' ? `<button class="kick" data-k="${p.id}" title="Rimuovi">✕</button>` : ''}
      </div>`).join('') : '<p class="muted" style="text-align:center;padding:30px 0">Nessuno ancora… fate scansionare il QR sulla TV!</p>'}</div>`;
  c.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { step = Number(b.dataset.step); localStorage.setItem('caciara-gm-passo', step); sfx.click(); drawPlayers(); });
  c.querySelectorAll('[data-p]').forEach(b => b.onclick = () => cmd('points', { pid: b.dataset.p, delta: step * Number(b.dataset.d) }));
  c.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const p = st.players.find(x => x.id === b.dataset.set);
    const v = prompt(`Punteggio di ${p.name}:`, p.score);
    if (v !== null && !isNaN(Number(v))) cmd('setScore', { pid: p.id, value: Number(v) });
  });
  c.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const p = st.players.find(x => x.id === b.dataset.k);
    if (confirm(`Rimuovere ${p.name}?`)) cmd('kick', { pid: p.id });
  });
}

// da iPad in su: il pannello senza scorrimento (js/gm-nuovo.js); quello di questo file resta per il telefono
const nuovo = pannelloNuovo({ cmd, tocca, fmt, manda: (cmd, v) => room?.send({ t: 'gm', cmd, v }) });
// app dalla schermata Home: iPadOS sfoca una striscia in alto, il contenuto parte sotto (css/gm.css)
document.body.classList.toggle('da-home', !!navigator.standalone || matchMedia('(display-mode: standalone)').matches);
// da app Safari dà una pagina più bassa dello schermo (manca la barra dell'ora): lo sfondo usa l'altezza vera, se no sotto resta una fascia
const alto = () => { const l = Math.max(window.screen.width, window.screen.height), c = Math.min(window.screen.width, window.screen.height), [w, h] = innerWidth > innerHeight ? [l, c] : [c, l];
  const vero = document.body.classList.contains('da-home') && innerWidth === w && h - innerHeight < 60 ? h : innerHeight, r = document.documentElement.style;
  r.setProperty('--alto', vero + 'px'); r.setProperty('--sotto', vero - innerHeight + 'px'); };
alto(); addEventListener('resize', () => { alto(); draw(); });

// ------------------------------------------------------------
$('#g-tema').onclick = () => cmd('tema');
$('#g-emote').onclick = () => cmd('emote-mute');
// 🎵 volume della musica della TV (manda al massimo ~8 aggiornamenti al secondo)
let musicaTocco = false, musicaT = 0;
const mandaVol = () => room?.send({ t: 'gm', cmd: 'musica-vol', v: $('#g-musica').value / 100 });
$('#g-musica').addEventListener('pointerdown', () => { musicaTocco = true; });
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { musicaTocco = false; });
$('#g-musica').addEventListener('input', () => { if (Date.now() - musicaT > 120) { musicaT = Date.now(); mandaVol(); } });
$('#g-musica').addEventListener('change', () => { mandaVol(); musicaTocco = false; });
$('#g-agg').onclick = () => { if (confirm('Riscaricare tutti i file (personaggi, giochi, grafica) su TV, telefoni e iPad?')) cmd('aggiorna'); };
$('#g-cod').onclick = () => { if (confirm('Cambiare il codice della stanza? Telefoni e iPad passano da soli al nuovo codice.')) cmd('nuovo-codice'); };
bottoneSchermoIntero($('#g-fs'), { testo: 'Schermo intero' });
if (code.length === 4 && pin.length === 4) { login(); connect(); } else login();
// ✨ avviso quando sul sito c'è una versione nuova: mai durante una partita
avvisaAggiornamenti({ libero: () => !st || (!st.game && !st.overlay && !st.paused), aggiorna: () => ricaricaTutto() });
