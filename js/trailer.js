// ============================================================
//  trailer.js — "trailer" animato dei giochi per la vetrina della lobby
//  Niente video: scene fatte di emoji, parole e personaggi, tagli veloci, in loop.
//  avviaTrailer(box, { id, icona, colore, nome, cast }) → stop()
//    cast: lista di avatar (i giocatori in lobby o personaggi a caso)
// ============================================================
import { renderAvatar, renderBust } from './avatar.js';

// per ogni gioco: emoji e parole (in MAIUSCOLO) per le scene
const COPIONI = {
  'quiz-lampo': { e: ['⚡', '🧠', '❓', '⏱️', '🏆', '💡'], w: ['4 RISPOSTE', 'PIÙ VELOCE!', 'CHI SA, SA', 'PUNTI LAMPO'] },
  passaparola: { e: ['🎡', '🔤', '⏱️', '✅', '❌', '🅰️'], w: ['DALLA A ALLA Z', 'PASSAPAROLA!', 'CONTRO IL TEMPO', 'UNO CONTRO UNO'] },
  tabu: { e: ['🤐', '🔴', '🔵', '🚫', '📣', '🃏'], w: ['NON DIRLO!', 'BIP!', 'ROSSI VS BLU', 'DESCRIVI'] },
  'cinque-secondi': { e: ['⏱️', '5️⃣', '😱', '💬', '🤯', '⚖️'], w: ['DIMMI 3…', '5 SECONDI', 'PANICO!', 'VALIDA?'] },
  sarabanda: { e: ['🎵', '🎤', '🎶', '📻', '🎸', '🙋'], w: ['INDOVINA LA CANZONE', 'PRENOTA!', 'CANTA!', 'CHI LA SA?'] },
  'family-feud': { e: ['👨‍👩‍👧‍👦', '📋', '❌', '💰', '🔴', '🔵'], w: ['SONDAGGIO', 'STEAL!', 'TRE ERRORI', 'LA PIÙ DETTA'] },
  impostore: { e: ['🕵️', '🤫', '🃏', '🗳️', '😇', '😈'], w: ['CHI BLUFFA?', 'UNA PAROLA', 'VOTA!', 'SMASCHERATO'] },
  'caso-chiuso': { e: ['🔍', '🕵️', '📂', '🧩', '⚖️', '👣'], w: ['CHI È STATO?', 'INDIZI SEGRETI', 'TUTTI INSIEME', 'CASO CHIUSO'] },
  bomba: { e: ['💣', '✂️', '⏱️', '📖', '💥', '😰'], w: ['TAGLIA IL FILO', 'QUALE?!', '3 ERRORI = BOOM', 'DISINNESCATA'] },
  fuga: { e: ['🚀', '🪐', '☄️', '🧑‍🚀', '🛸', '💥', '🔧', '📺'], w: ['URLATE!', 'ACCENDI IL FLUSSOMETRO', 'SCUOTETE!', 'NON È MIO!', 'IN SALVO'] },
  montagna: { e: ['🏔️', '🔥', '🍖', '🌨️', '🕵️', '🚁'], w: ['7 GIORNI', 'VOTATE!', 'CHI È IL TRADITORE?', 'SALVI'] },
  prezzo: { e: ['💸', '🛒', '🏷️', '🤑', '🎯', '📦'], w: ['QUANTO COSTA?', 'NON SFORARE', 'PREZZO ESATTO', 'AFFARE!'] },
  tram: { e: ['🚋', '😇', '😈', '💀', '🕹️', '💥'], w: ['CHI INVESTI?', 'TIRA LA LEVA', 'INNOCENTI', 'CATTIVI'] },
  mimo: { e: ['🎭', '🤐', '🤫', '🙊', '🕺', '⏱️'], w: ['NON SI PARLA', 'MIMA!', 'INDOVINATE!', 'VACANZE DI NATALE 2000'] },
  onda: { e: ['📡', '🎯', '🌡️', '🔮', '🤔', '🎚️'], w: ['UN INDIZIO', 'GIRA LA LANCETTA', 'FREDDO ↔ CALDO', 'CENTRO!'] },
  colore: { e: ['🎨', '👀', '🌈', '🍆', '📍', '🎯'], w: ['480 COLORI', 'UNA PAROLA', 'DUE PAROLE', 'PRESO IN PIENO!'] },
  spie: { e: ['🕵️', '🗺️', '💀', '🔴', '🔵', '🤫'], w: ['UNA PAROLA', 'UN NUMERO', 'NON L\'ASSASSINO!', 'TROVA I TUOI AGENTI'] },
  pavimento: { e: ['🟦', '📸', '⏱️', '⚔️', '🏆', '🗺️'], w: ['SCEGLI IL RIVALE', 'COSA VEDI?', 'PASSO!', 'IL PAVIMENTO È MIO'] },
  emoji: { e: ['🎬', '🤔', '🦖', '🍿', '⚔️', '🤩'], w: ['TRE EMOJI', 'CHE FILM È?', '2X', 'ATTACCA!'] },
  stage: { e: ['🎙️', '🏧', '📰', '🔟', '🏆', '❓'], w: ['PRESENTA FABIO', 'SETTE STAGE', 'DINNE 10', 'ZONA MASTROMAT'] },
  'indovina-chi': { e: ['🤔', '❓', '🙈', '📱', '🦁', '🍕'], w: ['CHI SONO?', 'SÌ O NO?', 'IN FRONTE', 'INDOVINA!'] },
  buzzer: { e: ['🔔', '⚡', '👆', '🎤', '🥇', '⏱️'], w: ['PREMI!', 'PRIMO!', 'TROPPO TARDI', 'INVENTA TU'] },
  meme: { e: ['🖼️', '😂', '🃏', '🏆', '🤣', '📸'], w: ['CHE MEME?', 'LA DIDASCALIA GIUSTA', 'VOTA!', 'RIDI'] },
  party: { e: ['🎲', '🗺️', '🎈', '🐊', '🏆', '🍳', '🎣', '🏇'], w: ['TIRA IL DADO', 'MINIGIOCHI A RAFFICA', 'SCUOTI!', 'PRIMO AL TRAGUARDO'] },
  'dj-guerra': { e: ['🎧', '🎵', '🗳️', '🔥', '💿', '🕺'], w: ['SCEGLI LA HIT', 'CATEGORIE ASSURDE', 'ASCOLTA', 'VOTA LA MIGLIORE'] },
};
const EMOTE = ['esulta', 'balla', 'ride', 'saluta', 'sorpreso', 'corre'];

