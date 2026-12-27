// ============================================================
//  phone.js — il telefono del giocatore (controller)
// ============================================================
import { adattaAuto } from './adatta.js';
adattaAuto();
import { joinRoom, randomId, isLocal } from './net.js';
import { renderAvatar, renderBust, PG, randomAvatar, normalizzaAvatar, haPersonaggi } from './avatar.js';
import { scansionaQR, leggiCodice, puoScansionare } from './scanner.js';
import { $, $$, el, esc, sfx, audio, vibrate, keepAwake, lasciaDormire, toast, confetti, bottoneSchermoIntero, ricaricaTutto } from './ui.js';
import { mountCreator } from './creator.js';
import { EMOTE, specialeDi } from './emote.js';
import { ascoltaErrori } from './errori.js';
import { avvisaAggiornamenti } from './avviso.js';
import { schermata, pausaScuro, sveglia } from './scuro.js';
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
  screen('p-profile');
  $('#prof-title').textContent = first ? 'Scegli chi sei' : 'Cambia nome o personaggio';
  $('#b-join').textContent = first ? 'Entra! 🎉' : 'Salva ✓';
  creator = mountCreator($('#creator'), { avatar: profile?.avatar, name: profile?.name || '' });
  $('#b-join').onclick = () => {
    const name = creator.name;
    if (!name) { const i = $('.cr-name'); i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake'); i.focus(); vibrate(100); return; }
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
    case 'admin': admin = m; $('#b-admin').classList.remove('hidden');
      { const ricordato = !postoLab && localStorage.getItem('caciara-admin-pin'); if (!m.sbloccato && ricordato && !pinAdminProvato) { pinAdminProvato = ricordato; room?.send({ t: 'admin', cmd: 'sblocca', pin: ricordato }); } }   // il telefono si ricorda il PIN: sblocca da solo
      if (document.querySelector('.admin-modale')) disegnaAdmin();
      break;
    case 'admin-sblocco': if (!m.ok) { localStorage.removeItem('caciara-admin-pin'); pinAdminProvato = null; padAdmin?.reset('PIN sbagliato', true); } else { if (pinAdminProvato) localStorage.setItem('caciara-admin-pin', pinAdminProvato); pinAdminProvato = null; toast('🛠️ Pannello sbloccato', 1500); vibrate([30, 30, 30]); } break;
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
      render(m);
      break;
    case 'capo': capo = m; disegnaCapo(); break;
    case 'spett-stato': spett = !!m.on; spettDopo = m.dopo; aggiornaPillola(); aggiornaSudoku(); break;
    case 'portafoglio': borsa = m; aggiornaSudoku(); disegnaBorsa(); applicaTemaTel(); if (!$('#negozio').classList.contains('hidden')) disegnaNegozio(); break;
    case 'negozio-esito': if (m.ok && m.scatola?.vinto) apriScatolaTel(m); else { toast(m.msg, m.premi?.length ? 3200 : 1800); vibrate(m.ok ? [30, 30, 60] : 120); } break;
    case 'impresa': vibrate([60, 40, 60, 40, 160]); conferma({ e: '🎯', titolo: 'Impresa completata!', testo: m.lista.map(o => `${o.e} ${o.nome}`).join(', ') + ' è nel tuo armadio: aprilo dal 🛍️ e indossalo!', si: 'Evvai!', no: 'Dopo' }).then(ok => ok && apriNegozio('negozio')); break;
    case 'stats': stats = m.dati || false; if (!$('#negozio').classList.contains('hidden') && tabNg === 'stats') disegnaNegozio(); break;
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
let borsa = null, tabNg = 'negozio', stats = null;
const ORDINE_LIV = { comune: 0, raro: 1, epico: 2, leggendario: 3, creatore: 4 };
const LIV = { comune: 'Comune', raro: 'Raro', epico: 'Epico', leggendario: 'Leggendario', creatore: 'Creatore' };
const TIPI = { scatola: '🎁 Scatole a sorpresa', animale: '🐾 Animali da compagnia', tema: '📱 Tema del tuo telefono', cornice: '🖼️ Cornici', nome: '🌈 Colore del nome', mossa: '💃 Movenze in lobby', podio: '🏆 Sfondo del podio', titolo: '🏷️ Titoli sotto il nome', aura: '✨ Aure attorno al busto', sfondo: '🎨 Sfondo del cerchio', fumetto: '💬 Fumetti in lobby', festa: '🎆 Festa sul podio', firma: '👑 Firma nelle foto' };
// anteprima dell'oggetto (stesse classi della TV, da theme.css)
const anteprima = o => o.tipo === 'cornice' ? `<span class="ng-cor cornice-${o.css}"><i>${o.e}</i></span>`
  : o.tipo === 'nome' ? `<span class="ng-nome nome-${o.css}"><i><b>${esc(me?.name || 'Nome')}</b></i></span>`
  : o.tipo === 'mossa' ? `<span class="ng-mossa mossa-${o.css}"><i>${o.e}</i></span>`
  : o.tipo === 'podio' ? `<span class="ng-pod podio-${o.css}"><b>1</b></span>`
  : o.tipo === 'tema' ? `<span class="ng-tel tematel-${o.css}"><i>${o.e}</i></span>`
  : o.tipo === 'animale' ? `<span class="ng-pet"><i class="pet pet-${o.anim || 'salta'}"${o.cicla ? ` data-cicla="${o.cicla.join(' ')}"` : ''}${o.tinta ? ` style="filter:${o.tinta}"` : ''}>${o.e}</i></span>`
  : o.tipo === 'aura' ? `<span class="ng-aura"><span class="aura aura-${o.css}"><i></i><i></i><i></i><i></i><i></i><i></i></span><b>🙂</b></span>`
  : o.tipo === 'sfondo' ? `<span class="ng-sfo sfondo-${o.css}"><i>${o.e}</i></span>`
  : o.tipo === 'fumetto' ? `<span class="ng-fum"><i>${esc(o.libero ? (admin?.lista?.find(g => g.io)?.testi?.fumetto || o.frase) : o.frase)}</i></span>`
  : o.tipo === 'festa' ? `<span class="ng-festa"><span class="festa festa-${o.css}"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><b>${o.e}</b></span>`
  : `<span class="e">${o.e}</span>`;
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
function apriNegozio(tab) {
  if (tab) tabNg = tab;
  $('#negozio').classList.remove('hidden');
  if (tabNg === 'stats') room?.send({ t: 'stats' });
  disegnaNegozio();
}
function disegnaNegozio() {
  const b = borsa || { monete: 0, possiede: [], indossa: {}, negozio: [], collezioni: [] };
  const box = $('#negozio .ng-box');
  const scroll = box.scrollTop;
  const tabs = `<div class="ng-tabs">${[['negozio', '🛍️ Negozio'], ['guardaroba', '👗 Guardaroba'], ['collezioni', '🏆 Collezioni'], ['stats', '📊 Statistiche']].map(([k, l]) => `<button data-tab="${k}" class="${k === tabNg ? 'on' : ''}"><i>${l.split(' ')[0]}</i>${l.split(' ')[1]}</button>`).join('')}</div>`;
  let corpo = '';
  if (tabNg === 'negozio' || tabNg === 'guardaroba') {
    const guard = tabNg === 'guardaroba';
    const carta = o => {
      const mio = b.possiede.includes(o.id), su = b.indossa[o.tipo] === o.id, puoi = b.monete >= o.prezzo;
      const nota = su ? '✅ Indossato' : mio ? 'Tocca per indossare' : o.solo ? '👑 Esclusivo' : o.raro ? '💎 Solo nelle scatole' : o.premio ? '🏆 Premio collezione' : o.impresa ? '🎯 Premio impresa' : o.prezzo + ' 💰';
      const cls = [o.solo && 'solo', o.raro && 'raro', o.premio && 'premio', o.impresa && 'impresa', (o.raro || o.premio || o.impresa) && !mio && 'bloccato', o.tipo === 'scatola' && 'box', mio && 'mio', su && 'su', !mio && !o.raro && !o.premio && !o.impresa && !puoi && 'caro'].filter(Boolean).join(' ');
      const lv = LIV[o.liv];
      return `<button class="ng-o ${cls} liv-${o.liv || 'comune'}" data-o="${o.id}">${lv && o.tipo !== 'scatola' ? `<em class="ng-liv">${lv}</em>` : ''}${anteprima(o)}<b>${esc(o.nome)}</b><small>${nota}</small></button>`;
    };
    // 🛍️ negozio: solo quello che NON hai ancora (le scatole si consumano, restano) · 👗 guardaroba: quello che hai
    const visibile = o => guard ? b.possiede.includes(o.id) && o.tipo !== 'scatola' : (o.tipo === 'scatola' || !b.possiede.includes(o.id));
    corpo = Object.entries(TIPI).map(([t, nome]) => {
      const lista = b.negozio.filter(o => o.tipo === t && visibile(o)).sort((x, y) => (ORDINE_LIV[x.liv] ?? 0) - (ORDINE_LIV[y.liv] ?? 0) || (x.prezzo || 0) - (y.prezzo || 0));   // dal più comune al più raro (poi per prezzo); gli esclusivi del creatore SEMPRE in fondo
      return lista.length ? `<h3>${nome}</h3><div class="ng-griglia">${lista.map(carta).join('')}</div>` : '';
    }).join('') || `<div class="st-vuoto">${guard ? 'Il guardaroba è vuoto: compra qualcosa nel negozio! 🛍️' : 'Hai comprato tutto! 🎉'}</div>`;
  } else if (tabNg === 'collezioni') {
    const nomeDi = id => { const o = b.negozio.find(x => x.id === id); return o ? `${o.e} ${o.nome}` : id; };
    corpo = `<h3>🏆 Collezioni</h3>
    ${(b.collezioni || []).map(c => {
      const ha = c.pezzi.filter(id => b.possiede.includes(id)).length, fatta = b.possiede.includes(c.premio);
      return `<div class="ng-col ${fatta ? 'fatta' : ''}"><div class="tt"><span>${c.e}</span>${esc(c.nome)}<small>${fatta ? '✅ Completa' : `${ha}/${c.pezzi.length}`}</small></div>
        <div class="pezzi">${c.pezzi.map(id => `<i class="${b.possiede.includes(id) ? 'ok' : ''}">${esc(nomeDi(id))}</i>`).join('')}</div>
        <div class="premio">🏆 Premio: ${esc(nomeDi(c.premio))}</div></div>`;
    }).join('')}
    <h3>🎭 Set a tema</h3>
    ${(b.set || []).map(st => {
      const ha = st.pezzi.filter(id => b.possiede.includes(id)).length, su = st.pezzi.every(id => Object.values(b.indossa).includes(id));
      return `<div class="ng-col set ${su ? 'fatta' : ''}"><div class="tt"><span>${st.e}</span>${esc(st.nome)}<small>${su ? '✨ Indossato!' : `${ha}/${st.pezzi.length}`}</small></div>
        <div class="pezzi">${st.pezzi.map(id => `<i class="${b.possiede.includes(id) ? 'ok' : ''}">${esc(nomeDi(id))}</i>`).join('')}</div></div>`;
    }).join('')}
    <h3>🎯 Imprese</h3>
    ${(b.imprese || []).map(im => {
      const fatta = im.val >= im.ob;
      return `<div class="ng-imp ${fatta ? 'fatta' : ''}"><span>${im.e}</span><div><b>${esc(im.nome)}</b><div class="barra"><i style="width:${Math.round(im.val / im.ob * 100)}%"></i></div><small>${fatta ? '✅ Fatto · ' : `${im.val}/${im.ob} · `}🎁 ${esc(nomeDi(im.premio))}</small></div></div>`;
    }).join('') || '<p class="ng-sub">Gioca una partita per vedere le imprese.</p>'}`;
  } else {
    const st = stats;
    if (!st) corpo = `<div class="st-vuoto">${stats === false ? 'Ancora niente: gioca una partita e torna qui! 🎲' : 'Carico le tue statistiche… ⏳'}</div>`;
    else {
      const pc = n => st.partite ? Math.round(n / st.partite * 100) + '%' : '—';
      const riga = (e, t, sub) => `<div class="st-r"><span class="e">${e}</span><div><b>${t}</b><small>${sub}</small></div></div>`;
      corpo = `<div class="st-grid">
        <div class="st-n"><b>${st.partite}</b><small>Partite</small></div><div class="st-n"><b>${st.vittorie}</b><small>Vittorie · ${pc(st.vittorie)}</small></div><div class="st-n"><b>${st.podi}</b><small>Podi · ${pc(st.podi)}</small></div>
        <div class="st-n"><b>${st.serate}</b><small>Serate</small></div><div class="st-n"><b>${st.serieMax}</b><small>Serie record 🔥</small></div><div class="st-n"><b>${st.ultimi}</b><small>Volte ultimo 🐈‍⬛</small></div>
        <div class="st-n"><b>${st.punti}</b><small>Punti totali</small></div><div class="st-n"><b>${st.oggetti}/${st.oggettiTot}</b><small>Oggetti</small></div><div class="st-n"><b>${st.collezioni}/${st.collezioniTot}</b><small>Collezioni</small></div></div>
        ${st.preferito ? riga(st.preferito.icona, `Gioco preferito: ${esc(st.preferito.nome)}`, `giocato ${st.preferito.n} ${st.preferito.n === 1 ? 'volta' : 'volte'}`) : ''}
        ${st.migliore ? riga('🏆', `Il tuo forte: ${esc(st.migliore.nome)}`, `vinte ${st.migliore.vinte} su ${st.migliore.n}`) : ''}
        ${st.nemesi ? riga('😈', `La tua nemesi: ${esc(st.nemesi.nome)}`, `ti ha battuto ${st.nemesi.sopra} ${st.nemesi.sopra === 1 ? 'volta' : 'volte'} (tu lui/lei ${st.nemesi.sotto})`) : ''}
        ${st.vittima ? riga('😇', `La tua vittima: ${esc(st.vittima.nome)}`, `l'hai battuto/a ${st.vittima.sotto} ${st.vittima.sotto === 1 ? 'volta' : 'volte'}`) : ''}
        ${st.medaglie.length ? riga('🎖️', 'Medaglie', st.medaglie.map(m => `${esc(m.nome)} ×${m.n}`).join(' · ')) : ''}
        ${st.giochi.length > 1 ? riga('🎲', 'I tuoi giochi', st.giochi.map(g => `${g.icona} ${g.n}`).join('  ')) : ''}`;
    }
  }
  box.innerHTML = `<div class="ng-top"><h2>${tabNg === 'stats' ? '📊 Tu' : tabNg === 'collezioni' ? '🏆 Collezioni' : tabNg === 'guardaroba' ? '👗 Guardaroba' : '🛍️ Negozio'}</h2><span class="ng-mon">${b.monete} 💰</span><button class="btn round panna" id="ng-x">✕</button></div>${tabs}${corpo}`;
  box.scrollTop = scroll;
  $('#ng-x').onclick = () => $('#negozio').classList.add('hidden');
  box.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => { sfx.click(); tabNg = x.dataset.tab; box.scrollTop = 0; if (tabNg === 'stats') room?.send({ t: 'stats' }); disegnaNegozio(); box.scrollTop = 0; });
  box.querySelectorAll('[data-o]').forEach(x => x.onclick = () => {
    const o = b.negozio.find(z => z.id === x.dataset.o); if (!o) return;
    const mio = b.possiede.includes(o.id);
    if (!mio && o.raro) { toast('💎 Questo esce solo dalle scatole a sorpresa', 1800); return; }
    if (!mio && o.premio) { tabNg = 'collezioni'; disegnaNegozio(); toast('🏆 Completa la collezione per averlo', 1800); return; }
    if (!mio && o.impresa) { tabNg = 'collezioni'; disegnaNegozio(); toast('🎯 Si sblocca con un\'impresa: guarda la lista', 1800); return; }
    if (!mio && b.monete < o.prezzo) { toast(`Ti mancano ${o.prezzo - b.monete} 💰`, 1500); vibrate(80); return; }
    if (!mio && o.solo) return room?.send({ t: 'negozio', id: o.id });   // 👑 esclusivi del creatore: gratis, subito
    if (o.tipo === 'scatola') return conferma({ e: o.e, titolo: `Aprire ${o.nome}?`, testo: `Costa ${o.prezzo} 💰 (ne hai ${b.monete}). Dentro c'è un oggetto che non hai. ${o.scatola?.max > 1000 ? 'Probabilità: 🌟 leggendario 20% · 🟣 epico 35% · 🔵 raro 35% · ⚪ comune 10%' : 'Probabilità: 🌟 leggendario 3% · 🟣 epico 7% · 🔵 raro 30% · ⚪ comune 60%'}.`, si: '🎁 Apri!', no: 'No' }).then(ok => ok && room?.send({ t: 'negozio', id: o.id }));
    if (!mio) conferma({ e: o.e, titolo: `Comprare ${o.nome}?`, testo: `Costa ${o.prezzo} 💰 (ne hai ${b.monete})`, si: '🛒 Compra', no: 'No' }).then(ok => ok && room?.send({ t: 'negozio', id: o.id }));
    else room?.send({ t: 'negozio', id: o.id });
  });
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
      <div class="lobby-tasti"><button class="btn panna" id="b-edit">✏️ Cambia personaggio</button>${me?.local || postoLab ? '' : '<button class="btn panna" id="b-stats">📊 Le tue statistiche</button>'}</div>
      <div id="capo-lobby"></div>
    </div>`;
    $('#b-edit').onclick = () => editProfile(false);
    if ($('#b-stats')) $('#b-stats').onclick = () => { sfx.pop(); apriNegozio('stats'); };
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
$('#b-ng').onclick = () => { sfx.pop(); $('#em-tray').classList.add('hidden'); apriNegozio(); };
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
  $('#b-capo').classList.toggle('hidden', !joined);
  $('#b-capo').classList.toggle('capobtn', sonoCapo());
  if (!sonoCapo()) $('#capo-tray').classList.add('hidden');
  aggiornaPillola();
  disegnaVeloPausa();
  const box = $('#capo-lobby');
  if (box) {
    // senza capo (o capo scollegato) chiunque può far partire il voto; altrimenti solo il capo, dalla 👑 in alto
    const libero = !capo?.nome || capo.online === false;
    // si ridisegna solo se cambia davvero qualcosa (il volume della musica del capo arriva a raffica e faceva lampeggiare la card)
    const firma = JSON.stringify([capo?.attivo, sonoCapo(), capo?.nome, libero, capo?.voto, capo?.avatar]);
    if (box.dataset.firma === firma) { if (!$('#capo-tray').classList.contains('hidden')) pannelloCapo(); return; }
    box.dataset.firma = firma;
    if (!capo?.attivo) box.innerHTML = '';
    else if (sonoCapo()) box.innerHTML = `<div class="capo-io"><b>👑 Sei il capo lobby!</b><small>Scegli il gioco e mandalo avanti da qui</small></div>
      <button class="btn big giallo capo-apri" id="b-capo-apri">🎮 Comandi da capo</button>`;
    else if (capo.nome && !libero) box.innerHTML = `<div class="capo-chi">
        <div class="capo-chi-av">${capo.avatar ? renderBust(capo.avatar, { size: 54 }) : ''}<i>👑</i></div>
        <div class="capo-chi-t"><small>Capo lobby</small><b>${esc(capo.nome)}</b></div></div>`;
    else box.innerHTML = capo.voto ? '' : `<button class="btn big giallo" id="b-vota-capo">👑 Votate il capo lobby</button>`;
    const b = $('#b-vota-capo');
    if (b) b.onclick = () => { sfx.pop(); vibrate(20); room?.send({ t: 'capo-avvia' }); };
    const a = $('#b-capo-apri');
    if (a) a.onclick = () => { sfx.pop(); pannelloCapo(); $('#capo-tray').classList.remove('hidden'); };
  }
  if (!$('#capo-tray').classList.contains('hidden')) pannelloCapo();
}
const capoCmd = m => { vibrate(25); sfx.pop(); room?.send({ t: 'capo-cmd', ...m }); };
function pannelloCapo() {
  const st = capo?.stato, box = $('#capo-box');
  if (!st) { box.innerHTML = '<p class="capo-vuoto">Aspetto la TV…</p>'; return; }
  const bt = (cmd, label, cls = 'panna', extra = '') => `<button class="btn ${cls}" data-cmd="${cmd}" ${extra}>${label}</button>`;
  let h = '';
  if (st.waitingNext || st.overlay === 'scores' || st.overlay === 'podium') h += bt('next', '⏭️ Avanti', 'big menta capo-avanti');
  if (st.rivincita) h += bt('rivincita', `🔁 Rivincita · ${st.rivincita.icona} ${esc(st.rivincita.nome)}`, 'big giallo');
  if (st.screen === 'lobby') {
    h += `<p class="capo-t">Scegli il gioco</p><div class="capo-giochi">${st.games.map(g => `<button class="capo-g ${g.id === st.selected ? 'sel' : ''}" data-g="${g.id}" style="--gc:${g.colore || '#B98BFF'}"><span>${g.icona}</span><small>${esc(g.nome)}</small></button>`).join('')}</div>`;
    h += bt('slot', '🎰 Gioco a caso', 'giallo', st.overlay ? 'disabled' : '');
    if (st.vetrina) h += bt('griglia', '▦ Tutti i giochi sulla TV');
    h += bt('start', '▶ Inizia', 'big menta', st.puoIniziare && !st.overlay ? '' : 'disabled');
    h += (st.strumenti || []).map(s => `<button class="btn lilla" data-str="${s.id}" ${s.ok ? '' : 'disabled'}>${s.icona} ${esc(s.nome)}</button>`).join('');
    h += `<div class="capo-riga">${bt('foto-ricordo', '📸 Foto ricordo', 'panna', st.overlay ? 'disabled' : '')}${bt('wrapped', '🎁 Wrapped', 'panna', st.overlay ? 'disabled' : '')}</div>`;
    h += `<div class="capo-riga">${st.torneo === null ? bt('torneo:inizia', '🏆 Attiva torneo') : bt('torneo:classifica', '🏆 Classifica torneo') + bt('torneo:chiudi', '🏁 Chiudi torneo', 'corallo')}</div>`;
  } else if (st.screen === 'game' && st.game) {
    h += `<p class="capo-t">${st.game.icona} ${esc(st.game.nome)}</p>`;
    if (!st.waitingNext) h += bt('next', '⏭️ Avanti', 'big menta capo-avanti');
    if (st.game.controls.length) h += `<div class="capo-ctl">${st.game.controls.map(c => `<button class="btn ${c.style || 'panna'}" data-a="${esc(c.id)}">${c.icon ? c.icon + ' ' : ''}${esc(c.label)}</button>`).join('')}</div>`;
    h += `<div class="capo-riga">${bt('pause', st.paused ? '▶️ Riprendi' : '⏸️ Pausa', st.paused ? 'giallo' : 'panna')}${bt('scores', '📊 Classifica')}</div>`;
    h += bt('lobby', '🏠 Torna alla lobby', 'corallo sm');
  }
  box.innerHTML = h;
  box.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => {
    const [cmd, azione] = b.dataset.cmd.split(':');
    if (cmd === 'lobby' && !confirm('Tornare alla lobby? Il gioco in corso finisce.')) return;
    if (azione === 'chiudi' && !confirm('Chiudere il torneo con il podio finale?')) return;
    if (cmd === 'wrapped' && !confirm('Chiudere la serata e vedere la CACIARA Wrapped sulla TV?')) return;
    capoCmd({ cmd, azione });
  });
  box.querySelectorAll('[data-g]').forEach(b => b.onclick = () => capoCmd({ cmd: 'select', id: b.dataset.g }));
  box.querySelectorAll('[data-str]').forEach(b => b.onclick = () => capoCmd({ cmd: 'start', id: b.dataset.str }));
  box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => capoCmd({ cmd: 'action', id: b.dataset.a }));
}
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
  if (!sonoCapo()) return occhi;
  return [...occhi,
    ['comandi', '🎮', 'Comandi da capo'],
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
    if (m === 'comandi') { chiudiPillola(); pannelloCapo(); $('#capo-tray').classList.remove('hidden'); }
    else if (m === 'pausa') { chiudiPillola(); capoCmd({ cmd: 'pause' }); }
    else if (m === 'voto') { chiudiPillola(); rifaiVoto(); }
  };
}
$('#b-capo').onclick = e => {
  e.stopPropagation(); sfx.pop();
  if ($('#capo-pillola:not(.chiude)')) chiudiPillola(); else apriPillola();
};
// toccare QUALSIASI altra cosa fuori dalla pillola la chiude (segnalazione 19/12): restano aperte solo
// i due volumi (dentro la pillola) e l'ingranaggio, che la apre e la richiude
document.addEventListener('pointerdown', e => {
  const t = $('#capo-pillola:not(.chiude)'); if (!t) return;
  if (t.contains(e.target) || e.target.closest('#b-capo')) return;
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
$('#capo-x').onclick = () => $('#capo-tray').classList.add('hidden');
$('#capo-tray').onclick = e => { if (e.target.id === 'capo-tray') $('#capo-tray').classList.add('hidden'); };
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
let admin = null, padAdmin = null, pinAdminProvato = null;
$('#b-admin').onclick = () => { sfx.pop(); apriAdmin(); };
function apriAdmin() {
  document.querySelector('.admin-modale')?.remove();
  const d = document.createElement('div');
  d.className = 'fus-chiede admin-modale';
  d.onclick = e => { if (e.target === d) d.remove(); };
  document.body.appendChild(d);
  disegnaAdmin();
}
function disegnaAdmin() {
  const d = document.querySelector('.admin-modale'); if (!d || !admin) return;
  if (!admin.sbloccato) {   // prima volta in questa serata: rimetti il PIN
    if (d.querySelector('.adm-pin')) return;
    d.innerHTML = `<div class="fus-box adm-pin"><div class="fus-e">🛠️</div><h2>Pannello del creatore</h2><p>Rimetti il tuo PIN per sbloccarlo</p><div class="pin-box"></div><button class="btn panna" id="adm-no">Annulla</button></div>`;
    padAdmin = tastierino(d.querySelector('.pin-box'), pin => { pinAdminProvato = pin; room?.send({ t: 'admin', cmd: 'sblocca', pin }); });
    d.querySelector('#adm-no').onclick = () => d.remove();
    return;
  }
  padAdmin = null;
  const testo = d.querySelector('#adm-testo')?.value || '';
  const testoTit = d.querySelector('#adm-titolo')?.value, testoFum = d.querySelector('#adm-fumetto')?.value, mioT = admin.lista.find(g => g.io)?.testi || {};
  const scroll = d.querySelector('.adm-box')?.scrollTop || 0, giaAperto = !!d.querySelector('.adm-box');
  d.innerHTML = `<div class="fus-box adm-box${giaAperto ? ' senza-anim' : ''}"><div class="adm-top"><h2>🛠️ Creatore</h2><button class="btn round panna" data-a="x">✕</button></div>
    <div class="adm-sez">📣 Annuncio sulla TV</div>
    <div class="adm-ann"><input id="adm-testo" maxlength="80" placeholder="Scrivi un messaggio…" value="${esc(testo)}"><button class="btn giallo" data-a="annuncio">Manda</button></div>
    <div class="adm-sez">🎉 Effetti sulla TV</div>
    <div class="adm-riga"><button class="btn panna" data-a="coriandoli">🎉 Coriandoli</button></div>
    <div class="adm-emo">${['🎉', '💰', '❤️', '🔥', '😂', '🍕', '⭐', '👑', '💩', '🎈'].map(e => `<button data-a="pioggia" data-e="${e}">${e}</button>`).join('')}</div>
    <div class="adm-sez">🎮 Serata</div>
    <div class="adm-riga">${admin.schermo === 'game'
      ? `<button class="btn panna" data-a="pausa">${admin.pausa ? '▶️ Riprendi' : '⏸️ Pausa'}</button><button class="btn panna" data-a="lobby">🏠 Torna alla lobby</button>`
      : `<button class="btn panna" data-a="slot">🎰 Gioco a caso</button><button class="btn panna" data-a="foto-ricordo">📸 Foto ricordo</button><button class="btn panna" data-a="wrapped">🎁 Wrapped</button>`}
      <button class="btn panna" data-a="tema">🎨 Cambia tema</button><button class="btn panna" data-a="emote-mute">${admin.emoteMute ? '🔔 Audio emote' : '🔕 Zitti le emote'}</button></div>
    <div class="adm-riga"><button class="btn giallo" data-a="monete-tutti">💰 +50 a tutti</button><button class="btn panna" data-a="aggiorna">🔄 Aggiorna tutti</button><button class="btn panna" data-a="nuovo-codice">🔑 Nuovo codice</button></div>
    <div class="adm-sez">✍️ Il tuo titolo e il tuo fumetto</div>
    <div class="adm-ann"><input id="adm-titolo" maxlength="30" placeholder="Titolo sotto il nome" value="${esc(testoTit ?? mioT.titolo ?? '')}"><button class="btn giallo" data-a="testo-titolo">Salva</button></div>
    <div class="adm-ann"><input id="adm-fumetto" maxlength="60" placeholder="Frase del fumetto in lobby" value="${esc(testoFum ?? mioT.fumetto ?? '')}"><button class="btn giallo" data-a="testo-fumetto">Salva</button></div>
    <div class="adm-sez">🎵 La tua musica</div>
    <div class="adm-riga">${admin.musicaMia
      ? `<button class="btn panna" data-a="musica-gioco">🎮 Rimetti la musica del gioco</button><button class="btn panna" data-a="apri-music">🍎 Apri Apple Music</button>`
      : `<button class="btn giallo" data-a="musica-mia">🍎 Metto la mia (Apple Music)</button>`}</div>
    <div class="adm-sez">👥 Giocatori</div>
    ${admin.lista.map(g => `<div class="adm-g" data-id="${esc(g.id)}">
      <div class="adm-chi">${renderBust(g.avatar, { size: 44 })}<span><b>${esc(g.name)}${g.capo ? ' 👑' : ''}</b><small>${g.monete} 💰 · ${g.local ? '📺 senza telefono' : g.pin ? '🔑 PIN' : 'niente PIN'}${g.on || g.local ? '' : ' · scollegato'}</small></span></div>
      <div class="adm-az"><button data-a="monete" data-n="-50">−50</button><button data-a="monete" data-n="50">+50</button><button data-a="monete" data-n="200">+200</button>${g.local ? '' : '<button data-a="regalo">🎁</button>'}
      ${!admin.gm && !g.local && !g.capo ? '<button data-a="capo">👑</button>' : ''}${g.pin && !g.local ? `<button data-a="sudoku" class="${g.sudoku ? 'on' : ''}">🧩${g.sudoku ? ' sì' : ''}</button>` : ''}${g.pin ? '<button data-a="azzera-pin">🔑✕</button>' : ''}${g.io ? '' : '<button data-a="rimuovi" class="rosso">🚪</button>'}</div></div>`).join('')}
    </div>`;
  if (giaAperto) d.querySelector('.adm-box').scrollTop = scroll;
  d.querySelector('.adm-box').onclick = async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, id = b.closest('[data-id]')?.dataset.id;
    sfx.pop(); vibrate(20);
    if (a === 'x') return d.remove();
    if (a === 'musica-mia') { room?.send({ t: 'admin', cmd: 'musica-mia', on: true }); setTimeout(() => { location.href = 'music://'; }, 400); return; }
    if (a === 'musica-gioco') { room?.send({ t: 'admin', cmd: 'musica-mia', on: false }); return; }
    if (a === 'apri-music') { location.href = 'music://'; return; }
    if (a === 'annuncio') { const t = d.querySelector('#adm-testo').value.trim(); if (!t) return; room?.send({ t: 'admin', cmd: 'annuncio', testo: t }); d.querySelector('#adm-testo').value = ''; return toast('📣 Mandato sulla TV', 1500); }
    if (a === 'testo-titolo' || a === 'testo-fumetto') { const q = a === 'testo-titolo' ? 'titolo' : 'fumetto', t = d.querySelector(q === 'titolo' ? '#adm-titolo' : '#adm-fumetto').value.trim(); room?.send({ t: 'admin', cmd: 'testo-libero', quale: q, testo: t }); return toast(t ? '✍️ Salvato: mettilo dal 🛍️ (Guardaroba)' : '✍️ Svuotato', 1800); }
    if (a === 'pioggia') return room?.send({ t: 'admin', cmd: 'pioggia', e: b.dataset.e });
    if (a === 'suono') return room?.send({ t: 'admin', cmd: 'suono', s: b.dataset.s });
    if (a === 'lobby' && !(await conferma({ e: '🏠', titolo: 'Chiudere la partita e tornare alla lobby?', si: 'Sì, alla lobby' }))) return;
    if (a === 'wrapped' && !(await conferma({ e: '🎁', titolo: 'Fare la Wrapped e chiudere la serata?', si: 'Sì, Wrapped' }))) return;
    if (a === 'monete-tutti' && !(await conferma({ e: '💰', titolo: 'Regalare 50 💰 a tutti?', si: 'Sì, offro io' }))) return;
    if (a === 'rimuovi' && !(await conferma({ e: '🚪', titolo: 'Togliere questo giocatore?', si: 'Sì, togli' }))) return;
    if ((a === 'aggiorna' || a === 'nuovo-codice') && !(await conferma({ e: a === 'aggiorna' ? '🔄' : '🔑', titolo: a === 'aggiorna' ? 'Ricaricare tutti i dispositivi?' : 'Cambiare il codice della stanza?', si: 'Sì' }))) return;
    room?.send({ t: 'admin', cmd: a, id, n: Number(b.dataset.n) || 0 });
  };
}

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

// ✨ avviso quando sul sito c'è una versione nuova: solo dove si mette il codice o in lobby, mai mentre si gioca
avvisaAggiornamenti({
  libero: () => {
    // al centro dello schermo dev'esserci la pagina: se c'è sopra una finestra (PIN, negozio, conferme) si aspetta
    const pagina = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.pscreen')?.id;
    return pagina === 'p-code' || (pagina === 'p-main' && lastScreen?.view === 'lobby');
  },
  aggiorna: () => ricaricaTutto(),
});
