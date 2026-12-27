// ============================================================
//  phone.js — il telefono del giocatore (controller)
// ============================================================
import { adattaAuto } from './adatta.js';
adattaAuto();
import { joinRoom, randomId, isLocal } from './net.js';
import { renderAvatar, renderBust, PG, randomAvatar, normalizzaAvatar, haPersonaggi } from './avatar.js';
import { scansionaQR, leggiCodice, puoScansionare } from './scanner.js';
import { $, $$, el, esc, sfx, audio, vibrate, keepAwake, lasciaDormire, toast, confetti, bottoneSchermoIntero, comeApp, ricaricaTutto } from './ui.js';
import { mountCreator } from './creator.js';
import { mountPalco } from './palco.js';
import { EMOTE, specialeDi } from './emote.js';
import { ascoltaErrori } from './errori.js';
import { avvisaAggiornamenti } from './avviso.js';
import { schermata, pausaScuro, sveglia } from './scuro.js';
import { initFogli, apriFoglio, chiudiFoglio, giraFoglio, foglioAperto, apriShop, anteprima, adminSbagliato, valutaCapo, disegna as disegnaFogli } from './fogli.js';
import { apriSudoku, chiudiSudoku } from './sudoku.js';
// 🐞 gli errori del telefono vanno alla TV, che li scrive nelle segnalazioni automatiche (non nel laboratorio)
ascoltaErrori(e => { if (!postoLab) room?.send({ t: 'errore', ...e, vista: lastScreen ? [lastScreen.game, lastScreen.sub || lastScreen.view].filter(Boolean).join('/') : '', ua: navigator.userAgent.slice(0, 200) }); });

const params = new URLSearchParams(location.search);
let code = (params.get('c') || '').toUpperCase();
// in modalità prova ogni scheda è un giocatore diverso;
// nel laboratorio (?lab=<posto>) ogni telefono finto ha la sua identità anche se stanno nella stessa pagina
const postoLab = params.get('lab');
const store = postoLab
  ? { getItem: k => sessionStorage.getItem(k + '#' + postoLab), setItem: (k, v) => sessionStorage.setItem(k + '#' + postoLab, v) }
  : (isLocal ? sessionStorage : localStorage);
let pid = store.getItem('caciara-pid');
if (!pid) { pid = 'P' + randomId(); store.setItem('caciara-pid', pid); }
let profile = null;
try { profile = JSON.parse(store.getItem('caciara-profilo')); } catch (e) {}
// personaggio che non esiste più, o vecchio mostrino (i mostriciattoli sono stati tolti): diventa un personaggio
if (profile?.avatar && haPersonaggi() && !(profile.avatar.pg && PG.personaggi?.[profile.avatar.pg])) { profile.avatar = normalizzaAvatar(profile.avatar); store.setItem('caciara-profilo', JSON.stringify(profile)); }
// laboratorio: il telefono finto entra da solo con un nome e un personaggio a caso (il nome del lab vince sempre)
if (postoLab && profile && params.get('nome') && profile.name !== params.get('nome').slice(0, 14)) { profile.name = params.get('nome').slice(0, 14); store.setItem('caciara-profilo', JSON.stringify(profile)); }
if (postoLab && !profile && params.get('nome')) {
  const pgs = Object.entries(PG.personaggi || {});
  let avatar = randomAvatar();
  if (pgs.length) { const [pg, v] = pgs[Math.floor(Math.random() * pgs.length)]; const sk = Object.keys(v.skin || {}); if (sk.length) avatar = { pg, skin: sk[Math.floor(Math.random() * sk.length)] }; }
  profile = { name: params.get('nome').slice(0, 14), avatar };
  store.setItem('caciara-profilo', JSON.stringify(profile));
}

let room = null, me = null, joined = false, creator = null, lastScreen = null;
const gameModules = new Map();

function screen(id) { $$('.pscreen').forEach(s => s.classList.toggle('hidden', s.id !== id)); }

// sblocca audio e schermo sempre acceso al primo tocco
addEventListener('pointerdown', () => { audio.unlock(); window.__wantAwake = true; keepAwake(); }, { once: true });
// 🔋 TV spenta o stanza chiusa da 5 minuti: lo schermo può spegnersi da solo. Torna sempre acceso appena
// ci si ricollega o si tocca il telefono.
let tSchermo, schermoLibero = false;
const schermoAcceso = () => { clearTimeout(tSchermo); if (schermoLibero) { schermoLibero = false; window.__wantAwake = true; keepAwake(); } };
const schermoTraPoco = () => { clearTimeout(tSchermo); tSchermo = setTimeout(() => { schermoLibero = true; window.__wantAwake = false; lasciaDormire(); }, 5 * 60000); };
addEventListener('pointerdown', () => { if (schermoLibero) { schermoAcceso(); if (!$('#cdot') || $('#cdot').classList.contains('off')) schermoTraPoco(); } });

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
    if (!postoLab) history.replaceState(null, '', `?c=${code}${params.has('local') ? '&local=1' : ''}`);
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
  let trovata = false, nonTrovo = false;
  const passi = $('#conn-passi');
  passi.innerHTML = isLocal ? '' : `
    <div class="cps" data-l="0"><span>⚡</span>Collegamento diretto</div>
    <div class="cps" data-l="1"><span>🛰️</span>Ponti di riserva</div>
    <div class="cps" data-l="2"><span>🔁</span>Ultimo tentativo</div>`;
  passi.classList.toggle('hidden', isLocal);
  const scrivi = t => { if (!nonTrovo) $('#conn-msg').innerHTML = t; };
  scrivi(`Cerco la stanza <b>${esc(code)}</b>…`);
  // niente da fare: stesso messaggio di prima, ma si continua a riprovare in sottofondo
  const nonLaTrovo = () => {
    if (trovata || joined) return;
    nonTrovo = true;
    passi.querySelectorAll('.cps.prova').forEach(el => el.className = 'cps ko');
    $('.spinner', $('#p-conn'))?.classList.add('fermo');
    $('#conn-msg').innerHTML = `Non trovo la stanza <b>${esc(code)}</b>.<br>Controlla che la TV sia accesa.<br><small>Continuo a riprovare da solo…</small><br><br><button class="btn panna" id="b-recode">Cambia codice</button>`;
    $('#b-recode').onclick = () => { clearTimeout(giveUp); room?.close(); room = null; askCode(); };
  };
  const giveUp = setTimeout(nonLaTrovo, isLocal ? 12000 : 45000);
  room = joinRoom(code, {
    onTentativo({ n = 1, nonEsiste }) {
      if (trovata || joined) return;
      if (nonEsiste) return nonLaTrovo();   // il server dice che quella stanza non esiste (TV spenta o codice sbagliato)
      if (n > 3) return nonLaTrovo();       // provato tutto
      const passo = n - 1;
      passi.querySelectorAll('.cps').forEach(el => {
        const l = +el.dataset.l;
        el.className = 'cps ' + (l < passo ? 'ko' : l === passo ? 'prova' : '');
      });
      scrivi([`Mi collego alla TV…`, `Rete difficile: provo i <b>ponti di riserva</b>…`, `Ancora un tentativo…`][passo]);
    },
    onOpen() {
      trovata = true; clearTimeout(giveUp); schermoAcceso();
      $('#cdot').classList.remove('off');
      passi.querySelectorAll('.cps.prova').forEach(el => el.className = 'cps ok');
      // ricollegamento, laboratorio o telefono che ha già il suo PIN: dritto, niente "Chi sei?" né PIN
      if (joined || postoLab || (profile && store.getItem('caciara-ha-pin') === pid)) return profile ? hello() : editProfile(true);
      room.send({ t: 'chi', pid });   // 🔑 la TV mi conosce? se no, magari sono uno che ha già giocato da un altro telefono
    },
    onClose() {
      $('#cdot').classList.add('off'); schermoTraPoco();
      if (joined) toast('◌ Riconnessione…', 1500);
    },
    onMessage,
    // pallino giallo anche sul proprio telefono se la connessione è lenta (stesse soglie della TV)
    onQualita(q) { $('#cdot').classList.toggle('lento', (q.rtt ?? 0) > 350); },
  });
}

