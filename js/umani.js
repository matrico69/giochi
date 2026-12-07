// ============================================================
//  umani.js — personaggi umani "chibi" (testa grande, contorno spesso)
//  Un personaggio è un oggetto:
//  { pelle, capelli, coloreCapelli, barba, occhiali, sopracciglia,
//    maglia, pantaloni, scarpe, costume }
//  render(p, { size, emote, faccia })  -> SVG intero (con animazioni)
//  renderBust(p, { size, bg, faccia }) -> SVG mezzo busto in un cerchio
// ============================================================

export const PELLE = { chiara: '#FFE0C7', rosea: '#F9C9A8', media: '#E8AA7E', olivastra: '#C98E5F', scura: '#9A6240', moltoScura: '#6B402A' };
export const CAPELLI_COLORI = { nero: '#2A2230', castanoScuro: '#4B2E22', castano: '#7A4A2B', biondo: '#F3C559', rosso: '#D8582E', grigio: '#B9B6C4', rosa: '#FF8FC0', blu: '#5F8CFF' };
export const COLORI_VESTITI = { rosso: '#FF5D5D', arancio: '#FF9A3D', giallo: '#FFD23F', verde: '#4CD08A', azzurro: '#3FB8FF', blu: '#4F6BFF', viola: '#9B6BFF', rosa: '#FF7EB6', nero: '#3A3348', bianco: '#F4F1FA', jeans: '#4C6FB8', beige: '#D9B98A' };

export const OPZIONI = {
  capelli: { corti: 'Corti', ciuffo: 'Ciuffo', ricci: 'Ricci', mossi: 'Mossi', lunghi: 'Lunghi', coda: 'Coda', chignon: 'Chignon', caschetto: 'Caschetto', rasati: 'Rasati', calvo: 'Calvo' },
  barba: { nessuna: 'Niente', barba: 'Barba', corta: 'Barbetta', baffi: 'Baffi', pizzetto: 'Pizzetto' },
  occhiali: { nessuno: 'Niente', tondi: 'Tondi', squadrati: 'Squadrati', sole: 'Da sole' },
  costume: {
    nessuno: 'Normale', pirata: 'Pirata', astronauta: 'Astronauta', supereroe: 'Supereroe', mago: 'Mago', cuoco: 'Cuoco',
    vampiro: 'Vampiro', dinosauro: 'Dinosauro', cowboy: 'Cowboy', ninja: 'Ninja', re: 'Re / Regina', scienziato: 'Scienziato', calciatore: 'Calciatore',
  },
  emote: { idle: 'Fermo', saluto: 'Saluta', esulta: 'Esulta', balla: 'Balla', ride: 'Ride', pensa: 'Pensa', triste: 'Triste', arrabbiato: 'Arrabbiato', sorpreso: 'Sorpreso' },
};

// ---------- utilità colore ----------
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const dark = (c, t = .22) => mix(c, '#1B1530', t);
const light = (c, t = .3) => mix(c, '#FFFFFF', t);

