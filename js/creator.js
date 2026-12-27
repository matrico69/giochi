// ============================================================
//  creator.js — scelta dell'avatar (telefono e TV)
//  Solo "Personaggi" (disegni in /personaggi, con skin). I mostriciattoli SVG sono stati tolti
//  (dicembre 2026): l'editor resta solo come riserva se non ci fosse nessun personaggio.
// ============================================================
import { elencoSkin, renderAvatar, renderBust, randomAvatar, OPZIONI, COLORI, PG, haPersonaggi, normalizzaAvatar } from './avatar.js';
import { el, esc, sfx, vibrate } from './ui.js';

const TABS = [
  ['specie', 'Chi sei'],
  ['colore', 'Colore'],
  ['occhi', 'Occhi'],
  ['bocca', 'Bocca'],
  ['accessorio', 'Extra'],
];

/**
 * opts: { avatar, name, onChange(avatar, name) }
 * ritorna { get avatar, get name, focus() }
 */
export function mountCreator(root, opts = {}) {
  const conPg = haPersonaggi();
  let av = opts.avatar && (opts.avatar.pg ? PG.personaggi[opts.avatar.pg] : !conPg) ? { ...opts.avatar } : null;
  if (!av) av = conPg ? (opts.avatar ? normalizzaAvatar(opts.avatar) : primoPg()) : randomAvatar();
  let modo = conPg ? 'pg' : 'mostro';
  let mostro = av.pg ? randomAvatar() : { ...av };
  let tab = 'specie';

  root.innerHTML = `
    <div class="creator">
      <div class="cr-preview"><div class="cr-av"></div><button class="cr-dice btn round panna" title="A caso">🎲</button></div>
      <input class="cr-name" maxlength="12" placeholder="Il tuo nome" value="${esc(opts.name || '')}" autocomplete="off" autocapitalize="words" spellcheck="false">
      <div class="cr-body"></div>
    </div>`;
  const prev = root.querySelector('.cr-av');
  const body = root.querySelector('.cr-body');
  const input = root.querySelector('.cr-name');

  const changed = () => opts.onChange && opts.onChange(av, input.value.trim());
  const drawPreview = bump => {
    prev.innerHTML = renderAvatar(av, { size: 150, emote: bump ? 'esulta' : undefined });
    if (bump) { prev.classList.remove('pop-in'); void prev.offsetWidth; prev.classList.add('pop-in'); clearTimeout(prev._t); prev._t = setTimeout(() => { prev.innerHTML = renderAvatar(av, { size: 150 }); }, 1300); }
  };
  const set = (nuovo, bump = true) => { av = nuovo; if (!av.pg) mostro = { ...av }; sfx.pop(); vibrate(15); drawPreview(bump); draw(); changed(); };

  function draw() {
    root.querySelectorAll('.cr-mode button').forEach(b => b.classList.toggle('on', b.dataset.m === modo));
    if (modo === 'pg') drawPg(); else drawMostro();
  }

  // ---------- personaggi disegnati ----------
  // skin scelta per ogni personaggio: la sua miniatura in "Personaggio" mostra quella
  const skinDi = {};
  const skinPer = id => { const sk = PG.personaggi[id]?.skin || {}; return skinDi[id] in sk ? skinDi[id] : (av.pg === id && av.skin in sk ? av.skin : elencoSkin(id)[0]); };
  function drawPg() {
    const pers = PG.personaggi;
    if (av.pg) skinDi[av.pg] = av.skin;
    const curPg = av.pg && pers[av.pg] ? av.pg : Object.keys(pers)[0];
    body.innerHTML = `
      <div class="cr-label">Personaggio</div>
      <div class="cr-grid pg">${Object.entries(pers).map(([id, p]) => `<button class="cr-opt ${id === av.pg ? 'on' : ''}" data-pg="${esc(id)}">${renderBust({ pg: id, skin: skinPer(id) }, { size: 64, animato: false })}<span>${esc(p.nome)}</span></button>`).join('')}</div>
      <div class="cr-label">Skin di ${esc(pers[curPg].nome)}</div>
      <div class="cr-grid skin">${elencoSkin(curPg).map(sid => [sid, pers[curPg].skin[sid]]).map(([sid, s]) => `<button class="cr-opt ${av.pg === curPg && av.skin === sid ? 'on' : ''}" data-skin="${esc(sid)}">${renderAvatar({ pg: curPg, skin: sid }, { size: 84, animato: false })}<span>${esc(s.nome)}</span></button>`).join('')}</div>`;
    body.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => set({ pg: b.dataset.pg, skin: skinPer(b.dataset.pg) }));
    body.querySelectorAll('[data-skin]').forEach(b => b.onclick = () => { skinDi[curPg] = b.dataset.skin; set({ pg: curPg, skin: b.dataset.skin }); });
  }

  // ---------- mostrino ----------
  function drawMostro() {
    body.innerHTML = `<div class="cr-tabs">${TABS.map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div><div class="cr-grid"></div>`;
    body.querySelectorAll('.cr-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; sfx.click(); drawMostro(); });
    const grid = body.querySelector('.cr-grid');
    const base = av.pg ? mostro : av;
    const options = tab === 'colore' ? Object.keys(COLORI) : Object.keys(OPZIONI[tab]);
    for (const k of options) {
      const sample = { ...base, [tab]: k };
      const label = tab === 'colore' ? '' : OPZIONI[tab][k];
      const b = el(`<button class="cr-opt ${!av.pg && av[tab] === k ? 'on' : ''}">
        ${tab === 'colore' ? `<span class="cr-swatch" style="background:${COLORI[k]}"></span>` : renderAvatar(sample, { size: 64, animato: false })}
        ${label ? `<span>${esc(label)}</span>` : ''}</button>`);
      b.onclick = () => set(sample);
      grid.appendChild(b);
    }
  }

  root.querySelectorAll('.cr-mode button').forEach(b => b.onclick = () => {
    modo = b.dataset.m; sfx.click();
    if (modo === 'mostro' && av.pg) set({ ...mostro }, false);
    else if (modo === 'pg' && !av.pg) set(primoPg(), false);
    else draw();
  });
  root.querySelector('.cr-dice').onclick = () => {
    if (modo === 'pg') {
      const ids = Object.keys(PG.personaggi), id = ids[Math.floor(Math.random() * ids.length)];
      const sk = Object.keys(PG.personaggi[id].skin);
      set({ pg: id, skin: sk[Math.floor(Math.random() * sk.length)] });
    } else set(randomAvatar());
  };
  input.oninput = changed;

  drawPreview(); draw();
  return { get avatar() { return av; }, get name() { return input.value.trim(); }, focus() { input.focus(); } };
}

function primoPg() {
  const id = Object.keys(PG.personaggi)[0];
  return { pg: id, skin: elencoSkin(id)[0] };
}
