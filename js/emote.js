// ============================================================
//  emote.js — le reazioni che i giocatori mandano dal telefono
//  Compaiono sulla TV (sull'avatar del giocatore) con un suono.
//  Massimo una ogni 2 secondi a testa: quelle troppo veloci
//  partono appena scadono i 2 secondi (tiene solo l'ultima).
//  Il game master può silenziarle tutte (🔇 Emote).
// ============================================================
import { pgSkin, PG, normalizzaAvatar } from './avatar.js';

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
export const EMOTE_BASE = EMOTE.map(e => ({ ...e }));   // valori di fabbrica
// nomi ed emoji delle emote cambiati da studio.html (regolazioni.json → _emote → personaggi.json → emote)
for (const e of EMOTE) { const o = PG.emote?.[e.id]; if (o) { if (o.label) e.label = o.label; if (o.emoji) e.emoji = o.emoji; } }
export const ATTESA_EMOTE = 2000;
export const trovaEmote = id => EMOTE.find(e => e.id === id);

// ============================================================
//  EMOTE SPECIALE: una per ogni skin (e per ogni specie di mostrino).
//  Funziona come le altre emote (avatar che si muove + emoji + suono),
//  ma movimento, emoji e suono sono quelli della skin.
//  Si personalizza in personaggi/regolazioni.json, per esempio:
//    "marco__re": { "skin": "Il Re", "speciale": "corona" }
//  oppure tutta su misura:
//    "marco__re": { "speciale": { "nome": "Inchino reale", "emoji": "👑",
//                   "suono": "fanfara", "anim": "gloria" } }
//  suoni: fanfara magia cuore razzo disco boom fantasma ninja cassa mandolino bolla galoppo
//  animazioni: gloria gira batti decolla disco esplodi svanisci ninja gonfia galoppo
// ============================================================
export const SPECIALI = {
  corona:   { nome: 'Momento reale', emoji: '👑', suono: 'fanfara', anim: 'gloria' },
  magia:    { nome: 'Abracadabra', emoji: '🪄', suono: 'magia', anim: 'gira' },
  cuori:    { nome: 'Cuoricini', emoji: '💖', suono: 'cuore', anim: 'batti' },
  razzo:    { nome: 'Decollo!', emoji: '🚀', suono: 'razzo', anim: 'decolla' },
  disco:    { nome: 'Febbre del sabato sera', emoji: '🪩', suono: 'disco', anim: 'disco' },
  kaboom:   { nome: 'Kaboom', emoji: '💥', suono: 'boom', anim: 'esplodi' },
  fantasma: { nome: 'Buuuh!', emoji: '👻', suono: 'fantasma', anim: 'svanisci' },
  ninja:    { nome: 'Mossa ninja', emoji: '🥷', suono: 'ninja', anim: 'ninja' },
  soldi:    { nome: 'Pioggia di soldi', emoji: '💸', suono: 'cassa', anim: 'gloria' },
  pizza:    { nome: 'Mamma mia!', emoji: '🤌', suono: 'mandolino', anim: 'batti' },
  bolla:    { nome: 'Bolla gigante', emoji: '🫧', suono: 'bolla', anim: 'gonfia' },
  cowboy:   { nome: 'Yeehaw!', emoji: '🤠', suono: 'galoppo', anim: 'galoppo' },
  slay:     { nome: 'Slay', emoji: '💅', suono: 'disco', anim: 'disco' },
  inganno:  { nome: 'Dio dell\'inganno', emoji: '🐍', suono: 'inganno', anim: 'illusione' },
  papaya:   { nome: 'Forza Lando!', emoji: '🧡', suono: 'trombetta', anim: 'tifo' },
  regina:   { nome: 'Saluto della regina', emoji: '👸', suono: 'arpa', anim: 'regale' },
  vroom:    { nome: 'Vroom!', emoji: '🏎️', suono: 'motore', anim: 'sfreccia' },
  reattore: { nome: 'Reattore al massimo', emoji: '⚡', suono: 'reattore', anim: 'reattore' },
  spiego:   { nome: 'Mi spiego?', emoji: '🤌', suono: 'spiego', anim: 'gesto' },
  urlo:     { nome: 'Urlo', emoji: '📢', suono: 'megafono', anim: 'urlo' },
  bacio:    { nome: 'Bacio volante', emoji: '💋', suono: 'bacio', anim: 'bacio' },
  ace:      { nome: 'Ace!', emoji: '🎾', suono: 'pallina', anim: 'servizio' },
  reggae:   { nome: 'Good vibes', emoji: '🎸', suono: 'reggae', anim: 'reggae' },
  gol:      { nome: 'Gol!', emoji: '⚽', suono: 'stadio', anim: 'gol' },
  absolute: { nome: 'Abbronzatura', emoji: '😎', suono: 'estate', anim: 'gloria' },
  piastri:  { nome: 'Forza Oscar!', emoji: '🦘', suono: 'trombetta', anim: 'tifo' },
  pollice:  { nome: 'Tutto a posto', emoji: '👍', suono: 'pollice', anim: 'gesto' },
  curva:    { nome: 'Forza Milan!', emoji: '😈', suono: 'curva', anim: 'tifo' },
  selfie:   { nome: 'Selfie', emoji: '🤳', suono: 'selfie', anim: 'scatto' },
  pompon:   { nome: 'Go team!', emoji: '📣', suono: 'pompon', anim: 'gol' },
  ballo:    { nome: 'Reginetta del ballo', emoji: '💃', suono: 'valzer', anim: 'regale' },
  elementare:{ nome: 'Elementare!', emoji: '🔍', suono: 'mistero', anim: 'indaga' },
  bollito:  { nome: 'Bollito', emoji: '🥵', suono: 'vapore', anim: 'sciolto' },
  bordello: { nome: 'Che bordello!', emoji: '🤪', suono: 'pazzo', anim: 'matto' },
  coccole:  { nome: 'Coccole', emoji: '🐾', suono: 'miao', anim: 'bacio' },
  matcha:   { nome: 'Matcha latte', emoji: '🍵', suono: 'lofi', anim: 'reggae' },
  morso:    { nome: 'Morso', emoji: '🧛', suono: 'morso', anim: 'pipistrello' },
  grigliata:{ nome: 'Grigliata', emoji: '🔥', suono: 'sfrigola', anim: 'gesto' },
  bro:      { nome: 'Bro', emoji: '🕶️', suono: 'bassi', anim: 'molleggio' },
  piccante: { nome: 'Piccante!', emoji: '🌶️', suono: 'fuoco', anim: 'piccante' },
  mister:   { nome: 'Mister!', emoji: '📋', suono: 'fischio', anim: 'gesto' },
  soldato:  { nome: "Soldato d'inverno", emoji: '🦾', suono: 'metallo', anim: 'ninja' },
  demoni:   { nome: 'Demon hunter', emoji: '🎤', suono: 'disco', anim: 'disco' },
  scempio:  { nome: 'Che scempio!', emoji: '😰', suono: 'trombone', anim: 'sciolto' },
  batman: { nome: 'Sono Batman', emoji: '🦇', suono: 'mistero', anim: 'pipistrello' },
  martello: { nome: 'Martello di Thor', emoji: '🔨', suono: 'tuono', anim: 'esplodi' },
  manduria: { nome: 'Forza Manduria!', emoji: '🏟️', suono: 'curva', anim: 'gol' },
};
export const SUONI_SPECIALI = ['fanfara', 'magia', 'cuore', 'razzo', 'disco', 'boom', 'fantasma', 'ninja', 'cassa', 'mandolino', 'bolla', 'galoppo', 'inganno', 'trombetta', 'arpa', 'motore', 'reattore', 'spiego', 'megafono', 'bacio', 'pallina', 'reggae', 'stadio', 'estate', 'pollice', 'curva', 'selfie', 'pompon', 'valzer', 'mistero', 'vapore', 'pazzo', 'miao', 'lofi', 'morso', 'sfrigola', 'bassi', 'fuoco', 'fischio', 'metallo', 'trombone', 'tuono'];
export const ANIM_SPECIALI = ['gloria', 'gira', 'batti', 'decolla', 'disco', 'esplodi', 'svanisci', 'ninja', 'gonfia', 'galoppo', 'illusione', 'tifo', 'regale', 'sfreccia', 'reattore', 'gesto', 'urlo', 'bacio', 'servizio', 'reggae', 'gol', 'scatto', 'indaga', 'sciolto', 'matto', 'pipistrello', 'molleggio', 'piccante'];

