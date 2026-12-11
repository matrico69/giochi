// ============================================================
//  ✂️ TAGLIA: da un video/audio (o da YouTube) a un suono corto.
//  apriTaglia(file, {max}) → Promise<{blob, nome} | null>
//    · decodifica l'audio (anche dai video del rullino), forma d'onda,
//      "✂️ Inizia da qui" mentre ascolti, maniglie per l'inizio e la fine.
//    · se il browser non riesce a decodificare (es. .mov su Chrome),
//      usa il video come lettore e registra il pezzo scelto in tempo reale.
//  apriYouTube({max}) → Promise<{id, da, a} | {blob, nome} | null>
//    · link → player YouTube SOLO nello studio → inizio + durata →
//      "📼 Registra" (Chrome/Edge: cattura l'audio della scheda finché premi Fine)
//      → {registrato: File} da passare ad apriTaglia; oppure {id, da, a} per il robot.
//  Ogni pezzo esce "pronto": mono, silenzio iniziale tolto, volume
//  originale (niente normalizzazione), dissolvenze ai bordi (WAV; il robot lo fa diventare mp3).
// ============================================================
import { decodifica, VOLUME_GIUSTO } from './ui.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t2 = s => { s = Math.max(0, s); const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; };

function css() {
  if (document.getElementById('tg-css')) return;
  const st = document.createElement('style'); st.id = 'tg-css';
  st.textContent = `
  .tg-fondo { position: fixed; inset: 0; z-index: 9999; background: rgba(20,12,40,.72); display: grid; place-items: center; padding: 12px; }
  .tg { width: min(860px, 100%); max-height: 96vh; overflow-y: auto; background: #FFF8EE; color: #3A2E4D; border-radius: 26px; padding: 18px 18px 16px; box-shadow: 0 20px 60px rgba(0,0,0,.4); font-family: Nunito, system-ui, sans-serif; }
  .tg h2 { margin: 0 0 4px; font-family: Fredoka, Nunito, sans-serif; font-size: 24px; }
  .tg p.tg-sub { margin: 0 0 12px; color: #7A6E8A; font-size: 14px; }
  .tg canvas { width: 100%; display: block; border-radius: 14px; background: #2E2443; touch-action: none; cursor: pointer; }
  .tg .tg-zoom { margin-top: 6px; cursor: text; touch-action: none; }
  .tg .tg-tutto { cursor: pointer; touch-action: none; }
  .tg-zoomcmd button { padding: 6px 12px; }
  .tg-riga { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 10px; }
  .tg button { font: 800 15px Nunito, sans-serif; border: 0; border-radius: 14px; padding: 10px 14px; background: #fff; color: #3A2E4D; box-shadow: 0 3px 0 #E6D6BF; cursor: pointer; }
  .tg button:active { transform: translateY(2px); box-shadow: 0 1px 0 #E6D6BF; }
  .tg button.taglia { background: #FFD25C; box-shadow: 0 3px 0 #C8891C; }
  .tg button.ok { background: #5ED6A8; color: #fff; box-shadow: 0 3px 0 #2E9C73; margin-left: auto; }
  .tg button.no { background: transparent; box-shadow: none; color: #7A6E8A; }
  .tg button:disabled { opacity: .4; }
  .tg .tg-info { font-weight: 800; color: #7A6E8A; font-size: 14px; }
  .tg .tg-info b { color: #3A2E4D; }
  .tg input[type=text] { flex: 1; min-width: 220px; padding: 11px 14px; border-radius: 14px; border: 3px solid #E6D6BF; font: 700 15px Nunito, sans-serif; }
  .tg input[type=range] { flex: 1; min-width: 160px; accent-color: #9B6BFF; }
  .tg .tg-yt { position: relative; width: 100%; aspect-ratio: 16/9; border-radius: 14px; overflow: hidden; background: #000; margin-top: 10px; }
  .tg .tg-yt > * { position: absolute; inset: 0; width: 100%; height: 100%; }
  .tg video { width: 100%; max-height: 300px; border-radius: 14px; background: #000; margin-top: 4px; }
  .tg .tg-attesa { padding: 40px; text-align: center; font-weight: 800; color: #7A6E8A; }
  `;
  document.head.appendChild(st);
}
function finestra(html) {
  css();
  const f = document.createElement('div'); f.className = 'tg-fondo';
  f.innerHTML = `<div class="tg">${html}</div>`;
  document.body.appendChild(f);
  return f;
}

