// ============================================================
//  CACIARA PARTY — minigiochi in stile Mario Party / Wii Party (25/12)
//  La TV fa tutto (fisica, tempi, eliminazioni); il telefono ha solo due viste:
//   - 'mg-dito'  → si trascina il dito dovunque per muoversi {a:'dito', x, y (−1..1)} + tasto facoltativo {a:'premi', k}
//   - 'mg-premi' → uno o due tasti enormi {a:'premi', k}
//  Niente sensori: il telefono non si inclina mai.
//  window.__ptAiuto(id) = la mossa giusta adesso: la leggono SOLO i robot del laboratorio e del collaudo.
// ============================================================
import { eimg } from '../../js/emoji.js';
export const NUOVI = {
  isole: { nome: 'Isole colorate', e: '🏝️', regole: 'Quando esce un colore, corri lì: tutto il resto affonda! 5 round, un punto ogni volta che ti salvi. Trascina il dito per muoverti.', durata: 60 },
  corda: { nome: 'La corda infuocata', e: '🔥', regole: 'Tocca per saltare la corda di fuoco. Occhio: accelera e rallenta a tradimento! Vince chi resta in piedi.', durata: 50 },
  libro: { nome: 'Il libro gigante', e: '📖', regole: 'La pagina ti cade addosso: mettiti sotto un buco! Trascina il dito per muoverti.', durata: 90 },
  bandiere: { nome: 'Bandierine', e: '🚩', regole: 'Alza la stessa bandiera del capitano, subito! Se fa una finta non toccare niente: chi sbaglia è fuori.', durata: 0 },
  torta: { nome: 'Torre di torta', e: '🎂', regole: 'Tocca per far cadere lo strato sulla torre. Se è storto si taglia! In 30 secondi vince la torre più alta.', durata: 30 },
  zombi: { nome: 'Acchiappa zombi', e: '🧟', regole: 'Uno è lo zombi: chi viene toccato diventa zombi anche lui! Vince chi resta umano. Trascina il dito per muoverti.', durata: 35 },
  cannone: { nome: 'Il cannoniere', e: '💣', regole: 'Uno spara, gli altri schivano per 30 secondi! Le cannonate bucano il pavimento: attenti a dove mettete i piedi.', durata: 30 },
  canoa: { nome: 'Canoa in due', e: '🛶', regole: 'A coppie: uno rema a sinistra e uno a destra. Andate a tempo, girate attorno alla boa e tornate indietro!', durata: 70 },
};
export const NUOVI_DUELLI = ['isole', 'corda', 'libro', 'bandiere', 'torta'];

const caso = (a, b) => a + Math.random() * (b - a);
const uno = a => a[Math.floor(Math.random() * a.length)];
const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

