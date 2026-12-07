// ============================================================
//  umani.js — personaggi chibi v2
//  Stile: contorno spesso scuro, cel-shading (ombra in basso a destra),
//  occhioni accostati, mani a muffola, scarpe cicciotte.
//  Le parti di destra sono lo specchio di quelle di sinistra (x -> 240-x).
//
//  p = { pelle, capelli, coloreCapelli, barba, occhiali, maglia, pantaloni, scarpe, costume }
//  render(p, { size, emote })      -> SVG intero
//  renderBust(p, { size, bg })     -> SVG mezzo busto nel cerchio
// ============================================================

export const PELLE = { chiara: '#FFE2CC', rosea: '#FCCBA9', media: '#E9A777', olivastra: '#C98B5A', scura: '#9B623E', moltoScura: '#6E432B' };
export const CAPELLI_COLORI = { nero: '#2B2430', castanoScuro: '#4A2C20', castano: '#7B4A2A', biondo: '#F4C75A', rosso: '#D9562C', grigio: '#BDB9C8', rosa: '#FF8FC2', blu: '#5D88FF' };
export const COLORI_VESTITI = { rosso: '#FF5A5F', arancio: '#FF9636', giallo: '#FFD03B', verde: '#3FCB86', azzurro: '#38B6FF', blu: '#4D66F0', viola: '#9A62FF', rosa: '#FF79B4', nero: '#3B3346', bianco: '#F6F3FB', jeans: '#4A6DB8', beige: '#D8B583' };

export const OPZIONI = {
  capelli: { corti: 'Corti', ciuffo: 'Ciuffo', lunghi: 'Lunghi', ricci: 'Ricci', chignon: 'Chignon', rasati: 'Rasati' },
  barba: { nessuna: 'Niente', barba: 'Barba', baffi: 'Baffi' },
  occhiali: { nessuno: 'Niente', tondi: 'Tondi', sole: 'Da sole' },
  costume: { nessuno: 'Normale', pirata: 'Pirata', astronauta: 'Astronauta', supereroe: 'Supereroe', mago: 'Mago', cuoco: 'Cuoco', dinosauro: 'Dinosauro' },
  emote: { idle: 'Fermo', saluto: 'Saluta', esulta: 'Esulta', balla: 'Balla', ride: 'Ride', pensa: 'Pensa', triste: 'Triste', arrabbiato: 'Arrabbiato', sorpreso: 'Sorpreso' },
};

// ---------- colori ----------
const h2r = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const r2h = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = h2r(a), B = h2r(b); return r2h(A.map((v, i) => v + (B[i] - v) * t)); };
const shade = (c, t = .2) => mix(c, '#3A1F4A', t);   // ombra calda verso il viola
const tint = (c, t = .35) => mix(c, '#FFFFFF', t);

const INK = '#241A2E';
const W = 240;

// specchia un path assoluto (solo M L C Q Z) sull'asse x = 120
function mirror(d) {
  return d.replace(/([MLCQ])([^MLCQZ]*)/g, (_, cmd, nums) => {
    const n = nums.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    for (let i = 0; i < n.length; i += 2) n[i] = W - n[i];
    return cmd + n.join(' ') + ' ';
  });
}