function hello() {
  room.send({ t: 'hello', pid, name: profile.name, avatar: profile.avatar, lab: postoLab === 'tu' ? 'tu' : !!postoLab });
}

// ------------------------------------------------------------
//  3. profilo / avatar
// ------------------------------------------------------------
let nomePrima = null;
function editProfile(first) {
  chiudiFoglio();
  screen('p-profile');
  $('#prof-title').textContent = first ? 'Scegli chi sei' : '';
  $('#b-join').textContent = first ? 'Entra! 🎉' : 'Salva ✓';
  creator = (haPersonaggi() ? mountPalco : mountCreator)($('#creator'), { avatar: profile?.avatar, name: profile?.name || '' });
  $('#b-join').onclick = () => {
    const name = creator.name;
    if (!name) { const i = $('#creator input'); i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake'); i.focus(); vibrate(100); return; }
    profile = { name, avatar: creator.avatar };
    store.setItem('caciara-profilo', JSON.stringify(profile));
    sfx.join(); vibrate(30);
    if (first || !joined) hello();
    else { nomePrima = me?.name; room.send({ t: 'profile', name: profile.name, avatar: profile.avatar }); me = { ...me, ...profile }; drawHeader(); screen('p-main'); if (lastScreen) render(lastScreen); }
  };
}

// ------------------------------------------------------------
//  4. messaggi dalla TV
// ------------------------------------------------------------
// messaggi che non chiedono niente: gli altri (fusioni, voti, premi, PIN…) riaccendono lo schermo scurito
const ZITTI = new Set(['screen', 'pausa', 'you', 'portafoglio', 'capo', 'spett-stato', 'emote-stato', 'fusioni', 'admin', 'stats']);
function onMessage(m) {
  if (!ZITTI.has(m.t)) sveglia();
  switch (m.t) {
    case 'pausa': inPausa = !!m.on; disegnaVeloPausa(true); if (!postoLab) pausaScuro(inPausa); break;
    case 'chi-esito':
      if (m.noto || !m.profili?.length) { profile ? hello() : editProfile(true); break; }
      chiSei(m.profili);
      break;
    case 'pin-esito': esitoPin(m); break;
    case 'profilo-no':   // quel nome è di un altro giocatore col PIN: torno al nome di prima
      if (nomePrima) { profile.name = nomePrima; store.setItem('caciara-profilo', JSON.stringify(profile)); me = { ...me, name: nomePrima }; room.send({ t: 'profile', name: nomePrima, avatar: profile.avatar }); drawHeader(); }
      toast(`😬 ${m.nome} è già di un altro (ha il PIN)`, 3200); break;
    case 'pin-cambia-esito':
      if (!m.ok) { padProfilo?.reset('PIN sbagliato', true); break; }
      localStorage.removeItem('caciara-admin-pin'); store.setItem('caciara-ha-pin', pid); document.querySelector('.profilo-modale')?.remove(); toast('🔑 PIN cambiato!', 2200); vibrate([30, 30, 30]); break;
    case 'nome-preso': nomePreso(m); break;
    case 'admin': admin = m; aggiornaPillola();
      { const ricordato = !postoLab && localStorage.getItem('caciara-admin-pin'); if (!m.sbloccato && ricordato && !pinAdminProvato) { pinAdminProvato = ricordato; room?.send({ t: 'admin', cmd: 'sblocca', pin: ricordato }); } }   // il telefono si ricorda il PIN: sblocca da solo
      disegnaFogli();
      break;
    case 'admin-sblocco': if (!m.ok) { localStorage.removeItem('caciara-admin-pin'); pinAdminProvato = null; adminSbagliato(); } else { if (pinAdminProvato) localStorage.setItem('caciara-admin-pin', pinAdminProvato); pinAdminProvato = null; vibrate([30, 30, 30]); } break;
    case 'pin-chiedi':
      if (postoLab) break;
      // la TV è la fonte: se dice che il PIN non c'è (azzerato o albo perso), si richiede anche se il telefono se lo ricordava
      store.setItem('caciara-ha-pin', '');
      scegliPin(m.azzerato); break;
    case 'pin-salvato': store.setItem('caciara-ha-pin', pid); toast('🔑 PIN salvato! Su un altro telefono tocca la tua faccia e mettilo', 3200); sfx.join?.(); break;
    case 'emote-stato':
      emoteOn = !!m.on; aggiornaPillola();
      $('#em-off').classList.toggle('hidden', emoteOn);
      break;
    case 'you':
      me = m.player; if (m.sp) spTv = m.sp; drawHeader(); disegnaSpeciale();
      if (spettDopo === undefined) spett = !!me?.spett;
      aggiornaSudoku();
      if (!joined) { joined = true; screen('p-main'); }
      disegnaCapo();
      break;
    case 'screen':
      if (m.ripresa) {
        delete m.ripresa;
        // dopo un buco di rete la TV rimanda la schermata: se è la stessa, si lascia com'è (non si perde quello che stavi scrivendo)
        if (lastScreen && JSON.stringify(lastScreen) === JSON.stringify(m) && $('#p-profile').classList.contains('hidden')) { screen('p-main'); return; }
      }
      lastScreen = m;
      if (!$('#p-profile').classList.contains('hidden') && joined) return; // sta modificando l'avatar
      screen('p-main');
      render(m).then(() => valutaCapo());
      break;
    case 'capo': capo = m; disegnaCapo(); break;
    case 'spett-stato': spett = !!m.on; spettDopo = m.dopo; aggiornaPillola(); aggiornaSudoku(); break;
    case 'portafoglio': borsa = m; aggiornaSudoku(); disegnaBorsa(); disegnaFogli(); break;
    case 'negozio-esito': if (m.ok && m.scatola?.vinto) apriScatolaTel(m); else { if (!m.ok || m.premi?.length || foglioAperto() !== 'shop') toast(m.msg, m.premi?.length ? 3200 : 1800); vibrate(m.ok ? [30, 30, 60] : 120); } break;
    case 'impresa': vibrate([60, 40, 60, 40, 160]); conferma({ e: '🎯', titolo: 'Impresa completata!', testo: m.lista.map(o => `${o.e} ${o.nome}`).join(', ') + ' è nel tuo armadio: aprilo dal 🛍️ e indossalo!', si: 'Evvai!', no: 'Dopo' }).then(ok => ok && apriShop('guardaroba')); break;
    case 'stats': stats = m.dati || false; disegnaFogli(); break;
    case 'wrapped': mostraWrapped(m.img); break;
    case 'foto': mostraWrapped(m.img, '📸 Foto ricordo', 'caciara-foto.jpg'); break;
    case 'capo-voto': votoCapo(m); break;
    case 'capo-voto-fine': $('#capo-voto').classList.add('hidden'); break;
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
      joined = false; chiudiModulo(); room.close(); screen('p-conn');
      $('#conn-msg').innerHTML = 'Sei stato tolto dalla partita.<br><br><button class="btn panna" onclick="location.reload()">Rientra</button>';
      break;
  }
}

// ------------------------------------------------------------
//  💰 monete e 🛍️ negozio (solo cose estetiche, si vedono sulla TV)
// ------------------------------------------------------------
let borsa = null, stats = null;   // pagine di shop, comandi del capo e creatore: js/fogli.js
// 📱 tema del telefono: si ricorda anche prima di collegarsi
function applicaTemaTel(css) {
  if (css === undefined) { const id = borsa?.indossa?.tema; css = id ? (borsa.negozio.find(o => o.id === id)?.css || '') : ''; try { store.setItem('caciara-tematel', css); } catch (e) {} }
  if (css ? document.body.classList.contains('tematel-' + css) : !/tematel-/.test(document.body.className)) return;   // è già quello: non si tocca
  [...document.body.classList].filter(c => c.startsWith('tematel-')).forEach(c => document.body.classList.remove(c));
  if (css) document.body.classList.add('tematel-' + css);
}
try { applicaTemaTel(store.getItem('caciara-tematel') || ''); } catch (e) {}
// iPhone: tornando nell'app lo sfondo animato a volte resta congelato → si fa ripartire
function ripartiTema() {
  if (document.hidden) return;
  document.body.classList.add('tt-riparti'); void getComputedStyle(document.getElementById('tt-sfondo'), '::before').animationName;
  requestAnimationFrame(() => document.body.classList.remove('tt-riparti'));
}
document.addEventListener('visibilitychange', ripartiTema);
window.addEventListener('pageshow', e => { if (e.persisted) ripartiTema(); });
function disegnaBorsa() {
  const n = borsa?.monete ?? 0;
  document.querySelectorAll('.borsa-n').forEach(x => x.textContent = `${n} 💰`);
}
// 🎁 la scatola trema, si apre e mostra cosa c'era dentro
function apriScatolaTel(m) {
  const { sc, vinto, raro } = m.scatola, liv = vinto.liv || (raro ? 'leggendario' : 'comune');
  const d = document.createElement('div');
  d.className = 'fus-chiede sc-apri';
  d.innerHTML = `<div class="fus-box"><div class="sc-scatola">${esc(sc.e)}</div>
    <div class="sc-premio liv-${liv}"><span class="sc-liv">${{ comune: '⚪ Comune', raro: '🔵 Raro', epico: '🟣 EPICO!', leggendario: '🌟 LEGGENDARIO!' }[liv] || ''}</span>${anteprima(vinto)}<h2>${esc(vinto.e)} ${esc(vinto.nome)}</h2><p>${m.premi?.length ? `🏆 E hai completato una collezione: ${m.premi.map(o => esc(o.e + ' ' + o.nome)).join(', ')}!` : 'Ce l\'hai già addosso: si vede sulla TV!'}</p><button class="btn menta">Evvai!</button></div></div>`;
  document.body.appendChild(d);
  vibrate([40, 40, 40, 40, 40]);
  setTimeout(() => { d.classList.add('aperta'); sfx.pop(); const forte = liv === 'epico' || liv === 'leggendario'; vibrate(forte ? [80, 40, 80, 40, 200] : [60, 30, 120]); if (forte) confettiTel(); }, 1500);
  d.querySelector('.btn').onclick = () => d.remove();
}
function confettiTel() { try { confetti?.({ count: 120 }); } catch (e) {} }
// 🎁 riassunto della serata: immagine da condividere nel gruppo
function mostraWrapped(img, titolo = '🎁 CACIARA Wrapped', file = 'caciara-wrapped.jpg') {
  if (typeof img !== 'string' || !img.startsWith('data:image/')) return;
  const d = document.createElement('div');
  d.className = 'fus-chiede wr-tel';
  d.innerHTML = `<div class="fus-box"><h2>${titolo}</h2><img src="${img}" alt="${titolo}"><div class="wr-tasti"><button class="btn menta" data-w="share">📤 Condividi</button><a class="btn panna" download="${file}" href="${img}">⬇️ Salva</a></div><button class="btn sm panna" data-w="x">Chiudi</button></div>`;
  document.body.appendChild(d);
  vibrate([60, 40, 120]);
  d.querySelector('[data-w="x"]').onclick = () => d.remove();
  d.querySelector('[data-w="share"]').onclick = async () => {
    try {
      const f = new File([await (await fetch(img)).blob()], file, { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: titolo });
      else toast('Tieni premuta l\'immagine per salvarla', 2200);
    } catch (e) {}
  };
}

function drawHeader() {
  if (!me) return;
  $('#me-av').innerHTML = renderBust(me.avatar, { size: 44 });
  $('#me-name').textContent = me.name;
  const s = $('#me-score');
  if (s.textContent !== String(me.score)) { s.textContent = me.score; s.classList.remove('pop-in'); void s.offsetWidth; s.classList.add('pop-in'); }
}

let ultimaVistaGioco = '';
let ultimaVista = { k: null, h: null };
// 📱 tempi morti: posizione, punti, monete e pronostico 🔮 sotto il "guarda la TV"
function infoAttesa(info) {
  if (!info) return '';
  const p = info.pron, sc = p?.gioc.find(g => g.id === p.scelta);
  let pr = '';
  if (p?.esito) pr = `<div class="pron esito ${p.esito.ok ? 'ok' : ''}">🔮 ${p.scelta ? (p.esito.ok ? `Pronostico azzeccato! +${p.premio} 💰` : `Pronostico sbagliato: hai detto ${esc(sc?.name || '?')}`) : 'Niente pronostico stavolta'}</div>`;
  else if (p?.aperto) pr = `<div class="pron"><b>🔮 Chi vince questa partita?</b><small>Indovina e prendi +${p.premio} 💰 · si chiude tra ${Math.max(1, Math.ceil(p.resta / 60000))} min</small>
      <div class="pron-g">${p.gioc.map(g => `<button data-pron="${esc(g.id)}" class="${g.id === p.scelta ? 'sel' : ''}">${renderBust(g.avatar, { size: 44, animato: false })}<span>${esc(g.name)}</span></button>`).join('')}</div></div>`;
  else if (p?.scelta) pr = `<div class="pron chiuso">🔮 Il tuo pronostico: <b>${esc(sc?.name || '?')}</b></div>`;
  // sul podio posto e monete li dice già la schermata (e qui sarebbero vecchi): solo l'esito del pronostico
  if (p?.esito) return `<div class="attesa-info">${pr}</div>`;
  return `<div class="attesa-info"><div class="ai-chip">${info.spett ? '<span>👀 Spettatore</span>' : `<span>🏅 ${info.pos}° di ${info.tot}</span><span>⭐ ${info.punti} ${info.punti === 1 ? 'punto' : 'punti'}</span>`}<span class="borsa-n">${borsa?.monete ?? 0} 💰</span></div>${pr}</div>`;
}
// dito appoggiato sullo schermo: se la stessa vista viene ridisegnata tra quando si tocca e quando si alza
// il dito, il bottone toccato sparisce e il tocco va perso. Si aspetta che il dito si alzi (max 350 ms).
let ditiGiu = 0, ditoSu = null;
const contaDita = e => { ditiGiu = e.touches.length; if (!ditiGiu) setTimeout(() => ditoSu?.(), 30); };   // 30 ms: prima arriva il click
for (const t of ['touchstart', 'touchend', 'touchcancel']) document.addEventListener(t, contaDita, { capture: true, passive: true });
let attesaDito = null;     // una sola attesa per tutte le schermate arrivate intanto: poi si disegna solo l'ultima
const aspettaDito = () => attesaDito ||= new Promise(ok => { const fine = () => { clearTimeout(t); ditoSu = attesaDito = null; ditiGiu = 0; ok(); }, t = setTimeout(fine, 350); ditoSu = fine; });
let moduloAperto = null;   // gioco disegnato adesso sul telefono
// uscendo da un gioco si spegne quello che ha lasciato acceso (controller a tutto schermo, timer, sensori)
function chiudiModulo(tranne = null) {
  if (moduloAperto && moduloAperto !== tranne) { try { moduloAperto.phoneFine?.(); } catch (e) { console.error(e); } }
  moduloAperto = tranne;
}
async function render(m) {
  const view = $('#view');
  if (!postoLab) schermata(m);   // 🔋 prima di tutto: se tocca a te lo schermo scuro si riaccende subito
  if (m.view !== 'game') chiudiModulo();
  else if (ditiGiu && ultimaVistaGioco === m.game + '|' + m.sub) { await aspettaDito(); if (lastScreen !== m) return; }
  view.className = 'v-' + m.view;
  if (m.view === 'lobby') {
    view.innerHTML = `<div class="lobby-p">
      <div class="big-av">${renderAvatar(me?.avatar || profile?.avatar, { size: 210, emote: 'saluta' })}</div>
      <h1>Sei dentro!</h1>
      <p>Aspetta che parta il gioco<br>e guarda la TV 📺</p>
      <div class="lobby-tasti"><button class="btn panna" id="b-edit">✏️ Cambia personaggio</button>${me?.local || postoLab ? '' : '<button class="btn panna" id="b-stats">📊 Le tue statistiche</button>'}${comeApp() || postoLab ? '' : '<button class="btn panna" id="b-icona">📲 Metti Caciara sulla Home</button>'}</div>
      <div id="capo-lobby"></div>
    </div>`;
    $('#b-edit').onclick = () => editProfile(false);
    if ($('#b-stats')) $('#b-stats').onclick = () => { sfx.pop(); apriShop('stats'); };
    if ($('#b-icona')) $('#b-icona').onclick = () => { sfx.pop(); apriShop('icona'); };
    disegnaBorsa();
    disegnaCapo();
  } else if (m.view === 'wait') {
    ultimaVistaGioco = '';
    const d = m.data || {};
    view.innerHTML = `<div class="wait-p">
      ${d.emoji ? `<div class="emo">${d.emoji}</div>` : ''}
      <div class="big-av">${renderAvatar(me?.avatar, { size: m.info ? 120 : 170, emote: d.mood === 'felice' ? 'esulta' : d.mood === 'triste' ? 'triste' : undefined })}</div>
      ${d.title ? `<h1>${esc(d.title)}</h1>` : ''}
      ${d.text ? `<p>${esc(d.text)}</p>` : ''}
      ${infoAttesa(m.info)}
    </div>`;
    view.querySelectorAll('[data-pron]').forEach(b => b.onclick = () => { vibrate(20); sfx.pop(); room?.send({ t: 'pronostico', id: b.dataset.pron });
      // subito qui, senza ridisegnare la schermata (prima ogni tocco la rifaceva con la dissolvenza: sfarfallava)
      view.querySelectorAll('[data-pron]').forEach(x => x.classList.toggle('sel', x === b)); });
  } else if (m.view === 'game') {
    try {
      let mod = gameModules.get(m.game);
      if (!mod) { mod = (await import(`../giochi/${m.game}/game.js`)).default; gameModules.set(m.game, mod); }
      if (lastScreen !== m) return; // nel frattempo è arrivata un'altra schermata
      // stessa vista ridisegnata (es. dopo un tocco): ricordo dove si era scrollato, se no torna sempre in cima
      const stessaVista = ultimaVistaGioco === m.game + '|' + m.sub;
      const scrollPrima = stessaVista ? [...view.querySelectorAll('*')].filter(e => e.scrollTop > 0 && typeof e.className === 'string' && e.className.trim())
        .map(e => ({ sel: '.' + e.className.trim().split(/\s+/).join('.'), top: e.scrollTop })) : [];
      ultimaVistaGioco = m.game + '|' + m.sub;
      chiudiModulo(mod);
      ditiGiu = 0;   // se il bottone toccato sparisce, il suo 'touchend' non arriva più qui
      view.innerHTML = '';
      // ora (sull'orologio della TV) in cui questa schermata è comparsa qui: con l'ora del tocco la TV calcola
      // il tempo di reazione VERO, senza contare i ritardi della rete (coi dati non si è più penalizzati)
      // (se la TV rimanda la STESSA schermata, es. quando un altro preme il buzzer, l'ora resta quella di prima)
      const chiaveVista = m.game + '|' + m.sub + '|' + JSON.stringify(m.data || {});
      if (ultimaVista.k !== chiaveVista) ultimaVista = { k: chiaveVista, h: room?.oraTV?.() ?? null };
      const vistaH = ultimaVista.h;
      mod.phone(m.sub, m.data || {}, {
        root: view,
        me,
        send: data => room.send({ t: 'input', data, h: room?.oraTV?.() ?? undefined, v: vistaH ?? undefined }),
        emote: mandaEmote, EMOTE, get emoteOn() { return emoteOn; },
        esc, el, renderAvatar, renderBust, sfx, vibrate,
      });
      for (const { sel, top } of scrollPrima) { try { const e = view.querySelector(sel); if (e && !e.scrollTop) e.scrollTop = top; } catch (er) {} }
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
    const f = fusioni[Number(b.dataset.i)]; if (!f) return;
    room?.send({ t: 'fusione', id: f.id, con: f.con });
    sfx.pop(); vibrate(30);
    toast(`${f.emoji} Aspetto che ${esc(f.conNome)} ${f.con.length > 1 ? 'accettino' : 'accetti'}…`, 2500);
  });
}
function chiestaFusione(m) {
  $('#fus-e').textContent = m.emoji; $('#fus-tit').textContent = m.nome;
  $('#fus-txt').textContent = m.altri?.length ? `${m.daNome} vuole fare l'emote fusione con te e ${m.altri.join(', ')}! Parte quando accettate tutti.` : `${m.daNome} vuole fare l'emote fusione con te!`;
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
$('#b-ng').onclick = () => { sfx.pop(); $('#em-tray').classList.add('hidden'); apriShop(); };
$('#em-x').onclick = () => $('#em-tray').classList.add('hidden');
$('#em-tray').onclick = e => { if (e.target.id === 'em-tray') $('#em-tray').classList.add('hidden'); };

// ------------------------------------------------------------
//  👑 capo lobby: votato dai telefoni quando non c'è il game master.
//  Dal tasto 👑 in alto manda avanti i giochi (la TV non gli manda
//  mai risposte, domande o immagini segrete).
// ------------------------------------------------------------
let capo = null;   // { id, nome, attivo, voto, stato? }
// velo "Pausa": blocca i tocchi a tutti, tranne il bottone Riprendi del capo (prima il capo restava bloccato sotto)
let inPausa = false;
function disegnaVeloPausa(nuova = false) {
  let v = $('#velo-pausa');
  if (!inPausa) { v?.remove(); return; }
  if (!v) { v = el('<div id="velo-pausa"></div>'); document.body.appendChild(v); if (nuova) vibrate(30); }
  const io = sonoCapo();
  v.innerHTML = `<div class="vp-box"><div class="vp-e">☕</div><b>Pausa</b><small>${io ? 'Sei il capo: riprendi quando volete' : 'Si riprende tra poco…'}</small>${io ? '<button class="btn big menta" id="vp-riprendi">▶️ Riprendi</button>' : ''}</div>`;
  const r = $('#vp-riprendi'); if (r) r.onclick = () => capoCmd({ cmd: 'pause' });
}
const sonoCapo = () => capo?.attivo && capo.id === pid;
// 👀 spettatore: la ⚙️ c'è per TUTTI (gialla solo per il capo); nella pillola la voce 👀/🙋
let spett = false, spettDopo;
// 🧩 sudoku: solo per chi ha il permesso (dall'admin, arriva col portafoglio) e solo mentre guarda
function aggiornaSudoku() {
  const ok = !!borsa?.sudoku && spett && !postoLab;
  $('#b-sudoku').classList.toggle('hidden', !ok);
  if (!ok) chiudiSudoku();
}
$('#b-sudoku').onclick = () => { sfx.pop(); $('#em-tray').classList.add('hidden'); apriSudoku(); };
function disegnaCapo() {
  $('#b-pil').classList.toggle('hidden', !joined);
  $('#b-capo').classList.toggle('hidden', !sonoCapo());
  disegnaFogli(); valutaCapo();
  aggiornaPillola();
  disegnaVeloPausa();
  const box = $('#capo-lobby');
  if (box) {
    // senza capo (o capo scollegato) chiunque può far partire il voto; altrimenti solo il capo, dalla 👑 in alto
    const libero = !capo?.nome || capo.online === false;
    // si ridisegna solo se cambia davvero qualcosa (il volume della musica del capo arriva a raffica e faceva lampeggiare la card)
    const firma = JSON.stringify([capo?.attivo, sonoCapo(), capo?.nome, libero, capo?.voto, capo?.avatar]);
    if (box.dataset.firma === firma) return;
    box.dataset.firma = firma;
    if (!capo?.attivo) box.innerHTML = '';
    else if (sonoCapo()) box.innerHTML = `<button class="btn big giallo capo-apri" id="b-capo-apri">👑 Comandi da capo</button>`;
    else if (capo.nome && !libero) box.innerHTML = `<div class="capo-chi">
        <div class="capo-chi-av">${capo.avatar ? renderBust(capo.avatar, { size: 54 }) : ''}<i>👑</i></div>
        <div class="capo-chi-t"><small>Capo lobby</small><b>${esc(capo.nome)}</b></div></div>`;
    else box.innerHTML = capo.voto ? '' : `<button class="btn big giallo" id="b-vota-capo">👑 Votate il capo lobby</button>`;
    const b = $('#b-vota-capo');
    if (b) b.onclick = () => { sfx.pop(); vibrate(20); room?.send({ t: 'capo-avvia' }); };
    const a = $('#b-capo-apri');
    if (a) a.onclick = () => { sfx.pop(); apriFoglio('capo'); };
  }
}
const capoCmd = m => { vibrate(25); sfx.pop(); room?.send({ t: 'capo-cmd', ...m }); };
// ⚙️ in alto (solo il capo): un solo tasto con le sue impostazioni, così il nome nella barra resta leggibile
function rifaiVoto() {
  if (capo?.voto) return;
  if (capo?.stato && capo.stato.screen !== 'lobby') return toast('La votazione si può rifare solo in lobby');
  conferma({ e: '👑', titolo: 'Nuova votazione?', testo: 'Tutti votano di nuovo il capo lobby: potresti non esserlo più!', si: '🗳️ Sì, rifacciamola', no: 'No, resto io' })
    .then(ok => { if (ok) { vibrate(20); room?.send({ t: 'capo-avvia' }); } });
}
// pillola sotto la ⚙️ (solo icone): comandi da capo, pausa, audio emote, musica (slider), nuova votazione.
// La ⚙️ apre e richiude; 🎵 e 🔔 trasformano la pillola nello slider del volume, ritoccati tornano alle icone.
// la pillola si chiude ritoccando l'ingranaggio, toccando fuori o scegliendo una voce (tranne 🔔 e 🎵)
const VOLUMI = { musica: ['musica-vol', () => capo?.stato?.musicaVol ?? .35], emote: ['emote-vol', () => capo?.stato?.emoteVol ?? .5] };
function chiudiPillola(subito = false) {
  const t = $('#capo-pillola'); if (!t) return;
  if (subito || t.classList.contains('chiude')) { t.remove(); return; }
  t.classList.add('chiude');          // chiusura animata (l'apertura al contrario), poi via
  setTimeout(() => t.isConnected && t.classList.contains('chiude') && t.remove(), 240);
}
// ridisegna le icone (pausa/audio cambiano) senza chiuderla e senza uscire dallo slider
function vociPillola() {
  const st = capo?.stato || {};
  const vuole = spettDopo ?? spett;
  const occhi = [vuole ? ['spett', '🙋', 'Torna a giocare'] : ['spett', '👀', 'Modalità spettatore']];
  if (admin) occhi.push(['admin', '🛠️', 'Pannello del creatore']);
  if (!sonoCapo()) return occhi;
  return [...occhi,
    st.screen === 'game' ? ['pausa', st.paused ? '▶️' : '⏸️', st.paused ? 'Riprendi' : 'Pausa'] : null,
    ['emote', '🔔', 'Volume emote'],
    ['musica', '🎵', 'Volume musica'],
    st.screen !== 'game' && !capo?.voto ? ['voto', '🗳️', 'Rifai la votazione'] : null,
  ].filter(Boolean);
}
// aggiorna le icone SENZA ridisegnare la pillola (prima "lampeggiava" toccando la campanella)
function aggiornaPillola() {
  const t = $('#capo-pillola:not(.chiude)'); if (!t) return;
  const voci = vociPillola();
  const ora = [...t.querySelectorAll('[data-m]')];
  if (ora.map(b => b.dataset.m).join() !== voci.map(v => v[0]).join()) {
    // cambiano le voci (es. si entra in gioco e compare la pausa): si rifanno solo i bottoni
    ora.forEach(b => b.remove());
    const slider = t.querySelector('.cp-slider');
    voci.forEach(v => { const b = el(bottonePillola(v)); b.classList.toggle('su', v[0] === t._vol); t.insertBefore(b, slider); });
    if (t._vol && !voci.some(v => v[0] === t._vol)) { t._vol = null; t.classList.remove('slider'); }   // non sono più il capo
    volumiPillola(t);
    return;
  }
  voci.forEach(([k, e, l], i) => { if (ora[i].textContent !== e) ora[i].textContent = e; ora[i].title = l; ora[i].setAttribute('aria-label', l); });
  volumiPillola(t);
}
// barra rossa sulle icone a zero, e lo slider aperto segue la TV (mai mentre lo sto muovendo)
function volumiPillola(t) {
  if (Date.now() - (t._mosso || 0) < 1500) return;
  for (const [k, [, leggi]] of Object.entries(VOLUMI)) t.querySelector(`[data-m="${k}"]`)?.classList.toggle('zero', !Math.round(leggi() * 100));
  if (t._vol) { const v = Math.round(VOLUMI[t._vol][1]() * 100); t.querySelector('input').value = v; t.querySelector('.cp-slider small').textContent = v + '%'; }
}
const bottonePillola = ([k, e, l]) => `<button data-m="${k}" class="${VOLUMI[k] ? 'ico-vol' : ''}" aria-label="${esc(l)}" title="${esc(l)}">${e}</button>`;
function apriPillola() {
  const voci = vociPillola();
  $('#capo-pillola')?.remove();
  const t = el(`<div id="capo-pillola">${voci.map(bottonePillola).join('')}
    <div class="cp-slider"><div class="cp-bin"><input type="range" min="0" max="100" step="1" aria-label="Volume"></div><small></small></div></div>`);
  document.body.appendChild(t); volumiPillola(t);
  const r = t.querySelector('input'), num = t.querySelector('small');
  let ultimo = 0;
  const manda = () => t._vol && room?.send({ t: 'capo-cmd', cmd: VOLUMI[t._vol][0], v: r.value / 100 });
  r.oninput = () => { t._mosso = Date.now(); t.querySelector('.su')?.classList.toggle('zero', r.value === '0'); num.textContent = r.value + '%'; if (Date.now() - ultimo > 120) { ultimo = Date.now(); manda(); } };
  r.onchange = manda;
  t.onclick = ev => {
    const m = ev.target.closest('[data-m]')?.dataset.m; if (!m) return;
    if (VOLUMI[m]) {
      t._vol = t._vol ? null : m; vibrate(10);
      if (t._vol) { t._mosso = 0; volumiPillola(t); t.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('su', b.dataset.m === m)); }
      t.classList.toggle('slider', !!t._vol);
      return;
    }
    if (m === 'spett') {
      const vuole = !(spettDopo ?? spett);
      chiudiPillola();
      conferma(vuole
        ? { e: '👀', titolo: 'Modalità spettatore?', testo: 'Non giochi e non prendi punti, ma vedi tutto, mandi emote e fai il pronostico. Puoi tornare quando vuoi.', si: '👀 Guardo e basta', no: 'No, gioco' }
        : { e: '🙋', titolo: 'Torni a giocare?', testo: 'Rientri nei giochi (se una partita è già partita, dalla prossima).', si: '🙋 Sì, gioco!', no: 'Resto a guardare' })
        .then(ok => { if (ok) { vibrate(20); room?.send({ t: 'spettatore', on: vuole }); } });
      return;
    }
    vibrate(10);
    // le altre voci chiudono la pillola da sole
    if (m === 'admin') { chiudiPillola(); if (foglioAperto() !== 'admin') apriFoglio('admin'); }
    else if (m === 'pausa') { chiudiPillola(); capoCmd({ cmd: 'pause' }); }
    else if (m === 'voto') { chiudiPillola(); rifaiVoto(); }
  };
}
$('#b-capo').onclick = () => { sfx.pop(); $('#em-tray').classList.add('hidden'); giraFoglio(foglioAperto() === 'admin' ? 'admin' : 'capo'); };
$('#b-pil').onclick = e => {
  if (foglioAperto() === 'admin' && !sonoCapo()) { sfx.pop(); return chiudiFoglio(); }   // senza 👑 la ✕ è qui
  e.stopPropagation(); sfx.pop();
  if ($('#capo-pillola:not(.chiude)')) chiudiPillola(); else apriPillola();
};
// toccare QUALSIASI altra cosa fuori dalla pillola la chiude (segnalazione 19/12): restano aperte solo
// i due volumi (dentro la pillola) e l'ingranaggio, che la apre e la richiude
document.addEventListener('pointerdown', e => {
  const t = $('#capo-pillola:not(.chiude)'); if (!t) return;
  if (t.contains(e.target) || e.target.closest('#b-pil')) return;
  chiudiPillola();
}, true);
// finestrella di conferma
function conferma({ e = '❓', titolo, testo = '', si = 'Sì', no = 'Annulla' }) {
  return new Promise(ok => {
    const d = document.createElement('div');
    d.className = 'fus-chiede';
    d.innerHTML = `<div class="fus-box"><div class="fus-e">${e}</div><h2>${esc(titolo)}</h2><p>${esc(testo)}</p>
      <div class="conf-btn"><button class="btn big giallo" data-r="1">${esc(si)}</button><button class="btn panna" data-r="0">${esc(no)}</button></div></div>`;
    document.body.appendChild(d);
    d.onclick = ev => { const b = ev.target.closest('[data-r]'); if (!b && ev.target !== d) return; d.remove(); sfx.pop(); ok(b?.dataset.r === '1'); };
  });
}
function votoCapo(m) {
  $('#cvp-t').textContent = 'Tocca chi vuoi votare';
  $('#cvp-grid').innerHTML = m.candidati.map(c => `<button class="cvp-c" data-id="${c.id}">${renderBust(c.avatar, { size: 64 })}<b>${esc(c.name)}${c.id === pid ? ' (tu)' : ''}</b></button>`).join('');
  $('#cvp-grid').querySelectorAll('.cvp-c').forEach(b => b.onclick = () => {
    $$('#cvp-grid .cvp-c').forEach(x => x.classList.toggle('sel', x === b));
    room?.send({ t: 'capo-vota', id: b.dataset.id }); vibrate(30); sfx.pop();
    $('#cvp-t').textContent = 'Voto mandato! Puoi ancora cambiarlo';
  });
  $('#capo-voto').classList.remove('hidden');
  vibrate([80, 40, 80]);
}

// ------------------------------------------------------------
//  👑 pannello del creatore (solo Marco: la TV lo manda solo a lui). Niente vantaggi in partita.
// ------------------------------------------------------------
let admin = null, pinAdminProvato = null;
function sbloccaAdmin(pin) { pinAdminProvato = pin; room?.send({ t: 'admin', cmd: 'sblocca', pin }); }

// ------------------------------------------------------------
//  🔑 PIN personale
// ------------------------------------------------------------
// tastierino a 4 cifre: chiama fine(pin) alla quarta cifra
function tastierino(box, fine) {
  let v = '';
  box.innerHTML = `<div class="pin-pallini">${'<i></i>'.repeat(4)}</div><p class="pin-msg"></p>
    <div class="pin-tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, '⌫'].map(k => k === 'x' ? '<span></span>' : `<button data-k="${k}">${k}</button>`).join('')}</div>`;
  const disegna = () => box.querySelectorAll('.pin-pallini i').forEach((i, n) => i.classList.toggle('pieno', n < v.length));
  box.querySelector('.pin-tasti').onclick = e => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (k == null) return;
    vibrate(15); sfx.pop();
    if (k === '⌫') v = v.slice(0, -1); else if (v.length < 4) v += k;
    disegna();
    if (v.length === 4) { const pin = v; setTimeout(() => fine(pin), 120); }
  };
  return {
    reset(msg = '', errore = false) {
      v = ''; disegna(); const m = box.querySelector('.pin-msg'); m.textContent = msg; m.classList.toggle('err', errore);
      if (errore) { const p = box.querySelector('.pin-pallini'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); vibrate([60, 40, 60]); }
    },
  };
}
// "Chi sei?": le facce di chi ha già un PIN + "Sono nuovo"
let pinScelto = null, pinPad = null;
function chiSei(profili) {
  screen('p-chi');
  const box = $('#p-chi');
  box.innerHTML = `<h1 class="ptitle">Chi sei? 👀</h1>
    <div class="chi-grid">${profili.map(g => `<button class="cvp-c" data-id="${esc(g.id)}">${renderBust(g.avatar, { size: 64 })}<b>${esc(g.nome)}</b><small>${g.monete} 💰</small></button>`).join('')}</div>
    <button class="btn big menta stick" id="b-nuovo">🙋 Sono nuovo</button>`;
  box.querySelectorAll('.chi-grid .cvp-c').forEach(b => b.onclick = () => {
    sfx.pop(); const g = profili.find(x => x.id === b.dataset.id); pinScelto = g;
    box.innerHTML = `<button class="pin-indietro" id="pin-ind">‹ Indietro</button><div class="pin-chi">${renderBust(g.avatar, { size: 96 })}<h2>${esc(g.nome)}</h2></div>
      <p class="hint">Metti il tuo PIN</p><div class="pin-box"></div>`;
    pinPad = tastierino(box.querySelector('.pin-box'), pin => room.send({ t: 'pin-entra', id: g.id, pin }));
    $('#pin-ind').onclick = () => { sfx.pop(); chiSei(profili); };
  });
  $('#b-nuovo').onclick = () => { sfx.pop(); profile ? hello() : editProfile(true); };
}
// il nickname scelto è già di qualcuno col PIN: "Sei tu?" → PIN, oppure cambia nome
function nomePreso(m) {
  screen('p-chi');
  const box = $('#p-chi');
  box.innerHTML = `<div class="pin-chi">${renderBust(m.avatar, { size: 96 })}<h2>${esc(m.nome)}</h2></div>
    <p class="hint">C'è già un <b>${esc(m.nome)}</b> con il PIN. Sei tu? Mettilo per ritrovare monete e look.</p><div class="pin-box"></div>
    <button class="btn panna" id="b-altro-nome">No, non sono io: cambio nome</button>`;
  pinPad = tastierino(box.querySelector('.pin-box'), pin => room.send({ t: 'pin-entra', id: m.id, pin }));
  $('#b-altro-nome').onclick = () => { sfx.pop(); pinPad = null; editProfile(true); };
}
function esitoPin(m) {
  if (!m.ok) {
    if (!pinPad) return;
    return pinPad.reset(m.bloccato ? `Troppi tentativi: riprova tra ${m.bloccato} s` : `PIN sbagliato${m.resto ? ` (ancora ${m.resto} tentativi)` : ''}`, true);
  }
  // sono io! prendo il mio vecchio pid e il mio profilo
  pid = m.pid; store.setItem('caciara-pid', pid); store.setItem('caciara-ha-pin', pid);   // da qui in poi questo telefono non lo richiede
  profile = { name: m.name, avatar: m.avatar && (!m.avatar.pg || PG.personaggi?.[m.avatar.pg]) ? m.avatar : (profile?.avatar || randomAvatar()) };
  store.setItem('caciara-profilo', JSON.stringify(profile));
  pinPad = null; vibrate([30, 30, 30]); sfx.join();
  toast(`👋 Bentornato ${esc(m.name)}!`, 2500);
  hello();
}
// scegli il PIN (due volte); "Più tardi" non lo richiede fino al prossimo avvio
function scegliPin(azzerato, forza) {
  if (sessionStorage.getItem('caciara-pin-dopo') && !azzerato && !forza) return;
  document.querySelector('.pin-modale')?.remove();
  const d = document.createElement('div');
  d.className = 'fus-chiede pin-modale';
  d.innerHTML = `<div class="fus-box"><div class="fus-e">🔑</div><h2>${azzerato ? 'PIN azzerato' : 'Scegli il tuo PIN'}</h2>
    <p class="pin-sub">4 cifre da ricordare: se cambi telefono tocchi la tua faccia, metti il PIN e ritrovi monete, look e storico.</p>
    <div class="pin-box"></div><button class="btn panna" id="pin-dopo">Più tardi</button></div>`;
  document.body.appendChild(d);
  let primo = null;
  const pad = tastierino(d.querySelector('.pin-box'), pin => {
    if (!primo) { primo = pin; d.querySelector('.pin-sub').textContent = 'Rimettilo per conferma'; return pad.reset(); }
    if (pin !== primo) { primo = null; d.querySelector('.pin-sub').textContent = 'Non coincidono: rimetti il PIN da capo'; return pad.reset('I due PIN erano diversi', true); }
    room?.send({ t: 'pin-imposta', pin }); d.remove();
  });
  d.querySelector('#pin-dopo').onclick = () => { sessionStorage.setItem('caciara-pin-dopo', '1'); sfx.pop(); d.remove(); };
}

