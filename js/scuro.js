// 🔋 Schermo scuro nelle attese (telefono): dopo 20 s su una schermata di sola attesa il telefono diventa quasi nero.
// Torna normale al tocco (che serve solo a riaccendere: non preme niente) o appena arriva qualcosa da fare.
const ATTESA = Number(new URLSearchParams(location.search).get('local') && new URLSearchParams(location.search).get('scuro')) || 20000;
let timer, velo = null, dito = false, attesa = false, ultima = null, ferma = false;

// schermate dove non c'è niente da fare: lobby, 'wait' (phoneWait dei giochi) e l'attesa del Party
const daFare = d => /tocca a te|rispondi|disinneschi tu/i.test(d?.title || '');
export const soloAttesa = m => m.view === 'lobby' || (m.view === 'wait' && !daFare(m.data)) || (m.view === 'game' && m.sub === 'mg-attesa' && !/tira il dado/i.test(m.data?.t || ''));

function arma() { clearTimeout(timer); if (attesa && !velo) timer = setTimeout(scurisci, ATTESA); }
function scurisci() {
  // negozio, sudoku, profilo, vassoi… aperti sopra (o si sta scrivendo): si riprova dopo
  const sotto = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  if (document.hidden || !sotto?.closest('#view, #velo-pausa, #p-main') || document.activeElement?.matches('input, textarea')) return arma();
  velo = document.createElement('div'); velo.id = 'velo-scuro';
  scrivi(); document.body.appendChild(velo);
  const mio = velo, via = () => { dito = false; mio.remove(); if (velo === mio) velo = null; arma(); };
  mio.addEventListener('pointerdown', () => { dito = true; mio.classList.add('acceso'); });
  // resta (invisibile) finché il tocco non è finito del tutto: il click non deve arrivare a un bottone sotto
  for (const t of ['pointerup', 'pointercancel']) mio.addEventListener(t, () => setTimeout(via, 350));
  mio.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
}
// cosa si sta aspettando, scritto piano: si aggiorna senza riaccendere lo schermo
function scrivi() {
  if (!velo) return;
  const t = document.createElement('b'), s = document.createElement('small');
  t.textContent = document.querySelector('#velo-pausa') ? 'Pausa' : document.querySelector('#view h1')?.textContent || '';
  s.textContent = 'Tocca per riaccendere';
  velo.replaceChildren(t, s);
}
export function sveglia() {
  if (velo) { velo.classList.add('acceso'); if (!dito) { velo.remove(); velo = null; } }
  arma();
}
/** a ogni schermata disegnata: se non è un'attesa lo schermo torna subito normale */
export function schermata(m) {
  ultima = m; valuta();
}
/** anche in pausa non c'è niente da fare */
export function pausaScuro(on) { ferma = on; valuta(); }
function valuta() {
  attesa = ferma || (!!ultima && soloAttesa(ultima));
  if (attesa && velo) setTimeout(scrivi, 60); else sveglia();   // 60 ms: prima si disegna la schermata nuova
}
addEventListener('pointerdown', arma, true);
addEventListener('scroll', arma, true);