// ---------- pezzo pronto: mono, via il silenzio iniziale, volume originale, WAV ----------
export function preparaPezzo(buf, da, a, max = 6) {
  const sr = buf.sampleRate, ch = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i));
  let i0 = Math.max(0, Math.floor(da * sr)), i1 = Math.min(buf.length, Math.floor(a * sr));
  const mono = i => { let v = 0; for (const c of ch) v += c[i] || 0; return v / ch.length; };
  // silenzio iniziale: salta finché il suono non supera la soglia (lascia 10 ms prima)
  let picco = 0; for (let i = i0; i < i1; i++) picco = Math.max(picco, Math.abs(mono(i)));
  const soglia = Math.max(.008, picco * .06);
  let k = i0; while (k < i1 && Math.abs(mono(k)) < soglia) k++;
  if (k < i1) i0 = Math.max(i0, k - Math.floor(sr * .01));
  i1 = Math.min(i1, i0 + Math.floor(max * sr));
  const n = Math.max(1, i1 - i0), dati = new Float32Array(n);
  let somma = 0, conta = 0; picco = 0;
  for (let i = 0; i < n; i++) { const v = mono(i0 + i); dati[i] = v; picco = Math.max(picco, Math.abs(v)); if (Math.abs(v) > soglia) { somma += v * v; conta++; } }
  // volume NORMALIZZATO (dicembre 2026, richiesta di Marco): volume medio delle parti che suonano → VOLUME_GIUSTO,
  // senza far saturare il picco. Niente equalizzazione: il suono resta quello.
  const rms = conta ? Math.sqrt(somma / conta) : 0;
  const g = picco < 1e-4 ? 1 : Math.max(.05, Math.min(rms ? VOLUME_GIUSTO / rms : 1, .98 / picco, 12));
  const fade = Math.min(Math.floor(sr * .012), Math.floor(n / 4));
  const out = new DataView(new ArrayBuffer(44 + n * 2));
  const s = (o, t) => [...t].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
  s(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    let v = dati[i] * g;
    if (i < fade) v *= i / fade; else if (i > n - fade) v *= (n - i) / fade;
    out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true);
  }
  return new Blob([out], { type: 'audio/wav' });
}
const pezzoDaBlob = async (blob, max) => { const b = await decodifica(await blob.arrayBuffer()); return preparaPezzo(b, 0, b.duration, max); };
function picchi(buf, da, a, w) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, out = new Float32Array(w);
  const i0 = Math.floor(da * sr), passo = Math.max(1, Math.floor((a - da) * sr / w));
  for (let x = 0; x < w; x++) { let m = 0; const b = i0 + x * passo; for (let j = 0; j < passo; j += 4) { const v = Math.abs(d[b + j] || 0); if (v > m) m = v; } out[x] = m; }
  return out;
}

// ======================================================
//  FILE (audio o video)
// ======================================================
export async function apriTaglia(file, { max = 6 } = {}) {
  const f = finestra(`<h2>✂️ Taglia il suono</h2><p class="tg-sub">${esc(file.name || 'file')}</p><div class="tg-attesa">🎧 Tiro fuori l'audio…</div>`);
  let buf = null;
  try { buf = await decodifica(await file.arrayBuffer()); } catch (e) { buf = null; }
  if (!buf) return tagliaVideo(f, file, max);
  return tagliaBuffer(f, buf, file.name, max);
}