const INK = '#1B1530';
const SW = 5; // spessore contorno
const O = `stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;

let uid = 0;

/** braccio/gamba "a tubo" con contorno: linea scura spessa + linea colorata sopra */
function limb(d, color, w = 15) {
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + SW * 2}" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// ------------------------------------------------------------
//  FACCIA
// ------------------------------------------------------------
function faccia(p, f, skin) {
  // f: { occhi: normali|felici|chiusi|sorpresi, bocca: sorriso|aperta|triste|o|denti|lingua|zanne, sopracciglia: normali|arrabbiate|tristi|alzate }
  const ex = [80, 120], ey = 88;
  let eyes = '';
  if (f.occhi === 'felici') eyes = ex.map(x => `<path d="M${x - 11} ${ey + 3} Q${x} ${ey - 11} ${x + 11} ${ey + 3}" fill="none" ${O} stroke-width="5.5"/>`).join('');
  else if (f.occhi === 'chiusi') eyes = ex.map(x => `<path d="M${x - 11} ${ey} Q${x} ${ey + 8} ${x + 11} ${ey}" fill="none" ${O} stroke-width="5.5"/>`).join('');
  else {
    const pr = f.occhi === 'sorpresi' ? 4.5 : 7;
    eyes = ex.map((x, i) => {
      const px = x + (i === 0 ? 3 : -3), py = ey + 2;
      return `<ellipse cx="${x}" cy="${ey}" rx="14.5" ry="16.5" fill="#fff" ${O} stroke-width="4"/>
              <circle cx="${px}" cy="${py}" r="${pr}" fill="${INK}"/><circle cx="${px + 2.2}" cy="${py - 2.6}" r="${pr * .32}" fill="#fff"/>`;
    }).join('');
  }
  // sopracciglia
  const bc = p.costume === 'ninja' ? INK : dark(CAPELLI_COLORI[p.coloreCapelli] || '#4B2E22', .35);
  const brow = {
    normali: [`M67 66 Q79 59 91 65`, `M109 65 Q121 59 133 66`],
    arrabbiate: [`M68 60 L92 70`, `M108 70 L132 60`],
    tristi: [`M68 68 Q80 64 90 58`, `M110 58 Q120 64 132 68`],
    alzate: [`M67 58 Q79 50 91 57`, `M109 57 Q121 50 133 58`],
  }[f.sopracciglia || 'normali'];
  const brows = brow.map(d => `<path d="${d}" fill="none" stroke="${bc}" stroke-width="6.5" stroke-linecap="round"/>`).join('');

  // bocca
  const my = 114;
  const bocche = {
    sorriso: `<path d="M89 ${my} Q100 ${my + 10} 111 ${my}" fill="none" ${O} stroke-width="4.5"/>`,
    aperta: `<path d="M86 ${my - 2} Q100 ${my - 4} 114 ${my - 2} Q113 ${my + 16} 100 ${my + 16} Q87 ${my + 16} 86 ${my - 2} Z" fill="#7A2236" ${O} stroke-width="4.5"/>
             <path d="M91 ${my + 9} Q100 ${my + 3} 109 ${my + 9} Q106 ${my + 14} 100 ${my + 14} Q94 ${my + 14} 91 ${my + 9} Z" fill="#FF7E95"/>`,
    triste: `<path d="M90 ${my + 6} Q100 ${my - 3} 110 ${my + 6}" fill="none" ${O} stroke-width="4.5"/>`,
    o: `<ellipse cx="100" cy="${my + 4}" rx="6.5" ry="8" fill="#7A2236" ${O} stroke-width="4.5"/>`,
    denti: `<path d="M86 ${my - 2} L114 ${my - 2} Q113 ${my + 13} 100 ${my + 13} Q87 ${my + 13} 86 ${my - 2} Z" fill="#fff" ${O} stroke-width="4.5"/><path d="M87 ${my + 4} L113 ${my + 4}" stroke="${INK}" stroke-width="2.5"/>`,
    lingua: `<path d="M89 ${my} Q100 ${my + 10} 111 ${my}" fill="none" ${O} stroke-width="4.5"/><path d="M98 ${my + 5} Q98 ${my + 16} 104 ${my + 16} Q110 ${my + 16} 109 ${my + 3}" fill="#FF7E95" ${O} stroke-width="3.5"/>`,
    zanne: `<path d="M89 ${my} Q100 ${my + 10} 111 ${my}" fill="none" ${O} stroke-width="4.5"/><path d="M92 ${my + 3} L94 ${my + 10} L96 ${my + 5}" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M104 ${my + 5} L106 ${my + 10} L108 ${my + 3}" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`,
  };
  const nose = `<path d="M97 102 Q100 106 103 102" fill="none" stroke="${dark(skin, .45)}" stroke-width="3.5" stroke-linecap="round"/>`;
  const blush = `<ellipse cx="62" cy="108" rx="9" ry="5" fill="#FF6E8A" opacity=".35"/><ellipse cx="138" cy="108" rx="9" ry="5" fill="#FF6E8A" opacity=".35"/>`;
  const tear = f.lacrima ? `<path d="M128 100 Q124 110 128 114 Q132 110 128 100 Z" fill="#7CCBFF" stroke="${INK}" stroke-width="2.5"/>` : '';
  const sweat = f.goccia ? `<path d="M150 58 Q144 70 150 74 Q156 70 150 58 Z" fill="#7CCBFF" stroke="${INK}" stroke-width="2.5"/>` : '';

  let bocca = bocche[f.bocca || 'sorriso'] || bocche.sorriso;
  if (p.costume === 'vampiro' && (f.bocca || 'sorriso') === 'sorriso') bocca = bocche.zanne;
  return { eyes: `<g class="occhi">${eyes}</g>`, brows, mouth: bocca, nose, blush, extra: tear + sweat };
}

