// ============================================================
//  net.js — collegamento tra TV (host), telefoni e iPad
//  - Online: PeerJS (WebRTC), niente server nostro, niente account
//  - Locale (?local=1): BroadcastChannel, per provare con più schede
//    dello stesso browser senza internet
// ============================================================

const PREFIX = 'caciara-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // niente I e O, si confondono

export const isLocal = new URLSearchParams(location.search).has('local');
// solo per i test: ?lag=ms ritarda i messaggi (simula una connessione lenta, in modalità locale)
const LAG = Number(new URLSearchParams(location.search).get('lag')) || 0;
const conLag = fn => LAG ? (...a) => setTimeout(() => fn(...a), LAG / 2 + Math.random() * LAG * .3) : fn;

// ------------------------------------------------------------
//  Server per collegarsi anche coi dati del telefono
//  Con i dati mobili (e certe reti Wi-Fi) il collegamento diretto spesso fallisce:
//  serve un server "ponte" (TURN). Se in rete.json c'è la chiave Metered (gratis, 20 GB/mese)
//  si usano i suoi; in più quelli pubblici di PeerJS e gli STUN di Google/Cloudflare.
// ------------------------------------------------------------
const ICE_BASE = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
];
// Open Relay di Metered, accesso "a chiave condivisa" pubblicato sulla loro pagina (niente account):
// username = scadenza:nome, password = base64(HMAC-SHA1(chiave, username)), calcolata qui nel browser.
const OPENRELAY = { host: 'staticauth.openrelay.metered.ca', segreto: 'openrelayprojectsecret' };
async function openRelay() {
  try {
    if (!crypto?.subtle) return [];
    const username = `${Math.floor(Date.now() / 1000) + 24 * 3600}:caciara`;
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(OPENRELAY.segreto), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const firma = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(username)));
    const credential = btoa(String.fromCharCode(...firma));
    const h = OPENRELAY.host;
    return [{ urls: [`turn:${h}:80`, `turn:${h}:443`, `turn:${h}:443?transport=tcp`, `turns:${h}:443?transport=tcp`], username, credential }];
  } catch (e) { return []; }
}
// Metered piano gratis (500 MB/mese): ponte TURN affidabile. WebRTC lo usa solo se il collegamento diretto non va.
let meteredPromise = null;
function metered() {
  if (meteredPromise) return meteredPromise;
  meteredPromise = (async () => {
    try {
      const c = JSON.parse(sessionStorage.getItem('caciara-metered') || 'null');
      if (c && Date.now() - c.t < 6 * 3600e3) return c.list;
    } catch (e) {}
    let list = [];
    try {
      const conf = await fetch(new URL('../rete.json', import.meta.url), { cache: 'no-store' }).then(r => r.ok ? r.json() : null);
      const m = conf?.metered;
      if (m?.app && m?.apiKey) {
        const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
        const r = await fetch(`https://${m.app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(m.apiKey)}`, { signal: ctrl.signal });
        clearTimeout(t);
        if (r.ok) list = (await r.json()).filter(x => x && x.urls);
      }
    } catch (e) { /* senza chiave o offline: niente Metered */ }
    if (list.length) try { sessionStorage.setItem('caciara-metered', JSON.stringify({ t: Date.now(), list })); } catch (e) {}
    else meteredPromise = null;   // riprova la prossima volta
    return list;
  })();
  return meteredPromise;
}
// Tutti i server insieme fin dal primo tentativo: WebRTC prova DA SOLO prima il collegamento diretto
// (stessa rete / hotspot) e usa un ponte TURN solo se il diretto non va, quindi i 500 MB di Metered
// si consumano solo quando servono davvero (e i messaggi del gioco sono piccolissimi).
// livello 0 = normale; livello 1 = SOLO ponti su TCP/TLS 443 (reti che bloccano l'UDP: certi hotspot, Wi-Fi di hotel/uffici)
export async function iceServers(livello = 0) {
  // Metered non deve rallentare il collegamento: se la chiave non arriva in 1,5 s si parte senza (sarà pronta al tentativo dopo)
  const met = await Promise.race([metered(), new Promise(r => setTimeout(() => r([]), 1500))]);
  const tutti = [...met, ...(await openRelay()), ...ICE_BASE];
  if (livello < 1) return tutti;
  const tcp = tutti.map(x => ({ ...x, urls: [].concat(x.urls).filter(u => /^turns?:/.test(u) && (/transport=tcp/.test(u) || /^turns:/.test(u) || /:443\b/.test(u))) }))
    .filter(x => x.urls.length);
  return tcp.length ? tcp : tutti;
}
const configPeer = async (livello = 0) => ({ debug: 0, config: { iceServers: await iceServers(livello), ...(livello >= 1 ? { iceTransportPolicy: 'relay' } : {}) } });

