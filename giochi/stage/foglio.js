// ============================================================
//  Legge il foglio di Fabio (.xlsx) direttamente nel browser della TV.
//  Le domande restano SOLO lì (IndexedDB): il repo è pubblico e i
//  concorrenti potrebbero leggerle.
//  File accettati: .xlsx, foto/audio/video, oppure uno .zip con tutto.
// ============================================================

const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const testo = s => String(s ?? '').trim();
export const chiaveFile = n => norm(String(n || '').split(/[\\/]/).pop()).replace(/\.[a-z0-9]{2,4}$/, '');

// ---------------- zip (anche l'xlsx è uno zip) ----------------
async function leggiZip(buf) {
  const v = new DataView(buf), out = new Map();
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('file rovinato');
  let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    const metodo = v.getUint16(p + 10, true), lung = v.getUint32(p + 20, true);
    const ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
    const nome = new TextDecoder().decode(new Uint8Array(buf, p + 46, ln));
    const da = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true);
    if (!nome.endsWith('/')) out.set(nome, async () => {
      const pezzo = new Blob([new Uint8Array(buf, da, lung)]);
      if (metodo === 0) return pezzo.arrayBuffer();
      return new Response(pezzo.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    });
    p += 46 + ln + lx + lc;
  }
  return out;
}

