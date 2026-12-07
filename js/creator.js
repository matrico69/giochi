// ============================================================
//  creator.js — editor dell'avatar (usato su telefono e su TV)
// ============================================================
import { renderAvatar, randomAvatar, OPZIONI, COLORI } from './avatar.js';
import { el, esc, sfx, vibrate } from './ui.js';

const TABS = [
  ['specie', 'Chi sei'],
  ['colore', 'Colore'],
  ['occhi', 'Occhi'],
  ['bocca', 'Bocca'],
  ['accessorio', 'Extra'],
];

/**
 * Monta l'editor dentro `root`.
 * opts: { avatar, name, onChange(avatar, name), compact }
 * ritorna { get avatar, get name }
 */
export function mountCreator(root, opts = {}) {
  let av = { ...randomAvatar(), ...(opts.avatar || {}) };
  let name = opts.name || '';
  let tab = 'specie';

  root.innerHTML = `
    <div class="creator">
      <div class="cr-preview">
        <div class="cr-av"></div>
        <button class="cr-dice btn round panna" title="A caso">🎲</button>
      </div>
      <input class="cr-name" maxlength="12" placeholder="Il tuo nome" value="${esc(name)}" autocomplete="off" autocapitalize="words" spellcheck="false">
      <div class="cr-tabs">${TABS.map(([k, l]) => `<button data-tab="${k}">${l}</button>`).join('')}</div>
      <div class="cr-grid"></div>
    </div>`;
  const prev = root.querySelector('.cr-av');
  const grid = root.querySelector('.cr-grid');
  const input = root.querySelector('.cr-name');

  const changed = () => opts.onChange && opts.onChange(av, name);
  const drawPreview = (bump) => {
    prev.innerHTML = renderAvatar(av, { size: 150 });
    if (bump) { prev.classList.remove('pop-in'); void prev.offsetWidth; prev.classList.add('pop-in'); }
  };
  const drawGrid = () => {
    root.querySelectorAll('.cr-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    const options = tab === 'colore' ? Object.keys(COLORI) : Object.keys(OPZIONI[tab]);
    grid.innerHTML = '';
    for (const k of options) {
      const sample = { ...av, [tab]: k };
      const label = tab === 'colore' ? '' : OPZIONI[tab][k];
      const b = el(`<button class="cr-opt ${av[tab] === k ? 'on' : ''}">
        ${tab === 'colore' ? `<span class="cr-swatch" style="background:${COLORI[k]}"></span>` : renderAvatar(sample, { size: 64, animato: false })}
        ${label ? `<span>${esc(label)}</span>` : ''}</button>`);
      b.onclick = () => { av = sample; sfx.pop(); vibrate(15); drawPreview(true); drawGrid(); changed(); };
      grid.appendChild(b);
    }
  };

  root.querySelectorAll('.cr-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; sfx.click(); drawGrid(); });
  root.querySelector('.cr-dice').onclick = () => { av = randomAvatar(); sfx.pop(); vibrate(20); drawPreview(true); drawGrid(); changed(); };
  input.oninput = () => { name = input.value.trim(); changed(); };

  drawPreview(); drawGrid();
  return { get avatar() { return av; }, get name() { return input.value.trim(); }, focus() { input.focus(); } };
}
