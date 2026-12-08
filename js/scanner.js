// ============================================================
//  Lettore QR con la fotocamera (telefono e iPad)
//  scansionaQR() → Promise<string|null>  (null = chiuso dall'utente)
//  Usa BarcodeDetector se il browser ce l'ha (Chrome/Android),
//  altrimenti jsQR caricato dal CDN (Safari/iPhone).
// ============================================================
let jsQRpronto = null;
function caricaJsQR() {
  return jsQRpronto ||= new Promise((ok, ko) => {
    if (window.jsQR) return ok(window.jsQR);
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
    s.onload = () => ok(window.jsQR); s.onerror = ko;
    document.head.appendChild(s);
  });
}

export const puoScansionare = () => !!navigator.mediaDevices?.getUserMedia;

export function scansionaQR({ titolo = 'Inquadra il QR sulla TV' } = {}) {
  return new Promise(async risolvi => {
    const box = document.createElement('div');
    box.className = 'qr-scan';
    box.innerHTML = `<video playsinline muted autoplay></video>
      <div class="qr-mirino"><i></i><i></i><i></i><i></i></div>
      <p class="qr-tit">📷 ${titolo}</p>
      <p class="qr-err" hidden></p>
      <button class="btn panna qr-chiudi">✕ Annulla</button>`;
    document.body.appendChild(box);
    const video = box.querySelector('video'), err = box.querySelector('.qr-err');
    let stream = null, fermo = false, raf = 0;
    const fine = testo => {
      if (fermo) return; fermo = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach(t => t.stop());
      box.remove();
      risolvi(testo);
    };
    box.querySelector('.qr-chiudi').onclick = () => fine(null);
    const errore = t => { err.hidden = false; err.textContent = t; };

    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    } catch (e) {
      return errore(e?.name === 'NotAllowedError'
        ? 'Serve il permesso per la fotocamera: consentilo nelle impostazioni del browser e riprova.'
        : 'Fotocamera non disponibile su questo dispositivo.');
    }
    if (fermo) { stream.getTracks().forEach(t => t.stop()); return; }
    video.srcObject = stream;
    try { await video.play(); } catch (e) {}

    let rileva;
    if ('BarcodeDetector' in window) {
      try {
        const formati = await BarcodeDetector.getSupportedFormats?.();
        if (!formati || formati.includes('qr_code')) {
          const bd = new BarcodeDetector({ formats: ['qr_code'] });
          rileva = async () => (await bd.detect(video))[0]?.rawValue || null;
        }
      } catch (e) {}
    }
    if (!rileva) {
      let jsQR;
      try { jsQR = await caricaJsQR(); } catch (e) { return errore('Non riesco a caricare il lettore QR: scrivi il codice a mano.'); }
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
      rileva = async () => {
        const w = video.videoWidth, h = video.videoHeight; if (!w) return null;
        const k = Math.min(1, 640 / Math.max(w, h));
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        g.drawImage(video, 0, 0, c.width, c.height);
        const d = g.getImageData(0, 0, c.width, c.height);
        return jsQR(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' })?.data || null;
      };
    }
    let occupato = false;
    const giro = async () => {
      if (fermo) return;
      if (!occupato && video.readyState >= 2) {
        occupato = true;
        try { const t = await rileva(); if (t) { navigator.vibrate?.(60); return fine(t); } } catch (e) {}
        occupato = false;
      }
      raf = requestAnimationFrame(giro);
    };
    giro();
  });
}

// legge un codice stanza (e un pin) da quello che c'era nel QR
export function leggiCodice(testo) {
  if (!testo) return {};
  try {
    const u = new URL(testo);
    const c = (u.searchParams.get('c') || '').toUpperCase();
    return { code: /^[A-Z]{4}$/.test(c) ? c : null, pin: u.searchParams.get('pin') || null };
  } catch (e) {
    const t = testo.trim().toUpperCase();
    return { code: /^[A-Z]{4}$/.test(t) ? t : null, pin: null };
  }
}