function tagliaBuffer(f, buf, nome, max) {
  return new Promise(fine => {
    const dur = buf.duration;
    const base = max > 6 ? 60 : 3;   // musiche: si parte da un pezzo lungo
    let da = 0, a = Math.min(dur, Math.min(base, max)), testa = 0;
    if (dur <= max) a = dur;
    const tg = f.querySelector('.tg');
    tg.innerHTML = `<h2>✂️ Taglia il suono</h2>
      <p class="tg-sub">Tocca o trascina sulle onde per spostare la <b>linea bianca</b> e ascoltare da lì. Le <b>maniglie gialle</b> sono inizio e fine (massimo ${max} s): trascinandole senti subito quel punto.</p>
      <canvas class="tg-tutto" height="70"></canvas>
      <div class="tg-riga"><button data-a="play">▶️ Ascolta</button><button class="taglia" data-a="qui">✂️ Inizia da qui</button><button class="taglia" data-a="finequi">🏁 Finisci qui</button><span class="tg-info pos">0:00.0 / ${t2(dur)}</span></div>
      <div class="tg-riga tg-zoomcmd"><span class="tg-info">🔍 Zoom</span><button data-a="zmeno" title="Allontana">➖</button><button data-a="zpiu" title="Avvicina">➕</button><button data-a="zfit" title="Inquadra il pezzo scelto">🎯 Sul pezzo</button><button data-a="zsx" title="Sposta a sinistra">◀</button><button data-a="zdx" title="Sposta a destra">▶</button><span class="tg-info zlab"></span></div>
      <canvas class="tg-zoom" height="130"></canvas>
      <div class="tg-riga"><button data-a="pezzo">🔊 Ascolta il pezzo</button><button data-a="finale">🔚 Ascolta la fine</button><span class="tg-info sel"></span>
        <button class="no" data-a="annulla">Annulla</button><button class="ok" data-a="ok">✓ Usa questo pezzo</button></div>`;
    const c1 = tg.querySelector('.tg-tutto'), c2 = tg.querySelector('.tg-zoom');
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    let src = null, t0 = 0, off = 0, suona = false, raf = 0, stopA = null;
    const bPlay = () => tg.querySelector('[data-a="play"]');
    const ferma = () => { try { src?.stop(); } catch (e) {} src = null; suona = false; stopA = null; bPlay().textContent = '▶️ Ascolta'; };
    // suona da "da1" fino a "a1" (se c'è) e la linea bianca parte esattamente da lì
    const parti = (da1, a1 = null) => {
      ferma(); ctx.resume();
      da1 = Math.max(0, Math.min(da1, dur - .02));
      src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination);
      const mio = src;
      src.start(0, da1, a1 != null ? Math.max(.05, a1 - da1) : undefined); t0 = ctx.currentTime; off = da1; suona = true; stopA = a1;
      src.onended = () => { if (src === mio && suona) { testa = Math.min(dur, a1 ?? dur); suona = false; stopA = null; bPlay().textContent = '▶️ Ascolta'; } };
      bPlay().textContent = '⏸️ Pausa';
    };
    const ora = () => suona ? Math.min(dur, off + (ctx.currentTime - t0)) : testa;

    // ---- finestra di zoom: [z0, z1], cambiabile coi tasti, la rotellina o trascinando la panoramica ----
    let z0 = 0, z1 = dur;
    const MINW = Math.min(dur, .25);
    const metteZoom = (centro, larg) => {
      larg = Math.max(MINW, Math.min(dur, larg));
      z0 = Math.max(0, Math.min(dur - larg, centro - larg / 2)); z1 = z0 + larg;
      p2 = null;
    };
    const sulPezzo = () => { const l = a - da; metteZoom((da + a) / 2, Math.max(l * 1.6, l + 1, MINW)); };
    let p1 = null, p2 = null;
    const dimensiona = () => {
      for (const c of [c1, c2]) { c.width = Math.round(c.clientWidth * devicePixelRatio); c.height = Math.round(parseInt(c.getAttribute('height')) * devicePixelRatio); }
      p1 = picchi(buf, 0, dur, c1.width); p2 = null;
    };
    const onda = (c, p, colore) => { const g = c.getContext('2d'), h = c.height; g.fillStyle = colore; for (let x = 0; x < p.length; x++) { const y = Math.max(1, p[x] * h * .92); g.fillRect(x, (h - y) / 2, 1, y); } };
    const dpr = () => devicePixelRatio || 1;
    const disegna = () => {
      if (!p2) p2 = picchi(buf, z0, z1, c2.width);
      const o = ora();
      // durante l'ascolto la finestra di zoom segue la linea bianca (gira pagina)
      if (suona && (o > z1 || o < z0)) { metteZoom(o + (z1 - z0) * .4, z1 - z0); p2 = picchi(buf, z0, z1, c2.width); }
      const g1 = c1.getContext('2d'); g1.clearRect(0, 0, c1.width, c1.height);
      const X1 = t => t / dur * c1.width;
      g1.fillStyle = 'rgba(255,210,92,.35)'; g1.fillRect(X1(da), 0, Math.max(2, X1(a) - X1(da)), c1.height);
      onda(c1, p1, '#B98BFF');
      // riquadro di quello che si vede nello zoom
      g1.strokeStyle = 'rgba(255,255,255,.7)'; g1.lineWidth = 2 * dpr(); g1.strokeRect(X1(z0) + 1, 1, Math.max(4, X1(z1) - X1(z0)) - 2, c1.height - 2);
      g1.fillStyle = '#fff'; g1.fillRect(X1(o) - dpr(), 0, 2 * dpr(), c1.height);
      const g2 = c2.getContext('2d'); g2.clearRect(0, 0, c2.width, c2.height);
      const X2 = t => (t - z0) / (z1 - z0) * c2.width;
      g2.fillStyle = 'rgba(255,210,92,.28)'; g2.fillRect(X2(da), 0, X2(a) - X2(da), c2.height);
      onda(c2, p2, '#E9DDFF');
      // righello dei secondi
      const passo = [.05, .1, .25, .5, 1, 2, 5, 10, 15, 30, 60].find(v => (z1 - z0) / v <= 12) || 60;
      g2.fillStyle = 'rgba(255,255,255,.45)'; g2.font = `${11 * dpr()}px Nunito, sans-serif`;
      for (let t = Math.ceil(z0 / passo) * passo; t <= z1; t += passo) { const x = X2(t); g2.fillRect(x, 0, dpr(), 7 * dpr()); g2.fillText(t2(t), x + 3 * dpr(), 16 * dpr()); }
      for (const t of [da, a]) { g2.fillStyle = '#FFD25C'; g2.fillRect(X2(t) - 3 * dpr(), 0, 6 * dpr(), c2.height); g2.beginPath(); g2.arc(X2(t), c2.height / 2, 11 * dpr(), 0, 7); g2.fill(); }
      if (o >= z0 && o <= z1) { g2.fillStyle = '#fff'; g2.fillRect(X2(o) - dpr(), 0, 2 * dpr(), c2.height); g2.beginPath(); g2.moveTo(X2(o) - 7 * dpr(), 0); g2.lineTo(X2(o) + 7 * dpr(), 0); g2.lineTo(X2(o), 10 * dpr()); g2.fill(); }
      tg.querySelector('.pos').textContent = `${t2(o)} / ${t2(dur)}`;
      tg.querySelector('.sel').innerHTML = `da <b>${t2(da)}</b> a <b>${t2(a)}</b> · <b>${(a - da).toFixed(1)} s</b>`;
      tg.querySelector('.zlab').textContent = `si vedono ${(z1 - z0) < 10 ? (z1 - z0).toFixed(1) : Math.round(z1 - z0)} s`;
      raf = requestAnimationFrame(disegna);
    };
    const metti = (nda, na) => {
      nda = Math.max(0, Math.min(nda, dur - .1)); na = Math.max(nda + .1, Math.min(na, dur, nda + max));
      da = nda; a = na;
    };
    const posX = (c, e) => Math.max(0, Math.min(1, (e.clientX - c.getBoundingClientRect().left) / c.clientWidth));
    // ascolto della fine: gli ultimi 2 secondi prima della maniglia di fine
    const ascoltaFine = () => parti(Math.max(da, a - 2), a);

    // ---- panoramica (sopra): tocca/trascina = sposta la linea bianca; la finestra di zoom ci va dietro ----
    let scorri = false;
    c1.onpointerdown = e => { c1.setPointerCapture(e.pointerId); scorri = true; const era = suona; ferma(); c1._era = era; c1.onpointermove(e); };
    c1.onpointermove = e => {
      if (!scorri) return;
      testa = posX(c1, e) * dur;
      if (testa < z0 || testa > z1) metteZoom(testa, z1 - z0);
    };
    c1.onpointerup = c1.onpointercancel = () => { if (!scorri) return; scorri = false; parti(testa); };

    // ---- zoom (sotto): maniglie gialle da trascinare; altrove tocca/trascina = linea bianca ----
    let drag = null;
    c2.onpointerdown = e => {
      c2.setPointerCapture(e.pointerId);
      const px = posX(c2, e) * c2.clientWidth, X = t => (t - z0) / (z1 - z0) * c2.clientWidth;
      const dDa = Math.abs(px - X(da)), dA = Math.abs(px - X(a));
      if (Math.min(dDa, dA) <= 18) drag = dDa <= dA ? 'da' : 'a';
      else drag = 'testa';
      ferma();
      c2.onpointermove(e);
    };
    c2.onpointermove = e => {
      if (!drag) { const px = posX(c2, e) * c2.clientWidth, X = t => (t - z0) / (z1 - z0) * c2.clientWidth; c2.style.cursor = Math.min(Math.abs(px - X(da)), Math.abs(px - X(a))) <= 18 ? 'ew-resize' : 'text'; return; }
      const t = z0 + posX(c2, e) * (z1 - z0);
      if (drag === 'da') metti(t, a > t + .1 ? Math.min(a, t + max) : t + Math.min(base, max));
      else if (drag === 'a') metti(da, t);
      else testa = t;
    };
    c2.onpointerup = c2.onpointercancel = () => {
      if (!drag) return;
      const d = drag; drag = null;
      if (d === 'da') { testa = da; parti(da, a); }       // senti da dove comincia
      else if (d === 'a') { testa = Math.max(da, a - 2); ascoltaFine(); }   // senti come finisce
      else parti(testa);                                   // ascolta dal punto toccato
    };
    // rotellina / trackpad: zoom (con Maiusc o scorrimento orizzontale = sposta)
    c2.addEventListener('wheel', e => {
      e.preventDefault();
      const larg = z1 - z0, cursore = z0 + posX(c2, e) * larg;
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) metteZoom((z0 + z1) / 2 + (e.deltaX || e.deltaY) / c2.clientWidth * larg, larg);
      else {
        const nuova = Math.max(MINW, Math.min(dur, larg * (e.deltaY > 0 ? 1.25 : .8)));
        const k = (cursore - z0) / larg;   // tiene fermo il punto sotto il mouse
        z0 = Math.max(0, Math.min(dur - nuova, cursore - k * nuova)); z1 = z0 + nuova; p2 = null;
      }
    }, { passive: false });

    const zoomVerso = k => { const o = ora(); const centro = (o >= z0 && o <= z1) ? o : (z0 + z1) / 2; metteZoom(centro, (z1 - z0) * k); };
    tg.querySelector('[data-a="zpiu"]').onclick = () => zoomVerso(.5);
    tg.querySelector('[data-a="zmeno"]').onclick = () => zoomVerso(2);
    tg.querySelector('[data-a="zfit"]').onclick = sulPezzo;
    tg.querySelector('[data-a="zsx"]').onclick = () => metteZoom((z0 + z1) / 2 - (z1 - z0) * .5, z1 - z0);
    tg.querySelector('[data-a="zdx"]').onclick = () => metteZoom((z0 + z1) / 2 + (z1 - z0) * .5, z1 - z0);

    bPlay().onclick = () => suona ? (testa = ora(), ferma()) : parti(testa >= dur - .05 ? (testa = 0) : testa);
    tg.querySelector('[data-a="qui"]').onclick = () => { const o = ora(); ferma(); testa = o; metti(o, o + Math.min(base, max)); sulPezzo(); parti(da, a); };
    tg.querySelector('[data-a="finequi"]').onclick = () => { const o = ora(); ferma(); metti(o > da + .1 ? da : Math.max(0, o - Math.min(base, max)), o); testa = Math.max(da, a - 2); ascoltaFine(); };
    tg.querySelector('[data-a="pezzo"]').onclick = () => { testa = da; parti(da, a); };
    tg.querySelector('[data-a="finale"]').onclick = () => { testa = Math.max(da, a - 2); ascoltaFine(); };
    // tastiera: spazio = ascolta/pausa, frecce = sposta la linea di 0,1 s (con Maiusc 1 s)
    const tasti = e => {
      if (e.target.closest?.('input, textarea')) return;
      if (e.code === 'Space') { e.preventDefault(); bPlay().click(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const was = suona; const o = ora() + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : .1); ferma(); testa = Math.max(0, Math.min(dur, o)); if (was) parti(testa); }
      else if (e.key === '+' || e.key === '=') zoomVerso(.5);
      else if (e.key === '-') zoomVerso(2);
    };
    addEventListener('keydown', tasti);
    const chiudi = r => { ferma(); cancelAnimationFrame(raf); ctx.close?.(); removeEventListener('resize', dimensiona); removeEventListener('keydown', tasti); f.remove(); fine(r); };
    tg.querySelector('[data-a="annulla"]').onclick = () => chiudi(null);
    tg.querySelector('[data-a="ok"]').onclick = () => chiudi({ blob: preparaPezzo(buf, da, a, max), nome: (nome || 'suono').replace(/\.[^.]+$/, '') + '.wav' });
    addEventListener('resize', dimensiona);
    dimensiona(); sulPezzo(); disegna();
  });
}

