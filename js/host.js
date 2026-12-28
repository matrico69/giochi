// ============================================================
//  host.js — il "cervello" dello schermo principale
//  Gestisce: stanza, giocatori, punteggi, timer, game master,
//  e fa partire i giochi che stanno in /giochi
// ============================================================
import { adattaAuto } from './adatta.js';
adattaAuto();
import { createHost, randomCode, randomId, pageUrl, isLocal } from './net.js';
import { renderAvatar, renderBust, COLORI, lighter, PG, normalizzaAvatar } from './avatar.js';
import { avviaTrailer } from './trailer.js';
import { musica, suonaInGioco } from './musica.js';
import { impostaVolEmote, $, $$, el, esc, toast, confetti, sfx, audio, qrSvg, sleep, toggleFullscreen, ricaricaTutto, caricaSuoniCustom, bottoneSchermoIntero, keepAwake } from './ui.js';
import { mountCreator } from './creator.js';
import { creaPalco, esisteAvatar } from './palco.js';
import ELENCO from '../giochi/elenco.js';
import { ATTESA_EMOTE, trovaEmote, specialeDi, fusioniPer, trovaFusione, chiaveSkin } from './emote.js';
import { caricaAlbo, registraPartita, contaEmote, contaFusione, look, classiLook, compra, portafoglio, scheda, salvaAlbo, albo, haPin, impostaPin, controllaPin, azzeraPin, profiliConPin, chiaveDi, voce, nomeProtetto, chiaveNome, regalaOggetto, statistiche, haSudoku, impostaSudoku, impostaTestoLibero, testiLiberi } from './albo.js';
import { initSerata, slotGiochi, mostraAlbo, wrapped, fotoRicordo } from './serata.js';
import { ascoltaErrori } from './errori.js';
import { avvisaAggiornamenti } from './avviso.js';
import { SPIEGA, schermateDi, htmlSpiega, palcoSpiega } from './spiega.js';
import * as GH from './github.js';

const MAX_GIOCATORI = 12;

const S = {
  screen: 'title',
  players: new Map(),   // pid -> { id, name, avatar, score, local, connected, peer }
  peers: new Map(),     // peerId -> { kind: 'player'|'gm', pid }
  phoneScreens: new Map(), // pid -> ultimo messaggio "screen" (per chi si ricollega)
  games: [],
  selected: null,
  current: null,        // { meta, handlers, controls, info }
  paused: false,
  overlay: null,        // tipo di overlay aperto
  spiega: null,         // 🗣️ "Spiega il gioco": { id, i, voci: [[emoji, titolo]], mostra }
  nextWaiters: [],
  rivincita: null, vogliaRivincita: false,   // 🔁 ultimo gioco finito
  ricordi: (() => { try { return JSON.parse(sessionStorage.getItem('caciara-ricordi')) || {}; } catch (e) { return {}; } })(),      // promesse in attesa di "avanti" (l'ultima aperta è la prima a chiudersi)
  emoteMute: false, emoteVol: .5,      // .5 = il volume di sempre, 0 = zitte (si vedono lo stesso)
  torneo: null,         // modalità torneo: { totali: {pid: punti}, partite: [{ nome, icona, punti: {pid: n}, vince }] }     // il game master ha silenziato le emote
  capo: sessionStorage.getItem('caciara-capo') || null,   // capo lobby (votato dai telefoni) quando non c'è il game master
  votoCapo: null,
  gmPin: sessionStorage.getItem('caciara-pin') || String(1000 + Math.floor(Math.random() * 9000)),
};
sessionStorage.setItem('caciara-pin', S.gmPin);

let net = null;
const code = sessionStorage.getItem('caciara-code') || randomCode();
sessionStorage.setItem('caciara-code', code);

// ------------------------------------------------------------
//  Adatta la tela 1600×900 allo schermo
// ------------------------------------------------------------
function fit() { document.documentElement.style.setProperty('--scale', Math.min(innerWidth / 1600, innerHeight / 900)); }
addEventListener('resize', fit); fit();

// ------------------------------------------------------------
//  Salvataggio giocatori (se ricarichi la pagina non perdi i punti)
// ------------------------------------------------------------
function save() {
  const arr = [...S.players.values()].map(({ id, name, avatar, score, local, spett }) => ({ id, name, avatar, score, local, spett: !!spett }));
  sessionStorage.setItem('caciara-players', JSON.stringify(arr));
  sessionStorage.setItem('caciara-torneo', JSON.stringify(S.torneo));
}
function restore() {
  try {
    for (const p of JSON.parse(sessionStorage.getItem('caciara-players') || '[]'))
      S.players.set(p.id, { ...p, connected: !!p.local, peer: null });
    S.torneo = JSON.parse(sessionStorage.getItem('caciara-torneo') || 'null');
  } catch (e) {}
}

// ------------------------------------------------------------
//  Rete
// ------------------------------------------------------------
async function startNet() {
  const netEl = $('#net');
  try {
    net = await createHost({
      code,
      onMessage,
      onConnect: () => {},
      onDisconnect,
      onStatus: s => {
        netEl.textContent = { online: '● Pronto a ricevere giocatori', reconnecting: '◌ Riconnessione…', 'waiting-id': '◌ Riapro la stanza…' }[s] || s;
        netEl.style.color = s === 'online' ? '#23946A' : '#C8891C';
      },
    });
    if (isLocal) netEl.textContent = '● Modalità prova (stesso browser)';
  } catch (e) {
    netEl.textContent = '✕ Collegamento non riuscito: ricarica la pagina';
    netEl.style.color = '#C9405A';
    console.error(e);
  }
}

function onMessage(peerId, msg) {
  if (!msg || !msg.t) return;
  const who = S.peers.get(peerId);
  switch (msg.t) {
    case 'hello': return playerHello(peerId, msg);
    // 🔑 PIN: prima di entrare il telefono chiede "mi conosci?"
    case 'chi': {
      const noto = S.players.has(msg.pid) || !!chiaveDi(msg.pid);
      // anche chi risulta ancora dentro (es. il telefono vecchio non è ancora scaduto): col PIN giusto il nuovo prende il posto del vecchio
      return net.send(peerId, { t: 'chi-esito', noto, profili: noto ? [] : profiliConPin() });
    }
    case 'pin-entra': return pinEntra(peerId, msg);
    case 'admin': { const p = who && S.players.get(who.pid); if (p) comandoAdmin(p, msg); return; }
    case 'pin-cambia': {   // 🔑 dal profilo: se c'è già un PIN serve quello vecchio
      const p = who && S.players.get(who.pid);
      if (!p || p.lab || !/^\d{4}$/.test(String(msg.nuovo))) return;
      (async () => {
        if (haPin(p.id) && !(await controllaPin(p.id, String(msg.vecchio || '')))) return net.send(peerId, { t: 'pin-cambia-esito', ok: false });
        await impostaPin(p, String(msg.nuovo)); adminSbloccato.delete(p.peer);
        net.send(peerId, { t: 'pin-cambia-esito', ok: true }); mandaPortafoglio(p); mandaAdmin();
      })();
      return;
    }
    case 'pin-imposta': {
      const p = who && S.players.get(who.pid);
      if (!p || !/^\d{4}$/.test(String(msg.pin))) return;
      impostaPin(p, String(msg.pin)).then(() => { net.send(peerId, { t: 'pin-salvato' }); mandaPortafoglio(p); mandaAdmin(); });
      return;
    }
    case 'profile': {
      const p = who && S.players.get(who.pid);
      if (!p) return;
      const nuovo = clean(msg.name) || p.name;
      if (nuovo !== p.name && !p.lab) { const k = chiaveNome(nuovo), g = albo().giocatori[k]; if (g && g.pin && chiaveDi(p.id) !== k) return net.send(peerId, { t: 'profilo-no', nome: nuovo }); }   // quel nome è di un altro col PIN
      p.name = nuovo; p.avatar = normalizzaAvatar(msg.avatar || p.avatar);
      if (!p.local && !p.lab) { scheda(p); salvaAlbo(); mandaPortafoglio(p); }
      renderPlayers(); renderScorebar(); save(); gmSync(); sendYou(p);
      return;
    }
    case 'input': {
      const p = who && S.players.get(who.pid);
      if (!p || p.spett || S.paused || !S.current?.handlers?.onInput) return;
      // tempi "veri" sull'orologio della TV (performance.now): _t = quando ha toccato, _v = quando gli è comparsa la schermata.
      // Stimati dal telefono coi ping; tenuti in limiti ragionevoli (mai nel futuro, al massimo 3 s prima dell'arrivo)
      if (msg.data && typeof msg.data === 'object') {
        const ora = performance.now();
        const t = typeof msg.h === 'number' ? Math.min(ora, Math.max(ora - 3000, msg.h)) : ora;
        msg.data._t = t;
        if (typeof msg.v === 'number') msg.data._v = Math.min(t, msg.v);
      }
      try { S.current.handlers.onInput(p, msg.data); } catch (e) { console.error(e); }
      return;
    }
    // 🐞 errore successo su un telefono → finisce nelle segnalazioni automatiche
    case 'errore': {
      const p = who && S.players.get(who.pid);
      if (typeof msg.msg !== 'string') return;
      notaErrore({ msg: msg.msg.slice(0, 400), stack: String(msg.stack || '').slice(0, 900) }, `📱 ${p?.name || 'telefono'}${msg.vista ? ' · vista ' + String(msg.vista).slice(0, 60) : ''}${msg.ua ? ' · ' + uaCorto(String(msg.ua)) : ''}`);
      return;
    }
    case 'spettatore': {
      const p = who && S.players.get(who.pid);
      if (p) cambiaSpettatore(p, msg.on);
      return;
    }
    case 'emote': {
      const p = who && S.players.get(who.pid);
      if (p) riceviEmote(p, msg.id);
      return;
    }
    case 'fusione': {
      const p = who && S.players.get(who.pid);
      if (p) chiediFusione(p, msg.id, msg.con);
      return;
    }
    case 'fusione-ok': {
      const q = who && S.players.get(who.pid);
      if (q) rispostaFusione(q, msg.id, msg.da, !!msg.si);
      return;
    }
    case 'capo-avvia': {
      // nuova votazione: solo il capo (o chiunque se non c'è un capo o il capo è scollegato)
      const c = S.players.get(S.capo);
      if (who?.pid && (!c || !c.connected || who.pid === S.capo)) avviaVotoCapo();
      return;
    }
    case 'capo-vota': if (who?.pid) votaCapo(who.pid, msg.id); return;
    case 'pronostico': if (who?.pid && typeof msg.id === 'string') pronostico(who.pid, msg.id); return;
    // 🛍️ negozio delle monete: compra o (se già suo) indossa/togli
    case 'negozio': {
      const p = who && S.players.get(who.pid);
      if (!p || typeof msg.id !== 'string') return;
      const r = compra(p, msg.id, eCreatore(p));
      const vinto = r.scatola && { ...r.scatola.vinto }, sc = r.scatola && { e: r.scatola.sc.e, nome: r.scatola.sc.nome };
      net.send(peerId, { t: 'negozio-esito', ok: r.ok, msg: r.msg, scatola: r.scatola ? { sc, vinto, raro: r.scatola.raro, liv: r.scatola.liv } : null, premi: r.premi || [] });
      mandaPortafoglio(p);
      if (r.ok) { renderPlayers(); renderScorebar(); if (S.screen === 'lobby') sfx.pop(); }
      // sulla TV si festeggiano i rari e le collezioni (solo in lobby: in partita niente distrazioni)
      if (S.screen === 'lobby' && (r.scatola?.liv === 'leggendario' || r.scatola?.liv === 'epico')) toast(`${renderBust(p.avatar, { size: 36, animato: false })} <span>${r.scatola.liv === 'leggendario' ? '🌟' : '🟣'} ${esc(p.name)} ha trovato un oggetto ${r.scatola.liv.toUpperCase()}: ${r.scatola.vinto.e} ${esc(r.scatola.vinto.nome)}!</span>`, 3500);
      if (S.screen === 'lobby') for (const o of r.premi || []) toast(`${renderBust(p.avatar, { size: 36, animato: false })} <span>🏆 ${esc(p.name)} ha completato una collezione: ${o.e} ${esc(o.nome)}!</span>`, 3500);
      return;
    }
    case 'stats': { const p = who && S.players.get(who.pid); if (p && !p.local) net.send(peerId, { t: 'stats', dati: statistiche(p.id) }); return; }
    case 'capo-cmd': if (who?.pid) comandoCapo(who.pid, msg); return;
    case 'gm-hello':
      if (String(msg.pin) === S.gmPin) {
        S.peers.set(peerId, { kind: 'gm' });
        net.send(peerId, { t: 'gm-ok', code });
        updateGmDot(); gmSync(true);
        if (S.overlay === 'gm') closeOverlay();
        toast('🎛️ Game master collegato');
        sfx.join();
      } else net.send(peerId, { t: 'gm-bad' });
      return;
    case 'gm':
      if (who?.kind === 'gm') msg.cmd === 'file' ? pezzoFile(peerId, msg) : handleGM(msg);
      return;
  }
}

const corto = n => { const a = Array.from(String(n)); return a.length > 9 ? a.slice(0, 8).join('') + '…' : a.join(''); };   // nomi lunghi accorciati sulla TV
const clean = s => String(s || '').trim().slice(0, 12);

function playerHello(peerId, msg) {
  let p = S.players.get(msg.pid);
  const isNew = !p;
  // 🔑 nickname già preso da qualcuno col PIN: prima deve dimostrare di essere lui (o cambiare nome)
  if (isNew && !msg.lab) { const prot = nomeProtetto(msg.pid, clean(msg.name)); if (prot) return net.send(peerId, { t: 'nome-preso', ...prot }); }
  if (isNew) {
    if (S.players.size >= MAX_GIOCATORI) return net.send(peerId, { t: 'full' });
    p = { id: msg.pid, name: clean(msg.name) || 'Giocatore', avatar: normalizzaAvatar(msg.avatar), score: 0, local: false };
    S.players.set(p.id, p);
  } else {
    // stesso telefono che si ricollega: chiudi il vecchio collegamento
    if (p.peer && p.peer !== peerId) S.peers.delete(p.peer);
    p.name = clean(msg.name) || p.name; p.avatar = normalizzaAvatar(msg.avatar || p.avatar);
  }
  p.lab = !!msg.lab; p.labTu = msg.lab === 'tu';   // 🧪 telefono del laboratorio: non finisce nell'albo
  const wasOff = !p.connected;
  p.peer = peerId; p.connected = true;
  S.peers.set(peerId, { kind: 'player', pid: p.id });
  net.send(peerId, { t: 'you', player: pub(p), sp: spDi(p) });
  fusUltime.delete(p.id);
  net.send(peerId, { t: 'emote-stato', on: !S.emoteMute });
  net.send(peerId, { t: 'pausa', on: !!S.paused && S.screen === 'game' });
  mandaPortafoglio(p);
  // 🔑 un telefono vero senza PIN: la scheda nell'albo esiste subito (così la prossima volta è "noto") e gli si chiede il PIN
  if (!p.local) { const nuovo = !chiaveDi(p.id); scheda(p); if (nuovo) salvaAlbo(); if (!msg.lab && !haPin(p.id)) net.send(peerId, { t: 'pin-chiedi' }); mandaPortafoglio(p); }

  // rimanda la schermata giusta
  const last = S.phoneScreens.get(p.id);
  if (S.screen === 'game' && last) net.send(peerId, { ...last, ripresa: true });
  else if (S.screen === 'game') sendScreen(p.id, { t: 'screen', view: 'wait', data: { title: 'Si gioca!', text: 'Guarda la TV 📺', emoji: '👀' } });
  else sendScreen(p.id, { t: 'screen', view: 'lobby' });

  if (isNew) { sfx.join(); toast(`${renderBust(p.avatar, { size: 36, animato: false })} <span>${esc(p.name)} è entrato!</span>`); }
  else if (wasOff) toast(`${renderBust(p.avatar, { size: 36, animato: false })} <span>${esc(p.name)} è tornato</span>`, 1800);
  renderPlayers(isNew ? p.id : null); renderScorebar(); save(); gmSync();
  if (S.current?.handlers?.onPlayerJoin) try { S.current.handlers.onPlayerJoin(p, isNew); } catch (e) { console.error(e); }
}