let uid = 0;
/** parte con cel-shading: ombra in basso a destra + contorno spesso */
function part(d, color, opts = {}) {
  const id = 'k' + (++uid);
  const [dx, dy] = opts.off || [-7, -6];
  const sw = opts.sw ?? 6;
  return `<g>
    <clipPath id="${id}"><path d="${d}"/></clipPath>
    <path d="${d}" fill="${shade(color, opts.dark ?? .2)}"/>
    <g clip-path="url(#${id})"><path d="${d}" fill="${color}" transform="translate(${dx} ${dy})"/>${opts.inner || ''}</g>
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>
  </g>`;
}
const line = (d, w = 4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---------- forme base (lato sinistro) ----------
const HEAD = 'M120 24 C165 24 197 48 199 92 C201 130 177 158 120 160 C63 158 39 130 41 92 C43 48 75 24 120 24 Z';
const EAR_L = 'M50 92 C34 88 28 104 34 116 C38 124 46 126 54 122 Z';
const TORSO = 'M88 148 C96 142 144 142 152 148 C160 172 166 200 164 226 C163 242 150 248 120 248 C90 248 77 242 76 226 C74 200 80 172 88 148 Z';
const ARM_L = 'M98 154 C84 150 74 162 70 176 L62 202 C59 212 75 220 81 210 L92 188 C98 176 108 162 98 154 Z';
const HAND_L = 'M70 200 C60 198 54 208 56 218 C58 226 70 228 76 222 C82 216 82 204 70 200 Z';
const THUMB_L = 'M78 206 C84 204 88 210 84 215 C82 218 78 217 77 214';
const LEG_L = 'M94 236 L92 274 C92 282 110 283 111 275 L114 238 Z';
const SHOE_L = 'M110 276 C110 266 98 262 86 266 C76 270 70 278 72 286 C73 291 78 292 84 292 L104 292 C110 292 112 288 110 276 Z';

// ---------- espressioni ----------
const FACCE = {
  idle: {}, saluto: { occhi: 'felici', bocca: 'aperta' }, esulta: { occhi: 'felici', bocca: 'aperta', ciglia: 'su' },
  balla: { occhi: 'felici', bocca: 'lingua' }, ride: { occhi: 'chiusi', bocca: 'aperta', ciglia: 'su' }, pensa: { bocca: 'storta', ciglia: 'pensa', guarda: 'su' },
  triste: { bocca: 'triste', ciglia: 'giu', lacrima: true }, arrabbiato: { bocca: 'denti', ciglia: 'arrabbiate', vena: true }, sorpreso: { occhi: 'piccoli', bocca: 'o', ciglia: 'su' },
};

function faccia(p, f, skin, hairC) {
  const out = [];
  out.push(`<ellipse cx="78" cy="128" rx="12" ry="7" fill="#FF6F86" opacity=".38"/><ellipse cx="162" cy="128" rx="12" ry="7" fill="#FF6F86" opacity=".38"/>`);

  const E = [[99, 93], [141, 93]];
  if (f.occhi === 'felici' || f.occhi === 'chiusi') {
    const d = f.occhi === 'felici'
      ? (x, y) => `M${x - 15} ${y + 6} C${x - 8} ${y - 10} ${x + 8} ${y - 10} ${x + 15} ${y + 6}`
      : (x, y) => `M${x - 15} ${y} C${x - 8} ${y + 10} ${x + 8} ${y + 10} ${x + 15} ${y}`;
    out.push(`<g class="occhi">${E.map(([x, y]) => line(d(x, y), 6.5)).join('')}</g>`);
  } else {
    const pr = f.occhi === 'piccoli' ? 6 : 12;
    const gy = f.guarda === 'su' ? -6 : 3;
    const eye = ([x, y], i) => {
      const px = x + (i ? -3.5 : 3.5) + (f.guarda === 'su' ? 3 : 0), py = y + gy;
      return `<ellipse cx="${x}" cy="${y}" rx="22" ry="25.5" fill="#fff" stroke="${INK}" stroke-width="5.5"/>
        <path d="M${x - 14} ${y + 10} C${x - 6} ${y + 20} ${x + 8} ${y + 20} ${x + 15} ${y + 9}" fill="none" stroke="#DCD6EA" stroke-width="4" stroke-linecap="round"/>
        <circle cx="${px}" cy="${py}" r="${pr}" fill="${INK}"/>
        <circle cx="${px + pr * .35}" cy="${py - pr * .42}" r="${Math.max(2, pr * .36)}" fill="#fff"/>
        <circle cx="${px - pr * .38}" cy="${py + pr * .4}" r="${Math.max(1.2, pr * .16)}" fill="#fff"/>`;
    };
    out.push(`<g class="occhi">${E.map(eye).join('')}</g>`);
  }

  const bc = shade(hairC, .3);
  const brows = {
    base: 'M82 66 C88 60 104 58 112 63 C113 67 110 69 105 68 C98 66 90 67 85 70 C81 70 80 68 82 66 Z',
    su: 'M82 58 C88 51 104 49 112 55 C113 59 110 61 105 60 C98 58 90 59 85 62 C81 62 80 60 82 58 Z',
    giu: 'M84 64 C92 64 104 60 111 54 C114 57 113 61 109 63 C101 68 92 70 86 70 C82 69 81 65 84 64 Z',
    arrabbiate: 'M82 58 C84 55 88 55 92 57 L113 68 C115 70 113 73 110 72 L86 64 C82 63 81 60 82 58 Z',
    pensa: 'M82 62 C88 56 104 54 112 59 C113 63 110 65 105 64 C98 62 90 63 85 66 C81 66 80 64 82 62 Z',
  };
  const bL = brows[f.ciglia || 'base'];
  const bR = f.ciglia === 'pensa' ? mirror(brows.su) : mirror(bL);
  const browsEl = p.costume === 'supereroe' ? '' : (`<path d="${bL}" fill="${bc}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="${bR}" fill="${bc}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`);

  out.push(`<path d="M112 120 C112 112 128 112 128 120 C128 126 112 126 112 120 Z" fill="${shade(skin, .18)}" stroke="${INK}" stroke-width="3.5"/><ellipse cx="116.5" cy="117.5" rx="3" ry="2" fill="#fff" opacity=".55"/>`);

  const m = {
    sorriso: line('M104 134 C110 142 130 142 136 134', 5),
    aperta: `<path d="M102 132 C110 130 130 130 138 132 C138 146 130 154 120 154 C110 154 102 146 102 132 Z" fill="#6B1F33" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M106 134 L134 134 L133 139 L107 139 Z" fill="#fff"/><path d="M108 147 C112 141 128 141 132 147 C128 152 112 152 108 147 Z" fill="#FF7C93"/>`,
    lingua: line('M104 134 C110 142 130 142 136 134', 5) + `<path d="M118 139 C117 150 121 154 126 154 C132 154 134 148 132 138" fill="#FF7C93" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
    triste: line('M106 142 C112 134 128 134 134 142', 5),
    o: `<ellipse cx="120" cy="140" rx="8" ry="10" fill="#6B1F33" stroke="${INK}" stroke-width="4.5"/>`,
    denti: `<path d="M102 133 L138 133 C138 145 130 150 120 150 C110 150 102 145 102 133 Z" fill="#fff" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>${line('M104 140 L136 140', 3)}`,
    storta: line('M108 140 C114 136 124 138 132 134', 5),
  };
  out.push(barba(p, hairC));
  out.push(m[f.bocca || 'sorriso']);
  if (f.lacrima) out.push(`<path d="M150 112 C144 124 146 132 151 132 C156 132 158 124 150 112 Z" fill="#8FD3FF" stroke="${INK}" stroke-width="3"/>`);
  if (f.vena) out.push(line('M170 44 L178 52 M182 44 L174 52', 4, '#FF4D5E'));
  return { face: out.join(''), brows: browsEl };
}

// ---------- capelli ----------
function capelli(p, c) {
  const hl = tint(c, .38);
  const opt = { sw: 6, off: [-6, -7] };
  switch (p.capelli) {
    case 'corti': return {
      front: part('M40 100 C30 52 64 12 120 12 C176 12 210 52 200 100 C196 88 190 80 182 76 C186 64 176 56 166 62 C158 50 142 48 132 56 C124 46 106 46 98 56 C88 48 72 52 70 64 C58 62 50 72 52 84 C46 88 42 94 40 100 Z', c, opt)
        + part('M112 16 C114 2 128 -6 142 0 C134 4 130 10 130 18 Z', c, { ...opt, sw: 5 })
        + line('M70 32 C82 24 96 20 110 20', 6, hl) };
    case 'ciuffo': return {
      front: part('M40 100 C32 56 56 24 92 18 C92 4 116 -8 146 0 C132 4 124 10 126 18 C170 22 208 54 200 100 C194 84 184 72 168 66 C150 62 136 66 120 64 C102 62 84 66 70 72 C56 78 46 88 40 100 Z', c, opt)
        + line('M100 12 C112 4 124 2 134 4', 5, hl) + line('M66 40 C76 32 88 28 98 26', 6, hl) };
    case 'lunghi': return {
      back: part('M38 98 C34 46 72 14 120 14 C168 14 206 46 202 98 C206 152 206 204 188 232 C178 240 166 236 160 226 L80 226 C74 236 62 240 52 232 C34 204 34 152 38 98 Z', shade(c, .12), { sw: 6, off: [-6, -4] }),
      front: part('M42 104 C36 52 72 16 120 16 C168 16 204 52 198 104 C192 84 180 70 164 62 C150 72 134 72 122 62 C110 74 86 78 68 70 C56 78 48 90 42 104 Z', c, opt)
        + line('M120 20 C121 36 122 50 122 60', 4, shade(c, .3)) + line('M72 36 C84 28 98 24 110 23', 6, hl) };
    case 'ricci': {
      const P = [[46, 86, 20], [50, 58, 22], [68, 36, 23], [94, 22, 23], [122, 18, 23], [150, 24, 23], [174, 40, 22], [190, 62, 21], [196, 88, 18], [40, 108, 14], [200, 110, 14]];
      return {
        back: P.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${INK}"/>`).join(''),
        front: P.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${shade(c, .18)}"/><circle cx="${x - 3}" cy="${y - 3}" r="${r - 4}" fill="${c}"/>`).join('')
          + P.slice(1, 8).map(([x, y]) => `<path d="M${x - 10} ${y - 4} C${x - 6} ${y - 11} ${x + 2} ${y - 12} ${x + 6} ${y - 9}" fill="none" stroke="${hl}" stroke-width="4" stroke-linecap="round"/>`).join('')
          + line('M64 74 C80 60 100 66 112 58 C124 66 146 60 160 70 C168 64 178 70 182 78', 4.5, shade(c, .35)) };
    }
    case 'chignon': return {
      back: part('M96 6 C96 -12 144 -12 144 6 C144 22 96 22 96 6 Z', c, { sw: 6, off: [-5, -5] }),
      front: part('M42 100 C36 54 70 22 120 22 C170 22 204 54 198 100 C190 76 172 58 148 54 C136 60 104 60 92 54 C68 58 50 76 42 100 Z', c, opt)
        + line('M74 40 C86 32 100 28 112 28', 6, hl) + line('M104 2 C112 -4 124 -4 130 -2', 4, hl) };
    case 'rasati': return {
      front: `<path d="M44 82 C44 44 76 24 120 24 C164 24 196 44 196 82 C182 62 156 54 120 54 C84 54 58 62 44 82 Z" fill="${c}" opacity=".9" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`
        + Array.from({ length: 14 }, (_, i) => `<circle cx="${62 + i * 8.5}" cy="${42 + Math.abs(i - 6.5) * 1.6}" r="1.6" fill="${shade(c, .35)}"/>`).join('') };
  }
  return { front: '' };
}

