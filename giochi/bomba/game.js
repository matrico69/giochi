// ============================================================
//  BOMBA 💣  — disinnesco COOPERATIVO
//  Un artificiere (a turno) ha la bomba sul telefono, ma NON sa
//  come si disinnesca. Gli altri hanno sul telefono le pagine del
//  manuale (ognuno pagine DIVERSE) e non vedono la bomba (sulla TV
//  di base si vedono solo timer, errori e quali moduli ci sono).
//  Si parla, si urla, si taglia il filo giusto.
//  10 moduli: fili, pulsante, simboli, interruttori, labirinto,
//  codice, sequenza, parole, manopola, password. Le regole usano
//  anche gli INDICATORI della bomba: numero di serie, batterie, spie.
//  3 errori = BOOM; ogni errore fa correre il timer più veloce.
//  Le regole sono scritte UNA volta qui sotto (testo + funzione):
//  sono originali (ispirate al genere 'parla e nessuno esplode').
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const caso = a => a[Math.floor(Math.random() * a.length)];
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// numeri casuali "fissi" (uguali su TV e telefoni): servono per labirinti e liste del manuale
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- indicatori della bomba ----------------
const SPIE = ['FRK', 'CAR', 'SIG', 'NSA', 'BOB'];
const ultimaCifra = s => Number([...s].reverse().find(c => /\d/.test(c)));
const vocale = s => /[AEIOU]/.test(s);
const spia = (b, n) => b.spie.some(x => x.n === n && x.on);
function nuovaBombaCtx() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXZ', D = '0123456789';
  const ser = caso(L) + Array.from({ length: 4 }, () => caso(Math.random() < .5 ? L : D)).join('') + caso(D);
  const spie = shuffle(SPIE).slice(0, 1 + Math.floor(Math.random() * 3)).map(n => ({ n, on: Math.random() < .55 }));
  return { ser, batterie: Math.floor(Math.random() * 5), spie, errori: 0 };
}

// ============================================================
//  MODULI: crea / soluzione / manuale / vista
// ============================================================
const COLORI = { rosso: '#FF4D4D', blu: '#3E8BFF', giallo: '#FFD23C', bianco: '#F4F4F4', nero: '#2B2B2B', verde: '#3DDC97' };
const NOMI_COL = { rosso: 'ROSSO', blu: 'BLU', giallo: 'GIALLO', bianco: 'BIANCO', nero: 'NERO', verde: 'VERDE' };
const ORD = ['primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto'];

// ---- FILI
function soluzioneFili(c, b) {
  const n = c.length, conta = col => c.filter(x => x === col).length, ultimo = col => c.lastIndexOf(col);
  if (n === 3) {
    if (conta(c[0]) === 3) return 0;
    if (c.some(x => conta(x) === 2)) return c.findIndex(x => conta(x) === 1);
    if (c.includes('nero')) return c.indexOf('nero');
    return 1;
  }
  if (n === 4) { if (b.batterie >= 2) return 3; if (c.includes('giallo')) return c.indexOf('giallo'); if (ultimaCifra(b.ser) % 2 === 1) return 2; return 0; }
  if (n === 5) { if (spia(b, 'FRK')) return 3; if (conta('rosso') > conta('blu')) return ultimo('rosso'); if (!c.includes('bianco')) return 1; return c.indexOf('bianco'); }
  if (vocale(b.ser)) return 4;
  if (conta('nero') === 1) { const i = c.indexOf('nero'); return i === 0 ? 5 : i - 1; }
  return 1;
}
const MANUALE_FILI = [
  ['3 FILI', ['Se sono tutti e 3 dello STESSO colore → taglia il PRIMO.', 'Altrimenti, se due sono uguali → taglia quello di colore DIVERSO.', 'Altrimenti, se c\'è un filo NERO → taglia il NERO.', 'Altrimenti → taglia il SECONDO.']],
  ['4 FILI', ['Se la bomba ha 2 o più BATTERIE → taglia l\'ULTIMO.', 'Altrimenti, se c\'è un filo GIALLO → taglia il primo GIALLO.', 'Altrimenti, se il numero di serie finisce con una cifra DISPARI → taglia il TERZO.', 'Altrimenti → taglia il PRIMO.']],
  ['5 FILI', ['Se la spia FRK è ACCESA → taglia il QUARTO.', 'Altrimenti, se ci sono più fili ROSSI che BLU → taglia l\'ultimo ROSSO.', 'Altrimenti, se non c\'è nessun filo BIANCO → taglia il SECONDO.', 'Altrimenti → taglia il primo BIANCO.']],
  ['6 FILI', ['Se nel numero di serie c\'è una VOCALE (A E I O U) → taglia il QUINTO.', 'Altrimenti, se c\'è UN SOLO filo NERO → taglia quello SUBITO PRIMA del nero (se il nero è il primo, taglia l\'ultimo).', 'Altrimenti → taglia il SECONDO.']],
];

// ---- PULSANTE
const P_COL = ['rosso', 'blu', 'giallo', 'bianco'];
const P_SCR = ['PREMI', 'TIENI', 'BOOM', 'ANNULLA', 'NON TOCCARE'];
function pulsanteDaTenere(colore, scritta, b) {
  if (scritta === 'ANNULLA' && spia(b, 'CAR')) return true;
  if (b.batterie > 2) return false;
  if (colore === 'bianco') return true;
  if (scritta === 'BOOM' || scritta === 'NON TOCCARE') return false;
  if (colore === 'rosso') return true;
  return false;
}
const STRISCE = { bianco: '1', giallo: '5', blu: '3', rosso: '4' };
const MANUALE_PULSANTE = [
  'Se c\'è scritto ANNULLA e la spia CAR è ACCESA → TIENILO PREMUTO.',
  'Altrimenti, se la bomba ha PIÙ DI 2 batterie → premi e LASCIA SUBITO.',
  'Altrimenti, se il pulsante è BIANCO → TIENILO PREMUTO.',
  'Altrimenti, se c\'è scritto BOOM o NON TOCCARE → premi e LASCIA SUBITO.',
  'Altrimenti, se il pulsante è ROSSO → TIENILO PREMUTO.',
  'Altrimenti → premi e LASCIA SUBITO.',
];
const MANUALE_STRISCIA = 'Se lo tieni premuto, dopo un attimo si accende una STRISCIA colorata. Lascialo quando nel timer compare la cifra giusta: BIANCA → 1 · GIALLA → 5 · BLU → 3 · ROSSA → 4.';

// ---- SIMBOLI
const COLONNE = [
  ['🐙', '🔺', '🌀', '🍄', '⚓', '🦷', '🧊'],
  ['🌀', '🎲', '🐙', '🪐', '🔔', '🧲', '🌶️'],
  ['🎲', '🦷', '🌵', '🪐', '🧿', '🍄', '🦆'],
  ['🔔', '⚓', '🧿', '🦴', '🌵', '🎈', '🧊'],
  ['🧲', '🦴', '🔺', '🎈', '🪁', '🌙', '🦆'],
  ['🌶️', '🪁', '🍄', '🌙', '🐙', '🔔', '🎈'],
];