// tentativi di PIN per telefono: 5 sbagliati → 60 s di blocco
const tentativiPin = new Map();
async function pinEntra(peerId, msg) {
  const t = tentativiPin.get(peerId) || { n: 0, fino: 0 };
  if (Date.now() < t.fino) return net.send(peerId, { t: 'pin-esito', ok: false, bloccato: Math.ceil((t.fino - Date.now()) / 1000) });
  const g = voce(msg.id);
  if (g && await controllaPin(msg.id, String(msg.pin || ''))) {
    tentativiPin.delete(peerId);
    return net.send(peerId, { t: 'pin-esito', ok: true, pid: g.pid, name: g.nome, avatar: g.avatar });
  }
  t.n++; if (t.n >= 5) { t.n = 0; t.fino = Date.now() + 60000; }
  tentativiPin.set(peerId, t);
  net.send(peerId, { t: 'pin-esito', ok: false, resto: t.fino > Date.now() ? 0 : 5 - t.n, bloccato: t.fino > Date.now() ? 60 : 0 });
}

function onDisconnect(peerId) {
  const who = S.peers.get(peerId);
  S.peers.delete(peerId);
  if (!who) return;
  if (who.kind === 'gm') { updateGmDot(); toast('🎛️ Game master scollegato'); return; }
  const p = S.players.get(who.pid);
  if (p && p.peer === peerId) {
    if (eCreatore(p)) passerella(null);   // telefono del creatore staccato: la TV non resta ferma sulla vetrina
    p.connected = false; p.peer = null;
    renderPlayers(); renderScorebar(); gmSync();
  }
}

const pub = p => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, spett: !!p.spett, local: !!p.local, connected: !!p.connected, rete: statoRete(p) });

// ------------------------------------------------------------
//  Pallino del collegamento: 🟢 ok · 🟡 lento (si gioca, ma con ritardo) · 🔴 scollegato
//  Limiti provati con ?lag (vedi CLAUDE.md): fino a ~350 ms di andata e ritorno i giochi vanno bene,
//  oltre si sente (buzzer, prenota, riflessi), oltre ~6 s di silenzio il telefono è quasi perso.
// ------------------------------------------------------------
const SOGLIA_LENTO = 350, SILENZIO_LENTO = 6000;
function statoRete(p) {
  if (p.local) return null;
  if (!p.connected) return 'off';
  const q = p.peer && net?.qualita?.(p.peer);
  if (q && (q.silenzio > SILENZIO_LENTO || (q.rtt ?? 0) > SOGLIA_LENTO)) return 'lento';
  return 'ok';
}
function aggiornaPallini() {
  let cambiato = false;
  for (const p of S.players.values()) {
    const r = statoRete(p);
    if (r === p._rete) continue;
    p._rete = r; cambiato = true;
    for (const d of $$(`.pl[data-id="${p.id}"] .rete, .sb[data-id="${p.id}"] .rete`)) d.className = `rete r-${r}`;
  }
  if (cambiato) gmSync();
}
setInterval(aggiornaPallini, 2000);

// ------------------------------------------------------------
//  📱 tempi morti: sotto ogni "guarda la TV" il telefono mostra posizione, punti e il pronostico 🔮
// ------------------------------------------------------------
const PRON_MS = 150000, PRON_PREMIO = 100;
function infoTel(pid) {
  const g = S.current; if (!g || g.meta.senzaPunti || S.screen !== 'game') return null;
  const list = giocatori(), me = S.players.get(pid); if (!me || list.length < 2) return null;
  const ord = [...list].sort((a, b) => b.score - a.score), pos = me.spett ? null : ord.findIndex(p => p.score === me.score) + 1;
  const pr = g.pron, aperto = !pr.esito && Date.now() < pr.fine;
  return { pos, spett: !!me.spett, punti: me.score, tot: list.length,
    pron: { aperto, scelta: pr.scelte.get(pid) || null, resta: Math.max(0, pr.fine - Date.now()), premio: PRON_PREMIO,
      gioc: list.map(p => ({ id: p.id, name: p.name, avatar: p.avatar })), esito: pr.esito ? { vince: pr.esito.vince, ok: pr.esito.ok.includes(pid) } : null } };
}
function pronostico(pid, id) {
  const g = S.current, pr = g?.pron;
  if (!pr || pr.esito || Date.now() >= pr.fine || g.meta.senzaPunti || !S.players.has(id) || S.players.get(id).spett || !S.players.has(pid)) return;
  pr.scelte.set(pid, id);   // il telefono segna da solo la scelta: niente schermata rimandata
}
// a fine partita: chi ha indovinato il vincitore prende le monete (sommate a quelle della partita)
function chiudiPronostici(monete) {
  const g = S.current, pr = g?.pron; if (!pr || g.meta.senzaPunti) return;
  const list = giocatori(); if (list.length < 2) return;
  const max = Math.max(...list.map(p => p.score)), vinc = list.filter(p => p.score === max && max > 0).map(p => p.id);
  const ok = [...pr.scelte].filter(([, v]) => vinc.includes(v)).map(([k]) => k);
  pr.esito = { vince: vinc.map(id => S.players.get(id)?.name).join(' e '), ok };
  for (const pid of ok) { const p = S.players.get(pid); if (!p || p.local) continue; const sc = scheda(p); sc.monete = (sc.monete || 0) + PRON_PREMIO; if (monete instanceof Map) monete.set(pid, (monete.get(pid) || 0) + PRON_PREMIO); }
  if (ok.length) salvaAlbo();
}
function sendScreen(pid, msg) {
  if (msg?.view === 'wait') { const info = infoTel(pid); msg = info ? { ...msg, info } : msg; }
  S.phoneScreens.set(pid, msg);
  const p = S.players.get(pid);
  if (p?.peer) net?.send(p.peer, msg);
}
// 🐾 animale + ✨ aura + 💬 fumetto (negozio): pezzi HTML condivisi tra lobby, barra punti e podio
const petTag = (a, titolo) => a ? `<i class="pet pet-${a.anim}"${a.cicla ? ` data-cicla="${a.cicla.join(' ')}"` : ''}${a.tinta ? ` style="filter:${a.tinta} drop-shadow(0 3px 3px rgba(0,0,0,.35))"` : ''}${titolo ? ` title="${titolo}"` : ''}>${a.e}</i>` : '';
const auraTag = l => l.aura ? `<span class="aura aura-${l.aura}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>` : '';
const fumettoTag = l => l.fumetto ? `<div class="fumetto">${esc(l.fumetto)}</div>` : '';
// 🦄 animale mutaforma: cambia faccia ogni 2,5 secondi
setInterval(() => document.querySelectorAll('.pet[data-cicla]').forEach(x => { const L = x.dataset.cicla.split(' '); x.textContent = L[(L.indexOf(x.textContent) + 1) % L.length]; }), 2500);
function mandaPortafoglio(p) { if (p?.peer) net?.send(p.peer, { t: 'portafoglio', ...portafoglio(p.id, eCreatore(p)) }); }

// ------------------------------------------------------------
//  👑 Creatore (Marco): estetica esclusiva + comandi da admin, MAI vantaggi in partita.
//  È il profilo 'marco' dell'albo protetto dal SUO PIN (il PIN non è scritto da nessuna parte:
//  lo sceglie lui dal telefono). 'marco🧪' = il suo telefono del laboratorio.
// ------------------------------------------------------------
// il profilo del creatore = la voce dell'albo il cui telefono principale è questo (vale anche se cambia nickname);
// i comandi admin si sbloccano solo rimettendo il PIN sul telefono (il pid da solo non basta: è scritto in albo.json)
const CREATORI = new Set(['Pf3v4oed8']);
const adminSbloccato = new Set();   // peerId che hanno rimesso il PIN in questa sessione della TV
// 🧪 nel laboratorio (TV con ?lab) il telefono 'tu' vede il pannello 🛠️, ma lo sblocca solo col PIN dell'account del creatore
const adminLab = p => !!p && p.lab && p.labTu && new URLSearchParams(location.search).has('lab');
function eCreatore(p) {
  if (adminLab(p)) return true;
  if (!p || p.local || p.lab) return false;
  const g = voce(p.id);
  return !!g && CREATORI.has(g.pid) && !!g.pin;
}
const adminOk = p => eCreatore(p) && adminSbloccato.has(p.peer);
function listaAdmin() {
  return playersList().map(p => ({ id: p.id, name: p.name, avatar: p.avatar, local: !!p.local, on: !!p.connected, monete: portafoglio(p.id).monete, pin: haPin(p.id), sudoku: haSudoku(p.id), capo: p.id === S.capo, io: eCreatore(p), testi: eCreatore(p) ? testiLiberi(p.id) : undefined }));
}
function mandaAdmin() { for (const p of playersList()) if (p.peer && eCreatore(p)) net.send(p.peer, adminOk(p) ? { t: 'admin', sbloccato: true, lista: listaAdmin(), gm: gmCollegato(), musicaMia: musica.mia, schermo: S.screen, pausa: !!S.paused, emoteMute: !!S.emoteMute, overlay: !!S.overlay } : { t: 'admin', sbloccato: false }); }
const SUONI_ADMIN = ['fanfara', 'applausi', 'ride', 'trombone', 'boom', 'tuono', 'stadio', 'magia', 'disco', 'mistero', 'razzo', 'fantasma'];
const PIOGGIA_OK = ['🎉', '💰', '❤️', '🔥', '😂', '🍕', '⭐', '👑', '💩', '🎈'];
function pioggia(e) {
  if (!PIOGGIA_OK.includes(e)) return;
  $$('.pioggia-tv').forEach(x => x.remove());
  const d = el(`<div class="pioggia-tv">${Array.from({ length: 46 }, () => `<span style="left:${(Math.random() * 100).toFixed(1)}%; --d:${(Math.random() * 1.6).toFixed(2)}s; --t:${(2.4 + Math.random() * 1.6).toFixed(2)}s; --r:${Math.round(Math.random() * 720 - 360)}deg; font-size:${Math.round(44 + Math.random() * 46)}px">${e}</span>`).join('')}</div>`);
  $('#app').appendChild(d); sfx.pop();
  setTimeout(() => d.remove(), 5000);
}
// 🎯 impresa sbloccata: toast sulla TV + finestrella sul telefono
function avvisaImpresa(p, lista) {
  if (!p || !lista?.length) return;
  toast(`${renderBust(p.avatar, { size: 36, animato: false })} <span>🎯 ${esc(p.name)} ha completato un'impresa: ${lista.map(o => o.e + ' ' + esc(o.nome)).join(', ')}!</span>`, 3800);
  if (p.peer) net.send(p.peer, { t: 'impresa', lista: lista.map(o => ({ e: o.e, nome: o.nome })) });
  mandaPortafoglio(p);
}
contaEmote.sbloccati = (p, lista) => avvisaImpresa(S.players.get(p.id), lista);
function annuncio(testo, da) {
  $$('.annuncio-tv').forEach(x => x.remove());
  const d = el(`<div class="annuncio-tv"><span class="an-e">📣</span><div><small>${esc(da)} dice:</small><b>${esc(testo)}</b></div></div>`);
  $('#app').appendChild(d); sfx.pop();
  setTimeout(() => d.classList.add('via'), 6000); setTimeout(() => d.remove(), 6600);
}
// 🌟 vetrina del creatore: un personaggio a figura intera su tutta la TV (solo in lobby); senza avatar = si chiude
let palcoTV = null;
function passerella(av) {
  if (!av) { if (S.overlay === 'passerella') closeOverlay(); return; }
  if (!esisteAvatar(av) || S.screen !== 'lobby' || (S.overlay && S.overlay !== 'passerella')) return;
  if (S.overlay !== 'passerella') { openOverlay('passerella', '<div class="vp-tv"></div>'); palcoTV = creaPalco($('#overlay .vp-tv'), { tv: true }); }
  palcoTV.mostra({ pg: av.pg, skin: av.skin });
}
async function comandoAdmin(p, m) {
  if (!eCreatore(p)) return;
  if (m.cmd === 'sblocca') {
    const ok = await controllaPin(adminLab(p) ? [...CREATORI][0] : p.id, String(m.pin || ''));
    if (ok) adminSbloccato.add(p.peer);
    net.send(p.peer, { t: 'admin-sblocco', ok });
    return mandaAdmin();
  }
  if (!adminOk(p)) return;
  const q = m.id && S.players.get(m.id);
  switch (m.cmd) {
    case 'monete': if (q) window.caciara.regalaMonete(q.id, Math.max(-1000, Math.min(1000, Number(m.n) || 0))); break;
    case 'azzera-pin': if (q) { azzeraPin(q.id); toast(`🔑 PIN di ${esc(q.name)} azzerato`); if (q.peer) net.send(q.peer, { t: 'pin-chiedi', azzerato: true }); } break;
    case 'rimuovi': if (q && q.id !== p.id) removePlayer(q.id); break;
    case 'sudoku': if (q && !q.local && haPin(q.id)) { impostaSudoku(q.id, !haSudoku(q.id)); mandaPortafoglio(q); } break;   // 🧩 solo sul telefono di chi lo riceve
    case 'capo': if (q && !gmCollegato()) { setCapo(q.id); toast(`👑 ${esc(q.name)} è il nuovo capo lobby`); } break;
    case 'testo-libero': if (impostaTestoLibero(p, m.quale, m.testo)) { toast(`✍️ ${m.quale === 'titolo' ? 'Titolo' : 'Fumetto'} aggiornato`); mandaPortafoglio(p); renderPlayers(); renderScorebar(); } break;
    case 'annuncio': { const t = String(m.testo || '').trim().slice(0, 80); if (t) annuncio(t, p.name); break; }
    case 'coriandoli': sfx.fanfare(); confetti({ count: 260 }); break;
    case 'aggiorna': aggiornaTutti(); return;
    case 'nuovo-codice': nuovoCodice(); return;
    case 'musica-mia': musica.impostaMia(!!m.on); toast(m.on ? `🎵 Musica di ${esc(p.name)}: quella del gioco si spegne` : '🎮 Torna la musica del gioco'); break;
    // nuovi comandi (dicembre 2026): sempre niente punti né vantaggi in partita
    case 'regalo': if (q && !q.local) { const o = regalaOggetto(q); if (o) { mandaPortafoglio(q); if (q.peer) net.send(q.peer, { t: 'negozio-esito', ok: true, msg: `🎁 Regalo del creatore: ${o.e} ${o.nome}!` }); } } break;
    case 'monete-tutti': { const n = Math.max(0, Math.min(500, Number(m.n) || 50)); for (const x of playersList()) if (!x.local) { const g = scheda(x); g.monete = (g.monete || 0) + n; mandaPortafoglio(x); } salvaAlbo(); break; }
    case 'suono': if (SUONI_ADMIN.includes(m.s)) { audio.unlock?.(); m.s === 'applausi' || m.s === 'ride' ? sfx.emote(m.s) : sfx.speciale(m.s); } return;
    case 'pioggia': pioggia(String(m.e || '🎉')); return;
    case 'pausa': if (S.screen === 'game') setPaused(!S.paused); break;
    case 'lobby': if (S.screen === 'game') lobby(); break;
    case 'slot': if (S.screen === 'lobby' && !S.overlay) slotGiochi(); break;
    case 'wrapped': if (S.screen === 'lobby' && !S.overlay) wrapped(); break;
    case 'foto-ricordo': if (S.screen === 'lobby' && !S.overlay) fotoRicordo(); break;
    case 'tema': nextTema(); break;
    case 'passerella': passerella(m.av); return;
    case 'passerella-emote': if (S.overlay === 'passerella') palcoTV?.emote(S.emoteMute); return;
    case 'emote-mute': setEmoteMute(!S.emoteMute); break;
  }
  setTimeout(mandaAdmin, 150);
}
function sendYou(p) { if (p.peer) net?.send(p.peer, { t: 'you', player: pub(p), sp: spDi(p) }); }
// l'emote speciale la decide la TV (così il telefono mostra sempre quella giusta, anche con file vecchi in cache)
function spDi(p) { const sp = specialeDi(p.avatar); return { emoji: sp.emoji, nome: sp.nome }; }

