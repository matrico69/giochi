// ============================================================
//  IL TRAUMA DEL TRAM 🚋 (18/12/2026, richiesta di Marco: dal video "Melagoodo vs il trauma
//  del tram" + regole del gioco originale, carte scritte da noi)
//  Un GIUDICE guida il tram. Due squadre: ogni squadra mette UN suo INNOCENTE sul proprio
//  binario e UN CATTIVO su quello degli avversari (2 carte per binario, 18/12 Marco), poi ogni
//  membro attacca un MODIFICATORE su qualsiasi carta (anche avversaria), max 4 per carta. Arringa a voce a
//  turni, il giudice muove la LEVA dal telefono (si vede in diretta sulla TV) e alla fine la
//  tira fino in fondo: il tram investe un binario, una 💀 moneta morta a ogni membro di quella squadra.
//  Vince chi prende meno 💀 (i punti in classifica = round in cui ti sei salvato).
//  Modi: 🔄 giudice a turno (squadre rimescolate ogni round) · ⚖️ giudice fisso (squadre fisse,
//  giudice = un giocatore o il game master).
//  Immagini: se esiste img/elenco.json ({carte:[id…], sfondi:n}) le carte usano img/<id>.webp
//  sopra img/sfondo-<n>.webp (fatte con Gemini, tagliate dal robot); se no emoji.
// ============================================================
import { mescolaNuovi, visto } from '../../js/mazzo.js';
import { pgSkin, normalizzaAvatar } from '../../js/avatar.js';
import { nomiSquadre, salvaNomeSquadra, nomiBaseSquadre, controlliNomi } from '../../js/squadre.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MAIU = s => String(s || '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('it-IT');
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const caso = a => a[Math.floor(Math.random() * a.length)];
const STOP = Symbol('stop');
const IMG = new URL('img/', import.meta.url).href;
const IMG2 = new URL('img2/', import.meta.url).href;
// 💀 i gettoni dei morti si chiamano 'monete morte' (Marco, 19/12)
// 🙋 i NOSTRI personaggi nelle carte (segnalazione 19/12: 'storti o buggati'): ritagliati sul loro rettangolo
// (`box` in personaggi.json) e alti come un adulto di Gemini, coi piedi sul binario; usata anche da tram-griglie.html
export function pgVis(av) {
  const s = av && pgSkin(normalizzaAvatar(av));
  if (!s?.box) return null;
  const [x0, y0, x1, y1] = s.box, w = x1 - x0, h = y1 - y0;
  const url = new URL('../../' + s.img + (s.v ? '?v=' + s.v : ''), import.meta.url).href;
  return `<span class="tm-pgc" style="aspect-ratio:${w}/${h}"><img src="${url}" alt="" style="width:${(1024 / w * 100).toFixed(2)}%;left:${(-x0 / w * 100).toFixed(2)}%;top:${(-y0 / h * 100).toFixed(2)}%"></span>`;
}
const mm = n => n === 1 ? '1 moneta morta' : `${n} monete morte`;
// rimpicciolisce la scritta di una carta finché ci sta (min 10 px); usata anche da tram-griglie.html
export function stringiNome(n, min = 10) {
  if (!n.isConnected || !n.clientHeight) return;
  let fs = parseFloat(getComputedStyle(n).fontSize);
  while ((n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1) && fs > min) { fs -= .5; n.style.fontSize = fs + 'px'; }
  n.classList.add('stretto');
}   // carte nuove (robot prepara_tram2.py)

// geometria della scena (px della tela 1600×900): servono al tram che corre sui binari
const G = { x0: 270, cw: 440, gap: 30, y: [173, 493], yb: 333 };
const MAX_MOD = 4;   // modificatori al massimo su una carta
const percorso = s => `M -60 ${G.yb} L 120 ${G.yb} C 200 ${G.yb} 190 ${G.y[s]} ${G.x0} ${G.y[s]} L 1150 ${G.y[s]}`;

const CITAZIONI = ['Non me ne pento', 'Ho seguito il cuore', 'Era evidente', 'Rifarei tutto', 'Il tram ha deciso da solo', 'Dormirò benissimo', 'Chiedo scusa alle famiglie… più o meno', 'Era un piano perfetto', 'Mi hanno convinto con le lacrime', 'Non ho rimpianti, solo un tram'];
const TITOLI = [
  v => `STRAGE AL BIVIO: TRAVOLTI ${v}`,
  v => `TRAM IMPAZZITO, ADDIO A ${v}`,
  v => `TRAGEDIA SUI BINARI: ${v} NON CE L'HANNO FATTA`,
  v => `IL GIUDICE NON HA PIETÀ: INVESTITI ${v}`,
  v => `CACIARA SUI BINARI: ${v} SPAZZATI VIA`,
];