// --- riserva: il browser non decodifica il file (es. .mov su Chrome) → lettore video + registrazione del pezzo
function tagliaVideo(f, file, max) {
  return new Promise(fine => {
    const url = URL.createObjectURL(file);
    const tg = f.querySelector('.tg');
    let da = 0, lung = Math.min(3, max);
    tg.innerHTML = `<h2>✂️ Taglia il suono</h2>
      <p class="tg-sub">Fai partire il video e premi <b>✂️ Inizia da qui</b> nel punto giusto, poi scegli quanto dura.</p>
      <video src="${url}" controls playsinline></video>
      <div class="tg-riga"><button class="taglia" data-a="qui">✂️ Inizia da qui</button><button data-a="m">−0,1 s</button><button data-a="p">+0,1 s</button><span class="tg-info ini"></span></div>
      <div class="tg-riga"><span class="tg-info">Durata</span><input type="range" min="0.3" max="${max}" step="0.1" value="${lung}"><span class="tg-info lung"></span></div>
      <div class="tg-riga"><button data-a="pezzo">🔊 Ascolta il pezzo</button>
        <button class="no" data-a="annulla">Annulla</button><button class="ok" data-a="ok">✓ Usa questo pezzo</button></div>`;
    const v = tg.querySelector('video'), r = tg.querySelector('input[type=range]');
    let stop = 0;
    const info = () => { tg.querySelector('.ini').innerHTML = `inizio <b>${t2(da)}</b>`; tg.querySelector('.lung').innerHTML = `<b>${lung.toFixed(1)} s</b>`; };
    const pezzo = () => { v.currentTime = da; v.play(); clearTimeout(stop); stop = setTimeout(() => v.pause(), lung * 1000); };
    tg.querySelector('[data-a="qui"]').onclick = () => { da = v.currentTime; info(); pezzo(); };
    tg.querySelector('[data-a="m"]').onclick = () => { da = Math.max(0, da - .1); info(); pezzo(); };
    tg.querySelector('[data-a="p"]').onclick = () => { da += .1; info(); pezzo(); };
    r.oninput = () => { lung = Number(r.value); info(); };
    r.onchange = pezzo;
    tg.querySelector('[data-a="pezzo"]').onclick = pezzo;
    const chiudi = x => { clearTimeout(stop); v.pause(); URL.revokeObjectURL(url); f.remove(); fine(x); };
    tg.querySelector('[data-a="annulla"]').onclick = () => chiudi(null);
    tg.querySelector('[data-a="ok"]').onclick = async () => {
      // registra in tempo reale il pezzo scelto dal video
      const b = tg.querySelector('[data-a="ok"]'); b.disabled = true; b.textContent = '⏺️ Registro il pezzo…';
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
        const s = ctx.createMediaElementSource(v), dest = ctx.createMediaStreamDestination();
        s.connect(dest); s.connect(ctx.destination);
        const rec = new MediaRecorder(dest.stream), pezzi = [];
        rec.ondataavailable = e => e.data.size && pezzi.push(e.data);
        const fatto = new Promise(ok => rec.onstop = ok);
        v.currentTime = da; await new Promise(ok => v.onseeked = ok);
        rec.start(); await v.play();
        await new Promise(ok => setTimeout(ok, lung * 1000)); v.pause(); rec.stop(); await fatto;
        const grezzo = new Blob(pezzi, { type: rec.mimeType || 'audio/webm' });
        chiudi({ blob: await pezzoDaBlob(grezzo, max), nome: (file.name || 'video').replace(/\.[^.]+$/, '') + '.wav' });
      } catch (e) { b.disabled = false; b.textContent = '✓ Usa questo pezzo'; alert('Non riesco a prendere l\'audio da questo video 😕'); }
    };
    info();
  });
}

