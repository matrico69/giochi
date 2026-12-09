// ============================================================
//  👥 INSIEME: chi ha lo studio aperto adesso e su cosa lavora.
//  Senza server: PeerJS (come TV e telefoni). Il primo studio prende
//  l'id fisso della "stanza" e fa da centralino; gli altri si collegano
//  a lui. Se il centralino chiude, un altro prende il suo posto.
//  Con ?local=1 usa BroadcastChannel (prove sullo stesso computer).
//
//  const s = insieme({ stanza, io: {nome, colore}, onStato(lista), onEvento(ev) })
//  s.aggiorna({k, cosa})   // cosa sto toccando (k = chiave del suono o null)
//  s.evento({t:'salvato', k})  // avvisa gli altri
// ============================================================
// (autonomo: non importa niente, così una versione vecchia di altri file in cache non lo rompe)
const isLocal = new URLSearchParams(location.search).has('local');
let peerjs = null;
const loadPeerJS = () => window.Peer ? Promise.resolve() : (peerjs ||= new Promise((ok, ko) => {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
  s.onload = ok; s.onerror = () => { peerjs = null; ko(new Error('PeerJS')); };
  document.head.appendChild(s);
}));

const PAUSA_VIVO = 4000, SCADE = 13000;

export function insieme({ stanza, io, onStato, onEvento }) {
  const mioId = io.id || Math.random().toString(36).slice(2, 10);
  const me = { id: mioId, nome: io.nome, colore: io.colore, k: null, cosa: null, t: Date.now() };
  const persone = new Map();   // id → info (anche me)
  const avvisa = () => onStato?.([...persone.values()].sort((a, b) => (a.id === mioId) - (b.id === mioId) || a.nome.localeCompare(b.nome)));
  const metti = x => { persone.set(x.id, { ...x, visto: Date.now() }); };
  metti(me);

  let manda = () => {};        // a chi devo mandare i miei aggiornamenti
  let chiuso = false;

  // ---------- prove in locale ----------
  if (isLocal) {
    const bc = new BroadcastChannel('caciara-studio-' + stanza);
    manda = m => bc.postMessage(m);
    bc.onmessage = e => {
      const m = e.data;
      if (m.t === 'io') { metti(m.info); avvisa(); }
      else if (m.t === 'via') { persone.delete(m.id); avvisa(); }
      else if (m.t === 'ev') onEvento?.(m.ev);
    };
    const iv = setInterval(() => { me.t = Date.now(); persone.set(mioId, { ...me, visto: Date.now() }); manda({ t: 'io', info: me }); pulisci(); }, PAUSA_VIVO);
    addEventListener('pagehide', () => manda({ t: 'via', id: mioId }));
    manda({ t: 'io', info: me }); avvisa();
    function pulisci() { let c = false; for (const [id, x] of persone) if (id !== mioId && Date.now() - x.visto > SCADE) { persone.delete(id); c = true; } if (c) avvisa(); }
    return {
      aggiorna(x) { Object.assign(me, x); metti(me); manda({ t: 'io', info: me }); avvisa(); },
      evento(ev) { manda({ t: 'ev', ev: { ...ev, da: me.nome, daId: mioId } }); },
      chiudi() { chiuso = true; clearInterval(iv); manda({ t: 'via', id: mioId }); bc.close(); },
    };
  }

  // ---------- PeerJS: centralino + client ----------
  const HUB = 'caciara-v1-studio-' + String(stanza).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  let peer = null, hub = false, verso = null;      // verso = connessione al centralino (se sono client)
  const conns = new Map();                          // (centralino) conn → id persona
  const aTutti = (m, tranne) => { for (const c of conns.keys()) if (c !== tranne && c.open) c.send(m); };
  const listaPer = () => ({ t: 'tutti', lista: [...persone.values()] });

  function diventaCentralino() {
    hub = true;
    manda = m => {
      if (m.t === 'io') { metti(m.info); aTutti(listaPer()); avvisa(); }
      else if (m.t === 'ev') aTutti(m);
    };
    peer.on('connection', c => {
      c.on('data', m => {
        if (m.t === 'io') { conns.set(c, m.info.id); metti(m.info); aTutti(listaPer()); avvisa(); }
        else if (m.t === 'ev') { onEvento?.(m.ev); aTutti(m, c); }
        else if (m.t === 'via') { persone.delete(m.id); conns.delete(c); aTutti(listaPer()); avvisa(); }
      });
      c.on('close', () => { const id = conns.get(c); conns.delete(c); if (id) { persone.delete(id); aTutti(listaPer()); avvisa(); } });
      c.on('open', () => c.send(listaPer()));
    });
  }
  function diventaClient() {
    hub = false;
    verso = peer.connect(HUB, { reliable: true });
    manda = m => verso?.open && verso.send(m);
    verso.on('open', () => manda({ t: 'io', info: me }));
    verso.on('data', m => {
      if (m.t === 'tutti') { persone.clear(); for (const x of m.lista) metti(x); metti(me); avvisa(); }
      else if (m.t === 'ev') onEvento?.(m.ev);
    });
    verso.on('close', () => { if (!chiuso) riparti(); });
    verso.on('error', () => { if (!chiuso) riparti(); });
  }
  let ripartendo = false;
  function riparti() {
    if (ripartendo || chiuso) return; ripartendo = true;
    try { peer?.destroy(); } catch (e) {}
    for (const id of [...persone.keys()]) if (id !== mioId) persone.delete(id);
    avvisa();
    setTimeout(() => { ripartendo = false; avvia(); }, 500 + Math.random() * 2000);
  }
  async function avvia() {
    try { await loadPeerJS(); } catch (e) { return setTimeout(avvia, 5000); }
    if (chiuso) return;
    // provo a fare il centralino; se l'id è già preso, mi collego a chi c'è
    peer = new window.Peer(HUB);
    peer.on('open', () => diventaCentralino());
    peer.on('error', e => {
      if (e.type === 'unavailable-id') {
        try { peer.destroy(); } catch (x) {}
        peer = new window.Peer();
        peer.on('open', () => diventaClient());
        peer.on('error', er => { if (er.type === 'peer-unavailable') riparti(); });
        peer.on('disconnected', () => { try { peer.reconnect(); } catch (x) {} });
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) riparti();
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (x) {} });
  }
  // segni di vita: il centralino toglie chi sparisce senza salutare
  const iv = setInterval(() => {
    me.t = Date.now(); metti(me);
    if (hub) {
      let c = false;
      for (const [id, x] of persone) if (id !== mioId && Date.now() - x.visto > SCADE) { persone.delete(id); c = true; }
      if (c) { aTutti(listaPer()); avvisa(); }
    } else manda({ t: 'io', info: me });
  }, PAUSA_VIVO);
  addEventListener('pagehide', () => { if (!hub) manda({ t: 'via', id: mioId }); });
  avvia(); avvisa();
  return {
    aggiorna(x) { Object.assign(me, x); metti(me); manda({ t: 'io', info: me }); avvisa(); },
    evento(ev) { const m = { t: 'ev', ev: { ...ev, da: me.nome, daId: mioId } }; if (hub) aTutti(m); else manda(m); },
    chiudi() { chiuso = true; clearInterval(iv); if (!hub) manda({ t: 'via', id: mioId }); try { peer?.destroy(); } catch (e) {} },
  };
}
