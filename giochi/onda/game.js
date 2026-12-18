// ============================================================
//  SULLA STESSA ONDA 📡 (18/12/2026, richiesta di Marco: "tipo Wavelength")
//  Uno a turno fa il SENSITIVO: sul telefono vede una scala (es. FREDDO ↔ CALDO) e un
//  punto segreto sulla scala, e scrive UN indizio ("il tè della nonna").
//  Gli altri girano la lancetta sul loro telefono dove pensano che sia il punto.
//  Si svela: 4 punti nel centro, 3 vicino, 2 un po' più in là. Il sensitivo prende la
//  media dei punti degli altri (indizio buono = punti per tutti).
// ============================================================
import { mescolaNuovi, visto } from '../../js/mazzo.js';
import { nomiSquadre } from '../../js/squadre.js';
const COLSQ = ['#FF6F7D', '#5AA9FF'];

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MAIU = s => String(s || '').toLocaleUpperCase('it-IT');
// fasce dei punti (distanza dal centro, su una scala 0-100)
const FASCE = [[4, 4], [10, 3], [16, 2]];
const puntiPer = d => { d = Math.abs(d); for (const [max, p] of FASCE) if (d <= max) return p; return 0; };

// --- quadrante (SVG) condiviso da TV e telefono -------------------------------------
// v 0..100 = da sinistra a destra lungo il mezzo cerchio
const CX = 500, CY = 500, R = 460;
const punto = (v, r = R) => { const t = Math.PI * (1 - v / 100); return [CX + r * Math.cos(t), CY - r * Math.sin(t)]; };
const spicchio = (v1, v2, r = R) => {
  v1 = Math.max(0, v1); v2 = Math.min(100, v2);
  const [x1, y1] = punto(v1, r), [x2, y2] = punto(v2, r);
  return `M${CX},${CY} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`;
};
function quadrante({ bersaglio = null, coperto = false, ago = null, colAgo = '#2E2A3A', aghi = [] } = {}) {
  const fasce = bersaglio == null ? '' : [...FASCE].reverse().map(([d, p]) => `<path class="f f${p}" d="${spicchio(bersaglio - d, bersaglio + d)}"/>`).join('')
    + `<g class="num">${FASCE.flatMap(([d, p], i) => { const prima = i ? FASCE[i - 1][0] : 0; const m = (d + prima) / 2; return [bersaglio - m, bersaglio + m].filter(v => v > 1 && v < 99).map(v => { const [x, y] = punto(v, R * .86); return p === 4 ? '' : `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}">${p}</text>`; }); }).join('')}${(() => { const [x, y] = punto(bersaglio, R * .86); return `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}">4</text>`; })()}</g>`;
  const tacche = Array.from({ length: 21 }, (_, i) => { const [x1, y1] = punto(i * 5, R), [x2, y2] = punto(i * 5, R - (i % 5 ? 18 : 34)); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; }).join('');
  const lancetta = ago == null ? '' : (() => { const [x, y] = punto(ago, R - 10); return `<g class="ago"><line x1="${CX}" y1="${CY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${colAgo}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="${colAgo}"/></g>`; })();
  return `<svg class="od-quad" viewBox="0 0 1000 530" xmlns="http://www.w3.org/2000/svg">
    <path class="fondo" d="${spicchio(0, 100)}"/>
    <g class="fasce">${fasce}</g>
    ${coperto ? `<path class="coperchio" d="${spicchio(0, 100, R + 2)}"/><text class="punto-int" x="${CX}" y="${CY - 170}">?</text>` : ''}
    <g class="tacche">${tacche}</g>
    ${aghi.map(v => { const [x, y] = punto(v, R - 6); return `<line class="agoP" x1="${CX}" y1="${CY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('')}
    ${lancetta}
    <circle class="perno" cx="${CX}" cy="${CY}" r="34"/>
  </svg>`;
}

export default {
  nome: 'Sulla stessa onda',
  corto: 'Stessa onda',
  icona: '📡',
  colore: '#B784FF',
  descrizione: 'Uno vede un punto segreto su una scala (FREDDO ↔ CALDO…) e dà un indizio. Gli altri girano la lancetta: più ci andate vicino, più punti!',
  collegamento: true,
  minGiocatori: 3,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const DATI = await ctx.loadJSON('carte.json');
    const conTel = p => p && !p.local && p.connected !== false;
    const attendi = ms => new Promise(r => setTimeout(r, ms));

    let giri = 1, secondi = 45, modo = 'tutti';
    // 🔁 impostazioni ricordate per la rivincita
    ({ giri = giri, secondi = secondi, modo = modo } = ctx.ricordo || {});
    ctx.ricorda(() => ({ giri, secondi, modo }));
    // 👥 modalità a squadre (segnalazione 18/12): la squadra del sensitivo gira la lancetta
    // (vale la MEDIA delle lancette), poi gli avversari dicono se il punto è più a ⬅️ o a ➡️.
    const SQ = nomiSquadre();
    const squadra = new Map(); let lati = new Map(), agoSq = null; const puntiSq = [0, 0];
    const sqDi = id => squadra.get(id);

    let fase = 'impostazioni', turni = [], nTurno = 0, sens = null, carta = null, bersaglio = 50, cambi = 1;
    let indizio = '', puntate = new Map(), resto = 0, tInt = null, inPausa = false, vivo = true, k = 0;
    let mazzo = [];
    const centri = new Map(), comeSens = new Map();
    const pulisci = () => clearInterval(tInt);
    const pesca = () => { if (!mazzo.length) mazzo = mescolaNuovi('onda', DATI.carte).reverse(); const c = mazzo.pop(); visto('onda', c); return c; };
    const indovini = () => ctx.players().filter(p => conTel(p) && p.id !== sens?.id && (modo !== 'squadre' || sqDi(p.id) === sqDi(sens?.id)));
    const avversari = () => modo === 'squadre' && sens ? ctx.players().filter(p => conTel(p) && sqDi(p.id) === 1 - sqDi(sens.id)) : [];

    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null);
      const n = ctx.players().filter(conTel).length;
      ctx.stage.innerHTML = `<div class="od"><div class="od-setup">
        <div class="od-big">📡</div>
        <h1 class="od-logo">Sulla stessa onda</h1>
        <p class="od-sub">Uno vede il punto segreto e dà un <b>indizio</b>, gli altri girano la <b>lancetta</b>. Più vicino = più punti!</p>
        <div class="od-esempio">${quadrante({ bersaglio: 68, ago: 61 })}<span class="sx">FREDDO</span><span class="dx">CALDO</span><b class="ind">« Il tè della nonna »</b></div>
        <div class="od-row">
          <div class="od-box"><h3>Modo</h3><div class="od-seg"><button class="${modo === 'tutti' ? 'on' : ''}" data-m="tutti">🙋 Tutti contro tutti</button><button class="${modo === 'squadre' ? 'on' : ''}" data-m="squadre">👥 A squadre</button></div></div>
          <div class="od-box"><h3>Giri</h3><div class="od-seg">${[1, 2, 3].map(g => `<button class="${giri === g ? 'on' : ''}" data-g="${g}">${g}×${modo === 'tutti' ? ` (${g * n} turni)` : ''}</button>`).join('')}</div></div>
          <div class="od-box"><h3>Tempo per girare</h3><div class="od-seg">${[30, 45, 60].map(s => `<button class="${secondi === s ? 'on' : ''}" data-s="${s}">${s} s</button>`).join('')}</div></div>
        </div>
        ${modo === 'squadre' && n < 4 ? '<p class="od-warn">⚠️ A squadre servono almeno 4 telefoni</p>' : ''}
        <button class="btn big lilla" data-a="via">📡 Via!</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-g]').forEach(b => b.onclick = () => azione('g:' + b.dataset.g));
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      S.querySelectorAll('[data-s]').forEach(b => b.onclick = () => azione('s:' + b.dataset.s));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(`Sulla stessa onda · ${DATI.carte.length} scale`);
      ctx.setControls([
        { id: 'via', label: 'Via!', icon: '📡', style: 'menta' },
        { id: 'm:' + (modo === 'tutti' ? 'squadre' : 'tutti'), label: modo === 'tutti' ? 'Modo: tutti contro tutti' : 'Modo: a squadre', icon: modo === 'tutti' ? '🙋' : '👥', style: 'panna' },
        { id: 'g:' + (giri % 3 + 1), label: `Giri: ${giri}`, icon: '🔁', style: 'panna' },
        { id: 's:' + ({ 30: 45, 45: 60, 60: 30 }[secondi]), label: `Tempo: ${secondi} s`, icon: '⏱️', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Sulla stessa onda 📡', text: 'Sintonizzatevi…', emoji: '📻' });
    }

    async function parti() {
      const chi = ctx.players().filter(conTel);
      if (chi.length < 2) return (ctx.toast || console.log)('Servono almeno 2 telefoni');
      turni = [];
      if (modo === 'squadre') {
        if (chi.length < 4) return;
        squadra.clear(); shuffle(chi).forEach((p, i) => squadra.set(p.id, i % 2));
        ctx.squadre?.(Object.fromEntries(chi.map(p => [p.id, { i: sqDi(p.id), emoji: SQ[sqDi(p.id)].emoji }])));
        const t = [0, 1].map(s => shuffle(chi.filter(p => sqDi(p.id) === s).map(p => p.id)));
        const n = Math.max(t[0].length, t[1].length) * giri;
        for (let i = 0; i < n; i++) turni.push(t[0][i % t[0].length], t[1][i % t[1].length]);
      } else for (let g = 0; g < giri; g++) turni.push(...shuffle(chi.map(p => p.id)));
      nTurno = 0; fase = 'intro';
      await ctx.intermezzo('via', { titolo: 'Sulla stessa onda', sottotitolo: 'Sintonizzatevi! 📡' });
      if (vivo) prossimo();
    }

    function prossimo() {
      pulisci();
      // salta chi non c'è più
      while (nTurno < turni.length && !conTel(ctx.player(turni[nTurno]))) nTurno++;
      if (nTurno >= turni.length) return fine();
      sens = ctx.player(turni[nTurno]); nTurno++;
      carta = pesca(); bersaglio = 6 + Math.round(Math.random() * 88); cambi = 1;
      indizio = ''; puntate = new Map(); lati = new Map(); agoSq = null; k++;
      fase = 'indizio';
      disegna();
      mandaSensitivo();
      for (const p of [...indovini(), ...avversari()]) ctx.sendTo(p.id, 'attesa', { a: MAIU(carta.a), b: MAIU(carta.b), chi: sens.name });
      ctx.setQuestion({ titolo: `📡 ${MAIU(carta.a)} ↔ ${MAIU(carta.b)}`, testo: `Punto segreto: ${bersaglio} / 100`, nota: `Sensitivo: ${sens.name}` });
      ctx.setControls([
        { id: 'gm-indizio', label: 'Scrivi tu l\'indizio', icon: '✏️', style: 'menta', chiedi: 'Indizio del sensitivo', segreto: true },
        { id: 'salta', label: 'Salta questo turno', icon: '⏭️', style: 'panna' },
        { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' },
      ]);
      ctx.setInfo(`Turno ${nTurno} di ${turni.length} · sensitivo ${sens.name}`);
      sfx.whoosh?.();
    }
    const mandaSensitivo = errore => ctx.sendTo(sens.id, 'sensitivo', { a: MAIU(carta.a), b: MAIU(carta.b), bersaglio, cambi, errore: errore || null, k });

    function cambiaCarta() {
      if (fase !== 'indizio' || cambi <= 0) return;
      cambi--; carta = pesca(); bersaglio = 6 + Math.round(Math.random() * 88);
      disegna(); mandaSensitivo();
      for (const p of indovini()) ctx.sendTo(p.id, 'attesa', { a: MAIU(carta.a), b: MAIU(carta.b), chi: sens.name });
      ctx.setQuestion({ titolo: `📡 ${MAIU(carta.a)} ↔ ${MAIU(carta.b)}`, testo: `Punto segreto: ${bersaglio} / 100`, nota: `Sensitivo: ${sens.name}` });
    }

    function daiIndizio(t) {
      if (fase !== 'indizio') return;
      t = String(t || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      if (!t) return mandaSensitivo('Scrivi un indizio');
      indizio = t; fase = 'punta'; resto = secondi; k++;
      sfx.pop();
      ctx.emote(sens.id, 'saluta', 1500);
      disegna(true);
      ctx.phoneWait(sens.id, { title: `« ${indizio} »`, text: 'Ora girano la lancetta… zitto! 🤐', emoji: '📡' });
      for (const p of indovini()) ctx.sendTo(p.id, 'punta', { a: MAIU(carta.a), b: MAIU(carta.b), indizio, chi: sens.name, k });
      for (const p of avversari()) ctx.phoneWait(p.id, { title: `« ${indizio} »`, text: `Gira la squadra di ${sens.name}: poi tocca a voi dire ⬅️ o ➡️`, emoji: '👀' });
      ctx.setControls([
        { id: 'svela', label: 'Svela adesso', icon: '👀', style: 'menta' },
        { id: 'tempo', label: '+15 secondi', icon: '⏱️', style: 'panna' },
        { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' },
      ]);
      tInt = setInterval(() => {
        if (inPausa) return;
        resto--;
        const t2 = ctx.stage.querySelector('.od-tempo b'); if (t2) t2.textContent = Math.max(0, resto);
        if (resto <= 5 && resto > 0) sfx.tickSu?.((5 - resto) / 5);
        if (resto <= 0) dopoPunta();
      }, 1000);
    }
    const dopoPunta = () => modo === 'squadre' ? lato() : svela();
    // 👥 gli avversari: il punto è più a sinistra o più a destra della lancetta della squadra?
    function lato() {
      if (fase !== 'punta') return;
      pulisci();
      const v = [...puntate.values()];
      agoSq = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : 50;
      const avv = avversari();
      if (!avv.length) { fase = 'punta'; return svela(); }
      fase = 'lato'; resto = 15; k++;
      disegna();
      sfx.whoosh?.();
      for (const p of avv) ctx.sendTo(p.id, 'lato', { a: MAIU(carta.a), b: MAIU(carta.b), indizio, ago: agoSq, col: COLSQ[sqDi(sens.id)], squadra: SQ[sqDi(sens.id)].nome, k });
      for (const p of indovini()) ctx.phoneWait(p.id, { title: 'Lancetta bloccata! 🔒', text: 'Ora gli avversari dicono ⬅️ o ➡️', emoji: '📡' });
      ctx.setControls([{ id: 'svela', label: 'Svela adesso', icon: '👀', style: 'menta' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      tInt = setInterval(() => {
        if (inPausa) return;
        resto--;
        const t2 = ctx.stage.querySelector('.od-tempo b'); if (t2) t2.textContent = Math.max(0, resto);
        if (resto <= 0) { fase = 'punta'; svela(); }
      }, 1000);
    }
    function votaLato(p, s, kk) {
      if (fase !== 'lato' || kk !== k || !avversari().some(x => x.id === p.id)) return;
      lati.set(p.id, s < 0 ? -1 : 1); sfx.pop();
      ctx.stage.querySelector(`.od-g[data-id="${p.id}"]`)?.classList.add('ok');
      if (avversari().every(x => lati.has(x.id))) { pulisci(); setTimeout(() => { if (fase === 'lato') { fase = 'punta'; svela(); } }, 900); }
    }

    function punta(p, v, kk) {
      if (fase !== 'punta' || kk !== k || p.id === sens.id || !indovini().some(x => x.id === p.id)) return;
      v = Math.max(0, Math.min(100, Math.round(Number(v) * 10) / 10));
      if (!Number.isFinite(v)) return;
      puntate.set(p.id, v); sfx.pop();
      ctx.stage.querySelector(`.od-g[data-id="${p.id}"]`)?.classList.add('ok');
      if (indovini().every(x => puntate.has(x.id))) { pulisci(); setTimeout(dopoPunta, 900); }
    }

    async function svela() {
      if (fase === 'lato') fase = 'punta';
      if (fase !== 'punta') return;
      if (modo === 'squadre') return svelaSquadre();
      pulisci(); fase = 'svela';
      const righe = [...puntate].map(([pid, v]) => ({ p: ctx.player(pid), v, pt: puntiPer(v - bersaglio) })).filter(r => r.p);
      righe.sort((a, b) => Math.abs(a.v - bersaglio) - Math.abs(b.v - bersaglio));
      const media = righe.length ? Math.round(righe.reduce((s, r) => s + r.pt, 0) / righe.length) : 0;
      disegna(false, righe);
      sfx.whoosh?.();
      await attendi(1800);                                 // il coperchio si apre
      if (fase !== 'svela') return;
      sfx.fanfare?.();
      for (const r of righe) {
        if (r.pt) ctx.addPoints(r.p.id, r.pt);
        if (r.pt === 4) { centri.set(r.p.id, (centri.get(r.p.id) || 0) + 1); ctx.emote(r.p.id, 'esulta', 2000); }
        ctx.phoneWait(r.p.id, { title: r.pt ? `+${r.pt} punti!` : 'Fuori! 😅', text: `Il punto era a ${Math.round(bersaglio)}, tu a ${Math.round(r.v)}`, emoji: r.pt === 4 ? '🎯' : r.pt ? '👍' : '🙈', mood: r.pt >= 3 ? 'felice' : undefined });
      }
      if (media) ctx.addPoints(sens.id, media);
      const cs = comeSens.get(sens.id) || []; cs.push(media); comeSens.set(sens.id, cs);
      ctx.phoneWait(sens.id, { title: media ? `+${media} punti` : 'Nessuno ti ha capito 😭', text: `Media dei punti degli altri`, emoji: '📡' });
      if (righe.some(r => r.pt === 4)) ctx.confetti({ count: 50 });
      ctx.stage.querySelector('.od-esito')?.classList.add('su');
      ctx.setControls([{ id: 'next', label: nTurno >= turni.length ? 'Fine' : 'Prossimo turno', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      await attendi(1500);
      await ctx.waitNext();
      if (fase !== 'svela' || !vivo) return;
      prossimo();
    }

    async function svelaSquadre() {
      pulisci(); fase = 'svela';
      if (agoSq == null) { const v = [...puntate.values()]; agoSq = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 50; }
      const s = sqDi(sens.id), pt = puntiPer(agoSq - bersaglio);
      const giusto = bersaglio < agoSq ? -1 : 1;
      const voti = [...lati.values()], sx = voti.filter(v => v < 0).length, dx = voti.length - sx;
      const scelta = sx === dx ? 0 : sx > dx ? -1 : 1;
      const rubano = pt < 4 && scelta === giusto ? 1 : 0;
      disegna(false, [], { pt, scelta, giusto, rubano });
      sfx.whoosh?.();
      await attendi(1800);
      if (fase !== 'svela') return;
      sfx.fanfare?.();
      const noi = ctx.players().filter(p => sqDi(p.id) === s), loro = ctx.players().filter(p => sqDi(p.id) === 1 - s);
      if (pt) { noi.forEach(p => { ctx.addPoints(p.id, pt); if (pt === 4) { centri.set(p.id, (centri.get(p.id) || 0) + 1); ctx.emote(p.id, 'esulta', 2000); } }); puntiSq[s] += pt; }
      if (rubano) { loro.forEach(p => ctx.addPoints(p.id, 1)); puntiSq[1 - s] += 1; }
      const cs = comeSens.get(sens.id) || []; cs.push(pt); comeSens.set(sens.id, cs);
      for (const p of noi) ctx.phoneWait(p.id, { title: pt ? `+${pt} punti alla squadra!` : 'Fuori! 😅', text: `Il punto era a ${Math.round(bersaglio)}, la lancetta a ${Math.round(agoSq)}`, emoji: pt === 4 ? '🎯' : pt ? '👍' : '🙈', mood: pt >= 3 ? 'felice' : undefined });
      for (const p of loro) ctx.phoneWait(p.id, { title: rubano ? '+1 a testa! 🎉' : scelta === 0 ? 'Pareggio, niente punto' : pt === 4 ? 'Centro: niente punto' : 'Sbagliato 😬', text: `Era più a ${giusto < 0 ? '⬅️ sinistra' : '➡️ destra'}`, emoji: rubano ? '🦊' : '😶' });
      if (pt === 4) ctx.confetti({ count: 50 });
      ctx.stage.querySelector('.od-esito')?.classList.add('su');
      ctx.setControls([{ id: 'next', label: nTurno >= turni.length ? 'Fine' : 'Prossimo turno', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      await attendi(1500);
      await ctx.waitNext();
      if (fase !== 'svela' || !vivo) return;
      prossimo();
    }

    function fine() {
      pulisci(); fase = 'fine'; vivo = false;
      const best = Math.max(0, ...centri.values());
      if (best >= 2) for (const [pid, n] of centri) if (n === best) ctx.medaglia(pid, { emoji: '🎯', nome: 'Mente connessa', desc: `${n} centri perfetti` });
      const medie = [...comeSens].map(([pid, l]) => [pid, l.reduce((a, b) => a + b, 0) / l.length]);
      const top = Math.max(0, ...medie.map(m => m[1]));
      if (top >= 2) for (const [pid, m] of medie) if (m === top) ctx.medaglia(pid, { emoji: '🔮', nome: 'Sensitivo', desc: 'Gli indizi migliori' });
      ctx.setControls([]); ctx.setQuestion(null); ctx.squadre?.(null); ctx.end();
    }

    // --- disegno TV ---------------------------------------------------------------
    function disegna(nuovoIndizio, righe, sq) {
      const svelato = fase === 'svela';
      const chi = fase === 'lato' ? avversari() : indovini();
      if (modo === 'squadre') righe = [];
      // busti in cima alle lancette; se due sono vicine, una va più in fuori
      let ultimo = -99, fuori = false;
      const dist = svelato ? [...righe].sort((a, b) => a.v - b.v).map(r => { fuori = r.v - ultimo < 7 ? !fuori : false; ultimo = r.v; return [r, fuori ? R + 72 : R + 30]; }) : [];
      const aghi = svelato ? dist.map(([r, rr]) => { const [x, y] = punto(r.v, rr); return `<div class="od-ago ${r.pt === 4 ? 'centro' : ''}" style="left:${x / 10}%;top:${y / 5.3}%;--rot:${(90 - 180 * (1 - r.v / 100)).toFixed(1)}deg">${renderBust(r.p.avatar, { size: 50 })}${r.pt ? `<i>+${r.pt}</i>` : ''}</div>`; }).join('') : '';
      ctx.stage.innerHTML = `<div class="od od-gioco">
        <div class="od-testa">
          <div class="od-sens">${renderBust(sens.avatar, { size: 74 })}<div><small>sensitivo</small><b>${esc(sens.name)}</b></div></div>
          <div class="od-indizio ${nuovoIndizio ? 'nuovo' : ''}">${fase === 'indizio' ? `<span class="pensa">🤔 ${esc(sens.name)} sta pensando all'indizio…</span>` : `<b>« ${esc(indizio)} »</b>`}</div>
          ${modo === 'squadre' ? `<div class="od-sq">${[0, 1].map(s => `<span class="t${s} ${sqDi(sens.id) === s ? 'on' : ''}">${SQ[s].emoji} ${esc(SQ[s].nome)} <b>${puntiSq[s]}</b></span>`).join('')}</div>` : ''}
          <div class="od-turno">${nTurno}/${turni.length}</div>
        </div>
        <div class="od-scena ${svelato ? 'svela' : ''}">
          <div class="od-dial">${quadrante({ bersaglio, coperto: !svelato, aghi: svelato ? righe.map(r => r.v) : [], ago: modo === 'squadre' && agoSq != null ? agoSq : null, colAgo: COLSQ[sqDi(sens.id)] })}${aghi}</div>
          <div class="od-capo sx">${esc(MAIU(carta.a))}</div>
          <div class="od-capo dx">${esc(MAIU(carta.b))}</div>
        </div>
        ${fase === 'lato' ? `<div class="od-sotto"><div class="od-lato">⬅️ o ➡️? Decidono ${esc(SQ[1 - sqDi(sens.id)].emoji + ' ' + SQ[1 - sqDi(sens.id)].nome)}</div><div class="od-chi">${chi.map(p => `<div class="od-g" data-id="${p.id}">${renderBust(p.avatar, { size: 54 })}<i>✅</i></div>`).join('')}</div><div class="od-tempo">⏱️ <b>${resto}</b></div></div>` : ''}
        ${svelato && sq ? `<div class="od-esito">${`<span class="${sq.pt === 4 ? 'oro' : ''}">${esc(SQ[sqDi(sens.id)].emoji + ' ' + SQ[sqDi(sens.id)].nome)} <b>${sq.pt ? '+' + sq.pt : '0'}</b></span><span>${esc(SQ[1 - sqDi(sens.id)].emoji + ' ' + SQ[1 - sqDi(sens.id)].nome)}: ${sq.scelta === 0 ? 'pareggio' : sq.scelta < 0 ? '⬅️' : '➡️'} <b>${sq.rubano ? '+1' : '0'}</b></span>`}</div>` : ''}
        ${fase === 'punta' ? `<div class="od-sotto"><div class="od-chi">${chi.map(p => `<div class="od-g" data-id="${p.id}">${renderBust(p.avatar, { size: 54 })}<i>✅</i></div>`).join('')}</div><div class="od-tempo">⏱️ <b>${resto}</b></div></div>` : ''}
        ${svelato && !sq ? `<div class="od-esito">${righe.length ? righe.slice(0, 6).map(r => `<span class="${r.pt === 4 ? 'oro' : ''}">${esc(r.p.name)} <b>${r.pt ? '+' + r.pt : '0'}</b></span>`).join('') : '<span>Nessuno ha girato la lancetta 🙈</span>'}</div>` : ''}
      </div>`;
      for (const [pid] of (fase === 'lato' ? lati : puntate)) ctx.stage.querySelector(`.od-g[data-id="${pid}"]`)?.classList.add('ok');
    }

    function azione(id, valore) {
      if (fase === 'impostazioni') {
        if (id.startsWith('g:')) { giri = Number(id.slice(2)) || 1; sfx.click(); return impostazioni(); }
        if (id.startsWith('s:')) { secondi = Number(id.slice(2)) || 45; sfx.click(); return impostazioni(); }
        if (id.startsWith('m:')) { modo = id.slice(2) === 'squadre' ? 'squadre' : 'tutti'; sfx.click(); return impostazioni(); }
        if (id === 'via' || id === 'next') return parti();
      }
      switch (id) {
        case 'gm-indizio': if (valore) daiIndizio(valore); break;
        case 'salta': if (fase === 'indizio') prossimo(); break;
        case 'svela': svela(); break;
        case 'tempo': if (fase === 'punta') { resto += 15; const t = ctx.stage.querySelector('.od-tempo b'); if (t) t.textContent = resto; } break;
        case 'end': vivo = false; if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
      }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'indizio' && p.id === sens?.id && d.k === k) daiIndizio(d.t);
        else if (d.a === 'cambia' && p.id === sens?.id) cambiaCarta();
        else if (d.a === 'punta') punta(p, d.v, d.k);
        else if (d.a === 'lato') votaLato(p, d.s, d.k);
      },
      onPlayerJoin(p) {
        if (fase === 'impostazioni') return impostazioni();
        if (!conTel(p)) return;
        if (p.id === sens?.id && fase === 'indizio') mandaSensitivo();
        else if (fase === 'indizio') ctx.sendTo(p.id, 'attesa', { a: MAIU(carta.a), b: MAIU(carta.b), chi: sens.name });
        else if (fase === 'lato' && avversari().some(x => x.id === p.id) && !lati.has(p.id)) ctx.sendTo(p.id, 'lato', { a: MAIU(carta.a), b: MAIU(carta.b), indizio, ago: agoSq, col: COLSQ[sqDi(sens.id)], squadra: SQ[sqDi(sens.id)].nome, k });
        else if (fase === 'punta' && indovini().some(x => x.id === p.id) && !puntate.has(p.id)) ctx.sendTo(p.id, 'punta', { a: MAIU(carta.a), b: MAIU(carta.b), indizio, chi: sens.name, k });
      },
      onPause(on) { inPausa = !!on; },
      destroy() { vivo = false; pulisci(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    const capi = `<div class="odp-capi"><span>${esc(d.a)}</span><span>${esc(d.b)}</span></div>`;
    if (view === 'attesa') {
      root.innerHTML = `<div class="odp"><p class="odp-tit">🤔 <b>${esc(d.chi)}</b> sta pensando all'indizio…</p>
        <div class="odp-dial">${quadrante({ coperto: true })}</div>${capi}
        <p class="odp-nota">Preparati a girare la lancetta!</p></div>`;
    } else if (view === 'sensitivo') {
      root.innerHTML = `<div class="odp">
        <p class="odp-tit">📡 Sei il <b>SENSITIVO</b>: solo tu vedi il punto!</p>
        <div class="odp-dial">${quadrante({ bersaglio: d.bersaglio })}</div>${capi}
        ${d.errore ? `<p class="odp-err">⚠️ ${esc(d.errore)}</p>` : ''}
        <input id="odp-t" maxlength="60" autocomplete="off" placeholder="Il tuo indizio…">
        <button class="btn big lilla" id="odp-manda">📣 Manda l'indizio</button>
        ${d.cambi > 0 ? '<button class="btn panna" id="odp-cambia">🔄 Cambia scala</button>' : ''}
        <p class="odp-nota">Dai un indizio che stia in quel punto tra <b>${esc(d.a)}</b> e <b>${esc(d.b)}</b>. Niente numeri!</p>
      </div>`;
      const inp = root.querySelector('#odp-t');
      root.querySelector('#odp-manda').onclick = e => { const t = inp.value.trim(); if (!t) return inp.focus(); e.target.disabled = true; api.vibrate(30); api.send({ a: 'indizio', t, k: d.k }); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') root.querySelector('#odp-manda').click(); });
      root.querySelector('#odp-cambia')?.addEventListener('click', () => { api.vibrate(15); api.send({ a: 'cambia' }); });
    } else if (view === 'lato') {
      root.innerHTML = `<div class="odp">
        <p class="odp-tit">${esc(d.squadra)} ha messo la lancetta qui. Il punto segreto è…</p>
        <div class="odp-ind">« ${esc(d.indizio)} »</div>
        <div class="odp-dial">${quadrante({ coperto: true, ago: d.ago, colAgo: d.col })}</div>${capi}
        <div class="odp-lati"><button class="btn big cielo" data-s="-1">⬅️ Più a sinistra</button><button class="btn big rosa" data-s="1">Più a destra ➡️</button></div>
        <p class="odp-nota">Se indovinate +1 a testa (se loro non fanno centro)</p>
      </div>`;
      root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); api.vibrate(30); api.send({ a: 'lato', s: +b.dataset.s, k: d.k }); });
    } else if (view === 'punta') {
      let v = 50, mandato = false;
      root.innerHTML = `<div class="odp">
        <p class="odp-tit">${esc(d.chi)} dice:</p>
        <div class="odp-ind">« ${esc(d.indizio)} »</div>
        <div class="odp-dial gira">${quadrante({ ago: v, colAgo: '#8A4FFF' })}</div>${capi}
        <button class="btn big lilla" id="odp-ok">🎯 Qui!</button>
        <p class="odp-nota">Trascina sul mezzo cerchio per girare la lancetta</p>
      </div>`;
      const box = root.querySelector('.odp-dial'), ok = root.querySelector('#odp-ok');
      const ridisegna = () => { box.innerHTML = quadrante({ ago: v, colAgo: '#8A4FFF' }); };
      const da = e => {
        const r = box.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width * 1000 - CX, y = CY - (e.clientY - r.top) / r.height * 530;
        let t = Math.atan2(Math.max(y, 0), x);
        v = Math.max(0, Math.min(100, Math.round((1 - t / Math.PI) * 1000) / 10));
        ridisegna();
        if (mandato) { mandato = false; ok.disabled = false; ok.textContent = '🎯 Qui!'; }
      };
      let giu = false;
      box.addEventListener('pointerdown', e => { e.preventDefault(); giu = true; try { box.setPointerCapture(e.pointerId); } catch (z) {} da(e); });
      box.addEventListener('pointermove', e => { if (giu) da(e); });
      box.addEventListener('pointerup', () => { giu = false; api.vibrate(8); });
      box.addEventListener('pointercancel', () => { giu = false; });
      ok.onclick = () => { mandato = true; ok.disabled = true; ok.textContent = '✅ Mandato (puoi ancora cambiare)'; api.vibrate(30); api.sfx.pop(); api.send({ a: 'punta', v, k: d.k }); };
    }
  },
};
