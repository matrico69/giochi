// ============================================================
//  avatar.js — mostriciattoli originali, disegnati in SVG
//  Un avatar è un oggetto:
//  { specie, colore, occhi, bocca, accessorio }
// ============================================================

export const COLORI = {
  rosa:    '#FF8FB8',
  corallo: '#FF7A6B',
  pesca:   '#FFAE6B',
  giallo:  '#FFD25C',
  menta:   '#5ED6A8',
  prato:   '#93D46B',
  cielo:   '#63B8FF',
  mirtillo:'#7F8CFF',
  lilla:   '#B98BFF',
  nuvola:  '#E9E1F5',
};

export const OPZIONI = {
  specie:     { blob: 'Polpetta', gatto: 'Micio', orso: 'Orsetto', coniglio: 'Coniglio', mostro: 'Mostrino', alieno: 'Alieno', fantasma: 'Fantasmino', goccia: 'Goccia' },
  occhi:      { tondi: 'Tondi', grandi: 'Kawaii', felici: 'Felici', stelline: 'Stelline', assonnati: 'Assonnati', occhiolino: 'Occhiolino' },
  bocca:      { sorriso: 'Sorriso', aperta: 'Urlo', gatto: 'Gattesca', dentino: 'Dentino', o: 'Stupita', lingua: 'Linguaccia' },
  accessorio: { nessuno: 'Niente', corona: 'Corona', fiocco: 'Fiocco', festa: 'Cappellino', occhiali: 'Occhiali', cuffie: 'Cuffie', fiore: 'Fiore', berretto: 'Berretto', aureola: 'Aureola' },
};

const pick = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };

export function randomAvatar() {
  return {
    specie: pick(OPZIONI.specie),
    colore: pick(COLORI),
    occhi: pick(OPZIONI.occhi),
    bocca: pick(OPZIONI.bocca),
    accessorio: Math.random() < .3 ? 'nessuno' : pick(OPZIONI.accessorio),
  };
}

// ---- utilità colore ----
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
export const darker = (h, t = .35) => mix(h, '#2A1840', t);
export const lighter = (h, t = .45) => mix(h, '#FFFFFF', t);

let uid = 0;

// emote -> espressione della faccia
const EMOTE_UMORE = { esulta: 'felice', balla: 'felice', ride: 'felice', saluta: 'felice', triste: 'triste', arrabbiato: 'arrabbiato', sorpreso: 'sorpreso' };
export const EMOTE = ['idle', 'esulta', 'balla', 'ride', 'saluta', 'triste', 'arrabbiato', 'sorpreso', 'corre'];