// ------------------------------------------------------------
//  CAPELLI: { back, front }
// ------------------------------------------------------------
function capelli(p) {
  const c = CAPELLI_COLORI[p.coloreCapelli] || p.coloreCapelli || '#4B2E22';
  const sh = dark(c, .18), hl = light(c, .25);
  const F = `fill="${c}" ${O}`;
  let back = '', front = '';
  switch (p.capelli) {
    case 'corti':
      front = `<path d="M44 82 C38 40 68 20 100 21 C134 20 164 40 157 82 C152 70 146 62 138 59 L131 67 L123 56 L110 64 L100 53 L89 64 L77 56 L68 66 C58 63 50 70 44 82 Z" ${F}/>
               <path d="M70 36 Q90 28 108 30" fill="none" stroke="${hl}" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'ciuffo':
      front = `<path d="M44 82 C38 46 60 26 86 23 C84 12 100 2 122 6 C112 10 108 16 112 22 C142 24 164 44 157 82 C150 66 140 58 126 56 C110 54 98 60 86 58 C70 56 54 64 44 82 Z" ${F}/>
               <path d="M92 18 Q104 10 116 10" fill="none" stroke="${hl}" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'ricci': {
      const pts = [[48, 72, 15], [52, 50, 17], [66, 33, 18], [86, 24, 18], [108, 22, 18], [128, 28, 18], [145, 42, 17], [152, 62, 15], [154, 80, 12], [46, 88, 11]];
      back = pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 2.5}" fill="${INK}"/>`).join('');
      front = pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('') +
        `<path d="M58 66 Q74 50 92 56 Q108 46 124 56 Q140 50 148 66" fill="none" stroke="${sh}" stroke-width="5" stroke-linecap="round"/>` +
        pts.slice(1, 7).map(([x, y]) => `<circle cx="${x - 4}" cy="${y - 5}" r="3.5" fill="${hl}"/>`).join(''); break;
    }
    case 'mossi':
      back = `<path d="M40 80 C34 110 44 132 58 140 L142 140 C156 132 166 110 160 80 Z" fill="${sh}" ${O}/>`;
      front = `<path d="M42 92 C34 44 66 20 100 20 C136 20 166 44 158 92 C152 78 148 66 136 60 C124 70 112 66 104 56 C94 68 76 70 64 62 C54 70 48 80 42 92 Z" ${F}/>
               <path d="M72 34 Q92 26 112 29" fill="none" stroke="${hl}" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'lunghi':
      back = `<path d="M40 82 C34 130 36 168 46 186 L72 186 L72 140 L128 140 L128 186 L154 186 C164 168 166 130 160 82 Z" fill="${sh}" ${O}/>`;
      front = `<path d="M42 100 C32 46 64 20 100 20 C138 20 168 46 158 100 C154 80 146 64 128 56 C118 64 108 62 100 52 C92 64 72 66 56 62 C48 72 44 86 42 100 Z" ${F}/>
               <path d="M100 26 L100 50" stroke="${sh}" stroke-width="4" stroke-linecap="round"/>
               <path d="M66 36 Q80 28 94 28" fill="none" stroke="${hl}" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'coda':
      back = `<path d="M150 50 C178 46 186 80 176 110 C170 128 156 136 150 130 C160 112 164 88 150 70 Z" fill="${c}" ${O}/>
              <circle cx="152" cy="56" r="7" fill="#FF5D8A" ${O} stroke-width="4"/>`;
      front = `<path d="M44 84 C36 42 66 20 100 20 C136 20 164 42 156 84 C150 68 140 58 124 54 C104 50 78 58 64 50 C56 60 48 70 44 84 Z" ${F}/>
               <path d="M70 34 Q90 26 110 28" fill="none" stroke="${hl}" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'chignon':
      back = `<circle cx="100" cy="14" r="20" fill="${c}" ${O}/><path d="M88 8 Q98 2 108 6" fill="none" stroke="${hl}" stroke-width="4" stroke-linecap="round"/>`;
      front = `<path d="M44 86 C36 44 66 26 100 26 C134 26 164 44 156 86 C150 66 136 52 118 50 C108 56 92 56 82 50 C64 52 50 66 44 86 Z" ${F}/>
               <path d="M70 40 Q86 32 100 32" fill="none" stroke="${hl}" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'caschetto':
      back = `<path d="M38 80 C34 108 38 124 46 130 L154 130 C162 124 166 108 162 80 Z" fill="${sh}" ${O}/>`;
      front = `<path d="M40 104 C32 48 64 20 100 20 C136 20 168 48 160 104 L148 104 C148 86 146 74 142 68 L58 68 C54 74 52 86 52 104 Z" ${F}/>
               <path d="M68 34 Q88 26 110 28" fill="none" stroke="${hl}" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'rasati':
      front = `<path d="M46 74 C44 40 70 25 100 25 C130 25 156 40 154 74 C142 58 124 52 100 52 C76 52 58 58 46 74 Z" fill="${c}" opacity=".85" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`; break;
    case 'calvo':
      front = `<path d="M70 40 Q86 32 100 32" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>`; break;
  }
  return { back, front };
}

// ------------------------------------------------------------
//  BARBA / OCCHIALI
// ------------------------------------------------------------
function barba(p) {
  const c = CAPELLI_COLORI[p.coloreCapelli] || '#4B2E22';
  switch (p.barba) {
    case 'barba': return `<path d="M44 92 C46 126 70 142 100 142 C130 142 154 126 156 92 C150 104 142 110 134 112 C124 106 112 104 100 106 C88 104 76 106 66 112 C58 110 50 104 44 92 Z" fill="${c}" ${O}/>`;
    case 'corta': return `<path d="M46 96 C50 124 72 138 100 138 C128 138 150 124 154 96 C148 110 138 118 126 120 C118 112 82 112 74 120 C62 118 52 110 46 96 Z" fill="${c}" opacity=".9" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
    case 'baffi': return `<path d="M100 106 C92 102 80 104 76 112 C84 110 92 112 100 110 C108 112 116 110 124 112 C120 104 108 102 100 106 Z" fill="${c}" ${O} stroke-width="3.5"/>`;
    case 'pizzetto': return `<path d="M92 128 Q100 140 108 128 Q100 132 92 128 Z" fill="${c}" ${O} stroke-width="3.5"/><path d="M100 106 C94 103 86 105 84 110 C90 109 96 110 100 109 C104 110 110 109 116 110 C114 105 106 103 100 106 Z" fill="${c}" ${O} stroke-width="3"/>`;
  }
  return '';
}
function occhiali(p) {
  switch (p.occhiali) {
    case 'tondi': return `<g fill="#fff" fill-opacity=".18" ${O} stroke-width="4"><circle cx="80" cy="88" r="20"/><circle cx="120" cy="88" r="20"/></g><path d="M97 86 Q100 82 103 86" fill="none" ${O} stroke-width="4"/>`;
    case 'squadrati': return `<g fill="#fff" fill-opacity=".18" ${O} stroke-width="4.5"><rect x="59" y="72" width="40" height="32" rx="8"/><rect x="101" y="72" width="40" height="32" rx="8"/></g>`;
    case 'sole': return `<g fill="${INK}" ${O} stroke-width="4"><path d="M58 76 L98 76 L96 94 Q94 104 80 104 Q62 104 60 94 Z"/><path d="M102 76 L142 76 L140 94 Q138 104 120 104 Q106 104 104 94 Z"/></g>
                          <path d="M66 82 L78 82" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/><path d="M110 82 L122 82" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;
  }
  return '';
}

// ------------------------------------------------------------
//  COSTUMI: restituisce pezzi che sostituiscono/aggiungono
//  { maglia, pantaloni, scarpe, maniche, dietro, torso, cappello, faccia, nascondiCapelli, cappucccio }
// ------------------------------------------------------------
function costume(p) {
  const k = p.costume || 'nessuno';
  const T = { torso: '', dietro: '', cappello: '', faccia: '', mano: '' };
  switch (k) {
    case 'pirata':
      return { ...T, maglia: '#F4F1FA', maniche: '#F4F1FA', pantaloni: '#3A3348', scarpe: '#5A3A28',
        torso: `<clipPath id="CLIP"><path d="M66 140 Q66 131 78 130 L122 130 Q134 131 134 140 L138 196 Q138 204 130 204 L70 204 Q62 204 62 196 Z"/></clipPath>
                <g clip-path="url(#CLIP)">${[142, 158, 174].map(y => `<rect x="56" y="${y}" width="88" height="8" fill="#E8434F"/>`).join('')}</g>
                <rect x="62" y="184" width="76" height="10" fill="#5A3A28" ${O} stroke-width="3.5"/><rect x="94" y="182" width="12" height="14" rx="2" fill="#FFD23F" ${O} stroke-width="3"/>`,
        cappello: `<path d="M42 66 C46 34 74 22 100 22 C126 22 154 34 158 66 C140 58 120 56 100 56 C80 56 60 58 42 66 Z" fill="#E8434F" ${O}/>
                   ${[[72, 40], [96, 32], [120, 38], [140, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`).join('')}
                   <path d="M152 60 Q170 62 174 76 Q160 72 152 70 Z" fill="#E8434F" ${O} stroke-width="4"/>`,
        faccia: `<path d="M56 70 L146 104" stroke="${INK}" stroke-width="3.5"/><ellipse cx="120" cy="90" rx="15" ry="14" fill="${INK}"/>`,
        nascondiOcchioDx: true, capelliSotto: true };
    case 'astronauta':
      return { ...T, maglia: '#F4F1FA', maniche: '#F4F1FA', pantaloni: '#F4F1FA', scarpe: '#9AA3B8',
        dietro: `<rect x="62" y="136" width="76" height="58" rx="12" fill="#C9CEDC" ${O}/>`,
        torso: `<rect x="84" y="150" width="32" height="22" rx="5" fill="#C9CEDC" ${O} stroke-width="3.5"/>
                <circle cx="93" cy="161" r="3.5" fill="#FF5D5D"/><circle cx="107" cy="161" r="3.5" fill="#4CD08A"/>
                <rect x="62" y="186" width="76" height="8" fill="#FF9A3D" stroke="${INK}" stroke-width="3"/>`,
        sopra: `<circle cx="100" cy="82" r="72" fill="#BDE6FF" fill-opacity=".25" ${O}/>
                <path d="M54 48 Q70 24 98 18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".7"/>
                <path d="M46 132 Q100 162 154 132" fill="none" stroke="#C9CEDC" stroke-width="10"/>` };
    case 'supereroe':
      return { ...T, maglia: '#4F6BFF', maniche: '#4F6BFF', pantaloni: '#4F6BFF', scarpe: '#FF5D5D',
        dietro: `<path d="M72 134 L128 134 L152 222 Q100 236 48 222 Z" fill="#FF5D5D" ${O}/>`,
        torso: `<path d="M100 146 L106 158 L119 159 L109 168 L113 181 L100 173 L87 181 L91 168 L81 159 L94 158 Z" fill="#FFD23F" ${O} stroke-width="3.5"/>
                <rect x="62" y="186" width="76" height="9" fill="#FFD23F" stroke="${INK}" stroke-width="3.5"/>`,
        faccia: `<path d="M54 78 Q60 70 78 72 Q94 74 100 80 Q106 74 122 72 Q140 70 146 78 L144 98 Q130 104 118 100 Q106 96 100 92 Q94 96 82 100 Q70 104 56 98 Z" fill="#FF5D5D" ${O} stroke-width="4"/>`,
        occhiSopra: true };
    case 'mago':
      return { ...T, maglia: '#7B5BE8', maniche: '#7B5BE8', pantaloni: '#5A43B8', scarpe: '#3A3348',
        torso: `${[[84, 152], [114, 166], [92, 184], [120, 146]].map(([x, y]) => `<path d="M${x} ${y - 5} l1.6 3.4 3.8.4 -2.8 2.5 .8 3.7 -3.4-1.9 -3.4 1.9 .8-3.7 -2.8-2.5 3.8-.4z" fill="#FFD23F"/>`).join('')}`,
        cappello: `<path d="M38 64 Q100 46 162 64 Q166 72 158 74 Q100 60 42 74 Q34 72 38 64 Z" fill="#5A43B8" ${O}/>
                   <path d="M62 62 C72 30 92 0 132 -6 C120 8 120 24 136 60 Q100 52 62 62 Z" fill="#7B5BE8" ${O}/>
                   <path d="M96 30 l2 4.5 5 .5 -3.7 3.3 1 4.9 -4.3-2.5 -4.3 2.5 1-4.9 -3.7-3.3 5-.5z" fill="#FFD23F"/>
                   <path d="M66 58 Q100 50 134 56" stroke="#FFD23F" stroke-width="6" fill="none"/>`,
        capelliSotto: true,
        mano: `<path d="M150 196 L162 120" ${O} stroke-width="11"/><path d="M150 196 L162 120" stroke="#8A5A3A" stroke-width="5" stroke-linecap="round"/><circle cx="163" cy="116" r="9" fill="#7CE7FF" ${O} stroke-width="4"/>` };
    case 'cuoco':
      return { ...T, maglia: '#F4F1FA', maniche: '#F4F1FA', pantaloni: '#3A3348', scarpe: '#3A3348',
        torso: `<path d="M86 132 L100 150 L114 132" fill="#FF5D5D" ${O} stroke-width="4"/>${[[93, 162], [93, 178], [107, 162], [107, 178]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${INK}"/>`).join('')}`,
        cappello: `<path d="M58 58 C40 40 54 12 78 20 C82 2 118 2 122 20 C146 12 160 40 142 58 Z" fill="#fff" ${O}/>
                   <rect x="58" y="48" width="84" height="18" rx="4" fill="#fff" ${O}/>`,
        capelliSotto: true };
    case 'vampiro':
      return { ...T, maglia: '#3A3348', maniche: '#3A3348', pantaloni: '#2A2236', scarpe: '#1B1530',
        dietro: `<path d="M52 126 Q60 118 70 132 L130 132 Q140 118 148 126 L156 222 Q100 236 44 222 Z" fill="#2A2236" ${O}/>
                 <path d="M56 130 L74 136 L66 210 Q58 214 52 212 Z" fill="#C2203A"/><path d="M144 130 L126 136 L134 210 Q142 214 148 212 Z" fill="#C2203A"/>`,
        torso: `<path d="M86 132 L100 160 L114 132" fill="#F4F1FA" ${O} stroke-width="4"/><circle cx="100" cy="168" r="6" fill="#C2203A" ${O} stroke-width="3.5"/>`,
        collo: `<path d="M50 118 L66 138 L80 130 Z M150 118 L134 138 L120 130 Z" fill="#2A2236" ${O} stroke-width="4"/>` };
    case 'dinosauro':
      return { ...T, maglia: '#4CD08A', maniche: '#4CD08A', pantaloni: '#4CD08A', scarpe: '#3AA86E',
        dietro: `<path d="M126 192 Q160 196 178 176 Q170 206 132 210 Z" fill="#4CD08A" ${O}/>`,
        torso: `<path d="M84 150 Q100 144 116 150 L118 196 L82 196 Z" fill="#FFE89A" stroke="${INK}" stroke-width="3.5"/>`,
        cappuccio: `<path d="M34 96 C28 34 64 6 100 6 C140 6 172 34 166 96 L152 96 C154 62 132 42 100 42 C68 42 46 62 48 96 Z" fill="#4CD08A" ${O}/>
                    ${[[58, 24], [80, 8], [104, 2], [128, 8], [148, 24]].map(([x, y], i) => `<path d="M${x - 9} ${y + 12} L${x} ${y - 6} L${x + 9} ${y + 12} Z" fill="#FFD23F" ${O} stroke-width="4" transform="rotate(${(i - 2) * 18} ${x} ${y + 6})"/>`).join('')}
                    <circle cx="74" cy="28" r="8" fill="#fff" ${O} stroke-width="3.5"/><circle cx="126" cy="28" r="8" fill="#fff" ${O} stroke-width="3.5"/>
                    <circle cx="75" cy="30" r="3.5" fill="${INK}"/><circle cx="125" cy="30" r="3.5" fill="${INK}"/>`,
        nascondiCapelli: true };
    case 'cowboy':
      return { ...T, maglia: '#F4F1FA', maniche: '#F4F1FA', pantaloni: '#4C6FB8', scarpe: '#7A4A2B',
        torso: `<path d="M70 140 L86 132 L86 196 L68 196 Z" fill="#B8743A" ${O} stroke-width="4"/><path d="M130 140 L114 132 L114 196 L132 196 Z" fill="#B8743A" ${O} stroke-width="4"/>
                <path d="M84 132 L100 146 L116 132 Z" fill="#FF5D5D" ${O} stroke-width="3.5"/><rect x="62" y="186" width="76" height="9" fill="#5A3A28" stroke="${INK}" stroke-width="3"/><rect x="93" y="184" width="14" height="13" rx="2" fill="#FFD23F" ${O} stroke-width="3"/>`,
        cappello: `<path d="M22 58 Q100 76 178 58 Q182 72 166 76 Q100 90 34 76 Q18 72 22 58 Z" fill="#B8743A" ${O}/>
                   <path d="M60 64 C58 30 72 14 88 20 Q100 26 112 20 C128 14 142 30 140 64 Q100 72 60 64 Z" fill="#C9874A" ${O}/>
                   <path d="M61 54 Q100 62 139 54" stroke="#5A3A28" stroke-width="7" fill="none"/>`,
        capelliSotto: true };
    case 'ninja':
      return { ...T, maglia: '#3A3348', maniche: '#3A3348', pantaloni: '#3A3348', scarpe: '#1B1530',
        torso: `<path d="M74 134 L126 180" stroke="#8B7FA8" stroke-width="6"/><rect x="62" y="184" width="76" height="10" fill="#FF5D5D" stroke="${INK}" stroke-width="3.5"/>`,
        cappuccio: `<path d="M38 96 C30 40 64 16 100 16 C136 16 170 40 162 96 C164 120 150 140 100 142 C50 140 36 120 38 96 Z" fill="#3A3348" ${O}/>
                    <path d="M52 70 Q100 60 148 70 L146 104 Q100 112 54 104 Z" fill="${'SKIN'}" stroke="${INK}" stroke-width="4"/>
                    <path d="M40 58 Q100 44 160 58" fill="none" stroke="#FF5D5D" stroke-width="9"/><path d="M158 56 Q176 54 182 70 M158 60 Q172 70 170 84" stroke="#FF5D5D" stroke-width="7" fill="none" stroke-linecap="round"/>`,
        nascondiCapelli: true, nascondiBocca: true };
    case 're':
      return { ...T, maglia: '#FF5D5D', maniche: '#FF5D5D', pantaloni: '#3A3348', scarpe: '#3A3348',
        dietro: `<path d="M64 130 L136 130 L158 222 Q100 234 42 222 Z" fill="#C2203A" ${O}/>`,
        torso: `<path d="M62 130 Q100 146 138 130 L136 144 Q100 158 64 144 Z" fill="#fff" ${O} stroke-width="4"/>${[78, 100, 122].map(x => `<circle cx="${x}" cy="${x === 100 ? 147 : 141}" r="2.5" fill="${INK}"/>`).join('')}
                <rect x="62" y="186" width="76" height="9" fill="#FFD23F" stroke="${INK}" stroke-width="3"/>`,
        cappello: `<path d="M62 46 L66 10 L82 28 L100 4 L118 28 L134 10 L138 46 Z" fill="#FFD23F" ${O}/>
                   <circle cx="100" cy="34" r="6" fill="#FF5D8A" ${O} stroke-width="3"/><circle cx="76" cy="38" r="4" fill="#3FB8FF"/><circle cx="124" cy="38" r="4" fill="#4CD08A"/>` };
    case 'scienziato':
      return { ...T, maglia: '#3FB8FF', maniche: '#F4F1FA', pantaloni: '#3A3348', scarpe: '#3A3348',
        torso: `<path d="M66 140 Q68 130 82 130 L92 196 L64 196 Z" fill="#F4F1FA" ${O} stroke-width="4"/><path d="M134 140 Q132 130 118 130 L108 196 L136 196 Z" fill="#F4F1FA" ${O} stroke-width="4"/>
                <rect x="116" y="150" width="12" height="8" rx="2" fill="#4F6BFF" stroke="${INK}" stroke-width="2.5"/>`,
        cappello: `<path d="M44 62 Q100 50 156 62" fill="none" stroke="${INK}" stroke-width="12"/><path d="M44 62 Q100 50 156 62" fill="none" stroke="#8B7FA8" stroke-width="5"/>
                   <circle cx="78" cy="50" r="14" fill="#BDE6FF" ${O} stroke-width="4"/><circle cx="122" cy="50" r="14" fill="#BDE6FF" ${O} stroke-width="4"/>`,
        mano: `<path d="M152 196 L160 166 L170 166 L178 196 Z" fill="#7CF0B0" ${O} stroke-width="4"/><rect x="158" y="156" width="14" height="12" fill="#F4F1FA" ${O} stroke-width="3.5"/>` };
    case 'calciatore':
      return { ...T, maglia: '#3FB8FF', maniche: '#3FB8FF', pantaloni: '#F4F1FA', scarpe: '#1B1530', gambeCorte: true,
        torso: `<text x="100" y="180" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="30" fill="#fff" stroke="${INK}" stroke-width="3" paint-order="stroke">10</text>`,
        calze: '#3FB8FF' };
  }
  return { ...T };
}

// ------------------------------------------------------------
//  EMOTE -> espressione
// ------------------------------------------------------------
const FACCE = {
  idle: { occhi: 'normali', bocca: 'sorriso' },
  saluto: { occhi: 'felici', bocca: 'aperta' },
  esulta: { occhi: 'felici', bocca: 'aperta', sopracciglia: 'alzate' },
  balla: { occhi: 'felici', bocca: 'lingua' },
  ride: { occhi: 'chiusi', bocca: 'aperta', sopracciglia: 'alzate' },
  pensa: { occhi: 'normali', bocca: 'o', sopracciglia: 'tristi' },
  triste: { occhi: 'normali', bocca: 'triste', sopracciglia: 'tristi', lacrima: true },
  arrabbiato: { occhi: 'normali', bocca: 'denti', sopracciglia: 'arrabbiate', goccia: true },
  sorpreso: { occhi: 'sorpresi', bocca: 'o', sopracciglia: 'alzate' },
};

// ------------------------------------------------------------
//  RENDER INTERO
// ------------------------------------------------------------
export function render(p0 = {}, opts = {}) {
  const p = { pelle: 'rosea', capelli: 'corti', coloreCapelli: 'castano', barba: 'nessuna', occhiali: 'nessuno', maglia: 'azzurro', pantaloni: 'jeans', scarpe: 'bianco', costume: 'nessuno', ...p0 };
  const id = 'u' + (++uid);
  const skin = PELLE[p.pelle] || p.pelle;
  const emote = opts.emote || 'idle';
  const f = { ...(FACCE[emote] || FACCE.idle), ...(opts.faccia || {}) };
  const cos = costume(p);
  const shirt = cos.maglia || COLORI_VESTITI[p.maglia] || p.maglia;
  const sleeve = cos.maniche || shirt;
  const pants = cos.pantaloni || COLORI_VESTITI[p.pantaloni] || p.pantaloni;
  const shoes = cos.scarpe || COLORI_VESTITI[p.scarpe] || p.scarpe;
  const hair = capelli(p);
  const face = faccia(p, f, skin);
  const fix = s => (s || '').replace(/CLIP/g, id + 'c').replace(/SKIN/g, skin);

  // gambe
  const legs = cos.gambeCorte
    ? `${limb('M88 198 L87 226', skin, 14)}${limb('M112 198 L113 226', skin, 14)}
       ${limb('M87 214 L87 226', cos.calze, 15)}${limb('M113 214 L113 226', cos.calze, 15)}
       <path d="M70 192 L130 192 L132 210 L104 210 L100 202 L96 210 L68 210 Z" fill="${pants}" ${O}/>`
    : `${limb('M88 196 L87 226', pants, 17)}${limb('M112 196 L113 226', pants, 17)}`;
  const feet = `<ellipse cx="85" cy="232" rx="15" ry="8.5" fill="${shoes}" ${O}/><ellipse cx="115" cy="232" rx="15" ry="8.5" fill="${shoes}" ${O}/>
                <path d="M76 229 Q82 226 88 227" stroke="#fff" stroke-width="3" opacity=".5" fill="none" stroke-linecap="round"/>`;

  const torsoPath = `M66 140 Q66 131 78 130 L122 130 Q134 131 134 140 L138 196 Q138 204 130 204 L70 204 Q62 204 62 196 Z`;
  const torso = `<path d="${torsoPath}" fill="${shirt}" ${O}/>
                 <path d="M122 140 L126 196" stroke="${dark(shirt, .12)}" stroke-width="8" stroke-linecap="round" opacity=".6"/>
                 ${fix(cos.torso)}`;

  const arm = (side) => {
    const L = side === 'L';
    const d = L ? 'M71 142 L58 182' : 'M129 142 L142 182';
    const hx = L ? 56 : 144, hy = 187;
    return `<g class="arm-${side}">${limb(d, sleeve, 17)}<circle cx="${hx}" cy="${hy}" r="9" fill="${skin}" ${O} stroke-width="4.5"/>${!L ? fix(cos.mano) : ''}</g>`;
  };

  const hideHair = cos.nascondiCapelli;
  const headFill = `<ellipse cx="100" cy="82" rx="58" ry="54" fill="${skin}" ${O}/>
                    <path d="M58 104 Q62 126 86 133" fill="none" stroke="${dark(skin, .12)}" stroke-width="7" stroke-linecap="round" opacity=".5"/>`;
  const ears = `<circle cx="43" cy="92" r="11" fill="${skin}" ${O}/><circle cx="157" cy="92" r="11" fill="${skin}" ${O}/>
                <path d="M41 88 Q46 92 42 97" fill="none" stroke="${dark(skin, .3)}" stroke-width="3" stroke-linecap="round"/>`;
  let faceParts = face.blush + (cos.nascondiBocca ? '' : face.nose) + barba(p) + (cos.nascondiBocca ? '' : face.mouth) + face.brows + face.eyes + face.extra;
  if (cos.occhiSopra) faceParts = face.blush + face.nose + barba(p) + face.mouth + fix(cos.faccia) + face.eyes + face.extra;
  else faceParts += fix(cos.faccia);

  const head = `<g class="head">
      ${hideHair ? '' : hair.back}
      ${ears}${headFill}
      ${faceParts}
      ${hideHair ? '' : hair.front}
      ${fix(cos.cappuccio)}
      ${cos.nascondiCapelli && cos.cappuccio && p.costume === 'ninja' ? face.brows + face.eyes : ''}
      ${occhiali(p)}
      ${fix(cos.cappello)}
      ${fix(cos.collo)}
      ${fix(cos.sopra)}
    </g>`;

  const size = opts.size || 200;
  const ratio = 270 / 200;
  return `<svg class="umano em-${emote}" width="${size}" height="${size * ratio}" viewBox="0 -20 200 270" xmlns="http://www.w3.org/2000/svg">
    <ellipse class="ombra" cx="100" cy="240" rx="46" ry="7" fill="#000" opacity=".22"/>
    <g class="corpo">
      ${fix(cos.dietro)}
      <g class="gambe">${legs}${feet}</g>
      <g class="busto">${torso}</g>
      ${head}
      ${arm('L')}${arm('R')}
    </g>
  </svg>`;
}

// ------------------------------------------------------------
//  MEZZO BUSTO NEL CERCHIO
// ------------------------------------------------------------
export function renderBust(p, opts = {}) {
  const size = opts.size || 120;
  const id = 'b' + (++uid);
  const bg = opts.bg || '#3FB8FF';
  // prende l'SVG intero e lo inquadra su testa e spalle
  const full = render(p, { emote: opts.emote || 'idle', faccia: opts.faccia });
  const inner = full.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace('class="ombra"', 'class="ombra" style="display:none"');
  return `<svg class="umano-busto ${opts.animato === false ? '' : 'em-idle'}" width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="${id}"><circle cx="100" cy="100" r="96"/></clipPath>
      <radialGradient id="${id}g" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="${light(bg, .35)}"/><stop offset="1" stop-color="${bg}"/></radialGradient></defs>
    <circle cx="100" cy="100" r="96" fill="url(#${id}g)"/>
    <g clip-path="url(#${id})"><g transform="translate(100 112) scale(1.12) translate(-100 -88)">${inner}</g></g>
    <circle cx="100" cy="100" r="96" fill="none" stroke="${INK}" stroke-width="7"/>
  </svg>`;
}
