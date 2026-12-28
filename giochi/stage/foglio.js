// ============================================================
//  Legge il foglio di Fabio (.xlsx) direttamente nel browser della TV.
//  Le domande restano SOLO lì (IndexedDB): il repo è pubblico e i
//  concorrenti potrebbero leggerle.
//  File accettati: .xlsx, foto/audio/video, oppure uno .zip con tutto.
//  Solo foto = si aggiungono (o sostituiscono) al set già caricato.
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
// `stage`: i punti decisi sul quiz di Chiara (28/12), uguali per tutti: contano lo STAGE, non il tipo di gioco.
// Nello stage 2 è una scala: 30 col primo indizio, poi 20, 10, 5, 3, 2. Dei tipi qui sotto restano validi i secondi.
export const PUNTI_BASE = {
  stage: { 1: 2, 2: [30, 20, 10, 5, 3, 2], 3: 2, 4: 3, 5: 5, 6: 3 },
  secche: { si: 10, no: 0, sec: 30 },
  indizi: { si: 30, no: 0, sec: 0 },
  foto: { si: 20, no: 0, sec: 60 },
  buchi: { si: 5, no: 0, sec: 90 },
  frase: { si: 10, no: 0, sec: 30 },
  strofa: { si: 5, no: 0, sec: 90 },
  borsa: { si: 5, no: 0, sec: 20 },
  lista: { si: 5, no: 0, sec: 60 },
  finale10: { si: 5, no: 0, sec: 20 },
  finaleq: { si: 10, no: 0, sec: 30 },
  dieci: { si: 3, no: 0, sec: 90 },
  articolo: { si: 5, no: 0, sec: 90 },
  facile: { si: 10, no: -30, sec: 60 },
  media: { si: 20, no: -20, sec: 60 },
  difficile: { si: 30, no: -10, sec: 60 },
};
const TITOLI = { 1: 'Domande secche', 2: 'Stage speciale', 3: 'Dinne 10', 4: 'Stage speciale', 5: 'Stage speciale', 6: 'Articolo del passato', 7: 'Zona Mastromat' };

const TIPI = { indizi: 'indizi', foto: 'foto', completa: 'buchi', '4 opzioni': 'opzioni', "chi l'ha detto": 'frase', 'completa la strofa': 'strofa', "com'e morto": 'frase', lista: 'lista', 'sale o scende': 'borsa' };   // 'Altro' = gioco nuovo, raccontato a parole: va costruito

// una pagina = un concorrente. Si legge dalle etichette della colonna A, divise per stage;
// le celle da B in poi sono quelle che scrive Fabio
function scheda(righe) {
  const zone = { 0: [] }; let z = 0;
  for (const r of righe) {
    const a = testo(r?.[0]), m = /^stage (\d)/i.exec(a);
    if (m) { z = +m[1]; zone[z] = []; } else if (a) zone[z].push({ e: norm(a), v: (r || []).slice(1).map(testo) });
  }
  return { get: (n, k, col = 0) => (zone[n] || []).find(r => r.e.startsWith(k))?.v[col] || '', righe: (n, k) => (zone[n] || []).filter(r => k.test(r.e)).map(r => r.v) };
}

