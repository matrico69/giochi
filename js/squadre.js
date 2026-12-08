// ============================================================
//  squadre.js — nomi delle due squadre per i giochi a squadre
//  Di base 🔴 Rossi e 🔵 Blu; il game master può dare nomi propri.
//  I nomi restano salvati sul Mac e valgono per tutti i giochi a squadre.
// ============================================================
export const SQUADRE_BASE = [{ nome: 'Rossi', emoji: '🔴' }, { nome: 'Blu', emoji: '🔵' }];
const CHIAVE = 'caciara-squadre';

export function nomiSquadre(cfgSq) {
  let salvati = null;
  try { salvati = JSON.parse(localStorage.getItem(CHIAVE)); } catch (e) {}
  return [0, 1].map(i => ({ ...SQUADRE_BASE[i], ...(cfgSq?.[i] || {}), ...(salvati?.[i] ? { nome: salvati[i] } : {}) }));
}
export function salvaNomeSquadra(i, nome) {
  let salvati = [null, null];
  try { salvati = JSON.parse(localStorage.getItem(CHIAVE)) || salvati; } catch (e) {}
  salvati[i] = String(nome || '').trim().slice(0, 18) || null;
  localStorage.setItem(CHIAVE, JSON.stringify(salvati));
}
export function nomiBaseSquadre() { localStorage.removeItem(CHIAVE); }
export const haNomiPropri = () => { try { return (JSON.parse(localStorage.getItem(CHIAVE)) || []).some(Boolean); } catch (e) { return false; } };

// controlli per l'iPad (il GM scrive il nome; vuoto = nome base)
export const controlliNomi = SQ => [
  { id: 'nome:0', label: `Nome squadra: ${SQ[0].nome}`, icon: '✏️', style: 'rosa', chiedi: `Nome della squadra ${SQ[0].emoji} (vuoto = ${SQUADRE_BASE[0].nome})`, valore: SQ[0].nome },
  { id: 'nome:1', label: `Nome squadra: ${SQ[1].nome}`, icon: '✏️', style: 'cielo', chiedi: `Nome della squadra ${SQ[1].emoji} (vuoto = ${SQUADRE_BASE[1].nome})`, valore: SQ[1].nome },
  ...(haNomiPropri() ? [{ id: 'nomi-base', label: 'Rimetti Rossi e Blu', icon: '↩️', style: 'panna' }] : []),
];
