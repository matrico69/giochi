// Mock dei temi scuri (non tocca il gioco): schermate vere del telefono, ferme, con css/temi.css e js/tema.js.
import { coloraTema } from '../../js/tema.js';
const TEMI = [['notte', '🌙 Notte'], ['nero', '🖤 Nero'], ['galassia', '🌌 Galassia'], ['abissi', '🐙 Abissi'], ['lucciole', '🌿 Lucciole'], ['brace', '🌋 Brace'], ['rossoscuro', '🍷 Rosso scuro'], ['neon', '🕹️ Neon'], ['pipistrelli', '🦇 Pipistrelli'],
  ['oronero', '👑 Oro nero'], ['matrice', '👑 Matrice'], ['boreale', '👑 Aurora boreale'], ['notteregale', '👑 Notte regale'], ['scuderia', '👑 Scuderia']];
// schermate dei giochi: le stesse copie di "Spiega il gioco"
const GIOCHI = [['quiz-lampo', 0, '🧠 Quiz Lampo'], ['tabu', 2, '🤐 Tabù'], ['impostore', 3, '🕵️ Impostore'], ['tram', 0, '🚋 Tram'], ['spie', 1, '🕶️ Spie'], ['prezzo', 0, '🏷️ Prezzo'], ['onda', 1, '🌊 Onda'], ['caso-chiuso', 1, '🔍 Caso Chiuso']];
const q = new URLSearchParams(location.search), $ = s => document.querySelector(s), SITO = new URL('../../', location.href).href;
let tema = q.get('t') || 'notte', vista = Number(q.get('s') || 0);
const mie = await (await fetch('schermate.json')).json(), nomi = [...Object.keys(mie), ...GIOCHI.map(g => g[2])];
const copie = {};
async function pagina(i) {
  const n = Object.keys(mie).length;
  if (i < n) return `<!DOCTYPE html><html lang="it"><head><base href="${SITO}"><link rel="stylesheet" href="css/theme.css"><link rel="stylesheet" href="css/phone.css"><link rel="stylesheet" href="css/fogli.css"></head><body class="phone ${i ? 'fg-aperto' : ''}">${mie[nomi[i]]}</body></html>`;
  const [id, k] = GIOCHI[i - n]; copie[id] ||= await (await fetch(`${SITO}spiega/${id}.json`)).json();
  return copie[id][k].tel.html.replace(/<base[^>]*>/, `<base href="${SITO}">`);
}
const f = $('#tel');
function vesti() {
  const d = f.contentDocument; if (!d?.body) return;
  [...d.body.classList].filter(c => c.startsWith('tematel-')).forEach(c => d.body.classList.remove(c));
  d.body.classList.add('tematel-' + tema); coloraTema(d);
}
async function mostra() {
  const h = (await pagina(vista)).replace('</head>', '<link rel="stylesheet" href="css/temi.css"></head>').replace('<body class="', `<body class="tematel-${tema} `);
  f.onload = vesti; f.srcdoc = h;
}
function tasti() {
  $('#temi').innerHTML = TEMI.map(([k, t]) => `<button data-t="${k}" class="${k === tema ? 'on' : ''}">${t}</button>`).join('');
  $('#viste').innerHTML = nomi.map((t, i) => `<button data-s="${i}" class="${i === vista ? 'on' : ''}">${t}</button>`).join('');
  document.querySelectorAll('nav .on').forEach(b => b.parentElement.scrollTo({ left: b.offsetLeft - innerWidth / 2 + b.offsetWidth / 2 }));
}
document.addEventListener('click', e => {
  const b = e.target.closest('nav button'); if (!b) return;
  if (b.dataset.t) { tema = b.dataset.t; vesti(); } else { vista = Number(b.dataset.s); mostra(); }
  tasti();
});
tasti(); mostra();
