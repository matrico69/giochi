// ============================================================
//  mazzo.js — RIGIOCABILITÀ (17/12/2026, richiesta di Marco)
//  La TV si ricorda (localStorage 'caciara-visti', per gioco) cosa è già uscito nelle
//  serate passate: domande, parole, carte, eventi. Quando si mescola escono PRIMA le cose
//  mai viste, poi quelle viste da più tempo. Così si rigioca senza ritrovare sempre le stesse.
// ============================================================
const K = 'caciara-visti';
const MAX = 4000;                               // ricordi per gioco
let cache = null;
const leggi = () => { if (cache) return cache; try { cache = JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { cache = {}; } return cache; };
let salvaT = null;
const salva = () => { clearTimeout(salvaT); salvaT = setTimeout(() => { try { localStorage.setItem(K, JSON.stringify(cache)); } catch (e) {} }, 400); };

export const chiaveDi = x => String(typeof x === 'string' ? x
  : x?.domanda ?? x?.parola ?? x?.testo ?? x?.titolo ?? x?.nome ?? x?.w ?? JSON.stringify(x)).slice(0, 90).toLowerCase();

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// lista mescolata: prima le mai viste (a caso), poi le viste dalla più vecchia alla più recente
export function mescolaNuovi(gioco, lista, chiave = chiaveDi) {
  const v = leggi()[gioco] || {};
  const mix = shuffle(lista);
  const nuove = mix.filter(x => !v[chiave(x)]);
  const vecchie = mix.filter(x => v[chiave(x)]).sort((a, b) => v[chiave(a)] - v[chiave(b)]);
  return [...nuove, ...vecchie];
}
export function giaVisto(gioco, x, chiave = chiaveDi) { return !!(leggi()[gioco] || {})[chiave(x)]; }
export function visto(gioco, x, chiave = chiaveDi) {
  const t = leggi(); const v = (t[gioco] ||= {});
  v[chiave(x)] = Date.now();
  const k = Object.keys(v);
  if (k.length > MAX) k.sort((a, b) => v[a] - v[b]).slice(0, k.length - MAX).forEach(z => delete v[z]);
  salva();
}
// pescatore: pesca() dà la prossima carta (segnandola come vista); finito il mazzo rimescola
export function pescatore(gioco, lista, chiave = chiaveDi) {
  let m = mescolaNuovi(gioco, lista, chiave), i = 0;
  const pesca = () => { if (i >= m.length) { m = mescolaNuovi(gioco, lista, chiave); i = 0; } const x = m[i++]; visto(gioco, x, chiave); return x; };
  pesca.sbircia = () => m[i] ?? m[0];
  pesca.salta = () => { i++; if (i >= m.length) { m = mescolaNuovi(gioco, lista, chiave); i = 0; } };
  return pesca;
}
// quante cose di un gioco non sono ancora mai uscite (per mostrarlo nelle impostazioni)
export function nuoveRimaste(gioco, lista, chiave = chiaveDi) { const v = leggi()[gioco] || {}; return lista.filter(x => !v[chiave(x)]).length; }
