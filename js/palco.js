// ============================================================
//  palco.js — il personaggio a figura intera, in grande, con l'emote della sua skin
//  creaPalco(el)          = solo il palco (telefono, e TV per la vetrina del creatore)
//  mountPalco(root, opts) = palco + facce + skin: scelta del personaggio e comandi della vetrina
//  Stile in css/palco.css (classi vp-…)
// ============================================================
import { PG, renderAvatar, renderBust } from './avatar.js';
import { specialeDi, chiaveSkin } from './emote.js';
import { esc, sfx, vibrate, audio, caricaSpeciale } from './ui.js';

const SFONDI = ['#BFE3FF', '#FFD3E6', '#D8F5C8', '#FFE7B3', '#E3D6FF', '#C8F0EA'];
const sfondo = id => SFONDI[[...id].reduce((h, c) => h + c.charCodeAt(0), 0) % SFONDI.length];
const skinDi = id => Object.keys(PG.personaggi[id]?.skin || {});
export const esisteAvatar = av => !!av && skinDi(av.pg).includes(av.skin);

/** palco: tutte le skin del personaggio in fila, quella scelta al centro. tv = c'è anche il nome in grande */
export function creaPalco(el, { tv = false } = {}) {
  let av = null, pg = null, timer;
  el.insertAdjacentHTML('afterbegin', `<div class="vp-ped"></div>${tv ? '<div class="vp-chi"></div>' : ''}`);
  const pulisci = () => { clearTimeout(timer); el.querySelectorAll('.vp-vola, .vp-mossa').forEach(x => x.remove()); };
  const centro = () => el.querySelector('.vp-fig[data-p="0"]');
  return {
    mostra(nuovo) {
      if (!esisteAvatar(nuovo)) return;
      av = nuovo; pulisci();
      const L = skinDi(av.pg), i = L.indexOf(av.skin);
      el.style.setProperty('--bg', sfondo(av.pg));
      if (pg !== av.pg) {
        pg = av.pg; el.querySelectorAll('.vp-fig').forEach(x => x.remove());
        el.insertAdjacentHTML('beforeend', L.map(() => '<div class="vp-fig"></div>').join(''));
      }
      el.querySelectorAll('.vp-fig').forEach((f, k) => {
        const d = k - i; f.dataset.p = Math.abs(d) < 2 ? d : Math.sign(d) * 9;
        f.innerHTML = Math.abs(d) < 3 ? renderAvatar({ pg, skin: L[k] }, { size: 400, animato: !d }) : '';   // quelle dopo sono già pronte
      });
      if (tv) { const P = PG.personaggi[pg]; el.querySelector('.vp-chi').innerHTML = `<b>${esc(P.nome)}</b><small>${esc(P.skin[av.skin].nome || av.skin)}</small>`; }
    },
    emote(muto = false) {
      if (!av) return;
      const sp = specialeDi(av), f = centro();
      if (!muto) sfx.speciale(sp.suono, chiaveSkin(av));
      pulisci();
      f.innerHTML = renderAvatar(av, { size: 400, emote: sp.av });
      el.insertAdjacentHTML('beforeend', Array.from({ length: 7 }, (_, i) => `<span class="vp-vola" style="--x:${14 + i * 11}%;--dx:${(i - 3) * 9}px;--r:${(i - 3) * 9}deg;--d:${[.1, .35, 0, .22, .05, .4, .16][i]}s">${sp.emoji}</span>`).join('') + (tv ? `<div class="vp-mossa">${sp.emoji} ${esc(sp.nome)}</div>` : ''));
      timer = setTimeout(() => { pulisci(); const c = centro(); if (c) c.innerHTML = renderAvatar(av, { size: 400 }); }, 2400);
    },
  };
}

/**
 * opts: { avatar, name, nome (false = senza nome e dado), muto (l'emote si sente altrove), onChange(avatar, name), onEmote(avatar) }
 * ritorna { get avatar, get name, focus() } come mountCreator
 */