const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** L'emote speciale di un avatar: quella scelta per la skin, altrimenti una fissa "a sorte". */
export function specialeDi(av = {}) {
  av = normalizzaAvatar(av) || av;
  let sp = null, chiave;
  if (av.pg) { const s = pgSkin(av); chiave = `${av.pg}__${av.skin}`; sp = s?.speciale; }
  else chiave = 'mostro-' + (av.specie || 'blob');
  if (typeof sp === 'string') sp = SPECIALI[sp];
  else if (sp && typeof sp === 'object') sp = { ...(SPECIALI[sp.base] || SPECIALI.corona), ...sp };
  if (!sp) { const k = Object.keys(SPECIALI); sp = SPECIALI[k[hash(chiave) % k.length]]; }
  if (!SUONI_SPECIALI.includes(sp.suono)) sp = { ...sp, suono: 'fanfara' };
  if (!ANIM_SPECIALI.includes(sp.anim)) sp = { ...sp, anim: 'gloria' };
  return { id: 'speciale', label: 'Speciale', ...sp, av: 'sp-' + sp.anim };
}

// ------------------------------------------------------------
//  Emote fusione: due o più skin precise in stanza insieme →
//  uno propone, gli altri confermano (tutti!), parte l'emote di gruppo.
//  Elenco in personaggi.json → fusioni (da regolazioni.json → _fusioni).
//  { id, skin: ['marco__pilota', 'giulia__norrisfan'], nome, emoji, suono, anim }
// ------------------------------------------------------------
export const chiaveSkin = av => av?.pg ? `${av.pg}__${av.skin}` : null;
export const FUSIONI = () => Object.values(PG.fusioni || {}).filter(f => f?.id && Array.isArray(f.skin) && f.skin.length >= 2 && f.skin.length <= 6);
export const trovaFusione = id => FUSIONI().find(f => f.id === id);
// le fusioni che il giocatore p può fare adesso con gli altri
// (anche a 3 o più: servono in stanza tutte le skin della fusione, ognuna su un giocatore diverso)
export function fusioniPer(p, tutti) {
  const mia = chiaveSkin(p.avatar); if (!mia) return [];
  const out = [];
  for (const f of FUSIONI()) {
    const io = f.skin.indexOf(mia); if (io < 0) continue;
    const presi = [p.id], con = [];
    for (const [i, k] of f.skin.entries()) {
      if (i === io) continue;
      const q = tutti.find(x => !presi.includes(x.id) && chiaveSkin(x.avatar) === k);
      if (!q) { con.length = 0; break; }
      presi.push(q.id); con.push(q);
    }
    if (con.length !== f.skin.length - 1) continue;
    const nomi = con.map(q => q.name);
    out.push({ id: f.id, nome: f.nome, emoji: f.emoji || '🤝', con: con.map(q => q.id), conNome: nomi.length > 1 ? nomi.slice(0, -1).join(', ') + ' e ' + nomi.at(-1) : nomi[0] });
  }
  return out;
}
