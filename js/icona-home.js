// icona.html: mette l'icona scelta nel <link> e lascia nel cookie chi sei.
// L'iPhone copia i cookie (non il localStorage) nell'app appena aggiunta: da lì li riprende js/riprendi.js.
import { pngIcona, htmlIcona, skinDi, spacchetta, SFONDI } from './icona.js';
import { PG } from './avatar.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const pg = PG.personaggi[q.get('pg')] ? q.get('pg') : Object.keys(PG.personaggi)[0];
const icona = { pg, skin: q.get('skin'), sf: SFONDI[+q.get('sf')] ? +q.get('sf') : 0 };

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
if (/Android/.test(navigator.userAgent)) $('passi').innerHTML = '<li>Tocca <b>⋮</b> in alto</li><li>Tocca <b>Aggiungi a schermata Home</b></li><li>Apri Caciara dall\'icona nuova</li>';