/** Restituisce una stringa SVG dell'avatar. opts: { size, animato, umore, emote } */
export function renderAvatar(av = {}, opts = {}) {
  if (av && av.pg) return renderPg(av, opts);
  const a = { specie: 'blob', colore: 'rosa', occhi: 'tondi', bocca: 'sorriso', accessorio: 'nessuno', ...av };
  const base = COLORI[a.colore] || a.colore || COLORI.rosa;
  const line = darker(base, .55);
  const belly = lighter(base, .5);
  const id = 'av' + (++uid);
  const size = opts.size || 96;
  const umore = opts.umore || EMOTE_UMORE[opts.emote]; // 'felice' | 'triste' | 'arrabbiato' | 'sorpreso'

  const stroke = `stroke="${line}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
  const fill = `fill="url(#${id}g)"`;
  const inner = '#FFB3C7';

  // ---- orecchie / extra dietro al corpo ----
  let back = '';
  switch (a.specie) {
    case 'gatto':
      back = `<path d="M30 52 L27 18 L54 34 Z" ${fill} ${stroke}/><path d="M90 52 L93 18 L66 34 Z" ${fill} ${stroke}/>
              <path d="M33 42 L32 26 L45 34 Z" fill="${inner}"/><path d="M87 42 L88 26 L75 34 Z" fill="${inner}"/>`; break;
    case 'orso':
      back = `<circle cx="34" cy="36" r="13" ${fill} ${stroke}/><circle cx="86" cy="36" r="13" ${fill} ${stroke}/>
              <circle cx="34" cy="36" r="6.5" fill="${inner}"/><circle cx="86" cy="36" r="6.5" fill="${inner}"/>`; break;
    case 'coniglio':
      back = `<ellipse cx="45" cy="22" rx="9.5" ry="23" transform="rotate(-12 45 22)" ${fill} ${stroke}/>
              <ellipse cx="75" cy="22" rx="9.5" ry="23" transform="rotate(12 75 22)" ${fill} ${stroke}/>
              <ellipse cx="45" cy="24" rx="4.5" ry="15" transform="rotate(-12 45 24)" fill="${inner}"/>
              <ellipse cx="75" cy="24" rx="4.5" ry="15" transform="rotate(12 75 24)" fill="${inner}"/>`; break;
    case 'mostro':
      back = `<path d="M38 40 Q30 20 42 16 Q42 28 50 34 Z" fill="#FFF1DA" ${stroke}/>
              <path d="M82 40 Q90 20 78 16 Q78 28 70 34 Z" fill="#FFF1DA" ${stroke}/>`; break;
    case 'alieno':
      back = `<path d="M60 30 Q58 18 66 10" fill="none" ${stroke}/><circle cx="67" cy="9" r="6.5" fill="#FFD25C" ${stroke}/>`; break;
  }

  // ---- corpo ----
  let body;
  if (a.specie === 'fantasma') {
    body = `<path d="M60 24 C87 24 97 44 97 68 L97 99 Q91 93 85 99 Q79 105 73 99 Q67 93 60 99 Q53 105 47 99 Q41 93 35 99 Q29 105 23 99 L23 68 C23 44 33 24 60 24 Z" ${fill} ${stroke}/>`;
  } else if (a.specie === 'goccia') {
    body = `<path d="M60 16 C70 34 98 48 98 72 C98 93 82 103 60 103 C38 103 22 93 22 72 C22 48 50 34 60 16 Z" ${fill} ${stroke}/>`;
  } else {
    body = `<path d="M60 27 C89 27 99 46 99 68 C99 93 83 103 60 103 C37 103 21 93 21 68 C21 46 31 27 60 27 Z" ${fill} ${stroke}/>`;
  }
  const feet = a.specie === 'fantasma' ? '' :
    `<ellipse cx="44" cy="103" rx="9" ry="5.5" fill="${darker(base, .2)}" ${stroke}/><ellipse cx="76" cy="103" rx="9" ry="5.5" fill="${darker(base, .2)}" ${stroke}/>`;
  const bellyEl = `<ellipse cx="60" cy="88" rx="20" ry="12" fill="${belly}" opacity=".75"/>`;
  const shine = `<ellipse cx="40" cy="44" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-30 40 44)"/>`;
  const cheeks = `<ellipse cx="36" cy="75" rx="7.5" ry="4.5" fill="#FF6F91" opacity=".35"/><ellipse cx="84" cy="75" rx="7.5" ry="4.5" fill="#FF6F91" opacity=".35"/>`;

  // ---- occhi ----
  const E = '#2A1840';
  const roundEye = (x, r = 6.5) => `<ellipse cx="${x}" cy="63" rx="${r}" ry="${r + 1.5}" fill="${E}"/><circle cx="${x + 2.2}" cy="${60}" r="${r * .38}" fill="#fff"/>`;
  let eyes;
  switch (umore === 'felice' ? 'felici' : umore === 'triste' ? 'tristi' : umore === 'arrabbiato' ? 'arrabbiati' : umore === 'sorpreso' ? 'tondi' : a.occhi) {
    case 'arrabbiati':
      eyes = roundEye(46, 6) + roundEye(74, 6) + `<path d="M36 52 L54 58 M84 52 L66 58" stroke="${E}" stroke-width="4.5" stroke-linecap="round"/>`; break;
    case 'grandi':
      eyes = [46, 74].map(x => `<ellipse cx="${x}" cy="63" rx="9" ry="10.5" fill="${E}"/><circle cx="${x + 3}" cy="59" r="3.8" fill="#fff"/><circle cx="${x - 3}" cy="67" r="1.8" fill="#fff"/>`).join(''); break;
    case 'felici':
      eyes = [46, 74].map(x => `<path d="M${x - 7} 66 Q${x} 56 ${x + 7} 66" fill="none" stroke="${E}" stroke-width="4" stroke-linecap="round"/>`).join(''); break;
    case 'tristi':
      eyes = [46, 74].map(x => `<path d="M${x - 7} 61 Q${x} 69 ${x + 7} 61" fill="none" stroke="${E}" stroke-width="4" stroke-linecap="round"/>`).join('') +
        `<path d="M78 68 Q76 74 78 77 Q80 74 78 68 Z" fill="#7FC8FF"/>`; break;
    case 'stelline':
      eyes = [46, 74].map(x => `<ellipse cx="${x}" cy="63" rx="8" ry="9.5" fill="${E}"/><path d="M${x + 1} ${56} l1.6 3.4 3.6.4 -2.7 2.4 .8 3.6 -3.3-1.9 -3.3 1.9 .8-3.6 -2.7-2.4 3.6-.4z" fill="#FFE27A"/>`).join(''); break;
    case 'assonnati':
      eyes = [46, 74].map(x => `<path d="M${x - 7} 63 Q${x} 69 ${x + 7} 63" fill="none" stroke="${E}" stroke-width="4" stroke-linecap="round"/>`).join(''); break;
    case 'occhiolino':
      eyes = roundEye(46) + `<path d="M67 64 Q74 58 81 64" fill="none" stroke="${E}" stroke-width="4" stroke-linecap="round"/>`; break;
    default:
      eyes = roundEye(46) + roundEye(74);
  }

  // ---- bocca ----
  let mouth;
  const b = umore === 'felice' ? 'aperta' : umore === 'triste' ? 'triste' : umore === 'sorpreso' ? 'o' : umore === 'arrabbiato' ? 'triste' : a.bocca;
  switch (b) {
    case 'aperta':
      mouth = `<path d="M51 75 Q60 74 69 75 Q68 88 60 88 Q52 88 51 75 Z" fill="${E}"/><path d="M54 84 Q60 79 66 84 Q63 88 60 88 Q57 88 54 84 Z" fill="#FF6F91"/>`; break;
    case 'gatto':
      mouth = `<path d="M52 76 Q56 81 60 76 Q64 81 68 76" fill="none" stroke="${E}" stroke-width="3" stroke-linecap="round"/>`; break;
    case 'dentino':
      mouth = `<path d="M50 76 Q60 86 70 76" fill="none" stroke="${E}" stroke-width="3.2" stroke-linecap="round"/><path d="M57 79.5 L57 84 L62 84 L62 80.5" fill="#fff" stroke="${E}" stroke-width="1.6" stroke-linejoin="round"/>`; break;
    case 'o':
      mouth = `<ellipse cx="60" cy="80" rx="4.5" ry="5.5" fill="${E}"/>`; break;
    case 'lingua':
      mouth = `<path d="M50 76 Q60 86 70 76" fill="none" stroke="${E}" stroke-width="3.2" stroke-linecap="round"/><path d="M60 81 Q60 90 65 90 Q70 90 69 80" fill="#FF6F91" stroke="${E}" stroke-width="2"/>`; break;
    case 'triste':
      mouth = `<path d="M52 83 Q60 76 68 83" fill="none" stroke="${E}" stroke-width="3.2" stroke-linecap="round"/>`; break;
    default:
      mouth = `<path d="M52 77 Q60 85 68 77" fill="none" stroke="${E}" stroke-width="3.2" stroke-linecap="round"/>`;
  }

  // ---- accessori ----
  const gold = '#FFCB45', goldLine = '#B7781F';
  let acc = '';
  switch (a.accessorio) {
    case 'corona':
      acc = `<path d="M42 33 L44 13 L53 23 L60 8 L67 23 L76 13 L78 33 Z" fill="${gold}" stroke="${goldLine}" stroke-width="3" stroke-linejoin="round"/>
             <circle cx="60" cy="26" r="3" fill="#FF6F91"/><circle cx="49" cy="28" r="2.2" fill="#63B8FF"/><circle cx="71" cy="28" r="2.2" fill="#5ED6A8"/>`; break;
    case 'fiocco':
      acc = `<g transform="translate(80 32) rotate(18)"><path d="M0 0 L-15 -9 L-15 9 Z" fill="#FF5C8A" stroke="#B02A57" stroke-width="3" stroke-linejoin="round"/>
             <path d="M0 0 L15 -9 L15 9 Z" fill="#FF5C8A" stroke="#B02A57" stroke-width="3" stroke-linejoin="round"/><circle r="5" fill="#FF8FB0" stroke="#B02A57" stroke-width="3"/></g>`; break;
    case 'festa':
      acc = `<g transform="rotate(-12 60 30)"><path d="M47 34 L60 2 L73 34 Z" fill="#7F8CFF" stroke="#3C3A8F" stroke-width="3" stroke-linejoin="round"/>
             <path d="M52 22 L68 22 M55 14 L65 14" stroke="#FFD25C" stroke-width="3.5" stroke-linecap="round"/><circle cx="60" cy="3" r="5" fill="#FF8FB8" stroke="#3C3A8F" stroke-width="2.5"/></g>`; break;
    case 'occhiali':
      acc = `<g fill="rgba(255,255,255,.28)" stroke="${E}" stroke-width="3.2"><circle cx="46" cy="63" r="11.5"/><circle cx="74" cy="63" r="11.5"/></g>
             <path d="M57.5 62 Q60 59 62.5 62" fill="none" stroke="${E}" stroke-width="3"/>`; break;
    case 'cuffie':
      acc = `<path d="M23 64 C22 20 98 20 97 64" fill="none" stroke="${E}" stroke-width="6" stroke-linecap="round"/>
             <rect x="14" y="54" width="14" height="22" rx="7" fill="#FF7A6B" stroke="${E}" stroke-width="3"/>
             <rect x="92" y="54" width="14" height="22" rx="7" fill="#FF7A6B" stroke="${E}" stroke-width="3"/>`; break;
    case 'fiore':
      acc = `<g transform="translate(82 32)">${[0, 72, 144, 216, 288].map(r => `<ellipse cx="0" cy="-7" rx="5.5" ry="7" transform="rotate(${r})" fill="#FFF4FA" stroke="#D86A9A" stroke-width="2"/>`).join('')}
             <circle r="4.5" fill="#FFD25C" stroke="#D59A1C" stroke-width="2"/></g>`; break;
    case 'berretto':
      acc = `<path d="M28 46 C28 14 92 14 92 46 Z" fill="#5ED6A8" stroke="${E}" stroke-width="3.2" stroke-linejoin="round"/>
             <rect x="25" y="40" width="70" height="11" rx="5.5" fill="#3FB589" stroke="${E}" stroke-width="3.2"/>
             <circle cx="60" cy="14" r="7" fill="#FFF4E0" stroke="${E}" stroke-width="3"/>`; break;
    case 'aureola':
      acc = `<ellipse cx="60" cy="13" rx="19" ry="5.5" fill="none" stroke="${gold}" stroke-width="5"/><ellipse cx="60" cy="13" rx="19" ry="5.5" fill="none" stroke="#FFF1B8" stroke-width="1.6"/>`; break;
  }

  const cls = (opts.animato === false ? '' : 'av-anim') + (opts.emote && opts.emote !== 'idle' ? ' em-' + opts.emote : '');
  return `<svg class="avatar ${cls}" width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="${id}g" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${lighter(base, .35)}"/><stop offset=".6" stop-color="${base}"/><stop offset="1" stop-color="${darker(base, .12)}"/></radialGradient></defs>
    <ellipse cx="60" cy="111" rx="30" ry="5" fill="#000" opacity=".15"/>
    <g class="av-body">${back}${feet}${body}${bellyEl}${shine}${cheeks}<g class="av-eyes">${eyes}</g>${mouth}${acc}</g>
  </svg>`;
}

