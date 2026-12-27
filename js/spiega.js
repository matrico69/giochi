// ============================================================
//  spiega.js — 📺 "Spiega il gioco": le schermate VERE di un gioco sulla TV, una dopo l'altra,
//  mentre il capo lobby (o il game master) lo spiega a voce e va avanti e indietro.
//  SPIEGA = quali momenti di js/momenti.js si fanno vedere, in ordine: [nome del momento, titolo sulla TV, telefono]
//   telefono: niente = si prende da solo quello con qualcosa da toccare · selettore = quello che ce l'ha · 0 = solo la TV
//  Le schermate sono copie della pagina (non foto): stanno in spiega/<gioco>.json e si rifanno con
//  node tools/spiega.mjs [gioco]. Mai mettere soluzioni vere che poi escono in partita (casi, ecc.).
// ============================================================
import { proietta } from './proietta.js';

export const SPIEGA = {
  'quiz-lampo': [['Domanda', 'La domanda'], ['Risposta svelata', 'La risposta', 0], ['Classifica a metà', 'La classifica', 0]],
  passaparola: [['Categorie', 'Le categorie', 0], ['La ruota', 'La ruota'], ['Lettera giusta', 'Giusta', 0], ['Lettera sbagliata', 'Sbagliata', 0], ['Fine del turno', 'Tocca all\'altro', 0], ['Fine della sfida', 'Chi vince', 0]],
  tabu: [['Squadre', 'Le squadre'], ['Pronti al via', 'Chi descrive'], ['La carta', 'La carta'], ['BIP! Si vota', 'BIP! Si vota'], ['Risultato finale', 'Chi vince', 0]],
  'cinque-secondi': [['Chi tocca?', 'Chi tocca?', 0], ['I 5 secondi', 'I 5 secondi', 0], ['Si vota', 'Si vota'], ['Valida', 'Valida', 0], ['Bocciata', 'Bocciata', 0]],
  sarabanda: [['Suona la canzone', 'Suona la canzone'], ['Prenotato!', 'Prenotato!'], ['Indovinata', 'Indovinata', 0], ['1 contro 1: la sfida', 'Uno contro uno'], ['1 contro 1: chi vince', 'Chi vince', 0]],
  'family-feud': [['Squadre', 'Le squadre'], ['Faccia a faccia', 'Faccia a faccia'], ['Si gioca', 'Si gioca', 0], ['Risposta scoperta', 'Risposta scoperta', 0], ['Errore', 'Errore', 0], ['Steal', 'Steal', 0], ['Round vinto', 'Round vinto', 0]],
  impostore: [['Le carte segrete', 'Le carte segrete', '.imp-card'], ['Il giro', 'Il giro'], ['Discussione', 'Si discute', 0], ['Votazione', 'Si vota'], ['Svelato', 'Chi era', 0], ['Ultima possibilità', 'L\'ultima possibilità', 0], ['Vince l\'impostore', 'Vince l\'impostore', 0]],
  'indovina-chi': [['Chi riceve cosa', 'Chi riceve cosa', 0], ['Si gioca', 'Si gioca', '.icp-fronte'], ['Uno ha indovinato', 'Indovinato', 0], ['Svelati tutti', 'Svelati tutti', 0]],
  meme: [['Il meme del round', 'Il meme'], ['Si sceglie la didascalia', 'Si sceglie la didascalia'], ['Chi vince il round', 'Chi vince', 0]],
  party: [['Si tirano i dadi', 'Si tirano i dadi'], ['Una pedina si muove', 'Il tabellone', 0], ['Regalo', 'Le sorprese', 0], ['Duello', 'I duelli'], ['Spiegazione', 'Il minigioco', 0], ['Palloncino in corso', 'Si gioca col telefono'], ['Autoscontri in corso', 'Si guida col dito', '.ptp-joy'], ['Risultati del minigioco', 'Chi vince', 0], ['Qualcuno arriva al traguardo', 'Il traguardo', 0]],
  'dj-guerra': [['Si cerca la canzone', 'Si cerca la canzone'], ['Si ascolta', 'Si ascolta', 0], ['Si vota', 'Si vota'], ['Chi ha vinto', 'Chi ha vinto', 0]],
  'caso-chiuso': [['Il dossier', 'Il dossier'], ['Le indagini', 'Le indagini'], ['Un indizio', 'Un indizio'], ['L\'accusa', 'L\'accusa']],
  bomba: [['La bomba', 'La bomba'], ['Un errore', 'Un errore'], ['Disinnescata', 'Disinnescata', 0], ['Esplosa', 'Esplosa', 0]],
  fuga: [['Decollo', 'Il decollo', 0], ['Asteroidi', 'Gli asteroidi'], ['Pirati', 'I pirati'], ['Allarme', 'L\'allarme'], ['Salvi!', 'Salvi!', 0], ['Schianto', 'Lo schianto', 0]],
  montagna: [['I ruoli', 'I ruoli'], ['Si vota cosa fare', 'Il giorno', 0], ['Come è andata', 'Com\'è andata', 0], ['La notte', 'La notte', 0], ['Il mattino', 'Il mattino', 0], ['Chi è il traditore?', 'Chi è il traditore?'], ['Traditore svelato', 'Traditore svelato', 0]],
  prezzo: [['Il prodotto', 'Il prodotto'], ['Il prezzo vero', 'Il prezzo vero', 0]],
  pavimento: [['La mappa', 'La mappa', 0], ['Il duello', 'Il duello'], ['Tempo scaduto', 'Tempo scaduto', 0], ['Territorio conquistato', 'Territorio conquistato', 0]],
  spie: [['Squadre', 'Le squadre'], ['Il capitano pensa', 'Il capitano'], ['Si cercano gli agenti', 'Si cercano gli agenti'], ['Fine del turno', 'Fine del turno', 0], ['L\'assassino', 'L\'assassino', 0], ['Partita vinta', 'Chi vince', 0]],
  onda: [['Il sensitivo pensa', 'Il sensitivo'], ['Si punta', 'Si punta'], ['Svelato', 'Svelato', 0]],
  colore: [['Si ascolta l\'indizio', 'L\'indizio'], ['Si sceglie la casella', 'Si sceglie la casella'], ['I segnalini', 'I segnalini', 0], ['Svelato', 'Svelato', 0]],
  mimo: [['Tutti scrivono', 'Tutti scrivono'], ['Si mima', 'Si mima'], ['Indovinata', 'Indovinata', 0], ['Non indovinata', 'Non indovinata', 0]],
  tram: [['Si scelgono le carte', 'Si scelgono le carte'], ['L\'arringa', 'L\'arringa', 0], ['Il giudice decide', 'Il giudice decide'], ['Il tram investe', 'Il tram investe', 0], ['Il giornale', 'Il giornale', 0]],
  emoji: [['Tocca a…', 'Tocca a uno', 0], ['Tutte le emoji scoperte', 'Le emoji scoperte', 0], ['Indovinata', 'Indovinata', 0]],
  stage: [['Tabellone', 'Il tabellone', 0], ['Domande secche', 'Domande secche', 0], ['Indizi', 'Indizi', 0], ['Dinne 10', 'Dinne 10', 0], ['Completa', 'Completa', 0], ['Foto', 'Le foto', 0], ['Articolo', 'L\'articolo', 0], ['Zona Mastromat', 'Zona Mastromat', 0], ['Finale: entrano tutti', 'La finale', 0], ['Finale: domande scritte', 'Finale: si scrive']],
};