// ---- INTERRUTTORI
const INTERRUTTORI = [['A–E', [1, 0, 1, 0, 1]], ['F–J', [1, 1, 0, 0, 1]], ['K–O', [0, 1, 1, 0, 0]], ['P–T', [1, 0, 0, 1, 1]], ['U–Z', [0, 0, 1, 1, 0]]];
function obiettivoInterruttori(b) {
  const i = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(b.ser[0]);
  let p = INTERRUTTORI[Math.min(4, Math.floor(i / 5))][1].map(Boolean);
  if (b.ser.includes('7')) p = p.map(x => !x);
  if (b.batterie >= 3) p = [p[4], ...p.slice(0, 4)];
  return p;
}

// ---- LABIRINTO (6 labirinti 6×6 fissi, riconoscibili dai due cerchi ◎)
const LN = 6;
const LABIRINTI = (() => {
  const rnd = mulberry(20261211), out = [], usati = new Set();
  for (let k = 0; k < 6; k++) {
    const vis = Array(LN * LN).fill(false), aperti = new Set(), st = [Math.floor(rnd() * LN * LN)];
    vis[st[0]] = true;
    while (st.length) {
      const c = st[st.length - 1], x = c % LN, y = Math.floor(c / LN);
      const vic = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < LN && b < LN && !vis[b * LN + a]);
      if (!vic.length) { st.pop(); continue; }
      const [a, b] = vic[Math.floor(rnd() * vic.length)], n = b * LN + a;
      vis[n] = true; aperti.add(Math.min(c, n) + '-' + Math.max(c, n)); st.push(n);
    }
    let segni;
    do { segni = [Math.floor(rnd() * LN * LN), Math.floor(rnd() * LN * LN)]; } while (segni[0] === segni[1] || usati.has(segni[0]) || usati.has(segni[1]));
    segni.forEach(s => usati.add(s));
    out.push({ aperti, segni });
  }
  return out;
})();
const passa = (lab, a, b) => LABIRINTI[lab].aperti.has(Math.min(a, b) + '-' + Math.max(a, b));
const DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
function distanze(lab, da) {
  const d = Array(LN * LN).fill(-1), q = [da]; d[da] = 0;
  while (q.length) { const c = q.shift(), x = c % LN, y = Math.floor(c / LN); for (const [dx, dy] of Object.values(DIR)) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= LN || b >= LN) continue; const n = b * LN + a; if (d[n] < 0 && passa(lab, c, n)) { d[n] = d[c] + 1; q.push(n); } } }
  return d;
}

// ---- CODICE (tastierino)
const PAROLE_CODICE = { GATTO: '172', SEDIA: '405', LIMONE: '938', PIANO: '261', NUVOLA: '517', TROMBA: '846', CANDELA: '390', ZAINO: '653', MATITA: '084', CANGURO: '729' };
function codiceGiusto(parola, b) {
  let c = PAROLE_CODICE[parola] + (vocale(b.ser) ? String(ultimaCifra(b.ser)) : String(b.batterie));
  if (spia(b, 'SIG')) c = [...c].reverse().join('');
  return c;
}

// ---- SEQUENZA (colori che lampeggiano)
const SEQ_COL = ['rosso', 'blu', 'verde', 'giallo'];
const SEQ_TAB = {   // [vocale sì/no][errori 0/1/2][colore che lampeggia] = colore da premere
  si: [{ rosso: 'blu', blu: 'rosso', verde: 'giallo', giallo: 'verde' }, { rosso: 'giallo', blu: 'verde', verde: 'blu', giallo: 'rosso' }, { rosso: 'verde', blu: 'rosso', verde: 'giallo', giallo: 'blu' }],
  no: [{ rosso: 'blu', blu: 'giallo', verde: 'verde', giallo: 'rosso' }, { rosso: 'rosso', blu: 'blu', verde: 'giallo', giallo: 'verde' }, { rosso: 'giallo', blu: 'verde', verde: 'rosso', giallo: 'blu' }],
};
const seqDaPremere = (col, b) => SEQ_TAB[vocale(b.ser) ? 'si' : 'no'][Math.min(2, b.errori)][col];

// ---- PAROLE (chi legge cosa?)
const P_DISPLAY = { 'SÌ': 2, 'SI': 5, "C'È": 1, 'CE': 4, 'NIENTE': 3, 'VUOTO': 0, 'LETTO': 5, 'LETTA': 2, 'NO': 0, 'NON': 3, 'OK': 4, 'SCRITTO': 1 };
const P_BOTTONI = ['PRONTO', 'PRIMO', 'NO', 'VUOTO', 'NIENTE', 'SÌ', 'COSA', 'EHM', 'SINISTRA', 'DESTRA', 'SOPRA', 'ASPETTA', 'OK', 'CHE', 'CHI', 'FATTO'];
const POSIZIONI = ['in alto a sinistra', 'in alto a destra', 'al centro a sinistra', 'al centro a destra', 'in basso a sinistra', 'in basso a destra'];
const P_LISTE = (() => {
  const rnd = mulberry(1610), L = {};
  for (const w of P_BOTTONI) { const altri = shuffle(P_BOTTONI.filter(x => x !== w), rnd).slice(0, 7); altri.splice(Math.floor(rnd() * 8), 0, w); L[w] = altri; }
  return L;
})();
function nuoveParole() {
  const display = caso(Object.keys(P_DISPLAY));
  const bottoni = shuffle(P_BOTTONI).slice(0, 6);
  const letta = bottoni[P_DISPLAY[display]];
  const giusta = P_LISTE[letta].find(w => bottoni.includes(w));
  return { display, bottoni, _giusta: bottoni.indexOf(giusta) };
}

// ---- MANOPOLA
const M_DIR = ['SU', 'DESTRA', 'GIÙ', 'SINISTRA'];
const M_SCHEMI = [   // 12 luci (2 file da 6) → posizione
  ['SU', '101001011010'], ['SU', '011100100101'], ['DESTRA', '110010001111'], ['DESTRA', '001011110010'],
  ['GIÙ', '100110010011'], ['GIÙ', '010101101100'], ['SINISTRA', '111000010110'], ['SINISTRA', '000111101001'],
];

// ---- PASSWORD
const PASSWORD = ['CARTA', 'PASTA', 'LUNGO', 'NOTTE', 'PORTA', 'MONTE', 'FIUME', 'BOSCO', 'PIANO', 'SALSA', 'VENTO', 'FUOCO', 'TORTA', 'PALLA', 'SEDIA', 'TETTO', 'RUOTA', 'GATTO', 'LATTE', 'FERRO', 'CUORE', 'SPADA', 'LIBRO', 'FORNO', 'PESCE', 'BARCA', 'NONNA', 'TRENO', 'CIELO', 'PIZZA'];
const formabili = colonne => PASSWORD.filter(w => [...w].every((ch, k) => colonne[k].includes(ch)));

