// Mock (niente rete, non tocca il gioco): cambio personaggio sul telefono e vetrina dell'admin sulla TV.
import { PG, renderAvatar, renderBust } from '../../js/avatar.js';
import { specialeDi, chiaveSkin } from '../../js/emote.js';
import { $, esc, sfx, vibrate, audio } from '../../js/ui.js';

const v = new URLSearchParams(location.search).get('v'), box = $('#vp');
const ids = Object.keys(PG.personaggi), skinDi = id => Object.keys(PG.personaggi[id].skin);
const SFONDI = ['#BFE3FF', '#FFD3E6', '#D8F5C8', '#FFE7B3', '#E3D6FF', '#C8F0EA'];
const sfondo = id => SFONDI[[...id].reduce((h, c) => h + c.charCodeAt(0), 0) % SFONDI.length];
let vista = v || 'scegli', pg = PG.personaggi.marco ? 'marco' : ids[0], nome = PG.personaggi[pg].nome;
const scelta = {};   // l'ultima skin guardata di ogni personaggio
let skin = skinDi(pg)[0], tEmote;
const av = () => ({ pg, skin });

// ---------- palco: tutte le skin del personaggio, quella scelta al centro ----------
function palco(p) {
  const L = skinDi(pg), i = L.indexOf(skin);
  p.style.setProperty('--bg', sfondo(pg));
  if (p._pg !== pg) {
    p._pg = pg; p.querySelectorAll('.vp-fig').forEach(x => x.remove());
    p.insertAdjacentHTML('beforeend', L.map(s => `<div class="vp-fig" data-s="${esc(s)}"></div>`).join(''));
  }
  p.querySelectorAll('.vp-fig').forEach((f, k) => {
    const d = k - i; f.dataset.p = Math.abs(d) < 2 ? d : Math.sign(d) * 9;
    f.innerHTML = Math.abs(d) < 3 ? renderAvatar({ pg, skin: L[k] }, { size: 400, animato: !d }) : '';
  });
  p.querySelectorAll('.vp-vola, .vp-mossa').forEach(x => x.remove()); clearTimeout(tEmote);
}
function emote(p) {
  const sp = specialeDi(av()), f = p.querySelector('.vp-fig[data-p="0"]'), tv = p.matches('.vp-tv');
  audio.unlock?.(); sfx.speciale(sp.suono, chiaveSkin(av())); vibrate(30);
  p.querySelectorAll('.vp-vola, .vp-mossa').forEach(x => x.remove()); clearTimeout(tEmote);
  f.innerHTML = renderAvatar(av(), { size: 400, emote: sp.av });
  p.insertAdjacentHTML('beforeend', Array.from({ length: 7 }, (_, i) => `<span class="vp-vola" style="--x:${14 + i * 11}%;--dx:${(i - 3) * 9}px;--r:${(i - 3) * 9}deg;--d:${[.1, .35, 0, .22, .05, .4, .16][i]}s${tv ? ';--g:6cqw' : ''}">${sp.emoji}</span>`).join('') + (tv ? `<div class="vp-mossa">${sp.emoji} ${esc(sp.nome)}</div>` : ''));
  tEmote = setTimeout(() => { p.querySelectorAll('.vp-vola, .vp-mossa').forEach(x => x.remove()); f.innerHTML = renderAvatar(av(), { size: 400 }); }, 2400);
}
const facce = () => `<div class="vp-facce">${ids.map(id => `<button data-pg="${esc(id)}">${renderBust({ pg: id, skin: scelta[id] || skinDi(id)[0] }, { size: 56, animato: false })}<span class="n">${esc(PG.personaggi[id].nome)}</span></button>`).join('')}</div>`;