export function daFogli(fogli) {
  const avvisi = [], concorrenti = []; let finale = null;
  for (const [pagina, righe] of Object.entries(fogli)) {
    if (norm(pagina).startsWith('esempio')) continue;
    const s = scheda(righe), nome = s.get(0, 'nome');
    // pagina Finale: la richiesta del dinne 10 e le domande secche (d, risposta per Fabio, curiosità)
    if (norm(pagina) === 'finale') {
      finale = { d10: s.get(0, 'richiesta'), q: s.righe(0, /^\d+$/).filter(v => v[0]).slice(0, 15).map(v => ({ d: v[0], r: v[1] || '', n: v[2] || '' })) };
      if (!finale.d10) avvisi.push('Finale: manca la richiesta del dinne 10 (Fabio la può scrivere al momento)');
      if (finale.q.length < 15) avvisi.push(finale.q.length ? `Finale: ci sono ${finale.q.length} domande su 15` : 'Finale: mancano le 15 domande (Fabio le può scrivere al momento)');
      continue;
    }
    if (!righe.some(r => /^stage 1/i.test(r?.[0] || ''))) continue;      // Leggimi, Punti
    const quante = [1, 2, 3, 4, 5, 6, 7].some(n => s.righe(n, /./).some(v => v.some(Boolean)));
    if (!nome) { if (quante) avvisi.push(`Pagina "${pagina}": manca il nome del concorrente`); continue; }
    const c = { nome, categoria: s.get(0, 'argomento'), stage: {} };
    // gli avvisi non dicono MAI domande o risposte: Marco carica il foglio e gioca
    const no = (n, x) => avvisi.push(`${nome}, stage ${n}: ${x}`);
    const metti = (n, q, titolo) => { (c.stage[n] ||= { titolo: titolo || TITOLI[n], q: [] }).q.push(q); };

    s.righe(1, /^domanda \d/).forEach((v, i) => {
      if (!v.slice(0, 5).some(Boolean)) return;
      const [d, r, ...x] = v, sb = x.slice(0, 3).filter(Boolean);
      if (!d || !r || sb.length < 3) return no(1, `la domanda ${i + 1} è incompleta (domanda, giusta e 3 sbagliate)`);
      metti(1, { t: 'opzioni', p: 'secche', d, r, s: sb, n: x[3] || '' });
    });

    // lo stage 6 di solito è l'articolo; se la pagina ha "Tipo di gioco" anche lì è un gioco a scelta
    const sei = !!s.get(6, 'tipo');
    for (const n of sei ? [2, 4, 5, 6] : [2, 4, 5]) {
      const lista = s.righe(n, /^\d+$/), t = TIPI[norm(s.get(n, 'tipo')).replace(/’/g, "'").replace(/\?$/, '')], titolo = s.get(n, 'titolo') || 'Stage speciale', morto = norm(s.get(n, 'tipo')).startsWith("com'e") || norm(s.get(n, 'tipo')).startsWith('com’e');
      if (norm(s.get(n, 'tipo')) === 'altro' || (!t && s.get(n, 'come funziona'))) { no(n, 'gioco nuovo, ancora da costruire'); continue; }
      // prima domanda nelle colonne B-C, le altre (fino a cinque) nelle coppie dopo: D-E, F-G, H-I, J-K
      [0, 2, 4, 6, 8].forEach((k, i) => {
        const d = s.get(n, 'domanda', k), r = s.get(n, 'risposta', k), foto = s.get(n, 'foto', k);
        const v = lista.map(x => [x[k] || '', x[k + 1] || '']).filter(x => x[0] || x[1]);
        if (!r && !foto && !v.length && (!d || t)) return;      // il foglio nuovo ha già tipo e domanda: vuoto = ancora da scrivere
        const quale = `la ${['prima', 'seconda', 'terza', 'quarta', 'quinta'][i]} domanda`;
        if (!t) { if (!i) no(n, 'scegli il tipo di gioco'); return; }
        const q = { t, p: t === 'opzioni' ? 'secche' : t, d, r, foto, fotoSol: s.get(n, 'soluzione', k), n: s.get(n, 'curiosita', k) };
        // una riga = una frase, ognuna è una domanda
        if (t === 'frase') {
          const intere = v.filter(x => x[0] && x[1]);
          if (intere.length < v.length) no(n, `${v.length - intere.length === 1 ? 'una frase è incompleta' : 'alcune frasi sono incomplete'} (a sinistra la frase, a destra chi l'ha detta${morto ? ', o com\'è morto' : ''})`);
          intere.forEach(x => metti(n, { t, p: t, d: d || (morto ? "Com'è morto?" : "Chi l'ha detto?"), f: x[0], r: x[1], n: '', ...(morto && { morto }) }, titolo));
          return;
        }
        // una riga = un caso; a destra "Sale" o "Scende", volendo con il perché ("Scende: gli euro valgono di più")
        if (t === 'borsa') {
          const casi = v.map(x => [x[0], /^(sale|scende)\b[\s:,;.–-]*(.*)$/is.exec(x[1])]).filter(x => x[0] && x[1]);
          if (casi.length < v.length) no(n, `${quale}: in qualche riga manca il caso, o "Sale" / "Scende" a destra`);
          casi.forEach(([f, m]) => metti(n, { t, p: t, d: d || 'Sale o scende?', f, r: m[1].toLowerCase(), n: m[2].charAt(0).toUpperCase() + m[2].slice(1) }, titolo));
          return;
        }
        // "Dimmi 4 …": quante ne servono lo dice il numero nella domanda; valide = tutte le caselle piene
        if (t === 'lista') {
          const valide = [...new Set(v.flat().filter(Boolean))], tot = Math.min(10, +(/\d+/.exec(d)?.[0] || 0) || valide.length);
          if (!d || valide.length < tot) return no(n, `${quale}: servono la richiesta e almeno ${tot || 1} risposte valide`);
          return metti(n, { t: 'elenco', p: t, d, v: valide, tot, n: q.n }, titolo);
        }
        // una riga = un verso, le parole da indovinare tra [parentesi quadre]
        if (t === 'strofa') {
          q.t = 'buchi'; q.versi = v.map(x => x[0]).filter(Boolean);
          q.v = [...q.versi.join('\n').matchAll(/\[([^\]]+)\]/g)].map(m => ({ e: '', r: testo(m[1]) }));
          if (!q.v.length) return no(n, `${quale} non ha parole tra [parentesi quadre]`);
          return metti(n, q, titolo);
        }
        if (t !== 'buchi' && !r) return no(n, `${quale} non ha la risposta`);
        if (t === 'foto' && !foto) return no(n, `${quale} non ha la foto`);
        if (t === 'indizi') { q.v = v.map(x => x[0]).filter(Boolean); if (!q.v.length) return no(n, `${quale} non ha gli indizi`); }
        if (t === 'opzioni') { q.s = v.map(x => x[0]).filter(Boolean).slice(0, 3); if (q.s.length < 3) return no(n, `${quale} ha meno di 3 risposte sbagliate`); }
        if (t === 'buchi') { q.v = v.filter(x => x[1]).map(x => ({ e: x[0], r: x[1] })); if (!q.v.length) return no(n, `${quale} non ha le risposte da completare`); }
        metti(n, q, titolo);
      });
    }

    const d3 = s.get(3, 'richiesta'), v3 = [...new Set(s.righe(3, /^risposte/).flat().filter(Boolean))];
    if (d3 || v3.length) { if (d3 && v3.length >= 10) metti(3, { t: 'elenco', p: 'dieci', d: d3, v: v3 }); else no(3, 'servono la richiesta e almeno 10 risposte valide'); }

    const foto = !sei && s.get(6, 'foto'), scritto = !sei && s.get(6, 'testo');
    const v6 = scritto ? [...scritto.matchAll(/\[([^\]]+)\]/g)].map(m => ({ e: '', r: testo(m[1]) })) : sei ? [] : s.righe(6, /^\d+$/).filter(x => x[1]).map(x => ({ e: x[0], r: x[1] }));
    if (foto || scritto || v6.length) {
      if (v6.length && (foto || scritto)) metti(6, { t: 'buchi', p: 'articolo', d: 'Riempi le parti oscurate', foto, fotoSol: s.get(6, 'foto intera') || s.get(6, 'soluzione'), testo: scritto, titolo: s.get(6, 'titolo'), v: v6, n: s.get(6, 'curiosita') });
      else no(6, 'servono la foto con le parole coperte e le parole nascoste, oppure il testo con le [parole nascoste]');
    }

    if (foto && !scritto && !s.get(6, 'foto intera') && !s.get(6, 'soluzione')) no(6, 'manca la foto intera del giornale: alla fine si vedranno solo le parole');

    const m = {};
    for (const l of ['facile', 'media', 'difficile']) { const d = s.get(7, l), r = s.get(7, l, 1); if (d && r) m[l] = { d, r, n: s.get(7, l, 2) }; }
    if (Object.keys(m).length === 3) metti(7, { t: 'mastro', v: m });
    else if (Object.keys(m).length) no(7, 'servono tutte e tre le domande: facile, media, difficile');

    if (!c.categoria) avvisi.push(`${nome}: manca l'argomento`);
    const manca = [1, 2, 3, 4, 5, 6, 7].filter(n => !c.stage[n]);
    if (manca.length) avvisi.push(`${nome}: ${manca.length === 7 ? 'domande ancora da scrivere' : `${manca.length === 1 ? 'manca lo stage' : 'mancano gli stage'} ${manca.join(', ')}`}`);
    concorrenti.push(c);
  }
  if (!concorrenti.length) throw new Error('non trovo nessun concorrente: usa il foglio di Fabio e scrivi almeno un nome');

  const punti = structuredClone(PUNTI_BASE);
  const VOCI = { 'domande secche': 'secche', 'indizi': 'indizi', 'foto': 'foto', 'completa': 'buchi', "chi l'ha detto": 'frase', 'completa la strofa': 'strofa', 'lista': 'lista', 'sale o scende': 'borsa', 'dinne 10': 'dieci', 'finale dinne 10': 'finale10', 'finale domanda': 'finaleq', 'articolo': 'articolo', 'mastromat facile': 'facile', 'mastromat media': 'media', 'mastromat difficile': 'difficile' };
  const num = (x, base) => { const n = parseFloat(String(x ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n) : base; };
  for (const r of fogli[Object.keys(fogli).find(n => norm(n) === 'punti')] || []) {
    // "Stage 3" = punti di quello stage; "Stage 2 · 1 indizio", "Stage 2 · 2 indizi"… = la scala
    const m = /^stage ([1-6])(?:\D+(\d+) indizi)?/.exec(norm(r?.[0]));
    if (m) { const n = +m[1]; if (!m[2]) punti.stage[n] = num(r[1], punti.stage[n]); else if (Array.isArray(punti.stage[n])) punti.stage[n][m[2] - 1] = num(r[1], punti.stage[n][m[2] - 1] ?? 0); continue; }
    const p = punti[VOCI[norm(r?.[0])]]; if (!p) continue;
    p.si = num(r[1], p.si); p.no = num(r[2], p.no); p.sec = Math.max(0, num(r[3], p.sec));
  }
  return { dati: { concorrenti, punti, finale }, avvisi };
}