// ---------------- registro dei moduli ----------------
const MOD = {
  fili: { nome: 'Fili', e: '✂️',
    crea(b) { const n = 3 + Math.floor(Math.random() * 4); const colori = Array.from({ length: n }, () => caso(['rosso', 'blu', 'giallo', 'bianco', 'nero'])); return { colori, tagliati: [], _giusto: soluzioneFili(colori, b) }; },
    sol: m => `taglia il ${ORD[m._giusto]} (${NOMI_COL[m.colori[m._giusto]]})`,
    input(m, d) { if (d.a !== 'taglia') return; const k = Number(d.k); if (m.tagliati.includes(k) || !(k >= 0 && k < m.colori.length)) return; m.tagliati.push(k); return k === m._giusto ? 'ok' : 'err'; },
  },
  pulsante: { nome: 'Pulsante', e: '🔴',
    crea(b) { const colore = caso(P_COL), scritta = caso(P_SCR); return { colore, scritta, striscia: null, _tieni: pulsanteDaTenere(colore, scritta, b) }; },
    sol: m => m._tieni ? 'tieni premuto (striscia)' : 'premi e lascia',
  },
  simboli: { nome: 'Simboli', e: '🔣',
    crea() { for (;;) { const col = caso(COLONNE), scelti = shuffle(col).slice(0, 4); if (COLONNE.filter(c => scelti.every(s => c.includes(s))).length !== 1) continue; return { mostrati: shuffle(scelti), premuti: [], _giusto: col.filter(s => scelti.includes(s)) }; } },
    sol: m => m._giusto.join(' '),
    input(m, d) { if (d.a !== 'simbolo' || !m.mostrati.includes(d.s) || m.premuti.includes(d.s)) return; if (m._giusto[m.premuti.length] === d.s) { m.premuti.push(d.s); return m.premuti.length === 4 ? 'ok' : 'agg'; } m.premuti = []; return 'err'; },
  },
  interruttori: { nome: 'Interruttori', e: '🎚️',
    crea(b) { const ob = obiettivoInterruttori(b); let stato; do { stato = Array.from({ length: 5 }, () => Math.random() < .5); } while (stato.every((x, i) => x === ob[i])); return { stato, _ob: ob }; },
    sol: m => m._ob.map(x => x ? '↑' : '↓').join(' '),
    input(m, d) { if (d.a === 'leva') { const k = Number(d.k); if (k >= 0 && k < 5) { m.stato[k] = !m.stato[k]; return 'agg'; } return; } if (d.a === 'conferma') return m.stato.every((x, i) => x === m._ob[i]) ? 'ok' : 'err'; },
  },
  labirinto: { nome: 'Labirinto', e: '🌀',
    crea() { const lab = Math.floor(Math.random() * 6); for (;;) { const pos = Math.floor(Math.random() * 36), meta = Math.floor(Math.random() * 36); if (distanze(lab, pos)[meta] >= 7) return { lab, pos, meta, segni: LABIRINTI[lab].segni }; } },
    sol: m => `labirinto ${m.lab + 1}`,
    input(m, d) { if (d.a !== 'muovi' || !DIR[d.k]) return; const x = m.pos % LN, y = Math.floor(m.pos / LN), [dx, dy] = DIR[d.k], a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= LN || b >= LN) return 'err'; const n = b * LN + a; if (!passa(m.lab, m.pos, n)) return 'err'; m.pos = n; return n === m.meta ? 'ok' : 'agg'; },
  },
  codice: { nome: 'Codice', e: '🔢',
    crea(b) { const parola = caso(Object.keys(PAROLE_CODICE)); return { parola, scritto: '', _codice: codiceGiusto(parola, b) }; },
    sol: m => m._codice,
    input(m, d) { if (d.a === 'cifra' && /^\d$/.test(d.k) && m.scritto.length < 4) { m.scritto += d.k; return 'agg'; } if (d.a === 'cancella') { m.scritto = ''; return 'agg'; } if (d.a === 'invia') { const ok = m.scritto === m._codice; m.scritto = ''; return ok ? 'ok' : 'err'; } },
  },
  sequenza: { nome: 'Sequenza', e: '🚦',
    crea() { return { seq: Array.from({ length: 4 }, () => caso(SEQ_COL)), fase: 1, premuti: 0 }; },
    sol: (m, b) => m.seq.slice(0, m.fase + 1).map(c => NOMI_COL[seqDaPremere(c, b)]).join(' → ') + ` (passo ${m.fase}/3)`,
    input(m, d, b) { if (d.a !== 'colore' || !SEQ_COL.includes(d.k)) return; if (d.k !== seqDaPremere(m.seq[m.premuti], b)) { m.premuti = 0; return 'err'; } m.premuti++; if (m.premuti > m.fase) { m.premuti = 0; m.fase++; if (m.fase > 3) return 'ok'; } return 'agg'; },
  },
  parole: { nome: 'Parole', e: '💬',
    crea() { return { ...nuoveParole(), passo: 1 }; },
    sol: m => `premi ${m.bottoni[m._giusta]} (passo ${m.passo}/2)`,
    input(m, d) { if (d.a !== 'parola') return; const k = Number(d.k); if (!(k >= 0 && k < 6)) return; if (k !== m._giusta) { Object.assign(m, nuoveParole()); return 'err'; } if (m.passo >= 2) return 'ok'; m.passo++; Object.assign(m, nuoveParole()); return 'agg'; },
  },
  manopola: { nome: 'Manopola', e: '🎛️',
    crea() { const [dir, luci] = caso(M_SCHEMI); let gira; do { gira = Math.floor(Math.random() * 4); } while (M_DIR[gira] === dir); return { luci, gira, _dir: dir }; },
    sol: m => `metti su ${m._dir}`,
    input(m, d) { if (d.a === 'gira') { m.gira = (m.gira + 1) % 4; return 'agg'; } if (d.a === 'conferma') return M_DIR[m.gira] === m._dir ? 'ok' : 'err'; },
  },
  password: { nome: 'Password', e: '🔤',
    crea() {
      const AL = 'ABCDEFGHILMNOPRSTUVZ';
      for (;;) {
        const w = caso(PASSWORD);
        const colonne = [...w].map(ch => shuffle([ch, ...shuffle([...AL].filter(x => x !== ch)).slice(0, 4)]));
        if (formabili(colonne).length !== 1) continue;
        const idx = colonne.map(() => Math.floor(Math.random() * 5));
        if (idx.every((x, k) => colonne[k][x] === w[k])) continue;
        return { colonne, idx, _w: w };
      }
    },
    sol: m => m._w,
    input(m, d) { if (d.a === 'lettera') { const k = Number(d.k); if (!(k >= 0 && k < 5)) return; m.idx[k] = (m.idx[k] + (d.v < 0 ? 4 : 1)) % 5; return 'agg'; } if (d.a === 'invia') return m.idx.map((x, k) => m.colonne[k][x]).join('') === m._w ? 'ok' : 'err'; },
  },
};
const TIPI = Object.keys(MOD);
const pubblico = m => Object.fromEntries(Object.entries(m).filter(([k]) => !k.startsWith('_')));