export function creaNuovi(kit) {
  const { ctx, vistaMg, tempoBar, hud, chip, aggChip, colore, ciclo, attendi, orologio, sec1 } = kit;
  const { esc, sfx, renderBust, renderAvatar } = ctx;
  const G = () => kit.giocanti();
  const jar = () => ctx.stage.querySelector('.pt-jar');
  const tutti = (vista, dati) => { for (const p of G()) ctx.sendTo(p.id, vista, { io: p.id, col: colore(p), ...(typeof dati === 'function' ? dati(p) : dati) }); };
  const stop = () => { for (const p of G()) ctx.sendTo(p.id, 'mg-stop', {}); };
  const titolo = t => { const e = ctx.stage.querySelector('.pt-mgt'); if (e && e.textContent !== t) e.textContent = t; };
  const scritta = (x, y, t, cl = 'piu') => { const s = document.createElement('b'); s.className = 'pt-colpo ' + cl; s.textContent = t; s.style.left = x + 'px'; s.style.top = y + 'px'; jar()?.appendChild(s); setTimeout(() => s.remove(), 900); };
  // chi fa la parte speciale (zombi, cannoniere): a turno, prima chi l'ha fatta meno volte
  const volte = new Map();
  const speciale = () => { const g = mescola(G()).sort((a, b) => (volte.get(a.id) || 0) - (volte.get(b.id) || 0))[0]; volte.set(g.id, (volte.get(g.id) || 0) + 1); return g; };

  // ---------- personaggi che camminano col dito ----------
  const RP = 27;
  const omino = (p, extra = '') => `<div class="pt-om" data-id="${p.id}" style="--c:${colore(p)}">${renderBust(p.avatar, { size: 50 })}${extra}</div>`;
  function omini(lista, dove) {
    const m = new Map(lista.map((p, i) => { const [x, y] = dove(i, lista.length); return [p.id, { id: p.id, x, y, vx: 0, vy: 0, dx: 0, dy: 0, fuori: null, el: jar().querySelector(`.pt-om[data-id="${p.id}"]`) }]; }));
    kit.dati({
      dito: (id, d) => { const o = m.get(id); if (!o) return; const x = Number(d.x) || 0, y = Number(d.y) || 0, n = Math.max(1, Math.hypot(x, y)); o.dx = x / n; o.dy = y / n; },
    });
    disegna(m);
    return m;
  }
  const inPiedi = m => [...m.values()].filter(o => o.fuori == null);
  function cammina(m, dt, vel) {
    const v = inPiedi(m), k = Math.min(1, dt * 14);
    for (const o of v) {
      const s = typeof vel === 'function' ? vel(o) : vel;
      o.vx += (o.dx * s - o.vx) * k; o.vy += (o.dy * s - o.vy) * k;
      o.x += o.vx * dt; o.y += o.vy * dt;
    }
    // ci si spinge
    for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) {
      const A = v[a], B = v[b], dx = B.x - A.x || .01, dy = B.y - A.y, dd = Math.hypot(dx, dy), s = RP * 2 - dd;
      if (s > 0) { const nx = dx / dd * s / 2, ny = dy / dd * s / 2; A.x -= nx; A.y -= ny; B.x += nx; B.y += ny; }
    }
  }
  function disegna(m) { for (const o of m.values()) if (o.fuori == null && o.el) o.el.style.transform = `translate(${o.x}px, ${o.y}px)`; }
  function elimina(o, v, cl, effetto = '💦') {
    if (o.fuori != null) return;
    o.fuori = v; o.el?.classList.add(cl); sfx.buzzer(); ctx.emote(o.id, 'triste', 2000);
    aggChip(o.id, 'fuori'); ctx.stage.querySelector(`.pt-jc[data-id="${o.id}"]`)?.classList.add('fuori');
    if (effetto) scritta(o.x, o.y - 20, effetto);
    ctx.sendTo(o.id, 'mg-attesa', { e: effetto || '😵', t: 'Sei fuori! Guarda la TV' });
  }
  const verso = (o, x, y) => { const d = Math.hypot(x - o.x, y - o.y); return d < 10 ? { x: 0, y: 0 } : { x: (x - o.x) / d, y: (y - o.y) / d }; };
  // chi è rimasto in piedi più a lungo; fuori nello stesso giro = pari merito
  const classificaGiri = (m, testo) => [...m.values()].map(o => ({ id: o.id, v: o.fuori ?? Infinity })).sort((a, b) => b.v - a.v)
    .map(r => ({ ...r, zero: false, testo: r.v === Infinity ? '🏆 resta in piedi' : testo(r.v) }));
  const hudVivi = () => hud(G().map(p => chip(p, 'in gioco')).join(''));

  // ======================================================
  //  🏝️ ISOLE COLORATE
  // ======================================================
  const COL = [['ROSSO', '#FF5A5F', '🍓'], ['GIALLO', '#FFD23F', '🍋'], ['VERDE', '#39C46E', '🍀'], ['BLU', '#3E7BFA', '🐳'], ['VIOLA', '#A05CF0', '🍇'], ['ARANCIONE', '#FF9233', '🍊'], ['ROSA', '#FF9BCB', '🌸'], ['BIANCO', '#F7F3EA', '🥥']];
  async function isole() {
    const W = 1480, H = 600, CX = W / 2, CY = H / 2, RX = 520, RY = 280, F = .36, N = 8, ROUND = 5;
    const pt = (a, r) => [CX + Math.cos(a) * RX * r, CY + Math.sin(a) * RY * r];
    const giro8 = Math.PI * 2 / N;
    const spicchio = i => {
      const a = i * giro8, b = a + giro8, [x1, y1] = pt(a, F), [x2, y2] = pt(a, 1), [x3, y3] = pt(b, 1), [x4, y4] = pt(b, F);
      return `M${x1} ${y1}L${x2} ${y2}A${RX} ${RY} 0 0 1 ${x3} ${y3}L${x4} ${y4}A${RX * F} ${RY * F} 0 0 0 ${x1} ${y1}Z`;
    };
    vistaMg('🏝️ Isole colorate', `${hud(G().map(p => chip(p, '0 punti')).join(''))}<div class="pt-jar pt-iso" style="width:${W}px;height:${H}px">
      <svg viewBox="0 0 ${W} ${H}">${['sotto', 'sopra'].map(q => [...Array(N)].map((_, i) => `<g class="sp ${q}" data-i="${i}"><path d="${spicchio(i)}" ${q === 'sotto' ? 'transform="translate(0 14)"' : ''}/></g>`).join('')).join('')}</svg>${[...Array(N)].map((_, i) => { const [x, y] = pt((i + .5) * giro8, .84); return `<span class="fr" data-i="${i}" style="left:${x}px;top:${y}px"></span>`; }).join('')}
      <div class="pt-isoc"><span>🌴</span></div>${G().map(p => omino(p)).join('')}</div>`);
    const sp = [...jar().querySelectorAll('.sp')], fr = [...jar().querySelectorAll('.fr')], centro = jar().querySelector('.pt-isoc');
    // nessuno esce: 5 round per tutti, chi cade torna su al round dopo. A pari punti conta chi arriva prima
    const punti = new Map(G().map(p => [p.id, { ok: 0, ms: 0, qui: 0 }]));
    const m = omini(G(), (i, n) => pt(i / n * Math.PI * 2 + .2, .68));
    tutti('mg-dito', { e: '🏝️', testo: 'Corri sul colore giusto!' });
    let colori = [], g = 0, stato = 'libero', scade = 1.6, giusto = null, ultimoTic = 0, conta = Infinity;
    const dipingi = () => {
      const quanti = [4, 5, 6, 8, 8][g] || 8, c = mescola(COL).slice(0, quanti);
      colori = mescola([...Array(N)].map((_, i) => c[i % quanti]));
      sp.forEach(s => { s.style.setProperty('--s', colori[s.dataset.i][1]); s.classList.remove('giu'); });
      fr.forEach((s, i) => { s.innerHTML = eimg(colori[i][2]); s.classList.remove('giu'); });
    };
    const spicchioDi = o => { let a = Math.atan2((o.y - CY) / RY, (o.x - CX) / RX); if (a < 0) a += Math.PI * 2; return Math.floor(a / giro8) % N; };
    dipingi();
    window.__ptAiuto = id => {
      const o = m.get(id); if (!o || !giusto) return { x: 0, y: 0 };
      const a = Math.atan2((o.y - CY) / RY, (o.x - CX) / RX);
      let best = null;
      colori.forEach((c, i) => { if (c !== giusto) return; let d = (i + .5) * giro8 - a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (best === null || Math.abs(d) < Math.abs(best)) best = d; });
      const [x, y] = pt(a + lim(best, -.5, .5), .7); return verso(o, x, y);
    };
    await ciclo(NUOVI.isole.durata, (dt, tr) => {
      cammina(m, dt, 440);
      for (const o of inPiedi(m)) {
        // resta sull'isola: né in mare né sulla palma
        const u = (o.x - CX) / RX, v = (o.y - CY) / RY, r = Math.hypot(u, v) || .01, r2 = lim(r, F + .08, .95);
        o.x = CX + u / r * r2 * RX; o.y = CY + v / r * r2 * RY;
      }
      if (stato === 'via') {
        for (const o of inPiedi(m)) { const q = punti.get(o.id); if (colori[spicchioDi(o)] !== giusto) q.qui = 0; else q.qui ||= tr; }
        const resta = scade - tr; centro.style.setProperty('--t', lim(resta / (scade - centro.da), 0, 1));
        if (tr - ultimoTic > .5) { ultimoTic = tr; sfx.tick(); }
      }
      if (tr >= scade) {
        if (stato === 'libero') {
          stato = 'via'; g++; giusto = uno(colori);
          centro.da = tr; scade = tr + [3.4, 3, 2.6, 2.2, 1.9][g - 1];
          centro.className = 'pt-isoc via'; centro.style.setProperty('--s', giusto[1]); centro.innerHTML = `<span>${giusto[2]}</span><b>${giusto[0]}</b>`;
          titolo(`🏝️ Round ${g} di ${ROUND}: ${giusto[0]}!`); sfx.whoosh();
        } else if (stato === 'via') { stato = 'giu'; scade = tr + 1.5; conta = tr + 1.2; for (const s of [...sp, ...fr]) s.classList.toggle('giu', colori[s.dataset.i] !== giusto); sfx.tock(); }
        else if (g >= ROUND) stato = 'fine';
        else { stato = 'libero'; giusto = null; scade = tr + 1.5; dipingi();
          for (const o of m.values()) if (o.fuori != null) { o.fuori = null; o.el.classList.remove('affonda'); [o.x, o.y] = pt(caso(0, Math.PI * 2), .68); o.vx = o.vy = 0; }
          centro.className = 'pt-isoc'; centro.innerHTML = '<span>🌴</span>'; titolo('🏝️ Pronti…'); }
      }
      if (stato === 'giu') for (const o of inPiedi(m)) if (colori[spicchioDi(o)] !== giusto) { o.fuori = g; o.el.classList.add('affonda'); sfx.buzzer(); scritta(o.x, o.y - 20, '💦'); }
      if (stato === 'giu' && tr >= conta) { conta = Infinity; for (const o of inPiedi(m)) { const q = punti.get(o.id); q.ok++; q.ms += Math.max(0, q.qui - centro.da); aggChip(o.id, q.ok === 1 ? '1 punto' : `${q.ok} punti`); scritta(o.x, o.y - 40, '+1'); } }
      disegna(m);
    }, () => stato === 'fine');
    await attendi(700);
    return [...punti].map(([id, q]) => ({ id, v: q.ok ? q.ok * 1e6 - Math.round(q.ms * 1000) : 0, zero: !q.ok, testo: `${q.ok} round su ${ROUND}` })).sort((a, b) => b.v - a.v);
  }

  // ======================================================
  //  🔥 LA CORDA INFUOCATA
  // ======================================================
  async function corda() {
    const W = 1480, H = 560, Y0 = 470, n = G().length, SALTO = .6;
    const px = i => n === 1 ? W / 2 : W / 2 + (i - (n - 1) / 2) * Math.min(165, 840 / (n - 1));
    vistaMg('🔥 Salta!', `${hudVivi()}<div class="pt-jar pt-cor" style="width:${W}px;height:${H}px"><div class="terra"></div><i class="palo" style="left:130px"></i><i class="palo" style="left:1350px"></i>
      <svg viewBox="0 0 ${W} ${H}"><path class="f1"/><path class="f2"/><path class="f3"/></svg>
      ${G().map((p, i) => `<div class="pt-salta" data-id="${p.id}" style="left:${px(i)}px;top:${Y0}px"><i class="ombra"></i><div class="su">${renderAvatar(p.avatar, { size: 185 })}</div></div>`).join('')}</div>`);
    const svg = jar().querySelector('svg'), fuoco = [...svg.children];
    const m = new Map(G().map((p, i) => [p.id, { id: p.id, x: px(i), y: Y0 - 60, salto: -9, fuori: null, el: jar().querySelector(`.pt-salta[data-id="${p.id}"]`) }]));
    let ora = 0, ang = Math.PI, giri = 0, periodo = 3.4, sotto = null, attesaTop = false;
    kit.dati({ premi: id => { const o = m.get(id); if (!o || o.fuori != null || ora - o.salto < SALTO + .1) return; o.salto = ora; sfx.pop(); } });
    tutti('mg-premi', { e: '🔥', testo: 'Salta la corda!', tasti: [{ k: 's', e: '⬆️', t: 'SALTA!' }] });
    window.__ptAiuto = () => { const manca = ((Math.PI * 2 - ang) / (Math.PI * 2)) * periodo; return manca < .34 && manca > .1 ? 's' : null; };
    await ciclo(NUOVI.corda.durata, (dt, tr) => {
      ora = tr;
      const prima = ang; ang += Math.PI * 2 / periodo * dt;
      // in alto cambia velocità (così si vede arrivare)
      if (prima < Math.PI && ang >= Math.PI && !attesaTop) {
        attesaTop = true; const base = Math.max(.98, 2.2 - giri * .07), r = Math.random();
        periodo = giri < 4 ? base : r < .2 ? base * 1.55 : r < .4 ? Math.max(.88, base * .75) : base;
      }
      if (ang >= Math.PI * 2) { ang -= Math.PI * 2; giri++; attesaTop = false; sotto = tr; sfx.whoosh(); }
      // si controlla un attimo dopo: il tocco arriva dal telefono con un filo di ritardo
      if (sotto != null && tr >= sotto + .1) {
        for (const o of inPiedi(m)) { const eta = sotto - o.salto; if (eta < -.09 || eta > .53) elimina(o, giri, 'bruciato', '🔥'); }
        sotto = null; titolo(`🔥 Salti: ${giri}`);
      }
      const alto = (1 - Math.cos(ang)) / 2, mid = Y0 - 6 - alto * 430, cy = 300 + (mid - 300) / .75, d = `M130 300C210 ${cy} 1270 ${cy} 1350 300`;
      fuoco.forEach(f => f.setAttribute('d', d));
      svg.style.zIndex = Math.sin(ang) > 0 ? 1 : 4;
      for (const o of inPiedi(m)) { const u = (tr - o.salto) / SALTO, h = u > 0 && u < 1 ? 4 * u * (1 - u) : 0; o.el.style.setProperty('--h', -h * 125 + 'px'); o.el.style.setProperty('--o', 1 - h * .5); }
    }, () => inPiedi(m).length <= 1);
    await attendi(1200);
    return classificaGiri(m, v => v === 1 ? 'bruciato subito' : `${v - 1} ${v === 2 ? 'salto' : 'salti'}`);
  }

  // ======================================================
  //  📖 IL LIBRO GIGANTE
  // ======================================================
  async function libro() {
    const W = 1240, H = 560;
    vistaMg('📖 Sotto i buchi!', `${hudVivi()}<div class="pt-jar pt-lib" style="width:${W}px;height:${H}px"><svg class="segni" viewBox="0 0 ${W} ${H}"></svg>${G().map(p => omino(p)).join('')}<div class="cardine"><svg class="pagina" viewBox="0 0 ${W} ${H}"><path fill-rule="evenodd"/><g></g></svg></div></div>`);
    const pag = jar().querySelector('.pagina'), segni = jar().querySelector('.segni');
    const m = omini(G(), (i, n) => [W * (i + 1) / (n + 1), H * (i % 2 ? .62 : .38)]);
    tutti('mg-dito', { e: '📖', testo: 'Mettiti sotto un buco!' });
    let buchi = [], g = 0, stato = 'pausa', da = 0, scade = 1.2;
    const cerchio = b => `M${b.x - b.r} ${b.y}a${b.r} ${b.r} 0 1 0 ${b.r * 2} 0a${b.r} ${b.r} 0 1 0 ${-b.r * 2} 0Z`;
    const quadro = b => { const s = b.r * .95; return `M${b.x - s} ${b.y - s}h${s * 2}v${s * 2}h${-s * 2}Z`; };
    function nuova() {
      g++;
      const r = Math.max(44, 92 - g * 6), quanti = Math.max(1, Math.min(6, inPiedi(m).length + 1) - Math.floor(g / 3));
      buchi = [];
      for (let k = 0; k < 400 && buchi.length < quanti; k++) {
        const b = { x: caso(r + 40, W - r - 40), y: caso(r + 40, H - r - 40), r, q: Math.random() < .4 };
        if (buchi.every(c => Math.hypot(c.x - b.x, c.y - b.y) > r * 2 + 50)) buchi.push(b);
      }
      const forme = buchi.map(b => (b.q ? quadro : cerchio)(b)).join('');
      pag.querySelector('path').setAttribute('d', `M0 0H${W}V${H}H0Z` + forme);
      // righe del testo, spezzate dove ci sono i buchi
      let righe = '';
      for (let y = 46; y < H - 20; y += 34) { let x = 50; const fine = W - 50 - caso(0, 200); while (x < fine) { const l = caso(40, 120); if (buchi.every(b => y < b.y - b.r - 14 || y > b.y + b.r + 14 || x + l < b.x - b.r - 14 || x > b.x + b.r + 14)) righe += `<rect x="${x}" y="${y}" width="${l}" height="9" rx="4"/>`; x += l + 14; } }
      pag.querySelector('g').innerHTML = righe;
      segni.innerHTML = `<path d="${forme}"/>`;
    }
    window.__ptAiuto = id => {
      const o = m.get(id); if (!o || stato !== 'cade') return { x: 0, y: 0 };
      const b = [...buchi].sort((a, c) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(c.x - o.x, c.y - o.y))[0]; return b ? verso(o, b.x, b.y) : { x: 0, y: 0 };
    };
    pag.style.transform = 'rotateX(100deg)';
    await ciclo(NUOVI.libro.durata, (dt, tr) => {
      if (stato !== 'chiusa') cammina(m, dt, 400);
      for (const o of inPiedi(m)) { o.x = lim(o.x, RP, W - RP); o.y = lim(o.y, RP, H - RP); }
      if (stato === 'cade') {
        const k = lim((tr - da) / (scade - da), 0, 1);
        pag.style.transform = `rotateX(${100 * (1 - Math.pow(k, 2.4))}deg)`; pag.style.opacity = 1;
      }
      if (tr >= scade) {
        if (stato === 'pausa') { stato = 'cade'; nuova(); da = tr; scade = tr + Math.max(1.8, 4 - g * .25); titolo(`📖 Pagina ${g}`); sfx.whoosh(); }
        else if (stato === 'cade') {
          stato = 'chiusa'; scade = tr + 1; pag.style.transform = 'none'; sfx.tock();
          jar().classList.remove('botto'); void jar().offsetWidth; jar().classList.add('botto');
          for (const o of inPiedi(m)) if (!buchi.some(b => b.q ? Math.max(Math.abs(o.x - b.x), Math.abs(o.y - b.y)) < b.r * .95 - 4 : Math.hypot(o.x - b.x, o.y - b.y) < b.r - 4)) elimina(o, g, 'schiacciato', '');
        } else { stato = 'pausa'; scade = tr + .8; pag.style.opacity = 0; segni.innerHTML = ''; }
      }
      disegna(m);
    }, () => inPiedi(m).length <= 1 && stato === 'pausa');
    await attendi(900);
    return classificaGiri(m, v => `schiacciato a pagina ${v}`);
  }

  // ======================================================
  //  🚩 BANDIERINE
  // ======================================================
  async function bandiere() {
    vistaMg('🚩 Fai come il capitano!', `<div class="pt-jar pt-ban" style="width:1480px;height:640px"><div class="mare"></div><div class="nave"></div>
      <div class="cap"><i class="bra b"><u></u></i><i class="bra r"><u></u></i><span>🐻</span></div><p class="dice"></p>
      <div class="ciurma">${G().map(p => `<div class="pt-mar" data-id="${p.id}"><i class="bra b"><u></u></i><i class="bra r"><u></u></i>${renderBust(p.avatar, { size: 84 })}<b>${esc(p.name)}</b></div>`).join('')}</div></div>`);
    const cap = jar().querySelector('.cap'), dice = jar().querySelector('.dice');
    const m = new Map(G().map(p => [p.id, { id: p.id, fuori: null, scelta: null, el: jar().querySelector(`.pt-mar[data-id="${p.id}"]`) }]));
    let g = 0, aperta = null, sordo = true;
    const via = (o, t) => { if (o.fuori != null) return; o.fuori = g; o.el.classList.add('acqua'); o.el.querySelector('b').textContent = t; sfx.buzzer(); ctx.emote(o.id, 'triste', 2000); ctx.sendTo(o.id, 'mg-attesa', { e: '💦', t: t + ' Sei in acqua!' }); };
    const alza = (el, k, meta) => { el.classList.remove('su-b', 'su-r', 'meta-b', 'meta-r'); if (k) el.classList.add((meta ? 'meta-' : 'su-') + k); };
    kit.dati({ premi: (id, d) => {
      const o = m.get(id), k = d.k === 'r' ? 'r' : 'b'; if (!o || o.fuori != null || sordo || o.scelta) return;
      o.scelta = k; alza(o.el, k);
      if (!aperta) via(o, 'Troppo presto!'); else if (aperta !== k) via(o, 'Sbagliata!'); else sfx.pop();
    } });
    tutti('mg-premi', { e: '🚩', testo: 'Fai come il capitano!', tasti: [{ k: 'b', e: '🏳️', t: 'BIANCA', c: '#F4F0E6' }, { k: 'r', e: '🚩', t: 'ROSSA', c: '#FF5A5F' }] });
    window.__ptAiuto = () => aperta;
    const vivi = () => inPiedi(m);
    while (vivi().length > 1 && g < 16) {
      g++;
      for (const o of vivi()) { o.scelta = null; alza(o.el); }
      alza(cap); dice.textContent = ''; dice.className = 'dice';
      await attendi(450); sordo = false;
      await attendi(caso(350, 1300));
      // la finta: la bandiera sale a metà e torna giù
      let finte = Math.random() < Math.min(.65, .1 + g * .06) ? (Math.random() < .25 ? 2 : 1) : 0;
      while (finte-- > 0 && vivi().length) { alza(cap, uno(['b', 'r']), true); sfx.tick(); await attendi(380); alza(cap); await attendi(caso(350, 800)); }
      const tempo = Math.max(720, 1700 - g * 85), t0 = orologio();
      aperta = uno(['b', 'r']); alza(cap, aperta); dice.textContent = aperta === 'b' ? 'BIANCA!' : 'ROSSA!'; dice.className = 'dice si ' + aperta; sfx.tock();
      while (orologio() - t0 < tempo && vivi().some(o => !o.scelta)) await attendi(40);
      sordo = true; aperta = null;
      for (const o of vivi()) if (!o.scelta) via(o, 'Troppo lento!');
      await attendi(650);
    }
    stop();
    alza(cap); titolo(vivi().length === 1 ? `🚩 ${ctx.player(vivi()[0].id)?.name || ''} resta a bordo!` : '🚩 Fine!');
    await attendi(1300);
    return classificaGiri(m, v => v === 1 ? 'in acqua subito' : `in acqua alla bandierina ${v}`);
  }

  // ======================================================
  //  🎂 TORRE DI TORTA
  // ======================================================
  async function torta() {
    const H = 590, n = G().length, LC = Math.min(300, Math.floor(1460 / n)), L0 = Math.min(180, LC * .64), HS = 30;
    const GUSTI = ['#FF9BCB', '#FFF1D6', '#8A5236', '#FFD25C', '#9BE3C0', '#C9A7FF'];
    vistaMg('🎂 La torre più alta!', `${tempoBar()}<div class="pt-jar pt-tor" style="width:${LC * n}px;height:${H}px">${G().map(p => `<div class="col" data-id="${p.id}" style="width:${LC}px;--c:${colore(p)}"><b class="n">0</b><div class="pila"><i class="piatto" style="width:${L0 + 34}px"></i></div><span class="chi">${renderBust(p.avatar, { size: 46 })}<em>${esc(p.name)}</em></span></div>`).join('')}</div>`);
    const m = new Map(G().map(p => {
      const el = jar().querySelector(`.col[data-id="${p.id}"]`);
      return [p.id, { id: p.id, el, pila: el.querySelector('.pila'), x: 0, w: L0, strati: 0, belli: 0, fase: caso(0, 1), fermo: .3, mob: null }];
    }));
    let ora = 0;
    const strato = (o, x, w, y, col) => { const s = document.createElement('i'); s.className = 'strato'; s.style.cssText = `width:${w}px;height:${HS}px;left:calc(50% + ${x - w / 2}px);bottom:${y}px;--g:${col}`; o.pila.appendChild(s); return s; };
    const gusto = k => GUSTI[k % GUSTI.length];
    const nuovo = o => { o.mob = strato(o, 0, o.w, 16 + o.strati * HS + 26, gusto(o.strati)); o.da = ora; o.lato = o.strati % 2 ? 1 : -1; o.pila.style.translate = `0 ${Math.max(0, o.strati - 11) * HS}px`; };
    // avanti e indietro, sempre un po' più veloce
    const dove = (o, t) => { const A = (LC - 20) / 2 + 10, v = (LC * .72 + o.strati * LC * .035) / (2 * A), k = ((t - o.da) * v / 2) % 1; return o.lato * A * (1 - 4 * Math.abs(k - .5)) * -1; };
    kit.dati({ premi: id => {
      const o = m.get(id); if (!o || !o.mob || ora < o.fermo) return;
      const x = dove(o, ora - .07), d = x - o.x, s = o.mob; o.mob = null; o.fermo = ora + .22;   // 0,07 s = il ritardo del telefono
      const y = 16 + o.strati * HS;
      if (o.strati && Math.abs(d) >= o.w - 5) {
        s.classList.add('cade'); setTimeout(() => s.remove(), 700); o.fermo = ora + 1; sfx.wrong(); return;
      }
      s.style.bottom = y + 'px';
      if (!o.strati || Math.abs(d) <= 11) {
        if (o.strati) { o.belli++; o.w = Math.min(L0, o.w + 5); s.classList.add('bello'); sfx.correct(); } else { o.x = 0; sfx.pop(); }
      } else { const a = Math.max(o.x - o.w / 2, x - o.w / 2), b = Math.min(o.x + o.w / 2, x + o.w / 2); o.w = b - a; o.x = (a + b) / 2; sfx.pop(); }
      s.style.width = o.w + 'px'; s.style.left = `calc(50% + ${o.x - o.w / 2}px)`;
      o.strati++; o.el.querySelector('.n').textContent = o.strati;
    } });
    tutti('mg-premi', { e: '🎂', testo: 'Fai cadere lo strato!', tasti: [{ k: 's', e: '🍰', t: 'GIÙ!' }] });
    window.__ptAiuto = id => { const o = m.get(id); return o?.mob && Math.abs(dove(o, ora) - o.x) < 24 ? 's' : null; };
    await ciclo(NUOVI.torta.durata, (dt, tr) => {
      ora = tr;
      for (const o of m.values()) { if (!o.mob && tr >= o.fermo) nuovo(o); if (o.mob) o.mob.style.left = `calc(50% + ${dove(o, tr) - o.w / 2}px)`; }
    });
    for (const o of m.values()) o.mob?.remove();
    await attendi(1500);
    return [...m.values()].map(o => ({ id: o.id, v: o.strati * 100 + o.belli, zero: !o.strati, testo: `${o.strati} ${o.strati === 1 ? 'strato' : 'strati'}${o.belli ? ` · ✨ ${o.belli} ${o.belli === 1 ? 'perfetto' : 'perfetti'}` : ''}` })).sort((a, b) => b.v - a.v);
  }

  // ======================================================
  //  🧟 ACCHIAPPA ZOMBI
  // ======================================================
  async function zombi() {
    const W = 1480, H = 560, primo = speciale(), n = G().length, OST = [];
    for (let k = 0; k < 300 && OST.length < 7; k++) { const o = { x: caso(140, W - 140), y: caso(90, H - 90), r: 36, e: uno(['🌳', '🎃', '🌳']) }; if (Math.hypot(o.x - W / 2, o.y - H / 2) > 150 && OST.every(q => Math.hypot(q.x - o.x, q.y - o.y) > 190)) OST.push(o); }
    vistaMg('🧟 Scappate!', `${tempoBar()}${hud(G().map(p => chip(p, p.id === primo.id ? '🧟 zombi' : 'umano')).join(''))}<div class="pt-jar pt-zom" style="width:${W}px;height:${H}px">${OST.map(o => `<span class="ost" style="left:${o.x}px;top:${o.y}px">${o.e}</span>`).join('')}${G().map(p => omino(p, '<em>🧟</em>')).join('')}</div>`);
    const umani0 = G().filter(p => p.id !== primo.id);
    const m = omini([primo, ...umani0], i => { if (!i) return [W / 2, H / 2]; const a = (i - 1) / umani0.length * Math.PI * 2; return [W / 2 + Math.cos(a) * 560, H / 2 + Math.sin(a) * 225]; });
    const Z = { e: '🧟', testo: 'Sei uno zombi: prendili!', col: '#6FBF3A' };
    for (const o of m.values()) o.preso = null;
    const z0 = m.get(primo.id); z0.z = true; z0.sveglia = 2.2; z0.el.classList.add('zombi', 'dorme');
    tutti('mg-dito', p => p.id === primo.id ? Z : { e: '🏃', testo: 'Scappa dallo zombi!' });
    const umani = () => [...m.values()].filter(o => !o.z);
    let ora = 0;
    window.__ptAiuto = id => {
      const o = m.get(id); if (!o) return { x: 0, y: 0 };
      const altri = [...m.values()].filter(q => !!q.z !== !!o.z).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)), q = altri[0];
      if (!q) return { x: 0, y: 0 };
      if (o.z) return verso(o, q.x, q.y);
      const d = Math.hypot(o.x - q.x, o.y - q.y) || 1, x = (o.x - q.x) / d + (W / 2 - o.x) / W * 1.3, y = (o.y - q.y) / d + (H / 2 - o.y) / H * 1.3, k = Math.hypot(x, y) || 1;
      return { x: x / k, y: y / k };
    };
    await ciclo(n === 2 ? 20 : NUOVI.zombi.durata, (dt, tr) => {
      ora = tr;
      cammina(m, dt, o => !o.z ? 285 : tr < o.sveglia ? 0 : o === z0 ? (n === 2 ? 295 : 315) : 270);
      for (const o of m.values()) {
        o.x = lim(o.x, RP, W - RP); o.y = lim(o.y, RP, H - RP);
        for (const q of OST) { const dx = o.x - q.x || .01, dy = o.y - q.y, d = Math.hypot(dx, dy), s = q.r + RP - d; if (s > 0) { o.x += dx / d * s; o.y += dy / d * s; } }
        if (o.z) o.el.classList.toggle('dorme', tr < o.sveglia);
      }
      for (const z of [...m.values()].filter(o => o.z && tr >= o.sveglia)) for (const o of umani()) if (Math.hypot(o.x - z.x, o.y - z.y) < RP * 2 + 5) {
        o.z = true; o.preso = tr * 1000; o.sveglia = tr + 1.2; o.el.classList.add('zombi'); sfx.buzzer(); scritta(o.x, o.y - 30, '🧟'); aggChip(o.id, '🧟 zombi');
        ctx.sendTo(o.id, 'mg-dito', { io: o.id, ...Z, vibra: true });
        const u = umani(); titolo(u.length === 1 ? `🧟 Resta solo ${ctx.player(u[0].id)?.name || ''}!` : `🧟 Umani rimasti: ${u.length}`);
      }
      disegna(m);
    }, () => !umani().length);
    const salvi = umani().length;
    titolo(salvi ? '🎉 Gli umani resistono!' : `🧟 ${primo.name} vi ha presi tutti!`);
    await attendi(1500);
    return [...m.values()].map(o => o === z0 ? { id: o.id, v: salvi ? -1 : Infinity, zero: salvi > 0, testo: salvi ? `🧟 zombi · ${umani0.length - salvi} ${umani0.length - salvi === 1 ? 'preso' : 'presi'}` : '🧟 li ha presi tutti!' }
      : { id: o.id, v: o.preso ?? Infinity, zero: false, testo: o.preso == null ? '🏆 ancora umano' : `preso dopo ${sec1(o.preso)} s` }).sort((a, b) => b.v - a.v);
  }

  // ======================================================
  //  💣 IL CANNONIERE
  // ======================================================
  async function cannone() {
    const W = 1480, H = 565, CW = 93, NX = 13, NY = 5, X0 = (W - NX * CW) / 2, Y0 = 90, RB = 68, VOLO = .9;
    const tiratore = speciale(), altri = G().filter(p => p.id !== tiratore.id);
    vistaMg(`💣 ${esc(tiratore.name)} spara!`, `${tempoBar()}${hud(altri.map(p => chip(p, 'in gioco')).join(''))}<div class="pt-jar pt-can" style="width:${W}px;height:${H}px">${[...Array(NX * NY)].map((_, i) => `<i class="cas" style="left:${X0 + i % NX * CW}px;top:${Y0 + Math.floor(i / NX) * CW}px;width:${CW}px;height:${CW}px"></i>`).join('')}
      <div class="tiratore" style="--c:${colore(tiratore)}">${renderBust(tiratore.avatar, { size: 64, emote: 'arrabbiato' })}<i class="canna"></i></div>${altri.map(p => omino(p)).join('')}<div class="pt-mira" style="--c:${colore(tiratore)}"><i></i></div></div>`);
    const cas = [...jar().querySelectorAll('.cas')], piene = cas.map(() => true), miraEl = jar().querySelector('.pt-mira'), canna = jar().querySelector('.canna');
    const m = omini(altri, (i, n) => [X0 + (Math.floor((i + .5) * NX / n) + .5) * CW, Y0 + (i % 2 ? 1.5 : 3.5) * CW]);
    const mira = { x: W / 2, y: H / 2, dx: 0, dy: 0, ultimo: 0 };
    let ora = 0, palle = [], voglia = false;
    const base = kit.dati().dito;
    kit.dati({
      dito: (id, d) => { if (id === tiratore.id) { mira.dx = lim(Number(d.x) || 0, -1, 1); mira.dy = lim(Number(d.y) || 0, -1, 1); } else base(id, d); },
      premi: id => { if (id === tiratore.id) voglia = true; },
    });
    tutti('mg-dito', p => p.id === tiratore.id ? { e: '💣', testo: 'Mira e spara!', tasto: '💥 SPARA' } : { e: '🏃', testo: 'Schiva le cannonate!' });
    const casella = (x, y) => { const i = Math.floor((x - X0) / CW), j = Math.floor((y - Y0) / CW); return i < 0 || j < 0 || i >= NX || j >= NY ? -1 : j * NX + i; };
    window.__ptAiuto = id => {
      if (id === tiratore.id) { const t = inPiedi(m).sort((a, b) => Math.hypot(a.x - mira.x, a.y - mira.y) - Math.hypot(b.x - mira.x, b.y - mira.y))[0]; if (!t) return { x: 0, y: 0 }; const x = t.x + t.vx * .45, y = t.y + t.vy * .45; return { ...verso(mira, x, y), spara: Math.hypot(x - mira.x, y - mira.y) < 45 }; }
      const o = m.get(id); if (!o || o.fuori != null) return { x: 0, y: 0 };
      let best = { x: 0, y: 0 }, voto = -1e9;
      for (let k = 0; k <= 8; k++) {
        const a = k * Math.PI / 4, x = k === 8 ? 0 : Math.cos(a), y = k === 8 ? 0 : Math.sin(a); let v = k === 8 ? 5 : 0;
        for (const s of [45, 90]) { const px = o.x + x * s, py = o.y + y * s, c = casella(px, py); if (c < 0) v -= 40; else if (!piene[c]) v -= 900; for (const b of palle) v -= Math.max(0, 120 - Math.hypot(b.x - px, b.y - py)); }
        if (v > voto) { voto = v; best = { x, y }; }
      }
      return best;
    };
    await ciclo(NUOVI.cannone.durata, (dt, tr) => {
      ora = tr;
      mira.x = lim(mira.x + mira.dx * 820 * dt, X0, X0 + NX * CW - 1); mira.y = lim(mira.y + mira.dy * 700 * dt, Y0, Y0 + NY * CW - 1);
      miraEl.style.transform = `translate(${mira.x}px, ${mira.y}px)`;
      const ang = Math.atan2(mira.y - 46, mira.x - W / 2); canna.style.rotate = ang + 'rad';
      // se il cannoniere dorme, dopo un po' il cannone spara da solo
      if (!voglia && tr - mira.ultimo > 3.5) { voglia = true; const t = uno(inPiedi(m)); if (t) { mira.x = t.x; mira.y = t.y; } }
      if (voglia && tr > 1 && tr - mira.ultimo >= .8) {
        mira.ultimo = tr; voglia = false;
        const e = document.createElement('div'); e.className = 'bersaglio'; e.style.cssText = `left:${mira.x}px;top:${mira.y}px;width:${RB * 2}px;height:${RB * 2}px`; jar().appendChild(e);
        const b = document.createElement('div'); b.className = 'palla'; jar().appendChild(b);
        palle.push({ x: mira.x, y: mira.y, da: tr, e, b }); sfx.tock();
        canna.classList.remove('botta'); void canna.offsetWidth; canna.classList.add('botta');
      } else if (tr - mira.ultimo < .5) voglia = false;
      cammina(m, dt, 255);
      for (const o of inPiedi(m)) { o.x = lim(o.x, X0 + 8, X0 + NX * CW - 8); o.y = lim(o.y, Y0 + 8, Y0 + NY * CW - 8); }
      palle = palle.filter(p => {
        const k = (tr - p.da) / VOLO;
        if (k < 1) { p.b.style.transform = `translate(${W / 2 + (p.x - W / 2) * k}px, ${46 + (p.y - 46) * k - Math.sin(k * Math.PI) * 90}px) scale(${1 + Math.sin(k * Math.PI) * .7})`; p.e.style.setProperty('--k', k); return true; }
        p.b.remove(); p.e.className = 'scoppio'; p.e.textContent = '💥'; setTimeout(() => p.e.remove(), 500); sfx.buzzer();
        for (const o of inPiedi(m)) if (Math.hypot(o.x - p.x, o.y - p.y) < RB) elimina(o, tr * 1000, 'vola', '💥');
        const c = casella(p.x, p.y); if (c >= 0) { piene[c] = false; cas[c].classList.add('rotta'); }
        return false;
      });
      for (const o of inPiedi(m)) { const c = casella(o.x, o.y); if (c >= 0 && !piene[c]) elimina(o, tr * 1000, 'affonda', '🕳️'); }
      disegna(m);
    }, () => !inPiedi(m).length);
    const salvi = inPiedi(m).length, presi = altri.length - salvi;
    titolo(salvi ? '🎉 Il cannone ha finito i colpi!' : `💣 ${tiratore.name} non perdona!`);
    await attendi(1500);
    const T = NUOVI.cannone.durata * 1000;
    // il cannoniere: primo se li prende tutti, subito dopo i salvi se ne prende almeno metà, se no ultimo
    const mio = !salvi ? Infinity : presi >= altri.length / 2 ? T + 1 : -1;
    return [{ id: tiratore.id, v: mio, zero: !presi, testo: `💣 ${presi} su ${altri.length} ${presi === 1 ? 'colpito' : 'colpiti'}` },
      ...[...m.values()].map(o => ({ id: o.id, v: o.fuori ?? 1e9, zero: false, testo: o.fuori == null ? '🏆 salvo' : `resiste ${sec1(o.fuori)} s` }))].sort((a, b) => b.v - a.v);
  }

  // ======================================================
  //  🛶 CANOA IN DUE
  // ======================================================
  async function canoa() {
    const W = 1480, H = 610, XB = 1310, XA = 150, YB = H / 2;
    const g = mescola(G()), eq = [];
    if (g.length === 2) eq.push([g[0]], [g[1]]);   // in due: una canoa a testa, si rema con due tasti
    else for (let i = 0; i < g.length; i += 2) eq.push(g.slice(i, i + 2));
    const SCOGLI = [];
    for (let k = 0; k < 400 && SCOGLI.length < 6; k++) { const s = { x: caso(330, 1130), y: caso(50, H - 50), r: 32 }; if (SCOGLI.every(q => Math.hypot(q.x - s.x, q.y - s.y) > 190)) SCOGLI.push(s); }
    vistaMg('🛶 Attorno alla boa e ritorno!', `${tempoBar()}<div class="pt-jar pt-cano" style="width:${W}px;height:${H}px"><i class="meta" style="left:${XA - 40}px"></i><span class="boa" style="left:${XB - 60}px;top:${YB}px">🛟</span>${SCOGLI.map(s => `<i class="scoglio" style="left:${s.x}px;top:${s.y}px"></i>`).join('')}
      ${eq.map((t, i) => `<div class="pt-cnw" data-i="${i}" style="--c:${colore(t[0])}"><div class="scafo"><i class="remo s"></i><i class="remo d"></i></div><div class="gente">${t.map(p => renderBust(p.avatar, { size: 38 })).join('')}</div></div>`).join('')}</div>`);
    const barche = eq.map((t, i) => ({ t, x: 70, y: H * (i + 1) / (eq.length + 1), h: 0, w: 0, vx: 0, vy: 0, fase: 0, fine: null, rem: { s: -1, d: -1 }, el: jar().querySelector(`.pt-cnw[data-i="${i}"]`) }));
    const di = new Map(); barche.forEach(b => b.t.forEach((p, i) => di.set(p.id, { b, lato: b.t.length === 1 ? null : i ? 'd' : 's' })));
    let ora = 0;
    kit.dati({ premi: (id, d) => {
      const q = di.get(id); if (!q) return; const { b } = q, l = q.lato || (d.k === 'd' ? 'd' : 's');
      if (b.fine != null || ora - b.rem[l] < .2) return;
      b.rem[l] = ora;
      b.vx += Math.cos(b.h) * 40; b.vy += Math.sin(b.h) * 40; b.w += l === 's' ? .62 : -.62;   // remi a sinistra → giri a destra
      const r = b.el.querySelector('.remo.' + l); r.classList.remove('va'); void r.offsetWidth; r.classList.add('va');
    } });
    const S = { k: 's', e: '⬅️', t: 'SINISTRA', c: '#FFD25C' }, D = { k: 'd', e: '➡️', t: 'DESTRA', c: '#7FD3E8' };
    tutti('mg-premi', p => { const q = di.get(p.id), altro = q.b.t.find(x => x.id !== p.id); return { e: '🛶', testo: altro ? `In canoa con ${altro.name}` : 'Rema da entrambi i lati!', tasti: !q.lato ? [S, D] : [{ ...(q.lato === 's' ? S : D), t: q.lato === 's' ? 'REMA A SINISTRA' : 'REMA A DESTRA' }] }; });
    window.__ptAiuto = id => {
      const q = di.get(id); if (!q || q.b.fine != null) return null; const b = q.b;
      let [x, y] = b.fase ? [40, b.y] : b.x < XB - 130 ? [XB - 60, YB - 130] : [XB + 60, YB];
      if (b.fase && b.x > XB - 90) [x, y] = [XB - 130, YB + 120];
      let mx = x - b.x, my = y - b.y; const d = Math.hypot(mx, my) || 1; mx /= d; my /= d;
      for (const s of SCOGLI) { const dx = b.x - s.x, dy = b.y - s.y, dd = Math.hypot(dx, dy); if (dd < 130 && dx * mx + dy * my < 0) { const k = (130 - dd) / 60; mx += dx / dd * k; my += (dy / dd || 1) * k * 1.5; } }
      let a = Math.atan2(my, mx) - b.h - b.w * .3; a = Math.atan2(Math.sin(a), Math.cos(a));
      const l = a > .12 ? 's' : a < -.12 ? 'd' : b.rem.s < b.rem.d ? 's' : 'd'; return !q.lato || q.lato === l ? l : null;
    };
    await ciclo(NUOVI.canoa.durata, (dt, tr) => {
      ora = tr;
      for (const b of barche) {
        const c = Math.cos(b.h), s = Math.sin(b.h), av = b.vx * c + b.vy * s, la = (-b.vx * s + b.vy * c) * Math.max(0, 1 - 3 * dt), a2 = lim(av * (1 - .85 * dt), -120, 215);
        b.vx = c * a2 - s * la; b.vy = s * a2 + c * la; b.w *= Math.max(0, 1 - 2.3 * dt); b.h += b.w * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 40 || b.x > W - 40) { b.x = lim(b.x, 40, W - 40); b.vx *= -.4; }
        if (b.y < 34 || b.y > H - 34) { b.y = lim(b.y, 34, H - 34); b.vy *= -.4; }
        for (const q of [...SCOGLI, { x: XB - 60, y: YB, r: 24 }]) { const dx = b.x - q.x || .01, dy = b.y - q.y, d = Math.hypot(dx, dy), so = q.r + 27 - d; if (so > 0) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x += nx * so; b.y += ny * so; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; if (vn < -50) { sfx.pop(); scritta(b.x, b.y - 30, '💢'); } } } }
        if (!b.fase && b.x > XB) { b.fase = 1; sfx.correct(); scritta(b.x, b.y - 40, '↩️'); }
        if (b.fase && b.fine == null && b.x < XA) { b.fine = tr * 1000; sfx.correct(); scritta(b.x + 40, b.y - 40, '🏁'); b.t.forEach(p => { ctx.emote(p.id, 'esulta', 2500); ctx.sendTo(p.id, 'mg-attesa', { e: '🏁', t: 'Arrivati!' }); }); }
      }
      for (let i = 0; i < barche.length; i++) for (let j = i + 1; j < barche.length; j++) { const A = barche[i], B = barche[j], dx = B.x - A.x || .01, dy = B.y - A.y, d = Math.hypot(dx, dy), so = 60 - d; if (so > 0) { const nx = dx / d, ny = dy / d; A.x -= nx * so / 2; A.y -= ny * so / 2; B.x += nx * so / 2; B.y += ny * so / 2; } }
      for (const b of barche) { b.el.style.transform = `translate(${b.x}px, ${b.y}px)`; b.el.firstElementChild.style.rotate = b.h + 'rad'; }
    }, () => barche.every(b => b.fine != null));
    await attendi(1200);
    const strada = b => b.fase ? (XB - 70) + (XB - b.x) : b.x - 70, tot = (XB - 70) + (XB - XA);
    return barche.flatMap(b => b.t.map(p => { const altro = b.t.find(x => x !== p), con = altro ? ` · con ${altro.name}` : ''; return { id: p.id, v: b.fine != null ? 1e6 - b.fine : Math.round(strada(b)), zero: b.fine == null && strada(b) < 60, testo: (b.fine != null ? `arrivati in ${sec1(b.fine)} s` : `${Math.round(lim(strada(b) / tot, 0, .99) * 100)}% del percorso`) + con }; })).sort((a, b) => b.v - a.v);
  }

  const F = { isole, corda, libro, bandiere, torta, zombi, cannone, canoa };
  return async k => { try { return await F[k](); } finally { delete window.__ptAiuto; kit.dati(null); } };
}

