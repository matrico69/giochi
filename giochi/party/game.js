// ============================================================
//  CACIARA PARTY 🎲  (tabellone stile Wii Party)
//  Ogni giro:
//   1. minigioco tutti insieme coi telefoni (20-30 s)
//      → la classifica dà passi bonus (+3, +2, +1)
//   2. tutti tirano il dado scuotendo il telefono (o toccando)
//   3. le pedine (i vostri personaggi) avanzano una alla volta;
//      le caselle speciali fanno succedere cose
//  Vince chi arriva per primo al traguardo.
//  Minigiochi: palloncino (tap), riflessi, corsa (scuoti),
//  ferma a 7 secondi, patata bollente.
// ============================================================
function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const caso = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const FACCE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

const CASELLE = {
  normale: { e: '', nome: '' },
  avanti: { e: '🚀', nome: 'Razzo! +3', col: '#5ED6A8' },
  indietro: { e: '🐌', nome: 'Lumaca… −3', col: '#FF8F9B' },
  ancora: { e: '🎲', nome: 'Tira ancora!', col: '#FFD25C' },
  scambio: { e: '🌀', nome: 'Scambio di posto!', col: '#B98BFF' },
};

const MINIGIOCHI = {
  palloncino: { nome: 'Gonfia il palloncino', e: '🎈', regole: 'Tocca lo schermo più veloce che puoi: chi gonfia di più vince!', durata: 10 },
  riflessi: { nome: 'Riflessi', e: '⚡', regole: 'Quando diventa VERDE tocca subito! Se tocchi prima sei squalificato dal giro. 3 giri.', durata: 0 },
  corsa: { nome: 'Corsa scatenata', e: '🏃', regole: 'Scuoti il telefono (o tocca a raffica) per far correre il tuo personaggio!', durata: 12 },
  crono: { nome: 'Ferma a 7 secondi', e: '⏱️', regole: 'Parte un cronometro che dopo 3 secondi sparisce: fermalo il più vicino possibile a 7,00!', durata: 0 },
  patata: { nome: 'Patata bollente', e: '💣', regole: 'Se hai la bomba, toccala per passarla a un altro! Quando esplode, chi ce l\'ha perde.', durata: 0 },
};
const BONUS = [3, 2, 1];