// ---------------- pagine del manuale ----------------
function paginaManuale(t, esc) {
  const ol = l => `<ol>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
  const P = {
    fili: () => `<p class="bop-n">Taglia UN SOLO filo. I fili si contano dall'alto (1) in giù. Conta quanti sono, poi:</p>${MANUALE_FILI.map(([tit, r]) => `<h4>${tit}</h4>${ol(r)}`).join('')}`,
    pulsante: () => `${ol(MANUALE_PULSANTE)}<p class="bop-n">${esc(MANUALE_STRISCIA)}</p><p class="bop-n">Le BATTERIE e le SPIE (con le loro lettere) sono scritte in cima al telefono di chi disinnesca: chiediglielo!</p>`,
    simboli: () => `<p class="bop-n">Sulla bomba ci sono 4 simboli. Solo UNA di queste colonne li contiene tutti e 4: premili nell'ordine della colonna, dall'alto in basso. Un errore azzera i simboli premuti.</p><div class="bop-col">${COLONNE.map((c, i) => `<div><b>${i + 1}</b>${c.map(s => `<span>${s}</span>`).join('')}</div>`).join('')}</div>`,
    interruttori: () => `<p class="bop-n">Guarda la PRIMA LETTERA del numero di serie e metti le 5 leve così (↑ su, ↓ giù), poi CONFERMA.</p><table class="bop-tab bop-int">${INTERRUTTORI.map(([l, p]) => `<tr><td>${l}</td><td>${p.map(x => x ? '↑' : '↓').join(' ')}</td></tr>`).join('')}</table>${ol(['Se nel numero di serie c\'è un 7 → inverti TUTTE le leve (↑ diventa ↓).', 'Poi, se la bomba ha 3 o più BATTERIE → sposta lo schema di un posto verso DESTRA (l\'ultima leva diventa la prima).'])}`,
    labirinto: () => `<p class="bop-n">Chi disinnesca vede due cerchi ◎, la sua posizione ⬜ e il traguardo 🔺, ma NON i muri. Trova il labirinto con i due ◎ nello stesso posto e guidalo con SU / GIÙ / DESTRA / SINISTRA. Sbattere contro un muro = errore. (Righe e colonne si contano da 1, partendo in alto a sinistra.)</p><div class="bop-labs">${LABIRINTI.map((L, k) => `<div class="bop-lab"><b>${k + 1}</b><div class="bop-lgrid">${Array.from({ length: LN * LN }, (_, c) => { const x = c % LN, y = Math.floor(c / LN); const cl = [y === 0 || !passa(k, c, c - LN) ? 'mt' : '', x === LN - 1 || !passa(k, c, c + 1) ? 'mr' : '', y === LN - 1 || !passa(k, c, c + LN) ? 'mb' : '', x === 0 || !passa(k, c, c - 1) ? 'ml' : ''].join(' '); return `<i class="${cl}">${L.segni.includes(c) ? '◎' : ''}</i>`; }).join('')}</div></div>`).join('')}</div>`,
    codice: () => `<p class="bop-n">Sullo schermo del tastierino c'è una PAROLA. Trova le sue 3 cifre:</p><table class="bop-tab">${Object.entries(PAROLE_CODICE).map(([w, c]) => `<tr><td>${w}</td><td>${c}</td></tr>`).join('')}</table>${ol(['Aggiungi una 4ª cifra in fondo: se nel numero di serie c\'è una VOCALE → l\'ULTIMA CIFRA del numero di serie; altrimenti → il NUMERO DI BATTERIE.', 'Se la spia SIG è ACCESA → il codice va scritto AL CONTRARIO.', 'Scrivilo e premi INVIA. Sbagliato = errore.'])}`,
    sequenza: () => { const tab = k => `<table class="bop-tab bop-seq"><tr><th>lampeggia</th>${['0 errori', '1 errore', '2 errori'].map(x => `<th>${x}</th>`).join('')}</tr>${SEQ_COL.map(c => `<tr><td><i style="--c:${COLORI[c]}"></i>${NOMI_COL[c]}</td>${SEQ_TAB[k].map(r => `<td><i style="--c:${COLORI[r[c]]}"></i>${NOMI_COL[r[c]]}</td>`).join('')}</tr>`).join('')}</table>`;
      return `<p class="bop-n">Il modulo fa lampeggiare dei colori. Per OGNI colore che lampeggia, chi disinnesca deve premere un altro colore, in ordine. Ogni volta che ce la fa, la sequenza si allunga (3 passi). La tabella dipende dagli ERRORI fatti finora!</p><h4>Numero di serie CON una vocale</h4>${tab('si')}<h4>Numero di serie SENZA vocali</h4>${tab('no')}`; },
    parole: () => `<p class="bop-n">Passo 1: guarda la parola sullo SCHERMO e scopri quale bottone leggere.</p><table class="bop-tab bop-par">${Object.entries(P_DISPLAY).map(([w, p]) => `<tr><td>«${esc(w)}»</td><td>leggi il bottone ${POSIZIONI[p]}</td></tr>`).join('')}</table><p class="bop-n">Passo 2: trova qui sotto la parola di quel bottone. Premi la PRIMA parola della sua lista che c'è tra i 6 bottoni. Da fare 2 volte.</p><div class="bop-liste">${P_BOTTONI.map(w => `<div><b>${esc(w)}</b><span>${P_LISTE[w].map(esc).join(', ')}</span></div>`).join('')}</div>`,
    manopola: () => `<p class="bop-n">Sopra la manopola ci sono 12 luci su due file (● accesa, ○ spenta). Trova lo schema, gira la manopola nella posizione giusta e CONFERMA.</p><div class="bop-man-sch">${M_SCHEMI.map(([d, l]) => `<div><span>${[l.slice(0, 6), l.slice(6)].map(r => `<em>${[...r].map(x => x === '1' ? '●' : '○').join(' ')}</em>`).join('')}</span><b>→ ${d}</b></div>`).join('')}</div>`,
    password: () => `<p class="bop-n">5 rotelle di lettere: con ▲ ▼ si cambia la lettera di ogni colonna. Solo UNA di queste parole si può comporre: componila e premi INVIA.</p><div class="bop-pw">${PASSWORD.map(w => `<span>${w}</span>`).join('')}</div><p class="bop-n">Consiglio: fatevi dire le lettere della PRIMA colonna e cancellate le parole impossibili.</p>`,
  };
  return `<section><h2>${MOD[t].e} ${MOD[t].nome}</h2>${P[t]()}</section>`;
}