function barba(p, c) {
  switch (p.barba) {
    case 'barba': return part('M48 120 C52 156 84 172 120 172 C156 172 188 156 192 120 C184 134 172 140 160 140 C150 132 136 128 120 130 C104 128 90 132 80 140 C68 140 56 134 48 120 Z', c, { sw: 5, off: [-5, -6] });
    case 'baffi': return part('M120 126 C110 120 94 122 90 132 C100 132 110 134 120 131 C130 134 140 132 150 132 C146 122 130 120 120 126 Z', c, { sw: 4, off: [-3, -3] });
  }
  return '';
}

function occhiali(p) {
  switch (p.occhiali) {
    case 'tondi': return `<g fill="#BFE6FF" fill-opacity=".22" stroke="${INK}" stroke-width="5.5"><circle cx="100" cy="94" r="27"/><circle cx="140" cy="94" r="27"/></g>
      ${line('M72 92 L56 88 M168 92 L184 88', 5)}<path d="M86 78 C90 74 96 72 100 72" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
    case 'sole': return `<path d="M70 76 L116 76 L114 98 C112 112 100 116 90 116 C78 116 70 108 70 96 Z" fill="${INK}"/><path d="M124 76 L170 76 L170 96 C170 108 162 116 150 116 C140 116 128 112 126 98 Z" fill="${INK}"/>
      ${line('M66 78 L174 78', 6)}<path d="M80 86 L98 86 M134 86 L152 86" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>`;
  }
  return '';
}

// ---------- costumi ----------
function costume(p) {
  switch (p.costume) {
    case 'pirata': return {
      maglia: '#F6F3FB', pantaloni: '#3B3346', scarpe: '#6B4129',
      torso: [160, 178, 196].map(y => `<path d="M60 ${y} L180 ${y}" stroke="#E8414F" stroke-width="9"/>`).join('') + `<path d="M60 212 L180 212" stroke="#6B4129" stroke-width="12"/><rect x="111" y="204" width="18" height="16" rx="3" fill="#FFD03B" stroke="${INK}" stroke-width="3.5"/>`,
      cappello: part('M38 78 C40 36 76 16 120 16 C164 16 200 36 202 78 C182 66 152 62 120 62 C88 62 58 66 38 78 Z', '#E8414F', { sw: 6 })
        + [[78, 42], [108, 30], [140, 34], [168, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join('')
        + part('M196 70 C214 70 226 84 224 98 C212 92 202 88 194 84 Z', '#C9323F', { sw: 5 }),
      faccia: line('M64 70 L182 120', 4) + `<ellipse cx="140" cy="96" rx="22" ry="21" fill="${INK}"/>`,
      nascondiCapelliTop: true };
    case 'astronauta': return {
      maglia: '#F3F1F8', pantaloni: '#F3F1F8', scarpe: '#9AA2B6',
      dietro: part('M78 150 C78 140 162 140 162 150 L164 222 C164 230 76 230 76 222 Z', '#C8CDDA', { sw: 6 }),
      torso: `<rect x="100" y="172" width="40" height="28" rx="6" fill="#C8CDDA" stroke="${INK}" stroke-width="4"/><circle cx="112" cy="186" r="5" fill="#FF5A5F" stroke="${INK}" stroke-width="2.5"/><circle cx="128" cy="186" r="5" fill="#3FCB86" stroke="${INK}" stroke-width="2.5"/><path d="M78 210 L162 210" stroke="#FF9636" stroke-width="9"/>`,
      sopra: `<circle cx="120" cy="92" r="88" fill="#BDE6FF" fill-opacity=".22" stroke="${INK}" stroke-width="6"/>
        <path d="M62 46 C80 22 104 12 130 12" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".75"/><path d="M170 150 C178 142 184 132 188 120" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>
        <path d="M54 160 C90 182 150 182 186 160" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M54 160 C90 182 150 182 186 160" fill="none" stroke="#C8CDDA" stroke-width="9" stroke-linecap="round"/>` };
    case 'supereroe': return {
      maglia: '#4D66F0', pantaloni: '#4D66F0', scarpe: '#FF5A5F',
      dietro: part('M90 146 L150 146 L182 280 C140 296 100 296 58 280 Z', '#FF5A5F', { sw: 6, off: [-8, -4] }),
      torso: part('M120 168 L127 182 L142 183 L131 193 L135 208 L120 199 L105 208 L109 193 L98 183 L113 182 Z', '#FFD03B', { sw: 4, off: [-2, -2] }) + `<path d="M78 213 L162 213" stroke="#FFD03B" stroke-width="10"/>`,
      faccia: part('M60 84 C66 70 88 70 104 76 C112 79 116 84 120 88 C124 84 128 79 136 76 C152 70 174 70 180 84 L178 108 C164 118 148 116 136 110 C128 106 124 102 120 100 C116 102 112 106 104 110 C92 116 76 118 62 108 Z', '#FF5A5F', { sw: 5, off: [-4, -4] }),
      occhiSopra: true };
    case 'mago': return {
      maglia: '#7A58E6', pantaloni: '#5B43B6', scarpe: '#3B3346',
      torso: [[104, 176], [138, 194], [112, 214], [146, 166]].map(([x, y]) => `<path d="M${x} ${y - 7} L${x + 2.2} ${y - 2} L${x + 7.5} ${y - 1.5} L${x + 3.4} ${y + 2} L${x + 4.6} ${y + 7.4} L${x} ${y + 4.6} L${x - 4.6} ${y + 7.4} L${x - 3.4} ${y + 2} L${x - 7.5} ${y - 1.5} L${x - 2.2} ${y - 2} Z" fill="#FFD03B"/>`).join(''),
      cappello: part('M28 72 C70 54 170 54 212 72 C218 82 208 88 198 86 C160 72 80 72 42 86 C32 88 22 82 28 72 Z', '#5B43B6', { sw: 6 })
        + part('M66 70 C76 36 100 4 152 -16 C140 4 140 26 168 68 C130 60 100 60 66 70 Z', '#7A58E6', { sw: 6 })
        + `<path d="M70 66 C104 56 134 56 166 64" fill="none" stroke="#FFD03B" stroke-width="8"/><path d="M116 22 L119 29 L127 30 L121 35 L123 43 L116 39 L109 43 L111 35 L105 30 L113 29 Z" fill="#FFD03B"/>`,
      nascondiCapelliTop: true, senzaFianchi: true,
      mano: part('M176 214 L196 118 C198 112 206 114 204 120 L184 216 Z', '#8B5A3A', { sw: 4 }) + part('M190 110 C190 96 212 96 212 110 C212 124 190 124 190 110 Z', '#7CE8FF', { sw: 4, off: [-3, -3] }) };
    case 'cuoco': return {
      maglia: '#F6F3FB', pantaloni: '#3B3346', scarpe: '#3B3346',
      torso: part('M100 146 L120 172 L140 146 Z', '#FF5A5F', { sw: 4.5 }) + [[110, 184], [110, 204], [130, 184], [130, 204]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${INK}"/>`).join(''),
      cappello: part('M62 60 C38 44 52 6 82 16 C88 -6 152 -6 158 16 C188 6 202 44 178 60 Z', '#FFFFFF', { sw: 6, dark: .12 }) + part('M64 52 L176 52 L176 74 C140 68 100 68 64 74 Z', '#FFFFFF', { sw: 6, dark: .12 }),
      nascondiCapelliTop: true };
    case 'dinosauro': return {
      maglia: '#3FCB86', pantaloni: '#3FCB86', scarpe: '#2EA56B',
      dietro: part('M152 226 C182 232 206 220 222 196 C222 226 200 246 156 248 Z', '#3FCB86', { sw: 6 }),
      torso: part('M100 170 C110 164 130 164 140 170 L144 236 L96 236 Z', '#FFE79A', { sw: 4, off: [-3, -3] }), senzaFianchi: true,
      cappuccio: part('M28 106 C20 38 66 4 120 4 C174 4 220 38 212 106 L196 106 C198 66 168 42 120 42 C72 42 42 66 44 106 Z', '#3FCB86', { sw: 6, off: [-6, -6] })
        + [[60, 30, -40], [88, 10, -20], [120, 2, 0], [152, 10, 20], [180, 30, 40]].map(([x, y, r]) => `<g transform="rotate(${r} ${x} ${y + 8})">${part(`M${x - 11} ${y + 14} L${x} ${y - 8} L${x + 11} ${y + 14} Z`, '#FFD03B', { sw: 4.5, off: [-2, -2] })}</g>`).join('')
        + `<circle cx="84" cy="32" r="10" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="156" cy="32" r="10" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="86" cy="34" r="4.5" fill="${INK}"/><circle cx="154" cy="34" r="4.5" fill="${INK}"/>`,
      nascondiCapelli: true };
  }
  return {};
}

// ---------- render intero ----------
export function render(p0 = {}, opts = {}) {
  const p = { pelle: 'rosea', capelli: 'corti', coloreCapelli: 'castano', barba: 'nessuna', occhiali: 'nessuno', maglia: 'azzurro', pantaloni: 'jeans', scarpe: 'bianco', costume: 'nessuno', ...p0 };
  const emote = opts.emote || 'idle';
  const f = { ...(FACCE[emote] || {}), ...(opts.faccia || {}) };
  const skin = PELLE[p.pelle] || p.pelle;
  const hairC = CAPELLI_COLORI[p.coloreCapelli] || p.coloreCapelli;
  const cos = costume(p);
  const shirt = cos.maglia || COLORI_VESTITI[p.maglia] || p.maglia;
  const pants = cos.pantaloni || COLORI_VESTITI[p.pantaloni] || p.pantaloni;
  const shoes = cos.scarpe || COLORI_VESTITI[p.scarpe] || p.scarpe;
  const hair = capelli(p, hairC);

  const legs = part(LEG_L, pants, { sw: 6, off: [-6, 0] }) + part(mirror(LEG_L), pants, { sw: 6, off: [-6, 0] });
  const sole = d => part(d, shoes, { sw: 6, off: [-4, -5], dark: .18, inner: `<path d="M60 287 L180 287" stroke="#fff" stroke-width="6" opacity=".9"/>` });
  const feet = sole(SHOE_L) + sole(mirror(SHOE_L));
  const torso = part(TORSO, shirt, { sw: 6, off: [-9, -4], inner: `<ellipse cx="120" cy="150" rx="34" ry="12" fill="${shade(shirt, .28)}"/>` + (cos.torso || `<path d="M150 170 C154 190 156 206 155 218" fill="none" stroke="${tint(shirt, .3)}" stroke-width="0"/>`) });
  const hips = cos.senzaFianchi ? '' : part('M77 222 C80 217 160 217 163 222 C165 236 158 249 120 249 C82 249 75 236 77 222 Z', pants, { sw: 6, off: [-8, -3] }) + line('M120 226 L120 246', 3.5, shade(pants, .4));

  const arm = side => {
    const m = side === 'R' ? mirror : x => x;
    return `<g class="arm-${side}">${part(m(ARM_L), shirt, { sw: 6, off: [-5, -4] })}${part(m(HAND_L), skin, { sw: 5.5, off: [-4, -4] })}${line(m(THUMB_L), 4)}${side === 'R' ? (cos.mano || '') : ''}</g>`;
  };

  const ears = part(EAR_L, skin, { sw: 6, off: [-3, -3] }) + part(mirror(EAR_L), skin, { sw: 6, off: [-3, -3] })
    + line('M44 100 C40 106 42 112 47 114', 3.5, shade(skin, .35)) + line(mirror('M44 100 C40 106 42 112 47 114'), 3.5, shade(skin, .35));
  const headEl = part(HEAD, skin, { sw: 6.5, off: [-10, -8], dark: .14 });
  const fc = faccia(p, f, skin, hairC);
  let face = fc.face;
  if (cos.occhiSopra) {
    const eyesOnly = face.match(/<g class="occhi">[\s\S]*?<\/g>/)?.[0] || '';
    face = face.replace(eyesOnly, '') + cos.faccia + eyesOnly;
  } else if (cos.faccia) face += cos.faccia;

  const hairBack = cos.nascondiCapelli || !hair.back ? '' : `<g class="head">${hair.back}</g>`;
  const head = `<g class="head">
      ${ears}${headEl}${face}
      ${cos.nascondiCapelli || (cos.nascondiCapelliTop && p.capelli !== 'lunghi') ? '' : hair.front}
      ${cos.cappuccio || ''}${fc.brows}${occhiali(p)}${cos.cappello || ''}${cos.sopra || ''}
    </g>`;

  const size = opts.size || 200;
  return `<svg class="umano em-${emote}" width="${size}" height="${Math.round(size * 1.333)}" viewBox="0 -24 240 320" xmlns="http://www.w3.org/2000/svg">
    <ellipse class="ombra" cx="120" cy="292" rx="62" ry="8" fill="#000" opacity=".22"/>
    <g class="corpo">${cos.dietro || ''}${hairBack}${legs}${feet}${torso}${hips}${head}${arm('L')}${arm('R')}</g>
  </svg>`;
}

// ---------- mezzo busto ----------
export function renderBust(p, opts = {}) {
  const size = opts.size || 120;
  const id = 'b' + (++uid);
  const bg = opts.bg || '#38B6FF';
  const inner = render(p, { emote: opts.emote || 'idle' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace('class="ombra"', 'class="ombra" style="display:none"');
  return `<svg class="umano-busto ${opts.animato === false ? '' : 'em-idle'}" width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="${id}"><circle cx="100" cy="100" r="94"/></clipPath>
      <radialGradient id="${id}g" cx="50%" cy="28%" r="80%"><stop offset="0" stop-color="${tint(bg, .35)}"/><stop offset="1" stop-color="${bg}"/></radialGradient></defs>
    <circle cx="100" cy="100" r="94" fill="url(#${id}g)"/>
    <circle cx="100" cy="100" r="80" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="22"/>
    <g clip-path="url(#${id})"><g transform="translate(100 120) scale(.92) translate(-120 -100)">${inner}</g></g>
    <circle cx="100" cy="100" r="94" fill="none" stroke="${INK}" stroke-width="8"/>
  </svg>`;
}