export default {
  nome: 'Il Trauma del Tram',
  corto: 'Tram',
  icona: '🚋',
  colore: '#FF6F7D',
  descrizione: 'Il dilemma del tram, ma a squadre: innocenti sul tuo binario, cattivi su quello degli altri, modificatori assurdi ovunque. Convinci il giudice a investire gli altri. Vince chi ha meno monete morte 💀.',
  collegamento: true,
  minGiocatori: 3,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('tm-on');
    const { esc, sfx, renderBust, renderAvatar } = ctx;
    // carte nuove (19/12, nere e spinte) se ci sono, senza quelle bocciate nel provino
    let DATI;
    try { DATI = await ctx.loadJSON('carte-nuove.json'); } catch { DATI = await ctx.loadJSON('carte.json'); }
    try {
      const pv = await ctx.loadJSON('provino.json');
      const no = c => pv?.voti?.[c.id]?.v === 'no';
      for (const k of ['innocenti', 'cattivi', 'modificatori']) DATI[k] = DATI[k].filter(c => !no(c));
    } catch { }
    let FOTO = { carte: new Set(), sfondi: 0 };
    try { const e = await ctx.loadJSON('img/elenco.json'); FOTO = { carte: new Set(e.carte || []), sfondi: +e.sfondi || 0 }; } catch { }
    // 🎨 immagini nuove (19/12): personaggi alla stessa scala + sfondi larghi con la rotaia misurata
    let FOTO2 = { carte: {}, sfondi: [] };
    try { const e = await ctx.loadJSON('img2/elenco.json'); FOTO2 = { carte: e.carte || {}, sfondi: e.sfondi || [] }; } catch { }
    const SQ = nomiSquadre();
    const conTel = p => p && !p.local && p.connected !== false;
    const attendi = ms => new Promise(r => setTimeout(r, ms));

    let modo = 'turno', nRound = 5, giri = 1, arr = 60, replica = true, adulti = true, conVoi = true;
    // 🔁 impostazioni ricordate per la rivincita
    ({ modo = modo, nRound = nRound, giri = giri, arr = arr, replica = replica, adulti = adulti, conVoi = conVoi } = ctx.ricordo || {});
    ctx.ricorda(() => ({ modo, nRound, giri, arr, replica, adulti, conVoi }));

    // stato
    const posto = new Map();            // modo fisso: pid → 0 | 1 | 'g'
    let fase = 'setup', vivo = true, inPausa = false, k = 0, r = 0, totRound = 0;
    let squadra = new Map();            // round attuale: pid → 0|1
    let giudice = null;                 // player o null (= game master)
    let ordineG = [];                   // modo turno: ordine dei giudici
    let binari = [[], []], leva = 0, levaMax = [0, 0], parla = null;
    let tInt = null, resto = 0, svegli = null, attese = null, scelto = null;
    const morti = new Map(), salvi = new Map(), uccisiInn = new Map(), rimonte = new Map(), bianca = new Set();
    const giornali = [], ultimo = new Map();
    const mazzi = {};
    const MANO = 6;                     // 🃏 modificatori in mano a ogni giocatore (19/12, come il gioco vero)
    const mani = new Map();             // pid → [modificatori]

    const tutti = () => ctx.players().filter(conTel);
    const membri = s => ctx.players().filter(p => squadra.get(p.id) === s);
    const nomeG = () => giudice ? giudice.name : 'il game master';
    const ok = () => { if (!vivo) throw STOP; };
    const pulisciTempo = () => { clearInterval(tInt); tInt = null; };
    const inc = (m, id, n = 1) => m.set(id, (m.get(id) || 0) + n);

    function pesca(tipo) {
      const chiave = { innocenti: 'tram-inn', cattivi: 'tram-cat', modificatori: 'tram-mod' }[tipo];
      if (!mazzi[tipo]?.length) mazzi[tipo] = mescolaNuovi(chiave, DATI[tipo].filter(c => adulti || !c.a));
      return { ...mazzi[tipo].shift() };
    }
    // {G} nei modificatori 'legame' = nome di un altro giocatore della serata
    function conNome(m, pid) {
      if (!m.t.includes('{G}')) return m;
      const altri = ctx.players().filter(p => p.id !== pid);
      const g = caso(altri.length ? altri : ctx.players());
      return { ...m, t: m.t.replaceAll('{G}', MAIU(g?.name || 'qualcuno')), orig: m.t };
    }
    function riempi(pid) {
      const m = mani.get(pid) || [];
      while (m.length < MANO) m.push(conNome(pesca('modificatori'), pid));
      mani.set(pid, m);
      return m;
    }
    const segnaVista = (tipo, c) => { if (!c.player) visto({ innocenti: 'tram-inn', cattivi: 'tram-cat', modificatori: 'tram-mod' }[tipo], c.t); };
    // ogni tanto una carta col personaggio di un giocatore della serata
    function mano(tipo, n, escludi) {
      const carte = Array.from({ length: n }, () => ({ ...pesca(tipo), tipo: tipo === 'cattivi' ? 'cat' : 'inn' }));
      if (conVoi && Math.random() < .3) {
        const p = caso(ctx.players().filter(x => x.id !== escludi));
        if (p) carte[Math.floor(Math.random() * n)] = { t: p.name, e: '🙂', pg: p.avatar, player: true, tipo: tipo === 'cattivi' ? 'cat' : 'inn' };
      }
      return carte;
    }

    // ---------- invio ai telefoni (ricordato per chi si ricollega) ----------
    const manda = (pid, view, data) => { ultimo.set(pid, { view, data }); ctx.sendTo(pid, view, data); };
    const aspetta = (pid, o) => { ultimo.set(pid, { wait: o }); ctx.phoneWait(pid, o); };
    // sfondo: quelli nuovi (con `rot` = altezza della rotaia, 0..1) se ci sono, se no i vecchi
    const sfondoDi = c => {
      if (FOTO2.sfondi.length) { const s = FOTO2.sfondi[c.t.length % FOTO2.sfondi.length]; return { url: IMG2 + s.file, rot: s.rot }; }
      return FOTO.sfondi ? { url: `${IMG}sfondo-${(c.t.length % FOTO.sfondi) + 1}.webp`, rot: 0 } : null;
    };
    // immagine del personaggio: nuova (con altezza: 300 = adulto) o vecchia
    const imgDi = c => c.id && FOTO2.carte[c.id] ? { url: IMG2 + c.id + '.webp', h: FOTO2.carte[c.id].h / 300 }
      : c.id && FOTO.carte.has(c.id) ? { url: IMG + c.id + '.webp', h: 0 } : null;
    const pubCarta = c => { const im = imgDi(c), sf = sfondoDi(c); return { t: c.t, e: c.e, tipo: c.tipo, img: im?.url || null, hh: im?.h || 0, sf: sf?.url || null, rot: sf?.rot || 0, pg: c.pg || null, mods: c.mods.map(m => m.t) }; };
    const pubBinari = () => binari.map(b => b.filter(Boolean).map(pubCarta));

    // ---------- tempo ----------
    function conto(sec) {
      return new Promise(res => {
        pulisciTempo(); resto = sec; mostraTempo();
        svegli = () => { pulisciTempo(); svegli = null; res(); };
        tInt = setInterval(() => {
          if (inPausa) return;
          resto--; mostraTempo();
          if (resto <= 5 && resto > 0) sfx.tickSu?.((5 - resto) / 5);
          if (resto <= 0) svegli?.();
        }, 1000);
      });
    }
    function mostraTempo() {
      const t = ctx.stage.querySelector('.tm-tempo');
      if (!t) return;
      t.hidden = !tInt && !resto;
      t.querySelector('b').textContent = mmss(Math.max(0, resto));
      t.classList.toggle('poco', resto <= 5);
    }
    // raccoglie le risposte dei telefoni: attese = Map pid → info; finisce quando rispondono tutti o col tempo
    async function raccogli(mappa, sec) {
      attese = mappa; scelto = new Map();
      // niente cronometro (segnalazione 18/12): si aspetta che rispondano tutti, Avanti salta
      if (mappa.size) await new Promise(res => { pulisciTempo(); resto = 0; mostraTempo(); svegli = () => { svegli = null; res(); }; });
      const ris = scelto; attese = null; scelto = null; resto = 0; mostraTempo();
      return ris;
    }
    function risposta(pid, v) {
      if (!attese?.has(pid) || scelto.has(pid)) return;
      scelto.set(pid, v); sfx.pop();
      aspetta(pid, { title: 'Fatto! 😈', text: 'Aspetta gli altri…', emoji: '🚋' });
      segnaPronti();
      if ([...attese.keys()].every(id => scelto.has(id))) setTimeout(() => svegli?.(), 500);
    }

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    const assicura = p => { if (!posto.has(p.id)) { const n0 = [...posto.values()].filter(v => v === 0).length, n1 = [...posto.values()].filter(v => v === 1).length; posto.set(p.id, n0 <= n1 ? 0 : 1); } };
    const giudiceFisso = () => ctx.players().find(p => posto.get(p.id) === 'g') || null;
    function pronto() {
      if (modo === 'turno') return tutti().length >= 3;
      const t = [0, 1].map(s => ctx.players().filter(p => posto.get(p.id) === s && conTel(p)).length);
      return t[0] >= 1 && t[1] >= 1 && (giudiceFisso() || ctx.gm);
    }
    function setup() {
      fase = 'setup'; pulisciTempo();
      ctx.players().forEach(assicura);
      ctx.squadre?.(null); ctx.setQuestion(null);
      const okk = pronto();
      const seg = (nome, val, opz) => `<div class="tm-box"><h3>${nome}</h3><div class="tm-seg">${opz.map(([v, t]) => `<button class="${String(val) === String(v) ? 'on' : ''}" data-k="${nome}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
      const pl = p => `<button class="tm-pl" data-id="${p.id}">${renderBust(p.avatar, { size: 64 })}<span>${esc(p.name)}</span></button>`;
      const g = giudiceFisso();
      const corpo = modo === 'turno'
        ? `<div class="tm-giro"><p>Ogni round uno di voi fa il <b>⚖️ GIUDICE</b> e gli altri vengono rimescolati in due squadre.</p><div class="tm-mem">${ctx.players().map(p => `<div class="tm-pl">${renderBust(p.avatar, { size: 64 })}<span>${esc(p.name)}</span></div>`).join('')}</div></div>`
        : `<div class="tm-teams">
            ${[0, 1].map(s => `<div class="tm-team t${s}"><h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2><div class="tm-mem">${ctx.players().filter(p => posto.get(p.id) === s).map(pl).join('') || '<p class="tm-vuoto">Nessuno…</p>'}</div></div>`).join(`<div class="tm-team tg"><h2>⚖️ Giudice</h2><div class="tm-mem">${g ? pl(g) : `<p class="tm-vuoto">${ctx.gm ? '🎮 Il game master' : 'Nessuno…'}</p>`}</div></div>`)}
          </div>`;
      ctx.stage.innerHTML = `<div class="tm"><div class="tm-setup">
        <h1 class="tm-title">🚋 Il Trauma del Tram</h1>
        <div class="tm-row">${seg('Modo', modo, [['turno', '🔄 Giudice a turno'], ['fisso', '⚖️ Giudice fisso']])}</div>
        ${corpo}
        <div class="tm-row">
          ${modo === 'turno' ? seg('Giudice', giri, [[1, '1 volta a testa'], [2, '2 volte a testa']]) : seg('Round', nRound, [[3, '3'], [5, '5'], [8, '8']])}
          ${seg('Arringa', arr, [[45, '45 s'], [60, '1 min'], [90, '1 min e ½']])}
          ${seg('Replica', replica ? 1 : 0, [[1, 'Sì'], [0, 'No']])}
          ${seg('Mazzo', adulti ? 1 : 0, [[0, '😇 Normale'], [1, '🔞 Anche adulti']])}
          ${seg('Carte con voi', conVoi ? 1 : 0, [[1, '🙋 Sì'], [0, 'No']])}
        </div>
        <p class="tm-warn">${okk ? (modo === 'fisso' ? 'Tocca un giocatore per spostarlo: 🔴 → 🔵 → ⚖️' : 'Vince chi prende meno monete morte 💀') : modo === 'turno' ? '⚠️ Servono almeno 3 telefoni' : '⚠️ Serve almeno un telefono per squadra e un giudice (o il game master)'}</p>
        <div class="tm-row">${modo === 'fisso' ? '<button class="btn panna" data-a="mischia">🔀 Mischia</button>' : ''}<button class="btn big menta" data-a="via" ${okk ? '' : 'disabled'}>▶ Inizia</button></div>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('button.tm-pl').forEach(b => b.onclick = () => azione('p:' + b.dataset.id));
      S.querySelectorAll('.tm-team.t0 h2, .tm-team.t1 h2').forEach((h, i) => { h.style.cursor = 'pointer'; h.onclick = () => { const v = prompt(`Nome della squadra ${SQ[i].emoji}`, SQ[i].nome); if (v !== null) azione('nome:' + i, v); }; });
      S.querySelectorAll('[data-k]').forEach(b => b.onclick = () => azione(`set:${b.dataset.k}:${b.dataset.v}`));
      S.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`Il Trauma del Tram · ${DATI.innocenti.length} innocenti, ${DATI.cattivi.length} cattivi, ${DATI.modificatori.length} modificatori`);
      ctx.setControls([
        { id: 'via', label: 'Inizia', icon: '▶️', style: okk ? 'menta' : 'panna' },
        { id: modo === 'turno' ? 'set:Modo:fisso' : 'set:Modo:turno', label: modo === 'turno' ? 'Passa a giudice fisso' : 'Passa a giudice a turno', icon: '🔁', style: 'panna' },
        ...[ // impostazioni anche da iPad e capo lobby: ogni tocco passa all'opzione dopo
          modo === 'turno' ? ['Giudice', giri, [[1, '1 volta a testa'], [2, '2 volte a testa']]] : ['Round', nRound, [[3, '3'], [5, '5'], [8, '8']]],
          ['Arringa', arr, [[45, '45 s'], [60, '1 min'], [90, '1 min e ½']]],
          ['Replica', replica ? 1 : 0, [[1, 'sì'], [0, 'no']]],
          ['Mazzo', adulti ? 1 : 0, [[0, '😇 normale'], [1, '🔞 anche adulti']]],
          ['Carte con voi', conVoi ? 1 : 0, [[1, 'sì'], [0, 'no']]],
        ].map(([k, v, l]) => { const i = Math.max(0, l.findIndex(o => o[0] === v)); return { id: `set:${k}:${l[(i + 1) % l.length][0]}`, label: `${k}: ${l[i][1]}`, icon: '⚙️', style: 'panna' }; }),
        ...(modo === 'fisso' ? [{ id: 'mischia', label: 'Mischia squadre', icon: '🔀', style: 'panna' },
          ...ctx.players().map(p => { const v = posto.get(p.id); return { id: 'p:' + p.id, label: `${p.name}: ${v === 'g' ? '⚖️' : SQ[v].emoji} → ${v === 0 ? SQ[1].emoji : v === 1 ? '⚖️' : SQ[0].emoji}`, icon: v === 'g' ? '⚖️' : SQ[v].emoji, style: v === 'g' ? 'lilla' : v ? 'cielo' : 'rosa' }; }),
          ...controlliNomi(SQ)] : []),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of tutti()) {
        const v = posto.get(p.id);
        if (modo === 'fisso') manda(p.id, 'posto', { v, nome: v === 'g' ? 'Giudice' : SQ[v].nome, emoji: v === 'g' ? '⚖️' : SQ[v].emoji });
        else aspetta(p.id, { title: 'Il Trauma del Tram 🚋', text: 'Si parte tra poco: guarda la TV', emoji: '🚋' });
      }
    }

    // ======================================================
    //  PARTITA
    // ======================================================
    async function partita() {
      try {
        fase = 'intro';
        ordineG = [];
        if (modo === 'turno') { for (let g = 0; g < giri; g++) ordineG.push(...shuffle(tutti().map(p => p.id))); totRound = ordineG.length; }
        else totRound = nRound;
        await ctx.intermezzo('via', { titolo: 'Il Trauma del Tram', sottotitolo: 'Chi prende meno monete morte 💀 vince' }); ok();
        for (r = 1; r <= totRound; r++) { await round(); ok(); }
        fine();
      } catch (e) { if (e !== STOP) { console.error(e); if (vivo) fine(); } }
    }

    function preparaRound() {
      squadra = new Map();
      if (modo === 'turno') {
        let gid = ordineG[r - 1];
        giudice = ctx.player(gid);
        if (!conTel(giudice)) giudice = caso(tutti()) || null;
        const altri = shuffle(tutti().filter(p => p.id !== giudice?.id));
        altri.forEach((p, i) => squadra.set(p.id, i % 2));
      } else {
        giudice = giudiceFisso();
        if (giudice && !conTel(giudice)) giudice = null;
        for (const p of ctx.players()) { const v = posto.get(p.id); if (v === 0 || v === 1) squadra.set(p.id, v); }
      }
      ctx.squadre?.(Object.fromEntries(ctx.players().filter(p => squadra.has(p.id)).map(p => [p.id, { i: squadra.get(p.id), emoji: SQ[squadra.get(p.id)].emoji }])));
    }

    async function round() {
      preparaRound();
      binari = [[null, null], [null, null]];   // [innocente della squadra, cattivo degli avversari]
      leva = 0; levaMax = [0, 0]; parla = null;
      fase = 'intro';
      await ctx.intermezzo('round', { titolo: `Round ${r} di ${totRound}`, sottotitolo: `⚖️ ${nomeG()} guida il tram` }); ok();
      for (const p of tutti()) aspetta(p.id, p.id === giudice?.id ? { title: 'Sei il GIUDICE ⚖️', text: 'Guarda i binari che si riempiono…', emoji: '⚖️' } : { title: `Sei nei ${SQ[squadra.get(p.id)]?.nome}`, text: 'Si gioca a turno: aspetta il tuo', emoji: SQ[squadra.get(p.id)]?.emoji || '🚋' });

      // ruoli nella squadra (girano a ogni round)
      const ruoli = [0, 1].map(s => {
        const m = membri(s).filter(conTel);
        const n = m.length; if (!n) return { inn: null, cat: null, mod: [] };
        const inn = m[r % n], cat = m[(r + 1) % n];
        // modificatori: a turno, fino a 3 per squadra, prima chi non ha scelto le carte
        const mod = [...m.filter(p => p !== inn && p !== cat), ...m.filter(p => p === inn || p === cat)].slice(0, 3);   // ognuno gioca 1 carta dalla sua mano
        return { inn, cat, mod };
      });
      disegna();

      // 1-3) A TURNO: innocenti, cattivi, poi i modificatori, una carta per squadra alla volta
      await turni(ruoli); ok();
      // 4) ARRINGHE
      await arringhe(); ok();
      // 5) LA LEVA
      const s = await decidi(); ok();
      await investi(s); ok();
      await giornale(s); ok();
    }

    // 🔁 A TURNO (19/12, Marco: 'ogni turno per squadra si gioca una carta'): le squadre si alternano,
    // una carta per volta (prima gli innocenti, poi i cattivi, poi i modificatori), e ognuno vede le mosse degli altri
    async function turni(ruoli) {
      const ordine = [r % 2, 1 - r % 2];
      for (const tipo of ['inn', 'cat']) for (const s of ordine) { await turnoScelta(tipo, s, ruoli[s][tipo]); ok(); }
      const giri = Math.max(...[0, 1].map(s => ruoli[s].mod.length));
      for (let j = 0; j < giri; j++) for (const s of ordine) { const p = ruoli[s].mod[j]; if (p) { await turnoMod(s, p, j, ruoli); ok(); } }
    }
    function attesaAltri(chi, testo) {
      for (const q of tutti()) if (q.id !== chi?.id) aspetta(q.id, { title: chi ? `Tocca a ${chi.name}` : 'Aspetta…', text: testo, emoji: '⏳' });
    }

    async function turnoScelta(tipo, s, p) {
      fase = tipo; k++;
      const att = new Map();
      const carte = mano(tipo === 'inn' ? 'innocenti' : 'cattivi', 4, p?.id);
      const cosa = tipo === 'inn' ? `un INNOCENTE da salvare sul binario ${SQ[s].emoji}` : `un CATTIVO per il binario ${SQ[1 - s].emoji} degli avversari`;
      if (p) {
        att.set(p.id, { s, carte });
        manda(p.id, 'scegli', { tipo, k, carte: carte.map(c => ({ ...pubCarta({ ...c, mods: [] }) })), dove: tipo === 'inn' ? `sul TUO binario ${SQ[s].emoji}` : `sul binario degli AVVERSARI ${SQ[1 - s].emoji}` });
      }
      attesaAltri(p, `Sceglie ${tipo === 'inn' ? 'un innocente 😇' : 'un cattivo 😈'}`);
      banner(`${SQ[s].emoji} ${esc(SQ[s].nome)}${p ? ` · <b>${esc(p.name)}</b>` : ''} sceglie ${cosa}`, att);
      ctx.setControls([{ id: 'next', label: 'Salta il turno', icon: '⏭️', style: 'panna' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      const ris = await raccogli(att, 40); ok();
      const i = p && ris.has(p.id) ? Math.max(0, Math.min(carte.length - 1, +ris.get(p.id) || 0)) : Math.floor(Math.random() * carte.length);
      const c = { ...carte[i], mods: [], da: p?.id };
      segnaVista(tipo === 'inn' ? 'innocenti' : 'cattivi', c);
      const dove = tipo === 'inn' ? s : 1 - s;
      binari[dove][tipo === 'inn' ? 0 : 1] = c;
      banner(tipo === 'inn' ? `${SQ[s].emoji} ${esc(SQ[s].nome)} salvano…` : `${SQ[s].emoji} ${esc(SQ[s].nome)} piazzano sul binario di ${esc(SQ[1 - s].nome)}…`);
      for (let t = 0; t < 6; t++) { sfx.tickSu?.(t / 6); await attendi(140); }
      disegna(); ok();
      const el = ctx.stage.querySelector(`.tm-bin.t${dove} .tm-c[data-i="${tipo === 'inn' ? 0 : 1}"]`);
      el?.classList.add('entra', tipo);
      tipo === 'inn' ? sfx.correct() : sfx.buzzer();
      await attendi(1900); ok();
    }

    const carta2 = b => binari[Math.floor(b / 2)]?.[b % 2];
    const libera = b => { const c = carta2(b); return c && c.mods.length < MAX_MOD; };
    const bers = () => binari.flatMap((b, s) => b.map((c, i) => c && ({ b: s * 2 + i, s, t: c.t, e: c.e, tipo: c.tipo, n: c.mods.length, max: MAX_MOD })).filter(Boolean));
    async function turnoMod(s, p, j, ruoli) {
      fase = 'mod'; k++;
      if (!bers().some(x => x.n < MAX_MOD)) return;   // tutte piene
      const att = new Map();
      const carte = riempi(p.id);
      att.set(p.id, { s, carte });
      manda(p.id, 'mod', { k, mano: true, mods: carte.map(c => ({ t: c.t, e: c.e, k: c.k || '' })), bianca: !bianca.has(p.id), bers: bers(), sq: s, nomi: SQ.map(x => ({ nome: x.nome, emoji: x.emoji })) });
      attesaAltri(p, 'Gioca un modificatore 🏷️');
      const tot = Math.max(ruoli[0].mod.length, ruoli[1].mod.length);
      banner(`🏷️ ${SQ[s].emoji} ${esc(SQ[s].nome)} · <b>${esc(p.name)}</b> attacca un modificatore <small>(${j + 1}/${tot})</small>`, att);
      ctx.setControls([{ id: 'next', label: 'Salta il turno', icon: '⏭️', style: 'panna' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      const ris = await raccogli(att, 50); ok();
      const v = ris.get(p.id);
      if (!v) return;   // ha saltato: la mano resta com'è
      let m, b;
      if (v.w && !bianca.has(p.id)) { m = { t: '…' + String(v.w).replace(/^[.…\s]+/, '').slice(0, 70), e: '✍️', da: p.id, scritto: true }; bianca.add(p.id); }
      else {
        const i = Math.max(0, Math.min(carte.length - 1, +v.i || 0));
        m = { ...carte[i], da: p.id };
        carte.splice(i, 1);   // giocata: esce dalla mano, le altre restano
      }
      b = Math.max(0, Math.min(3, +v.b || 0));
      // carta già piena (4 modificatori): va sulla carta più vicina con posto
      if (!libera(b)) b = [b ^ 1, s * 2, s * 2 + 1, 0, 1, 2, 3].find(libera) ?? -1;
      if (b < 0) return;
      if (!m.scritto) segnaVista('modificatori', m.orig ? { ...m, t: m.orig } : m);
      carta2(b).mods.push(m);
      disegna(); ok();
      const el = ctx.stage.querySelector(`.tm-bin.t${Math.floor(b / 2)} .tm-c[data-i="${b % 2}"] .tm-mod:last-child`);
      el?.classList.add('sciaf');
      sfx.pop(); sfx.whoosh?.();
      await attendi(1700); ok();
    }

    async function arringhe() {
      fase = 'arringa';
      const primo = r % 2;
      const turni = [[primo, arr], [1 - primo, arr], ...(replica ? [[primo, 30], [1 - primo, 30]] : [])];
      ctx.setQuestion({ titolo: `⚖️ Giudice: ${nomeG()}`, elenco: binari.flatMap((b, s) => b.map(c => ({ t: `${SQ[s].emoji} ${MAIU(c.t)}${c.mods.length ? ' · ' + c.mods.map(m => m.t).join(' · ') : ''}`, ok: c.tipo === 'inn' }))) });
      for (let i = 0; i < turni.length; i++) {
        const [s, sec] = turni[i];
        parla = s;
        disegna();
        banner(`🎤 ${i >= 2 ? 'REPLICA' : 'ARRINGA'}: TOCCA A ${esc(MAIU(SQ[s].nome))}`);
        sfx.fanfare?.();
        mandaGiudice('arringa');
        for (const p of tutti()) if (p.id !== giudice?.id) manda(p.id, 'tavolo', { binari: pubBinari(), mio: squadra.get(p.id), parla: squadra.get(p.id) === s, giudice: nomeG(), replica: i >= 2, nomi: SQ.map(x => ({ nome: x.nome, emoji: x.emoji })) });
        ctx.setControls([{ id: 'next', label: 'Tocca agli altri', icon: '⏭️', style: 'panna' }, { id: 'tempo', label: '+15 s', icon: '⏱️', style: 'panna' }, ...controlliTira(), { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
        await conto(sec); ok();
        if (fase !== 'arringa') return; // il game master ha già tirato
      }
      parla = null;
    }
    const controlliTira = () => [0, 1].map(s => ({ id: 'tira:' + s, label: `Investi ${SQ[s].nome}`, icon: SQ[s].emoji, style: 'corallo', segreto: true }));
    function mandaGiudice(f) {
      if (!giudice) return;
      manda(giudice.id, 'giudice', { fase: f, k, binari: pubBinari(), parla, leva, nomi: SQ.map(x => ({ nome: x.nome, emoji: x.emoji })) });
    }

    let tirato = null;
    async function decidi() {
      if (tirato == null) {
        fase = 'decidi'; parla = null;
        disegna();
        banner(`🕹️ ${esc(MAIU(nomeG()))}, TIRA LA LEVA!`);
        mandaGiudice('decidi');
        for (const p of tutti()) if (p.id !== giudice?.id) aspetta(p.id, { title: `${nomeG()} sta decidendo…`, text: 'Pregate 🙏', emoji: '🕹️' });
        ctx.setControls([...controlliTira(), { id: 'caso', label: 'Decide il tram (a caso)', icon: '🎲', style: 'panna' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
        await new Promise(res => { pulisciTempo(); resto = 0; mostraTempo(); svegli = () => { svegli = null; res(); }; }); ok();
      }
      let s = tirato;
      if (s == null) s = leva < -0.15 ? 0 : leva > 0.15 ? 1 : (Math.random() < .5 ? 0 : 1);
      tirato = null;
      return s;
    }
    function tira(s) {
      if (fase !== 'decidi' && fase !== 'arringa') return;
      tirato = s; fase = 'decidi'; leva = s ? 1 : -1; aggiornaLeva();
      svegli?.();
    }

    // il tram corre sul binario scelto e travolge le carte
    async function investi(s) {
      fase = 'investi'; resto = 0;
      leva = s ? 1 : -1; disegna();
      banner(`💥 ${esc(MAIU(nomeG()))} HA SCELTO!`);
      for (const p of tutti()) aspetta(p.id, { title: 'Il tram parte…', text: 'Guarda la TV! 🚋', emoji: '🚋' });
      const tram = ctx.stage.querySelector('.tm-tram'), path = ctx.stage.querySelector(`#tm-p${s}`);
      if (tram && path) {
        [0, 260, 520].forEach(w => setTimeout(() => sfx.tock?.(), w));
        await attendi(700); ok();
        const L = path.getTotalLength(), durata = 3000, t0 = performance.now();
        const colpite = new Set();
        await new Promise(res => {
          const passo = now => {
            if (!vivo) return res();
            const u = Math.min(1, (now - t0) / durata), e = u * u * (1.4 - .4 * u);
            const pt = path.getPointAtLength(e * L), pt2 = path.getPointAtLength(Math.min(L, e * L + 2));
            tram.style.transform = `translate(${pt.x}px, ${pt.y}px) rotate(${Math.atan2(pt2.y - pt.y, pt2.x - pt.x)}rad)`;
            for (let i = 0; i < 2; i++) {
              if (!colpite.has(i) && pt.x > G.x0 + i * (G.cw + G.gap) + 40) {
                colpite.add(i);
                ctx.stage.querySelector(`.tm-bin.t${s} .tm-c[data-i="${i}"]`)?.classList.add('colpita');
                sfx.buzzer(); ctx.stage.querySelector('.tm-scena')?.classList.remove('trema'); void ctx.stage.offsetWidth; ctx.stage.querySelector('.tm-scena')?.classList.add('trema');
              }
            }
            tram.style.opacity = u > .85 ? String(Math.max(0, (1 - u) / .15)) : '1';
            u < 1 ? requestAnimationFrame(passo) : res();
          };
          requestAnimationFrame(passo);
        });
      }
      ok();
      // 💀 alla squadra investita, +1 punto a quella salva
      const morte = membri(s), salva = membri(1 - s);
      morte.forEach(p => { inc(morti, p.id); ctx.emote(p.id, 'triste', 2500); });
      salva.forEach(p => { inc(salvi, p.id); ctx.addPoints(p.id, 1); ctx.emote(p.id, 'esulta', 2500); });
      if (levaMax[1 - s] >= .7) salva.forEach(p => inc(rimonte, p.id)); // la leva puntava su di loro e si sono salvati
      if (giudice) inc(uccisiInn, giudice.id, binari[s].filter(c => c?.tipo === 'inn').length);
      ctx.stage.querySelector(`.tm-bin.t${1 - s}`)?.classList.add('salvo');
      ctx.stage.querySelector(`.tm-bin.t${s}`)?.classList.add('morto');
      aggiornaPannelli();
      ctx.confetti({ count: 50 });
      for (const p of tutti()) {
        if (p.id === giudice?.id) aspetta(p.id, { title: 'Fatto. 🚋', text: `Hai investito ${SQ[s].nome}`, emoji: '😈' });
        else if (squadra.get(p.id) === s) aspetta(p.id, { title: 'INVESTITI! 💀', text: '+1 moneta morta', emoji: '💀' });
        else aspetta(p.id, { title: 'SALVI! 🎉', text: 'Questa volta è andata bene', emoji: '😇', mood: 'felice' });
      }
      await attendi(3200);
    }

    // 📰 la prima pagina del giornale
    async function giornale(s) {
      fase = 'giornale';
      const vitt = binari[s].filter(Boolean), salvi2 = binari[1 - s].filter(Boolean);
      const nomeC = c => MAIU(c.t) + (c.mods.length ? ` (CHE ${MAIU(c.mods[0].t.replace(/^[.…\s]+/, ''))})` : '');
      const lista = vitt.map(nomeC);
      const testa = caso(TITOLI)(lista.slice(0, -1).join(', ') + ' E ' + lista.at(-1));
      const cit = caso(CITAZIONI);
      const data = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      giornali.push({ r, testa, giudice: nomeG(), squadra: SQ[s].nome });
      ctx.stage.querySelector('.tm')?.insertAdjacentHTML('beforeend', `<div class="tm-giornale"><div class="tm-carta">
        <div class="tm-testata"><small>${esc(data)} · Edizione straordinaria · € 1,50</small><h2>LA GAZZETTA DEL BIVIO</h2></div>
        <h1 style="font-size:${testa.length > 150 ? 28 : testa.length > 100 ? 33 : 40}px">${esc(testa)}</h1>
        <div class="tm-foto">${vitt.map(c => `<figure>${visuale(c, 120)}<figcaption>${esc(MAIU(c.t))}</figcaption></figure>`).join('')}</div>
        <p class="tm-cit">Il giudice <b>${esc(nomeG())}</b>: «${esc(cit)}»</p>
        <p class="tm-salvi">Salvi per miracolo: ${salvi2.map(c => esc(MAIU(c.t))).join(', ')}</p>
      </div></div>`);
      sfx.whoosh?.();
      ctx.setControls([{ id: 'next', label: r < totRound ? 'Prossimo round' : 'Classifica finale', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      ctx.setQuestion(null);
      ctx.setInfo(`Round ${r}/${totRound} · investiti ${SQ[s].nome}`);
      await attendi(2500); ok();
      await ctx.waitNext(); ok();
    }

    function fine() {
      if (fase === 'fine') return;
      pulisciTempo(); fase = 'fine'; vivo = false;
      const gioc = ctx.players().filter(p => morti.has(p.id) || salvi.has(p.id));
      if (gioc.length) {
        const min = Math.min(...gioc.map(p => morti.get(p.id) || 0));
        if (gioc.length > 2) gioc.filter(p => (morti.get(p.id) || 0) === min).forEach(p => ctx.medaglia(p.id, { emoji: '😇', nome: 'Santo', desc: `Solo ${mm(min)} 💀 in tutta la partita` }));
      }
      const top = Math.max(0, ...uccisiInn.values());
      if (top >= 2) for (const [pid, n] of uccisiInn) if (n === top) ctx.medaglia(pid, { emoji: '🔪', nome: 'Serial killer', desc: `Da giudice ha investito ${n} innocenti` });
      for (const [pid, n] of rimonte) ctx.medaglia(pid, { emoji: '😈', nome: 'Avvocato del diavolo', desc: n > 1 ? `Salvato ${n} volte con la leva contro` : 'Salvato con la leva tutta contro' });
      ctx.setControls([]); ctx.setQuestion(null); ctx.squadre?.(null);
      ctx.end();
    }

    // ======================================================
    //  DISEGNO TV
    // ======================================================
    function visuale(c, size = 150) {
      if (c.pg) return pgVis(c.pg) || `<div class="tm-pg">${renderAvatar(c.pg, { size })}</div>`;
      const im = imgDi(c);
      if (im) return `<img class="tm-img${im.h ? ' scala' : ''}" src="${im.url}" alt=""${im.h ? ` style="height:${(im.h * 100).toFixed(1)}%"` : ''}>`;
      return `<span class="tm-e">${c.e}</span>`;
    }
    // 🔤 scritte delle carte (19/12, scelta C2 di Marco): partono grandi e si rimpiccioliscono finché ci stanno tutte
    // anche gli adesivi dei modificatori (collaudo 19/12: '…con l'ananas insieme' tagliato)
    const stringi = () => { for (const n of ctx.stage.querySelectorAll('.tm-nome:not(.stretto)')) stringiNome(n); for (const n of ctx.stage.querySelectorAll('.tm-mod:not(.stretto)')) stringiNome(n, 9); };
    const osserva = new MutationObserver(() => requestAnimationFrame(stringi));
    osserva.observe(ctx.stage, { childList: true, subtree: true });
    function carta(c, i) {
      if (!c) return `<div class="tm-c vuota" data-i="${i}"><span>?</span></div>`;
      const n = MAIU(c.t).length;
      const sf = sfondoDi(c);
      return `<div class="tm-c ${c.tipo}${c.mods.length ? ' con-mod m' + c.mods.length : ''}" data-i="${i}">
        <div class="tm-quadro${sf ? ' sf' : ''}${sf?.rot ? ' sf2' : ''}"${sf ? ` style="--sf:url('${sf.url}')${sf.rot ? `;--rot:${sf.rot}` : ''}"` : ''}>
          <div class="tm-vis">${visuale(c, 130)}</div>
          <div class="tm-mods">${c.mods.map(m => `<div class="tm-mod${m.k ? ' k-' + m.k : ''}">${m.e} ${esc(m.t)}</div>`).join('')}</div>
          <i class="tm-boom">💥</i>
        </div>
        <div class="tm-nome" style="--fs:22px"><i>${c.tipo === 'cat' ? '😈' : '😇'}</i>${esc(MAIU(c.t))}</div>
      </div>`;
    }
    function pannello(s) {
      return `<div class="tm-pan"><h3>${SQ[s].emoji} ${esc(SQ[s].nome)}${parla === s ? ' <i>🎤</i>' : ''}</h3>
        <div class="tm-pmem">${membri(s).map(p => `<div class="tm-pm">${renderBust(p.avatar, { size: 54 })}<b>💀${morti.get(p.id) || 0}</b><span>${esc(p.name)}</span></div>`).join('')}</div></div>`;
    }
    function disegna() {
      ctx.stage.innerHTML = `<div class="tm tm-gioco">
        <div class="tm-top"><div class="tm-ban"></div><div class="tm-tempo" hidden>⏱️ <b>0:00</b></div></div>
        <div class="tm-scena">
          <svg class="tm-svg" width="1600" height="640" viewBox="0 0 1600 640">
            ${[0, 1].map(s => `<path id="tm-p${s}" class="tm-rot t${s} ${leva && (leva < 0 ? 0 : 1) === s ? 'scelto' : ''}" d="${percorso(s)}"/>`).join('')}
          </svg>
          <div class="tm-g">${giudice ? renderBust(giudice.avatar, { size: 84 }) : '<span class="tm-gm">🎮</span>'}<div><small>⚖️ GIUDICE</small><b>${esc(nomeG())}</b></div></div>
          <div class="tm-leva" style="--leva:${leva}"><i></i><b></b></div>
          <div class="tm-tram"></div>
          ${[0, 1].map(s => `<div class="tm-bin t${s} ${parla === s ? 'parla' : ''}"><div class="tm-carte">${[0, 1].map(i => carta(binari[s][i], i)).join('')}</div>${pannello(s)}</div>`).join('')}
        </div>
      </div>`;
      const tram = ctx.stage.querySelector('.tm-tram');
      if (tram) tram.style.transform = `translate(80px, ${G.yb}px)`;
      mostraTempo();
      ctx.setInfo(`Round ${r}/${totRound} · ⚖️ ${nomeG()}`);
    }
    function banner(html, att) {
      const b = ctx.stage.querySelector('.tm-ban');
      if (b) b.innerHTML = html + (att?.size ? `<span class="tm-chi">${[...att.keys()].map(id => { const p = ctx.player(id); return p ? `<i data-id="${id}">${renderBust(p.avatar, { size: 36 })}</i>` : ''; }).join('')}</span>` : '');
    }
    function segnaPronti() { for (const id of scelto?.keys() || []) ctx.stage.querySelector(`.tm-chi i[data-id="${id}"]`)?.classList.add('ok'); }
    function aggiornaLeva() { ctx.stage.querySelector('.tm-leva')?.style.setProperty('--leva', leva); ctx.stage.querySelectorAll('.tm-bin').forEach((b, s) => b.classList.toggle('mira', Math.abs(leva) > .2 && (leva < 0 ? 0 : 1) === s)); }
    function aggiornaPannelli() { [0, 1].forEach(s => { const p = ctx.stage.querySelector(`.tm-bin.t${s} .tm-pan`); if (p) p.outerHTML = pannello(s); }); }

    // ======================================================
    //  COMANDI
    // ======================================================
    function azione(id, valore) {
      if (id.startsWith('nome:')) { salvaNomeSquadra(+id.slice(5), valore ?? ''); Object.assign(SQ[+id.slice(5)], nomiSquadre()[+id.slice(5)]); if (fase === 'setup') setup(); return; }
      if (id === 'nomi-base') { nomiBaseSquadre(); [0, 1].forEach(i => Object.assign(SQ[i], nomiSquadre()[i])); if (fase === 'setup') setup(); return; }
      if (fase === 'setup') {
        if (id.startsWith('p:')) {
          const pid = id.slice(2), v = posto.get(pid);
          if (v === 1) { for (const [q, w] of posto) if (w === 'g') posto.set(q, 0); posto.set(pid, 'g'); }
          else posto.set(pid, v === 0 ? 1 : 0);
          sfx.click(); return setup();
        }
        if (id.startsWith('set:')) {
          const [, kk, v] = id.split(':');
          if (kk === 'Modo') modo = v;
          if (kk === 'Round') nRound = +v;
          if (kk === 'Giudice') giri = +v;
          if (kk === 'Arringa') arr = +v;
          if (kk === 'Replica') replica = v === '1';
          if (kk === 'Mazzo') adulti = v === '1';
          if (kk === 'Carte con voi') conVoi = v === '1';
          sfx.click(); return setup();
        }
        if (id === 'mischia') { const g = giudiceFisso(); shuffle(ctx.players().filter(p => p !== g)).forEach((p, i) => posto.set(p.id, i % 2)); sfx.whoosh?.(); return setup(); }
        if (id === 'via' || id === 'next') { if (pronto()) partita(); return; }
        if (id === 'end') { vivo = false; return ctx.end({ podio: false }); }
        return;
      }
      if (id.startsWith('tira:')) return tira(+id.slice(5));
      switch (id) {
        case 'next': if (fase !== 'giornale' && !(fase === 'decidi' && giudice)) svegli?.(); break;
        case 'caso': if (fase === 'decidi') svegli?.(); break;
        case 'tempo': if (tInt) resto += 15; mostraTempo(); break;
        case 'end': if (fase !== 'fine') { vivo = false; pulisciTempo(); svegli?.(); fine(); } break;
      }
    }
    setup();
    window.__tram = { fase: () => fase, leva: () => leva, round: () => r, mani: () => Object.fromEntries([...mani].map(([id, m]) => [ctx.player(id)?.name, m.map(c => c.t)])) };

    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'posto' && fase === 'setup' && modo === 'fisso') { const v = posto.get(p.id); if (v !== 'g') { posto.set(p.id, 1 - v); setup(); } return; }
        if (d.k !== k) return;
        if (d.a === 'scegli') return risposta(p.id, d.i);
        if (d.a === 'mod') return risposta(p.id, { i: d.i, w: d.w, b: d.b });
        if (p.id === giudice?.id) {
          if (d.a === 'leva' && (fase === 'arringa' || fase === 'decidi')) {
            leva = Math.max(-1, Math.min(1, +d.v || 0));
            const s = leva < 0 ? 0 : 1; levaMax[s] = Math.max(levaMax[s], Math.abs(leva));
            aggiornaLeva();
          }
          if (d.a === 'tira' && fase === 'decidi') tira(d.s ? 1 : 0);
        }
      },
      onPlayerJoin(p) {
        if (fase === 'setup') { assicura(p); return setup(); }
        const u = ultimo.get(p.id);
        if (!u || !conTel(p)) return;
        if (u.wait) ctx.phoneWait(p.id, u.wait); else ctx.sendTo(p.id, u.view, u.data);
      },
      onPause(on) { inPausa = !!on; },
      destroy() { vivo = false; osserva.disconnect(); pulisciTempo(); document.body.classList.remove('tm-on'); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    const MA = s => String(s || '').toLocaleUpperCase('it-IT');
    const vis = c => `<div class="tmp-q${c.rot ? ' sf2' : ''}"${c.sf ? ` style="background-image:url('${c.sf}')${c.rot ? `;--rot:${c.rot}` : ''}"` : ''}>${c.pg ? (pgVis(c.pg) || api.renderAvatar(c.pg, { size: 130 })) : c.img ? `<img src="${c.img}" alt=""${c.hh ? ` style="height:${(c.hh * 78).toFixed(1)}%"` : ''}>` : `<span>${c.e}</span>`}</div>`;
    const lista = (b, s, nomi) => `<div class="tmp-bin t${s}"><h4>${nomi[s].emoji} ${esc(nomi[s].nome)}</h4>${b.map(c => `<div class="tmp-riga ${c.tipo}"><b>${c.e} ${esc(MA(c.t))}</b>${c.mods.map(m => `<i>${esc(m)}</i>`).join('')}</div>`).join('')}</div>`;

    if (view === 'posto') {
      root.innerHTML = `<div class="tmp tmp-msg"><div class="tmp-big">${d.emoji}</div><h1>${d.v === 'g' ? 'Sei il GIUDICE' : 'Sei in ' + esc(d.nome)}</h1>${d.v === 'g' ? '' : '<button class="btn panna" id="tmp-c">🔁 Cambia squadra</button>'}</div>`;
      root.querySelector('#tmp-c')?.addEventListener('click', () => { api.vibrate(20); api.send({ a: 'posto' }); });
    } else if (view === 'scegli') {
      root.innerHTML = `<div class="tmp">
        <h2>${d.tipo === 'inn' ? '😇 Scegli un INNOCENTE' : '😈 Scegli un CATTIVO'}</h2>
        <p class="tmp-nota">Lo metti ${esc(d.dove)}</p>
        <div class="tmp-mano">${d.carte.map((c, i) => `<button class="tmp-carta ${c.tipo}" data-i="${i}">${vis(c)}<b>${esc(MA(c.t))}</b></button>`).join('')}</div>
      </div>`;
      root.querySelectorAll('.tmp-carta').forEach(b => b.onclick = () => { root.querySelectorAll('.tmp-carta').forEach(x => x.disabled = true); b.classList.add('on'); api.vibrate(40); api.send({ a: 'scegli', i: +b.dataset.i, k: d.k }); });
    } else if (view === 'mod') {
      let scelta = null, scritto = '';
      const passo1 = () => {
        root.innerHTML = `<div class="tmp">
          <h2>🃏 La tua mano: gioca un MODIFICATORE</h2>
          <p class="tmp-nota">Poi scegli su quale carta attaccarlo, anche degli avversari. ${d.mano ? 'Quelli che non giochi restano in mano.' : ''}</p>
          <div class="tmp-mods">${d.mods.map((m, i) => `<button class="tmp-mod${m.k ? ' k-' + m.k : ''}" data-i="${i}">${m.e} ${esc(m.t)}</button>`).join('')}</div>
          ${d.bianca ? `<div class="tmp-bianca"><input id="tmp-w" maxlength="70" placeholder="✍️ …oppure scrivilo tu (1 a partita)" autocomplete="off"><button class="btn sm menta" id="tmp-wok">OK</button></div>` : ''}
        </div>`;
        root.querySelectorAll('.tmp-mod').forEach(b => b.onclick = () => { scelta = +b.dataset.i; scritto = ''; api.vibrate(20); passo2(); });
        root.querySelector('#tmp-wok')?.addEventListener('click', () => { const v = root.querySelector('#tmp-w').value.trim(); if (v.length < 3) return api.vibrate([30, 40, 30]); scritto = v; scelta = -1; passo2(); });
      };
      const passo2 = () => {
        const m = scelta >= 0 ? d.mods[scelta] : { e: '✍️', t: '…' + scritto.replace(/^[.…\s]+/, '') };
        root.innerHTML = `<div class="tmp">
          <div class="tmp-mod on${m.k ? ' k-' + m.k : ''}">${m.e} ${esc(m.t)}</div>
          <h2>Su chi lo attacchi?</h2>
          ${[0, 1].map(s => `<div class="tmp-bers t${s}"><h4>${d.nomi[s].emoji} ${esc(d.nomi[s].nome)}${s === d.sq ? ' (voi)' : ''}</h4>${d.bers.filter(x => x.s === s).map(x => `<button class="tmp-b ${x.tipo}" data-b="${x.b}"${x.n >= (x.max || 4) ? ' disabled' : ''}>${x.e} ${esc(MA(x.t))}${x.n ? ` <small>🏷️${x.n}/${x.max || 4}${x.n >= (x.max || 4) ? ' piena' : ''}</small>` : ''}</button>`).join('')}</div>`).join('')}
          <button class="btn panna" id="tmp-ind">‹ Cambia modificatore</button>
        </div>`;
        root.querySelectorAll('.tmp-b:not([disabled])').forEach(b => b.onclick = () => { root.querySelectorAll('.tmp-b').forEach(x => x.disabled = true); b.classList.add('on'); api.vibrate(40); api.send({ a: 'mod', i: scelta, w: scelta < 0 ? scritto : null, b: +b.dataset.b, k: d.k }); });
        root.querySelector('#tmp-ind').onclick = passo1;
      };
      passo1();
    } else if (view === 'tavolo') {
      const io = d.parla;
      root.innerHTML = `<div class="tmp ${io ? 'tmp-parla' : ''}">
        <div class="tmp-ban">${io ? `🎤 TOCCA A VOI!<small>${d.replica ? 'Replica: smontate gli avversari' : `Convincete ${esc(d.giudice)} a investire gli altri`}</small>` : `🤐 Parlano gli avversari<small>${d.replica ? 'Replica' : 'Preparate la risposta'}</small>`}</div>
        ${[0, 1].map(s => lista(d.binari[s], s, d.nomi)).join('')}
        <p class="tmp-nota">Il vostro binario: ${d.nomi[d.mio]?.emoji || ''} ${esc(d.nomi[d.mio]?.nome || '')}</p>
      </div>`;
    } else if (view === 'giudice') {
      const W = window.__tmp || (window.__tmp = {});
      W.v = d.leva || 0;
      root.innerHTML = `<div class="tmp tmp-giu">
        <div class="tmp-ban">${d.fase === 'decidi' ? '🕹️ TIRA LA LEVA FINO IN FONDO' : `🎤 Parlano ${d.nomi[d.parla]?.emoji} ${esc(d.nomi[d.parla]?.nome || '')}`}<small>${d.fase === 'decidi' ? 'Trascina fino in cima o in fondo e lascia' : 'Muovi la leva: la vedono tutti sulla TV 😏'}</small></div>
        <div class="tmp-giuc">
          <div class="tmp-liste">${[0, 1].map(s => lista(d.binari[s], s, d.nomi)).join('')}</div>
          <div class="tmp-leva ${d.fase}">
            <div class="tmp-lt t0">⬆️ ${d.nomi[0].emoji}</div>
            <div class="tmp-guida"><div class="tmp-pomo"></div></div>
            <div class="tmp-lt t1">⬇️ ${d.nomi[1].emoji}</div>
          </div>
        </div>
      </div>`;
      const guida = root.querySelector('.tmp-guida'), pomo = root.querySelector('.tmp-pomo');
      let tocco = false, ult = 0, tirata = false;
      const metti = v => { W.v = Math.max(-1, Math.min(1, v)); pomo.style.setProperty('--v', W.v); };
      metti(W.v);
      const da = e => { const r = guida.getBoundingClientRect(); return ((e.clientY - r.top) / r.height) * 2 - 1; };
      const manda = forza => { const t = performance.now(); if (forza || t - ult > 120) { ult = t; api.send({ a: 'leva', v: Math.round(W.v * 100) / 100, k: d.k }); } };
      guida.addEventListener('pointerdown', e => { tocco = true; try { guida.setPointerCapture(e.pointerId); } catch { } metti(da(e)); manda(); });
      guida.addEventListener('pointermove', e => { if (!tocco) return; metti(da(e)); manda(); if (Math.abs(W.v) > .95) api.vibrate(8); });
      const lascia = () => {
        if (!tocco) return; tocco = false; manda(true);
        if (d.fase === 'decidi' && !tirata && Math.abs(W.v) >= .92) { tirata = true; api.vibrate([60, 40, 120]); api.send({ a: 'tira', s: W.v > 0 ? 1 : 0, k: d.k }); root.querySelector('.tmp-ban').innerHTML = '💥 FATTO!<small>Guarda la TV</small>'; }
      };
      guida.addEventListener('pointerup', lascia); guida.addEventListener('pointercancel', lascia);
      guida.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    }
  },
};
