// ============================================================
//  risposte.js — la TV decide da sola se la risposta è giusta
//  (niente giudice: così si gioca anche col solo capo lobby).
//  Perdona maiuscole, accenti, articoli e piccoli errori di battitura.
// ============================================================
const ARTICOLI = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'uno', 'una', 'the', 'a', 'e', 'and', 'di', 'del', 'della', 'dei', 'degli', 'delle', 'dell']);

export const pulisci = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ').trim();
// senza articoli (se il titolo è fatto solo di articoli resta com'è)
const essenza = s => { const p = pulisci(s).split(' '); return p.filter(w => !ARTICOLI.has(w)).join(' ') || p.join(' '); };

// quante lettere cambiano tra due parole (le doppie lettere scambiate contano 1)
export function distanza(a, b) {
  const r = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) r[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    r[i][j] = Math.min(r[i - 1][j] + 1, r[i][j - 1] + 1, r[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[i][j] = Math.min(r[i][j], r[i - 2][j - 2] + 1);
  }
  return r[a.length][b.length];
}
const errori = n => n <= 4 ? 0 : n <= 8 ? 1 : 2;   // errori perdonati secondo la lunghezza
const simili = (a, b) => a === b || distanza(a, b) <= errori(b.length);

export function giusta(testo, voce) {
  const t = essenza(testo);
  if (!t) return false;
  const attaccato = t.replace(/ /g, ''), intero = pulisci(testo).replace(/ /g, '');
  for (const nome of [voce.titolo, ...(voce.anche || [])]) {
    const n = essenza(nome), nu = n.replace(/ /g, '');
    if (simili(attaccato, nu) || simili(intero, pulisci(nome).replace(/ /g, ''))) return true;   // anche con gli articoli (E.T., WALL-E)
    // titolo + sottotitolo ("Avatar la via dell'acqua")
    if (nu.length >= 6 && t.startsWith(n + ' ')) return true;
  }
  // modi di dire: bastano le parole importanti
  if (voce.chiavi) {
    const parole = pulisci(testo).split(' ');
    return voce.chiavi.every(k => parole.some(p => p.startsWith(k) || (k.length >= 5 && distanza(p.slice(0, k.length), k) <= 1)));
  }
  return false;
}