export default {
  nome: 'Caciara Party',
  icona: '🎲',
  colore: '#FFD25C',
  descrizione: 'Tabellone con minigiochi: scuoti il telefono per tirare il dado e arriva primo!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('pt-on');
    const { esc, sfx, renderBust } = ctx;
    const conTel = p => p && !p.local && p.connected !== false;
    const P = id => ctx.player(id);

    let lunghezza = 40;
    let attivi = new Set(Object.keys(MINIGIOCHI));
    let fase = 'impostazioni';
    let caselle = [], pos = new Map(), giocanti = [], giro = 0, bonus = new Map();
    let mgCoda = [], mgAttuale = null, mgDati = null;
    let svegliaNext = null, tOut = null, tInt = null, fermo = false;
    const vinteMg = new Map();

    // ---------- attese che si possono saltare con Avanti ----------
    class Stop extends Error {}
    const vivo = () => { if (!ctx.alive || fermo) throw new Stop(); };
    const attendi = ms => new Promise(ok => { const t = setTimeout(ok, ms); svegliaNext = () => { clearTimeout(t); ok(); }; }).then(() => { svegliaNext = null; vivo(); });
    const aspettaAvanti = () => new Promise(ok => { svegliaNext = ok; }).then(() => { svegliaNext = null; vivo(); });
    const pulisci = () => { clearTimeout(tOut); clearInterval(tInt); };

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function schermataImpostazioni() {
      fase = 'impostazioni';
      ctx.setQuestion(null); ctx.markPlayers({});
      const n = ctx.players().filter(conTel).length;
      ctx.stage.innerHTML = `<div class="pt"><div class="pt-setup">
        <h1 class="pt-title">🎲 Caciara Party</h1>
        <p class="pt-sub">Ogni giro un minigioco, poi tutti tirano il dado scuotendo il telefono.<br>Chi arriva per primo al traguardo vince!</p>
        <div class="pt-row">
          <div class="pt-box"><h3>Percorso</h3><div class="pt-seg">${[[30, '🏃 Corto'], [40, '🚶 Medio'], [55, '🐢 Lungo']].map(([k, l]) => `<button class="${lunghezza === k ? 'on' : ''}" data-l="${k}">${l} (${k})</button>`).join('')}</div></div>
        </div>
        <div class="pt-box"><h3>Minigiochi</h3><div class="pt-seg">${Object.entries(MINIGIOCHI).map(([k, m]) => `<button class="${attivi.has(k) ? 'on' : ''}" data-m="${k}">${m.e} ${esc(m.nome)}</button>`).join('')}</div></div>
        <div class="pt-legenda">${Object.entries(CASELLE).filter(([k]) => k !== 'normale').map(([, c]) => `<span style="--c:${c.col}"><b>${c.e}</b>${c.nome}</span>`).join('')}</div>
        ${n < 2 ? `<p class="pt-warn">Servono almeno 2 giocatori col telefono (ora ${n})</p>` : ''}
        <button class="btn big menta" data-a="via">▶ Si parte!</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-l]').forEach(b => b.onclick = () => azione('l:' + b.dataset.l));
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Si parte!', icon: '▶️', style: 'lilla' },
        { id: 'l:' + ({ 30: 40, 40: 55, 55: 30 }[lunghezza]), label: `Percorso: ${lunghezza} caselle`, icon: '🗺️', style: 'panna' },
        ...Object.entries(MINIGIOCHI).map(([k, m]) => ({ id: 'm:' + k, label: m.nome, icon: attivi.has(k) ? '✅' : '⬜', style: 'panna' })),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: 'Caciara Party', text: 'Il game master sta preparando il tabellone… 🎲', emoji: '🎲' });
    }

    // ======================================================
    //  TABELLONE
    // ======================================================
    function creaCaselle(n) {
      const tipi = [];
      for (let i = 0; i <= n; i++) {
        if (i < 3 || i > n - 2) { tipi.push('normale'); continue; }
        const r = Math.random();
        tipi.push(r < .12 ? 'avanti' : r < .22 ? 'indietro' : r < .29 ? 'ancora' : r < .34 ? 'scambio' : 'normale');
      }
      return tipi;
    }
    // coordinate delle caselle: serpentina su 3-4 righe
    function coordinate(n) {
      const righe = n <= 32 ? 3 : 4, perRiga = Math.ceil((n + 1) / righe);
      const W = 1480, x0 = 60, yTop = righe === 3 ? 230 : 200, yBot = 700, dy = (yBot - yTop) / (righe - 1), dx = W / (perRiga - 1 || 1);
      const out = [];
      for (let i = 0; i <= n; i++) {
        const r = Math.floor(i / perRiga), c = i % perRiga;
        const x = x0 + (r % 2 ? perRiga - 1 - c : c) * dx;
        out.push([Math.round(x), Math.round(yTop + r * dy)]);
      }
      return out;
    }
    let XY = [];
    function disegnaTabellone(testa = '') {
      const n = caselle.length - 1;
      XY = coordinate(n);
      const strada = XY.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
      const pedine = {};
      for (const p of giocanti) { const k = pos.get(p.id) || 0; (pedine[k] ||= []).push(p); }
      ctx.stage.innerHTML = `<div class="pt pt-board">
        <div class="pt-testa">${testa}</div>
        <svg class="pt-strada" viewBox="0 0 1600 770"><path d="${strada}"/></svg>
        ${caselle.map((t, i) => { const [x, y] = XY[i], c = CASELLE[t];
          return `<div class="pt-c ${t} ${i === 0 ? 'start' : i === n ? 'fine' : ''}" style="left:${x}px;top:${y}px;${c.col ? `--c:${c.col}` : ''}">${i === 0 ? '🏠' : i === n ? '🏆' : c.e || `<small>${i}</small>`}</div>`; }).join('')}
        ${giocanti.map(p => `<div class="pt-pedina" data-id="${p.id}">${renderBust(p.avatar, { size: 58 })}</div>`).join('')}
      </div>`;
      piazzaPedine(false);
    }
    function piazzaPedine(anim = true) {
      const per = {};
      for (const p of giocanti) { const k = pos.get(p.id) || 0; (per[k] ||= []).push(p.id); }
      for (const [k, ids] of Object.entries(per)) ids.forEach((id, j) => {
        const el = ctx.stage.querySelector(`.pt-pedina[data-id="${id}"]`); if (!el) return;
        const [x, y] = XY[Math.min(Number(k), XY.length - 1)];
        const off = (j - (ids.length - 1) / 2) * 30;
        el.style.transition = anim ? '' : 'none';
        el.style.left = `${x + off}px`; el.style.top = `${y - 34 - (j % 2) * 8}px`; el.style.zIndex = 10 + j;
      });
    }
    const classifica = () => [...giocanti].sort((a, b) => (pos.get(b.id) || 0) - (pos.get(a.id) || 0));
    async function muovi(p, passi) {
      const n = caselle.length - 1, dir = Math.sign(passi);
      for (let i = 0; i < Math.abs(passi); i++) {
        const nuovo = Math.max(0, Math.min(n, (pos.get(p.id) || 0) + dir));
        if (nuovo === pos.get(p.id)) break;
        pos.set(p.id, nuovo); ctx.addPoints(p.id, dir);
        piazzaPedine(true);
        const el = ctx.stage.querySelector(`.pt-pedina[data-id="${p.id}"]`);
        el?.classList.remove('salto'); void el?.offsetWidth; el?.classList.add('salto');
        sfx.tick();
        await attendi(260);
        if (nuovo === n) break;
      }
    }
    const testa = t => { const el = ctx.stage.querySelector('.pt-testa'); if (el) el.innerHTML = t; };
    function aggiornaClassifica() {
      const n = caselle.length - 1, box = ctx.stage.querySelector('.pt-classifica'); if (!box) return;
      box.innerHTML = classifica().map((p, i) => `<div class="pt-cl"><b>${i + 1}°</b>${renderBust(p.avatar, { size: 34 })}<span>${esc(p.name)}</span><i>${pos.get(p.id)}/${n}</i>${bonus.get(p.id) ? `<em>+${bonus.get(p.id)}</em>` : ''}</div>`).join('');
    }

    // ======================================================
    //  PARTITA
    // ======================================================
    async function partita() {
      giocanti = ctx.players().filter(conTel);
      caselle = creaCaselle(lunghezza);
      pos = new Map(giocanti.map(p => [p.id, 0]));
      bonus = new Map(); giro = 0; mgCoda = [];
      try {
        disegnaTabellone(`<h2>🎲 Caciara Party</h2><p>Arriva per primo al 🏆!</p>`);
        sfx.fanfare();
        for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Si parte! 🎲', text: 'Guarda il tabellone sulla TV', emoji: '🎲' });
        await attendi(2500);
        while (true) {
          giro++;
          // nuovi arrivati
          for (const p of ctx.players().filter(conTel)) if (!pos.has(p.id)) { giocanti.push(p); pos.set(p.id, 0); }
          giocanti = giocanti.filter(p => P(p.id));
          await minigioco();
          const vincitore = await dadi();
          if (vincitore) return finePartita(vincitore);
        }
      } catch (e) { if (!(e instanceof Stop)) console.error(e); }
    }

    // ---------- dadi ----------
    let tiri = new Map();
    async function dadi() {
      fase = 'dadi'; tiri = new Map();
      disegnaTabellone(`<h2>Giro ${giro} · tirate il dado!</h2><p>📱 Scuoti il telefono (o tocca)</p>`);
      ctx.stage.querySelector('.pt-board').insertAdjacentHTML('beforeend', `<div class="pt-dadi">${giocanti.map(p => `<div class="pt-d" data-id="${p.id}">${renderBust(p.avatar, { size: 54 })}<span class="f">🎲</span>${bonus.get(p.id) ? `<em>+${bonus.get(p.id)}</em>` : ''}</div>`).join('')}</div>`);
      for (const p of giocanti) ctx.sendTo(p.id, 'dado', { bonus: bonus.get(p.id) || 0 });
      aggiornaGM();
      // fino a 20 s, poi tira il computer per chi manca
      const t0 = Date.now();
      while (tiri.size < giocanti.filter(p => conTel(P(p.id))).length && Date.now() - t0 < 20000) {
        await attendi(300).catch(e => { throw e; });
        if (svegliaForzata) { svegliaForzata = false; break; }
      }
      for (const p of giocanti) if (!tiri.has(p.id)) tira(p, true);
      await attendi(1200);
      // movimento: dal tiro più alto
      const ordine = [...giocanti].sort((a, b) => (tiri.get(b.id) + (bonus.get(b.id) || 0)) - (tiri.get(a.id) + (bonus.get(a.id) || 0)));
      fase = 'movimento';
      ctx.stage.querySelector('.pt-dadi')?.remove();
      for (const p of ordine) {
        const passi = tiri.get(p.id) + (bonus.get(p.id) || 0);
        testa(`<div class="pt-turno">${renderBust(p.avatar, { size: 60, emote: 'corre' })}<div><b>${esc(p.name)}</b><span>${FACCE[tiri.get(p.id)]} ${tiri.get(p.id)}${bonus.get(p.id) ? ` + ${bonus.get(p.id)} bonus` : ''} = <u>${passi}</u> passi</span></div></div>`);
        ctx.markPlayers({ [p.id]: true });
        await muovi(p, passi);
        if (pos.get(p.id) >= caselle.length - 1) return p;
        await effetto(p);
        if (pos.get(p.id) >= caselle.length - 1) return p;
        aggiornaClassifica();
        await attendi(500);
      }
      bonus = new Map();
      ctx.markPlayers({});
      aggiornaClassifica();
      await attendi(1200);
      return null;
    }
    let svegliaForzata = false;
    function tira(p, auto = false) {
      if (fase !== 'dadi' || tiri.has(p.id)) return;
      const v = caso(1, 6);
      tiri.set(p.id, v);
      const el = ctx.stage.querySelector(`.pt-d[data-id="${p.id}"]`);
      if (el) { el.classList.add('fatto'); const f = el.querySelector('.f'); f.classList.add('gira'); setTimeout(() => { f.textContent = v; f.classList.remove('gira'); }, 500); }
      sfx.pop();
      if (!auto) ctx.sendTo(p.id, 'tirato', { v, bonus: bonus.get(p.id) || 0 });
      else ctx.phoneWait(p.id, { title: `Hai fatto ${v}`, text: 'Guarda il tabellone 📺', emoji: '🎲' });
      aggiornaGM();
    }
    async function effetto(p) {
      const t = caselle[pos.get(p.id)], c = CASELLE[t];
      if (t === 'normale') return;
      testa(`<div class="pt-evento" style="--c:${c.col}"><span>${c.e}</span><b>${esc(p.name)}: ${c.nome}</b></div>`);
      await attendi(1100);
      if (t === 'avanti') { sfx.correct(); await muovi(p, 3); }
      else if (t === 'indietro') { sfx.wrong(); ctx.emote(p.id, 'triste', 1500); await muovi(p, -3); }
      else if (t === 'ancora') { const v = caso(1, 6); sfx.pop(); testa(`<div class="pt-evento" style="--c:${c.col}"><span>🎲</span><b>${esc(p.name)} tira ancora: ${FACCE[v]} ${v}!</b></div>`); await attendi(900); await muovi(p, v); }
      else if (t === 'scambio') {
        const altri = giocanti.filter(q => q.id !== p.id);
        if (altri.length) {
          const q = altri[Math.floor(Math.random() * altri.length)];
          const a = pos.get(p.id), b = pos.get(q.id);
          pos.set(p.id, b); pos.set(q.id, a); ctx.addPoints(p.id, b - a); ctx.addPoints(q.id, a - b);
          sfx.whoosh();
          testa(`<div class="pt-evento" style="--c:${c.col}"><span>🌀</span><b>${esc(p.name)} ⇄ ${esc(q.name)}!</b></div>`);
          piazzaPedine(true);
          await attendi(1300);
        }
      }
    }
    async function finePartita(p) {
      fase = 'fine'; pulisci();
      sfx.fanfare(); ctx.confetti({ count: 150 }); ctx.emote(p.id, 'esulta', 4000);
      testa(`<div class="pt-turno vince">${renderBust(p.avatar, { size: 90, emote: 'esulta' })}<div><b>🏆 ${esc(p.name)} vince!</b><span>Primo al traguardo dopo ${giro} giri</span></div></div>`);
      for (const q of giocanti) ctx.phoneWait(q.id, { title: q.id === p.id ? 'Hai vinto! 🏆' : `Vince ${p.name}!`, text: 'Che partita!', emoji: '🏆', mood: q.id === p.id ? 'felice' : 'triste' });
      ctx.medaglia(p.id, { emoji: '🏁', nome: 'Primo al traguardo', desc: `${giro} giri` });
      const best = Math.max(0, ...vinteMg.values());
      if (best > 0) for (const [id, n] of vinteMg) if (n === best) ctx.medaglia(id, { emoji: '🎮', nome: 'Re dei minigiochi', desc: `${n} vinti` });
      ctx.setControls([{ id: 'end', label: 'Al podio!', icon: '🏆', style: 'lilla' }]);
      try { await attendi(6000); } catch (e) { return; }
      ctx.end();
    }

    // ======================================================
    //  MINIGIOCHI
    // ======================================================
    async function minigioco() {
      if (!mgCoda.length) mgCoda = shuffle([...attivi]);
      const k = mgCoda.pop(); mgAttuale = k;
      const m = MINIGIOCHI[k];
      fase = 'mg-intro';
      ctx.stage.innerHTML = `<div class="pt"><div class="pt-mgintro">
        <p class="pt-giro">Giro ${giro} · minigioco</p>
        <div class="pt-mge">${m.e}</div><h1>${esc(m.nome)}</h1><p class="pt-regole">${esc(m.regole)}</p>
        <div class="pt-premi">${BONUS.map((b, i) => `<span>${['🥇', '🥈', '🥉'][i]} +${b} passi</span>`).join('')}</div>
      </div></div>`;
      sfx.whoosh();
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-intro', { k, nome: m.nome, e: m.e, regole: m.regole });
      aggiornaGM();
      await attendi(5500);
      await conto();
      fase = 'mg';
      let risultati;
      if (k === 'palloncino') risultati = await mgPalloncino();
      else if (k === 'riflessi') risultati = await mgRiflessi();
      else if (k === 'corsa') risultati = await mgCorsa();
      else if (k === 'crono') risultati = await mgCrono();
      else risultati = await mgPatata();
      await mostraRisultati(m, risultati);
    }
    async function conto() {
      for (const n of [3, 2, 1]) {
        ctx.stage.querySelector('.pt')?.insertAdjacentHTML('beforeend', `<div class="pt-conto">${n}</div>`);
        sfx.tick();
        await attendi(700);
        ctx.stage.querySelectorAll('.pt-conto').forEach(x => x.remove());
      }
      sfx.tock();
    }
    // risultati: [{ id, v, testo }] già in ordine (il primo è il migliore). Pari merito con stesso "v".
    async function mostraRisultati(m, ris) {
      fase = 'mg-ris';
      bonus = new Map();
      let rango = 0;
      ris.forEach((r, i) => { if (i > 0 && r.v !== ris[i - 1].v) rango = i; r.rango = rango; if (rango < BONUS.length && !r.zero) bonus.set(r.id, BONUS[rango]); });
      const primi = ris.filter(r => r.rango === 0 && !r.zero);
      primi.forEach(r => { vinteMg.set(r.id, (vinteMg.get(r.id) || 0) + 1); ctx.emote(r.id, 'esulta', 2500); });
      sfx.fanfare(); ctx.confetti({ count: 60 });
      ctx.stage.innerHTML = `<div class="pt"><div class="pt-ris">
        <h1>${m.e} ${esc(m.nome)}: risultati</h1>
        <div class="pt-rl">${ris.map((r, i) => { const p = P(r.id); return p ? `<div class="pt-rr ${r.rango === 0 && !r.zero ? 'oro' : ''}" style="animation-delay:${i * .12}s">
          <b class="pos">${r.rango + 1}°</b>${renderBust(p.avatar, { size: 64, emote: r.rango === 0 ? 'esulta' : undefined })}<span class="n">${esc(p.name)}</span>
          <span class="v">${esc(r.testo)}</span>${bonus.get(r.id) ? `<span class="b">+${bonus.get(r.id)} 👣</span>` : ''}</div>` : ''; }).join('')}</div>
      </div></div>`;
      for (const r of ris) ctx.sendTo(r.id, 'mg-fine', { pos: r.rango + 1, testo: r.testo, bonus: bonus.get(r.id) || 0 });
      aggiornaGM();
      await attendi(5500);
    }
    function vistaMg(titolo, corpo) {
      ctx.stage.innerHTML = `<div class="pt"><div class="pt-mg"><div class="pt-mgt">${titolo}</div>${corpo}</div></div>`;
    }
    const tempoBar = () => '<div class="pt-tempo"><i></i></div>';
    async function conTempo(sec, ogni) {
      const t0 = Date.now(), bar = () => ctx.stage.querySelector('.pt-tempo i');
      while (Date.now() - t0 < sec * 1000) {
        const r = 1 - (Date.now() - t0) / (sec * 1000);
        const b = bar(); if (b) b.style.width = (r * 100) + '%';
        ogni?.();
        await attendi(100);
      }
    }

    // ---------- 🎈 palloncino ----------
    async function mgPalloncino() {
      mgDati = new Map(giocanti.map(p => [p.id, 0]));
      vistaMg('🎈 Tocca a raffica!', `${tempoBar()}<div class="pt-pall">${giocanti.map(p => `<div class="pt-pa" data-id="${p.id}"><div class="ball" style="--c:${colore(p)}"></div>${renderBust(p.avatar, { size: 60 })}<span>${esc(p.name)}</span><b>0</b></div>`).join('')}</div>`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-tap', { durata: MINIGIOCHI.palloncino.durata, testo: 'TOCCA!', e: '🎈' });
      await conTempo(MINIGIOCHI.palloncino.durata, () => {
        for (const [id, n] of mgDati) { const el = ctx.stage.querySelector(`.pt-pa[data-id="${id}"]`); if (!el) continue; el.querySelector('.ball').style.setProperty('--s', Math.min(2.6, .4 + n / 45)); el.querySelector('b').textContent = n; }
      });
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(800);
      return [...mgDati].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, v: n, testo: `${n} tocchi`, zero: n === 0 }));
    }
    // ---------- 🏃 corsa ----------
    async function mgCorsa() {
      mgDati = new Map(giocanti.map(p => [p.id, 0]));
      const arrivo = new Map();
      vistaMg('🏃 Scuoti il telefono!', `${tempoBar()}<div class="pt-pista">${giocanti.map(p => `<div class="pt-corsia" data-id="${p.id}"><span class="n">${esc(p.name)}</span><div class="pt-corridore">${renderBust(p.avatar, { size: 56, emote: 'corre' })}</div><span class="tr">🏁</span></div>`).join('')}</div>`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-scuoti', { durata: MINIGIOCHI.corsa.durata });
      const t0 = Date.now();
      await conTempo(MINIGIOCHI.corsa.durata, () => {
        for (const [id, v] of mgDati) {
          const el = ctx.stage.querySelector(`.pt-corsia[data-id="${id}"] .pt-corridore`); if (!el) continue;
          const r = Math.min(1, v / 100); el.style.left = `calc(${r * 100}% * .86)`;
          if (r >= 1 && !arrivo.has(id)) { arrivo.set(id, Date.now() - t0); sfx.correct(); }
        }
      });
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(800);
      return [...mgDati].sort((a, b) => (arrivo.has(a[0]) && arrivo.has(b[0])) ? arrivo.get(a[0]) - arrivo.get(b[0]) : arrivo.has(a[0]) ? -1 : arrivo.has(b[0]) ? 1 : b[1] - a[1])
        .map(([id, v]) => ({ id, v: arrivo.has(id) ? -arrivo.get(id) : v, testo: arrivo.has(id) ? `arrivato in ${(arrivo.get(id) / 1000).toFixed(1).replace('.', ',')} s` : `${Math.round(Math.min(100, v))}% del percorso`, zero: v === 0 }));
    }
    // ---------- ⚡ riflessi ----------
    async function mgRiflessi() {
      mgDati = new Map(giocanti.map(p => [p.id, { tot: 0, giri: [] }]));
      for (let g = 1; g <= 3; g++) {
        const ritardo = caso(1500, 4500);
        vistaMg(`⚡ Riflessi · giro ${g}/3`, `<div class="pt-semaforo rosso">ASPETTA…</div><div class="pt-chi">${giocanti.map(p => `<div class="pt-p" data-id="${p.id}">${renderBust(p.avatar, { size: 56 })}<span>${esc(p.name)}</span><b></b></div>`).join('')}</div>`);
        const risposte = new Map();
        mgDati.risposte = risposte;
        for (const p of giocanti) ctx.sendTo(p.id, 'mg-riflessi', { giro: g, ritardo });
        await attendi(ritardo);
        const sem = ctx.stage.querySelector('.pt-semaforo'); if (sem) { sem.className = 'pt-semaforo verde'; sem.textContent = 'VIA!'; }
        sfx.tock();
        const t0 = Date.now();
        while (risposte.size < giocanti.length && Date.now() - t0 < 2500) {
          for (const [id, ms] of risposte) { const b = ctx.stage.querySelector(`.pt-p[data-id="${id}"] b`); if (b && !b.textContent) b.textContent = ms == null ? '❌ presto!' : `${ms} ms`; }
          await attendi(100);
        }
        for (const p of giocanti) { const ms = risposte.get(p.id); const d = mgDati.get(p.id); d.tot += ms == null ? 1000 : Math.min(1000, ms); d.giri.push(ms); }
        for (const [id, ms] of risposte) { const b = ctx.stage.querySelector(`.pt-p[data-id="${id}"] b`); if (b) b.textContent = ms == null ? '❌ presto!' : `${ms} ms`; }
        await attendi(1500);
      }
      return [...mgDati].filter(([k]) => k !== 'risposte').sort((a, b) => a[1].tot - b[1].tot).map(([id, d]) => ({ id, v: d.tot, testo: `${Math.round(d.tot / 3)} ms di media` }));
    }
    // ---------- ⏱️ ferma a 7 secondi ----------
    async function mgCrono() {
      mgDati = new Map();
      vistaMg('⏱️ Ferma a 7,00 secondi!', `<div class="pt-crono">7,00</div><div class="pt-chi">${giocanti.map(p => `<div class="pt-p" data-id="${p.id}">${renderBust(p.avatar, { size: 56 })}<span>${esc(p.name)}</span><b>⏳</b></div>`).join('')}</div>`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-crono', {});
      const t0 = Date.now();
      while (mgDati.size < giocanti.length && Date.now() - t0 < 15000) {
        for (const id of mgDati.keys()) { const b = ctx.stage.querySelector(`.pt-p[data-id="${id}"] b`); if (b) b.textContent = '✅'; }
        await attendi(150);
      }
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      const ris = giocanti.map(p => { const ms = mgDati.get(p.id); return { id: p.id, v: ms == null ? 99999 : Math.abs(ms - 7000), ms }; }).sort((a, b) => a.v - b.v);
      return ris.map(r => ({ id: r.id, v: r.v, testo: r.ms == null ? 'non fermato' : `${(r.ms / 1000).toFixed(2).replace('.', ',')} s`, zero: r.ms == null }));
    }
    // ---------- 💣 patata bollente ----------
    async function mgPatata() {
      const tenuta = new Map(giocanti.map(p => [p.id, 0]));
      let chi = giocanti[Math.floor(Math.random() * giocanti.length)].id, dal = Date.now();
      const durata = caso(12000, 22000), t0 = Date.now();
      const disegna = () => vistaMg('💣 Passa la bomba!', `<div class="pt-patata">${giocanti.map(p => `<div class="pt-p ${p.id === chi ? 'bomba' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 80, emote: p.id === chi ? 'sorpreso' : undefined })}<span>${esc(p.name)}</span>${p.id === chi ? '<i>💣</i>' : ''}</div>`).join('')}</div>`);
      const invia = () => { for (const p of giocanti) ctx.sendTo(p.id, 'mg-patata', { mia: p.id === chi }); };
      mgDati = { passa: id => {
        if (id !== chi || Date.now() - dal < 250) return;
        tenuta.set(chi, tenuta.get(chi) + Date.now() - dal);
        const altri = giocanti.filter(p => p.id !== chi);
        chi = altri[Math.floor(Math.random() * altri.length)].id; dal = Date.now();
        sfx.whoosh(); disegna(); invia();
      } };
      disegna(); invia();
      while (Date.now() - t0 < durata) {
        const r = (Date.now() - t0) / durata;
        if (Math.random() < .2 + r * .6) sfx.tick();
        await attendi(Math.max(120, 450 - r * 330));
      }
      tenuta.set(chi, tenuta.get(chi) + Date.now() - dal);
      const perde = chi;
      sfx.buzzer(); ctx.emote(perde, 'triste', 3000);
      ctx.stage.querySelector('.pt-mg')?.insertAdjacentHTML('beforeend', `<div class="pt-boom">💥<b>BOOM! ${esc(P(perde)?.name || '')}</b></div>`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', { boom: p.id === perde });
      mgDati = null;
      await attendi(2200);
      return giocanti.map(p => ({ id: p.id, ms: tenuta.get(p.id), perso: p.id === perde }))
        .sort((a, b) => (a.perso - b.perso) || (a.ms - b.ms))
        .map(r => ({ id: r.id, v: r.perso ? 1e9 : r.ms, testo: r.perso ? '💥 esploso!' : `bomba in mano ${(r.ms / 1000).toFixed(1).replace('.', ',')} s`, zero: r.perso }));
    }
    const PALETTE = ['#FF7A6B', '#5ED6A8', '#63B8FF', '#B98BFF', '#FFD25C', '#FF8FB8', '#FFA45C', '#7FD3E8'];
    const colore = p => PALETTE[giocanti.indexOf(p) % PALETTE.length];

    // ======================================================
    //  iPad
    // ======================================================
    function aggiornaGM() {
      const n = caselle.length - 1;
      ctx.setQuestion(fase === 'impostazioni' ? null : { titolo: `🎲 Giro ${giro}`, elenco: classifica().map(p => ({ t: `${p.name}: casella ${pos.get(p.id)}/${n}${bonus.get(p.id) ? ` (+${bonus.get(p.id)})` : ''}${fase === 'dadi' ? (tiri.has(p.id) ? ` · 🎲 ${tiri.get(p.id)}` : ' · deve tirare') : ''}`, ok: fase === 'dadi' && tiri.has(p.id) })) });
      ctx.setInfo(fase === 'dadi' ? `Dadi: ${tiri.size}/${giocanti.length}` : fase.startsWith('mg') ? `Minigioco: ${MINIGIOCHI[mgAttuale]?.nome}` : `Giro ${giro}`);
      ctx.setControls([
        ...(fase === 'dadi' ? [{ id: 'tira-tutti', label: 'Tira per chi manca', icon: '🎲', style: 'lilla' }] : []),
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
    }

    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('l:')) { lunghezza = Number(id.slice(2)) || 40; sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('m:')) { const k = id.slice(2); if (attivi.has(k) && attivi.size > 1) attivi.delete(k); else attivi.add(k); sfx.click(); return schermataImpostazioni(); }
        if (id === 'via' || id === 'next') {
          if (ctx.players().filter(conTel).length < 2) { sfx.wrong(); return; }
          fase = 'partita'; partita();
          return;
        }
      }
      if (id === 'tira-tutti') { svegliaForzata = true; return; }
      if (id === 'next') { svegliaNext?.(); return; }
      if (id === 'end') {
        if (fase === 'impostazioni') return ctx.end({ podio: false });
        fermo = true; svegliaNext?.(); pulisci();
        const lead = classifica()[0];
        if (lead) ctx.medaglia(lead.id, { emoji: '🗺️', nome: 'Più avanti di tutti', desc: `casella ${pos.get(lead.id)}` });
        ctx.setControls([]); ctx.setQuestion(null); ctx.markPlayers({});
        ctx.end();
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'tira') tira(p);
        else if (fase !== 'mg') return;
        else if (d.a === 'tap' && mgAttuale === 'palloncino' && mgDati?.has(p.id)) mgDati.set(p.id, Math.max(mgDati.get(p.id), Math.min(400, Number(d.n) || 0)));
        else if (d.a === 'scuoti' && mgAttuale === 'corsa' && mgDati?.has(p.id)) mgDati.set(p.id, mgDati.get(p.id) + Math.max(0, Math.min(8, Number(d.v) || 0)));
        else if (d.a === 'rif' && mgAttuale === 'riflessi' && mgDati?.risposte && !mgDati.risposte.has(p.id)) mgDati.risposte.set(p.id, d.ms == null ? null : Math.max(80, Math.min(2500, Math.round(Number(d.ms)))));
        else if (d.a === 'crono' && mgAttuale === 'crono' && mgDati instanceof Map && !mgDati.has(p.id)) mgDati.set(p.id, Math.max(0, Math.min(30000, Math.round(Number(d.ms)))));
        else if (d.a === 'passa' && mgAttuale === 'patata') mgDati?.passa?.(p.id);
      },
      onPlayerJoin(p) { if (fase === 'impostazioni') schermataImpostazioni(); },
      destroy() { fermo = true; svegliaNext?.(); pulisci(); document.body.classList.remove('pt-on'); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    const T = (window.__pt ||= {});
    // ferma quello che girava prima (timer, sensori)
    T.stop?.(); T.stop = null;
    const pulizia = [];
    T.stop = () => pulizia.forEach(f => f());

    // --- sensore di movimento (iPhone vuole il permesso con un tocco) ---
    const chiediMovimento = async () => {
      if (T.movOk !== undefined) return T.movOk;
      try {
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') T.movOk = (await DeviceMotionEvent.requestPermission()) === 'granted';
        else T.movOk = typeof DeviceMotionEvent !== 'undefined';
      } catch (e) { T.movOk = false; }
      return T.movOk;
    };
    const ascoltaScosse = (cb, soglia = 16) => {
      let ultimo = 0;
      const f = e => {
        const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
        const m = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
        const forza = Math.abs(m - 9.8);
        if (forza > soglia - 9.8 && Date.now() - ultimo > 90) { ultimo = Date.now(); cb(forza); }
      };
      addEventListener('devicemotion', f);
      pulizia.push(() => removeEventListener('devicemotion', f));
    };

    if (view === 'dado') {
      root.innerHTML = `<div class="ptp ptp-dado"><p class="ptp-t">🎲 Tocca a te!</p>
        <button class="ptp-dadone"><span>🎲</span></button>
        <h1>Scuoti il telefono<br>o tocca il dado</h1>${d.bonus ? `<p class="ptp-bonus">+${d.bonus} passi bonus dal minigioco 🎉</p>` : ''}</div>`;
      api.vibrate([80, 40, 80]);
      let fatto = false;
      const tira = () => { if (fatto) return; fatto = true; api.vibrate(60); api.sfx.pop(); root.querySelector('.ptp-dadone').classList.add('gira'); api.send({ a: 'tira' }); };
      root.querySelector('.ptp-dadone').onclick = async () => { await chiediMovimento(); tira(); };
      chiediMovimento().then(ok => ok && T.movOk && ascoltaScosse(() => tira(), 20));
    } else if (view === 'tirato') {
      root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-num">${d.v}</div><h1>Hai fatto ${d.v}!</h1>${d.bonus ? `<p>+${d.bonus} bonus = <b>${d.v + d.bonus}</b> passi</p>` : ''}<p>Guarda la tua pedina sulla TV 📺</p></div>`;
    } else if (view === 'mg-intro') {
      root.innerHTML = `<div class="ptp ptp-msg"><p class="ptp-t">Minigioco!</p><div class="ptp-big">${d.e}</div><h1>${esc(d.nome)}</h1><p>${esc(d.regole)}</p>
        ${d.k === 'corsa' ? '<button class="btn big cielo ptp-perm">📱 Attiva il movimento</button>' : ''}<p class="ptp-pronti">Preparati…</p></div>`;
      const b = root.querySelector('.ptp-perm');
      if (b) { if (T.movOk) b.remove(); else b.onclick = async () => { const ok = await chiediMovimento(); b.textContent = ok ? '✅ Movimento attivo' : '👆 Userai i tocchi'; b.disabled = true; }; }
    } else if (view === 'mg-tap') {
      let n = 0, ultimo = -1;
      root.innerHTML = `<div class="ptp ptp-tap"><button class="ptp-pad"><span>${d.e}</span><b>${d.testo}</b><i>0</i></button></div>`;
      const pad = root.querySelector('.ptp-pad'), cnt = pad.querySelector('i');
      pad.addEventListener('pointerdown', e => { e.preventDefault(); n++; cnt.textContent = n; pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); api.vibrate(8); });
      const t = setInterval(() => { if (n !== ultimo) { ultimo = n; api.send({ a: 'tap', n }); } }, 200);
      pulizia.push(() => { clearInterval(t); api.send({ a: 'tap', n }); });
    } else if (view === 'mg-scuoti') {
      let acc = 0;
      root.innerHTML = `<div class="ptp ptp-tap scuoti"><button class="ptp-pad"><span>🏃</span><b>SCUOTI!</b><small>(o tocca a raffica)</small></button></div>`;
      const pad = root.querySelector('.ptp-pad');
      const spinta = v => { acc += v; pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); };
      pad.addEventListener('pointerdown', e => { e.preventDefault(); spinta(0.9); api.vibrate(6); });
      if (T.movOk === undefined && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission !== 'function') T.movOk = true;
      if (T.movOk) ascoltaScosse(f => spinta(Math.min(4, f / 6)), 14);
      const t = setInterval(() => { if (acc > 0) { api.send({ a: 'scuoti', v: acc }); acc = 0; } }, 200);
      pulizia.push(() => clearInterval(t));
    } else if (view === 'mg-riflessi') {
      root.innerHTML = `<div class="ptp ptp-rif rosso"><b>ASPETTA…</b><small>giro ${d.giro}/3</small></div>`;
      const box = root.querySelector('.ptp-rif');
      let verde = 0, fatto = false;
      const t = setTimeout(() => { verde = performance.now(); box.className = 'ptp ptp-rif verde'; box.querySelector('b').textContent = 'TOCCA!'; api.vibrate(40); }, d.ritardo);
      pulizia.push(() => clearTimeout(t));
      box.addEventListener('pointerdown', e => {
        e.preventDefault(); if (fatto) return; fatto = true;
        if (!verde) { clearTimeout(t); box.className = 'ptp ptp-rif fuori'; box.querySelector('b').textContent = 'TROPPO PRESTO! ❌'; api.send({ a: 'rif', ms: null }); return; }
        const ms = Math.round(performance.now() - verde);
        box.className = 'ptp ptp-rif fatto'; box.querySelector('b').textContent = `${ms} ms`; api.send({ a: 'rif', ms });
      });
    } else if (view === 'mg-crono') {
      root.innerHTML = `<div class="ptp ptp-crono"><div class="ptp-cr">0,00</div><button class="btn big corallo ptp-stop">✋ STOP</button><p>Fermalo a 7,00!</p></div>`;
      const cr = root.querySelector('.ptp-cr'), t0 = performance.now();
      let fatto = false;
      const t = setInterval(() => { const s = (performance.now() - t0) / 1000; cr.textContent = s < 3 ? s.toFixed(2).replace('.', ',') : '?,??'; cr.classList.toggle('nascosto', s >= 3); }, 30);
      pulizia.push(() => clearInterval(t));
      root.querySelector('.ptp-stop').onclick = () => {
        if (fatto) return; fatto = true; clearInterval(t);
        const ms = Math.round(performance.now() - t0);
        cr.classList.remove('nascosto'); cr.textContent = (ms / 1000).toFixed(2).replace('.', ',');
        cr.classList.add(Math.abs(ms - 7000) < 150 ? 'top' : 'ok');
        api.vibrate(50); api.send({ a: 'crono', ms });
      };
    } else if (view === 'mg-patata') {
      if (d.mia) {
        root.innerHTML = `<div class="ptp ptp-tap patata"><button class="ptp-pad"><span>💣</span><b>PASSALA!</b></button></div>`;
        api.vibrate([100, 50, 100, 50, 100]);
        const pad = root.querySelector('.ptp-pad');
        pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.disabled = true; api.send({ a: 'passa' }); });
      } else root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-big">😅</div><h1>Non ce l'hai tu</h1><p>Speriamo che non torni da te…</p></div>`;
    } else if (view === 'mg-stop') {
      if (d.boom) { root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-big">💥</div><h1>BOOM!</h1><p>La bomba è esplosa in mano a te 😭</p></div>`; api.vibrate([400, 100, 400]); }
      else root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-big">⏱️</div><h1>Stop!</h1><p>Guarda i risultati sulla TV 📺</p></div>`;
    } else if (view === 'mg-fine') {
      root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-big">${['🥇', '🥈', '🥉'][d.pos - 1] || '🙂'}</div><h1>${d.pos}° posto</h1><p>${esc(d.testo)}</p>${d.bonus ? `<p class="ptp-bonus">+${d.bonus} passi bonus per il dado!</p>` : ''}</div>`;
    }
  },
};