function disegna() {
  document.querySelectorAll('#vp-prova button').forEach(b => b.classList.toggle('on', b.dataset.v === vista));
  box.innerHTML = vista === 'scegli'
    ? `<div class="vp-palco"><div class="vp-ped"></div><input class="vp-nome" maxlength="12" value="${esc(nome)}" aria-label="Il tuo nome" autocomplete="off" spellcheck="false"><button class="vp-dado" aria-label="A caso">🎲</button><button class="btn giallo vp-em"></button></div>${facce()}<div class="vp-skin"></div><button class="btn menta vp-ok">Fatto</button>`
    : `<div class="vp-tv"><div class="vp-ped"></div><div class="vp-chi"></div></div>${facce()}<div class="vp-giro"><button class="btn panna" data-gira="-1" aria-label="Skin prima">◀</button><div></div><button class="btn panna" data-gira="1" aria-label="Skin dopo">▶</button></div><button class="btn giallo vp-em grande"></button>`;
  aggiorna(true);
}
function aggiorna(tutto) {
  const P = PG.personaggi[pg], L = skinDi(pg), sp = specialeDi(av()), p = $('.vp-palco, .vp-tv');
  scelta[pg] = skin; palco(p);
  $('.vp-em').innerHTML = `<i>${sp.emoji}</i><span>${esc(sp.nome)}</span>`;
  const mia = box.querySelector(`[data-pg="${pg}"]`); box.querySelectorAll('[data-pg]').forEach(b => b.classList.toggle('on', b === mia));
  mia.querySelector('.avatar').outerHTML = renderBust(av(), { size: 56, animato: false }); if (tutto) centra(mia);
  if (vista === 'scegli') {
    const r = $('.vp-skin');
    if (tutto) r.innerHTML = L.map(s => `<button data-skin="${esc(s)}">${renderAvatar({ pg, skin: s }, { size: 74, animato: false })}<span>${esc(P.skin[s].nome || s)}</span></button>`).join('');
    r.querySelectorAll('button').forEach(b => { const on = b.dataset.skin === skin; b.classList.toggle('on', on); if (on) centra(b, !tutto); });
  } else {
    $('.vp-chi').innerHTML = `<b>${esc(P.nome)}</b><small>${esc(P.skin[skin].nome || skin)}</small>`;
    $('.vp-giro div').innerHTML = `<b>${esc(P.skin[skin].nome || skin)}</b><small>${L.indexOf(skin) + 1} di ${L.length}</small>`;
  }
}
const centra = (b, dolce) => b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.clientWidth / 2 + b.offsetWidth / 2, behavior: dolce ? 'smooth' : 'auto' });
const gira = d => { const L = skinDi(pg); skin = L[(L.indexOf(skin) + d + L.length) % L.length]; sfx.pop(); vibrate(15); aggiorna(); };

let x0 = null;
box.addEventListener('pointerdown', e => { x0 = e.target.closest('.vp-palco') && !e.target.closest('button, input') ? e.clientX : null; });
addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 35) gira(e.clientX < x0 ? 1 : -1); x0 = null; });
box.addEventListener('input', e => { nome = e.target.value; });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.v) { vista = b.dataset.v; return disegna(); }
  if (b.matches('.vp-em')) return emote($('.vp-palco, .vp-tv'));
  if (b.dataset.gira) return gira(+b.dataset.gira);
  if (b.dataset.skin) { skin = b.dataset.skin; sfx.pop(); vibrate(15); return aggiorna(); }
  if (b.dataset.pg || b.matches('.vp-dado')) {
    pg = b.dataset.pg || ids.filter(x => x !== pg)[Math.floor(Math.random() * (ids.length - 1))];
    const L = skinDi(pg); skin = b.dataset.pg ? scelta[pg] || L[0] : L[Math.floor(Math.random() * L.length)];
    sfx.pop(); vibrate(15); return aggiorna(true);
  }
  if (b.matches('.vp-ok')) { b.textContent = '✓'; setTimeout(() => { b.textContent = 'Fatto'; }, 900); }
});

if (innerWidth > 900 && !v) document.body.innerHTML = '<div class="vp-pc"><div><h3>Chi sceglie il personaggio</h3><iframe src="?v=scegli"></iframe></div><div><h3>Vetrina: TV e telefono dell\'admin</h3><iframe src="?v=vetrina"></iframe></div></div>';
else { if (v) $('#vp-prova').remove(), box.style.top = 0; disegna(); }