// ------------------------------------------------------------
//  Schermate
// ------------------------------------------------------------
function show(screen) {
  S.screen = screen;
  $$('.screen').forEach(s => s.classList.add('hidden'));
  const sc = $('#s-' + screen);
  sc.classList.remove('hidden', 'enter'); void sc.offsetWidth; sc.classList.add('enter');
  gmSync();
}

function titleScreen() {
  const box = $('.floaters');
  // personaggi disegnati interi: ognuno una volta sola, con una skin a caso
  const pers = Object.entries(PG?.personaggi || {}).filter(([, p]) => Object.keys(p.skin || {}).length);
  if (pers.length) {
    const mescola = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const scelti = mescola(pers).slice(0, 8);
    // posti lungo i bordi, distribuiti in base a quanti sono
    // niente personaggi sotto il pulsante: chi sta al centro va sopra la scritta
    const POSTI = {
      1: [[700, 0]], 2: [[230, 300], [1170, 300]], 3: [[700, 0], [230, 330], [1170, 330]],
      4: [[230, 40], [1170, 40], [80, 500], [1320, 500]],
      5: [[700, 0], [230, 40], [1170, 40], [80, 500], [1320, 500]],
      6: [[230, 30], [1170, 30], [60, 480], [1340, 480], [340, 620], [1060, 620]],
      7: [[700, 0], [240, 30], [1160, 30], [50, 480], [1350, 480], [340, 620], [1060, 620]],
      8: [[480, 0], [920, 0], [140, 140], [1260, 140], [40, 520], [1360, 520], [340, 640], [1060, 640]],
    }[scelti.length];
    const alto = scelti.length <= 4 ? 280 : scelti.length <= 6 ? 250 : 220;
    box.innerHTML = scelti.map(([id, p], i) => {
      const sk = Object.keys(p.skin);
      const [x, y] = POSTI[i];
      return `<div class="fl-pg" style="left:${x}px;top:${y}px;--d:${4 + (i % 3)}s;animation-delay:${-i * .7}s">${renderAvatar({ pg: id, skin: sk[Math.floor(Math.random() * sk.length)] }, { size: alto })}</div>`;
    }).join('');
  } else {
    const spots = [[90, 90], [1350, 70], [180, 600], [1380, 560], [620, 720], [980, 740], [40, 350], [1480, 330]];
    box.innerHTML = spots.map(([x, y], i) => {
      const av = { specie: ['blob', 'gatto', 'orso', 'coniglio', 'mostro', 'alieno', 'fantasma', 'goccia'][i], colore: Object.keys(COLORI)[i], occhi: ['grandi', 'felici', 'tondi', 'stelline', 'occhiolino', 'tondi', 'felici', 'grandi'][i], bocca: ['aperta', 'gatto', 'sorriso', 'lingua', 'dentino', 'o', 'sorriso', 'aperta'][i], accessorio: ['festa', 'corona', 'fiocco', 'nessuno', 'occhiali', 'cuffie', 'aureola', 'fiore'][i] };
      return `<div style="left:${x}px;top:${y}px;--d:${4 + (i % 3)}s;animation-delay:${-i * .7}s">${renderAvatar(av, { size: 120 + (i % 3) * 20 })}</div>`;
    }).join('');
  }
  const go = () => { audio.unlock(); window.__wantAwake = true; keepAwake(); sfx.whoosh(); lobby(); };   // schermo sempre acceso (iPad usato come TV)
  $('#b-press').onclick = go;
  $('#s-title').onclick = e => { if (!e.target.closest('button')) go(); };   // su iPad basta toccare il titolo
}

// ------------------------------------------------------------
//  🔁 Rivincita: stesso gioco, stessi giocatori, impostazioni ricordate
// ------------------------------------------------------------
function infoRivincita() {
  const g = S.rivincita && S.games.find(x => x.id === S.rivincita);
  if (!g) return null;
  if (S.overlay === 'podium' && S.nextWaiters.length && !S.current?.meta.strumento) return { id: g.id, nome: g.nome, icona: g.icona };
  if (S.screen === 'lobby' && !S.overlay) return { id: g.id, nome: g.nome, icona: g.icona };
  return null;
}
function chiediRivincita() {
  const r = infoRivincita(); if (!r) return;
  if (S.overlay === 'podium' && S.nextWaiters.length) { S.vogliaRivincita = true; sfx.whoosh(); next(); return; }
  if (S.screen === 'lobby' && canStart(r.id)) { sfx.whoosh(); startGame(r.id, { rivincita: true }); }
  else { sfx.wrong?.(); toast('Servono più giocatori per la rivincita'); }
}
function disegnaRivincita() {
  $('#b-rivincita')?.remove();
  const g = S.rivincita && S.games.find(x => x.id === S.rivincita);
  if (!g || S.screen !== 'lobby') return;
  const b = document.createElement('button');
  b.id = 'b-rivincita'; b.className = 'btn giallo rivincita-pill';
  b.innerHTML = `🔁 Rivincita · ${g.icona} ${esc(g.nome)} <small>R</small>`;
  b.onclick = chiediRivincita;
  const testa = $('.games-panel .panel-head'); testa?.insertBefore(b, $('#gnav'));
}

const ATTESA_SPETT = { title: '👀 Sei spettatore', text: 'Goditi lo spettacolo: emote e pronostico sono tuoi! 🍿', emoji: '🍿' };
async function lobby() {
  stopGame();
  applicaSpettatori();
  $('#app').classList.remove('senza-punti');
  chiudiVetrina(true);
  // (segnalazione 14/12) tornando in lobby nessun gioco resta selezionato (per rigiocarlo c'è 🔁 Rivincita)
  S.selected = null; document.querySelectorAll('.game-card.sel').forEach(c => c.classList.remove('sel')); updateStart?.();
  musica.suona('lobby');
  show('lobby');
  for (const p of S.players.values()) sendScreen(p.id, { t: 'screen', view: 'lobby' });
  renderPlayers();
  disegnaRivincita(); gmSync();
}

// ------------------------------------------------------------
//  Lobby: codice, QR, giochi, giocatori
// ------------------------------------------------------------
async function renderTicket() {
  $('#code').innerHTML = [...code].map((c, i) => `<span style="animation-delay:${.15 + i * .08}s">${c}</span>`).join('');
  const url = pageUrl('play.html', { c: code });
  const svg = await qrSvg(url);
  $('#qr').innerHTML = svg;
  // anche sulla schermata del titolo (prima il codice si vedeva solo in lobby)
  if ($('#t-qr')) { $('#t-qr').innerHTML = svg; $('#t-code').textContent = code; }
  const short = new URL('play.html', location.href);
  $('#url').textContent = short.host + short.pathname.replace(/\/play\.html$/, '/play');
}

async function loadGames() {
  S.games = [];
  S.strumenti = [];   // 🔔 cose utili (Buzzer): niente carta sulla TV, si aprono dal menu del GM o del capo lobby
  for (const entry of ELENCO) {
    if (typeof entry === 'string') {
      try {
        const mod = await import(`../giochi/${entry}/game.js`);
        (mod.default.strumento ? S.strumenti : S.games).push({ ...mod.default, id: entry, base: new URL(`../giochi/${entry}/`, import.meta.url).href });
      } catch (e) { console.error('Gioco non caricato:', entry, e); }
    } else S.games.push({ ...entry, presto: true });
  }
  renderGames();
}