export function mountPalco(root, opts = {}) {
  const ids = Object.keys(PG.personaggi), scelta = {};   // scelta = l'ultima skin guardata di ogni personaggio
  let av = esisteAvatar(opts.avatar) ? { ...opts.avatar } : { pg: ids[0], skin: skinDi(ids[0])[0] };
  const nome = opts.nome !== false;
  root.innerHTML = `<div class="vp">
    <div class="vp-palco">${nome ? `<input class="vp-nome" maxlength="12" placeholder="Il tuo nome" value="${esc(opts.name || '')}" autocomplete="off" autocapitalize="words" spellcheck="false"><button class="vp-dado" aria-label="A caso">🎲</button>` : ''}<button class="btn giallo vp-em"></button></div>
    <div class="vp-facce">${ids.map(id => `<button data-pg="${esc(id)}">${renderBust({ pg: id, skin: id === av.pg ? av.skin : skinDi(id)[0] }, { size: 56, animato: false })}<span class="n">${esc(PG.personaggi[id].nome)}</span></button>`).join('')}</div>
    <div class="vp-skin"></div></div>`;
  const $ = s => root.querySelector(s), palco = creaPalco($('.vp-palco')), input = $('.vp-nome');
  const cambiato = () => opts.onChange?.(av, input?.value.trim());
  const centra = (b, dolce) => b?.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.clientWidth / 2 + b.offsetWidth / 2, behavior: dolce ? 'smooth' : 'auto' });

  function mostra(tutto) {
    const sp = specialeDi(av), P = PG.personaggi[av.pg];
    scelta[av.pg] = av.skin; palco.mostra(av);
    if (!opts.muto) caricaSpeciale(chiaveSkin(av));   // così il primo tocco sull'emote suona subito
    $('.vp-em').innerHTML = `<i>${sp.emoji}</i><span>${esc(sp.nome)}</span>`;
    root.querySelectorAll('[data-pg]').forEach(b => {
      const mia = b.dataset.pg === av.pg; b.classList.toggle('on', mia);
      if (mia) { b.querySelector('.avatar').outerHTML = renderBust(av, { size: 56, animato: false }); if (tutto) centra(b); }
    });
    if (tutto) $('.vp-skin').innerHTML = skinDi(av.pg).map(s => `<button data-skin="${esc(s)}">${renderAvatar({ pg: av.pg, skin: s }, { size: 74, animato: false })}<span>${esc(P.skin[s].nome || s)}</span></button>`).join('');
    root.querySelectorAll('[data-skin]').forEach(b => { const on = b.dataset.skin === av.skin; b.classList.toggle('on', on); if (on) centra(b, !tutto); });
  }
  const metti = (pg, skin) => { const tutto = pg !== av.pg; av = { pg, skin }; sfx.pop(); vibrate(15); mostra(tutto); cambiato(); };
  const gira = d => { const L = skinDi(av.pg); metti(av.pg, L[(L.indexOf(av.skin) + d + L.length) % L.length]); };

  root.firstElementChild.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('.vp-em')) { audio.unlock(); vibrate(30); palco.emote(opts.muto); return opts.onEmote?.(av); }
    if (b.dataset.skin) return metti(av.pg, b.dataset.skin);
    if (b.dataset.pg) return metti(b.dataset.pg, scelta[b.dataset.pg] || skinDi(b.dataset.pg)[0]);
    if (b.matches('.vp-dado')) { const altri = ids.filter(x => x !== av.pg), id = altri[Math.floor(Math.random() * altri.length)] || av.pg, L = skinDi(id); metti(id, L[Math.floor(Math.random() * L.length)]); }
  };
  // col dito a destra e sinistra si cambia skin
  let x0 = null; const p = $('.vp-palco');
  p.onpointerdown = e => { x0 = e.target.closest('button, input') ? null : e.clientX; if (x0 !== null) { input?.blur(); try { p.setPointerCapture(e.pointerId); } catch (_) {} } };
  p.onpointerup = e => { if (x0 !== null && Math.abs(e.clientX - x0) > 35) gira(e.clientX < x0 ? 1 : -1); x0 = null; };
  p.onpointercancel = () => { x0 = null; };
  if (input) { input.oninput = cambiato; input.onkeydown = e => { if (e.key === 'Enter') input.blur(); }; }
  mostra(true);
  return { get avatar() { return av; }, get name() { return input?.value.trim() || ''; }, focus() { input?.focus(); } };
}