// ---------- sulla TV ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const caricate = new Map();
/** le schermate di un gioco: [{ e, t, tv, tel }] */
export async function schermateDi(id) {
  if (!caricate.has(id)) {
    const r = await fetch(`spiega/${id}.json`); if (!r.ok) throw new Error(`spiega/${id}.json: ${r.status}`);
    caricate.set(id, await r.json());
  }
  return caricate.get(id);
}
export const htmlSpiega = (g, l) => `<div class="spg" style="--gc:${esc(g.colore || '#B98BFF')}">
    <header><i>${g.icona || '🎲'}</i><div><small>${esc(g.nome)}</small><h2></h2></div></header>
    <div class="spg-palco"></div>
    <footer>${l.map(() => '<b></b>').join('')}</footer></div>`;
/** comanda le schermate dentro `box` (l'HTML di htmlSpiega): ritorna mostra(i). Le vicine si preparano prima, così il cambio è immediato */
export function palcoSpiega(box, l) {
  const palco = box.querySelector('.spg-palco'), fatte = new Map();
  const prepara = i => {
    if (!l[i] || fatte.has(i)) return;
    const d = document.createElement('div'); d.className = 'spg-s' + (l[i].tel ? ' due' : '');
    for (const k of ['tv', 'tel']) if (l[i][k]) {
      const c = document.createElement('div'), f = document.createElement('iframe'); c.className = 'spg-' + k;
      f.setAttribute('sandbox', 'allow-same-origin'); f.tabIndex = -1;   // sono copie ferme: niente codice dentro
      proietta(f, l[i][k], { viva: true, pronto: () => c.classList.add('ok') }); c.append(f); d.append(c);
    }
    fatte.set(i, d); palco.append(d);
  };
  return i => {
    prepara(i);
    for (const [k, d] of fatte) { d.classList.toggle('ora', k === i); d.classList.toggle('prima', k < i); }
    box.querySelector('h2').textContent = l[i].t;
    box.querySelectorAll('footer b').forEach((b, k) => b.classList.toggle('on', k === i));
    setTimeout(() => { if (!palco.isConnected || !fatte.get(i)?.classList.contains('ora')) return; prepara(i + 1); prepara(i - 1); for (const [k, d] of fatte) if (Math.abs(k - i) > 1) { d.remove(); fatte.delete(k); } }, 450);
  };
}