const caso = a => a[Math.floor(Math.random() * a.length)];
const mescola = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

// le scene: ognuna ritorna l'HTML di un "inquadratura"
const SCENE = {
  zoom: c => `<div class="tr-sc tr-zoom"><div class="tr-raggi"></div><span>${caso(c.e)}</span></div>`,
  parola: c => `<div class="tr-sc tr-parola"><div class="tr-banda"><b>${c.parola()}</b></div></div>`,
  cast: c => {
    const n = Math.min(4, Math.max(2, c.cast.length));
    const chi = mescola(c.cast).slice(0, n);
    return `<div class="tr-sc tr-cast">${chi.map((av, i) => `<div class="tr-pg" style="--i:${i};--n:${chi.length};--da:${i % 2 ? 1 : -1}">${renderAvatar(av, { size: 260, emote: caso(EMOTE) })}</div>`).join('')}</div>`;
  },
  pioggia: c => `<div class="tr-sc tr-pioggia">${Array.from({ length: 22 }, (_, i) => `<span style="--x:${Math.round(Math.random() * 100)}%;--r:${Math.round(Math.random() * 60 - 30)}deg;--t:${(Math.random() * .35).toFixed(2)}s;--s:${(0.6 + Math.random() * 1.2).toFixed(2)}">${caso(c.e)}</span>`).join('')}</div>`,
  split: c => { const [a, b] = mescola(c.e); return `<div class="tr-sc tr-split"><div class="tr-meta a"><span>${a}</span></div><div class="tr-meta b"><span>${b}</span></div><i class="tr-vs">VS</i></div>`; },
  griglia: c => `<div class="tr-sc tr-griglia">${mescola([...c.e, ...c.e]).slice(0, 8).map((e, i) => `<span style="--i:${i}">${e}</span>`).join('')}</div>`,
  ritratto: c => `<div class="tr-sc tr-ritratto"><div class="tr-busto">${c.cast.length ? renderBust(caso(c.cast), { size: 300, emote: caso(EMOTE) }) : `<span>${caso(c.e)}</span>`}</div><b>${c.parola()}</b></div>`,
  titolo: c => `<div class="tr-sc tr-titolo"><span>${c.icona}</span><b>${c.nome}</b></div>`,
};
// ordine dei tagli: veloce, vario, ogni tanto il titolo
const SCALETTA = ['zoom', 'parola', 'cast', 'pioggia', 'parola', 'split', 'griglia', 'ritratto', 'zoom', 'parola', 'cast', 'titolo'];

export function avviaTrailer(box, { id, icona = '🎲', colore = '#B98BFF', nome = '', cast = [] } = {}) {
  const cop = COPIONI[id] || { e: [icona, '🎉', '🏆', '😂'], w: [String(nome).toUpperCase(), 'SI GIOCA!'] };
  let w = 0;
  const c = { e: cop.e.includes(icona) ? cop.e : [icona, ...cop.e], cast, icona, nome: String(nome).toUpperCase(), parola: () => cop.w[w++ % cop.w.length] };
  box.classList.add('trailer');
  box.style.setProperty('--tc', colore);
  let i = 0, t = null, vivo = true;
  const taglio = () => {
    if (!vivo) return;
    const tipo = SCALETTA[i++ % SCALETTA.length];
    const durata = tipo === 'titolo' ? 1500 : tipo === 'cast' || tipo === 'ritratto' ? 1100 : 820 + Math.round(Math.random() * 180);
    box.innerHTML = SCENE[tipo](c) + (Math.random() < .45 ? '<div class="tr-flash"></div>' : '');
    box.firstElementChild.style.setProperty('--d', durata + 'ms');
    t = setTimeout(taglio, durata);
  };
  taglio();
  return () => { vivo = false; clearTimeout(t); box.innerHTML = ''; };
}
