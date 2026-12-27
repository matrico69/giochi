// Prova: la Home dell'iPhone prende l'avatar scelto come icona?
// Modo 1 = icona disegnata qui e messa nel <link>; modo 2 = file già pronto in png/.
// Prova anche se il telefono passa da Safari all'app l'indirizzo e i cookie (per non richiedere il PIN).
import { PG, bustoDi } from '../../js/avatar.js';

const $ = id => document.getElementById(id);
const SFONDI = [['#FFD25C', '#FF9A4D'], ['#8FD0FF', '#4A8DF0'], ['#FFB3D0', '#FF6F9F'], ['#9BEBC8', '#35B586'], ['#D3B8FF', '#8A5CF0'], ['#4A3A9A', '#1C1736']];
const LATO = 180;
const q = new URLSearchParams(location.search);
const nomi = Object.keys(PG.personaggi);
let pg = nomi.includes(q.get('pg')) ? q.get('pg') : nomi.includes('marco') ? 'marco' : nomi[0];
let sf = SFONDI[+q.get('sf')] ? +q.get('sf') : 0;
const modo = q.get('modo') === '2' ? 2 : 1;

const foto = {};
const carica = p => foto[p] ||= new Promise((ok, no) => {
  const s = PG.personaggi[p].skin.base, i = new Image();
  i.onload = () => ok(i); i.onerror = no;
  i.src = '../../' + s.img + '?v=' + s.v;
});

async function disegna(p, sfondo, lato = LATO) {
  const img = await carica(p);
  const c = document.createElement('canvas'); c.width = c.height = lato;
  const x = c.getContext('2d'), [a, b] = SFONDI[sfondo], m = lato / 2;
  const g = x.createRadialGradient(m, m * .9, 0, m, m, lato * .75);
  g.addColorStop(0, a); g.addColorStop(1, b);
  x.fillStyle = g; x.fillRect(0, 0, lato, lato);
  x.fillStyle = 'rgba(255,255,255,.16)';                 // raggi
  for (let i = 0; i < 12; i++) {
    const t = i * Math.PI / 6;
    x.beginPath(); x.moveTo(m, m); x.arc(m, m, lato, t, t + Math.PI / 12); x.fill();
  }
  const f = bustoDi(PG.personaggi[p].skin.base), k = img.naturalWidth / (PG.tela || 1024), l = f.r * 2.1;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, (f.x - l / 2) * k, (f.y - f.r * 1.08) * k, l * k, l * k, 0, 0, lato, lato);
  return c.toDataURL('image/png');
}

let giro = 0;
async function aggiorna() {
  const io = ++giro;
  const url = modo === 2 ? `png/${pg}.png` : await disegna(pg, sf);
  if (io !== giro) return;
  $('ante').src = url;
  // il <link> si rimette da capo: cambiare solo l'indirizzo potrebbe non bastare
  const l = $('icona').cloneNode(); l.href = url; $('icona').replaceWith(l);
  history.replaceState(null, '', `?pg=${pg}&sf=${sf}&modo=${modo}`);
  document.cookie = `prova-icona=${pg}; path=${location.pathname}; max-age=604800; SameSite=Lax`;
  for (const b of $('pgs').children) b.classList.toggle('on', b.dataset.pg === pg);
  [...$('sfondi').children].forEach((b, i) => b.classList.toggle('on', i === sf));
  $('altro').href = `?pg=${pg}&sf=${sf}&modo=${modo === 1 ? 2 : 1}`;
}

if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
  const cookie = (document.cookie.match(/(?:^|; )prova-icona=([a-z]+)/) || [])[1];
  $('scegli').hidden = true; $('arrivo').hidden = false;
  $('ante2').src = modo === 2 ? `png/${pg}.png` : await disegna(pg, sf);
  $('nome2').textContent = PG.personaggi[pg].nome;
  $('esito').textContent = `Modo ${modo}\n${q.get('pg') ? '✅' : '❌'} Indirizzo con la scelta\n${cookie && cookie === q.get('pg') ? '✅' : '❌'} Memoria di Safari`;
} else {
  $('altro').textContent = modo === 1 ? 'È uscita la C? Prova il modo 2' : 'Modo 2 · torna al modo 1';
  if (modo === 2) $('sfondi').style.display = 'none';
  SFONDI.forEach(([a, b], i) => {
    const t = document.createElement('button');
    t.style.background = `linear-gradient(${a}, ${b})`; t.setAttribute('aria-label', 'Sfondo ' + (i + 1));
    t.onclick = () => { sf = i; aggiorna(); };
    $('sfondi').append(t);
  });
  for (const p of nomi) {
    const t = document.createElement('button'), i = new Image();
    t.dataset.pg = p; t.setAttribute('aria-label', PG.personaggi[p].nome);
    i.src = `png/${p}.png`; i.alt = ''; t.append(i);
    t.onclick = () => { pg = p; aggiorna(); };
    $('pgs').append(t);
  }
  await aggiorna();
}
window.__disegna = disegna;   // serve solo a creare i file di png/