export function randomCode(len = 4) {
  let s = '';
  for (let i = 0; i < len; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

export function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

/** URL di una pagina del sito, mantenendo la modalità locale se attiva */
export function pageUrl(page, params = {}) {
  const u = new URL(page, location.href);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (isLocal) u.searchParams.set('local', '1');
  return u.href;
}

// ------------------------------------------------------------
//  HOST (schermo principale)
// ------------------------------------------------------------
export async function createHost({ code, onMessage, onConnect, onDisconnect, onStatus }) {
  const conns = new Map(); // peerId -> { send(), lastSeen }
  const status = s => onStatus && onStatus(s);

  const host = {
    code,
    send(peerId, msg) {
      const c = conns.get(peerId);
      if (c) try { c.send(msg); } catch (e) { /* ignorato */ }
    },
    broadcast(msg, filter) {
      for (const [id, c] of conns) if (!filter || filter(id)) try { c.send(msg); } catch (e) {}
    },
    peers: () => [...conns.keys()],
    // qualità del collegamento: ritardo medio (ms) e da quanto tace (ms)
    qualita(id) { const c = conns.get(id); return c ? { rtt: c.rtt ?? null, silenzio: Date.now() - c.lastSeen } : null; },
  };

  const touch = id => { const c = conns.get(id); if (c) c.lastSeen = Date.now(); };
  const handle = (id, msg) => {
    touch(id);
    // il telefono manda ping ogni 2 s con il ritardo che ha misurato (rtt): la TV lo usa per il pallino
    if (msg && msg.t === 'ping') { const c = conns.get(id); if (c && typeof msg.rtt === 'number') c.rtt = c.rtt == null ? msg.rtt : c.rtt * .6 + msg.rtt * .4; return host.send(id, { t: 'pong', n: msg.n, h: performance.now() }); }
    onMessage && onMessage(id, msg);
  };
  const drop = id => {
    if (!conns.has(id)) return;
    conns.delete(id);
    onDisconnect && onDisconnect(id);
  };

  // controllo "battito": se un dispositivo tace per 20 s lo consideriamo disconnesso
  // (coi dati capita un buco di qualche secondo: meglio non buttare fuori subito)
  setInterval(() => {
    const now = Date.now();
    for (const [id, c] of conns) if (now - c.lastSeen > 20000) { try { c.close && c.close(); } catch (e) {} drop(id); }
  }, 3000);

  // canale interno del browser: sempre acceso (anche online), così i telefoni/iPad aperti nello STESSO browser
  // (robot e iPad del laboratorio, schede di prova) entrano subito senza passare da internet
  const ascoltaLocale = () => {
    const bc = new BroadcastChannel(PREFIX + code);
    bc.onmessage = ({ data }) => {
      if (!data || data.to !== 'host') return;
      const id = data.from;
      if (data.kind === 'hello') {
        if (!pronto) return;   // la TV non ha ancora finito di aprire la stanza: il telefono riprova da solo
        conns.set(id, { send: m => bc.postMessage({ to: id, from: 'host', kind: 'msg', data: m }), lastSeen: Date.now(), close() {} });
        bc.postMessage({ to: id, from: 'host', kind: 'welcome' });
        onConnect && onConnect(id);
      } else if (data.kind === 'msg') {
        if (!conns.has(id)) return;
        handle(id, data.data);
      } else if (data.kind === 'bye') drop(id);
    };
  };
  let pronto = false;
  ascoltaLocale();
  if (isLocal) {
    status('online');
    setTimeout(() => { pronto = true; }, 0);
    return host;
  }

  await loadPeerJS();
  const cfg = await configPeer();
  let attempt = 0;
  await new Promise((resolve, reject) => {
    const open = () => {
      const peer = new window.Peer(PREFIX + code, cfg);
      peer.on('open', () => { status('online'); resolve(); });
      peer.on('connection', conn => {
        conn.on('open', () => {
          const id = conn.peer;
          const old = conns.get(id);
          if (old && old.conn !== conn) try { old.close(); } catch (e) {}
          conns.set(id, { conn, send: m => conn.send(m), close: () => conn.close(), lastSeen: Date.now() });
          onConnect && onConnect(id);
        });
        conn.on('data', m => { if (conns.get(conn.peer)?.conn === conn) handle(conn.peer, m); });
        conn.on('close', () => { if (conns.get(conn.peer)?.conn === conn) drop(conn.peer); });
      });
      peer.on('disconnected', () => { status('reconnecting'); setTimeout(() => !peer.destroyed && peer.reconnect(), 1000); });
      peer.on('error', err => {
        if (err.type === 'unavailable-id' && attempt < 12) {
          // succede se ricarichi la pagina: il vecchio codice è ancora "occupato" per qualche secondo
          attempt++; peer.destroy(); status('waiting-id'); setTimeout(open, 2500);
        } else if (err.type === 'unavailable-id') {
          reject(err);
        } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
          status('reconnecting');
        }
      });
    };
    open();
  });
  setTimeout(() => { pronto = true; }, 0);
  return host;
}

// ------------------------------------------------------------
//  CLIENT (telefoni e iPad)
// ------------------------------------------------------------
export function joinRoom(code, { onMessage, onOpen, onClose, onQualita, onTentativo }) {
  // onTentativo({livello, n, nonEsiste}): per far vedere sul telefono quali server sta provando
  let nTentativo = 0;
  const avvisa = x => { try { onTentativo && onTentativo(x); } catch (e) {} };
  code = code.toUpperCase();
  let alive = true, connected = false, sendFn = null, lastPong = Date.now();
  let myId = sessionStorage.getItem('caciara-peer') || randomId();
  sessionStorage.setItem('caciara-peer', myId);

  // messaggi mandati mentre il collegamento è giù (es. una risposta durante un buco della rete):
  // restano in coda e partono appena si ricollega, invece di perdersi (max 40, scadono dopo 25 s)
  const coda = [];
  const spedisci = msg => { try { sendFn(msg); return true; } catch (e) { return false; } };
  const api = {
    get connected() { return connected; },
    send(msg) {
      if (connected && sendFn && spedisci(msg)) return;
      if (msg && msg.t !== 'ping' && msg.t !== 'hello') { coda.push({ msg, t: Date.now() }); if (coda.length > 40) coda.shift(); }
    },
    close() { alive = false; cleanup && cleanup(); },
    // ora della TV (stesso orologio di performance.now() sulla TV), stimata coi ping; null finché non si sa
    oraTV() { return offset == null ? null : performance.now() + offset; },
  };
  let cleanup = null;
  const svuotaCoda = () => {
    while (coda.length && connected) {
      const { msg, t } = coda.shift();
      if (Date.now() - t < 25000) spedisci(msg);
    }
  };
  // prima il saluto (onOpen manda hello), poi quello rimasto in coda
  const opened = () => { connected = true; onOpen && onOpen(); setTimeout(svuotaCoda, 150); };
  const closed = () => { if (!connected) return; connected = false; onClose && onClose(); };

  // ping ogni 2 s: tiene vivo il collegamento e misura il ritardo (rtt) che poi la TV mostra col pallino
  let nPing = 0, inviati = new Map(), rtt = null;
  // differenza tra l'orologio del telefono e quello della TV: si tiene il campione col ritardo più basso
  // tra gli ultimi 10 (è il più preciso). Serve per misurare i tempi di risposta senza penalizzare chi ha la rete lenta.
  let offset = null; const campioni = [];
  api.qualita = () => ({ rtt, silenzio: Date.now() - lastPong });
  const riceviPong = m => {
    lastPong = Date.now();
    const t0 = inviati.get(m.n); if (t0 == null) return;
    inviati.delete(m.n);
    const t1 = performance.now(), r = t1 - t0; rtt = rtt == null ? r : rtt * .6 + r * .4;
    if (typeof m.h === 'number') {
      campioni.push({ r, off: m.h - (t0 + r / 2) }); if (campioni.length > 10) campioni.shift();
      offset = campioni.reduce((a, b) => b.r < a.r ? b : a).off;
    }
    onQualita && onQualita(api.qualita());
  };
  const pingSubito = () => {
    if (!connected) return;
    const n = ++nPing; inviati.set(n, performance.now());
    api.send({ t: 'ping', n, rtt: rtt == null ? undefined : Math.round(rtt) });
  };
  setInterval(() => {
    if (!connected) return;
    if (inviati.size > 10) inviati.delete(inviati.keys().next().value);
    pingSubito();
  }, 2000);

  if (isLocal) {
    const bc = new BroadcastChannel(PREFIX + code);
    const id = myId + '-' + randomId().slice(0, 3);
    const ricevi = conLag(data => {
      if (data.kind === 'welcome') { opened(); setTimeout(pingSubito, 50); setTimeout(pingSubito, 400); }
      else if (data.kind === 'msg') { if (data.data?.t === 'pong') riceviPong(data.data); else onMessage && onMessage(data.data); }
    });
    bc.onmessage = ({ data }) => { if (!data || data.to !== id) return; ricevi(data); };
    sendFn = conLag(m => bc.postMessage({ to: 'host', from: id, kind: 'msg', data: m }));
    const hello = () => { if (!connected && alive) { bc.postMessage({ to: 'host', from: id, kind: 'hello' }); setTimeout(hello, 1500); } };
    hello();
    addEventListener('beforeunload', () => bc.postMessage({ to: 'host', from: id, kind: 'bye' }));
    cleanup = () => bc.close();
    return api;
  }

  let peer = null, connectStarted = 0;
  const connect = async () => {
    connectStarted = Date.now();
    avvisa({ livello: Number(sessionStorage.getItem('caciara-livello') || 0), n: ++nTentativo });
    try { await loadPeerJS(); } catch (e) { console.warn(e); return; }   // riprova il controllo ogni 4 s
    if (!alive) return;
    if (!peer || peer.destroyed) {
      // id nuovo a ogni sessione PeerJS per evitare conflitti dopo standby del telefono
      // primo tentativo: ponti gratuiti; se non si è collegato, dal secondo in poi anche Metered
      const livello = Number(sessionStorage.getItem('caciara-livello') || 0);
      peer = new window.Peer(myId + '-' + randomId().slice(0, 4), await configPeer(livello));
      if (!alive) return;
      peer.on('error', err => { if (err.type === 'peer-unavailable') { if (!connected) avvisa({ nonEsiste: true, n: nTentativo }); closed(); } });
      peer.on('disconnected', () => { setTimeout(() => peer && !peer.destroyed && peer.reconnect(), 1000); });
      await new Promise(r => peer.open ? r() : peer.once('open', r));
    }
    const conn = peer.connect(PREFIX + code, { reliable: true });
    conn.on('open', () => { sendFn = m => conn.send(m); lastPong = Date.now(); campioni.length = 0; opened(); pingSubito(); setTimeout(pingSubito, 400); });
    conn.on('data', m => { if (m && m.t === 'pong') return riceviPong(m); onMessage && onMessage(m); });
    conn.on('close', () => { closed(); });
    conn.on('error', () => closed());
    cleanup = () => { try { conn.close(); peer.destroy(); } catch (e) {} };
  };

  const ricollega = () => {
    closed();
    try { peer && peer.destroy(); } catch (e) {}
    peer = null;
    connect();
  };
  // se non arrivano "pong" per 12 s, ricollega
  let falliti = 0;
  setInterval(() => {
    if (!alive) return;
    if (!connected && Date.now() - connectStarted < 14000) return; // sta ancora collegandosi (coi dati può volerci di più)
    if (!connected || Date.now() - lastPong > 12000) {
      // non è riuscito a collegarsi: si alterna normale / solo ponti TCP 443 (per reti che bloccano l'UDP)
      if (!connected) { falliti++; sessionStorage.setItem('caciara-livello', String(falliti % 2)); }
      ricollega();
    } else if (connected) falliti = 0;
  }, 3000);
  // tornando sull'app (dopo WhatsApp, schermo spento…) o quando torna la rete: si controlla SUBITO
  // invece di aspettare 12 s; se in 2,5 s la TV non risponde, si ricollega
  const controllaOra = () => {
    if (!alive || !connected) return;
    if (Date.now() - lastPong < 2500) return;
    const prima = lastPong;
    pingSubito();
    setTimeout(() => { if (alive && lastPong === prima) ricollega(); }, 2500);
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) controllaOra(); });
  addEventListener('online', () => { if (!connected) { if (Date.now() - connectStarted > 3000) ricollega(); } else controllaOra(); });
  addEventListener('pageshow', e => { if (e.persisted) controllaOra(); });

  connect();
  return api;
}

// ------------------------------------------------------------
let peerjsPromise = null;
export function loadPeerJS() {
  if (window.Peer) return Promise.resolve();
  if (!peerjsPromise) peerjsPromise = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = res; s.onerror = () => { peerjsPromise = null; s.remove(); rej(new Error('PeerJS non caricato: controlla la connessione')); };
    document.head.appendChild(s);
  });
  return peerjsPromise;
}