// ------------------------------------------------------------
if (code.length === 4) connect(); else askCode();


// ------------------------------------------------------------
//  👤 Profilo: tocca il cerchio con l'avatar → nome, PIN, esci
// ------------------------------------------------------------
let padProfilo = null;
$('#me-av').parentElement.style.cursor = 'pointer';
$('#me-av').parentElement.onclick = () => { if (joined && me) { sfx.pop(); apriProfilo(); } };
function apriProfilo() {
  document.querySelector('.profilo-modale')?.remove();
  const haPin = !!borsa?.pin;
  const d = document.createElement('div');
  d.className = 'fus-chiede profilo-modale';
  d.innerHTML = `<div class="fus-box"><div class="pr-av">${renderBust(me.avatar, { size: 96 })}</div><h2>${esc(me.name)}</h2>
    <div class="pr-btn"><button class="btn panna" data-a="nome">✏️ Cambia nome o personaggio</button>
    <button class="btn panna" data-a="pin">🔑 ${haPin ? 'Cambia PIN' : 'Scegli il PIN'}</button>
    <button class="btn corallo" data-a="esci">🚪 Esci (logout)</button>
    <button class="btn panna" data-a="chiudi">Chiudi</button></div></div>`;
  document.body.appendChild(d);
  d.onclick = e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) { if (e.target === d) d.remove(); return; }
    sfx.pop();
    if (a === 'chiudi') return d.remove();
    if (a === 'nome') { d.remove(); return editProfile(false); }
    if (a === 'pin') return haPin ? cambiaPin(d) : (d.remove(), scegliPin(false, true));
    if (a === 'esci') {
      if (!haPin) return toast('🔑 Prima scegli un PIN, se no perdi monete e look', 3200);
      if (!confirm(`Esci da ${me.name}? Per rientrare servirà il PIN.`)) return;
      const st = isLocal ? sessionStorage : localStorage;
      for (const k of ['caciara-profilo', 'caciara-pid', 'caciara-ha-pin']) st.removeItem(k);
      sessionStorage.removeItem('caciara-pin-dopo'); location.reload();
    }
  };
}
// cambia PIN: prima quello vecchio, poi il nuovo due volte
function cambiaPin(d) {
  let vecchio = null, nuovo = null;
  d.querySelector('.fus-box').innerHTML = `<div class="fus-e">🔑</div><h2>Cambia PIN</h2><p class="pin-sub">Metti il PIN di adesso</p><div class="pin-box"></div><button class="btn panna" id="pr-no">Annulla</button>`;
  const sub = d.querySelector('.pin-sub');
  padProfilo = tastierino(d.querySelector('.pin-box'), pin => {
    if (!vecchio) { vecchio = pin; sub.textContent = 'Scegli il PIN nuovo'; return padProfilo.reset(); }
    if (!nuovo) { nuovo = pin; sub.textContent = 'Rimettilo per conferma'; return padProfilo.reset(); }
    if (pin !== nuovo) { nuovo = null; sub.textContent = 'Non coincidono: rimetti il PIN nuovo'; return padProfilo.reset('I due PIN erano diversi', true); }
    room?.send({ t: 'pin-cambia', vecchio, nuovo });
  });
  d.querySelector('#pr-no').onclick = () => d.remove();
}