// fino a 8 giochi: 4 per riga; fino a 12: 6 per riga (carte più piccole);
// oltre: PAGINE vere da 12 (6×2), frecce ‹ › o tasti freccia; la pagina scivola di lato
const PER_PAG = 12;
let pagCorrente = 0;
const nPagine = () => Math.max(1, Math.ceil(S.games.length / PER_PAG));
function layoutGiochi() {
  const n = S.games.length, box = $('#games');
  const cols = n <= 8 ? 4 : 6;
  box.style.setProperty('--cols', cols);
  box.classList.toggle('compact', n > 8);
  $('#gnav').classList.toggle('hidden', n <= PER_PAG);
  $('#games-hint')?.classList.add('hidden');
  return cols;
}
function giochiPagina() { return S.games.slice(pagCorrente * PER_PAG, pagCorrente * PER_PAG + PER_PAG); }
function vaiPagina(d) {
  if (nPagine() < 2) return;
  pagCorrente = (pagCorrente + d + nPagine()) % nPagine(); sfx.click();
  renderGames(d);
}
// cambio di selezione: solo evidenziare (prima ridisegnava tutte le carte con l'entrata a cascata)
function evidenziaGioco() {
  const box = $('#games');
  const i = S.games.findIndex(g => g.id === S.selected);
  if (i >= 0 && Math.floor(i / PER_PAG) !== pagCorrente) { const d = Math.floor(i / PER_PAG) > pagCorrente ? 1 : -1; pagCorrente = Math.floor(i / PER_PAG); return renderGames(d); }
  const carte = [...box.querySelectorAll('.game-card')];
  if (carte.length !== giochiPagina().length) return renderGames();
  carte.forEach(c => {
    const on = c.dataset.id === S.selected;
    if (on && !c.classList.contains('sel')) { c.classList.remove('sel-pop'); void c.offsetWidth; c.classList.add('sel-pop'); }
    c.classList.toggle('sel', on);
  });
}
function renderGames(dir = 0) {
  const box = $('#games');
  if (pagCorrente >= nPagine()) pagCorrente = 0;
  box.innerHTML = '';
  layoutGiochi();
  box.classList.remove('scivola'); void box.offsetWidth;
  if (dir) { box.style.setProperty('--dir', dir); box.classList.add('scivola'); }
  giochiPagina().forEach((g, i) => {
    const card = el(`<button class="game-card ${g.presto ? 'soon' : ''} ${S.selected === g.id ? 'sel' : ''}" data-id="${g.id}" style="--gc:${g.colore || '#B98BFF'};animation-delay:${dir ? 0 : .1 + i * .06}s">
      <div class="art"><i>${g.icona || '🎲'}</i></div>
      <div class="info"><h3 class="${(g.corto || g.nome).length > 11 ? 'lungo' : ''}">${esc(g.corto || g.nome)}</h3>
        <div class="chips">${g.presto ? '<span class="chip">🔒 Presto</span>' :
          `<span class="chip">${g.collegamento ? '📱 Telefoni' : '📺 Solo TV'}</span><span class="chip">👥 ${g.minGiocatori || 1}+</span>${g.serveGm ? '<span class="chip">🎛️ GM</span>' : ''}`}</div></div>
    </button>`);
    if (!g.presto) {
      card.onclick = () => selectGame(g.id);
      card.onmousemove = e => { const r = card.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; card.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`; };
      card.onmouseleave = () => { card.style.transform = ''; };
    }
    box.appendChild(card);
  });
  if (nPagine() > 1) $('#g-pag').textContent = `${pagCorrente + 1} / ${nPagine()}`;
  $('#g-prev').onclick = () => vaiPagina(-1);
  $('#g-next').onclick = () => vaiPagina(1);
}

function playersList() { return [...S.players.values()]; }
// 👀 SPETTATORI (14/12, idea di Marco): restano nella stanza, mandano emote e fanno il pronostico, ma i giochi non li
// vedono (ctx.players, punti, podio, albo, torneo). Si cambia dal telefono (pillola ⚙️ → 👀); in partita vale dalla prossima.
function giocatori() { return playersList().filter(p => !p.spett); }
function applicaSpettatori() {
  let cambio = false;
  for (const p of S.players.values()) if (p.spettDopo !== undefined) { if (!!p.spett !== p.spettDopo) cambio = true; p.spett = p.spettDopo; delete p.spettDopo; mandaSpett(p); }
  if (cambio) save();
}
function mandaSpett(p) { if (p?.peer) net?.send(p.peer, { t: 'spett-stato', on: !!p.spett, dopo: p.spettDopo }); }
function cambiaSpettatore(p, on) {
  on = !!on;
  if (S.screen === 'game' && S.current) {
    p.spettDopo = on; if (p.spettDopo === !!p.spett) delete p.spettDopo;
    toast(on ? `👀 ${esc(p.name)} guarderà dalla prossima partita` : `🙋 ${esc(p.name)} gioca dalla prossima partita`);
  } else {
    delete p.spettDopo; p.spett = on;
    toast(on ? `👀 ${esc(p.name)} si mette a guardare` : `🙋 ${esc(p.name)} torna a giocare!`);
  }
  mandaSpett(p); save(); renderPlayers(); renderScorebar(); gmSync();
}

function renderPlayers(newId) {
  setTimeout(inviaFusioni, 0); setTimeout(mandaAdmin, 0);
  const box = $('#players');
  if (!box) return;
  const list = playersList();
  $('#count').textContent = `${list.length}/${MAX_GIOCATORI}`;
  box.innerHTML = '';
  list.forEach(p => {
    const col = COLORI[p.avatar?.colore] || '#B98BFF';
    const lk = look(p.id);
    const d = el(`<div data-id="${p.id}" class="pl ${p.id === newId ? 'new' : ''} ${p.connected ? '' : 'off'} ${p.spett ? 'spett' : ''} ${classiLook(lk)}" style="--pc:${lighter(col, .55)}">
      ${auraTag(lk)}<div class="bub">${renderBust(p.avatar, { size: 84 })}</div>${petTag(lk.animale, 'animale da compagnia')}${fumettoTag(lk)}
      <div class="nm"><span>${esc(corto(p.name))}</span></div>${lk.titolo ? `<div class="tit"${lk.titolo.length > 15 ? ` style="font-size:${Math.max(9, 186 / lk.titolo.length).toFixed(1)}px"` : ''}>${esc(lk.titolo)}</div>` : ''}
      ${S.torneo ? `<div class="tpt">🏆 ${S.torneo.totali[p.id] || 0}</div>` : ''}
      ${p.local ? '<div class="tag" title="senza telefono">📺</div>' : ''}${p.spett ? '<div class="tag spett-tag" title="spettatore">👀</div>' : ''}
      ${p.id === S.capo && !gmCollegato() ? '<div class="corona" title="capo lobby">👑</div>' : ''}
    </div>`);
    d.onclick = e => playerMenu(p, d);
    box.appendChild(d);
  });
  for (let i = list.length; i < MAX_GIOCATORI; i++) box.appendChild(el(`<div class="pl empty"><div class="bub">＋</div></div>`));
  updateStart();
}

function playerMenu(p, anchor) {
  $$('.popover').forEach(x => x.remove());
  const r = anchor.getBoundingClientRect(), app = $('#app').getBoundingClientRect();
  const sc = app.width / 1600;
  const pin = haPin(p.id);
  const pop = el(`<div class="popover card"><button class="btn corallo" data-a="via">Rimuovi ${esc(p.name)}</button>${pin ? '<button class="btn panna" data-a="pin">🔑 Azzera PIN</button>' : ''}<button class="btn panna" data-a="x">Annulla</button></div>`);
  pop.style.left = (r.left - app.left) / sc - 20 + 'px';
  pop.style.top = (r.top - app.top) / sc - (pin ? 120 : 70) + 'px';
  pop.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'via') removePlayer(p.id);
    if (a === 'pin') { azzeraPin(p.id); toast(`🔑 PIN di ${esc(p.name)} azzerato: ne sceglierà uno nuovo`); if (p.peer) net.send(p.peer, { t: 'pin-chiedi', azzerato: true }); }
    pop.remove();
  };
  $('#app').appendChild(pop);
}

function removePlayer(pid) {
  const p = S.players.get(pid);
  if (!p) return;
  if (p.peer) { net.send(p.peer, { t: 'kicked' }); S.peers.delete(p.peer); }
  S.players.delete(pid); S.phoneScreens.delete(pid);
  if (S.capo === pid) setCapo(null);
  sfx.leave(); renderPlayers(); renderScorebar(); save(); gmSync();
}

const trovaGioco = id => [...S.games, ...(S.strumenti || [])].find(g => g.id === id && !g.presto);
const strumentiMenu = () => (S.strumenti || []).map(g => ({ id: g.id, nome: g.nome, icona: g.icona, ok: S.screen === 'lobby' && !S.overlay && canStart(g.id) }));
function canStart(id = S.selected) {
  const g = trovaGioco(id);
  if (!g || (g.serveGm && !gmCollegato())) return false;   // giochi col game master obbligatorio (Emoji)
  const n = giocatori().filter(p => g.collegamento ? !p.local : true).length;
  return n >= (g.minGiocatori || 1);
}
function updateStart() {
  bottoneCapo();
  const b = $('#b-start'); if (b) b.disabled = !canStart();
  const t = $('#b-torneo');
  if (t) { t.textContent = S.torneo ? `🏆 Torneo · ${S.torneo.partite.length} ${S.torneo.partite.length === 1 ? 'partita' : 'partite'}` : '🏆 Torneo: no'; t.classList.toggle('giallo', !!S.torneo); t.classList.toggle('panna', !S.torneo); }
}

// ------------------------------------------------------------
//  MODALITÀ TORNEO
//  Ogni partita ha la sua classifica (si riparte da 0). In torneo, a fine
//  partita la posizione dà punti torneo: 1° 10, 2° 8, 3° 6, 4° 5, 5° 4,
//  6° 3, 7° 2, dall'8° in giù 1; chi ha fatto 0 punti non prende niente.
//  Lo chiude il game master, con la classifica finale e il podio.
// ------------------------------------------------------------
const PUNTI_POSIZIONE = [10, 8, 6, 5, 4, 3, 2, 1];
function iniziaTorneo() {
  if (S.torneo || S.screen === 'game') return;
  S.torneo = { totali: {}, partite: [] };
  save(); renderPlayers(); gmSync(); sfx.fanfare();
  toast('🏆 Modalità torneo attiva: si sommano le partite!');
}
function classificaTorneo() {
  const t = S.torneo; if (!t) return [];
  return giocatori().map(p => ({ p, punti: t.totali[p.id] || 0, vinte: t.partite.filter(g => g.vince?.includes(p.id)).length })).sort((a, b) => b.punti - a.punti || b.vinte - a.vinte);
}
async function torneoDopoPartita(meta) {
  const t = S.torneo;
  const lista = giocatori().filter(p => p.score > 0).sort((a, b) => b.score - a.score);
  const punti = {};
  let pos = 0;
  lista.forEach((p, i) => { if (i === 0 || p.score < lista[i - 1].score) pos = i; punti[p.id] = PUNTI_POSIZIONE[pos] ?? 1; });
  for (const [pid, n] of Object.entries(punti)) t.totali[pid] = (t.totali[pid] || 0) + n;
  t.partite.push({ nome: meta.nome, icona: meta.icona, punti, vince: lista.filter(p => p.score === lista[0]?.score).map(p => p.id) });
  save(); gmSync();
  await showTorneo({ titolo: `Torneo · dopo ${meta.icona} ${meta.nome}`, nuovi: punti });
}
async function showTorneo({ titolo = 'Classifica del torneo', nuovi = null } = {}) {
  if (!S.torneo) return;
  const rows = classificaTorneo(), max = Math.max(1, ...rows.map(r => r.punti));
  openOverlay('scores', `<div class="board card torneo">
    <h2>🏆 ${esc(titolo)}</h2>
    <p class="tsub">${S.torneo.partite.length ? S.torneo.partite.map(g => g.icona).join(' ') + ` · ${S.torneo.partite.length} ${S.torneo.partite.length === 1 ? 'partita' : 'partite'}` : 'Nessuna partita ancora'}</p>
    <div class="rows">${rows.map((r, i) => `<div class="brow" style="animation-delay:${i * .07}s;--pc:${COLORI[r.p.avatar?.colore] || '#B98BFF'}">
      <div class="pos">${i + 1}</div>${renderBust(r.p.avatar, { size: 70 })}<div class="nm">${esc(corto(r.p.name))}${r.vinte ? ` <small>🥇×${r.vinte}</small>` : ''}</div>
      <div class="bar"><i data-w="${(r.punti / max) * 100}"></i></div><div class="pt">${r.punti}</div>${nuovi ? `<div class="gain">${nuovi[r.p.id] ? '+' + nuovi[r.p.id] : ''}</div>` : ''}</div>`).join('')}</div>
    <div class="press-next">Avanti: <b>SPAZIO</b> o dal game master</div>
  </div>`);
  setTimeout(() => $$('.board .bar i').forEach(i => i.style.width = i.dataset.w + '%'), 300);
  sfx.whoosh();
  for (const [i, r] of rows.entries()) sendScreen(r.p.id, { t: 'screen', view: 'wait', data: { title: `${i + 1}° nel torneo`, text: `${r.punti} punti torneo${nuovi?.[r.p.id] ? ` (+${nuovi[r.p.id]})` : ''}`, emoji: '🏆' } });
  await waitNext();
  closeOverlay();
  if (S.screen === 'lobby') for (const p of S.players.values()) sendScreen(p.id, { t: 'screen', view: 'lobby' });
}
async function chiudiTorneo() {
  if (!S.torneo || S.screen === 'game') return;
  const rows = classificaTorneo();
  S.medaglie = new Map();
  for (const r of rows) if (r.vinte) S.medaglie.set(r.p.id, [{ emoji: '🥇', nome: `${r.vinte} ${r.vinte === 1 ? 'partita vinta' : 'partite vinte'}` }]);
  await intermezzo('classifica', { titolo: 'Chi vince il torneo?' });
  await podium({ righe: rows, titolo: !rows[0] ? 'Fine torneo' : rows[1] && rows[1].punti === rows[0].punti && rows[1].vinte === rows[0].vinte ? 'Pareggio in testa!' : `${rows[0].p.name} vince il torneo!`, unita: 'punti torneo' });
  S.torneo = null; S.medaglie = new Map();
  save(); lobby(); gmSync();
}

function selectGame(id) {
  if (S.selected !== id) { S.selected = id; sfx.pop(); evidenziaGioco(); updateStart(); gmSync(); }
  apriVetrina();
}

// ------------------------------------------------------------
//  Vetrina del gioco scelto (la carta si allarga, trailer sotto)
// ------------------------------------------------------------
let fermaTrailer = null, vetrinaId = null;
const vetrinaAperta = () => !$('#vetrina').classList.contains('hidden');
function castTrailer() {
  const av = playersList().map(p => p.avatar).filter(Boolean);
  // pochi giocatori: si aggiungono personaggi a caso, così il trailer ha sempre un po' di gente
  const pers = Object.entries(PG?.personaggi || {}).flatMap(([pg, v]) => Object.keys(v.skin || {}).map(skin => ({ pg, skin })));
  while (av.length < 4 && pers.length) av.push(pers.splice(Math.floor(Math.random() * pers.length), 1)[0]);
  return av;
}
// rettangolo della carta dentro il pannello (in px della tela, il pannello è scalato)
function insetCarta(id) {
  const pan = $('.games-panel'), i = S.games.findIndex(g => g.id === id);
  const card = $(`#games .game-card[data-id="${id}"]`); void i;
  const pr = pan.getBoundingClientRect(), k = pr.width / pan.offsetWidth || 1;
  if (!card) return 'inset(40% 40% 40% 40% round 26px)';
  const r = card.getBoundingClientRect();
  const t = (r.top - pr.top) / k, l = (r.left - pr.left) / k, b = (pr.bottom - r.bottom) / k, rt = (pr.right - r.right) / k;
  return `inset(${t}px ${rt}px ${b}px ${l}px round 26px)`;
}
function riempiVetrina(g, dir = 0) {
  const inn = $('#vt-in');
  inn.style.setProperty('--gc', g.colore || '#B98BFF');
  $('#vetrina').style.setProperty('--gc', g.colore || '#B98BFF');
  inn.innerHTML = `<div class="vt-sx ${dir ? 'cambio' : ''}" style="--dir:${dir}">
      <div class="vt-ic">${g.icona || '🎲'}</div>
      <h2 class="vt-nome">${esc(g.nome)}</h2>
      <div class="vt-chips"><span>${g.collegamento ? '📱 Coi telefoni' : '📺 Solo TV'}</span><span>👥 ${g.minGiocatori || 1}+ giocatori</span>${g.serveGm ? '<span>🎛️ Serve il game master</span>' : ''}</div>
    </div>
    <div class="vt-dx ${dir ? 'cambio' : ''}" style="--dir:${dir}">
      <p class="vt-desc">${esc(g.descrizione || '')}</p>
    </div>
    <div class="vt-bar"><button class="btn round panna" data-vt="-1">‹</button><button class="btn panna" data-vt="griglia">▦ Tutti i giochi</button><button class="btn round panna" data-vt="1">›</button></div>`;
  inn.querySelectorAll('[data-vt]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const v = b.dataset.vt;
    if (v === 'griglia') return chiudiVetrina();
    moveSelection(Number(v), 0);
  });
  musica.suona(g.id);   // ogni gioco ha la sua musica nel trailer
  fermaTrailer?.();
  fermaTrailer = avviaTrailer($('#vt-trailer'), { id: g.id, icona: g.icona, colore: g.colore, nome: g.nome, cast: castTrailer() });
}
function apriVetrina() {
  const g = S.games.find(x => x.id === S.selected && !x.presto);
  if (!g || S.screen !== 'lobby') return;
  const v = $('#vetrina');
  if (vetrinaAperta()) {
    if (vetrinaId === g.id) return;
    // già aperta: cambio gioco con scivolata nella direzione giusta
    const dir = S.games.findIndex(x => x.id === g.id) > S.games.findIndex(x => x.id === vetrinaId) ? 1 : -1;
    vetrinaId = g.id; riempiVetrina(g, dir);
    return;
  }
  vetrinaId = g.id;
  riempiVetrina(g);
  // parte dalla forma della carta e si allarga fino a riempire il pannello
  v.classList.remove('hidden', 'chiude');
  v.style.transition = 'none';
  v.style.clipPath = insetCarta(g.id);
  void v.offsetWidth;
  v.style.transition = '';
  v.classList.add('apre');
  v.style.clipPath = 'inset(0px 0px 0px 0px round 30px)';
  $('.games-panel').classList.add('vetrina-on');
  gmSync();
  sfx.whoosh();
}
function chiudiVetrina(subito = false) {
  const v = $('#vetrina');
  if (!vetrinaAperta()) return;
  const fine = () => { v.classList.add('hidden'); v.classList.remove('apre', 'chiude'); fermaTrailer?.(); fermaTrailer = null; vetrinaId = null; gmSync(); };
  // (segnalazione 17/12) tornando a 'Tutti i giochi' non resta nessun gioco selezionato
  if (!subito) { S.selected = null; document.querySelectorAll('.game-card.sel').forEach(c => c.classList.remove('sel')); updateStart(); }
  if (!subito) musica.suona('lobby');
  $('.games-panel').classList.remove('vetrina-on');
  if (subito) return fine();
  v.classList.add('chiude');
  v.style.clipPath = insetCarta(vetrinaId);
  sfx.click();
  setTimeout(fine, 560);
}
function moveSelection(dx, dy) {
  const ok = S.games.filter(g => !g.presto);
  if (!ok.length) return;
  const all = S.games, cols = layoutGiochi();
  let i = Math.max(0, all.findIndex(g => g.id === S.selected));
  const passo = dx + dy * cols;
  for (let tries = 0; tries < all.length; tries++) {
    i = (i + passo + all.length) % all.length;
    if (!all[i].presto) return selectGame(all[i].id);
  }
}

// ---------- temi colore ----------
const TEMI = ['notte', 'tramonto', 'oceano', 'bosco', 'caramella'];
function setTema(t, announce) {
  if (!TEMI.includes(t)) t = 'notte';
  document.documentElement.dataset.tema = t;
  localStorage.setItem('caciara-tema', t);
  if (announce) { sfx.pop(); toast(`🎨 Tema <b>${t}</b>`, 1400); }
  gmSync();
}
function nextTema() { setTema(TEMI[(TEMI.indexOf(document.documentElement.dataset.tema || 'notte') + 1) % TEMI.length], true); }

// ---------- giocatori senza telefono ----------
function addLocalPlayer() {
  if (S.players.size >= MAX_GIOCATORI) return toast('Stanza piena!');
  const box = openOverlay('add', `<div class="modal card">
      <button class="x">✕</button>
      <h2>Nuovo giocatore</h2><p class="sub">Per chi gioca senza telefono</p>
      <div class="cr"></div>
      <div class="row"><button class="btn big menta ok">Aggiungi</button></div>
    </div>`);
  const cr = mountCreator(box.querySelector('.cr'), {});
  setTimeout(() => cr.focus(), 100);
  box.querySelector('.x').onclick = closeOverlay;
  box.querySelector('.ok').onclick = () => {
    const name = cr.name || 'Ospite';
    const p = { id: 'L' + randomId(), name: clean(name), avatar: cr.avatar, score: 0, local: true, connected: true, peer: null };
    S.players.set(p.id, p);
    closeOverlay(); sfx.join(); renderPlayers(p.id); renderScorebar(); save(); gmSync();
  };
}

// ---------- pannello game master ----------
async function gmPanel() {
  const url = pageUrl('gm.html', { c: code, pin: S.gmPin });
  const box = openOverlay('gm', `<div class="modal card" style="width:760px">
      <button class="x">✕</button>
      <h2>🎛️ Game master</h2>
      <p class="sub">Inquadra il QR con l'iPad: da lì gestisci punti, timer e domande</p>
      <div class="gm-box"><div class="qr">${await qrSvg(url)}</div>
        <div><div class="label">PIN</div><div class="pin">${S.gmPin}</div><div class="label" style="margin-top:10px">Codice stanza: ${code}</div></div></div>
    </div>`);
  box.querySelector('.x').onclick = closeOverlay;
}
function updateGmDot() {
  const on = [...S.peers.values()].some(x => x.kind === 'gm');
  $('#gm-dot')?.classList.toggle('on', on);
  if (S.screen === 'lobby') renderPlayers(); else bottoneCapo();
  capoSync();
}

// ------------------------------------------------------------
//  CAPO LOBBY: senza game master, i telefoni votano un capo che
//  comanda dal suo telefono (Avanti, pausa, scelta del gioco e i
//  comandi del gioco che NON svelano niente: niente risposte,
//  niente domande, niente immagini segrete).
// ------------------------------------------------------------
const gmCollegato = () => [...S.peers.values()].some(x => x.kind === 'gm');
const conTelefono = () => playersList().filter(p => !p.local && p.connected && p.peer);
function setCapo(pid) {
  S.capo = pid;
  if (pid) sessionStorage.setItem('caciara-capo', pid); else sessionStorage.removeItem('caciara-capo');
  renderPlayers(); capoSync(true);
}
// comandi del gioco che il capo NON può vedere: svelano risposte o scelte segrete
function controlliCapo() {
  return (S.current?.controls || []).filter(c => c && c.id !== 'next' && !c.segreto && !c.img && !c.foto && !c.chiedi && !/^(r|img|nome|sel):/.test(c.id))
    .map(({ id, label, icon, style }) => ({ id, label, icon, style }));
}
let capoTimer = null;
function capoSync(now) {
  if (!net) return;
  const send = () => {
    capoTimer = null;
    const attivo = !gmCollegato();
    const capo = S.players.get(S.capo);
    const base = { t: 'capo', id: S.capo, nome: capo?.name || null, avatar: capo?.avatar || null, online: !!capo?.connected, attivo, voto: !!S.votoCapo };
    for (const p of S.players.values()) if (p.peer && p.id !== S.capo) net.send(p.peer, base);
    if (!capo?.peer) return;
    const g = S.current;
    const stato = attivo ? {
      screen: S.screen, paused: S.paused, overlay: S.overlay, waitingNext: S.nextWaiters.length > 0,
      selected: S.selected, puoIniziare: canStart(), vetrina: vetrinaAperta(),
      giocatori: giocatori().length,
      games: S.games.filter(x => !x.presto).map(x => ({ id: x.id, nome: x.nome, icona: x.icona, colore: x.colore, min: x.minGiocatori || 1, gm: !!x.serveGm, spiega: !!SPIEGA[x.id] })),
      spiega: statoSpiega(),
      strumenti: strumentiMenu(),
      game: g ? { nome: g.meta.nome, icona: g.meta.icona, colore: g.meta.colore, controls: controlliCapo() } : null,
      torneo: S.torneo ? S.torneo.partite.length : null,
      rivincita: infoRivincita(),
      emoteMute: !!S.emoteMute, emoteVol: S.emoteVol,
      musicaVol: musica.vol,
    } : null;
    net.send(capo.peer, { ...base, stato });
  };
  if (now) { clearTimeout(capoTimer); send(); }
  else if (!capoTimer) capoTimer = setTimeout(send, 90);
}
function comandoCapo(pid, m) {
  if (pid !== S.capo || gmCollegato() || S.votoCapo) return;
  const ok = {
    next: 1, pause: 1, scores: 1, torneo: 1, 'emote-mute': 1, 'emote-vol': 1, 'musica-vol': 1, griglia: S.screen === 'lobby',
    slot: S.screen === 'lobby' && !S.overlay, 'foto-ricordo': S.screen === 'lobby' && !S.overlay, albo: S.screen === 'lobby', wrapped: S.screen === 'lobby' && !S.overlay,
    lobby: S.screen === 'game', rivincita: !!S.rivincita, select: S.screen === 'lobby' && !S.overlay, start: S.screen === 'lobby' && (!S.overlay || S.overlay === 'spiega'),
    spiega: S.screen === 'lobby' && (!S.overlay || S.overlay === 'spiega'),
    action: S.screen === 'game' && controlliCapo().some(c => c.id === m.id),
  };
  if (!ok[m.cmd]) return;
  if (m.cmd === 'torneo' && !['inizia', 'classifica', 'chiudi'].includes(m.azione)) return;
  handleGM({ cmd: m.cmd, id: m.id, azione: m.azione, v: m.v, i: m.i });
  capoSync();
}

// ---------- votazione ----------
function avviaVotoCapo() {
  if (S.votoCapo || S.screen !== 'lobby' || S.overlay || gmCollegato()) return;
  const cand = conTelefono();
  if (!cand.length) return;
  if (cand.length === 1) { setCapo(cand[0].id); toast(`👑 <b>${esc(cand[0].name)}</b> è il capo lobby`); sfx.fanfare(); return; }
  const SEC = 25;
  S.votoCapo = { voti: new Map(), cand: cand.map(p => p.id), fine: Date.now() + SEC * 1000 };
  openOverlay('capo', `<div class="modal card capo-voto">
      <h2>👑 Chi è il capo lobby?</h2>
      <p class="sub">Votate dal telefono: il capo manda avanti i giochi senza vedere le risposte</p>
      <div class="cv-righe">${cand.map(p => `<div class="cv" data-id="${p.id}">${renderBust(p.avatar, { size: 96 })}<b>${esc(p.name)}</b><span class="n">0</span></div>`).join('')}</div>
      <div class="cv-info"><span class="cv-fatti">0/${cand.length} hanno votato</span> · <span class="cv-t">${SEC}</span> s</div>
      <button class="btn panna sm cv-x">Annulla</button>
    </div>`);
  $('#overlay .cv-x').onclick = () => chiudiVotoCapo(true);
  sfx.whoosh();
  const lista = cand.map(p => ({ id: p.id, name: p.name, avatar: p.avatar }));
  for (const p of cand) net.send(p.peer, { t: 'capo-voto', candidati: lista, sec: SEC });
  S.votoCapo.int = setInterval(() => {
    const r = Math.ceil((S.votoCapo.fine - Date.now()) / 1000);
    const t = $('#overlay .cv-t'); if (t) t.textContent = Math.max(0, r);
    if (r <= 0) chiudiVotoCapo();
  }, 250);
  capoSync(true);
}
function votaCapo(da, id) {
  const v = S.votoCapo;
  if (!v || !v.cand.includes(da) || !v.cand.includes(id)) return;
  v.voti.set(da, id); sfx.pop();
  const conta = {}; for (const x of v.voti.values()) conta[x] = (conta[x] || 0) + 1;
  $$('#overlay .cv').forEach(e => { const n = conta[e.dataset.id] || 0; const s = e.querySelector('.n'); if (s.textContent !== String(n)) { s.textContent = n; s.classList.remove('pop-in'); void s.offsetWidth; s.classList.add('pop-in'); } });
  const f = $('#overlay .cv-fatti'); if (f) f.textContent = `${v.voti.size}/${v.cand.length} hanno votato`;
  if (v.voti.size >= v.cand.length) setTimeout(() => chiudiVotoCapo(), 700);
}
async function chiudiVotoCapo(annulla) {
  const v = S.votoCapo; if (!v) return;
  clearInterval(v.int); S.votoCapo = null;
  for (const id of v.cand) { const p = S.players.get(id); if (p?.peer) net.send(p.peer, { t: 'capo-voto-fine' }); }
  if (annulla) { closeOverlay(); capoSync(true); return; }
  const conta = {}; for (const x of v.voti.values()) conta[x] = (conta[x] || 0) + 1;
  const max = Math.max(0, ...Object.values(conta));
  const pari = max ? v.cand.filter(id => conta[id] === max) : v.cand.filter(id => S.players.has(id));
  const vince = pari[Math.floor(Math.random() * pari.length)];
  const p = S.players.get(vince);
  if (!p) { closeOverlay(); capoSync(true); return; }
  $$('#overlay .cv').forEach(e => e.classList.toggle(e.dataset.id === vince ? 'vince' : 'perde', true));
  $('#overlay h2').textContent = `👑 ${p.name} è il capo lobby!`;
  $('#overlay .cv-info').textContent = pari.length > 1 ? `Pareggio: deciso a sorte 🎲` : max ? `${max} ${max === 1 ? 'voto' : 'voti'}` : 'Nessun voto: deciso a sorte 🎲';
  $('#overlay .cv-x')?.remove();
  sfx.fanfare(); confetti();
  setCapo(vince);
  await new Promise(r => setTimeout(r, 2600));
  if (S.overlay === 'capo') closeOverlay();
}
function bottoneCapo() {
  const b = $('#b-capo'); if (!b) return;
  const p = S.players.get(S.capo);
  const gm = gmCollegato();
  // col game master il capo lobby non conta: niente "Capo: …" né corona
  b.textContent = p && !gm ? `👑 Capo: ${p.name}` : '👑 Vota il capo';
  b.classList.toggle('giallo', !!p && !gm); b.classList.toggle('panna', !p || gm);
  $$('.pl .corona').forEach(c => c.classList.toggle('hidden', gm));
  b.title = gmCollegato() ? 'C\'è il game master: il capo lobby è in pausa' : 'Nuova votazione per il capo lobby';
  b.classList.toggle('spento', gmCollegato());
}

// ------------------------------------------------------------
//  🗣️ SPIEGA IL GIOCO: le schermate vere sulla TV mentre il capo (o il GM) lo racconta a voce (js/spiega.js)
// ------------------------------------------------------------
let spiegaCarica = false;
async function apriSpiega(id) {
  const g = S.games.find(x => x.id === id), libero = () => S.screen === 'lobby' && !S.overlay;
  if (!g || !SPIEGA[id] || !libero() || spiegaCarica) return;
  spiegaCarica = true;
  let l;
  try { l = await schermateDi(id); }
  catch (e) { console.warn(e); toast('😕 Le schermate non si caricano: riprova'); return; }
  finally { spiegaCarica = false; }
  if (!libero()) return;
  const o = openOverlay('spiega', htmlSpiega(g, l));   // (azzera S.spiega: si riempie dopo)
  S.spiega = { id, i: 0, voci: l.map(x => [x.e, x.t]) };
  o.style.setProperty('--gc', g.colore || '#B98BFF');
  S.spiega.mostra = palcoSpiega(o, l); S.spiega.mostra(0); sfx.whoosh();
  // sulla TV touch: a sinistra si torna indietro, dal resto si va avanti
  $('#overlay .spg').onclick = e => vaiSpiega(S.spiega?.i + (e.clientX < innerWidth * .3 ? -1 : 1));
}
function vaiSpiega(i) {
  const s = S.spiega; if (!s || !Number.isInteger(i) || i === s.i || !s.voci[i]) return;
  s.i = i; s.mostra(i); sfx.pop(); gmSync();
}
const statoSpiega = () => S.spiega && { id: S.spiega.id, i: S.spiega.i, voci: S.spiega.voci };

// ------------------------------------------------------------
//  Overlay generico
// ------------------------------------------------------------
function openOverlay(kind, html) {
  const o = $('#overlay');
  o.innerHTML = html; o.classList.remove('hidden');
  S.overlay = kind; S.spiega = null;
  gmSync();   // iPad e capo sanno subito che c'è un overlay
  return o;
}
function closeOverlay() {
  const o = $('#overlay');
  o.classList.add('hidden'); o.innerHTML = '';
  S.overlay = null; S.spiega = null;
  gmSync();   // (segnalazione 19/12: chiuso il voto del capo, i suoi bottoni restavano spenti)
}

// ------------------------------------------------------------
//  Timer
// ------------------------------------------------------------
const timer = {
  total: 0, remaining: 0, running: false, _int: null, onEnd: null, onTick: null,
  start(sec, { onEnd, onTick } = {}) {
    this.stop();
    this.total = this.remaining = sec; this.onEnd = onEnd || null; this.onTick = onTick || null;
    this.running = true; this._loop(); this.draw(true); gmSync();
  },
  _loop() {
    clearInterval(this._int);
    this._int = setInterval(() => {
      if (!this.running || S.paused) return;
      this.remaining = Math.max(0, this.remaining - 1);
      if (this.remaining <= 5 && this.remaining > 0) sfx.tick();
      this.onTick && this.onTick(this.remaining);
      this.draw(); gmSync();
      if (this.remaining <= 0) {
        this.running = false; clearInterval(this._int); sfx.timeUp();
        const cb = this.onEnd; this.onEnd = null;
        if (cb) cb(); else S.current?.handlers?.onTimerEnd?.();
      }
    }, 1000);
  },
  pause() { this.running = false; this.draw(); gmSync(); },
  resume() { if (this.remaining > 0) { this.running = true; this._loop(); this.draw(); gmSync(); } },
  add(s) { this.remaining = Math.max(0, this.remaining + s); this.total = Math.max(this.total, this.remaining); this.draw(); gmSync(); },
  stop() { clearInterval(this._int); this.running = false; this.total = this.remaining = 0; this.onEnd = null; this.draw(); gmSync(); },
  draw(reset) {
    const t = $('#timer');
    if (!this.total) { t.classList.add('hidden'); return; }
    t.classList.remove('hidden');
    const c = 2 * Math.PI * 52, fg = t.querySelector('.fg');
    fg.style.strokeDasharray = c;
    if (reset) { fg.style.transition = 'none'; fg.style.strokeDashoffset = 0; void fg.offsetWidth; fg.style.transition = ''; }
    fg.style.strokeDashoffset = c * (1 - this.remaining / this.total);
    t.querySelector('span').textContent = this.remaining;
    t.classList.toggle('low', this.remaining <= 5);
    t.classList.toggle('paused', !this.running || S.paused);
  },
};

// ------------------------------------------------------------
//  Punteggi
// ------------------------------------------------------------
function addPoints(pid, n, { silent } = {}) {
  const p = S.players.get(pid);
  if (!p || !n) return;
  // sotto zero solo nei giochi che lo prevedono (puntiNegativi: Il Quiz di Fabio)
  p.score = S.current?.meta.puntiNegativi ? p.score + n : Math.max(0, p.score + n);
  save(); sendYou(p); gmSync();
  renderScorebar();
  if (!silent) {
    const sb = $(`.sb[data-id="${pid}"]`);
    if (sb) { const f = el(`<div class="plus ${n < 0 ? 'neg' : ''}">${n > 0 ? '+' : ''}${n}</div>`); sb.appendChild(f); setTimeout(() => f.remove(), 1700); }
  }
}

function renderScorebar(marks = {}) {
  const bar = $('#scorebar');
  if (!bar || S.screen !== 'game') return;
  // giochi a squadre (ctx.squadre): pillole colorate per squadra e raggruppate (segnalazione 14/12: 'non si capisce chi è di che squadra')
  const SQB = S.current?.squadre || null;
  const gioc = giocatori();
  const list = [...(SQB ? [...gioc].sort((a, b) => (SQB[a.id]?.i ?? 9) - (SQB[b.id]?.i ?? 9)) : gioc), ...playersList().filter(p => p.spett)];
  const existing = new Map($$('.sb', bar).map(e => [e.dataset.id, e]));
  bar.querySelectorAll('.sb').forEach(e => { if (!S.players.has(e.dataset.id)) e.remove(); });
  for (const p of list) {
    let e = existing.get(p.id);
    if (!e) {
      e = el(`<div class="sb pop-in" data-id="${p.id}"><span class="av">${renderBust(p.avatar, { size: 62 })}</span><div class="col"><span class="n"></span><span class="s"></span></div></div>`);
      bar.appendChild(e);
    }
    e.querySelector('.n').innerHTML = `<span>${esc(corto(p.name))}</span>`;   // span: il colore del nome sta sul figlio, l'ombra sul padre (Safari)
    const lk = look(p.id);
    const cl = classiLook(lk);
    e.className = (e.className.replace(/\b(cornice|nome|mossa|sfondo)-\S+/g, '').trim() + ' ' + cl).trim();
    // 🐾 animale da compagnia accanto al busto
    const petKey = lk.animale ? [lk.animale.anim, lk.animale.cicla ? 'c' : lk.animale.e].join('|') : '';
    if ((e.dataset.petKey || '') !== petKey) { e.dataset.petKey = petKey; e.querySelector('.pet')?.remove(); if (lk.animale) e.querySelector('.av').insertAdjacentHTML('afterend', petTag(lk.animale)); }
    // ✨ aura attorno al busto
    const auraKey = lk.aura || '';
    if ((e.dataset.auraKey || '') !== auraKey) { e.dataset.auraKey = auraKey; e.querySelector('.aura')?.remove(); if (lk.aura) e.querySelector('.av').insertAdjacentHTML('beforeend', auraTag(lk)); }
    e.classList.toggle('spett', !!p.spett);
    if (p.spett) e.querySelector('.s').textContent = '👀 guarda'; else countTo(e.querySelector('.s'), p.score);
    e.classList.toggle('off', !p.connected);
    const sq = SQB?.[p.id];
    e.classList.toggle('sq-0', sq?.i === 0); e.classList.toggle('sq-1', sq?.i === 1);
    const tagHtml = sq ? `<i class="sq-tag">${sq.emoji || ''}</i>` : '';
    if ((e.querySelector('.sq-tag')?.outerHTML || '') !== tagHtml) { e.querySelector('.sq-tag')?.remove(); if (tagHtml) e.insertAdjacentHTML('afterbegin', tagHtml); }
    bar.appendChild(e);   // ordine (per squadra)
    if (marks[p.id] !== undefined) e.classList.toggle('done', !!marks[p.id]);
  }
}
function countTo(node, target) {
  const from = Number(node.dataset.v || 0);
  node.dataset.v = target;
  if (from === target) { node.textContent = target; return; }
  const t0 = performance.now(), d = 700;
  (function f(t) {
    const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
    node.textContent = Math.round(from + (target - from) * e);
    if (k < 1) requestAnimationFrame(f);
  })(t0);
}

// ---------- emote sulla barra punti ----------
const emoteTimers = new Map();
function emote(pid, em, ms = 2600) {
  const p = S.players.get(pid);
  const box = $(`.sb[data-id="${pid}"] .av`);
  if (!p || !box) return;
  box.innerHTML = renderBust(p.avatar, { size: 62, emote: em });
  clearTimeout(emoteTimers.get(pid));
  emoteTimers.set(pid, setTimeout(() => { if (box.isConnected) box.innerHTML = renderBust(p.avatar, { size: 62 }); }, ms));
}

// ---------- emote mandate dai telefoni ----------
// una ogni ATTESA_EMOTE ms per giocatore: se arriva prima, parte appena scade (tiene solo l'ultima)
const emoteUltima = new Map(), emoteCoda = new Map();
function riceviEmote(p, id) {
  const em = id === 'speciale' ? specialeDi(p.avatar) : trovaEmote(id);
  if (!em) return;
  try { contaEmote(p, id); } catch (e) {}
  const now = Date.now(), wait = (emoteUltima.get(p.id) || 0) + ATTESA_EMOTE - now;
  if (wait <= 0 && !emoteCoda.has(p.id)) return mostraEmote(p, em);
  const giaInCoda = emoteCoda.has(p.id);
  emoteCoda.set(p.id, em);
  if (!giaInCoda) setTimeout(() => {
    const e = emoteCoda.get(p.id); emoteCoda.delete(p.id);
    if (e && S.players.has(p.id)) mostraEmote(p, e);
  }, Math.max(0, wait));
}
function mostraEmote(p, em, muto = false) {
  emoteUltima.set(p.id, Date.now());
  // "emote silenziate" (dicembre 2026) = solo senza audio: si vedono e si mandano sempre
  if (muto || S.emoteMute) {}
  else if (em.id === 'speciale') sfx.speciale(em.suono, chiaveSkin(p.avatar));   // suono della skin
  else sfx.emote(em.id);
  const anim = em.av || em.id;
  if (S.screen === 'game') {
    emote(p.id, anim, 2200);
    emojiVolante($(`.sb[data-id="${p.id}"]`), em.emoji);
    try { S.current?.handlers?.onEmote?.(p, em); } catch (e) { console.error(e); }
  } else {
    const pl = $(`.pl[data-id="${p.id}"]`), bub = pl?.querySelector('.bub');
    if (!bub) return;
    bub.innerHTML = renderBust(p.avatar, { size: 84, emote: anim });
    clearTimeout(bub._t); bub._t = setTimeout(() => { if (bub.isConnected) bub.innerHTML = renderBust(p.avatar, { size: 84 }); }, 2200);
    emojiVolante(pl, em.emoji);
  }
}
// ---------- emote fusione (due o più skin insieme) ----------
const fusUltime = new Map(), fusAttesa = new Map(), fusRecenti = new Map();
const giocatoriCollegati = () => [...S.players.values()].filter(p => p.peer && p.connected !== false);
function inviaFusioni() {
  const tutti = giocatoriCollegati();
  for (const p of tutti) {
    const lista = fusioniPer(p, tutti), j = JSON.stringify(lista);
    if (fusUltime.get(p.id) !== j) { fusUltime.set(p.id, j); net?.send(p.peer, { t: 'fusioni', lista }); }
  }
}
function esitoFusione(p, ok, testo) { if (p?.peer) net.send(p.peer, { t: 'fusione-esito', ok, testo }); }
const nomiE = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l.at(-1) : (l[0] || '');
const fusGruppi = new Map();   // chiave gruppo → { id, da, altri:[pid], si:Set, timer }
function chiediFusione(p, id, con) {
  const f = trovaFusione(id);
  const ids = (Array.isArray(con) ? con : [con]).map(String);
  const disp = fusioniPer(p, giocatoriCollegati()).find(x => x.id === id && x.con.length === ids.length && x.con.every(c => ids.includes(c)));
  if (!f || !disp) return esitoFusione(p, false, 'Fusione non disponibile');
  const altri = disp.con.map(c => S.players.get(c)).filter(q => q?.peer);
  if (altri.length !== disp.con.length) return esitoFusione(p, false, 'Fusione non disponibile');
  const chiave = [p.id, ...disp.con].sort().join('|');
  if (Date.now() - (fusRecenti.get(chiave) || 0) < 8000) return esitoFusione(p, false, 'Aspettate un attimo prima di rifarla');
  const vecchio = fusGruppi.get(chiave); if (vecchio) clearTimeout(vecchio.timer);
  const g = { id, da: p.id, altri: disp.con, si: new Set() };
  g.timer = setTimeout(() => {
    if (fusGruppi.get(chiave) !== g) return;
    fusGruppi.delete(chiave);
    const mancano = g.altri.filter(c => !g.si.has(c)).map(c => S.players.get(c)).filter(Boolean);
    const testo = `${nomiE(mancano.map(q => q.name))} non ${mancano.length > 1 ? 'hanno' : 'ha'} risposto`;
    esitoFusione(p, false, testo);
    for (const c of g.altri) { const q = S.players.get(c); if (!q?.peer) continue; if (g.si.has(c)) esitoFusione(q, false, testo); else net.send(q.peer, { t: 'fusione-scaduta' }); }
  }, 15000);
  fusGruppi.set(chiave, g);
  for (const q of altri) net.send(q.peer, { t: 'fusione-chiede', id, da: p.id, daNome: p.name, nome: f.nome, emoji: f.emoji || '🤝', altri: altri.filter(x => x.id !== q.id).map(x => x.name) });
}
function rispostaFusione(q, id, daId, si) {
  const voce = [...fusGruppi].find(([, g]) => g.id === id && g.da === daId && g.altri.includes(q.id));
  if (!voce) return;
  const [chiave, g] = voce;
  const p = S.players.get(daId), f = trovaFusione(id);
  if (!p || !f) { clearTimeout(g.timer); fusGruppi.delete(chiave); return; }
  if (!si) {
    clearTimeout(g.timer); fusGruppi.delete(chiave);
    const testo = `${q.name} ha detto di no 😅`;
    esitoFusione(p, false, testo);
    for (const c of g.altri) { if (c === q.id) continue; const x = S.players.get(c); if (!x?.peer) continue; if (g.si.has(c)) esitoFusione(x, false, testo); else net.send(x.peer, { t: 'fusione-scaduta' }); }
    return;
  }
  g.si.add(q.id);
  if (g.si.size < g.altri.length) {
    const mancano = g.altri.filter(c => !g.si.has(c)).map(c => S.players.get(c)?.name).filter(Boolean);
    esitoFusione(q, true, `Aspetto ${nomiE(mancano)}…`);
    return;
  }
  clearTimeout(g.timer); fusGruppi.delete(chiave);
  const lista = [p, ...g.altri.map(c => S.players.get(c)).filter(Boolean)];
  fusRecenti.set(chiave, Date.now());
  mostraFusione(f, lista);
  for (const x of lista) esitoFusione(x, true, `${f.emoji || '🤝'} ${f.nome}!`);
}
function mostraFusione(f, lista) {
  try { contaFusione(f, lista); } catch (e) {}
  if (!S.emoteMute) sfx.fusione(f.id, f.suono);
  const em = { id: 'fusione', emoji: f.emoji || '🤝', av: 'sp-' + (f.anim || 'gloria') };
  for (const x of lista) mostraEmote(x, em, true);
  const size = lista.length <= 2 ? 96 : lista.length === 3 ? 84 : lista.length === 4 ? 72 : 60;
  const meta = Math.ceil(lista.length / 2);
  const busti = l => l.map(x => renderBust(x.avatar, { size, emote: em.av })).join('');
  const b = el(`<div class="fus-banner ${lista.length > 2 ? 'gruppo' : ''}"><div class="fus-lato">${busti(lista.slice(0, meta))}</div><div class="fus-t"><span>${em.emoji}</span><b>${esc(f.nome)}</b><small>${esc(lista.map(x => x.name).join(' + '))}</small></div><div class="fus-lato">${busti(lista.slice(meta))}</div></div>`);
  $('#app').appendChild(b);
  setTimeout(() => b.classList.add('via'), 2800); setTimeout(() => b.remove(), 3300);
}

function emojiVolante(box, emoji) {
  if (!box) return;
  const f = el(`<span class="em-vola" style="--x:${Math.round(Math.random() * 40 - 20)}px">${emoji}</span>`);
  box.querySelectorAll('.em-vola').forEach(x => x.remove());
  box.appendChild(f); setTimeout(() => f.remove(), 1900);
  box.classList.add('con-emo'); clearTimeout(box._emo); box._emo = setTimeout(() => box.classList.remove('con-emo'), 2300);
}
// 🔔 volume delle emote 0..1 (salvato su questa TV, ma mai lo zero: la sera dopo si riparte con l'audio)
const K_VOL_EMOTE = 'caciara-emote-vol';
const volEmoteSalvato = () => { const v = Number(localStorage.getItem(K_VOL_EMOTE)); return v > 0 && v <= 1 ? v : .5; };
let tVolEmote;
S.emoteVol = volEmoteSalvato(); impostaVolEmote(S.emoteVol * 2);
function setEmoteVol(v) {
  v = Math.max(0, Math.min(1, Number(v) || 0));
  S.emoteVol = v; impostaVolEmote(v * 2);
  // si salva quando il dito si ferma: trascinando fino a zero resta ricordato il volume di prima
  clearTimeout(tVolEmote); if (v) tVolEmote = setTimeout(() => localStorage.setItem(K_VOL_EMOTE, String(v)), 1000);
  if (S.emoteMute !== !v) {
    S.emoteMute = !v;
    for (const [peerId, w] of S.peers) if (w.kind === 'player') net.send(peerId, { t: 'emote-stato', on: !!v });
    toast(v ? '🔊 Audio delle emote acceso' : '🔇 Audio delle emote spento');
  }
  gmSync();
}
const setEmoteMute = v => setEmoteVol(v ? 0 : volEmoteSalvato());

// ---------- intermezzi animati ----------
// pause più lunghe tra una scena e l'altra (richiesta di Marco: i cambi erano troppo veloci)
const RESPIRO = { via: 900, classifica: 1200, round: 1500 };
function intermezzo(tipo = 'round', o = {}) {
  const list = playersList().slice(0, 10);
  const app = $('#app');
  let html = '', dur = o.durata;
  if (tipo === 'via') {
    dur = (dur || 3300) + RESPIRO.via;
    html = `<div class="inter inter-via">
      <div class="iv-num" style="animation-delay:0s">3</div><div class="iv-num" style="animation-delay:.75s">2</div><div class="iv-num" style="animation-delay:1.5s">1</div>
      <div class="iv-go" style="font-size:${(t => t.length > 16 ? 110 : t.length > 10 ? 150 : 220)(o.titolo || 'VIA!')}px">${esc(o.titolo || 'VIA!')}</div>
      <div class="iv-crew">${list.map((p, i) => `<div style="animation-delay:${i * .07}s">${renderAvatar(p.avatar, { size: 170, emote: 'esulta' })}</div>`).join('')}</div>
    </div>`;
    [0, 750, 1500].forEach(t => setTimeout(() => sfx.tock(), t));
    setTimeout(() => sfx.fanfare(), 2250);
  } else if (tipo === 'classifica') {
    dur = (dur || 2600) + RESPIRO.classifica;
    html = `<div class="inter inter-cl">
      <div class="ic-title">${esc(o.titolo || 'Rullo di tamburi…')}</div>
      <div class="ic-crew">${list.map((p, i) => `<div style="animation-delay:${i * .05}s">${renderAvatar(p.avatar, { size: 160, emote: i % 2 ? 'sorpreso' : 'balla' })}</div>`).join('')}</div>
    </div>`;
    for (let t = 0; t < 1800; t += 90) setTimeout(() => sfx.tick(), t);
  } else {
    dur = (dur || 1900) + RESPIRO.round;
    html = `<div class="inter inter-round">
      <div class="ir-band"><div class="ir-title">${esc(o.titolo || '')}</div>${o.sottotitolo ? `<div class="ir-sub">${esc(o.sottotitolo)}</div>` : ''}</div>
      <div class="ir-run">${list.map((p, i) => `<div style="animation-delay:${i * .09}s;bottom:${(i % 3) * 30}px">${renderAvatar(p.avatar, { size: 190, emote: 'corre' })}</div>`).join('')}</div>
    </div>`;
    sfx.whoosh();
  }
  const node = el(html);
  node.style.setProperty('--dur', dur + 'ms');
  app.appendChild(node);
  return new Promise(res => setTimeout(() => {
    node.classList.add('out');
    setTimeout(() => { node.remove(); res(); }, 350);
  }, dur));
}

// ---------- classifica ----------
function showScores({ title = 'Classifica', wait = true } = {}) {
  const list = giocatori().sort((a, b) => b.score - a.score);
  const max = Math.max(1, ...list.map(p => p.score));
  const box = openOverlay('scores', `<div class="board card">
    <h2>🏆 ${esc(title)}</h2>
    <div class="rows">${list.map((p, i) => `<div class="brow" style="animation-delay:${i * .07}s;--pc:${COLORI[p.avatar?.colore] || '#B98BFF'}">
      <div class="pos">${i + 1}</div>${renderBust(p.avatar, { size: 70 })}<div class="nm">${esc(corto(p.name))}</div>
      <div class="bar"><i data-w="${(p.score / max) * 100}"></i></div><div class="pt">${p.score}</div></div>`).join('')}</div>
    <div class="press-next">Avanti: <b>SPAZIO</b> o dal game master</div>
  </div>`);
  setTimeout(() => box.querySelectorAll('.bar i').forEach(i => i.style.width = i.dataset.w + '%'), 300);
  sfx.whoosh();
  gmSync();
  if (!wait) return Promise.resolve();
  return waitNext().then(() => { if (S.overlay === 'scores') closeOverlay(); gmSync(); });
}

async function podium({ righe = null, titolo = null, unita = 'punti', monete = null } = {}) {
  // righe: [{ p, punti }] già in ordine (torneo); se manca, la partita appena finita
  const pt = new Map((righe || giocatori().map(p => ({ p, punti: p.score }))).map(r => [r.p, r.punti]));
  const list = [...pt.keys()].sort((x, y) => pt.get(y) - pt.get(x));
  const [a, b, c] = list;
  const podioDi = p => { const c = look(p.id).podio; return c ? 'podio-' + c : ''; };
  const festaDi = p => { const c = look(p.id).festa; return c ? `<div class="festa festa-${c}" aria-hidden="true">${'<i></i>'.repeat(9)}</div>` : ''; };   // 🎆 festa sul podio (negozio, creatore)
  const step = (p, cls, n) => p ? `<div class="step ${cls} ${podioDi(p)}">${festaDi(p)}<div class="pd-av">${renderAvatar(p.avatar, { size: 190, emote: n === 1 ? 'esulta' : n === 2 ? 'saluta' : 'ride' })}${petTag(look(p.id).animale)}</div><div class="nm">${esc(corto(p.name))}</div><div class="pt">${pt.get(p)} ${pt.get(p) === 1 && unita === 'punti' ? 'punto' : unita}</div>${monete?.get(p.id) ? `<div class="mo">+${monete.get(p.id)} 💰</div>` : ''}<div class="blk"><span>${n}</span></div></div>` : `<div class="step ${cls}"></div>`;
  const med = [];
  for (const [pid, ms] of (S.medaglie || new Map())) { const p = S.players.get(pid); if (p) ms.forEach(m => med.push({ p, m })); }
  const medHtml = med.length ? `<div class="medals">${med.map(({ p, m }, i) => `<span class="medal" style="animation-delay:${2.4 + i * .15}s"><span class="e">${m.emoji}</span>${renderBust(p.avatar, { size: 36, animato: false })}<span>${esc(m.nome)} <small>${esc(p.name)}${m.desc ? ' · ' + esc(m.desc) : ''}</small></span></span>`).join('')}</div>` : '';
  const riv = !righe && S.rivincita && !S.current?.meta.strumento ? S.games.find(g => g.id === S.rivincita) : null;
  openOverlay('podium', `<div class="podium ${med.length ? 'has-medals' : ''}"><h1 class="logo">${esc(titolo || `Vince ${a?.name || '…'}!`)}</h1><div class="steps">${step(b, 'p2', 2)}${step(a, 'p1', 1)}${step(c, 'p3', 3)}</div>${medHtml}
    ${riv ? `<div class="pod-azioni"><button class="btn giallo" id="b-riv-pod">🔁 Rivincita <small>(R)</small></button><span>Avanti = torna alla lobby</span></div>` : ''}</div>`);
  if ($('#b-riv-pod')) $('#b-riv-pod').onclick = () => chiediRivincita();
  setTimeout(() => { sfx.fanfare(); confetti({ count: 220 }); }, 1900);
  const myMed = p => [(S.medaglie?.get(p.id) || []).map(m => m.emoji + ' ' + m.nome).join('  '), monete?.get(p.id) ? `+${monete.get(p.id)} 💰` : ''].filter(Boolean).join('  ');
  for (const p of list) sendScreen(p.id, { t: 'screen', view: 'wait', data: myMed(p) ? { ...(p === a ? { title: 'HAI VINTO! 🏆', mood: 'felice', emoji: '🥇' } : { title: `${list.indexOf(p) + 1}° posto`, emoji: '🏅' }), text: `${pt.get(p)} ${pt.get(p) === 1 && unita === 'punti' ? 'punto' : unita} · ${myMed(p)}` } : p === a ? { title: 'HAI VINTO! 🏆', text: `${pt.get(p)} ${pt.get(p) === 1 && unita === 'punti' ? 'punto' : unita}`, mood: 'felice', emoji: '🥇' } : { title: `${list.indexOf(p) + 1}° posto`, text: `${pt.get(p)} ${pt.get(p) === 1 && unita === 'punti' ? 'punto' : unita}`, emoji: ['🥈', '🥉'][list.indexOf(p) - 1] || '👏' } });
  await waitNext();
  closeOverlay();
}

// ------------------------------------------------------------
//  "Avanti": tastiera, click o game master
// ------------------------------------------------------------
function waitNext() {
  return new Promise(res => { S.nextWaiters.push(res); gmSync(); });
}
function next() {
  if (S.nextWaiters.length) { const r = S.nextWaiters.pop(); sfx.click(); r(); gmSync(); return; }
  action('next');
}
function action(id, valore) {
  const h = S.current?.handlers;
  if (h?.onAction) try { h.onAction(id, valore); } catch (e) { console.error(e); }
}

function setPaused(v) {
  if (S.screen !== 'game') return;
  S.paused = v;
  if (v) {
    musica.attenua(.35);
    openOverlay('pause', `<div class="pause-card card"><div class="ic">☕</div><h1>Pausa</h1><p>Si riprende tra poco…</p></div>`);
    S.current?.handlers?.onPause?.(true);
  } else {
    if (S.overlay === 'pause') closeOverlay();
    musica.attenua(1);
    S.current?.handlers?.onPause?.(false);
  }
  // anche i telefoni si fermano (velo "Pausa" sopra il gioco)
  net?.broadcast({ t: 'pausa', on: !!v });
  timer.draw(); gmSync();
}

// ------------------------------------------------------------
//  Avvio e fine di un gioco
// ------------------------------------------------------------
async function startGame(id, { rivincita = false } = {}) {
  const meta = trovaGioco(id);
  if (!meta) return;
  // rivincita dal podio: la partita vecchia va chiusa davvero (segnalazione 14/12: Sarabanda lasciava il suo
  // lettore YouTube col solito id e quello nuovo non partiva più → TV vuota)
  if (S.current) stopGame();
  applicaSpettatori();
  S.selected = id; S.ultimoGioco = id;
  chiudiVetrina(true);
  // la musica suona solo nella presentazione, poi sfuma e tace quando parte il gioco vero (niente loop durante la partita)
  musica.suona(!rivincita && suonaInGioco(id) ? id : null);
  closeOverlay(); $$('.popover').forEach(x => x.remove());
  show('game');
  const stage = $('#stage');
  stage.innerHTML = '';
  $('#scorebar').innerHTML = '';
  S.current = { meta, handlers: {}, controls: [], info: '', question: null,
    // 🔮 pronostico "chi vince?" (sui telefoni nei tempi morti): si sceglie nei primi PRON_MS
    pron: { scelte: new Map(), fine: Date.now() + PRON_MS, esito: null } };
  // giochi senza punteggio (cooperativi): niente numeri nella barra e niente podio "Vince X"
  $('#app').classList.toggle('senza-punti', !!meta.senzaPunti);
  S.medaglie = new Map();
  // punteggio della singola partita: si riparte da zero
  for (const p of S.players.values()) { p.score = 0; sendYou(p); }
  save();
  S.paused = false; net?.broadcast({ t: 'pausa', on: false }); musica.attenua(1);
  renderScorebar();

  for (const p of playersList()) sendScreen(p.id, { t: 'screen', view: 'wait', data: p.spett ? ATTESA_SPETT : { title: meta.nome, text: 'Si parte! Guarda la TV 📺', emoji: meta.icona } });

  // intro
  stage.innerHTML = `<div class="intro"><div class="card"><div class="ic">${meta.icona}</div><h1>${esc(meta.nome)}</h1><p>${esc(meta.descrizione || '')}</p></div></div>`;
  sfx.fanfare();
  const questa = S.current;
  await sleep(2800);
  if (S.current !== questa) return;
  musica.suona(null);   // parte il gioco: la musica sfuma
  stage.innerHTML = '';

  const ctx = makeCtx(meta, { rivincita });
  try {
    S.current.handlers = (await meta.host(ctx)) || {};
  } catch (e) {
    console.error(e);
    toast('⚠️ Errore nel gioco: ' + esc(e.message));
  }
  gmSync();
}

function stopGame() {
  if (!S.current) return;
  try { S.current.handlers?.destroy?.(); } catch (e) { console.error(e); }
  S.current = null; S.paused = false; S.nextWaiters = []; net?.broadcast({ t: 'pausa', on: false });
  timer.stop();
  $('#stage').innerHTML = '';
  closeOverlay();
}

function makeCtx(meta, { rivincita = false } = {}) {
  const mio = S.current;   // la partita di QUESTO ctx (con la rivincita il meta è lo stesso, la partita no)
  const alive = () => !!mio && S.current === mio;
  return {
    meta,
    stage: $('#stage'),
    base: meta.base,
    // giocatori
    players: (opts = {}) => giocatori().filter(p => opts.conTelefono ? !p.local : true),
    player: pid => S.players.get(pid),
    addPoints,
    // telefoni
    sendTo: (pid, view, data) => alive() && sendScreen(pid, { t: 'screen', view: 'game', game: meta.id, sub: view, data }),
    sendAll: (view, data, filter) => alive() && giocatori().forEach(p => (!filter || filter(p)) && sendScreen(p.id, { t: 'screen', view: 'game', game: meta.id, sub: view, data })),
    phoneWait: (pid, data) => {
      const targets = pid ? [S.players.get(pid)].filter(Boolean) : giocatori();
      targets.forEach(p => sendScreen(p.id, { t: 'screen', view: 'wait', data }));
    },
    // tempo e ritmo
    timer,
    waitNext,
    sleep,
    // game master
    // vista = facoltativa, per il pannello nuovo del game master (js/gm-nuovo.js)
    setControls: (controls, vista) => { if (alive()) { S.current.controls = controls || []; S.current.vista = vista || null; gmSync(); } },
    setInfo: info => { if (alive()) { S.current.info = info || ''; gmSync(); } },
    // domanda visibile solo al game master: { testo, risposte:[], corretta, numero, nota, prossima }
    setQuestion: q => { if (alive()) { S.current.question = q || null; gmSync(); } },
    // grafica
    // medaglia di fine partita: ctx.medaglia(id, { emoji, nome, desc })
    medaglia: (pid, m) => { if (!S.players.has(pid)) return; if (!S.medaglie.has(pid)) S.medaglie.set(pid, []); S.medaglie.get(pid).push(m); },
    showScores, podium, confetti, sfx, renderAvatar, renderBust, esc, el, toast,
    // emote sull'avatar della barra punti: ctx.emote(id, 'esulta'|'triste'|'balla'|..., ms)
    emote,
    // intermezzo animato a tutto schermo: 'via' | 'round' | 'classifica'
    intermezzo: (tipo, o) => alive() ? intermezzo(tipo, o) : Promise.resolve(),
    markPlayers: marks => renderScorebar(marks),
    // squadre(map) — {pid: {i: 0|1, emoji}} oppure null: colora e raggruppa la barra punti
    squadre: map => { if (S.current && alive()) { S.current.squadre = map || null; renderScorebar(); } },
    // dati
    loadJSON: async file => (await fetch(new URL(file, meta.base), { cache: 'no-store' })).json(),
    // fine
    end: async ({ podio = true } = {}) => {
      if (!alive()) return;
      timer.stop();
      // albo d'oro + monete: la partita finita si scrive nella memoria della serata
      let monete = null;
      try {
        const cl = giocatori().map(p => ({ p, punti: p.score })).sort((a, b) => b.punti - a.punti);
        if (cl.length) monete = registraPartita(meta, cl, S.medaglie || new Map());
        chiudiPronostici(monete);
        for (const [pid, lista] of monete?.imprese || []) avvisaImpresa(S.players.get(pid), lista);
      } catch (e) { console.error('albo', e); }
      if (!meta.strumento) S.rivincita = meta.id;   // dopo i buzzer resta la rivincita del gioco di prima
      S.vogliaRivincita = false;
      // le impostazioni scelte (se il gioco le ricorda) restano per la rivincita
      try { const f = S.current?.ricorda; if (f) { S.ricordi[meta.id] = f(); sessionStorage.setItem('caciara-ricordi', JSON.stringify(S.ricordi)); } } catch (e) { console.error('ricordi', e); }
      // sull'iPad niente più frasi vecchie del gioco ('tocca a Marco') né controlli del gioco
      if (S.current) { S.current.info = '🏆 Partita finita'; S.current.controls = []; S.current.question = null; gmSync(); }
      if (podio && !meta.senzaPunti) await podium({ monete });
      for (const p of playersList()) mandaPortafoglio(p);
      if (S.torneo && alive()) await torneoDopoPartita(meta);
      if (S.vogliaRivincita) { S.vogliaRivincita = false; startGame(meta.id, { rivincita: true }); }
      else lobby();
    },
    get alive() { return alive(); },
    // 🔁 impostazioni ricordate: il gioco legge ctx.ricordo (null la prima volta) e registra ctx.ricorda(() => ({…}))
    ricordo: S.ricordi[meta.id] || null,
    ricorda: f => { if (S.current) S.current.ricorda = f; },
    rivincita,
    get paused() { return S.paused; },
    // c'è un game master collegato? (senza: decide il capo lobby o il gioco da solo)
    get gm() { return gmCollegato(); },
    // tempi giusti anche con la rete lenta: ctx.ora() = orologio della TV; ctx.quando(d) = quando il giocatore ha toccato;
    // ctx.reazione(d, t0) = ms tra la comparsa della domanda SUL SUO TELEFONO (o t0, se dopo) e il tocco
    ora: () => performance.now(),
    quando: d => (d && typeof d._t === 'number') ? d._t : performance.now(),
    reazione: (d, t0) => {
      const t = (d && typeof d._t === 'number') ? d._t : performance.now();
      const v = (d && typeof d._v === 'number') ? Math.max(t0, d._v) : t0;
      return Math.max(0, t - v);
    },
  };
}

// ------------------------------------------------------------
//  Game master (iPad)
// ------------------------------------------------------------
// file mandati dall'iPad (controllo con `file: true`): arrivano a pezzi, uno alla volta, e finiscono in handlers.onFile([File…])
let invioFile = null;
function pezzoFile(peerId, m) {
  if (!S.current?.handlers?.onFile || !Array.isArray(m.nomi) || m.nomi.length > 60) return;
  if (invioFile?.id !== m.invio) invioFile = { id: m.invio, file: m.nomi.map(() => []), finito: false };
  const v = invioFile;
  if (v.file[m.f] && typeof m.dati === 'string' && m.dati.length < 400000) v.file[m.f][m.i] = Uint8Array.from(atob(m.dati), c => c.charCodeAt(0));
  net.send(peerId, { t: 'gm-file-ok', invio: m.invio, k: m.k });
  if (m.ultimo && !v.finito) {
    v.finito = true;
    const files = v.file.map((p, i) => new File(p, String(m.nomi[i])));
    invioFile = { id: m.invio, file: [], finito: true };
    try { S.current.handlers.onFile(files); } catch (e) { console.error(e); }
  }
}
function handleGM(m) {
  switch (m.cmd) {
    case 'points': addPoints(m.pid, Number(m.delta) || 0); break;
    case 'setScore': { const p = S.players.get(m.pid); if (p) addPoints(p.id, (Number(m.value) || 0) - p.score, { silent: true }); break; }
    case 'timer':
      if (m.action === 'start') timer.start(Number(m.sec) || 30);
      else if (m.action === 'pause') timer.pause();
      else if (m.action === 'resume') timer.resume();
      else if (m.action === 'add') timer.add(Number(m.sec) || 10);
      else if (m.action === 'stop') timer.stop();
      break;
    case 'next': next(); break;
    case 'action': action(m.id, typeof m.valore === 'string' ? m.valore.slice(0, 40) : undefined); break;
    case 'foto':
      if (typeof m.dati === 'string' && m.dati.startsWith('data:image/') && m.dati.length < 1500000)
        try { S.current?.handlers?.onFoto?.({ dati: m.dati, mini: typeof m.mini === 'string' && m.mini.startsWith('data:image/') ? m.mini : m.dati }, null); } catch (e) { console.error(e); }
      return;
    case 'scores':
      if (S.overlay === 'scores') next();
      else showScores({ wait: true });
      break;
    case 'pause': setPaused(!S.paused); break;
    case 'lobby': lobby(); break;
    case 'select': selectGame(m.id); break;
    case 'torneo':
      if (m.azione === 'inizia') iniziaTorneo();
      else if (m.azione === 'classifica' && S.screen !== 'game' && !S.overlay) showTorneo();
      else if (m.azione === 'chiudi' && !S.overlay) chiudiTorneo();
      break;
    case 'emote-mute': setEmoteMute(m.on !== undefined ? !!m.on : !S.emoteMute); break;
    case 'emote-vol': setEmoteVol(m.v); break;
    case 'musica-vol': musica.volume(m.v); gmSync(); break;
    case 'spiega':
      if (m.azione === 'chiudi') { if (S.overlay === 'spiega') closeOverlay(); }
      else if (m.azione === 'vai') vaiSpiega(m.i);
      else apriSpiega(S.selected);
      break;
    case 'griglia': if (S.screen === 'lobby') chiudiVetrina(); break;
    case 'slot': if (S.screen === 'lobby' && !S.overlay) slotGiochi(); break;
    case 'wrapped': if (S.screen === 'lobby' && !S.overlay) wrapped(); break;
    case 'foto-ricordo': if (S.screen === 'lobby' && !S.overlay) fotoRicordo(); break;
    case 'tema': if (m.tema) setTema(m.tema, true); else nextTema(); break;
    case 'start': if (S.screen !== 'game') startGame(m.id || S.selected); break;
    case 'rivincita': chiediRivincita(); break;
    case 'kick': removePlayer(m.pid); break;
    case 'title': if (S.screen === 'title') { audio.unlock(); lobby(); } break;
    case 'aggiorna': aggiornaTutti(); return;
    case 'nuovo-codice': nuovoCodice(); return;
  }
  gmSync();
}

let gmTimer = null;
function gmSync(now) {
  if (!net) return;
  const send = () => {
    gmTimer = null;
    const state = {
      screen: S.screen,
      paused: S.paused,
      overlay: S.overlay,
      waitingNext: S.nextWaiters.length > 0,
      code,
      selected: S.selected,
      vetrina: vetrinaAperta(),
      players: playersList().map(pub),
      games: S.games.filter(g => !g.presto).map(g => ({ id: g.id, nome: g.nome, icona: g.icona, colore: g.colore, collegamento: !!g.collegamento, spiega: !!SPIEGA[g.id] })),
      spiega: statoSpiega(), puoIniziare: canStart(),
      strumenti: strumentiMenu(),
      game: S.current ? { id: S.current.meta.id, nome: S.current.meta.nome, icona: S.current.meta.icona, vista: S.current.vista, controls: S.current.controls, info: S.current.info, question: S.current.question, timerProprio: !!S.current.meta.timerProprio, suo: !!S.current.meta.pannelloNuovo } : null,
      timer: { total: timer.total, remaining: timer.remaining, running: timer.running },
      tema: document.documentElement.dataset.tema || 'notte', temi: TEMI,
      emoteMute: S.emoteMute, emoteVol: S.emoteVol,
      musicaVol: musica.vol,
      rivincita: infoRivincita(),
      torneo: S.torneo ? { partite: S.torneo.partite.map(g => g.icona + ' ' + g.nome), classifica: classificaTorneo().map(r => ({ id: r.p.id, name: r.p.name, punti: r.punti })) } : null,
    };
    for (const [peerId, w] of S.peers) if (w.kind === 'gm') net.send(peerId, { t: 'gm-state', state });
    capoSync();
  };
  if (now) { clearTimeout(gmTimer); send(); }
  else if (!gmTimer) gmTimer = setTimeout(send, 80);
}

// ------------------------------------------------------------
//  Tastiera
// ------------------------------------------------------------
// ------------------------------------------------------------
//  🐞 Segnalazioni automatiche: gli errori di TV e telefoni finiscono in segnalazioni/<data>-auto.md
//  (solo sulla TV vera, con la chiave GitHub dello Studio; non nel laboratorio né in ?local=1)
// ------------------------------------------------------------
const ERR = { lista: [], scritti: 0, timer: null };
const labTV = new URLSearchParams(location.search).has('lab');
const uaCorto = ua => /iPhone|iPad/.test(ua) ? (ua.match(/(iPhone|iPad)[^;)]*/)?.[0] || 'iPhone') + (ua.match(/OS (\d+_\d+)/)?.[1] ? ' iOS ' + ua.match(/OS (\d+_\d+)/)[1].replace('_', '.') : '')
  : /Android/.test(ua) ? 'Android ' + (ua.match(/Android ([\d.]+)/)?.[1] || '') : /Mac OS/.test(ua) ? 'Mac' : 'altro';
function notaErrore(e, chi) {
  if (ERR.lista.length >= 40 || ERR.lista.some(x => x.msg === e.msg)) return;
  ERR.lista.push({ ...e, chi, quando: new Date().toLocaleTimeString('it-IT'), gioco: S.current?.meta?.nome || '—', schermo: S.screen, overlay: S.overlay || '', info: S.current?.info || '' });
  clearTimeout(ERR.timer); ERR.timer = setTimeout(scriviErrori, 20000);
}
async function scriviErrori() {
  if (!ERR.lista.length || labTV || isLocal || ERR.scritti >= 5 || !GH.token()) return;
  const lista = ERR.lista.splice(0), d = new Date(), z = n => String(n).padStart(2, '0');
  const nome = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}-auto`;
  const giochi = [...new Set(lista.map(x => x.gioco))].join(', ');
  const md = `---\nstato: aperta\ntipo: auto\ndove: ${[...new Set(lista.map(x => x.chi.startsWith('📱') ? 'telefono' : 'TV'))].join(' + ')}\ngioco: ${giochi}\nquando: ${d.toLocaleString('it-IT')}\n---\n\n`
    + `Errori raccolti da soli durante la serata (${lista.length}).\n\n`
    + lista.map((x, i) => `## ${i + 1}. ${x.msg.replace(/\n/g, ' ')}\n- chi: ${x.chi}\n- quando: ${x.quando}\n- gioco: ${x.gioco} · schermata \`${x.schermo}\`${x.overlay ? ' · overlay ' + x.overlay : ''}${x.info ? ' · ' + x.info : ''}\n${x.stack ? '\n```\n' + x.stack + '\n```\n' : ''}`).join('\n')
    + `\n## Contesto\n- giocatori: ${playersList().map(p => p.name + (p.local ? ' 📺' : '')).join(', ')}\n- TV: ${uaCorto(navigator.userAgent)} · ${innerWidth}×${innerHeight}\n`;
  ERR.scritti++;
  try { await GH.scrivi(`segnalazioni/${nome}.md`, md, `🐞 Segnalazione automatica: ${lista.length} errori`); }
  catch (e) { ERR.scritti--; ERR.lista.unshift(...lista); }
}
ascoltaErrori(e => notaErrore(e, '📺 TV'));
window.__errori = ERR;
addEventListener('pagehide', () => { clearTimeout(ERR.timer); scriviErrori(); });

addEventListener('keydown', e => {
  if (e.target.matches('input, textarea')) return;
  const k = e.key.toLowerCase();
  if (S.screen === 'title' && (k === 'enter' || k === ' ')) { e.preventDefault(); audio.unlock(); sfx.whoosh(); lobby(); return; }
  if (S.spiega && ['arrowleft', 'arrowright', ' ', 'enter'].includes(k)) { e.preventDefault(); vaiSpiega(S.spiega.i + (k === 'arrowleft' ? -1 : 1)); return; }
  if (k === 'f') toggleFullscreen();
  else if (k === 'm') { $('#b-mute').textContent = audio.toggle() ? '🔇' : '🔊'; musica.aggiorna(); }
  else if (k === 't' && !S.overlay) nextTema();
  else if (k === 'r' && infoRivincita()) chiediRivincita();
  else if (S.screen === 'lobby' && !S.overlay && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
    e.preventDefault();
    moveSelection(k === 'arrowleft' ? -1 : k === 'arrowright' ? 1 : 0, k === 'arrowup' ? -1 : k === 'arrowdown' ? 1 : 0);
  }
  // in lobby: classifica del torneo / podio finale aperti → Avanti
  else if (S.screen === 'lobby' && S.nextWaiters.length && (k === ' ' || k === 'enter')) { e.preventDefault(); next(); }
  else if (S.screen === 'lobby' && k === 'enter' && !S.overlay && canStart()) startGame(S.selected);
  else if (k === 'escape' && S.screen === 'lobby' && !S.overlay && vetrinaAperta()) chiudiVetrina();
  else if (k === 'escape') {
    if (S.overlay && S.overlay !== 'pause' && S.overlay !== 'scores' && S.overlay !== 'podium') { if (S.overlay === 'capo') chiudiVotoCapo(true); else closeOverlay(); }
    else if (S.screen === 'game') { if (confirm('Tornare alla lobby? Il gioco in corso finisce.')) lobby(); }
  }
  else if (S.screen === 'game') {
    if (k === ' ' || k === 'enter' || k === 'arrowright') { e.preventDefault(); next(); }
    else if (k === 'p') setPaused(!S.paused);
    else if (k === 's') handleGM({ cmd: 'scores' });
    else S.current?.handlers?.onKey?.(e);
  }
});

// ------------------------------------------------------------
//  Avvio
// ------------------------------------------------------------
$('#b-gm').onclick = gmPanel;
$('#b-add').onclick = addLocalPlayer;
// ------------------------------------------------------------
//  Manutenzione: aggiorna i file su tutti gli schermi / cambia codice stanza
// ------------------------------------------------------------
let manutenzione = false;
function aggiornaTutti() {
  if (manutenzione) return; manutenzione = true;
  save();
  net?.broadcast({ t: 'aggiorna' });
  sessionStorage.setItem('caciara-dritto', '1');
  toast('🔄 Aggiorno tutti gli schermi…', 3000);
  setTimeout(() => ricaricaTutto(), 600);
}
function nuovoCodice() {
  if (manutenzione) return; manutenzione = true;
  let nuovo = randomCode();
  while (nuovo === code) nuovo = randomCode();
  save();
  sessionStorage.setItem('caciara-code', nuovo);
  sessionStorage.setItem('caciara-dritto', '1');
  net?.broadcast({ t: 'trasloco', code: nuovo });
  toast(`🔑 Nuovo codice: ${nuovo}`, 3000);
  setTimeout(() => location.reload(), 800);
}
$('#b-aggiorna').onclick = () => { if (confirm('Riscaricare tutti i file (personaggi, giochi, grafica) su TV, telefoni e iPad?')) aggiornaTutti(); };
// ✨ avviso quando sul sito c'è una versione nuova: solo fuori dalle partite, dalla lobby aggiorna anche telefoni e iPad
avvisaAggiornamenti({ libero: () => !S.overlay && !S.paused && (S.screen === 'lobby' || S.screen === 'title'), aggiorna: () => S.screen === 'lobby' ? aggiornaTutti() : ricaricaTutto() });
$('#b-codice').onclick = () => { if (confirm('Cambiare il codice della stanza? Telefoni e iPad collegati passano da soli al nuovo codice.')) nuovoCodice(); };
$('#b-capo').onclick = () => { if (gmCollegato()) return toast('🎛️ C\'è il game master: il capo lobby serve solo senza'); if (!conTelefono().length) return toast('Serve almeno un giocatore col telefono'); avviaVotoCapo(); };
$('#b-torneo').onclick = () => { if (S.torneo) showTorneo(); else iniziaTorneo(); };
$('#b-slot').onclick = e => { e.stopPropagation(); slotGiochi(); };
$('#b-foto').onclick = e => { e.stopPropagation(); fotoRicordo(); };
$('#b-wrapped').onclick = () => { if (confirm('Chiudere la serata e vedere la CACIARA Wrapped?')) wrapped(); };
$('#b-start').onclick = () => canStart() && startGame(S.selected);
// schermo intero: sul Mac Fullscreen API; su iPad spiega 'Aggiungi a Home' (Caciara TV) o usa quello di Safari
bottoneSchermoIntero($('#b-fs'), { tv: true });
bottoneSchermoIntero($('#b-fs-titolo'), { tv: true });
// 📱 TV su un tablet (niente tastiera): tocca il titolo per entrare e bottone Avanti al posto dello spazio
const touchTV = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
if (touchTV) {
  document.documentElement.classList.add('tv-touch');
  const h = $('#s-title .hint'); if (h) h.textContent = 'o tocca lo schermo';
}
$('#b-avanti').onclick = e => { e.stopPropagation(); audio.unlock(); next(); };
setInterval(() => {
  const vedi = touchTV && !S.paused && (S.screen === 'game' || S.nextWaiters.length > 0);
  $('#b-avanti').classList.toggle('vedi', vedi);
}, 400);
$('#b-mute').textContent = audio.muted ? '🔇' : '🔊';
$('#b-mute').onclick = () => { $('#b-mute').textContent = audio.toggle() ? '🔇' : '🔊'; musica.aggiorna(); };
document.addEventListener('click', e => { if (!e.target.closest('.popover, .pl')) $$('.popover').forEach(x => x.remove()); });

setTema(localStorage.getItem('caciara-tema') || 'notte');
restore();
caricaSuoniCustom().catch(() => {});
// 🎰 📜 🎁 cose della serata (serata.js) e memoria tra le serate (albo.js)
initSerata({
  S, openOverlay, closeOverlay, waitNext, sfx, confetti, renderAvatar, renderBust, esc, toast, playersList, selectGame, sendScreen, chiudiVetrina, musica,
  manda: (pid, m) => { const p = S.players.get(pid); if (p?.peer) net?.send(p.peer, m); },
  emojiEmote: id => id === 'speciale' ? '⭐' : (trovaEmote(id)?.emoji || '😀'),
  svuotaAttese: () => { S.nextWaiters = []; gmSync(); },
  rimandaLobby: () => { if (S.screen === 'lobby') for (const p of S.players.values()) sendScreen(p.id, { t: 'screen', view: 'lobby' }); gmSync(); },
});
caricaAlbo().then(() => { renderPlayers(); for (const p of playersList()) mandaPortafoglio(p); }).catch(e => console.warn('albo', e));
// per il laboratorio (segnalazioni): com'è messa la TV adesso
// audio: si sblocca al primo tocco/tasto ovunque (dopo Aggiorna o nel laboratorio la TV salta il titolo,
// che prima era l'unico punto in cui si sbloccava → emote e suoni muti)
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => audio.unlock(), { capture: true, passive: true });
window.__sbloccaAudio = () => audio.unlock();  // il laboratorio lo chiama al clic sulla sua pagina
window.__statoCaciara = () => ({ schermata: S.screen, gioco: S.current?.meta?.nome || null, scelto: S.selected, overlay: S.overlay || null, pausa: !!S.paused, giocatori: playersList().map(p => p.name), capo: S.players.get(S.capo)?.name || null });
// il laboratorio ora parte dalla schermata principale come la TV vera (richiesta di Marco)
if (sessionStorage.getItem('caciara-dritto')) { sessionStorage.removeItem('caciara-dritto'); lobby(); } else titleScreen();
renderTicket();
renderPlayers();
loadGames();
startNet();