// ======================================================
//  YOUTUBE
// ======================================================
export function idYouTube(t) {
  t = String(t || '').trim();
  const m = t.match(/(?:youtube\.com\/(?:watch\?.*?v=|shorts\/|embed\/|live\/)|youtu\.be\/|music\.youtube\.com\/watch\?.*?v=)([\w-]{11})/) || t.match(/^([\w-]{11})$/);
  if (!m) return null;
  const s = t.match(/[?&#]t=(?:(\d+)h)?(?:(\d+)m)?(\d+)s?/);
  return { id: m[1], t: s ? (+(s[1] || 0)) * 3600 + (+(s[2] || 0)) * 60 + (+s[3]) : 0 };
}
let apiYT = null;
export function caricaYT() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  return apiYT ||= new Promise(ok => {
    const prima = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prima?.(); ok(window.YT); };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
    }
  });
}
export function apriYouTube({ max = 6, vecchio = null, robot = true } = {}) {
  return new Promise(fine => {
    const f = finestra(`<h2>📺 Suono da YouTube</h2>
      <p class="tg-sub">Incolla il link (va bene anche uno Short). Porta il video un po' prima del punto che ti serve, premi <b>📼 Registra</b>: il video parte e lo studio ne prende l'audio. Premi <b>⏹️ Fine</b> quando hai passato il pezzo e lo ritagli con precisione.</p>
      <div class="tg-riga"><input type="text" placeholder="https://youtu.be/…" value="${vecchio ? 'https://youtu.be/' + vecchio.id + '?t=' + Math.floor(vecchio.da) : ''}"><button data-a="carica">Apri</button></div>
      <div class="tg-corpo"></div>
      <div class="tg-riga"><button class="no" data-a="annulla">Annulla</button></div>`);
    const tg = f.querySelector('.tg'), inp = tg.querySelector('input');
    let player = null, id = null, da = 0, lung = Math.min(2, max), stop = 0, iv = 0, flusso = null, reg = null, regIv = 0;
    const chiudi = x => { clearTimeout(stop); clearInterval(iv); clearInterval(regIv); try { reg?.state === 'recording' && reg.stop(); } catch (e) {} flusso?.getTracks().forEach(t => t.stop()); try { player?.destroy(); } catch (e) {} f.remove(); fine(x); };
    tg.querySelector('[data-a="annulla"]').onclick = () => chiudi(null);
    const apri = async () => {
      const x = idYouTube(inp.value);
      if (!x) { inp.style.borderColor = '#FF6B6B'; return; }
      inp.style.borderColor = ''; id = x.id; da = vecchio && vecchio.id === id ? vecchio.da : x.t; if (vecchio && vecchio.id === id) lung = Math.min(max, vecchio.a - vecchio.da);
      const corpo = tg.querySelector('.tg-corpo');
      corpo.innerHTML = `<div class="tg-yt"><div id="tg-ytp"></div></div>
        ${navigator.mediaDevices?.getDisplayMedia ? `<div class="tg-riga"><button class="taglia" data-a="reg" style="font-size:18px;padding:12px 20px">📼 Registra</button><span class="tg-info tg-regstato">La prima volta Chrome chiede cosa condividere: scegli <b>questa scheda</b> e lascia acceso <b>"Condividi anche l'audio"</b>.</span></div>`
          : `<p class="tg-sub" style="margin-top:10px">⚠️ Questo browser non sa registrare l'audio della pagina: usa <b>Chrome</b> (o Edge) sul computer.</p>`}
        <details class="tg-robot" style="margin-top:12px"><summary class="tg-info" style="cursor:pointer">🤖 Oppure col robot su GitHub (serve configurare i cookie di YouTube)</summary>
        <div class="tg-riga"><button class="taglia" data-a="qui">✂️ Inizia da qui</button><button data-a="m5">−0,5</button><button data-a="m1">−0,1</button><button data-a="p1">+0,1</button><button data-a="p5">+0,5</button><span class="tg-info ini"></span></div>
        <div class="tg-riga"><span class="tg-info">Durata</span><input type="range" min="0.3" max="${max}" step="0.1" value="${lung}"><span class="tg-info lung"></span></div>
        <div class="tg-riga"><button data-a="pezzo">🔊 Ascolta il pezzo</button>
          <button class="ok" data-a="ok" ${robot ? '' : 'disabled title="Collega prima GitHub (in alto nello Studio)"'}>🤖 Crea suono</button></div>
        ${robot ? '' : '<p class="tg-sub" style="margin-top:8px">🔑 Per il robot serve collegare GitHub (in alto nello Studio).</p>'}</details>`;
      const info = () => { corpo.querySelector('.ini').innerHTML = `inizio <b>${t2(da)}</b>`; corpo.querySelector('.lung').innerHTML = `<b>${lung.toFixed(1)} s</b>`; };
      const pezzo = () => { if (!player?.seekTo) return; clearInterval(iv); player.seekTo(da, true); player.playVideo(); iv = setInterval(() => { if (player.getCurrentTime() >= da + lung) { player.pauseVideo(); clearInterval(iv); } }, 40); };
      info();
      try { player?.destroy(); } catch (e) {}
      const YT = await caricaYT();
      player = new YT.Player('tg-ytp', { videoId: id, playerVars: { start: Math.floor(da), playsinline: 1, rel: 0, modestbranding: 1, vq: 'hd1080' }, events: { onReady: e => { try { e.target.setPlaybackQuality?.('hd1080'); } catch (x) {} } } });
      corpo.querySelector('[data-a="qui"]').onclick = () => { if (!player?.getCurrentTime) return; da = Math.max(0, player.getCurrentTime() - .15); info(); pezzo(); };
      for (const [k, d] of [['m5', -.5], ['m1', -.1], ['p1', .1], ['p5', .5]]) corpo.querySelector(`[data-a="${k}"]`).onclick = () => { da = Math.max(0, da + d); info(); pezzo(); };
      const r = corpo.querySelector('input[type=range]');
      r.oninput = () => { lung = Number(r.value); info(); }; r.onchange = pezzo;
      corpo.querySelector('[data-a="pezzo"]').onclick = pezzo;
      corpo.querySelector('[data-a="ok"]').onclick = () => chiudi({ id, da: Math.round(da * 10) / 10, a: Math.round((da + lung) * 10) / 10 });
      // 📼 registra l'audio di questa scheda mentre il video suona (Chrome/Edge sul computer) → poi la taglierina
      const rb = corpo.querySelector('[data-a="reg"]');
      if (rb) rb.onclick = async () => {
        if (reg) return reg.stop();
        if (!flusso || !flusso.getAudioTracks().some(t => t.readyState === 'live')) {
          try { flusso = await navigator.mediaDevices.getDisplayMedia({ video: true,
            // niente "pulizia" della voce (cancellazione dell'eco, riduzione del rumore, volume automatico):
            // sono fatte per il microfono e sulla musica la rendono ovattata
            audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2, sampleRate: 48000, suppressLocalAudioPlayback: false },
            preferCurrentTab: true, selfBrowserSurface: 'include', systemAudio: 'include' }); }
          catch (e) { return corpo.querySelector('.tg-regstato').innerHTML = '❌ Serve il permesso: scegli <b>questa scheda</b> e lascia acceso <b>"Condividi anche l\'audio"</b>.'; }
          if (!flusso.getAudioTracks().length) { flusso.getTracks().forEach(t => t.stop()); flusso = null; return corpo.querySelector('.tg-regstato').innerHTML = '❌ Manca l\'audio: nella finestra di Chrome accendi <b>"Condividi anche l\'audio della scheda"</b>.'; }
        }
        const pezzi = [], t0 = Date.now();
        // qualità alta: di base il registratore comprime molto (e si sente)
        const tipoReg = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => window.MediaRecorder?.isTypeSupported?.(t));
        try { flusso.getAudioTracks().forEach(t => t.applyConstraints?.({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }).catch(() => {})); } catch (e) {}
        reg = new MediaRecorder(new MediaStream(flusso.getAudioTracks()), { ...(tipoReg ? { mimeType: tipoReg } : {}), audioBitsPerSecond: 256000 });
        reg.ondataavailable = e => e.data.size && pezzi.push(e.data);
        reg.onstop = async () => {
          clearInterval(regIv); reg = null;
          try { player?.pauseVideo(); } catch (e) {}
          const blob = new Blob(pezzi, { type: pezzi[0]?.type || 'audio/webm' });
          if (blob.size < 2000) { rb.textContent = '📼 Registra'; return corpo.querySelector('.tg-regstato').textContent = 'Non ho sentito niente: il video stava suonando? Riprova.'; }
          chiudi({ registrato: new File([blob], `youtube-${id}${blob.type.includes('mp4') ? '.m4a' : '.webm'}`, { type: blob.type }) });
        };
        reg.start(250);
        try { player?.playVideo(); } catch (e) {}
        const agg = () => { const s = Math.floor((Date.now() - t0) / 1000); rb.textContent = `⏹️ Fine (${s} s)`; if (s >= Math.max(90, max + 15)) reg?.stop(); };
        agg(); regIv = setInterval(agg, 250);
        corpo.querySelector('.tg-regstato').innerHTML = '🔴 Sto registrando: lascia suonare il pezzo che ti serve, poi <b>⏹️ Fine</b> (massimo ' + Math.max(90, max + 15) + ' s).';
      };
    };
    tg.querySelector('[data-a="carica"]').onclick = apri;
    inp.onkeydown = e => { if (e.key === 'Enter') apri(); };
    inp.onpaste = () => setTimeout(apri, 50);
    if (vecchio) apri(); else inp.focus();
  });
}
