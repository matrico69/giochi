// ============================================================
//  phone.js — il telefono del giocatore (controller)
// ============================================================
import { joinRoom, randomId, isLocal } from './net.js';
import { renderAvatar, renderBust, PG, randomAvatar } from './avatar.js';
import { scansionaQR, leggiCodice, puoScansionare } from './scanner.js';
import { $, $$, el, esc, sfx, audio, vibrate, keepAwake, toast, bottoneSchermoIntero, ricaricaTutto } from './ui.js';
import { mountCreator } from './creator.js';
import { EMOTE, specialeDi } from './emote.js';

const params = new URLSearchParams(location.search);
let code = (params.get('c') || '').toUpperCase();
// in modalità prova ogni scheda è un giocatore diverso
const store = isLocal ? sessionStorage : localStorage;
let pid = store.getItem('caciara-pid');
if (!pid) { pid = 'P' + randomId(); store.setItem('caciara-pid', pid); }
let profile = null;
try { profile = JSON.parse(store.getItem('caciara-profilo')); } catch (e) {}
// personaggio che non esiste più (rimosso): si passa a un mostrino a caso
if (profile?.avatar?.pg && !PG.personaggi?.[profile.avatar.pg]) { profile.avatar = randomAvatar(); store.setItem('caciara-profilo', JSON.stringify(profile)); }

let room = null, me = null, joined = false, creator = null, lastScreen = null;
const gameModules = new Map();

function screen(id) { $$('.pscreen').forEach(s => s.classList.toggle('hidden', s.id !== id)); }

// sblocca audio e schermo sempre acceso al primo tocco
addEventListener('pointerdown', () => { audio.unlock(); window.__wantAwake = true; keepAwake(); }, { once: true });

// ------------------------------------------------------------
//  1. codice stanza
// ------------------------------------------------------------
function askCode(msg) {
  screen('p-code');
  const inp = $('#code-in');
  if (msg) $('#p-code .hint').textContent = msg;
  inp.value = code || '';
  inp.oninput = () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); };
  const go = () => {
    if (inp.value.length !== 4) { inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); return; }
    code = inp.value;
    history.replaceState(null, '', `?c=${code}${params.has('local') ? '&local=1' : ''}`);
    connect();
  };
  $('#b-code').onclick = go;
  inp.onkeydown = e => { if (e.key === 'Enter') go(); };
  $('#b-scan').hidden = !puoScansionare();
  $('#b-scan').onclick = async () => {
    const t = await scansionaQR({ titolo: 'Inquadra il QR sulla TV' });
    if (t === null) return;
    const { code: c } = leggiCodice(t);
    if (!c) { $('#p-code .hint').textContent = 'Quel QR non è di CACIARA: riprova o scrivi il codice'; return; }
    inp.value = c; go();
  };
}

// ------------------------------------------------------------
//  2. collegamento
// ------------------------------------------------------------
function connect() {
  screen('p-conn');
  $('#conn-msg').textContent = 'Mi collego alla stanza ' + code + '…';
  let firstTry = true;
  const giveUp = setTimeout(() => { if (!room?.connected && firstTry) $('#conn-msg').innerHTML = `Non trovo la stanza <b>${esc(code)}</b>.<br>Controlla che la TV sia accesa.<br><br><button class="btn panna" id="b-recode">Cambia codice</button>`; const b = $('#b-recode'); if (b) b.onclick = () => { room?.close(); room = null; askCode(); }; }, 12000);
  room = joinRoom(code, {
    onOpen() {
      firstTry = false; clearTimeout(giveUp);
      $('#cdot').classList.remove('off');
      if (profile) hello();
      else editProfile(true);
    },
    onClose() {
      $('#cdot').classList.add('off');
      if (joined) toast('◌ Riconnessione…', 1500);
    },
    onMessage,
  });
}

function hello() {
  room.send({ t: 'hello', pid, name: profile.name, avatar: profile.avatar });
}