// ============================================================
//  TELEFONO: le due viste
// ============================================================
export function telefonoNuovi(view, d, api, { root, esc, T, pulizia, bloccaGesti }) {
  T.io = d.io;
  if (view === 'mg-dito') {
    // si appoggia il dito dove si vuole: da lì si trascina (il cerchio compare sotto il dito, così si guarda la TV)
    root.innerHTML = `<div class="ptp ptp-dito" style="--c:${d.col}"><p class="ptp-t">${d.e} ${esc(d.testo)}</p>
      <div class="ptp-dzona"><div class="ptp-dbase"><i></i></div></div>${d.tasto ? `<button class="ptp-dtasto">${esc(d.tasto)}</button>` : ''}</div>`;
    const zona = root.querySelector('.ptp-dzona'), base = zona.querySelector('.ptp-dbase'), knob = base.firstElementChild, R = 58;
    let id = null, ox = 0, oy = 0, x = 0, y = 0, inviato = '0,0';
    const manda = () => { const m = `${x.toFixed(2)},${y.toFixed(2)}`; if (m !== inviato) { inviato = m; api.send({ a: 'dito', x: +x.toFixed(2), y: +y.toFixed(2) }); } };
    const metti = (nx, ny) => { const n = Math.hypot(nx, ny); if (n > 1) { nx /= n; ny /= n; } x = Math.abs(nx) < .12 && Math.abs(ny) < .12 ? 0 : nx; y = x || Math.abs(ny) >= .12 ? ny : 0; knob.style.transform = `translate(${nx * R}px, ${ny * R}px)`; };
    bloccaGesti(root.querySelector('.ptp-dito'));
    zona.addEventListener('pointerdown', e => {
      e.preventDefault(); if (id !== null) return; id = e.pointerId; ox = e.clientX; oy = e.clientY;
      const r = zona.getBoundingClientRect(); base.style.left = ox - r.left + 'px'; base.style.top = oy - r.top + 'px'; zona.classList.add('giu');
      try { zona.setPointerCapture(id); } catch (x) {}
    });
    zona.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - ox, dy = e.clientY - oy; const n = Math.hypot(dx, dy);
      // se il dito va oltre il bordo, il centro lo segue: così si cambia direzione subito
      if (n > R * 1.4) { const k = (n - R * 1.4) / n; ox += dx * k; oy += dy * k; dx -= dx * k; dy -= dy * k; }
      metti(dx / R, dy / R);
    });
    const su = e => { if (e.pointerId !== id) return; id = null; zona.classList.remove('giu'); base.style.left = base.style.top = ''; metti(0, 0); manda(); };
    zona.addEventListener('pointerup', su); zona.addEventListener('pointercancel', su);
    const t = setInterval(manda, 50); pulizia.push(() => clearInterval(t));
    const b = root.querySelector('.ptp-dtasto');
    if (b) b.addEventListener('pointerdown', e => { e.preventDefault(); api.vibrate(25); api.send({ a: 'premi', k: 's' }); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });
    if (d.vibra) api.vibrate([120, 60, 120]);
    T.ditoFinto = (a, c) => { zona.classList.add('giu'); metti(a, c); };   // robot
    pulizia.push(() => { T.ditoFinto = null; });
  } else {
    root.innerHTML = `<div class="ptp ptp-premi n${d.tasti.length}"><p class="ptp-t">${d.e} ${esc(d.testo)}</p><div class="ptp-ptasti">${d.tasti.map(t => `<button data-k="${t.k}" style="--c:${t.c || d.col}"><span>${t.e}</span><b>${esc(t.t)}</b></button>`).join('')}</div></div>`;
    bloccaGesti(root.querySelector('.ptp-premi'));
    root.querySelectorAll('.ptp-ptasti button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); api.send({ a: 'premi', k: b.dataset.k }); api.vibrate(12); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }));
  }
}
