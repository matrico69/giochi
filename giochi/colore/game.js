// ============================================================
//  CHE COLORE È? 🎨 (27/12/2026, richiesta di Marco: "tipo Hues and Cues")
//  Sulla TV c'è una tavola di 480 colori. A turno uno ha un colore segreto sul telefono
//  (lo vede solo tenendo premuto) e lo fa indovinare a voce: prima UNA parola, poi DUE.
//  Dopo ogni indizio gli altri mettono di nascosto un segnalino su una casella.
//  Si svela: 3 punti in pieno, 2 attaccato, 1 a due caselle. Chi dà gli indizi prende
//  1 punto per ogni segnalino in pieno o attaccato.
// ============================================================
import { pescatore } from '../../js/mazzo.js';
import { COL, RIG, TOT, COLORI, colonna, riga, lettera, nomeCasella, distanza, inchiostro } from './tavola.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const puntiPer = d => Math.max(0, 3 - d);
const PAROLE = ['', 'UNA PAROLA', 'DUE PAROLE'];

export default {
  nome: 'Che colore è?',
  icona: '🎨',
  colore: '#FF7AC6',
  descrizione: 'Uno vede un colore segreto e lo fa indovinare a voce, prima con UNA parola e poi con DUE. Gli altri lo cercano tra 480 colori: più ci andate vicino, più punti!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const conTel = p => p && !p.local && p.connected !== false;
    const attendi = ms => new Promise(r => setTimeout(r, ms));

    let giri = 1, secondi = 45;
    // 🔁 impostazioni ricordate per la rivincita
    ({ giri = giri, secondi = secondi } = ctx.ricordo || {});
    ctx.ricorda(() => ({ giri, secondi }));

    // fasi: impostazioni → intro → (indizio → punta) × 2 → svela → fine
    let fase = 'impostazioni', turni = [], nTurno = 0, guida = null, segreto = 0, giro = 1, cambi = 1;
    let resto = 0, tInt = null, inPausa = false, vivo = true, k = 0;
    let scelte = [null, new Map(), new Map()], pronti = new Set();   // scelte[1] e scelte[2]: id → casella
    const centri = new Map(), comeGuida = new Map();
    const pesca = pescatore('colore', Array.from({ length: TOT }, (_, c) => nomeCasella(c)));
    const pescaColore = () => { const n = pesca(); return (n.charCodeAt(0) - 65) * COL + Number(n.slice(1)) - 1; };
    const pulisci = () => clearInterval(tInt);
    const cercano = () => ctx.players().filter(p => conTel(p) && p.id !== guida?.id);

    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null);
      const n = ctx.players().filter(conTel).length;
      ctx.stage.innerHTML = `<div class="cl"><div class="cl-setup">
        <div class="cl-big">🎨</div>
        <h1 class="cl-logo">Che colore è?</h1>
        <p class="cl-sub">Uno vede il <b>colore segreto</b> e dà due indizi a voce. Gli altri lo cercano sulla tavola.</p>
        <div class="cl-esempio">
          <div><i style="background:${COLORI[1 * COL + 27]}"></i><b>« MELANZANA »</b></div>
          <div><i style="background:${COLORI[10 * COL + 9]}"></i><b>« PISTACCHIO »</b></div>
          <div><i style="background:${COLORI[6 * COL + 9]}"></i><b>« SALMONE »</b></div>
        </div>
        <div class="cl-row">
          <div class="cl-box"><h3>Giri</h3><div class="cl-seg">${[1, 2, 3].map(g => `<button class="${giri === g ? 'on' : ''}" data-az="g:${g}">${g}× (${g * n} turni)</button>`).join('')}</div></div>
          <div class="cl-box"><h3>Tempo per scegliere</h3><div class="cl-seg">${[30, 45, 60].map(s => `<button class="${secondi === s ? 'on' : ''}" data-az="s:${s}">${s} s</button>`).join('')}</div></div>
        </div>
        ${n < 2 ? '<p class="cl-warn">⚠️ Servono almeno 2 telefoni</p>' : ''}
        <button class="btn big rosa" data-az="via">🎨 Via!</button>
      </div></div>`;
      ctx.stage.querySelectorAll('[data-az]').forEach(b => b.onclick = () => azione(b.dataset.az));
      ctx.setInfo(`Che colore è? · ${TOT} colori`);
      ctx.setControls([
        { id: 'via', label: 'Via!', icon: '🎨', style: 'menta' },
        { id: 'g:' + (giri % 3 + 1), label: `Giri: ${giri}`, icon: '🔁', style: 'panna' },
        { id: 's:' + ({ 30: 45, 45: 60, 60: 30 }[secondi]), label: `Tempo: ${secondi} s`, icon: '⏱️', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Che colore è? 🎨', text: 'Occhi aperti…', emoji: '🎨' });
    }

    async function parti() {
      const chi = ctx.players().filter(conTel);
      if (chi.length < 2) return ctx.toast('Servono almeno 2 telefoni');
      turni = [];
      for (let g = 0; g < giri; g++) turni.push(...shuffle(chi.map(p => p.id)));
      nTurno = 0; fase = 'intro';
      await ctx.intermezzo('via', { titolo: 'Che colore è?', sottotitolo: 'Occhi aperti! 🎨' });
      if (vivo) prossimo();
    }

    function prossimo() {
      pulisci();
      while (nTurno < turni.length && !conTel(ctx.player(turni[nTurno]))) nTurno++;   // salta chi non c'è più
      if (nTurno >= turni.length) return fine();
      guida = ctx.player(turni[nTurno]); nTurno++;
      segreto = pescaColore(); cambi = 1; giro = 1;
      scelte = [null, new Map(), new Map()];
      ctx.setInfo(`Turno ${nTurno} di ${turni.length} · indizi di ${guida.name}`);
      chiediIndizio();
    }

    const mandaGuida = () => ctx.sendTo(guida.id, 'guida', { c: segreto, giro, cambi: giro === 1 ? cambi : 0, tocca: fase === 'indizio', k });
    const mandaAttesa = p => ctx.phoneWait(p.id, { title: `Ascolta ${guida.name}! 👂`, text: `Sta per dire ${PAROLE[giro]}`, emoji: '🎨' });
    const mandaScelta = p => ctx.sendTo(p.id, 'scegli', { chi: guida.name, giro, prima: giro === 2 ? scelte[1].get(p.id) ?? null : null, scelta: scelte[giro].get(p.id) ?? null, k });
    const domandaGm = () => ctx.setQuestion({ titolo: `🎨 Colore di ${guida.name}`, testo: `Casella ${nomeCasella(segreto)}`, nota: `Ora dice ${PAROLE[giro]}. Vietati i nomi dei colori!` });

    function chiediIndizio() {
      fase = 'indizio'; k++; pronti = new Set();
      disegna(); mandaGuida(); domandaGm();
      cercano().forEach(mandaAttesa);
      ctx.setControls([
        { id: 'detto', label: 'Indizio detto', icon: '📣', style: 'menta' },
        { id: 'salta', label: 'Salta questo turno', icon: '⏭️', style: 'panna' },
        { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' },
      ]);
      sfx.whoosh?.();
    }

    function cambiaColore() {
      if (fase !== 'indizio' || giro !== 1 || cambi <= 0) return;
      cambi--; segreto = pescaColore();
      mandaGuida(); domandaGm();
    }

    function detto() {
      if (fase !== 'indizio') return;
      fase = 'punta'; k++; resto = secondi;
      sfx.pop(); ctx.emote(guida.id, 'saluta', 1500);
      disegna(); mandaGuida();
      cercano().forEach(mandaScelta);
      ctx.setControls([
        { id: 'chiudi', label: 'Basta scegliere', icon: '✋', style: 'menta' },
        { id: 'tempo', label: '+15 secondi', icon: '⏱️', style: 'panna' },
        { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' },
      ]);
      tInt = setInterval(() => {
        if (inPausa) return;
        resto--; scriviTempo();
        if (resto <= 5 && resto > 0) sfx.tickSu?.((5 - resto) / 5);
        if (resto <= 0) chiudi();
      }, 1000);
    }
    const scriviTempo = () => { const t = ctx.stage.querySelector('.cl-tempo b'); if (t) t.textContent = Math.max(0, resto); };

    // la casella toccata arriva subito (se scade il tempo vale quella); ok = confermata
    function scegli(p, c, ok, kk) {
      if (fase !== 'punta' || kk !== k || !cercano().some(x => x.id === p.id)) return;
      if (!Number.isInteger(c) || c < 0 || c >= TOT || (giro === 2 && scelte[1].get(p.id) === c)) return;
      scelte[giro].set(p.id, c);
      if (ok) { if (!pronti.has(p.id)) sfx.pop(); pronti.add(p.id); } else pronti.delete(p.id);
      ctx.stage.querySelector(`.cl-g[data-id="${p.id}"]`)?.classList.toggle('ok', pronti.has(p.id));
      controllaTutti();
    }
    function controllaTutti() {
      const kk = k, tutti = () => { const l = cercano(); return l.length > 0 && l.every(x => pronti.has(x.id)); };
      if (tutti()) setTimeout(() => { if (vivo && k === kk && fase === 'punta' && tutti()) chiudi(); }, 900);
    }

    function chiudi() {
      if (fase !== 'punta') return;
      pulisci();
      if (giro === 1) { giro = 2; chiediIndizio(); } else svela();
    }

    async function svela() {
      fase = 'svela'; k++;
      const kk = k, ancora = () => vivo && k === kk;
      const righe = new Map();                                   // id → { p, segni: [{c, n, pt}], tot }
      for (const n of [1, 2]) for (const [pid, c] of scelte[n]) {
        const p = ctx.player(pid); if (!p) continue;
        if (!righe.has(pid)) righe.set(pid, { p, segni: [], tot: 0 });
        const r = righe.get(pid), pt = puntiPer(distanza(c, segreto));
        r.segni.push({ c, n, pt }); r.tot += pt;
      }
      const segni = [...righe.values()].flatMap(r => r.segni.map(s => ({ ...s, p: r.p })));
      const perGuida = segni.filter(s => s.pt >= 2).length;
      disegna({ segni });
      ctx.setControls([{ id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Guarda la TV! 👀', text: 'Ecco tutti i segnalini…', emoji: '🥁' });
      sfx.whoosh?.();
      await attendi(3200);                                       // prima si guardano i segnalini, poi si accende la casella
      if (!ancora()) return;
      ctx.stage.querySelector('.cl-gioco')?.classList.add('svelato');
      sfx.fanfare?.();
      await attendi(900);
      if (!ancora()) return;
      const nome = nomeCasella(segreto);
      for (const r of righe.values()) {
        const pieno = r.segni.some(s => s.pt === 3);
        if (r.tot) ctx.addPoints(r.p.id, r.tot);
        if (pieno) { centri.set(r.p.id, (centri.get(r.p.id) || 0) + 1); ctx.emote(r.p.id, 'esulta', 2000); }
        premio(r.p.id, r.tot);
        ctx.phoneWait(r.p.id, { title: r.tot ? `+${r.tot} ${r.tot === 1 ? 'punto' : 'punti'}!` : 'Fuori! 😅', text: `Era ${nome}, tu ${r.segni.map(s => nomeCasella(s.c)).join(' e ')}`, emoji: pieno ? '🎯' : r.tot ? '👍' : '🙈', mood: r.tot >= 3 ? 'felice' : undefined });
      }
      for (const p of cercano()) if (!righe.has(p.id)) ctx.phoneWait(p.id, { title: 'Niente segnalini 😶', text: `Era ${nome}`, emoji: '🎨' });
      if (perGuida) ctx.addPoints(guida.id, perGuida);
      premio(guida.id, perGuida);
      comeGuida.set(guida.id, (comeGuida.get(guida.id) || 0) + perGuida);
      ctx.phoneWait(guida.id, { title: perGuida ? `+${perGuida} ${perGuida === 1 ? 'punto' : 'punti'}!` : 'Nessuno ci è arrivato 😭', text: perGuida ? 'Segnalini vicini al tuo colore' : `Era ${nome}`, emoji: '🎨', mood: perGuida ? 'felice' : undefined });
      corridori();
      if (segni.some(s => s.pt === 3)) ctx.confetti({ count: 50 });
      ctx.setControls([{ id: 'next', label: nTurno >= turni.length ? 'Fine' : 'Prossimo turno', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      await attendi(1500);
      if (!ancora()) return;
      await ctx.waitNext();
      if (ancora()) prossimo();
    }
    function premio(id, n) {
      const g = ctx.stage.querySelector(`[data-id="${id}"]`); if (!g) return;
      g.querySelector('.pt').textContent = n ? '+' + n : '0';
      g.classList.add('premiato'); g.classList.toggle('zero', !n);
    }

    function fine() {
      pulisci(); fase = 'fine'; vivo = false;
      const best = Math.max(0, ...centri.values());
      if (best >= 2) for (const [pid, n] of centri) if (n === best) ctx.medaglia(pid, { emoji: '🎯', nome: 'Occhio di falco', desc: `${n} colori presi in pieno` });
      const top = Math.max(0, ...comeGuida.values());
      if (top >= 3) for (const [pid, n] of comeGuida) if (n === top) ctx.medaglia(pid, { emoji: '🎨', nome: 'Vero artista', desc: 'Gli indizi migliori' });
      ctx.setControls([]); ctx.setQuestion(null); ctx.end();
    }

    // --- disegno TV ---------------------------------------------------------------
    function disegna({ segni = null } = {}) {
      const chi = fase === 'svela' ? ctx.players().filter(p => p.id !== guida.id && (conTel(p) || segni.some(s => s.p.id === p.id))) : cercano();
      const lato = chi.length > 8 ? 46 : 64;
      const centro = segni
        ? `<div class="cl-era"><span class="prima">Dove sarà…?</span><span class="dopo"><i style="background:${COLORI[segreto]}"></i><b>${nomeCasella(segreto)}</b></span></div>`
        : fase === 'indizio' ? `<div class="cl-dice"><span>👂 dice</span><b>${PAROLE[giro]}</b></div>`
          : `<div class="cl-dice"><span>📍 Scegliete</span><b>${giro}° SEGNALINO</b></div>`;
      const numeri = Array.from({ length: COL }, (_, i) => `<span>${i + 1}</span>`).join('');
      const lettere = Array.from({ length: RIG }, (_, r) => `<span>${lettera(r)}</span>`).join('');
      // cornice attorno al colore (raggio in caselle), tagliata ai bordi della tavola
      const cornice = (raggio, cl) => {
        const x1 = Math.max(0, colonna(segreto) - raggio), x2 = Math.min(COL, colonna(segreto) + raggio + 1), y1 = Math.max(0, riga(segreto) - raggio), y2 = Math.min(RIG, riga(segreto) + raggio + 1);
        return `<div class="cl-cornice ${cl}" style="left:${x1 / COL * 100}%;top:${y1 / RIG * 100}%;width:${(x2 - x1) / COL * 100}%;height:${(y2 - y1) / RIG * 100}%"></div>`;
      };
      const pedine = segni ? segnalini(segni) : '';
      // pista dei punti come nel gioco vero: 1-25 in alto, 26-50 che torna indietro sotto (dopo 50 si riparte)
      const pista = Array.from({ length: 50 }, (_, i) => { const n = i < 25 ? i + 1 : 75 - i; const v = Math.round(52 + (n - 1) * 2.7); return `<span style="background:rgb(${v},${v},${v})">${n % 5 ? '' : n}</span>`; }).join('');
      ctx.stage.innerHTML = `<div class="cl cl-gioco">
        <div class="cl-lato">
          <div class="cl-guida" data-id="${guida.id}">${renderBust(guida.avatar, { size: 104 })}<b>${esc(guida.name)}</b><em class="pt"></em></div>
          ${centro}
        </div>
        <div class="cl-tavola">
          <div class="cl-pista">${pista}</div><div class="cl-marchio">CHE<br>COLORE È?</div>
          <div class="cl-num">${numeri}</div>
          <div class="cl-let">${lettere}</div>
          <div class="cl-griglia">${COLORI.map((h, c) => `<i class="${segni && distanza(c, segreto) > 2 ? 'lontana' : ''}" style="background:${h}"></i>`).join('')}${segni ? cornice(2, 'due') + cornice(1, 'uno') + cornice(0, 'zero') + pedine : ''}</div>
          <div class="cl-let">${lettere}</div>
          <div class="cl-num sotto">${numeri}</div>
        </div>
        <div class="cl-lato">
          ${fase === 'punta' ? `<div class="cl-tempo">⏱️ <b>${resto}</b></div>` : `<div class="cl-turno">Turno ${nTurno}/${turni.length}</div>`}
          <div class="cl-chi">${chi.map(p => `<div class="cl-g ${pronti.has(p.id) || segni ? 'ok' : ''} ${segni ? 'fermo' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: lato })}<i>✅</i><em class="pt"></em></div>`).join('')}</div>
        </div>
      </div>`;
      corridori();
    }

    // --- fumetti: servono quando in tanti stanno sulla stessa casella (tavola e pista dei punti) ---
    const quadro = (x, y, w, h, peso, filo) => ({ x1: x - w / 2, x2: x + w / 2, y1: y - h / 2, y2: y + h / 2, peso, filo });
    const area = (a, b) => Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)) * Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
    const dentro = (o, p) => p.x > o.x1 && p.x < o.x2 && p.y > o.y1 && p.y < o.y2;
    const filo = (x1, y1, x2, y2) => Array.from({ length: 14 }, (_, i) => ({ x: x1 + (x2 - x1) * (i + 1) / 15, y: y1 + (y2 - y1) * (i + 1) / 15 }));
    // folle = [{id, x, y, w, h}] (casella e misura del fumetto), fissi = cose da non coprire (quadro), W e H = spazio,
    // passi = [passoX, quantiX, passoY, quantiY], aria = margine attorno, fili = i fili contano (se no solo la vicinanza). Ritorna Map id → {x, y}
    function piazza(folle, fissi, W, H, [px, nx, py, ny], aria, fili = true) {
      const disponi = lista => {
        const pieni = [...fissi], posti = new Map(); let totale = 0;
        for (const { id, x, y, w, h } of lista) {
          let best = null;
          const ostacoli = pieni.filter(o => o.filo && !dentro(o, { x, y }));
          for (let dx = -nx; dx <= nx; dx++) for (let dy = -ny; dy <= ny; dy++) {
            const bx = x + dx * px, by = y + dy * py, q = quadro(bx, by, w + aria, h + aria, 8, true);
            if (q.x1 < 0 || q.y1 < 0 || q.x2 > W || q.y2 > H) continue;
            let costo = Math.hypot(dx * px, dy * py) * 1.6;
            for (const o of pieni) costo += area(q, o) * o.peso;
            if (best && costo >= best.costo) continue;
            // il filo non deve passare sopra gli altri segnalini né sotto gli altri fumetti
            if (fili) costo += filo(x, y, bx, by).filter(p => ostacoli.some(o => dentro(o, p))).length * 1200;
            if (!best || costo < best.costo) best = { costo, q, x: bx, y: by };
          }
          if (!best) best = { costo: 1e6, q: quadro(x, y, w, h, 8, true), x, y };
          totale += best.costo; posti.set(id, best);
          pieni.push(best.q, ...(fili ? filo(x, y, best.x, best.y).map(p => quadro(p.x, p.y, 12, 12, 8)) : []));
        }
        return { totale, posti };
      };
      // l'ordine conta: se ne provano un po' e si tiene il più pulito
      let scelta = disponi(folle);
      if (folle.length > 1) for (let i = 0; i < 30; i++) { const d = disponi(shuffle(folle)); if (d.totale < scelta.totale) scelta = d; }
      return scelta.posti;
    }
    const linea = (a, b) => `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
    const st = (x, y) => `left:${x}px;top:${y}px`;

    // Avatar sulla pista: si creano al primo punto, poi scivolano alla casella nuova. A pari punti sulla
    // casella resta un bollino coi punti e gli avatar stanno in un fumetto con lo stesso bollino, dentro la pista.
    function corridori() {
      const pista = ctx.stage.querySelector('.cl-pista'); if (!pista) return;
      const W = 925, H = 80, PX = W / 25, PY = 41.5, AV = 34, BOL = 30;             // misure della pista in style.css
      const gruppi = new Map();
      for (const p of ctx.players()) if (p.score > 0) { const n = (p.score - 1) % 50 + 1; if (!gruppi.has(n)) gruppi.set(n, []); gruppi.get(n).push(p); }
      const dove = n => ({ x: ((n <= 25 ? n - 1 : 50 - n) + .5) * PX, y: H / 2 + (n <= 25 ? -.5 : .5) * PY });
      const folle = [...gruppi].filter(([, l]) => l.length > 1).map(([id, l]) => ({ id, ...dove(id), w: l.length * AV + BOL + 10, h: 38 }));
      const caselle = [...gruppi.keys()].map(n => quadro(dove(n).x, dove(n).y, 32, 32, 6, true));
      const posti = piazza(folle, caselle, W, H, [PX / 2, 40, PY, 1], 0, false);
      // il filo solo se è corto e non passa su altre caselle occupate o altri fumetti: se no basta il bollino uguale
      const altri = f => [...caselle.filter(o => !dentro(o, f)), ...folle.filter(o => o !== f).map(o => posti.get(o.id).q)];
      const pulito = f => { const b = posti.get(f.id); return Math.abs(b.x - f.x) < f.w / 2 + 60 && !filo(f.x, f.y, b.x, b.y).some(p => altri(f).some(o => dentro(o, p))); };
      let sotto = pista.querySelector('.cl-sotto');
      if (!sotto) { sotto = Object.assign(document.createElement('div'), { className: 'cl-sotto' }); pista.appendChild(sotto); }
      sotto.innerHTML = `<svg class="cl-fili" viewBox="0 0 ${W} ${H}">${folle.filter(pulito).map(f => linea(f, posti.get(f.id))).join('')}</svg>`
        + folle.map(f => { const b = posti.get(f.id); return `<div class="cl-conta" style="${st(f.x, f.y)}">${f.id}</div><div class="cl-fumetto" style="${st(b.x, b.y)};width:${f.w}px;height:${f.h}px"><b>${f.id}</b></div>`; }).join('');
      for (const [n, l] of gruppi) l.forEach((p, i) => {
        let c = pista.querySelector(`[data-cor="${p.id}"]`);
        if (!c) { c = Object.assign(document.createElement('div'), { className: 'cl-cor', innerHTML: renderBust(p.avatar, { size: 28 }) }); c.dataset.cor = p.id; pista.appendChild(c); }
        const b = posti.get(n) || dove(n);
        c.style.left = b.x + (i - (l.length - 1) / 2) * AV + (l.length > 1 ? BOL / 2 : 0) + 'px'; c.style.top = b.y + 'px';
      });
    }

    // Segnalini: da solo sta sulla sua casella; se sono in tanti sulla stessa, sulla casella resta un
    // bollino col numero di persone e gli avatar vanno in un fumetto lì vicino, dove copre di meno.
    function segnalini(segni) {
      const L = 37;                                                       // lato della casella in style.css
      const cx = c => (colonna(c) + .5) * L, cy = c => (riga(c) + .5) * L;
      const pedina = (s, i) => `<div class="cl-ped n${s.n}" style="--rit:${((s.n - 1) * .9 + i * .1).toFixed(2)}s">${renderBust(s.p.avatar, { size: 32 })}<i>${s.n}</i></div>`;
      const gruppi = new Map();
      for (const s of segni) { if (!gruppi.has(s.c)) gruppi.set(s.c, []); gruppi.get(s.c).push(s); }
      const folle = [...gruppi].filter(([, l]) => l.length > 1).sort((a, b) => b[1].length - a[1].length).map(([id, l]) => {
        const perRiga = l.length <= 5 ? l.length : Math.ceil(l.length / 2);
        return { id, x: cx(id), y: cy(id), w: perRiga * 42 + 14, h: Math.ceil(l.length / perRiga) * 40 + 14 };
      });
      // da non coprire: caselle coi segnalini, il colore segreto e (meno) la sua cornice
      const fissi = [...[...gruppi.keys()].map(c => quadro(cx(c), cy(c), 36, 36, 4, true)), quadro(cx(segreto), cy(segreto), 56, 56, 4), quadro(cx(segreto), cy(segreto), L * 3, L * 3, .5)];
      const posti = piazza(folle, fissi, COL * L, RIG * L, [L, 8, L, 7], 8);
      return `<svg class="cl-fili" viewBox="0 0 ${COL * L} ${RIG * L}">${folle.map(f => linea(f, posti.get(f.id))).join('')}</svg>`
        + [...gruppi].filter(([, l]) => l.length === 1).map(([c, l]) => `<div class="cl-solo" style="${st(cx(c), cy(c))}">${pedina(l[0], 0)}</div>`).join('')
        + folle.map(f => { const b = posti.get(f.id), l = gruppi.get(f.id); return `<div class="cl-conta" style="${st(f.x, f.y)}">${l.length}</div><div class="cl-fumetto" style="${st(b.x, b.y)};width:${f.w}px;height:${f.h}px">${l.map(pedina).join('')}</div>`; }).join('');
    }

    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('g:')) { giri = Number(id.slice(2)) || 1; sfx.click(); return impostazioni(); }
        if (id.startsWith('s:')) { secondi = Number(id.slice(2)) || 45; sfx.click(); return impostazioni(); }
        if (id === 'via' || id === 'next') return parti();
      }
      switch (id) {
        case 'detto': detto(); break;
        case 'salta': if (fase === 'indizio') prossimo(); break;
        case 'chiudi': chiudi(); break;
        case 'tempo': if (fase === 'punta') { resto += 15; scriviTempo(); } break;
        case 'end': if (fase === 'impostazioni') { vivo = false; ctx.end({ podio: false }); } else fine(); break;
      }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'detto' && p.id === guida?.id && d.k === k) detto();
        else if (d.a === 'cambia' && p.id === guida?.id && d.k === k) cambiaColore();
        else if (d.a === 'scegli') scegli(p, d.c, !!d.ok, d.k);
      },
      onPlayerJoin(p) {
        if (fase === 'impostazioni') return impostazioni();
        if (!conTel(p) || (fase !== 'indizio' && fase !== 'punta')) return;
        if (p.id === guida.id) mandaGuida();
        else if (fase === 'indizio') mandaAttesa(p);
        else { pronti.delete(p.id); ctx.stage.querySelector(`.cl-g[data-id="${p.id}"]`)?.classList.remove('ok'); mandaScelta(p); }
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
    if (view === 'guida') {
      root.innerHTML = `<div class="clp">
        <p class="clp-tit">${d.tocca ? `Fai indovinare il colore con <b>${PAROLE[d.giro]}</b>` : '🤐 Stanno scegliendo: non dire altro!'}</p>
        <button class="clp-segreto" id="clp-s"><span class="dorso"><span>🎨</span><b>Tieni premuto</b><small>per vedere il colore</small></span></button>
        ${d.tocca ? `<button class="btn big rosa" id="clp-detto">📣 Indizio detto!</button>
          ${d.cambi > 0 ? '<button class="btn panna" id="clp-cambia">🔄 Cambia colore</button>' : ''}
          <p class="clp-nota">Dillo a voce. Vietati i nomi dei colori!</p>` : ''}
      </div>`;
      // il colore esiste sullo schermo solo finché il dito è giù
      const s = root.querySelector('#clp-s'), dorso = s.innerHTML;
      const mostra = e => {
        e.preventDefault();
        try { s.setPointerCapture(e.pointerId); } catch (z) {}
        s.classList.add('giu'); s.style.background = COLORI[d.c]; s.style.color = inchiostro(d.c);
        s.innerHTML = `<b class="cas">${nomeCasella(d.c)}</b>`; api.vibrate(15);
      };
      const copri = () => { if (!s.classList.contains('giu')) return; s.classList.remove('giu'); s.style.background = s.style.color = ''; s.innerHTML = dorso; };
      s.addEventListener('pointerdown', mostra);
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(ev, copri);
      s.addEventListener('contextmenu', e => e.preventDefault());
      s.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // niente lente né selezione su iPhone
      root.querySelector('#clp-detto')?.addEventListener('click', e => { e.target.disabled = true; api.vibrate(30); api.send({ a: 'detto', k: d.k }); });
      root.querySelector('#clp-cambia')?.addEventListener('click', () => { api.vibrate(15); api.send({ a: 'cambia', k: d.k }); });
    } else if (view === 'scegli') {
      // sopra la tavola intera (si trascina la lente), sotto l'ingrandimento con le caselle da toccare
      const LC = 8, LR = 6;
      let scelta = d.scelta, inviata = false;
      const da0 = scelta ?? d.prima ?? 7 * COL + 14;
      const fermaX = x => Math.max(0, Math.min(COL - LC, x)), fermaY = y => Math.max(0, Math.min(RIG - LR, y));
      let lx = fermaX(colonna(da0) - 3), ly = fermaY(riga(da0) - 2);
      root.innerHTML = `<div class="clp">
        <p class="clp-tit">${d.giro === 1 ? `Che colore pensa <b>${esc(d.chi)}</b>?` : `Secondo indizio: <b>un'altra casella</b>`}</p>
        <div class="clp-mappa"><canvas width="${COL * 24}" height="${RIG * 24}"></canvas><div class="lente"></div><u class="m1" hidden></u><u class="m2" hidden></u></div>
        <div class="clp-zoom"></div>
        <button class="btn big rosa" id="clp-ok" disabled>Tocca una casella</button>
      </div>`;
      const mappa = root.querySelector('.clp-mappa'), lente = root.querySelector('.lente'), zoom = root.querySelector('.clp-zoom'), ok = root.querySelector('#clp-ok');
      const g = root.querySelector('canvas').getContext('2d');
      COLORI.forEach((h, c) => { g.fillStyle = h; g.fillRect(colonna(c) * 24 + 1, riga(c) * 24 + 1, 22, 22); });
      const segno = (el, c) => { el.hidden = c == null; if (c != null) { el.style.left = (colonna(c) + .5) / COL * 100 + '%'; el.style.top = (riga(c) + .5) / RIG * 100 + '%'; } };
      const disegna = () => {
        Object.assign(lente.style, { left: lx / COL * 100 + '%', top: ly / RIG * 100 + '%', width: LC / COL * 100 + '%', height: LR / RIG * 100 + '%' });
        segno(root.querySelector('.m1'), d.prima); segno(root.querySelector('.m2'), scelta);
        zoom.innerHTML = Array.from({ length: LC * LR }, (_, i) => {
          const c = (ly + Math.floor(i / LC)) * COL + lx + i % LC;
          return `<button data-c="${c}" class="${c === scelta ? 'sel' : ''}" style="background:${COLORI[c]};color:${inchiostro(c)}" ${c === d.prima ? 'disabled' : ''}>${c === d.prima ? '📍' : nomeCasella(c)}</button>`;
        }).join('');
      };
      const bottone = () => {
        ok.disabled = scelta == null || inviata;
        ok.textContent = scelta == null ? 'Tocca una casella' : inviata ? `✅ ${nomeCasella(scelta)} (puoi ancora cambiare)` : `📍 Metti qui: ${nomeCasella(scelta)}`;
      };
      const sposta = e => {
        const r = mappa.getBoundingClientRect();
        const x = fermaX(Math.round((e.clientX - r.left) / r.width * COL - LC / 2)), y = fermaY(Math.round((e.clientY - r.top) / r.height * RIG - LR / 2));
        if (x !== lx || y !== ly) { lx = x; ly = y; disegna(); }
      };
      let giu = false;
      mappa.addEventListener('pointerdown', e => { e.preventDefault(); giu = true; try { mappa.setPointerCapture(e.pointerId); } catch (z) {} sposta(e); });
      mappa.addEventListener('pointermove', e => { if (giu) sposta(e); });
      for (const ev of ['pointerup', 'pointercancel']) mappa.addEventListener(ev, () => { giu = false; });
      zoom.addEventListener('click', e => {
        const b = e.target.closest('[data-c]'); if (!b || b.disabled) return;
        scelta = Number(b.dataset.c); inviata = false;
        disegna(); bottone(); api.vibrate(10); api.send({ a: 'scegli', c: scelta, ok: false, k: d.k });
      });
      ok.onclick = () => { if (scelta == null) return; inviata = true; bottone(); api.vibrate(30); api.sfx.pop(); api.send({ a: 'scegli', c: scelta, ok: true, k: d.k }); };
      disegna(); bottone();
    }
  },
};