/** Mezzo busto nel cerchio (zoom sulla faccia). opts: { size, bg, emote, umore, animato } */
export function renderBust(av = {}, opts = {}) {
  if (av && av.pg) return renderPgBust(av, opts);
  const base = COLORI[av.colore] || av.colore || COLORI.rosa;
  const id = 'bu' + (++uid);
  const size = opts.size || 80;
  const inner = renderAvatar(av, { ...opts, size: 120 }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const bg = opts.bg || lighter(base, .55);
  return `<svg class="avatar bust ${opts.animato === false ? '' : 'av-anim'}${opts.emote && opts.emote !== 'idle' ? ' em-' + opts.emote : ''}" width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="${id}c"><circle cx="60" cy="60" r="57"/></clipPath>
      <radialGradient id="${id}r" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="${bg}"/><stop offset="1" stop-color="${mix(bg, base, .5)}"/></radialGradient></defs>
    <circle cx="60" cy="60" r="57" fill="url(#${id}r)"/>
    <g clip-path="url(#${id}c)"><g transform="translate(60 66) scale(1.5) translate(-60 -64)">${inner}</g></g>
    <circle cx="60" cy="60" r="57" fill="none" stroke="#fff" stroke-width="5"/>
  </svg>`;
}

// ============================================================
//  PERSONAGGI DISEGNATI (PNG/WebP in /personaggi)
//  Un avatar personaggio è { pg: 'marco', skin: 're' }.
//  L'elenco lo crea tools/prepara_personaggi.py -> personaggi/personaggi.json
// ============================================================
export const PG = { tela: 1024, personaggi: {} };
try {
  const r = await fetch(new URL('../personaggi/personaggi.json', import.meta.url), { cache: 'no-cache' });
  if (r.ok) Object.assign(PG, await r.json());
} catch (e) { /* nessun personaggio: si usano solo i mostrini */ }

export const haPersonaggi = () => Object.keys(PG.personaggi || {}).length > 0;
export function pgSkin(av) {
  const p = PG.personaggi?.[av.pg];
  if (!p) return null;
  return p.skin[av.skin] || Object.values(p.skin)[0];
}
const pgUrl = s => new URL('../' + s.img, import.meta.url).href; // s = { img }
const EMOTE_DA_UMORE = { felice: 'esulta', triste: 'triste', arrabbiato: 'arrabbiato', sorpreso: 'sorpreso' };
// colore di sfondo del cerchio, stabile per personaggio
const PG_BG = ['#BFE3FF', '#FFD3E6', '#D8F5C8', '#FFE7B3', '#E3D6FF', '#C8F0EA'];
const pgBg = name => PG_BG[[...String(name)].reduce((h, c) => h + c.charCodeAt(0), 0) % PG_BG.length];

// pupazzo a pezzi: corpo, testa (con occhi chiusi e bocche), braccia
function rigHTML(s) {
  const T = PG.tela || 1024, r = s.rig, P = r.parti;
  const pct = v => (v / T * 100).toFixed(3) + '%';
  const img = (k, cls = '') => P[k] ? `<img class="rg-${k} ${cls}" src="${pgUrl(P[k])}" alt="" draggable="false" style="left:${pct(P[k].x)};top:${pct(P[k].y)};width:${pct(P[k].w)}">` : '';
  const org = k => r.perni[k] ? `transform-origin:${pct(r.perni[k][0])} ${pct(r.perni[k][1])}` : '';
  const delay = `animation-delay:${(-Math.random() * 4).toFixed(2)}s`;
  return `<span class="rg">${img('corpo')}
    <span class="rg-g rg-head" style="${org('testa')}">${img('testa')}${img('occhiChiusi', 'blink')}<span class="rg-blinker" style="${delay}">${img('occhiChiusi')}</span>${img('boccaAperta', 'mo')}${img('boccaTriste', 'ms')}</span>
    <span class="rg-g rg-armL" style="${org('braccioSx')}">${img('braccioSx')}</span>
    <span class="rg-g rg-armR" style="${org('braccioDx')}">${img('braccioDx')}</span></span>`;
}

// clip animata per l'emote (se c'è): fermo = idle
const CLIP_DI = em => (!em || em === 'idle') ? 'fermo' : em;
function clipFor(s, em) {
  if (!s.anim) return null;
  return s.anim[CLIP_DI(em)] ? { src: s.anim[CLIP_DI(em)], propria: true } : s.anim.fermo ? { src: s.anim.fermo, propria: false } : null;
}

function renderPg(av, opts = {}) {
  const s = pgSkin(av);
  const size = opts.size || 96;
  if (!s) return renderAvatar({ specie: 'blob' }, opts);
  const em = opts.emote || EMOTE_DA_UMORE[opts.umore] || '';
  const T = PG.tela || 1024;
  const [fx, fy] = s.faccia;
  const c = opts.animato === false ? null : clipFor(s, em);
  const inner = s.rig && !c ? rigHTML(s) : c ? `<img class="clip" src="${pgUrl({ img: c.src })}" alt="" draggable="false">` : `<img src="${pgUrl(s)}" alt="" draggable="false">`;
  return `<span class="avatar pg ${s.rig && !c ? 'rig' : ''} ${c ? 'conclip' : ''} ${c?.propria ? 'clipemote' : ''} ${opts.animato === false ? '' : 'av-anim'}${em && em !== 'idle' ? ' em-' + em : ''}" style="--s:${size}px;--fx:${(fx / T * 100).toFixed(1)}%;--fy:${(fy / T * 100).toFixed(1)}%"><span class="av-body">${inner}</span></span>`;
}

function renderPgBust(av, opts = {}) {
  const s = pgSkin(av);
  const size = opts.size || 80;
  if (!s) return renderBust({ specie: 'blob' }, opts);
  const em = opts.emote || EMOTE_DA_UMORE[opts.umore] || '';
  const T = PG.tela || 1024;
  const [cx, cy, r] = s.faccia;
  const rr = r * 1.12, ccy = cy + r * .14;            // un po' più giù: testa + spalle
  const k = 100 / (2 * rr);                            // in % del cerchio
  const w = T * k, left = -(cx - rr) * k, top = -(ccy - rr) * k;
  const box = `width:${w.toFixed(2)}%;height:${w.toFixed(2)}%;left:${left.toFixed(2)}%;top:${top.toFixed(2)}%`;
  const c = opts.animato === false ? null : clipFor(s, em);
  // la clip è su una tela più grande (1.25x): il quadrato dell'immagine ferma sta in basso al centro
  const clipBox = c ? `width:${(w * 1.25).toFixed(2)}%;left:${(left - w * .125).toFixed(2)}%;top:${(top - w * .25).toFixed(2)}%` : '';
  if (c) return `<span class="avatar bust pg conclip ${c.propria ? 'clipemote' : ''} av-anim${em && em !== 'idle' ? ' em-' + em : ''}" style="--s:${size}px;--bg:${opts.bg || pgBg(av.pg)}"><span class="pgb"><span class="av-body"><img class="clip" src="${pgUrl({ img: c.src })}" alt="" draggable="false" style="${clipBox}"></span></span></span>`;
  const inner = s.rig ? `<span class="rg-box" style="${box}">${rigHTML(s)}</span>` : `<img src="${pgUrl(s)}" alt="" draggable="false" style="${box.replace(/height:[^;]*;/, '')}">`;
  return `<span class="avatar bust pg ${s.rig ? 'rig' : ''} ${opts.animato === false ? '' : 'av-anim'}${em && em !== 'idle' ? ' em-' + em : ''}" style="--s:${size}px;--bg:${opts.bg || pgBg(av.pg)}"><span class="pgb"><span class="av-body">${inner}</span></span></span>`;
}
