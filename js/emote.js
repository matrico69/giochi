// ============================================================
//  emote.js — le reazioni che i giocatori mandano dal telefono
//  Compaiono sulla TV (sull'avatar del giocatore) con un suono.
//  Massimo una ogni 2 secondi a testa: quelle troppo veloci
//  partono appena scadono i 2 secondi (tiene solo l'ultima).
//  Il game master può silenziarle tutte (🔇 Emote).
// ============================================================
export const EMOTE = [
  { id: 'ride', emoji: '😂', label: 'Ahah' },
  { id: 'esulta', emoji: '🎉', label: 'Evvai' },
  { id: 'applausi', emoji: '👏', label: 'Bravo', av: 'esulta' },
  { id: 'sorpreso', emoji: '😮', label: 'Wow' },
  { id: 'balla', emoji: '💃', label: 'Balla' },
  { id: 'triste', emoji: '😢', label: 'Nooo' },
  { id: 'arrabbiato', emoji: '😡', label: 'Grrr' },
  { id: 'fuoco', emoji: '🔥', label: 'Fuoco', av: 'esulta' },
  { id: 'scorreggia', emoji: '💨', label: 'Prrr' },
];
export const ATTESA_EMOTE = 2000;
export const trovaEmote = id => EMOTE.find(e => e.id === id);
