// ============================================================
//  icona.js — l'icona di Caciara sulla schermata Home col proprio personaggio.
//  Scelta: shop del telefono, scheda 📱 Icona (js/fogli.js). Si mette dalla
//  pagina play.html?icona=…, aperta in Safari (js/icona-home.js).
//  Il centro è quello dei mezzi busti scelti da Marco (bustoDi).
// ============================================================
import { PG, bustoDi } from './avatar.js';
import { comeApp, toast } from './ui.js';

export const SFONDI = [['#FFD25C', '#FF9A4D'], ['#8FD0FF', '#4A8DF0'], ['#FFB3D0', '#FF6F9F'], ['#9BEBC8', '#35B586'], ['#D3B8FF', '#8A5CF0'], ['#FF9C8F', '#E0455C'], ['#FFFFFF', '#E4D6F7'], ['#4A3A9A', '#1C1736']];
const ZOOM = 2.1;   // lato dell'icona in raggi del busto: 2 = giusto il cerchio, un filo di più per gli angoli tondi

export const skinDi = (pg, skin) => { const p = PG.personaggi[pg]; return p && (p.skin[skin] || p.skin.base || Object.values(p.skin)[0]); };
const imgDi = s => new URL('../' + s.img + (s.v ? '?v=' + s.v : ''), import.meta.url).href;
const quadro = s => { const b = bustoDi(s), l = b.r * ZOOM; return { x: b.x - l / 2, y: b.y - l / 2, l }; };

/** L'icona disegnata in HTML (anteprime). Il nome della classe è "ic". */
export function htmlIcona({ pg, skin, sf = 0 }) {
  const s = skinDi(pg, skin); if (!s) return '';
  const q = quadro(s), [a, b] = SFONDI[sf] || SFONDI[0], pc = n => (n / q.l * 100).toFixed(2) + '%';
  return `<span class="ic" style="--a:${a};--b:${b}"><img src="${imgDi(s)}" alt="" draggable="false" style="width:${pc(PG.tela || 1024)};left:${pc(-q.x)};top:${pc(-q.y)}"></span>`;
}

/** La stessa icona come PNG (data:), quella che prende l'iPhone. */
export async function pngIcona({ pg, skin, sf = 0 }, lato = 180) {
  const s = skinDi(pg, skin), img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = imgDi(s); });
  const c = document.createElement('canvas'); c.width = c.height = lato;
  const x = c.getContext('2d'), [a, b] = SFONDI[sf] || SFONDI[0], m = lato / 2, q = quadro(s), k = img.naturalWidth / (PG.tela || 1024);
  const g = x.createRadialGradient(m, m, 0, m, m, m * 1.42);
  g.addColorStop(0, a); g.addColorStop(1, b);
  x.fillStyle = g; x.fillRect(0, 0, lato, lato);
  x.fillStyle = 'rgba(255,255,255,.16)';
  for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; x.beginPath(); x.moveTo(m, m); x.arc(m, m, lato, t, t + Math.PI / 12); x.fill(); }
  x.imageSmoothingQuality = 'high';
  const z = lato / q.l;   // disegnata intera e tagliata dal bordo: anche se il quadrato esce dalla tela
  x.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, -q.x * z, -q.y * z, img.naturalWidth / k * z, img.naturalHeight / k * z);
  return c.toDataURL('image/png');
}

// Chi sei viaggia nella parte dopo # (non arriva al server): serve a non rifare personaggio e PIN nell'app nuova
const impacca = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o))));
export const spacchetta = t => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), c => c.charCodeAt(0)))); } catch (e) { return null; } };

/** Apre la pagina per aggiungerla, in Safari. io = { pid, profilo, pin } del telefono */
export function apriPaginaIcona({ pg, skin, sf }, io) {
  const u = new URL('../play.html', import.meta.url);
  u.search = new URLSearchParams({ icona: [pg, skin, sf].join('.'), n: Date.now().toString(36) });   // n: ogni icona ha un indirizzo tutto suo if (io?.pid) u.hash = encodeURIComponent(impacca(io));
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (!(comeApp() && iOS && u.protocol === 'https:')) { if (!window.open(u.href, '_blank')) location.href = u.href; return; }
  // dall'app della Home bisogna passare a Safari; se l'iPhone non lo apre, si copia il link
  navigator.clipboard?.writeText(u.href).catch(() => {});
  location.href = 'x-safari-' + u.href;
  setTimeout(() => { if (!document.hidden) toast('Link copiato: incollalo in Safari 🧭', 6000); }, 1800);
}