initFogli({
  get me() { return me; }, get borsa() { return borsa; }, get stats() { return stats; }, get capo() { return capo; }, get admin() { return admin; }, get schermata() { return lastScreen; },
  get sonoCapo() { return !!sonoCapo(); },
  chiSono: () => postoLab ? null : ({ pid, profilo: profile, pin: store.getItem('caciara-ha-pin') === pid }),
  testi: () => admin?.lista?.find(g => g.io)?.testi || {},
  manda: m => room?.send(m), capoCmd, chiediStats: () => room?.send({ t: 'stats' }), temaTel: applicaTemaTel, tastierino, sbloccaAdmin,
  // finestre, emote, pausa, sudoku o tastiera aperte: i comandi del capo non si aprono da soli
  occupato: () => $('#p-main').classList.contains('hidden') || !!document.querySelector('.fus-chiede:not(.hidden), .em-tray:not(.hidden), .fg-velo, #velo-pausa, #sudoku, #capo-pillola') || !!document.activeElement?.matches('input, textarea'),
});

// ✨ avviso quando sul sito c'è una versione nuova: solo dove si mette il codice o in lobby, mai mentre si gioca
avvisaAggiornamenti({
  libero: () => {
    // al centro dello schermo dev'esserci la pagina: se c'è sopra una finestra (PIN, negozio, conferme) si aspetta
    const pagina = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.pscreen, #fg-capo')?.id;
    return pagina === 'p-code' || ((pagina === 'p-main' || pagina === 'fg-capo') && lastScreen?.view === 'lobby');
  },
  aggiorna: () => ricaricaTutto(),
});