// ---------------- file scelti sulla TV → set di domande ----------------
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', mp4: 'video/mp4', mov: 'video/mp4', webm: 'video/webm' };
const MANCA_FOTO = 'non trovo il file di una foto';
// vecchio = il set già sulla TV: serve se arrivano solo le foto, o solo il foglio
export async function leggiFile(files, vecchio = null) {
  const nuovi = {}, saltati = []; let foglio = null;
  const prendi = async (nome, dammi) => {
    const corto = nome.split('/').pop();
    if (/^[.~]/.test(corto) || nome.includes('__MACOSX')) return;
    const est = corto.includes('.') ? corto.split('.').pop().toLowerCase() : '';
    if (est !== 'xlsx' && est !== 'zip' && !MIME[est]) { if (est !== 'txt') saltati.push(corto); return; }
    let b; try { b = await dammi(); } catch { throw new Error(`non riesco ad aprire “${corto}”: scaricalo di nuovo e riprova`); }
    if (est === 'xlsx') { try { foglio = await leggiXlsx(b); } catch { throw new Error(`“${corto}” è rovinato: scaricalo di nuovo e riprova`); } }
    else if (est === 'zip') {
      let z; try { z = await leggiZip(b); } catch { throw new Error(`“${corto}” non è uno zip intero: scaricalo di nuovo e riprova`); }
      for (const [n, f] of z) await prendi(n, f);
    } else nuovi[chiaveFile(corto)] = new Blob([b], { type: MIME[est] });
  };
  for (const f of files) await prendi(f.name, () => f.arrayBuffer());

  const nFoto = Object.keys(nuovi).length;
  if (!foglio) {
    const altro = saltati.find(n => /\.(xls|numbers|ods|csv|gsheet)$/i.test(n));
    if (altro) throw new Error(`“${altro}” non va bene: esporta il foglio in formato Excel .xlsx`);
    if (!nFoto && saltati.length) throw new Error(`“${saltati[0]}” non va bene: scegli lo .zip, oppure il foglio .xlsx con le foto`);
    if (!nFoto) throw new Error('qui dentro non c\'è niente da caricare: scegli lo .zip, oppure il foglio .xlsx con le foto');
    if (!vecchio) throw new Error('hai scelto solo le foto: serve anche il foglio .xlsx (selezionali insieme), oppure lo .zip');
  }
  const { dati, avvisi } = foglio ? daFogli(foglio) : { dati: vecchio.dati, avvisi: (vecchio.avvisi || []).filter(a => !a.includes(MANCA_FOTO)) };

  const usate = []; // tutte le foto nominate nel foglio
  for (const c of dati.concorrenti) for (const n in c.stage) for (const q of c.stage[n].q) for (const k of ['foto', 'fotoSol'])
    if (q[k] && !/^https?:|^emoji:/i.test(q[k])) usate.push({ c, n, k, id: chiaveFile(q[k]) });
  const nomi = new Set(usate.map(u => u.id));
  // file scaricati due volte: "articolo (1).jpg", "articolo-2.jpg", "articolo copia.jpg" valgono come "articolo.jpg"
  for (const k of Object.keys(nuovi)) {
    const base = k.replace(/( ?\(\d+\)|[ -]\d+| copia( \d+)?| copy( \d+)?)$/, '');
    if (!nomi.has(k) && nomi.has(base) && !nuovi[base]) { nuovi[base] = nuovi[k]; delete nuovi[k]; }
  }
  const sue = Object.keys(nuovi).filter(k => nomi.has(k)).length;
  if (!foglio && !sue) throw new Error('queste foto non sono nel foglio: controlla che abbiano lo stesso nome');
  const media = { ...nuovi };
  for (const k of nomi) if (!media[k] && vecchio?.media?.[k]) media[k] = vecchio.media[k];
  for (const { c, n, k, id } of usate) if (!media[id]) avvisi.push(`${c.nome}, stage ${n}: ${MANCA_FOTO} (${k === 'foto' ? 'domanda' : 'soluzione'})`);
  const heic = saltati.filter(n => /\.hei[cf]$/i.test(n)).length;
  if (heic) avvisi.push(`${heic === 1 ? 'una foto è' : `${heic} foto sono`} in formato HEIC: serve .jpg o .png`);

  const esito = foglio ? `Foglio caricato: ${dati.concorrenti.length} concorrenti${sue ? `, ${sue} foto` : ''}` : sue === 1 ? 'Foto aggiornata' : `${sue} foto aggiornate`;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(dati.concorrenti))));
  return { set: { dati, avvisi, media, id: [...h.slice(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('') }, esito };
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
