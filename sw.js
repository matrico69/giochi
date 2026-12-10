// ============================================================
//  CACIARA — service worker: i file si scaricano UNA volta e poi
//  telefoni, iPad e TV se li ricordano finché non cambiano.
//
//  - immagini dei personaggi (?v=impronta), suoni da GitHub (?v=sha),
//    librerie da CDN, font → si prendono dalla cache e basta
//    (se cambiano, cambia l'indirizzo e si riscaricano da sole)
//  - codice e dati (html, js, css, json) → prima la rete, così si vede
//    sempre l'ultima versione; se la rete non risponde in 2,5 s si usa
//    la copia salvata (e intanto si aggiorna)
//  - "🔄 Aggiorna" (fetch con cache:'reload') → sempre dalla rete
// ============================================================
const CACHE = 'caciara-1';
const ATTESA = 2500;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const fisso = u =>
  u.searchParams.has('v') ||                                   // personaggi e suoni con impronta
  u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'unpkg.com' ||
  u.hostname === 'fonts.gstatic.com';

async function salva(req, res) {
  if (res && (res.ok || res.type === 'opaque')) {
    const c = await caches.open(CACHE);
    await c.put(req, res.clone()).catch(() => {});
  }
  return res;
}

async function primaCache(req) {
  const c = await caches.match(req);
  if (c) return c;
  return salva(req, await fetch(req));
}

async function primaRete(req) {
  const rete = fetch(req).then(r => salva(req, r));
  const salvata = await caches.match(req, { ignoreSearch: false });
  if (!salvata) return rete;
  // rete lenta: dopo ATTESA si usa la copia salvata (la rete intanto aggiorna la cache)
  return Promise.race([
    rete.catch(() => salvata),
    new Promise(ok => setTimeout(() => ok(salvata), ATTESA)),
  ]);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch (x) { return; }
  if (!/^https?:$/.test(u.protocol)) return;
  const mio = u.origin === self.location.origin;
  // niente cache per: API di GitHub (stato del repo, token), YouTube, PeerJS, Metered, iTunes/Deezer, ecc.
  if (!mio && !fisso(u) && u.hostname !== 'fonts.googleapis.com') return;
  if (mio && /\/(segnalazioni|suoni\/richieste|suoni\/esiti)\//.test(u.pathname)) return;
  // "Aggiorna tutto": dritto in rete e si aggiorna la copia
  if (req.cache === 'reload' || req.cache === 'no-store') {
    e.respondWith(fetch(req).then(r => salva(req, r)).catch(() => caches.match(req)));
    return;
  }
  e.respondWith(fisso(u) ? primaCache(req) : primaRete(req));
});
