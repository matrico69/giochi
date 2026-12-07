// ============================================================
//  emote.js — le reazioni che i giocatori mandano dal telefono
//  Compaiono sulla TV (sull'avatar del giocatore) con un suono.
//  Massimo una ogni 2 secondi a testa: quelle troppo veloci
//  partono appena scadono i 2 secondi (tiene solo l'ultima).
//  Il game master può silenziarle tutte (🔇 Emote).
// ============================================================
import { pgSkin } from './avatar.js';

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

// ============================================================
//  EMOTE SPECIALE: una per ogni skin (e per ogni specie di mostrino).
//  Sulla TV il personaggio compare in grande con suono e pioggia di emoji.
//  Si personalizza in personaggi/regolazioni.json, per esempio:
//    "marco__re": { "skin": "Il Re", "speciale": "corona" }
//  oppure tutta su misura:
//    "marco__re": { "speciale": { "nome": "Inchino reale", "emoji": "👑",
//                   "suono": "fanfara", "anim": "gloria", "pioggia": "✨" } }
//  suoni: fanfara magia cuore razzo disco boom fantasma ninja cassa mandolino bolla galoppo
//  animazioni: gloria gira batti decolla disco esplodi svanisci ninja gonfia galoppo
// ============================================================
export const SPECIALI = {
  corona:   { nome: 'Momento reale', emoji: '👑', suono: 'fanfara', anim: 'gloria', pioggia: '✨' },
  magia:    { nome: 'Abracadabra', emoji: '🪄', suono: 'magia', anim: 'gira', pioggia: '✨' },
  cuori:    { nome: 'Cuoricini', emoji: '💖', suono: 'cuore', anim: 'batti', pioggia: '💖' },
  razzo:    { nome: 'Decollo!', emoji: '🚀', suono: 'razzo', anim: 'decolla', pioggia: '⭐' },
  disco:    { nome: 'Febbre del sabato sera', emoji: '🪩', suono: 'disco', anim: 'disco', pioggia: '🎶' },
  kaboom:   { nome: 'Kaboom', emoji: '💥', suono: 'boom', anim: 'esplodi', pioggia: '💥' },
  fantasma: { nome: 'Buuuh!', emoji: '👻', suono: 'fantasma', anim: 'svanisci', pioggia: '👻' },
  ninja:    { nome: 'Mossa ninja', emoji: '🥷', suono: 'ninja', anim: 'ninja', pioggia: '💨' },
  soldi:    { nome: 'Pioggia di soldi', emoji: '💸', suono: 'cassa', anim: 'gloria', pioggia: '💸' },
  pizza:    { nome: 'Mamma mia!', emoji: '🤌', suono: 'mandolino', anim: 'batti', pioggia: '🍕' },
  bolla:    { nome: 'Bolla gigante', emoji: '🫧', suono: 'bolla', anim: 'gonfia', pioggia: '🫧' },
  cowboy:   { nome: 'Yeehaw!', emoji: '🤠', suono: 'galoppo', anim: 'galoppo', pioggia: '🐎' },
  slay:     { nome: 'Slay', emoji: '💅', suono: 'disco', anim: 'disco', pioggia: '✨' },
};
export const SUONI_SPECIALI = ['fanfara', 'magia', 'cuore', 'razzo', 'disco', 'boom', 'fantasma', 'ninja', 'cassa', 'mandolino', 'bolla', 'galoppo'];
export const ANIM_SPECIALI = ['gloria', 'gira', 'batti', 'decolla', 'disco', 'esplodi', 'svanisci', 'ninja', 'gonfia', 'galoppo'];

const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** L'emote speciale di un avatar: quella scelta per la skin, altrimenti una fissa "a sorte". */
export function specialeDi(av = {}) {
  let sp = null, chiave;
  if (av.pg) { const s = pgSkin(av); chiave = `${av.pg}__${av.skin}`; sp = s?.speciale; }
  else chiave = 'mostro-' + (av.specie || 'blob');
  if (typeof sp === 'string') sp = SPECIALI[sp];
  else if (sp && typeof sp === 'object') sp = { ...(SPECIALI[sp.base] || SPECIALI.corona), ...sp };
  if (!sp) { const k = Object.keys(SPECIALI); sp = SPECIALI[k[hash(chiave) % k.length]]; }
  if (!SUONI_SPECIALI.includes(sp.suono)) sp = { ...sp, suono: 'fanfara' };
  if (!ANIM_SPECIALI.includes(sp.anim)) sp = { ...sp, anim: 'gloria' };
  return { id: 'speciale', av: 'esulta', label: 'Speciale', pioggia: sp.emoji, ...sp };
}