// ---------------- come si vede un modulo (telefono dell'artificiere e TV) ----------------
function vistaModulo(m, esc, gioca) {
  const D = (a, extra = '', dis = false) => gioca ? `data-i="${m.i}" data-a="${a}" ${extra} ${dis || m.risolto ? 'disabled' : ''}` : 'disabled';
  switch (m.tipo) {
    case 'fili': return `<div class="bm-fili">${m.colori.map((c, i) => `<button class="${m.tagliati.includes(i) ? 'tagliato' : ''}" ${D('taglia', `data-k="${i}"`, m.tagliati.includes(i))} style="--c:${COLORI[c]}"><span>${i + 1}</span><i></i><em>✂️</em></button>`).join('')}</div>`;
    case 'pulsante': return `<div class="bm-puls"><button class="bm-tasto" ${gioca ? `data-i="${m.i}"` : ''} style="--c:${COLORI[m.colore]}" ${!gioca || m.risolto ? 'disabled' : ''}><b>${m.scritta}</b></button><div class="bm-striscia" style="--c:${m.striscia ? COLORI[m.striscia] : '#333'}"></div></div>`;
    case 'simboli': return `<div class="bm-simb">${m.mostrati.map(s => `<button ${D('simbolo', `data-s="${s}"`)} class="${m.premuti.includes(s) ? 'ok' : ''}">${s}</button>`).join('')}</div>`;
    case 'interruttori': return `<div class="bm-int">${m.stato.map((v, k) => `<button ${D('leva', `data-k="${k}"`)} class="${v ? 'su' : 'giu'}"><i></i></button>`).join('')}</div><button class="bm-conf" ${D('conferma')}>✔️ CONFERMA</button>`;
    case 'labirinto': return `<div class="bm-lab">${Array.from({ length: 36 }, (_, c) => `<i class="${c === m.pos ? 'io' : ''} ${c === m.meta ? 'meta' : ''}">${c === m.pos ? '⬜' : c === m.meta ? '🔺' : m.segni.includes(c) ? '◎' : '·'}</i>`).join('')}</div><div class="bm-frecce"><span></span><button ${D('muovi', 'data-k="u"')}>▲</button><span></span><button ${D('muovi', 'data-k="l"')}>◀</button><span></span><button ${D('muovi', 'data-k="r"')}>▶</button><span></span><button ${D('muovi', 'data-k="d"')}>▼</button><span></span></div>`;
    case 'codice': return `<div class="bm-schermo">${m.parola}</div><div class="bm-scritto">${(m.scritto || '').padEnd(4, '_').split('').join(' ')}</div><div class="bm-tast">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button ${D('cifra', `data-k="${n}"`)}>${n}</button>`).join('')}<button class="can" ${D('cancella')}>⌫</button><button ${D('cifra', 'data-k="0"')}>0</button><button class="inv" ${D('invia')}>INVIA</button></div>`;
    case 'sequenza': return `<div class="bm-seq" data-seq="${m.seq.slice(0, m.fase + 1).join(',')}">${SEQ_COL.map(c => `<button ${D('colore', `data-k="${c}"`)} data-c="${c}" style="--c:${COLORI[c]}"></button>`).join('')}</div><p class="bm-nota">Passo ${Math.min(3, m.fase)} di 3 · premuti ${m.premuti}/${m.fase + 1}</p>`;
    case 'parole': return `<div class="bm-schermo">${esc(m.display)}</div><div class="bm-parole">${m.bottoni.map((w, k) => `<button ${D('parola', `data-k="${k}"`)}>${esc(w)}</button>`).join('')}</div><p class="bm-nota">Passo ${m.passo} di 2</p>`;
    case 'manopola': return `<div class="bm-luci">${[...m.luci].map(x => `<i class="${x === '1' ? 'on' : ''}"></i>`).join('')}</div><div class="bm-mano"><div class="bm-pomo" style="--g:${m.gira * 90}deg"><i></i></div><small>SU</small></div><div class="bm-mrow"><button ${D('gira')}>↻ GIRA</button><button ${D('conferma')}>✔️ CONFERMA</button></div>`;
    case 'password': return `<div class="bm-pw">${m.colonne.map((col, k) => `<div><button ${D('lettera', `data-k="${k}" data-v="1"`)}>▲</button><b>${col[m.idx[k]]}</b><button ${D('lettera', `data-k="${k}" data-v="-1"`)}>▼</button></div>`).join('')}</div><button class="bm-conf" ${D('invia')}>📨 INVIA</button>`;
  }
  return '';
}
// lampeggi della sequenza (TV e telefono): ritorna la funzione per fermarli
function avviaLampi(radice) {
  const box = radice?.querySelector('.bm-seq'); if (!box) return () => {};
  const seq = box.dataset.seq.split(','); let i = 0, fermo = false;
  const passo = () => {
    if (fermo || !box.isConnected) return;
    if (i >= seq.length) { i = 0; setTimeout(passo, 1500); return; }
    const b = box.querySelector(`[data-c="${seq[i]}"]`); b?.classList.add('lampo');
    setTimeout(() => { b?.classList.remove('lampo'); i++; setTimeout(passo, 300); }, 550);
  };
  setTimeout(passo, 600);
  return () => { fermo = true; };
}
const indicatori = (b) => `<div class="bm-ind"><span class="bm-ser"><small>N. DI SERIE</small><b>${b.ser}</b></span><span class="bm-bat"><small>BATTERIE</small><b>${b.batterie ? '🔋'.repeat(b.batterie) : 'nessuna'}</b></span>${b.spie.map(s => `<span class="bm-spia ${s.on ? 'on' : ''}"><i></i>${s.n}</span>`).join('')}</div>`;

let TENENDO = false;   // telefono: il dito è sul pulsante → non ridisegnare (si perderebbe il rilascio)
let TOK = 0, FERMA_LAMPI = () => {};
let PAG = { seriale: null, i: 0, risolti: [] };   // telefono dell'artificiere: modulo mostrato
let PAGM = { chiave: null, i: 0 };                // telefono degli esperti: pagina del manuale mostrata

export default {
  nome: 'Bomba!',
  icona: '💣',
  colore: '#FF6B4D',
  descrizione: 'Uno ha la bomba, gli altri il manuale (pagine diverse a testa). 10 moduli, batterie, spie e un timer che corre sempre più veloce. Parlate!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,
  senzaPunti: true,   // cooperativo: niente numeri nella barra e niente podio

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const conTel = p => p && !p.local && p.connected !== false;

    let nRound = 3, minuti = 5, livello = 2, tvVisibile = false;
    // 🔁 impostazioni ricordate per la rivincita
    ({ nRound = nRound, minuti = minuti, livello = livello, tvVisibile = tvVisibile } = ctx.ricordo || {});
    ctx.ricorda(() => ({ nRound, minuti, livello, tvVisibile }));
    const LIVELLI = { 1: ['Facile', 3], 2: ['Media', 4], 3: ['Difficile', 5], 4: ['Pazza', 6] };
    let fase = 'impostazioni', round = 0, giocanti = [], artIdx = -1, art = null;
    let B = null, moduli = [], resto = 0, inPausa = false, tInt = null, tieniDa = null, pagine = new Map();
    let fermaLampiTV = () => {};
    const salvate = new Map();
    const pulisci = () => { clearInterval(tInt); fermaLampiTV(); };

    // ---------------- impostazioni ----------------
    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null);
      const n = ctx.players().filter(conTel).length;
      ctx.stage.innerHTML = `<div class="bo"><div class="bo-setup">
        <h1 class="bo-logo">💣 Bomba!</h1>
        <p class="bo-sub">Uno disinnesca, gli altri hanno il manuale: <b>ognuno pagine diverse</b>. Ogni errore fa correre il timer.</p>
        <div class="bo-row">
          <div class="bo-box"><h3>Bombe</h3><div class="bo-seg">${[3, 5, 8].map(k => `<button class="${nRound === k ? 'on' : ''}" data-r="${k}">${k}</button>`).join('')}</div></div>
          <div class="bo-box"><h3>Tempo</h3><div class="bo-seg">${[3, 4, 5, 6].map(k => `<button class="${minuti === k ? 'on' : ''}" data-t="${k}">${k}'</button>`).join('')}</div></div>
        </div>
        <div class="bo-row">
          <div class="bo-box"><h3>Difficoltà</h3><div class="bo-seg">${Object.entries(LIVELLI).map(([k, [t, m]]) => `<button class="${livello === +k ? 'on' : ''}" data-d="${k}">${t} <small>${m} moduli</small></button>`).join('')}</div></div>
          <div class="bo-box"><h3>Bomba sulla TV</h3><div class="bo-seg"><button class="${tvVisibile ? '' : 'on'}" data-v="0">🙈 Nascosta</button><button class="${tvVisibile ? 'on' : ''}" data-v="1">👀 Visibile</button></div></div>
        </div>
        <div class="bo-moduli-elenco">${TIPI.map(t => `<span>${MOD[t].e} ${MOD[t].nome}</span>`).join('')}</div>
        ${n < 2 ? `<p class="bo-warn">Servono almeno 2 telefoni (ora ${n})</p>` : ''}
        <button class="btn big corallo" data-a="via">💣 Arma la prima bomba</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-r]').forEach(b => b.onclick = () => azione('r:' + b.dataset.r));
      S.querySelectorAll('[data-t]').forEach(b => b.onclick = () => azione('t:' + b.dataset.t));
      S.querySelectorAll('[data-d]').forEach(b => b.onclick = () => azione('d:' + b.dataset.d));
      S.querySelectorAll('[data-v]').forEach(b => b.onclick = () => azione('v:' + b.dataset.v));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Bomba · impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Arma la bomba', icon: '💣', style: 'corallo' },
        { id: 'r:' + ({ 3: 5, 5: 8, 8: 3 }[nRound]), label: `Bombe: ${nRound}`, icon: '🔢', style: 'panna' },
        { id: 't:' + ({ 3: 4, 4: 5, 5: 6, 6: 3 }[minuti]), label: `Tempo: ${minuti} min`, icon: '⏱️', style: 'panna' },
        { id: 'd:' + (livello % 4 + 1), label: `Difficoltà: ${LIVELLI[livello][0]}`, icon: '🌶️', style: 'panna' },
        { id: 'v:' + (tvVisibile ? 0 : 1), label: tvVisibile ? 'Bomba visibile sulla TV' : 'Bomba nascosta sulla TV', icon: tvVisibile ? '👀' : '🙈', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Bomba! 💣', text: 'Si stanno sistemando i cavi…', emoji: '🧯' });
    }

    // ---------------- round ----------------
    async function nuovaBomba() {
      giocanti = ctx.players().filter(conTel);
      if (giocanti.length < 2) { sfx.wrong(); return impostazioni(); }
      round++;
      artIdx = (artIdx + 1) % giocanti.length; art = giocanti[artIdx];
      B = nuovaBombaCtx();
      const esperti = giocanti.filter(p => p.id !== art.id);
      // tanti moduli quanti ne chiede la difficoltà (+1 ogni 2 bombe), ma almeno uno per esperto
      const n = Math.min(8, Math.max(LIVELLI[livello][1] + Math.floor((round - 1) / 2), esperti.length));
      const tipi = []; while (tipi.length < n) tipi.push(...shuffle(TIPI).filter(t => !tipi.includes(t) || tipi.length >= TIPI.length));
      moduli = tipi.slice(0, n).map((t, i) => ({ i, tipo: t, risolto: false, ...MOD[t].crea(B) }));
      resto = minuti * 60; tieniDa = null; inPausa = false;
      // pagine del manuale: ogni esperto le sue (diverse), giro a rotazione
      pagine = new Map(esperti.map(p => [p.id, []]));
      [...new Set(moduli.map(m => m.tipo))].forEach((t, k) => pagine.get(esperti[k % esperti.length].id).push(t));
      fase = 'intro';
      ctx.setControls([]);
      for (const p of giocanti) ctx.phoneWait(p.id, p.id === art.id ? { title: 'Disinneschi TU! ✂️', text: 'La bomba arriva sul tuo telefono. Tu non hai il manuale!', emoji: '💣' } : { title: `Disinnesca ${art.name}`, text: 'Tu avrai alcune pagine del MANUALE: ascolta e dai istruzioni!', emoji: '📖' });
      await ctx.intermezzo('round', { titolo: `💣 Bomba ${round} di ${nRound}`, sottotitolo: `✂️ Disinnesca ${art.name} · ${n} moduli`, durata: 3400 });
      if (fase !== 'intro') return;
      fase = 'gioco';
      for (const p of esperti) mandaManuale(p);
      sfx.whoosh();
      aggiorna();
      pulisci();
      let ultimo = performance.now();
      tInt = setInterval(() => {
        const ora = performance.now(), dt = (ora - ultimo) / 1000; ultimo = ora;
        if (inPausa || fase !== 'gioco') return;
        const prima = Math.ceil(resto);
        resto -= dt * (1 + .25 * B.errori);          // ogni errore: timer più veloce
        if (Math.ceil(resto) !== prima) {
          const t = ctx.stage.querySelector('.bo-timer'); if (t) { t.textContent = mmss(resto); t.classList.toggle('poco', resto <= 30); }
          if (resto <= 30) sfx.tick?.();
        }
        if (resto <= 0) esplodi();
      }, 100);
      ctx.setControls([{ id: 'boom', label: 'Fai esplodere (arrendersi)', icon: '💥', style: 'corallo' }, { id: 'piu', label: '+30 secondi', icon: '⏱️', style: 'panna' }]);
    }
    const mandaManuale = p => ctx.sendTo(p.id, 'manuale', { pagine: pagine.get(p.id) || [moduli[0].tipo], art: art.name, chiave: B.ser });
    const mandaBomba = () => ctx.sendTo(art.id, 'bomba', { moduli: moduli.map(pubblico), b: B });

    function disegna() {
      fermaLampiTV();
      const fatti = moduli.filter(m => m.risolto).length;
      ctx.stage.innerHTML = `<div class="bo bo-gioco">
        <div class="bo-chi">${renderBust(art.avatar, { size: 64 })}<span>✂️ Disinnesca <b>${esc(art.name)}</b> · 📖 gli altri hanno il manuale${tvVisibile ? '' : ' · <i>la bomba la vede solo lui!</i>'}</span></div>
        <div class="bo-cassa">
          <div class="bo-testa">
            ${tvVisibile ? indicatori(B) : `<div class="bo-segreto">🙈 Numero di serie, batterie e spie: chiedeteli a ${esc(art.name)}</div>`}
            <div class="bo-timer ${resto <= 30 ? 'poco' : ''}">${mmss(resto)}</div>
            <div class="bo-errori">${[0, 1, 2].map(i => `<span class="${i < B.errori ? 'su' : ''}">✕</span>`).join('')}${B.errori ? `<small>×${(1 + .25 * B.errori).toFixed(2)}</small>` : ''}</div>
          </div>
          <div class="bo-moduli n${moduli.length} ${tvVisibile ? 'vis' : 'nas'}">${moduli.map(m => `<div class="bo-mod ${m.risolto ? 'ok' : ''}"><div class="bo-led"></div>
            ${tvVisibile ? `<h4>${MOD[m.tipo].e} ${MOD[m.tipo].nome}</h4><div class="bm bm-${m.tipo}-box">${vistaModulo(pubblico(m), esc, false)}</div>` : `<span class="bo-me">${MOD[m.tipo].e}</span><h4>${MOD[m.tipo].nome}</h4><small>${m.risolto ? 'DISINNESCATO' : 'armato'}</small>`}
          </div>`).join('')}</div>
          <div class="bo-prog">${fatti}/${moduli.length} moduli disinnescati</div>
        </div>
      </div>`;
      if (tvVisibile) fermaLampiTV = avviaLampi(ctx.stage);
      ctx.setInfo(`Bomba ${round}/${nRound} · ${fatti}/${moduli.length} moduli · ${B.errori} errori · seriale ${B.ser}`);
    }
    function aggiorna() {
      disegna(); mandaBomba();
      ctx.setQuestion({ titolo: `💣 Bomba ${round} · ${B.ser} · 🔋${B.batterie} · ${B.spie.map(s => s.n + (s.on ? '●' : '○')).join(' ') || 'nessuna spia'}`, elenco: moduli.map(m => ({ t: `${MOD[m.tipo].e} ${MOD[m.tipo].nome}: ${MOD[m.tipo].sol(m, B)}`, ok: m.risolto })) });
    }

    function sbaglio() {
      B.errori++;
      sfx.buzzer?.() || sfx.wrong();
      if (B.errori >= 3) return esplodi();
      aggiorna();
      // DOPO aggiorna(), che ridisegna tutto: prima la scossa spariva subito e non si vedeva mai
      ctx.stage.querySelector('.bo-cassa')?.classList.add('scossa');
      setTimeout(() => ctx.stage.querySelector('.bo-cassa')?.classList.remove('scossa'), 600);
      ctx.sendTo(art.id, 'bomba', { moduli: moduli.map(pubblico), b: B, errore: true });
    }
    function giusto(m) {
      m.risolto = true; sfx.correct?.() || sfx.pop();
      if (moduli.every(x => x.risolto)) return salvi();
      aggiorna();
    }

    function input(p, d) {
      if (fase !== 'gioco' || p.id !== art.id) return;
      const m = moduli[d.i]; if (!m || m.risolto) return;
      if (m.tipo === 'pulsante') {
        if (d.a === 'giu') {
          tieniDa = { i: d.i, t: performance.now() };
          setTimeout(() => { if (tieniDa?.i === d.i && fase === 'gioco') { m.striscia = caso(Object.keys(STRISCE)); aggiorna(); } }, 700);
        } else if (d.a === 'su' && tieniDa?.i === d.i) {
          const tenuto = performance.now() - tieniDa.t > 650;
          tieniDa = null;
          const striscia = m.striscia; m.striscia = null;
          if (!m._tieni) return tenuto ? sbaglio() : giusto(m);
          if (!tenuto || !striscia) return sbaglio();
          return mmss(resto).includes(STRISCE[striscia]) ? giusto(m) : sbaglio();
        }
        return;
      }
      const r = MOD[m.tipo].input?.(m, d, B);
      if (r === 'ok') giusto(m);
      else if (r === 'err') sbaglio();
      else if (r === 'agg') { sfx.click?.(); aggiorna(); }
    }

    async function esplodi() {
      if (fase !== 'gioco') return;
      pulisci(); fase = 'esito';
      sfx.buzzer?.();
      ctx.stage.innerHTML = `<div class="bo bo-boom"><div class="bo-esplo">💥</div><h1>BOOOM!</h1><p>${B.errori >= 3 ? 'Tre errori…' : resto <= 0 ? 'Il tempo è finito…' : 'Vi siete arresi…'} ${esc(art.name)} è ricoperto di fuliggine 🫥</p>
        <div class="bo-rias">${moduli.map(m => `<span class="${m.risolto ? 'ok' : ''}">${MOD[m.tipo].e} ${MOD[m.tipo].nome} ${m.risolto ? '✅' : '❌'}</span>`).join('')}</div></div>`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'BOOOM! 💥', text: 'La bomba è esplosa', emoji: '💥', mood: 'triste' });
      await dopo();
    }
    async function salvi() {
      pulisci(); fase = 'esito';
      const pt = 2 + (B.errori === 0 ? 1 : 0);
      for (const p of giocanti) ctx.addPoints(p.id, pt);
      salvate.set(art.id, (salvate.get(art.id) || 0) + 1);
      sfx.fanfare?.(); ctx.confetti?.();
      ctx.stage.innerHTML = `<div class="bo bo-salvi"><div class="bo-esplo">😮‍💨</div><h1>DISINNESCATA!</h1><p>${moduli.length} moduli, ${mmss(resto)} ancora sul timer${B.errori === 0 ? ' e <b>zero errori</b>' : ''}: +${pt} a tutti</p>${renderBust(art.avatar, { size: 160, emote: 'esulta' })}</div>`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Salvi! 😮‍💨', text: `+${pt} punti a tutti`, emoji: '🎉', mood: 'felice' });
      await dopo();
    }
    async function dopo() {
      ctx.setControls([{ id: 'next', label: round >= nRound ? 'Fine' : 'Prossima bomba', icon: '▶️', style: 'lilla' }]);
      await ctx.waitNext();
      if (fase !== 'esito') return;
      if (round >= nRound) return fine();
      nuovaBomba();
    }
    function fine() {
      pulisci(); fase = 'fine';
      const best = Math.max(0, ...salvate.values());
      if (best) for (const [pid, n] of salvate) if (n === best) ctx.medaglia(pid, { emoji: '✂️', nome: 'Mani d\'acciaio', desc: `${n} bombe disinnescate` });
      ctx.setControls([]); ctx.setQuestion(null); ctx.end();
    }

    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('r:')) { nRound = Number(id.slice(2)) || 3; sfx.click(); return impostazioni(); }
        if (id.startsWith('t:')) { minuti = Number(id.slice(2)) || 5; sfx.click(); return impostazioni(); }
        if (id.startsWith('d:')) { livello = Number(id.slice(2)) || 2; sfx.click(); return impostazioni(); }
        if (id.startsWith('v:')) { tvVisibile = id === 'v:1'; sfx.click(); return impostazioni(); }
      }
      switch (id) {
        case 'via': case 'next': if (fase === 'impostazioni') { round = 0; artIdx = -1; nuovaBomba(); } break;
        case 'boom': esplodi(); break;
        case 'piu': if (fase === 'gioco') resto += 30; break;
        case 'prova-errore': if (window.__orologio) sbaglio(); break;
        case 'prova-salvi': if (window.__orologio) salvi(); break;   // solo dal laboratorio (js/momenti.js)
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
      }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput: input,
      onPlayerJoin(p) {
        if (fase === 'impostazioni') return impostazioni();
        if (fase === 'gioco' && p.id === art?.id) return mandaBomba();
        if (fase === 'gioco' && giocanti.some(x => x.id === p.id)) {
          if (!pagine.has(p.id)) pagine.set(p.id, [caso(moduli).tipo]);
          mandaManuale(p);
        }
      },
      onPause(on) { inPausa = !!on; },
      destroy() { pulisci(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css(); TOK++;
    const root = api.root, esc = api.esc;
    if (view === 'manuale') {
      const pag = [...new Set(d.pagine)];
      if (PAGM.chiave !== d.chiave) { PAGM = { chiave: d.chiave, i: 0 }; api.vibrate([80, 40, 80]); }
      PAGM.i = Math.min(PAGM.i, pag.length - 1);
      const disegna = () => {
        root.innerHTML = `<div class="bop bop-man"><div class="bop-tit">📖 Manuale di disinnesco</div>
          <p class="bop-st">✂️ Disinnesca <b>${esc(d.art)}</b>. Tu hai ${pag.length === 1 ? 'questa pagina' : `queste ${pag.length} pagine`}: le altre ce l'hanno i compagni!</p>
          ${pag.length > 1 ? `<div class="bop-schede">${pag.map((t, k) => `<button data-p="${k}" class="${k === PAGM.i ? 'on' : ''}">${MOD[t].e} ${MOD[t].nome}</button>`).join('')}</div>` : ''}
          ${paginaManuale(pag[PAGM.i], esc)}</div>`;
        root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { PAGM.i = Number(b.dataset.p); api.vibrate(12); disegna(); root.querySelector('.bop').scrollTop = 0; });
      };
      disegna();
      return;
    }
    if (view === 'bomba') {
      if (TENENDO && root.querySelector('.bm-tasto')) {   // aggiorno solo la striscia
        const m = d.moduli.find(x => x.tipo === 'pulsante');
        const st = root.querySelector('.bm-striscia'); if (st && m) st.style.setProperty('--c', m.striscia ? COLORI[m.striscia] : '#333');
        if (m?.striscia) api.vibrate(40);
        return;
      }
      if (d.errore) api.vibrate([300, 80, 300]);
      const prima = !root.querySelector('.bop-bomba');
      // un modulo alla volta, con le frecce: nuova bomba = si riparte dal primo;
      // modulo appena risolto = si passa da soli al prossimo da fare
      const n = d.moduli.length, tok = ++TOK;
      if (PAG.seriale !== d.b.ser) PAG = { seriale: d.b.ser, i: 0, risolti: [] };
      const appena = d.moduli.findIndex((m, k) => m.risolto && !PAG.risolti.includes(k));
      PAG.risolti = d.moduli.map((m, k) => m.risolto ? k : -1).filter(k => k >= 0);
      if (appena === PAG.i) { const prox = [...Array(n).keys()].map(k => (PAG.i + 1 + k) % n).find(k => !d.moduli[k].risolto); if (prox != null) setTimeout(() => { if (tok !== TOK) return; PAG.i = prox; api.vibrate(30); disegna(); }, 900); }
      PAG.i = Math.min(PAG.i, n - 1);
      const disegna = () => {
        FERMA_LAMPI();
        const m = d.moduli[PAG.i];
        root.innerHTML = `<div class="bop bop-bomba"><div class="bop-tit">💣 Disinneschi TU <span>${'✕'.repeat(d.b.errori)}</span></div>
          ${indicatori(d.b)}
          <div class="bop-pag"><button class="bop-fr" data-p="-1" ${n < 2 ? 'disabled' : ''}>‹</button>
            <div class="bop-pall">${d.moduli.map((x, k) => `<button data-v="${k}" class="${k === PAG.i ? 'on' : ''} ${x.risolto ? 'ok' : ''}">${x.risolto ? '✅' : MOD[x.tipo].e}</button>`).join('')}</div>
            <button class="bop-fr" data-p="1" ${n < 2 ? 'disabled' : ''}>›</button></div>
          <div class="bop-mod ${m.risolto ? 'ok' : ''}"><h3>${MOD[m.tipo].e} ${MOD[m.tipo].nome} ${m.risolto ? '✅' : ''}</h3><div class="bm bm-${m.tipo}-box">${vistaModulo(m, esc, true)}</div></div>
          <p class="bop-quanti">Modulo ${PAG.i + 1} di ${n} · disinnescati ${PAG.risolti.length} · descrivilo a chi ha il manuale!</p></div>`;
        root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { PAG.i = (PAG.i + Number(b.dataset.p) + n) % n; api.vibrate(12); disegna(); });
        root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { PAG.i = Number(b.dataset.v); api.vibrate(12); disegna(); });
        root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
          api.vibrate(25);
          if (b.dataset.a === 'colore') { b.classList.add('lampo'); setTimeout(() => b.classList.remove('lampo'), 200); }
          api.send({ a: b.dataset.a, i: Number(b.dataset.i), k: b.dataset.k, v: b.dataset.v != null ? Number(b.dataset.v) : undefined, s: b.dataset.s });
        });
        const t = root.querySelector('.bm-tasto');
        if (t && !t.disabled) {
          const i = Number(t.dataset.i);
          let giu = false;
          const su = () => { if (!giu) return; giu = false; TENENDO = false; t.classList.remove('giu'); removeEventListener('pointerup', su); removeEventListener('pointercancel', su); api.send({ a: 'su', i }); };
          t.addEventListener('pointerdown', e => { e.preventDefault(); giu = true; TENENDO = true; t.classList.add('giu'); api.vibrate(30); api.send({ a: 'giu', i }); addEventListener('pointerup', su); addEventListener('pointercancel', su); });
          t.addEventListener('contextmenu', e => e.preventDefault());
        }
        FERMA_LAMPI = avviaLampi(root);
      };
      if (prima) api.vibrate([200, 80, 200]);
      disegna();
    }
  },
};
