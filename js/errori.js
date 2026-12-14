// ============================================================
//  🐞 ERRORI AUTOMATICI (dicembre 2026)
//  TV e telefoni raccolgono da soli gli errori del codice; la TV li scrive in
//  segnalazioni/<data>-auto.md (se in quel browser c'è la chiave GitHub dello Studio),
//  così Marco non deve segnalarli a mano. Con "guarda le segnalazioni" Claude li trova.
// ============================================================

// rumore che non è un nostro errore (rete, estensioni, autoplay bloccato, ecc.)
const RUMORE = [/Failed to load resource/i, /ERR_[A-Z_]+/, /ResizeObserver loop/i, /NotAllowedError/i, /AbortError/i,
  /play\(\) (request|failed)/i, /The play\(\) request/i, /Script error\.?$/i, /chrome-extension:|moz-extension:|safari-extension:/i,
  /Peer(JS)?[: ].*(disconnect|Lost connection|Could not connect|unavailable-id|network)/i, /WebSocket/i, /NetworkError|Load failed|Failed to fetch/i,
  /QuotaExceeded/i, /PeerJS non caricato/i, /Non-Error promise rejection captured/i];
export const eRumore = msg => !msg || RUMORE.some(r => r.test(msg));

// installa gli ascoltatori; cb({ msg, stack }) per ogni errore vero (una volta per messaggio)
export function ascoltaErrori(cb) {
  const visti = new Set();
  const metti = (msg, stack = '') => {
    msg = String(msg || '').slice(0, 400);
    if (eRumore(msg) || eRumore(stack)) return;
    const k = msg.slice(0, 120);
    if (visti.has(k) || visti.size > 30) return;
    visti.add(k);
    try { cb({ msg, stack: String(stack || '').split('\n').slice(0, 6).join('\n').slice(0, 900) }); } catch (e) {}
  };
  addEventListener('error', e => { if (e.message) metti(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`, e.error?.stack); });
  addEventListener('unhandledrejection', e => metti('Promise: ' + (e.reason?.message || e.reason), e.reason?.stack));
  const ce = console.error.bind(console);
  console.error = (...a) => {
    ce(...a);
    const err = a.find(x => x instanceof Error);
    metti(a.map(x => x instanceof Error ? x.message : typeof x === 'object' ? (() => { try { return JSON.stringify(x); } catch (e) { return String(x); } })() : String(x)).join(' '), err?.stack);
  };
}
