// play.html?icona=<personaggio>.<look>.<sfondo> aperta in Safari: mette l'icona scelta nel <link> e lascia nel cookie chi sei.
// L'iPhone copia i cookie (non il localStorage) nell'app appena aggiunta: da lì li riprende js/riprendi.js.
import { pngIcona, htmlIcona, skinDi, spacchetta, SFONDI } from './icona.js';
import { PG } from './avatar.js';

const $ = id => document.getElementById(id), [p, skin, n] = new URLSearchParams(location.search).get('icona').split('.');
const pg = PG.personaggi[p] ? p : Object.keys(PG.personaggi)[0];
const icona = { pg, skin, sf: SFONDI[+n] ? +n : 0 };
const android = /Android/.test(navigator.userAgent);
const passi = android ? ['Tocca <b>⋮</b> in alto', 'Tocca <b>Aggiungi a schermata Home</b>', "Apri Caciara dall'icona nuova"]
  : ['Tocca <b>Condividi</b>. Se non lo vedi, è dentro <b>•••</b>', "Tocca <b>Aggiungi alla schermata Home</b>. Se c'è <b>Apri come app web</b>, deve essere acceso", "Apri Caciara dall'icona nuova, poi togli quella vecchia"];
document.body.innerHTML = `<main class="ic-pag"><h1>Mettila sulla Home</h1>
  <div class="ic-casa"><div id="ante"></div><b>Caciara</b><small id="chi"></small></div>
  <ol>${passi.map(t => `<li>${t}</li>`).join('')}</ol>
  <a href="play.html">Gioca da qui</a></main>`;

const io = location.hash.length > 1 && spacchetta(decodeURIComponent(location.hash.slice(1)));
if (io && /^[\w-]{3,40}$/.test(io.pid)) {
  const v = encodeURIComponent(JSON.stringify({ pid: io.pid, profilo: io.profilo, pin: !!io.pin }));
  document.cookie = `caciara-io=${v}; path=${location.pathname.replace(/[^/]*$/, '')}; max-age=3600; SameSite=Strict${location.protocol === 'https:' ? '; Secure' : ''}`;
}
history.replaceState(null, '', location.pathname + location.search);   // chi sei non deve finire nell'indirizzo salvato

$('ante').innerHTML = htmlIcona(icona);
$('chi').textContent = `${PG.personaggi[pg].nome} · ${skinDi(pg, icona.skin).nome}`;
const l = $('icona').cloneNode(); l.href = await pngIcona(icona); $('icona').replaceWith(l);
document.body.classList.add('pronta');