// ------------------------------------------------------------
//  3. profilo / avatar
// ------------------------------------------------------------
function editProfile(first) {
  screen('p-profile');
  $('#prof-title').textContent = first ? 'Scegli chi sei' : 'Cambia personaggio';
  $('#b-join').textContent = first ? 'Entra! 🎉' : 'Salva ✓';
  creator = mountCreator($('#creator'), { avatar: profile?.avatar, name: profile?.name || '' });
  $('#b-join').onclick = () => {
    const name = creator.name;
    if (!name) { const i = $('.cr-name'); i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake'); i.focus(); vibrate(100); return; }
    profile = { name, avatar: creator.avatar };
    store.setItem('caciara-profilo', JSON.stringify(profile));
    sfx.join(); vibrate(30);
    if (first || !joined) hello();
    else { room.send({ t: 'profile', name: profile.name, avatar: profile.avatar }); me = { ...me, ...profile }; drawHeader(); screen('p-main'); if (lastScreen) render(lastScreen); }
  };
}

// ------------------------------------------------------------
//  4. messaggi dalla TV
// ------------------------------------------------------------
function onMessage(m) {
  switch (m.t) {
    case 'emote-stato':
      emoteOn = !!m.on;
      $('#em-off').classList.toggle('hidden', emoteOn);
      $('#b-em').classList.toggle('muto', !emoteOn);
      $('#em-grid').classList.toggle('off', !emoteOn);
      break;
    case 'you':
      me = m.player; if (m.sp) spTv = m.sp; drawHeader(); disegnaSpeciale();
      if (!joined) { joined = true; screen('p-main'); }
      break;
    case 'screen':
      lastScreen = m;
      if (!$('#p-profile').classList.contains('hidden') && joined) return; // sta modificando l'avatar
      screen('p-main');
      render(m);
      break;
    case 'aggiorna': ricaricaTutto(); break;
    case 'fusioni': fusioni = m.lista || []; disegnaFusioni(); break;
    case 'fusione-chiede': chiestaFusione(m); break;
    case 'fusione-scaduta': $('#fus-chiede').classList.add('hidden'); break;
    case 'fusione-esito': toast(m.testo || (m.ok ? 'Fusione!' : 'Niente fusione'), 2200); if (m.ok) vibrate([60, 40, 120]); break;
    case 'trasloco': {
      const u = new URL(location.href); u.searchParams.set('c', m.code);
      toast(`🔑 Nuovo codice stanza: ${m.code}`, 2000);
      setTimeout(() => location.replace(u.href), 600);
      break;
    }
    case 'full':
      screen('p-conn'); $('#conn-msg').textContent = 'La stanza è piena 😢'; break;
    case 'kicked':
      joined = false; room.close(); screen('p-conn');
      $('#conn-msg').innerHTML = 'Sei stato tolto dalla partita.<br><br><button class="btn panna" onclick="location.reload()">Rientra</button>';
      break;
  }
}

function drawHeader() {
  if (!me) return;
  $('#me-av').innerHTML = renderBust(me.avatar, { size: 44 });
  $('#me-name').textContent = me.name;
  const s = $('#me-score');
  if (s.textContent !== String(me.score)) { s.textContent = me.score; s.classList.remove('pop-in'); void s.offsetWidth; s.classList.add('pop-in'); }
}

async function render(m) {
  const view = $('#view');
  view.className = 'v-' + m.view;
  if (m.view === 'lobby') {
    view.innerHTML = `<div class="lobby-p">
      <div class="big-av">${renderAvatar(me?.avatar || profile?.avatar, { size: 210, emote: 'saluta' })}</div>
      <h1>Sei dentro!</h1>
      <p>Aspetta che parta il gioco<br>e guarda la TV 📺</p>
      <button class="btn panna" id="b-edit">✏️ Cambia personaggio</button>
    </div>`;
    $('#b-edit').onclick = () => editProfile(false);
  } else if (m.view === 'wait') {
    const d = m.data || {};
    view.innerHTML = `<div class="wait-p">
      ${d.emoji ? `<div class="emo">${d.emoji}</div>` : ''}
      <div class="big-av">${renderAvatar(me?.avatar, { size: 170, emote: d.mood === 'felice' ? 'esulta' : d.mood === 'triste' ? 'triste' : undefined })}</div>
      ${d.title ? `<h1>${esc(d.title)}</h1>` : ''}
      ${d.text ? `<p>${esc(d.text)}</p>` : ''}
    </div>`;
  } else if (m.view === 'game') {
    try {
      let mod = gameModules.get(m.game);
      if (!mod) { mod = (await import(`../giochi/${m.game}/game.js`)).default; gameModules.set(m.game, mod); }
      if (lastScreen !== m) return; // nel frattempo è arrivata un'altra schermata
      view.innerHTML = '';
      mod.phone(m.sub, m.data || {}, {
        root: view,
        me,
        send: data => room.send({ t: 'input', data }),
        emote: mandaEmote, EMOTE, get emoteOn() { return emoteOn; },
        esc, el, renderAvatar, sfx, vibrate,
      });
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="wait-p"><h1>Ops!</h1><p>Errore nel gioco: ${esc(e.message)}</p></div>`;
    }
  }
}

bottoneSchermoIntero($('#b-fs'));

// ------------------------------------------------------------
//  emote: il tasto 😀 in alto apre il vassoio. Il limite di 1 ogni 2 s
//  lo gestisce la TV (quelle troppo veloci partono appena si può).
// ------------------------------------------------------------
let emoteOn = true;
function mandaEmote(id) {
  if (!room || !joined) return;
  if (!emoteOn) { toast('🔇 Emote silenziate dal game master', 1600); return; }
  vibrate(20);
  room.send({ t: 'emote', id });
}
$('#em-grid').innerHTML = EMOTE.map(e => `<button class="em-b" data-id="${e.id}"><span>${e.emoji}</span><small>${esc(e.label)}</small></button>`).join('');
$$('#em-grid .em-b').forEach(b => b.onclick = () => {
  b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  mandaEmote(b.dataset.id);
});
// la speciale dipende dalla skin che hai scelto
let spTv = null;   // emote speciale come la vede la TV
// ---------- emote fusione ----------
let fusioni = [];
function disegnaFusioni() {
  const box = $('#em-fus');
  box.classList.toggle('hidden', !fusioni.length);
  box.innerHTML = fusioni.length ? `<p class="em-fus-t">🤝 Fusioni con chi è in stanza</p>` + fusioni.map((f, i) =>
    `<button class="em-fb" data-i="${i}"><span class="e">${f.emoji}</span><span class="t"><b>${esc(f.nome)}</b><small>con ${esc(f.conNome)}</small></span></button>`).join('') : '';
  box.querySelectorAll('.em-fb').forEach(b => b.onclick = () => {
    const f = fusioni[Number(b.dataset.i)]; if (!f || !emoteOn) return;
    room?.send({ t: 'fusione', id: f.id, con: f.con });
    sfx.pop(); vibrate(30);
    toast(`${f.emoji} Aspetto che ${esc(f.conNome)} accetti…`, 2500);
  });
}
function chiestaFusione(m) {
  $('#fus-e').textContent = m.emoji; $('#fus-tit').textContent = m.nome;
  $('#fus-txt').textContent = `${m.daNome} vuole fare l'emote fusione con te!`;
  $('#fus-chiede').classList.remove('hidden');
  vibrate([100, 50, 100]); sfx.pop();
  const rispondi = si => { $('#fus-chiede').classList.add('hidden'); room?.send({ t: 'fusione-ok', id: m.id, da: m.da, si }); };
  $('#fus-si').onclick = () => rispondi(true);
  $('#fus-no').onclick = () => rispondi(false);
}
function disegnaSpeciale() {
  const sp = spTv || specialeDi(me?.avatar || profile?.avatar);
  $('#em-sp').innerHTML = `<span class="e">${sp.emoji}</span><span class="t"><small>⭐ La tua speciale</small><b>${esc(sp.nome)}</b></span>`;
}
$('#em-sp').onclick = () => {
  const b = $('#em-sp'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  mandaEmote('speciale');
};
$('#b-em').onclick = () => { sfx.pop(); disegnaSpeciale(); $('#em-tray').classList.toggle('hidden'); };
$('#em-x').onclick = () => $('#em-tray').classList.add('hidden');
$('#em-tray').onclick = e => { if (e.target.id === 'em-tray') $('#em-tray').classList.add('hidden'); };

// ------------------------------------------------------------
if (code.length === 4) connect(); else askCode();