// ---------------- xlsx → { nome foglio: [[celle]] } ----------------
async function leggiXlsx(buf) {
  const zip = await leggiZip(buf);
  const xml = async n => {
    const f = zip.get(n); if (!f) return null;
    return new DOMParser().parseFromString(new TextDecoder().decode(await f()), 'application/xml');
  };
  const tag = (d, n) => d ? [...d.getElementsByTagNameNS('*', n)] : [];
  // le letture fonetiche (rPh) non fanno parte del testo
  const scritte = el => tag(el, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const comuni = tag(await xml('xl/sharedStrings.xml'), 'si').map(scritte);
  const rel = Object.fromEntries(tag(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const fogli = {};
  for (const s of tag(await xml('xl/workbook.xml'), 'sheet')) {
    const id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const t = rel[id]; if (!t) continue;
    const righe = [];
    for (const c of tag(await xml(t.startsWith('/') ? t.slice(1) : 'xl/' + t), 'c')) {
      const [, L, R] = /^([A-Z]+)(\d+)$/.exec(c.getAttribute('r') || '') || []; if (!L) continue;
      const col = [...L].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1;
      const tipo = c.getAttribute('t'), val = tag(c, 'v')[0]?.textContent ?? '';
      (righe[R - 1] ||= [])[col] = testo(tipo === 's' ? comuni[+val] : tipo === 'inlineStr' ? scritte(c) : val);
    }
    fogli[s.getAttribute('name')] = Array.from(righe, r => Array.from(r || [], x => x ?? ''));
  }
  return fogli;
}

// ---------------- fogli → domande ----------------
export const PUNTI_BASE = {
  secche: { si: 10, no: 0, sec: 30 },
  indizi: { si: 30, no: 0, sec: 0 },
  indizio: { si: -3, no: 0, sec: 0 },
  foto: { si: 20, no: 0, sec: 60 },
  buchi: { si: 5, no: 0, sec: 90 },
  dieci: { si: 3, no: 0, sec: 90 },
  articolo: { si: 5, no: 0, sec: 90 },
  facile: { si: 10, no: -30, sec: 60 },
  media: { si: 20, no: -20, sec: 60 },
  difficile: { si: 30, no: -10, sec: 60 },
};
const TITOLI = { 1: 'Domande secche', 2: 'Stage speciale', 3: 'Dinne 10', 4: 'Stage speciale', 5: 'Stage speciale', 6: 'Articolo del passato', 7: 'Zona Mastromat' };

// righe come oggetti, leggendo le colonne dal titolo (così si possono spostare)
function tabella(righe = []) {
  const i = righe.findIndex(r => norm(r?.[0]) === 'concorrente' || norm(r?.[0]) === 'cosa');
  if (i < 0) return [];
  const testa = righe[i].map(norm);
  return righe.slice(i + 1).map((r, k) => ({ riga: i + k + 2, get: n => testo(r?.[testa.findIndex(t => t.startsWith(n))]), voci: testa.map((t, j) => /^(voce|sbagliata) \d/.test(t) ? testo(r?.[j]) : '').filter(Boolean) }))
    .filter(r => r.get('concorrente') || r.get('cosa'));
}

export function daFogli(fogli) {
  const trova = k => fogli[Object.keys(fogli).find(n => norm(n).includes(k))];
  const avvisi = [], nomi = new Map();
  const esempio = n => norm(n).startsWith('esempio');
  if (!trova('concorrenti')) throw new Error('non è il foglio del quiz: manca la pagina "Concorrenti"');
  for (const r of tabella(trova('concorrenti'))) {
    const nome = r.get('concorrente'); if (esempio(nome)) continue;
    nomi.set(norm(nome), { nome, categoria: r.get('categoria'), stage: {} });
  }
  // aggiunge una domanda allo stage di un concorrente; gli avvisi non dicono MAI la risposta
  const metti = (pagina, r, n, titolo, q) => {
    const chi = r.get('concorrente'); if (esempio(chi)) return;
    const c = nomi.get(norm(chi));
    if (!c) return avvisi.push(`${pagina}, riga ${r.riga}: "${chi}" non è nella pagina Concorrenti`);
    if (typeof q === 'string') return avvisi.push(`${pagina}, riga ${r.riga} (${c.nome}): ${q}`);
    const s = c.stage[n] ||= { titolo: TITOLI[n], q: [] };
    if (titolo) s.titolo = titolo;
    s.q.push(q);
  };
  const buchi = v => v.map(x => { const i = x.indexOf('='); return i < 0 ? { e: '', r: x } : { e: testo(x.slice(0, i)), r: testo(x.slice(i + 1)) }; }).filter(x => x.r);

  for (const r of tabella(trova('secche'))) {
    const d = r.get('domanda'), g = r.get('giusta');
    metti('Domande secche', r, 1, '', !d || !g ? 'manca la domanda o la risposta giusta' : r.voci.length !== 3 ? 'servono 3 risposte sbagliate' : { t: 'opzioni', p: 'secche', d, r: g, s: r.voci, n: r.get('curiosita') });
  }
  for (const r of tabella(trova('speciali'))) {
    const n = +r.get('stage'), tipo = norm(r.get('tipo')), d = r.get('domanda'), g = r.get('risposta');
    const base = { d, r: g, foto: r.get('foto o'), fotoSol: r.get('foto soluzione'), n: r.get('curiosita') };
    let q = 'il tipo deve essere INDIZI, FOTO, BUCHI o OPZIONI';
    if (![2, 4, 5].includes(n)) q = 'lo stage deve essere 2, 4 o 5';
    else if (tipo === 'indizi') q = g && r.voci.length ? { ...base, t: 'indizi', p: 'indizi', v: r.voci } : 'mancano gli indizi o la risposta';
    else if (tipo === 'foto') q = g && base.foto ? { ...base, t: 'foto', p: 'foto' } : 'mancano la foto o la risposta';
    else if (tipo === 'buchi') q = buchi(r.voci).length ? { ...base, t: 'buchi', p: 'buchi', v: buchi(r.voci) } : 'mancano le cose da completare (Voce 1, Voce 2…)';
    else if (tipo === 'opzioni') q = g && r.voci.length === 3 ? { ...base, t: 'opzioni', p: 'secche', s: r.voci } : 'servono la risposta e 3 sbagliate in Voce 1, 2, 3';
    metti('Speciali', r, [2, 4, 5].includes(n) ? n : 2, r.get('titolo'), q);
  }
  for (const r of tabella(trova('articolo'))) {
    const t = r.get('testo'), foto = r.get('foto'), parti = [...t.matchAll(/\[([^\]]+)\]/g)].map(m => ({ e: '', r: testo(m[1]) }));
    const v = t ? parti : buchi(r.voci);
    metti('Articolo', r, 6, '', v.length && (t || foto) ? { t: 'buchi', p: 'articolo', d: r.get('domanda') || 'Riempi le parti oscurate', foto, fotoSol: r.get('foto soluzione'), testo: t, titolo: r.get('titolo'), v, n: r.get('curiosita') } : 'serve la foto con le Voci, oppure il testo con le [parole nascoste]');
  }
  const mastro = new Map();
  for (const r of tabella(trova('mastromat'))) {
    const chi = r.get('concorrente'), l = norm(r.get('livello')), d = r.get('domanda'), g = r.get('risposta');
    if (esempio(chi)) continue;
    if (!['facile', 'media', 'difficile'].includes(l) || !d || !g) { metti('Mastromat', r, 7, '', 'servono livello (facile, media, difficile), domanda e risposta'); continue; }
    if (!mastro.has(norm(chi))) mastro.set(norm(chi), { r, v: {} });
    mastro.get(norm(chi)).v[l] = { d, r: g, n: r.get('curiosita') };
  }
  for (const { r, v } of mastro.values()) metti('Mastromat', r, 7, '', Object.keys(v).length === 3 ? { t: 'mastro', v } : 'servono tutte e tre: facile, media e difficile');

  // "Dinne 10": una colonna per concorrente (nome, consegna, poi le risposte in giù)
  const dieci = trova('dinne') || [], iN = dieci.findIndex(r => norm(r?.[0]) === 'concorrente');
  if (iN >= 0) dieci[iN].forEach((nome, c) => {
    if (!c || !nome || esempio(nome)) return;
    const col = dieci.slice(iN + 1).map(r => testo(r?.[c])), d = col[0], v = col.slice(1).filter(Boolean);
    if (!d && !v.length) return;
    metti('Dinne 10', { riga: iN + 1, get: () => nome }, 3, '', d && v.length >= 10 ? { t: 'elenco', p: 'dieci', d, v } : 'servono la consegna e almeno 10 risposte valide');
  });

  const punti = structuredClone(PUNTI_BASE);
  const VOCI = { 'domande secche': 'secche', 'indizi': 'indizi', 'ogni indizio in piu': 'indizio', 'foto': 'foto', 'buchi': 'buchi', 'dinne 10': 'dieci', 'articolo': 'articolo', 'mastromat facile': 'facile', 'mastromat media': 'media', 'mastromat difficile': 'difficile' };
  const num = (s, base) => s === '' || !Number.isFinite(+s.replace(',', '.')) ? base : Math.round(+s.replace(',', '.'));
  for (const r of tabella(trova('punti'))) {
    const p = punti[VOCI[norm(r.get('cosa'))]]; if (!p) continue;
    p.si = num(r.get('se giusta'), p.si); p.no = num(r.get('se sbagliata'), p.no); p.sec = Math.max(0, num(r.get('secondi'), p.sec));
  }
  const concorrenti = [...nomi.values()];
  for (const c of concorrenti) {
    const manca = [1, 2, 3, 4, 5, 6, 7].filter(n => !c.stage[n]);
    if (manca.length) avvisi.push(`${c.nome}: ${manca.length === 1 ? 'manca lo stage' : 'mancano gli stage'} ${manca.join(', ')}`);
  }
  if (!concorrenti.length) throw new Error('nella pagina Concorrenti non c\'è nessuno');
  return { dati: { concorrenti, punti }, avvisi };
}

// ---------------- file scelti sulla TV → set di domande ----------------
export async function leggiFile(files) {
  const media = {}; let foglio = null;
  const prendi = async (nome, dammi) => {
    const corto = nome.split('/').pop();
    if (/^[.~]/.test(corto) || nome.includes('__MACOSX')) return;
    if (/\.xlsx$/i.test(corto)) foglio = await dammi();
    else if (/\.zip$/i.test(corto)) for (const [n, f] of await leggiZip(await dammi())) await prendi(n, f);
    else {
      const est = corto.split('.').pop().toLowerCase();
      const mime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', mp4: 'video/mp4', mov: 'video/mp4', webm: 'video/webm' }[est];
      if (mime) media[chiaveFile(corto)] = new Blob([await dammi()], { type: mime });
    }
  };
  for (const f of files) await prendi(f.name, () => f.arrayBuffer());
  if (!foglio) throw new Error('manca il foglio .xlsx');
  const { dati, avvisi } = daFogli(await leggiXlsx(foglio));
  for (const c of dati.concorrenti) for (const n in c.stage) for (const q of c.stage[n].q) for (const k of ['foto', 'fotoSol'])
    if (q[k] && !/^https?:/i.test(q[k]) && !media[chiaveFile(q[k])]) avvisi.push(`${c.nome}, stage ${n}: non trovo il file di una foto (${k === 'foto' ? 'domanda' : 'soluzione'})`);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(dati.concorrenti))));
  return { dati, avvisi, media, id: [...h.slice(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('') };
}

// ---------------- memoria della TV ----------------
const db = () => new Promise((si, no) => {
  const r = indexedDB.open('caciara-stage', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('set');
  r.onsuccess = () => si(r.result); r.onerror = () => no(r.error);
});
async function op(modo, f) {
  const d = await db();
  try {
    return await new Promise((si, no) => { const t = d.transaction('set', modo), r = f(t.objectStore('set')); t.oncomplete = () => si(r.result); t.onerror = t.onabort = () => no(t.error); });
  } finally { d.close(); }
}
export const salvaSet = s => op('readwrite', o => o.put(s, 'ora'));
export const caricaSet = () => op('readonly', o => o.get('ora')).catch(() => null);
