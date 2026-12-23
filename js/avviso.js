// ============================================================
//  avviso.js — "✨ È uscito un aggiornamento": controlla ogni tanto se
//  sul sito c'è una versione più nuova di quella aperta (js/versione.js)
//  e mostra una pillola da toccare. Non ricarica MAI da solo.
//    libero()   → true quando si può mostrare (fuori dalle partite)
//    aggiorna() → cosa fare al tocco
// ============================================================
import { V } from './versione.js';
import { el, esc } from './ui.js';

const OGNI = 30000;
const FILE = new URL('./versione.js', import.meta.url).href;

export function avvisaAggiornamenti({ libero = () => true, aggiorna }) {
  if (window.parent !== window) return;   // laboratorio e collaudo: niente avvisi
  try { performance.setResourceTimingBufferSize(5000); } catch (e) {}   // i controlli non devono riempire l'elenco usato da aggiornaRisorse()
  let nuova = null, chiusa = 0, box = null, ultimo = 0;

  async function controlla() {
    if (document.hidden || Date.now() - ultimo < 5000) return;
    ultimo = Date.now();
    try {
      const r = await fetch(FILE, { cache: 'no-store' });
      if (!r.ok) return;
      const t = await r.text();
      const v = Number(t.match(/\bV = (\d+)/)?.[1]);
      const cosa = (t.match(/\bCOSA = '((?:\\.|[^'\\])*)'/)?.[1] || '').replace(/\\(.)/g, '$1');
      if (v > V) nuova = { v, cosa };
    } catch (e) {}   // senza rete: si riprova al prossimo giro
    disegna();
  }

  function disegna() {
    const vedi = nuova && nuova.v > chiusa && libero();
    if (box && (!vedi || box.dataset.v !== String(nuova.v))) { box.remove(); box = null; }
    if (!vedi || box) return;
    box = el(`<div class="avviso-agg" data-v="${nuova.v}" role="status">
      <button class="aa-vai"><b>✨ Aggiornamento pronto</b>${nuova.cosa ? `<span>${esc(nuova.cosa)}</span>` : ''}<em>Tocca per aggiornare</em></button>
      <button class="aa-no" aria-label="Più tardi">✕</button>
    </div>`);
    // la TV reagisce ai tocchi ovunque (titolo): qui il tocco resta nell'avviso
    for (const t of ['pointerdown', 'click']) box.addEventListener(t, e => e.stopPropagation());
    box.querySelector('.aa-vai').onclick = () => { chiusa = nuova.v; box.remove(); box = null; aggiorna(); };
    box.querySelector('.aa-no').onclick = () => { chiusa = nuova.v; box.remove(); box = null; };
    document.body.appendChild(box);
  }

  setInterval(controlla, OGNI);
  setInterval(disegna, 1000);              // finita la partita compare, se ne parte una sparisce
  document.addEventListener('visibilitychange', controlla);
  setTimeout(controlla, 4000);
}
