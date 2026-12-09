// ============================================================
//  net.js — collegamento tra TV (host), telefoni e iPad
//  - Online: PeerJS (WebRTC), niente server nostro, niente account
//  - Locale (?local=1): BroadcastChannel, per provare con più schede
//    dello stesso browser senza internet
// ============================================================

const PREFIX = 'caciara-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // niente I e O, si confondono

export const isLocal = new URLSearchParams(location.search).has('local');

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
  };

  const touch = id => { const c = conns.get(id); if (c) c.lastSeen = Date.now(); };
  const handle = (id, msg) => {
    touch(id);
    if (msg && msg.t === 'ping') return host.send(id, { t: 'pong' });
    onMessage && onMessage(id, msg);
  };
  const drop = id => {
    if (!conns.has(id)) return;
    conns.delete(id);
    onDisconnect && onDisconnect(id);
  };

  // controllo "battito": se un dispositivo tace per 15s lo consideriamo disconnesso
  setInterval(() => {
    const now = Date.now();
    for (const [id, c] of conns) if (now - c.lastSeen > 15000) { try { c.close && c.close(); } catch (e) {} drop(id); }
  }, 3000);

  if (isLocal) {
    const bc = new BroadcastChannel(PREFIX + code);
    bc.onmessage = ({ data }) => {
      if (!data || data.to !== 'host') return;
      const id = data.from;
      if (data.kind === 'hello') {
        conns.set(id, { send: m => bc.postMessage({ to: id, from: 'host', kind: 'msg', data: m }), lastSeen: Date.now(), close() {} });
        bc.postMessage({ to: id, from: 'host', kind: 'welcome' });
        onConnect && onConnect(id);
      } else if (data.kind === 'msg') {
        if (!conns.has(id)) return;
        handle(id, data.data);
      } else if (data.kind === 'bye') drop(id);
    };
    status('online');
    return host;
  }

  await loadPeerJS();
  let attempt = 0;
  await new Promise((resolve, reject) => {
    const open = () => {
      const peer = new window.Peer(PREFIX + code, { debug: 0 });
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
  return host;
}

// ------------------------------------------------------------
//  CLIENT (telefoni e iPad)
// ------------------------------------------------------------
export function joinRoom(code, { onMessage, onOpen, onClose }) {
  code = code.toUpperCase();
  let alive = true, connected = false, sendFn = null;
  let myId = sessionStorage.getItem('caciara-peer') || randomId();
  sessionStorage.setItem('caciara-peer', myId);

  const api = {
    get connected() { return connected; },
    send(msg) { if (connected && sendFn) try { sendFn(msg); } catch (e) {} },
    close() { alive = false; cleanup && cleanup(); },
  };
  let cleanup = null;
  const opened = () => { connected = true; onOpen && onOpen(); };
  const closed = () => { if (!connected) return; connected = false; onClose && onClose(); };

  setInterval(() => api.send({ t: 'ping' }), 5000);

  if (isLocal) {
    const bc = new BroadcastChannel(PREFIX + code);
    const id = myId + '-' + randomId().slice(0, 3);
    bc.onmessage = ({ data }) => {
      if (!data || data.to !== id) return;
      if (data.kind === 'welcome') opened();
      else if (data.kind === 'msg') onMessage && onMessage(data.data);
    };
    sendFn = m => bc.postMessage({ to: 'host', from: id, kind: 'msg', data: m });
    const hello = () => { if (!connected && alive) { bc.postMessage({ to: 'host', from: id, kind: 'hello' }); setTimeout(hello, 1500); } };
    hello();
    addEventListener('beforeunload', () => bc.postMessage({ to: 'host', from: id, kind: 'bye' }));
    cleanup = () => bc.close();
    return api;
  }

  let peer = null, lastPong = Date.now(), connectStarted = 0;
  const connect = async () => {
    connectStarted = Date.now();
    await loadPeerJS();
    if (!alive) return;
    if (!peer || peer.destroyed) {
      // id nuovo a ogni sessione PeerJS per evitare conflitti dopo standby del telefono
      peer = new window.Peer(myId + '-' + randomId().slice(0, 4), { debug: 0 });
      peer.on('error', err => { if (err.type === 'peer-unavailable') closed(); });
      peer.on('disconnected', () => { setTimeout(() => peer && !peer.destroyed && peer.reconnect(), 1000); });
      await new Promise(r => peer.open ? r() : peer.once('open', r));
    }
    const conn = peer.connect(PREFIX + code, { reliable: true });
    conn.on('open', () => { sendFn = m => conn.send(m); lastPong = Date.now(); opened(); });
    conn.on('data', m => { if (m && m.t === 'pong') { lastPong = Date.now(); return; } onMessage && onMessage(m); });
    conn.on('close', () => { closed(); });
    conn.on('error', () => closed());
    cleanup = () => { try { conn.close(); peer.destroy(); } catch (e) {} };
  };

  // se non arrivano "pong" per 12s, ricollega
  setInterval(() => {
    if (!alive) return;
    if (!connected && Date.now() - connectStarted < 10000) return; // sta ancora collegandosi
    if (!connected || Date.now() - lastPong > 12000) {
      closed();
      try { peer && peer.destroy(); } catch (e) {}
      peer = null;
      connect();
    }
  }, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) api.send({ t: 'ping' }); });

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
    s.onload = res; s.onerror = () => rej(new Error('PeerJS non caricato: controlla la connessione'));
    document.head.appendChild(s);
  });
  return peerjsPromise;
}