// per i test dalla console
window.caciara = { S, startGame, lobby, addPoints, timer, podium, intermezzo, action, next, slotGiochi, mostraAlbo, wrapped, fotoRicordo, setPaused };
// 🧪 laboratorio: regala (o toglie) monete a un giocatore
window.caciara.regalaMonete = (pid, n) => {
  const p = S.players.get(pid); if (!p) return null;
  const g = scheda(p); g.monete = Math.max(0, (g.monete || 0) + (Number(n) || 0)); salvaAlbo();
  mandaPortafoglio(p);
  return g.monete;
};
window.caciara.azzeraPin = pid => { azzeraPin(pid); return true; };
window.caciara.monete = () => playersList().map(p => ({ id: p.id, nome: p.name, monete: portafoglio(p.id).monete }));
// 🎬 regia del laboratorio: il podio di un gioco subito, con punti finti
if (labTV) window.caciara.provaPodio = async id => {
  const meta = trovaGioco(id); if (!meta) return;
  if (S.current) stopGame();
  closeOverlay(); show('game'); $('#stage').innerHTML = '';
  S.selected = id; S.medaglie = new Map(); S.nextWaiters = [];
  S.current = { meta, handlers: {}, controls: [], info: '', question: null, pron: { scelte: new Map(), fine: 0, esito: null } };
  $('#app').classList.toggle('senza-punti', !!meta.senzaPunti);
  giocatori().forEach((p, i) => { p.score = 0; addPoints(p.id, Math.max(1, 12 - i * 3), { silent: true }); });
  const primo = giocatori()[0]; if (primo) S.medaglie.set(primo.id, [{ emoji: '🧪', nome: 'Medaglia di prova', desc: 'dal laboratorio' }]);
  await makeCtx(meta).end();
};
