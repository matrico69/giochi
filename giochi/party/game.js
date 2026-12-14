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
  buca: { nome: 'Pallina in buca', e: '🎯', regole: 'Inclina il telefono (o trascina col dito) per mandare la pallina nella buca. 3 buche: vince il più veloce!', durata: 30 },
  frittata: { nome: 'Gira la frittata', e: '🍳', regole: 'La lancetta va avanti e indietro: tocca quando è nel verde per girare la frittata perfetta. 5 lanci!', durata: 25 },
  pesca: { nome: 'Pesca', e: '🎣', regole: 'Aspetta che il pesce abbocchi ❗ e tira subito! Se tiri prima, scappa. Attenti alle finte… 3 lanci.', durata: 35 },
  fermo: { nome: 'Tienilo fermo', e: '🧘', regole: 'Tieni il dito sul telefono e non muoverlo per 10 secondi! Vince il più immobile.', durata: 12 },
  conta: { nome: 'Conta veloce', e: '🔢', regole: 'Sulla TV passano un sacco di cose: conta solo quelle giuste! Poi scrivi il numero sul telefono.', durata: 0 },
  colori: { nome: 'Colore giusto', e: '🎨', regole: 'Tocca il COLORE con cui è scritta la parola, non quello che dice! 20 secondi.', durata: 20 },
  porte: { nome: 'Le tre porte', e: '🚪', regole: 'Scegli una porta: dietro una c\'è il coccodrillo 🐊! Chi resta per ultimo vince.', durata: 0 },
  numero: { nome: 'Numero unico', e: '🎰', regole: 'Scegli un numero da 1 a 10: vince il più ALTO che nessun altro ha scelto. 3 giri!', durata: 0 },
  fune: { nome: 'Tiro alla fune', e: '🪢', regole: 'Due squadre: scuotete il telefono (o toccate a raffica) per tirare la corda dalla vostra parte!', durata: 15 },
  gara: { nome: 'Corsa delle scommesse', e: '🏇', regole: 'Punta i tuoi 10 💰 su chi vincerà la corsa! Durante la gara usa i gettoni rimasti: 🚀 boost al tuo corridore (2 💰) o 🍌 buccia di banana al primo (3 💰). Chi vince paga ×3: conta chi finisce con più gettoni!', durata: 0 },
  memoria: { nome: 'Memoria lampo', e: '🧠', regole: 'Sulla TV compare una griglia di 9 cose per pochi secondi: ricordati dove sono! Poi tocca sul telefono la casella giusta. 3 giri, conta anche la velocità.', durata: 0 },
  intruso: { nome: "Trova l'intruso", e: '🔍', regole: 'Sul telefono c\'è una griglia di faccine tutte uguali… tranne una! Toccala più veloce che puoi. 5 griglie: se sbagli resti bloccato un secondo.', durata: 30 },
  calcolo: { nome: 'Calcolo lampo', e: '➕', regole: 'Conti facili facili sul telefono: tocca il risultato giusto! 20 secondi, ogni errore toglie un punto.', durata: 20 },
  gregge: { nome: 'Pensa come il gregge', e: '🐑', regole: 'Una domanda, tante risposte: NON c\'è quella giusta! Fai punto se scegli quello che sceglie la maggioranza. 3 domande.', durata: 0 },
  incassa: { nome: 'Incassa o boom', e: '💰', regole: 'Il bottino sale sempre più in fretta… ma prima o poi la cassaforte esplode! Tocca INCASSA per tenerti quello che c\'è. Chi aspetta troppo prende zero. 3 giri.', durata: 0 },
  simon: { nome: 'Sequenza a colori', e: '🧠', regole: 'Guarda la sequenza di colori sulla TV e rifalla sul telefono. Ogni giro è più lunga: chi sbaglia è fuori!', durata: 0 },
};
const MOVIMENTO = ['corsa', 'fune', 'buca', 'fermo', 'pesca', 'frittata'];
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
    const { esc, sfx, renderBust, renderAvatar } = ctx;
    const conTel = p => p && !p.local && p.connected !== false;
    const P = id => ctx.player(id);

    let lunghezza = 40;
    let modo = 'tabellone';   // 'tabellone' | 'minigiochi' (solo minigiochi, punti in classifica)
    let nRound = 8;           // quanti minigiochi in modalità 'minigiochi' (0 = senza fine)
    let attivi = new Set(Object.keys(MINIGIOCHI));
    let fase = 'impostazioni';
    let caselle = [], pos = new Map(), giocanti = [], giro = 0, bonus = new Map();
    let mgCoda = [], mgAttuale = null, mgDati = null;
    let svegliaNext = null, tOut = null, tInt = null, fermo = false;
    const vinteMg = new Map();

    // ---------- attese che si possono saltare con Avanti ----------
    class Stop extends Error {}
    const vivo = () => { if (!ctx.alive || fermo) throw new Stop(); };
    // ---------- orologio che si ferma con la Pausa ----------
    // prima la pausa copriva la TV ma la partita andava avanti sotto (attese e cronometri con Date.now)
    let inPausa = false, pausaDa = 0, pausaTot = 0;
    const orologio = () => (inPausa ? pausaDa : Date.now()) - pausaTot;
    const pausa = on => {
      if (on === inPausa) return;
      if (on) { inPausa = true; pausaDa = Date.now(); }
      else { pausaTot += Date.now() - pausaDa; inPausa = false; }
    };
    const attendi = ms => new Promise(ok => {
      const fineA = orologio() + ms; let t;
      const controlla = () => { const resta = fineA - orologio(); if (resta <= 0 && !inPausa) ok(); else t = setTimeout(controlla, inPausa ? 200 : resta); };
      t = setTimeout(controlla, ms);
      svegliaNext = () => { clearTimeout(t); ok(); };
    }).then(() => { svegliaNext = null; vivo(); });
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
        <p class="pt-sub">${modo === 'tabellone' ? 'Ogni giro un minigioco, poi tutti tirano il dado scuotendo il telefono.<br>Chi arriva per primo al traguardo vince!' : 'Solo minigiochi, uno dopo l\'altro: 🥇 +3, 🥈 +2, 🥉 +1 punti in classifica.<br>Alla fine vince chi ha più punti!'}</p>
        <div class="pt-row">
          <div class="pt-box"><h3>Modalità</h3><div class="pt-seg"><button class="${modo === 'tabellone' ? 'on' : ''}" data-modo="tabellone">🗺️ Tabellone</button><button class="${modo === 'minigiochi' ? 'on' : ''}" data-modo="minigiochi">🎮 Solo minigiochi</button></div></div>
          ${modo === 'tabellone'
            ? `<div class="pt-box"><h3>Percorso</h3><div class="pt-seg">${[[30, '🏃 Corto'], [40, '🚶 Medio'], [55, '🐢 Lungo']].map(([k, l]) => `<button class="${lunghezza === k ? 'on' : ''}" data-l="${k}">${l} (${k})</button>`).join('')}</div></div>`
            : `<div class="pt-box"><h3>Quanti minigiochi</h3><div class="pt-seg">${[5, 8, 12, 0].map(k => `<button class="${nRound === k ? 'on' : ''}" data-n="${k}">${k || '∞ senza fine'}</button>`).join('')}</div></div>`}
        </div>
        <div class="pt-box"><h3>Minigiochi</h3><div class="pt-seg">${Object.entries(MINIGIOCHI).map(([k, m]) => `<button class="${attivi.has(k) ? 'on' : ''}" data-m="${k}">${m.e} ${esc(m.nome)}</button>`).join('')}</div></div>
        ${modo !== 'tabellone' ? '' : `<div class="pt-legenda">${Object.entries(CASELLE).filter(([k]) => k !== 'normale').map(([, c]) => `<span style="--c:${c.col}"><b>${c.e}</b>${c.nome}</span>`).join('')}</div>`}
        ${n < 2 ? `<p class="pt-warn">Servono almeno 2 giocatori col telefono (ora ${n})</p>` : ''}
        <button class="btn big menta" data-a="via">▶ Si parte!</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-l]').forEach(b => b.onclick = () => azione('l:' + b.dataset.l));
      S.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => azione('modo:' + b.dataset.modo));
      S.querySelectorAll('[data-n]').forEach(b => b.onclick = () => azione('n:' + b.dataset.n));
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Si parte!', icon: '▶️', style: 'lilla' },
        { id: 'modo:' + (modo === 'tabellone' ? 'minigiochi' : 'tabellone'), label: modo === 'tabellone' ? 'Modalità: tabellone' : 'Modalità: solo minigiochi', icon: modo === 'tabellone' ? '🗺️' : '🎮', style: 'panna' },
        modo === 'tabellone'
          ? { id: 'l:' + ({ 30: 40, 40: 55, 55: 30 }[lunghezza]), label: `Percorso: ${lunghezza} caselle`, icon: '🗺️', style: 'panna' }
          : { id: 'n:' + ({ 5: 8, 8: 12, 12: 0, 0: 5 }[nRound]), label: `Minigiochi: ${nRound || '∞'}`, icon: '🔢', style: 'panna' },
        ...Object.entries(MINIGIOCHI).map(([k, m]) => ({ id: 'm:' + k, label: m.nome, icon: attivi.has(k) ? '✅' : '⬜', style: 'panna' })),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: 'Caciara Party', text: modo === 'tabellone' ? 'Si prepara il tabellone… 🎲' : 'Si preparano i minigiochi… 🎮', emoji: '🎲' });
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
        ${giocanti.map(p => `<div class="pt-pedina" data-id="${p.id}"><div class="intero">${renderAvatar(p.avatar, { size: 128 })}</div><div class="busto">${renderBust(p.avatar, { size: 46 })}</div></div>`).join('')}
      </div>`;
      piazzaPedine(false);
    }
    function piazzaPedine(anim = true) {
      const per = {};
      for (const p of giocanti) { const k = pos.get(p.id) || 0; (per[k] ||= []).push(p.id); }
      // fino a 2 sulla stessa casella: personaggi interi, in piedi sulla casella, uno accanto all'altro;
      // da 3 in su: si torna ai mezzi busti, a ventaglio sopra la casella (prima si accavallavano)
      for (const [k, ids] of Object.entries(per)) ids.forEach((id, j) => {
        const el = ctx.stage.querySelector(`.pt-pedina[data-id="${id}"]`); if (!el) return;
        const [x, y] = XY[Math.min(Number(k), XY.length - 1)];
        const m = ids.length, folla = m > 2;
        el.classList.toggle('folla', folla);
        el.style.transition = anim ? '' : 'none';
        if (!folla) {
          // 1 o 2: interi, affiancati e centrati sulla casella
          el.style.left = `${x + (j - (m - 1) / 2) * 42}px`;
          el.style.top = `${y + 18}px`;
          el.style.zIndex = 10 + Math.round(y / 10);
          return;
        }
        // 3 o più: busti in file ordinate SOPRA la casella (come i personaggi interi), così la casella resta visibile
        // e non si coprono le caselle vicine. Fino a 4 per fila; le file piene in basso, l'ultima (incompleta) in cima e centrata.
        const perFila = m <= 4 ? m : m <= 8 ? Math.ceil(m / 2) : 4;
        const DX = 52, DY = 50;
        const fila = Math.floor(j / perFila), posto = j % perFila;
        const inFila = Math.min(perFila, m - fila * perFila);
        const larg = (perFila - 1) * DX / 2 + 28;
        const cx = Math.max(larg, Math.min(1600 - larg, x));
        el.style.left = `${cx + (posto - (inFila - 1) / 2) * DX}px`;
        el.style.top = `${y - 26 - fila * DY}px`;
        el.style.zIndex = 10 + Math.round(y / 10) + (9 - fila);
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
      let errori = 0;
      try {
        disegnaTabellone(`<h2>🎲 Caciara Party</h2><p>Arriva per primo al 🏆!</p>`);
        sfx.fanfare();
        for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Si parte! 🎲', text: 'Guarda il tabellone sulla TV', emoji: '🎲' });
        await attendi(3500);
        while (true) {
          giro++;
          // nuovi arrivati
          for (const p of ctx.players().filter(conTel)) if (!pos.has(p.id)) { giocanti.push(p); pos.set(p.id, 0); }
          giocanti = giocanti.filter(p => P(p.id));
          try {
            await minigioco();
            const vincitore = await dadi();
            if (vincitore) return finePartita(vincitore);
            errori = 0;
          } catch (e) {
            if (e instanceof Stop || ++errori > 3) throw e;
            console.error('giro', giro, e);
            fase = 'partita'; ritiro = null; ctx.markPlayers({});
            await attendi(1000);
          }
        }
      } catch (e) { if (!(e instanceof Stop)) console.error(e); }
    }

    // ======================================================
    //  SOLO MINIGIOCHI: niente tabellone, i piazzamenti danno punti
    // ======================================================
    const perPunti = () => [...giocanti].sort((a, b) => (P(b.id)?.score || 0) - (P(a.id)?.score || 0));
    async function partitaMinigiochi() {
      giocanti = ctx.players().filter(conTel);
      giro = 0; mgCoda = []; bonus = new Map();
      try {
        while (!nRound || giro < nRound) {
          giro++;
          for (const p of ctx.players().filter(conTel)) if (!giocanti.some(q => q.id === p.id)) giocanti.push(p);
          giocanti = giocanti.filter(p => P(p.id));
          await minigioco();
          if (!nRound || giro < nRound) await classificaMinigiochi();
        }
        await fineMinigiochi();
      } catch (e) { if (!(e instanceof Stop)) console.error(e); }
    }
    async function classificaMinigiochi() {
      fase = 'mg-classifica';
      const righe = perPunti(), max = Math.max(1, ...righe.map(p => P(p.id)?.score || 0));
      const pt = p => P(p.id)?.score || 0, posto = righe.map((p, i) => righe.findIndex(q => pt(q) === pt(p)) + 1);
      ctx.stage.innerHTML = `<div class="pt"><div class="pt-ris pt-mcl">
        <h1>⭐ Classifica dopo ${giro} ${giro === 1 ? 'minigioco' : 'minigiochi'}</h1>
        <div class="pt-rl">${righe.map((p, i) => `<div class="pt-rr" style="animation-delay:${i * .08}s"><b class="pos">${posto[i]}°</b>${renderBust(p.avatar, { size: 56 })}<span class="n">${esc(p.name)}</span>
          <span class="pt-bar"><i style="width:${(P(p.id)?.score || 0) / max * 100}%;background:${colore(p)}"></i></span><span class="v">${P(p.id)?.score || 0} ⭐</span></div>`).join('')}</div>
        <p class="pt-prox">${nRound ? `Ne mancano ${nRound - giro}` : 'Si continua finché volete'} · Avanti per il prossimo</p>
      </div></div>`;
      righe.forEach((p, i) => ctx.phoneWait(p.id, { title: `${posto[i]}° in classifica`, text: `${P(p.id)?.score || 0} punti · arriva un altro minigioco!`, emoji: '⭐' }));
      aggiornaGM();
      await attendi(6500);
    }
    async function fineMinigiochi() {
      fase = 'fine'; pulisci();
      const best = Math.max(0, ...vinteMg.values());
      if (best > 0) for (const [id, n] of vinteMg) if (n === best) ctx.medaglia(id, { emoji: '🎮', nome: 'Re dei minigiochi', desc: `${n} vinti` });
      ctx.setControls([]);
      ctx.end();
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
      const t0 = orologio();
      while (tiri.size < giocanti.filter(p => conTel(P(p.id))).length && orologio() - t0 < 20000) {
        await attendi(300).catch(e => { throw e; });
        if (svegliaForzata) { svegliaForzata = false; break; }
      }
      for (const p of giocanti) if (!tiri.has(p.id)) tira(p, true);
      await attendi(ROTOLA + 1300);   // aspetta che anche l'ultimo dado si fermi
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
    // il dado "rotola" per ROTOLA ms (facce a caso) prima di fermarsi: più suspense
    const ROTOLA = 2800;
    function rotolaDado(f, v, fine) {
      if (!f) { fine && fine(); return; }
      f.classList.add('rotola');
      let n = 0;
      const giro = setInterval(() => { if (!ctx.alive) return clearInterval(giro); f.textContent = caso(1, 6); if (++n % 3 === 0) sfx.tick?.(); }, 110);
      setTimeout(() => { clearInterval(giro); f.classList.remove('rotola'); f.textContent = v; f.classList.add('fermo'); sfx.pop(); fine && fine(); }, ROTOLA);
    }
    function tira(p, auto = false) {
      // "Tira ancora!": tiro singolo di chi è sulla casella
      if (fase === 'ancora') {
        if (!ritiro || ritiro.id !== p.id || ritiro.v != null) return;
        ritiro.v = caso(1, 6);
        const v = ritiro.v;
        rotolaDado(ctx.stage.querySelector('.pt-ritiro .f'), v, () => { ritiro.fermo = true; if (!auto) ctx.sendTo(p.id, 'tirato', { v, bonus: 0 }); });
        if (auto) ctx.phoneWait(p.id, { title: 'Tiro automatico', text: 'Guarda il tabellone 📺', emoji: '🎲' });
        return;
      }
      if (fase !== 'dadi' || tiri.has(p.id)) return;
      const v = caso(1, 6);
      tiri.set(p.id, v);
      const el = ctx.stage.querySelector(`.pt-d[data-id="${p.id}"]`);
      if (el) el.classList.add('fatto');
      rotolaDado(el?.querySelector('.f'), v, () => {
        if (!auto) ctx.sendTo(p.id, 'tirato', { v, bonus: bonus.get(p.id) || 0 });
      });
      if (auto) ctx.phoneWait(p.id, { title: 'Tiro automatico', text: 'Guarda il tabellone 📺', emoji: '🎲' });
      aggiornaGM();
    }
    // casella "Tira ancora!": il giocatore ritira davvero dal telefono (15 s, poi tira il computer)
    let ritiro = null;
    async function ritira(p) {
      const prima = fase;
      fase = 'ancora'; ritiro = { id: p.id, v: null, fermo: false };
      ctx.stage.querySelector('.pt-board').insertAdjacentHTML('beforeend', `<div class="pt-dadi pt-ritiro"><div class="pt-d" data-id="${p.id}">${renderBust(p.avatar, { size: 70 })}<span class="f">🎲</span><b class="pt-ritiro-t">${esc(p.name)}, tira ancora!</b></div></div>`);
      if (conTel(P(p.id))) ctx.sendTo(p.id, 'dado', { bonus: 0, ancora: true });
      aggiornaGM();
      const t0 = orologio();
      while (ritiro.v == null && conTel(P(p.id)) && orologio() - t0 < 15000) {
        await attendi(250);
        if (svegliaForzata) { svegliaForzata = false; break; }
      }
      if (ritiro.v == null) tira(p, true);
      while (!ritiro.fermo) await attendi(150);
      await attendi(900);
      ctx.stage.querySelector('.pt-ritiro')?.remove();
      const v = ritiro.v;
      ritiro = null; fase = prima;
      aggiornaGM();
      return v;
    }
    async function effetto(p) {
      const t = caselle[pos.get(p.id)], c = CASELLE[t];
      if (t === 'normale') return;
      testa(`<div class="pt-evento" style="--c:${c.col}"><span>${c.e}</span><b>${esc(p.name)}: ${c.nome}</b></div>`);
      await attendi(1100);
      if (t === 'avanti') { sfx.correct(); await muovi(p, 3); }
      else if (t === 'indietro') { sfx.wrong(); ctx.emote(p.id, 'triste', 1500); await muovi(p, -3); }
      else if (t === 'ancora') { const v = await ritira(p); testa(`<div class="pt-evento" style="--c:${c.col}"><span>🎲</span><b>${esc(p.name)} tira ancora: ${FACCE[v]} ${v}!</b></div>`); await attendi(900); await muovi(p, v); }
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
      try { await attendi(7000); } catch (e) { return; }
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
        <p class="pt-giro">${modo === 'tabellone' ? `Giro ${giro} · minigioco` : `Minigioco ${giro}${nRound ? ` di ${nRound}` : ''}`}</p>
        <div class="pt-mge">${m.e}</div><h1>${esc(m.nome)}</h1><p class="pt-regole">${esc(m.regole)}</p>
        <div class="pt-premi">${BONUS.map((b, i) => `<span>${['🥇', '🥈', '🥉'][i]} +${b} ${modo === 'tabellone' ? 'passi' : 'punti'}</span>`).join('')}</div>
      </div></div>`;
      sfx.whoosh();
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-intro', { k, nome: m.nome, e: m.e, regole: m.regole });
      aggiornaGM();
      await attendi(8000);
      await conto();
      fase = 'mg';
      let risultati;
      try {
      if (k === 'palloncino') risultati = await mgPalloncino();
      else if (k === 'riflessi') risultati = await mgRiflessi();
      else if (k === 'corsa') risultati = await mgCorsa();
      else if (k === 'crono') risultati = await mgCrono();
      else if (k === 'patata') risultati = await mgPatata();
      else if (k === 'buca') risultati = await mgBuca();
      else if (k === 'frittata') risultati = await mgFrittata();
      else if (k === 'pesca') risultati = await mgPesca();
      else if (k === 'fermo') risultati = await mgFermo();
      else if (k === 'conta') risultati = await mgConta();
      else if (k === 'colori') risultati = await mgColori();
      else if (k === 'porte') risultati = await mgPorte();
      else if (k === 'numero') risultati = await mgNumero();
      else if (k === 'fune') risultati = await mgFune();
      else if (k === 'gara') risultati = await mgGara();
      else if (k === 'memoria') risultati = await mgMemoria();
      else if (k === 'intruso') risultati = await mgIntruso();
      else if (k === 'calcolo') risultati = await mgCalcolo();
      else if (k === 'gregge') risultati = await mgGregge();
      else if (k === 'incassa') risultati = await mgIncassa();
      else risultati = await mgSimon();
      } catch (e) {
        // un errore in un minigioco non deve bloccare tutta la partita: si salta e si va avanti
        if (e instanceof Stop) throw e;
        console.error('minigioco', k, e);
        for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
        risultati = null;
      }
      // tiene solo chi c'è ancora (se qualcuno è uscito durante il minigioco)
      risultati = (risultati || giocanti.map(p => ({ id: p.id, v: 0, testo: '—', zero: true }))).filter(r => P(r.id));
      await mostraRisultati(m, risultati);
    }
    async function conto() {
      for (const n of [3, 2, 1]) {
        ctx.stage.querySelector('.pt')?.insertAdjacentHTML('beforeend', `<div class="pt-conto"><b>${n}</b></div>`);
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
      if (modo === 'minigiochi') for (const [id, b] of bonus) ctx.addPoints(id, b);
      const primi = ris.filter(r => r.rango === 0 && !r.zero);
      primi.forEach(r => { vinteMg.set(r.id, (vinteMg.get(r.id) || 0) + 1); ctx.emote(r.id, 'esulta', 2500); });
      sfx.fanfare(); ctx.confetti({ count: 60 });
      ctx.stage.innerHTML = `<div class="pt"><div class="pt-ris">
        <h1>${m.e} ${esc(m.nome)}: risultati</h1>
        <div class="pt-rl">${ris.map((r, i) => { const p = P(r.id); return p ? `<div class="pt-rr ${r.rango === 0 && !r.zero ? 'oro' : ''}" style="animation-delay:${i * .12}s">
          <b class="pos">${r.rango + 1}°</b>${renderBust(p.avatar, { size: 64, emote: r.rango === 0 ? 'esulta' : undefined })}<span class="n">${esc(p.name)}</span>
          <span class="v">${esc(r.testo)}</span><span class="b ${bonus.get(r.id) ? '' : 'vuoto'}">${bonus.get(r.id) ? `+${bonus.get(r.id)} ${modo === 'tabellone' ? '👣' : '⭐'}` : '—'}</span></div>` : ''; }).join('')}</div>
      </div></div>`;
      for (const r of ris) ctx.sendTo(r.id, 'mg-fine', { pos: r.rango + 1, testo: r.testo, bonus: bonus.get(r.id) || 0, punti: modo === 'minigiochi' });
      aggiornaGM();
      await attendi(7000);
    }
    function vistaMg(titolo, corpo) {
      ctx.stage.innerHTML = `<div class="pt"><div class="pt-mg"><div class="pt-mgt">${titolo}</div>${corpo}</div></div>`;
    }
    const tempoBar = () => '<div class="pt-tempo"><i></i></div>';
    async function conTempo(sec, ogni) {
      const t0 = orologio(), bar = () => ctx.stage.querySelector('.pt-tempo i');
      while (orologio() - t0 < sec * 1000) {
        const r = 1 - (orologio() - t0) / (sec * 1000);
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
      const t0 = orologio();
      await conTempo(MINIGIOCHI.corsa.durata, () => {
        for (const [id, v] of mgDati) {
          const el = ctx.stage.querySelector(`.pt-corsia[data-id="${id}"] .pt-corridore`); if (!el) continue;
          // a 100% il corridore finisce SOPRA la bandierina (prima si fermava prima)
          const r = Math.min(1, v / 100); el.style.left = `calc(80px + (100% - 80px - 64px) * ${r})`; el.classList.toggle('arrivato', r >= 1);
          if (r >= 1 && !arrivo.has(id)) { arrivo.set(id, orologio() - t0); sfx.correct(); }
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
        const t0 = orologio();
        while (risposte.size < giocanti.length && orologio() - t0 < 2500) {
          for (const [id, ms] of risposte) { const b = ctx.stage.querySelector(`.pt-p[data-id="${id}"] b`); if (b && !b.textContent) b.textContent = ms == null ? '❌ presto!' : `${ms} ms`; }
          await attendi(100);
        }
        for (const p of giocanti) { const ms = risposte.get(p.id); const d = mgDati.get(p.id); d.tot += ms == null ? 1000 : Math.min(1000, ms); d.giri.push(ms); }
        for (const p of giocanti) { const b = ctx.stage.querySelector(`.pt-p[data-id="${p.id}"] b`); if (!b) continue; const ms = risposte.get(p.id); b.textContent = !risposte.has(p.id) ? '😴' : ms == null ? '❌ presto!' : `${ms} ms`; }
        await attendi(1500);
      }
      return [...mgDati].filter(([k]) => k !== 'risposte').sort((a, b) => a[1].tot - b[1].tot).map(([id, d]) => {
        const buoni = d.giri.filter(x => typeof x === 'number');
        const testo = buoni.length ? `${Math.round(d.tot / 3)} ms di media` : d.giri.every(x => x === undefined) ? 'non ha toccato 😴' : 'sempre troppo presto';
        return { id, v: d.tot, testo, zero: !buoni.length };
      });
    }
    // ---------- ⏱️ ferma a 7 secondi ----------
    async function mgCrono() {
      mgDati = new Map();
      vistaMg('⏱️ Ferma a 7,00 secondi!', `<div class="pt-crono">7,00</div><div class="pt-chi">${giocanti.map(p => `<div class="pt-p" data-id="${p.id}">${renderBust(p.avatar, { size: 56 })}<span>${esc(p.name)}</span><b>⏳</b></div>`).join('')}</div>`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-crono', {});
      const t0 = orologio();
      while (mgDati.size < giocanti.length && orologio() - t0 < 15000) {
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
      let chi = giocanti[Math.floor(Math.random() * giocanti.length)].id, dal = orologio();
      const durata = caso(12000, 22000), t0 = orologio();
      const disegna = () => vistaMg('💣 Passa la bomba!', `<div class="pt-patata">${giocanti.map(p => `<div class="pt-p ${p.id === chi ? 'bomba' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 80, emote: p.id === chi ? 'sorpreso' : undefined })}<span>${esc(p.name)}</span>${p.id === chi ? '<i>💣</i>' : ''}</div>`).join('')}</div>`);
      const invia = () => { for (const p of giocanti) ctx.sendTo(p.id, 'mg-patata', { mia: p.id === chi }); };
      mgDati = { passa: id => {
        if (id !== chi || orologio() - dal < 250) return;
        tenuta.set(chi, tenuta.get(chi) + orologio() - dal);
        const altri = giocanti.filter(p => p.id !== chi);
        chi = altri[Math.floor(Math.random() * altri.length)].id; dal = orologio();
        sfx.whoosh(); disegna(); invia();
      } };
      disegna(); invia();
      while (orologio() - t0 < durata) {
        const r = (orologio() - t0) / durata;
        if (Math.random() < .2 + r * .6) sfx.tick();
        await attendi(Math.max(120, 450 - r * 330));
      }
      tenuta.set(chi, tenuta.get(chi) + orologio() - dal);
      const perde = chi;
      sfx.buzzer(); ctx.emote(perde, 'triste', 3000);
      ctx.stage.querySelector('.pt-mg')?.insertAdjacentHTML('beforeend', `<div class="pt-boom">💥<b>BOOM! ${esc(P(perde)?.name || '')}</b></div>`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', { boom: p.id === perde });
      mgDati = null;
      await attendi(3000);
      return giocanti.map(p => ({ id: p.id, ms: tenuta.get(p.id), perso: p.id === perde }))
        .sort((a, b) => (a.perso - b.perso) || (a.ms - b.ms))
        .map(r => ({ id: r.id, v: r.perso ? 1e9 : r.ms, testo: r.perso ? '💥 esploso!' : `bomba in mano ${(r.ms / 1000).toFixed(1).replace('.', ',')} s`, zero: r.perso }));
    }

    // ---------- vista generica "chi ha finito" con un valore per giocatore ----------
    const righePunti = (testo = '') => `<div class="pt-chi">${giocanti.map(p => `<div class="pt-p" data-id="${p.id}">${renderBust(p.avatar, { size: 56 })}<span>${esc(p.name)}</span><b>${testo}</b></div>`).join('')}</div>`;
    const scrivi = (id, t, ok) => { const el = ctx.stage.querySelector(`.pt-p[data-id="${id}"]`); if (!el) return; el.querySelector('b').textContent = t; if (ok !== undefined) el.classList.toggle('ok', ok); };
    async function aspettaTutti(dati, max, fine = x => x?.fine) {
      const t0 = orologio(), bar = () => ctx.stage.querySelector('.pt-tempo i');
      while (orologio() - t0 < max * 1000 && !giocanti.every(p => fine(dati.get(p.id)))) {
        const b = bar(); if (b) b.style.width = (100 - (orologio() - t0) / (max * 10)) + '%';
        await attendi(150);
      }
    }
    // ---------- 🎯 pallina in buca ----------
    async function mgBuca() {
      mgDati = new Map();
      vistaMg('🎯 Pallina in buca!', `${tempoBar()}${righePunti('⚪⚪⚪')}`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-buca', { buche: 3 });
      mgDati.agg = (id, d) => { mgDati.set(id, d); scrivi(id, '🟢'.repeat(d.n) + '⚪'.repeat(3 - d.n), d.n >= 3); if (d.n) sfx.pop(); };
      await aspettaTutti(mgDati, MINIGIOCHI.buca.durata, x => x?.n >= 3);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(600);
      return giocanti.map(p => ({ id: p.id, d: mgDati.get(p.id) || { n: 0, ms: 0 } })).sort((a, b) => (b.d.n - a.d.n) || (a.d.ms - b.d.ms))
        .map(r => ({ id: r.id, v: -(r.d.n * 1e6 - (r.d.ms || 0)), testo: r.d.n >= 3 ? `3 buche in ${(r.d.ms / 1000).toFixed(1).replace('.', ',')} s` : `${r.d.n} ${r.d.n === 1 ? 'buca' : 'buche'}`, zero: !r.d.n }));
    }
    // ---------- 🍳 frittata ----------
    async function mgFrittata() {
      mgDati = new Map();
      vistaMg('🍳 Gira la frittata!', `${tempoBar()}${righePunti('🍳 0/5')}`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-frittata', { lanci: 5 });
      mgDati.agg = (id, d) => { mgDati.set(id, d); scrivi(id, `🍳 ${d.fatti}/5 · ${d.punti}`, d.fatti >= 5); sfx.pop(); };
      await aspettaTutti(mgDati, MINIGIOCHI.frittata.durata, x => x?.fatti >= 5);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(600);
      return giocanti.map(p => ({ id: p.id, d: mgDati.get(p.id) || { punti: 0, fatti: 0 } })).sort((a, b) => b.d.punti - a.d.punti)
        .map(r => ({ id: r.id, v: -r.d.punti, testo: `${r.d.punti} punti di bontà`, zero: !r.d.punti }));
    }
    // ---------- 🎣 pesca ----------
    async function mgPesca() {
      mgDati = new Map();
      vistaMg('🎣 Pesca!', `${tempoBar()}<div class="pt-lago">🌊</div>${righePunti('🐟 0')}`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-pesca', { lanci: 3 });
      mgDati.agg = (id, d) => { const prima = mgDati.get(id)?.pesci || 0; mgDati.set(id, d); scrivi(id, `🐟 ${d.pesci}`, d.fine); if (d.pesci > prima) sfx.correct(); };
      await aspettaTutti(mgDati, MINIGIOCHI.pesca.durata);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(600);
      return giocanti.map(p => ({ id: p.id, d: mgDati.get(p.id) || { pesci: 0, ms: 0 } })).sort((a, b) => (b.d.pesci - a.d.pesci) || (a.d.ms - b.d.ms))
        .map(r => ({ id: r.id, v: -(r.d.pesci * 1e6 - r.d.ms), testo: `${r.d.pesci} ${r.d.pesci === 1 ? 'pesce' : 'pesci'}${r.d.pesci ? ` · ${Math.round(r.d.ms / r.d.pesci)} ms` : ''}`, zero: !r.d.pesci }));
    }
    // ---------- 🧘 tienilo fermo ----------
    async function mgFermo() {
      mgDati = new Map();
      vistaMg('🧘 Shhh… immobili!', `${tempoBar()}${righePunti('🧘')}`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-fermo', { sec: 10 });
      mgDati.agg = (id, d) => { mgDati.set(id, d); scrivi(id, d.fine ? `✅ ${d.v}` : d.v > 40 ? '😵' : d.v > 15 ? '😬' : '🧘', d.fine); };
      await aspettaTutti(mgDati, MINIGIOCHI.fermo.durata + 2);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(600);
      return giocanti.map(p => ({ id: p.id, d: mgDati.get(p.id) })).sort((a, b) => (a.d?.v ?? 1e9) - (b.d?.v ?? 1e9))
        .map(r => ({ id: r.id, v: r.d?.v ?? 1e9, testo: r.d ? `${r.d.v} di tremarella` : 'non ha giocato', zero: !r.d }));
    }
    // ---------- 🔢 conta veloce ----------
    async function mgConta() {
      const temi = [['🐑', ['🐐', '🐄', '🐖']], ['🍕', ['🍔', '🌭', '🥪']], ['🦆', ['🐔', '🐤', '🦢']], ['⚽', ['🏀', '🏐', '🎾']], ['🍌', ['🍋', '🌽', '🧀']], ['👻', ['💀', '👽', '🤖']]];
      const [giusto, falsi] = temi[Math.floor(Math.random() * temi.length)];
      const n = caso(7, 16), m = caso(6, 14);
      const cose = shuffle([...Array(n).fill(giusto), ...Array(m).fill(0).map(() => falsi[Math.floor(Math.random() * falsi.length)])]);
      vistaMg(`🔢 Quanti ${giusto} vedi?`, `<div class="pt-conta-area">${cose.map((e, i) => `<span style="left:${caso(3, 92)}%;top:${caso(5, 85)}%;animation-delay:${(i * 6 / cose.length).toFixed(2)}s">${e}</span>`).join('')}</div>`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-attesa', { e: '👀', t: `Conta i ${giusto} sulla TV!` });
      await attendi(7500);
      mgDati = new Map();
      vistaMg(`🔢 Quanti ${giusto} erano?`, `${tempoBar()}${righePunti('⏳')}`);
      const t0 = orologio();
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-conta', { e: giusto });
      mgDati.agg = (id, d) => { if (!mgDati.has(id)) { mgDati.set(id, { n: d.n, ms: orologio() - t0, fine: true }); scrivi(id, '✅', true); } };
      await aspettaTutti(mgDati, 12);
      for (const p of giocanti) { ctx.sendTo(p.id, 'mg-stop', {}); const d = mgDati.get(p.id); scrivi(p.id, d ? String(d.n) : '—'); }
      ctx.stage.querySelector('.pt-mgt').innerHTML = `🔢 Erano <b class="pt-giusto">${n} ${giusto}</b>!`;
      sfx.fanfare();
      await attendi(3500);
      return giocanti.map(p => ({ id: p.id, d: mgDati.get(p.id) })).sort((a, b) => ((a.d ? Math.abs(a.d.n - n) : 999) - (b.d ? Math.abs(b.d.n - n) : 999)) || ((a.d?.ms || 1e9) - (b.d?.ms || 1e9)))
        .map(r => ({ id: r.id, v: r.d ? Math.abs(r.d.n - n) * 1e6 + r.d.ms : 1e12, testo: r.d ? `${r.d.n}${r.d.n === n ? ' 🎯 esatto!' : ` (${r.d.n > n ? '+' : ''}${r.d.n - n})`}` : 'nessuna risposta', zero: !r.d }));
    }
    // ---------- 🎨 colore giusto ----------
    async function mgColori() {
      mgDati = new Map();
      vistaMg('🎨 Tocca il COLORE, non la parola!', `${tempoBar()}<div class="pt-stroop"><span style="color:#63B8FF">ROSSO</span><span style="color:#FFD25C">VERDE</span><span style="color:#FF7A6B">BLU</span></div>${righePunti('0')}`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-colori', { sec: MINIGIOCHI.colori.durata });
      mgDati.agg = (id, d) => { mgDati.set(id, d); scrivi(id, `✅ ${d.ok}  ❌ ${d.ko}`, d.fine); };
      await aspettaTutti(mgDati, MINIGIOCHI.colori.durata + 2);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(600);
      return giocanti.map(p => ({ id: p.id, d: mgDati.get(p.id) || { ok: 0, ko: 0 } })).sort((a, b) => (b.d.ok - b.d.ko) - (a.d.ok - a.d.ko))
        .map(r => ({ id: r.id, v: -(r.d.ok - r.d.ko), testo: `${r.d.ok} giusti, ${r.d.ko} sbagliati`, zero: r.d.ok - r.d.ko <= 0 }));
    }
    // ---------- 🚪 le tre porte ----------
    async function mgPorte() {
      const vivi = new Set(giocanti.map(p => p.id)), uscito = new Map();
      for (let g = 1; g <= 6 && vivi.size > 1; g++) {
        mgDati = new Map();
        const disegna = (rivela = null) => vistaMg(`🚪 Le tre porte · giro ${g}`, `<div class="pt-porte">${[1, 2, 3].map(k => `<div class="pt-porta ${rivela === k ? 'trappola' : rivela ? 'salva' : ''}"><div class="pt-anta">${rivela === k ? '🐊' : rivela ? '🎉' : `🚪<b>${k}</b>`}</div>
          <div class="pt-dietro">${[...mgDati].filter(([, d]) => d === k).map(([id]) => P(id) ? renderBust(P(id).avatar, { size: 46, emote: rivela ? (rivela === k ? 'triste' : 'esulta') : undefined }) : '').join('')}</div></div>`).join('')}</div>
          <div class="pt-fuori">${giocanti.filter(p => !vivi.has(p.id)).map(p => `<span>${renderBust(p.avatar, { size: 36 })}</span>`).join('')}</div>`);
        disegna();
        for (const p of giocanti) ctx.sendTo(p.id, vivi.has(p.id) ? 'mg-porte' : 'mg-attesa', vivi.has(p.id) ? { giro: g } : { e: '👻', t: 'Sei fuori: guarda gli altri!' });
        mgDati.agg = (id, d) => { if (vivi.has(id) && !mgDati.has(id) && [1, 2, 3].includes(d)) { mgDati.set(id, d); sfx.pop(); disegna(); } };
        const t0 = orologio();
        while (orologio() - t0 < 10000 && [...vivi].some(id => !mgDati.has(id))) await attendi(150);
        for (const id of vivi) if (!mgDati.has(id)) mgDati.set(id, caso(1, 3));
        disegna();
        await attendi(1200);
        const trappola = caso(1, 3);
        const presi = [...vivi].filter(id => mgDati.get(id) === trappola);
        sfx.whoosh(); disegna(trappola);
        if (presi.length === vivi.size) { ctx.stage.querySelector('.pt-mgt').textContent = '😅 Tutti nella stessa porta: salvi per stavolta!'; }
        else { presi.forEach(id => { vivi.delete(id); uscito.set(id, g); ctx.emote(id, 'triste', 2000); }); if (presi.length) sfx.wrong(); else sfx.correct(); }
        // il telefono non deve restare sulle porte: fa vedere com'è andata
        for (const id of mgDati.keys()) {
          if (!giocanti.some(p => p.id === id)) continue;
          const preso = presi.includes(id) && !vivi.has(id);
          ctx.sendTo(id, 'mg-attesa', preso ? { e: '🐊', t: `PRESO! Il coccodrillo era dietro la porta ${trappola}` } : { e: '🎉', t: `SALVO! Il coccodrillo era dietro la porta ${trappola}` });
        }
        await attendi(3200);
      }
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      return giocanti.map(p => ({ id: p.id, g: vivi.has(p.id) ? 99 : uscito.get(p.id) })).sort((a, b) => b.g - a.g)
        .map(r => ({ id: r.id, v: -r.g, testo: r.g === 99 ? '🏆 sopravvissuto!' : `🐊 mangiato al giro ${r.g}`, zero: r.g === 1 }));
    }
    // ---------- 🎰 numero unico più alto ----------
    async function mgNumero() {
      const vinti = new Map(giocanti.map(p => [p.id, 0]));
      for (let g = 1; g <= 3; g++) {
        mgDati = new Map();
        vistaMg(`🎰 Numero unico · giro ${g}/3`, `${tempoBar()}${righePunti('🤔')}`);
        for (const p of giocanti) ctx.sendTo(p.id, 'mg-numero', { giro: g });
        mgDati.agg = (id, n) => { if (!mgDati.has(id) && n >= 1 && n <= 10) { mgDati.set(id, n); scrivi(id, '✅', true); sfx.pop(); } };
        const t0 = orologio();
        while (orologio() - t0 < 12000 && giocanti.some(p => !mgDati.has(p.id))) { const b = ctx.stage.querySelector('.pt-tempo i'); if (b) b.style.width = (100 - (orologio() - t0) / 120) + '%'; await attendi(150); }
        const conta = {}; for (const n of mgDati.values()) conta[n] = (conta[n] || 0) + 1;
        const unici = Object.keys(conta).map(Number).filter(n => conta[n] === 1);
        const top = unici.length ? Math.max(...unici) : null;
        let vince = null;
        for (const [id, n] of mgDati) { const el = ctx.stage.querySelector(`.pt-p[data-id="${id}"]`); if (!el) continue; el.querySelector('b').textContent = n; el.classList.toggle('ok', n === top); el.classList.toggle('doppio', conta[n] > 1); if (n === top) vince = id; }
        if (vince) { vinti.set(vince, vinti.get(vince) + 1); sfx.correct(); ctx.emote(vince, 'esulta', 1500); ctx.stage.querySelector('.pt-mgt').textContent = `🎰 Vince ${P(vince)?.name} col ${top}!`; }
        else { sfx.wrong(); ctx.stage.querySelector('.pt-mgt').textContent = '🎰 Nessun numero unico!'; }
        await attendi(3500);
      }
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      return [...vinti].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, v: -n, testo: `${n} ${n === 1 ? 'giro vinto' : 'giri vinti'}`, zero: !n }));
    }
    // ---------- 🪢 tiro alla fune ----------
    async function mgFune() {
      const sq = [[], []];
      shuffle(giocanti).forEach((p, i) => sq[i % 2].push(p));
      mgDati = new Map(giocanti.map(p => [p.id, 0]));
      let corda = 0;
      const lato = s => `<div class="pt-squadra s${s}">${sq[s].map(p => renderBust(p.avatar, { size: 64, emote: 'arrabbiato' })).join('')}</div>`;
      vistaMg('🪢 Tirate!', `${tempoBar()}<div class="pt-fune">${lato(0)}<div class="pt-corda"><i class="segno"></i><span class="nodo">🎀</span></div>${lato(1)}</div><p class="pt-sq">🔴 ${sq[0].map(p => esc(p.name)).join(', ')} &nbsp;contro&nbsp; 🔵 ${sq[1].map(p => esc(p.name)).join(', ')}</p>`);
      sq.forEach((l, s) => l.forEach(p => ctx.sendTo(p.id, 'mg-scuoti', { durata: MINIGIOCHI.fune.durata, testo: s ? 'TIRA! 🔵' : 'TIRA! 🔴', squadra: s })));
      let vinto = null;
      const t0 = orologio();
      while (orologio() - t0 < MINIGIOCHI.fune.durata * 1000 && vinto === null) {
        const forza = s => sq[s].reduce((t, p) => t + (mgDati.get(p.id) || 0), 0) / sq[s].length;
        corda += (forza(1) - forza(0)) * 1.2; corda = Math.max(-100, Math.min(100, corda));
        for (const id of mgDati.keys()) mgDati.set(id, 0);
        const n = ctx.stage.querySelector('.pt-corda .nodo'); if (n) n.style.left = `${50 + corda / 2}%`;
        const b = ctx.stage.querySelector('.pt-tempo i'); if (b) b.style.width = (100 - (orologio() - t0) / (MINIGIOCHI.fune.durata * 10)) + '%';
        if (Math.abs(corda) >= 100) vinto = corda < 0 ? 0 : 1;
        await attendi(150);
      }
      if (vinto === null) vinto = corda < 0 ? 0 : corda > 0 ? 1 : -1;
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      ctx.stage.querySelector('.pt-mgt').textContent = vinto < 0 ? '🪢 Pareggio!' : `🪢 Vince la squadra ${vinto ? '🔵' : '🔴'}!`;
      sfx.fanfare();
      await attendi(1800);
      return giocanti.map(p => ({ id: p.id, s: sq[0].includes(p) ? 0 : 1 })).sort((a, b) => (a.s === vinto ? 0 : 1) - (b.s === vinto ? 0 : 1))
        .map(r => ({ id: r.id, v: vinto < 0 ? 0 : r.s === vinto ? 0 : 1, testo: vinto < 0 ? 'pareggio' : r.s === vinto ? '💪 ha vinto' : '😮‍💨 ha perso', zero: vinto >= 0 && r.s !== vinto }));
    }
    // ---------- 🧠 sequenza a colori ----------
    async function mgSimon() {
      const COL = ['#FF5A5F', '#3BC47E', '#3E8EF7', '#FFC83D'];
      const seq = [], vivi = new Set(giocanti.map(p => p.id)), livello = new Map(giocanti.map(p => [p.id, 0])), tempi = new Map(giocanti.map(p => [p.id, 0]));
      for (let L = 1; L <= 15 && vivi.size > (giocanti.length > 1 ? 1 : 0); L++) {
        seq.push(caso(0, 3));
        vistaMg(`🧠 Livello ${L}: guarda!`, `<div class="pt-simon">${COL.map((c, i) => `<i style="--c:${c}" data-i="${i}"></i>`).join('')}</div>${righePunti('')}`);
        for (const p of giocanti) { scrivi(p.id, vivi.has(p.id) ? '👀' : '❌'); ctx.sendTo(p.id, 'mg-attesa', { e: vivi.has(p.id) ? '👀' : '👻', t: vivi.has(p.id) ? 'Guarda la sequenza sulla TV!' : 'Sei fuori: guarda gli altri' }); }
        await attendi(900);
        const vel = Math.max(320, 650 - L * 25);
        for (const k of seq) {
          const el = ctx.stage.querySelector(`.pt-simon i[data-i="${k}"]`);
          el?.classList.add('on'); sfx.tick(); await attendi(vel); el?.classList.remove('on'); await attendi(160);
        }
        ctx.stage.querySelector('.pt-mgt').textContent = `🧠 Livello ${L}: rifatela!`;
        mgDati = new Map();
        for (const id of vivi) ctx.sendTo(id, 'mg-simon', { n: seq.length, seq });
        mgDati.agg = (id, d) => { if (!vivi.has(id) || mgDati.has(id)) return; mgDati.set(id, d); scrivi(id, d.ok ? '✅' : '❌', d.ok); d.ok ? sfx.pop() : sfx.wrong(); };
        const t0 = orologio();
        while (orologio() - t0 < 4000 + seq.length * 1200 && [...vivi].some(id => !mgDati.has(id))) await attendi(150);
        for (const id of [...vivi]) { const d = mgDati.get(id); if (d?.ok) { livello.set(id, L); tempi.set(id, tempi.get(id) + (d.ms || 0)); } else { vivi.delete(id); ctx.emote(id, 'triste', 1500); } }
        await attendi(1300);
      }
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      return giocanti.map(p => ({ id: p.id, l: livello.get(p.id), ms: tempi.get(p.id) })).sort((a, b) => (b.l - a.l) || (a.ms - b.ms))
        .map(r => ({ id: r.id, v: -(r.l * 1e7 - r.ms), testo: `livello ${r.l}`, zero: !r.l }));
    }

    // ---------- 🏇 corsa delle scommesse (con sabotaggi) ----------
    const SCUDERIE = [
      { e: '🐌', tema: 'lumache', nomi: ['Gino Bavoso', 'Lenta Rosa', 'Turbo Teo', 'Sbirulina', 'Mollusco Max', 'Guscio d\'Oro'], dorme: 'si chiude nel guscio' },
      { e: '👵', tema: 'vecchiette col deambulatore', nomi: ['Nonna Pina', 'Zia Rosetta', 'Sora Lella', 'Nonna Ines', 'Donna Gina', 'Tata Carmela'], dorme: 'si ferma a chiacchierare' },
      { e: '🐢', tema: 'tartarughe', nomi: ['Speedy', 'Donatella', 'Carapace Carlo', 'Lentissima', 'Tarta Tina', 'Zio Guscio'], dorme: 'fa un pisolino' },
      { e: '🦆', tema: 'papere', nomi: ['Qua Qua', 'Paperella', 'Piumino', 'Ducky Joe', 'Sora Papera', 'Becco Rapido'], dorme: 'si ferma a fare il bagnetto' },
      { e: '🐷', tema: 'maialini', nomi: ['Porcellino', 'Ciccio', 'Rosa Prosciutto', 'Grufolo', 'Mortadello', 'Salamino'], dorme: 'si rotola nel fango' },
      { e: '🦙', tema: 'lama', nomi: ['Sputacchio', 'Lana Fina', 'Dalai Lama', 'Pelosetto', 'Lamantino', 'Ciuffo'], dorme: 'si ferma a brucare' },
    ];
    const GETTONI = 10, COSTO_BOOST = 2, COSTO_BUCCIA = 3, PAGA = 3;
    async function mgGara() {
      const sc = SCUDERIE[Math.floor(Math.random() * SCUDERIE.length)];
      const nR = giocanti.length >= 6 ? 5 : 4;
      const R = shuffle(sc.nomi).slice(0, nR).map((nome, i) => ({ i, nome, e: sc.e, col: PALETTE[i], x: 0, stop: 0, turbo: 0, forma: .92 + Math.random() * .16 }));
      const borsa = new Map(giocanti.map(p => [p.id, { g: GETTONI, r: null, n: 0, ultimo: 0 }]));
      let inGara = false;
      const notizia = t => { const n = ctx.stage.querySelector('.pt-gnews'); if (!n) return; n.insertAdjacentHTML('afterbegin', `<div>${t}</div>`); [...n.children].slice(2).forEach(x => x.remove()); };
      const fx = (r, t, cls = '') => { const el = ctx.stage.querySelector(`.pt-gl[data-r="${r.i}"] .pt-gtrack`); if (!el) return; const f = document.createElement('span'); f.className = 'pt-gfx ' + cls; f.textContent = t; f.style.left = `calc(${Math.min(100, r.x) * .9}% + 20px)`; el.appendChild(f); setTimeout(() => f.remove(), 1600); };
      const scommettitori = () => R.forEach(r => {
        const box = ctx.stage.querySelector(`.pt-gl[data-r="${r.i}"] .pt-gbet`); if (!box) return;
        box.innerHTML = giocanti.filter(p => borsa.get(p.id).r === r.i).map(p => `<span title="${esc(p.name)}">${renderBust(p.avatar, { size: 34 })}<b>${borsa.get(p.id).n}</b></span>`).join('');
      });
      vistaMg(`🏇 Corsa di ${sc.tema}: scommettete!`, `${tempoBar()}<div class="pt-gnews"></div><div class="pt-gara">${R.map(r => `<div class="pt-gl" data-r="${r.i}" style="--c:${r.col}">
          <div class="pt-gnome"><i>${r.i + 1}</i><b>${esc(r.nome)}</b><div class="pt-gbet"></div></div>
          <div class="pt-gtrack"><span class="pt-gr">${r.e}</span><span class="pt-gfin">🏁</span></div></div>`).join('')}</div>`);
      const corridori = R.map(({ i, e, nome, col }) => ({ i, e, nome, col }));
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-scommessa', { racers: corridori, gettoni: GETTONI, sec: 15, tema: sc.tema });
      mgDati = {
        punta(id, r, n) {
          const b = borsa.get(id); if (!b || inGara || !R[r]) return;
          n = Math.max(1, Math.min(GETTONI, Math.round(n) || 0));
          const prima = b.r == null;
          b.r = r; b.n = n; b.g = GETTONI - n;
          scommettitori(); if (prima) sfx.pop();
        },
        boost(id) {
          const b = borsa.get(id), now = orologio();
          if (!inGara || !b || b.r == null || b.g < COSTO_BOOST || now - b.ultimo < 900) return;
          b.g -= COSTO_BOOST; b.ultimo = now;
          const r = R[b.r]; r.turbo = Math.max(r.turbo, now) + 1500;
          fx(r, '🚀', 'su'); sfx.whoosh();
          notizia(`🚀 <b>${esc(P(id)?.name)}</b> dà un boost a ${r.e} ${esc(r.nome)}!`);
        },
        buccia(id) {
          const b = borsa.get(id), now = orologio();
          if (!inGara || !b || b.g < COSTO_BUCCIA || now - b.ultimo < 900) return;
          b.g -= COSTO_BUCCIA; b.ultimo = now;
          const r = [...R].sort((a, c) => c.x - a.x)[0];
          r.stop = Math.min(now + 3000, Math.max(r.stop, now) + 1600); r.turbo = 0;
          const el = ctx.stage.querySelector(`.pt-gl[data-r="${r.i}"] .pt-gr`);
          el?.classList.remove('scivola'); void el?.offsetWidth; el?.classList.add('scivola');
          fx(r, '🍌'); sfx.wrong();
          notizia(`🍌 <b>${esc(P(id)?.name)}</b> tira una buccia a ${r.e} ${esc(r.nome)}, che era primo!`);
          ctx.emote(id, 'ride', 1500);
        },
      };
      // --- scommesse: 15 s o finché tutti hanno puntato
      let t0 = orologio();
      while (orologio() - t0 < 15000 && giocanti.some(p => borsa.get(p.id).r == null)) {
        const b = ctx.stage.querySelector('.pt-tempo i'); if (b) b.style.width = (100 - (orologio() - t0) / 150) + '%';
        await attendi(150);
      }
      await attendi(600);
      // --- gara
      inGara = true;
      ctx.stage.querySelector('.pt-mgt').textContent = `🏇 Via! Sabotate dal telefono`;
      ctx.stage.querySelector('.pt-tempo')?.remove();
      sfx.tock(); notizia('🔫 <b>Partiti!</b>');
      for (const p of giocanti) { const b = borsa.get(p.id); ctx.sendTo(p.id, 'mg-sabota', { g: b.g, mio: b.r == null ? null : corridori[b.r], boost: COSTO_BOOST, buccia: COSTO_BUCCIA }); }
      const EVENTI = [
        { t: r => `💤 ${r.e} ${esc(r.nome)} ${sc.dorme}!`, fx: '💤', fai: (r, now) => { r.stop = Math.max(r.stop, now + 1700); } },
        { t: r => `🕳️ ${r.e} ${esc(r.nome)} inciampa in una buca!`, fx: '🕳️', fai: (r, now) => { r.stop = Math.max(r.stop, now + 900); } },
        { t: r => `💨 Vento a favore per ${r.e} ${esc(r.nome)}!`, fx: '💨', fai: (r, now) => { r.turbo = Math.max(r.turbo, now) + 1400; } },
        { t: r => `🍬 ${r.e} ${esc(r.nome)} trova una caramella: scatto!`, fx: '🍬', fai: (r, now) => { r.turbo = Math.max(r.turbo, now) + 1100; } },
      ];
      t0 = orologio();
      let vince = null, ultimoEv = orologio();
      while (vince === null) {
        const now = orologio();
        for (const r of R) {
          if (now < r.stop) continue;
          r.x += .4 * r.forma * (.7 + Math.random() * .6) * (r.turbo > now ? 2.3 : 1);
        }
        if (now - ultimoEv > 1800 && Math.random() < .08) {
          ultimoEv = now;
          const r = R[Math.floor(Math.random() * R.length)], ev = EVENTI[Math.floor(Math.random() * EVENTI.length)];
          ev.fai(r, now); fx(r, ev.fx); notizia(ev.t(r));
        }
        for (const r of R) {
          const el = ctx.stage.querySelector(`.pt-gl[data-r="${r.i}"] .pt-gr`); if (!el) continue;
          el.style.left = `${Math.min(100, r.x) * .9}%`;
          el.classList.toggle('fermo', now < r.stop); el.classList.toggle('turbo', r.turbo > now && now >= r.stop);
        }
        const testa = [...R].sort((a, b) => b.x - a.x)[0];
        if (testa.x >= 100 || now - t0 > 45000) vince = testa;
        await attendi(100);
      }
      inGara = false;
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      ctx.stage.querySelector(`.pt-gl[data-r="${vince.i}"]`)?.classList.add('vince');
      ctx.stage.querySelector('.pt-mgt').innerHTML = `🏆 Vince ${vince.e} <b class="pt-giusto">${esc(vince.nome)}</b>!`;
      sfx.fanfare(); ctx.confetti({ count: 80 });
      for (const p of giocanti) if (borsa.get(p.id).r === vince.i) ctx.emote(p.id, 'esulta', 2500);
      await attendi(4000);
      return giocanti.map(p => { const b = borsa.get(p.id); return { id: p.id, b, tot: b.g + (b.r === vince.i ? b.n * PAGA : 0) }; })
        .sort((a, b) => b.tot - a.tot)
        .map(({ id, b, tot }) => ({ id, v: -tot, zero: !tot, testo: `💰 ${tot}${b.r == null ? ' · nessuna puntata' : b.r === vince.i ? ` · ✅ ${b.n}×${PAGA} su ${R[b.r].nome}` : ` · ❌ ${R[b.r].nome}`}` }));
    }

    const PALETTE = ['#FF7A6B', '#5ED6A8', '#63B8FF', '#B98BFF', '#FFD25C', '#FF8FB8', '#FFA45C', '#7FD3E8'];
    const colore = p => PALETTE[giocanti.indexOf(p) % PALETTE.length];

    // ======================================================
    //  iPad
    // ======================================================
    // ---------- 🧠 memoria lampo ----------
    async function mgMemoria() {
      const POOL = ['🍕', '🐸', '🚗', '🎸', '🌵', '🍩', '👑', '🦄', '⚽', '🎁', '🍉', '🐙', '🚀', '🎩', '🌈', '🦊', '🍔', '🎈', '🐝', '🍄'];
      const punti = new Map(giocanti.map(p => [p.id, { ok: 0, ms: 0 }]));
      for (let g = 1; g <= 3; g++) {
        const griglia = shuffle(POOL).slice(0, 9), k = caso(0, 8), cosa = griglia[k];
        vistaMg(`🧠 Memoria · giro ${g}/3`, `<p class="pt-sotto">Guardate bene dove sono!</p><div class="pt-mem">${griglia.map(e => `<span>${e}</span>`).join('')}</div>`);
        for (const p of giocanti) ctx.sendTo(p.id, 'mg-attesa', { e: '👀', t: 'Memorizza la griglia sulla TV!' });
        await attendi(g === 1 ? 6000 : 4500 - g * 300);
        mgDati = new Map();
        vistaMg(`🧠 Dov'era <span class="pt-giusto">${cosa}</span>?`, `${tempoBar()}<div class="pt-mem coperta">${griglia.map((e, i) => `<span><small>${i + 1}</small></span>`).join('')}</div>${righePunti('🤔')}`);
        sfx.whoosh();
        const t0 = orologio();
        for (const p of giocanti) ctx.sendTo(p.id, 'mg-memoria', { e: cosa, giro: g });
        mgDati.agg = (id, i) => { if (!mgDati.has(id) && i >= 0 && i < 9) { mgDati.set(id, { i, ms: orologio() - t0, fine: true }); scrivi(id, '✅'); sfx.pop(); } };
        await aspettaTutti(mgDati, 10);
        ctx.stage.querySelectorAll('.pt-mem span').forEach((c, i) => { c.textContent = griglia[i]; c.classList.toggle('giusta', i === k); });
        ctx.stage.querySelector('.pt-mem').classList.replace('coperta', 'svela');
        let qualcuno = false;
        for (const p of giocanti) {
          const d = mgDati.get(p.id), ok = d?.i === k;
          if (ok) { const s = punti.get(p.id); s.ok++; s.ms += d.ms; qualcuno = true; ctx.emote(p.id, 'esulta', 1500); }
          scrivi(p.id, d ? (ok ? '✅' : '❌') : '—', ok);
          ctx.sendTo(p.id, 'mg-attesa', ok ? { e: '🎉', t: 'Giusto!' } : { e: '😵', t: d ? `No! Era nella casella ${k + 1}` : 'Troppo tardi!' });
        }
        qualcuno ? sfx.correct() : sfx.wrong();
        await attendi(3200);
      }
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      return [...punti].sort((a, b) => (b[1].ok - a[1].ok) || (a[1].ms - b[1].ms))
        .map(([id, s]) => ({ id, v: -s.ok * 1e7 + s.ms, testo: `${s.ok}/3 giuste${s.ok ? ` · ${(s.ms / 1000 / s.ok).toFixed(1).replace('.', ',')} s` : ''}`, zero: !s.ok }));
    }
    // ---------- 🔍 trova l'intruso ----------
    async function mgIntruso() {
      mgDati = new Map();
      vistaMg("🔍 Trova l'intruso sul telefono!", `${tempoBar()}<p class="pt-sotto">Tutte uguali… tranne una!</p>${righePunti('0/5')}`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-intruso', { n: 5, sec: MINIGIOCHI.intruso.durata });
      mgDati.agg = (id, d) => { const v = mgDati.get(id); if (v?.fine) return; mgDati.set(id, d); scrivi(id, d.n >= 5 ? `✅ ${(d.ms / 1000).toFixed(1).replace('.', ',')} s` : `${d.n}/5`, d.n >= 5); if (d.n >= 5) sfx.correct(); };
      await aspettaTutti(mgDati, MINIGIOCHI.intruso.durata + 2, x => x?.fine || x?.n >= 5);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(600);
      return giocanti.map(p => ({ id: p.id, d: mgDati.get(p.id) || { n: 0, ms: 0 } })).sort((a, b) => (b.d.n - a.d.n) || (a.d.ms - b.d.ms))
        .map(r => ({ id: r.id, v: -r.d.n * 1e7 + (r.d.n >= 5 ? r.d.ms : 0), testo: r.d.n >= 5 ? `trovati tutti in ${(r.d.ms / 1000).toFixed(1).replace('.', ',')} s` : `${r.d.n}/5 trovati`, zero: !r.d.n }));
    }
    // ---------- ➕ calcolo lampo ----------
    async function mgCalcolo() {
      mgDati = new Map();
      vistaMg('➕ Calcolo lampo!', `${tempoBar()}<div class="pt-stroop pt-calc"><span>7+5</span><span>3×4</span><span>15−8</span></div>${righePunti('0')}`);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-calcolo', { sec: MINIGIOCHI.calcolo.durata });
      mgDati.agg = (id, d) => { mgDati.set(id, d); scrivi(id, `✅ ${d.ok}  ❌ ${d.ko}`); };
      await aspettaTutti(mgDati, MINIGIOCHI.calcolo.durata + 2);
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      await attendi(600);
      return giocanti.map(p => ({ id: p.id, d: mgDati.get(p.id) || { ok: 0, ko: 0 } })).sort((a, b) => (b.d.ok - b.d.ko) - (a.d.ok - a.d.ko))
        .map(r => ({ id: r.id, v: -(r.d.ok - r.d.ko), testo: `${r.d.ok} giusti, ${r.d.ko} sbagliati`, zero: r.d.ok - r.d.ko <= 0 }));
    }
    // ---------- 🐑 pensa come il gregge ----------
    const GREGGE = [
      ['Pizza o sushi?', ['🍕 Pizza', '🍣 Sushi']],
      ['Mare o montagna?', ['🏖️ Mare', '🏔️ Montagna']],
      ['Meglio i cani o i gatti?', ['🐶 Cani', '🐱 Gatti']],
      ['Quale superpotere?', ['🕊️ Volare', '👻 Invisibile', '⏸️ Fermare il tempo', '🧠 Leggere i pensieri']],
      ['Il miglior momento della giornata?', ['🌅 Mattina', '☀️ Pomeriggio', '🌆 Sera', '🌙 Notte fonda']],
      ['Cosa porti su un\'isola deserta?', ['🔪 Un coltello', '📱 Il telefono', '🍫 Cioccolata', '🛶 Una canoa']],
      ['Il dolce migliore?', ['🍰 Tiramisù', '🍨 Gelato', '🍩 Ciambella', '🥐 Cornetto']],
      ['Vacanza da sogno?', ['🗽 New York', '🏝️ Maldive', '🗼 Parigi', '🗾 Giappone']],
      ['Pandoro o panettone?', ['⭐ Pandoro', '🍞 Panettone']],
      ['Il peggior lavoro di casa?', ['🍽️ Piatti', '👕 Stirare', '🚽 Bagno', '🗑️ Spazzatura']],
      ['Quale animale saresti?', ['🦁 Leone', '🐬 Delfino', '🦥 Bradipo', '🦅 Aquila']],
      ['Colazione dolce o salata?', ['🥞 Dolce', '🍳 Salata']],
      ['Il miglior mezzo di trasporto?', ['🚗 Auto', '🚲 Bici', '🚆 Treno', '✈️ Aereo']],
      ['Film stasera?', ['😂 Commedia', '😱 Horror', '💘 Romantico', '💥 Azione']],
      ['Cosa compri con mille euro?', ['📺 Una TV', '✈️ Un viaggio', '👟 Vestiti', '💰 Li risparmio']],
      ['Estate o inverno?', ['☀️ Estate', '❄️ Inverno']],
      ['La stagione migliore per una festa?', ['🌸 Primavera', '☀️ Estate', '🍂 Autunno', '❄️ Inverno']],
      ['Quale frutto?', ['🍓 Fragola', '🍉 Anguria', '🍌 Banana', '🥭 Mango']],
      ['Al karaoke canti…', ['🎤 Subito io!', '🙈 Mai e poi mai', '🍻 Solo dopo due birre', '👯 Solo in coppia']],
      ['Il condimento della pasta?', ['🍅 Pomodoro', '🧀 Cacio e pepe', '🥓 Carbonara', '🌿 Pesto']],
      ['Se vinci alla lotteria…', ['🏝️ Smetto di lavorare', '🏠 Compro casa', '🎉 Festa per tutti', '🤫 Non lo dico a nessuno']],
      ['Il gioco da tavolo migliore?', ['🎲 Monopoli', '🃏 Carte', '♟️ Scacchi', '🔤 Scarabeo']],
    ];
    async function mgGregge() {
      const domande = shuffle(GREGGE).slice(0, 3);
      const punti = new Map(giocanti.map(p => [p.id, 0]));
      for (let g = 0; g < 3; g++) {
        const [dom, opz] = domande[g];
        mgDati = new Map();
        const disegna = (rivela = null) => vistaMg(`🐑 ${esc(dom)}`, `${rivela ? '' : tempoBar()}<div class="pt-greg n${opz.length}">${opz.map((o, k) => `<div class="pt-go ${rivela ? (rivela.includes(k) ? 'magg' : 'meno') : ''}"><b>${esc(o)}</b>
          <div class="pt-gv">${rivela ? [...mgDati].filter(([, v]) => v === k).map(([id]) => P(id) ? renderBust(P(id).avatar, { size: 74, emote: rivela.includes(k) ? 'esulta' : undefined }) : '').join('') : ''}</div>${rivela ? `<i>${[...mgDati.values()].filter(v => v === k).length}</i>` : ''}</div>`).join('')}</div>
          ${rivela ? '' : righePunti('🤔')}`);
        disegna();
        sfx.whoosh();
        for (const p of giocanti) ctx.sendTo(p.id, 'mg-gregge', { dom, opz, giro: g + 1 });
        mgDati.agg = (id, k) => { if (!mgDati.has(id) && k >= 0 && k < opz.length) { mgDati.set(id, k); scrivi(id, '✅', true); sfx.pop(); } };
        await aspettaTutti(mgDati, 12, x => x !== undefined);
        const conta = opz.map((_, k) => [...mgDati.values()].filter(v => v === k).length);
        const max = Math.max(...conta), magg = max ? conta.map((c, k) => c === max ? k : -1).filter(k => k >= 0) : [];
        disegna(magg);
        for (const p of giocanti) {
          const k = mgDati.get(p.id), ok = magg.includes(k) && max > 1;
          if (ok) punti.set(p.id, punti.get(p.id) + 1);
          ctx.sendTo(p.id, 'mg-attesa', k === undefined ? { e: '😴', t: 'Non hai risposto!' } : ok ? { e: '🐑', t: 'Sei col gregge! +1' } : { e: '🐺', t: max > 1 ? 'Pecora nera! Gli altri la pensano diversamente' : 'Tutti diversi: niente gregge!' });
        }
        max > 1 ? sfx.correct() : sfx.wrong();
        await attendi(4500);
      }
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      return [...punti].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, v: -n, testo: `${n}/3 col gregge`, zero: !n }));
    }
    // ---------- 💰 incassa o boom ----------
    async function mgIncassa() {
      const tot = new Map(giocanti.map(p => [p.id, 0]));
      const valore = ms => Math.round(10 * (ms / 1000) ** 1.5);
      for (let g = 1; g <= 3; g++) {
        mgDati = new Map();
        const boom = caso(3500, 12500);
        vistaMg(`💰 Incassa o boom · giro ${g}/3`, `<div class="pt-cassa"><div class="pt-forz">🔐</div><b class="pt-bott">0</b></div>${righePunti('💰?')}`);
        for (const p of giocanti) ctx.sendTo(p.id, 'mg-incassa', { giro: g });
        const t0 = orologio();
        mgDati.agg = id => {
          if (mgDati.has(id) || !giocanti.some(p => p.id === id)) return;
          const v = valore(orologio() - t0); mgDati.set(id, v); scrivi(id, `💰 ${v}`, true); sfx.pop();
          ctx.sendTo(id, 'mg-attesa', { e: '💰', t: `Hai incassato ${v}!` });
        };
        while (orologio() - t0 < boom && giocanti.some(p => !mgDati.has(p.id))) {
          const el = ctx.stage.querySelector('.pt-bott'), f = ctx.stage.querySelector('.pt-forz'), t = orologio() - t0;
          if (el) el.textContent = valore(t);
          if (f) f.style.setProperty('--tr', `${Math.min(10, t / 1000)}px`);
          await attendi(80);
        }
        // anche se hanno incassato tutti, la cassaforte esplode lo stesso (si vede quanto si poteva aspettare)
        const fatti = mgDati.size === giocanti.length;
        if (fatti) { while (orologio() - t0 < boom) { const el = ctx.stage.querySelector('.pt-bott'); if (el) el.textContent = valore(orologio() - t0); await attendi(80); } }
        const cassa = ctx.stage.querySelector('.pt-cassa'); cassa?.classList.add('boom');
        const f = ctx.stage.querySelector('.pt-forz'); if (f) f.textContent = '💥';
        sfx.wrong();
        for (const p of giocanti) {
          if (mgDati.has(p.id)) { tot.set(p.id, tot.get(p.id) + mgDati.get(p.id)); continue; }
          scrivi(p.id, '💥 0', false); ctx.emote(p.id, 'triste', 1500);
          ctx.sendTo(p.id, 'mg-attesa', { e: '💥', t: 'BOOM! Troppo tardi: zero per questo giro' });
        }
        await attendi(3200);
      }
      for (const p of giocanti) ctx.sendTo(p.id, 'mg-stop', {});
      return [...tot].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, v: -n, testo: `💰 ${n} in tutto`, zero: !n }));
    }

    function aggiornaGM() {
      if (modo === 'minigiochi' && fase !== 'impostazioni') {
        ctx.setQuestion({ titolo: `🎮 Minigioco ${giro}${nRound ? `/${nRound}` : ''}`, elenco: perPunti().map(p => ({ t: `${p.name}: ${P(p.id)?.score || 0} punti`, ok: false })) });
        ctx.setInfo(`Minigioco: ${MINIGIOCHI[mgAttuale]?.nome || ''}`);
        ctx.setControls([{ id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' }]);
        return;
      }
      const n = caselle.length - 1;
      ctx.setQuestion(fase === 'impostazioni' ? null : { titolo: `🎲 Giro ${giro}`, elenco: classifica().map(p => ({ t: `${p.name}: casella ${pos.get(p.id)}/${n}${bonus.get(p.id) ? ` (+${bonus.get(p.id)})` : ''}${fase === 'dadi' ? (tiri.has(p.id) ? ` · 🎲 ${tiri.get(p.id)}` : ' · deve tirare') : ''}`, ok: fase === 'dadi' && tiri.has(p.id) })) });
      ctx.setInfo(fase === 'dadi' ? `Dadi: ${tiri.size}/${giocanti.length}` : fase.startsWith('mg') ? `Minigioco: ${MINIGIOCHI[mgAttuale]?.nome}` : `Giro ${giro}`);
      ctx.setControls([
        ...(fase === 'dadi' || fase === 'ancora' ? [{ id: 'tira-tutti', label: 'Tira per chi manca', icon: '🎲', style: 'lilla' }] : []),
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
    }

    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('l:')) { lunghezza = Number(id.slice(2)) || 40; sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('modo:')) { modo = id.slice(5) === 'minigiochi' ? 'minigiochi' : 'tabellone'; sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('n:')) { nRound = [5, 8, 12, 0].includes(Number(id.slice(2))) ? Number(id.slice(2)) : 8; sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('m:')) { const k = id.slice(2); if (attivi.has(k) && attivi.size > 1) attivi.delete(k); else attivi.add(k); sfx.click(); return schermataImpostazioni(); }
        if (id === 'via' || id === 'next') {
          if (ctx.players().filter(conTel).length < 2) { sfx.wrong(); return; }
          fase = 'partita'; modo === 'tabellone' ? partita() : partitaMinigiochi();
          return;
        }
      }
      if (id === 'tira-tutti') { svegliaForzata = true; return; }
      if (id === 'next') { svegliaNext?.(); return; }
      if (id === 'end') {
        if (fase === 'impostazioni') return ctx.end({ podio: false });
        fermo = true; svegliaNext?.(); pulisci();
        const lead = modo === 'tabellone' && classifica()[0];
        if (lead) ctx.medaglia(lead.id, { emoji: '🗺️', nome: 'Più avanti di tutti', desc: `casella ${pos.get(lead.id)}` });
        ctx.setControls([]); ctx.setQuestion(null); ctx.markPlayers({});
        ctx.end();
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onPause(on) { pausa(!!on); },
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'tira') tira(p);
        else if (fase !== 'mg') return;
        else if (d.a === 'tap' && mgAttuale === 'palloncino' && mgDati?.has(p.id)) mgDati.set(p.id, Math.max(mgDati.get(p.id), Math.min(400, Number(d.n) || 0)));
        else if (d.a === 'scuoti' && mgAttuale === 'corsa' && mgDati?.has(p.id)) mgDati.set(p.id, mgDati.get(p.id) + Math.max(0, Math.min(8, Number(d.v) || 0)));
        else if (d.a === 'rif' && mgAttuale === 'riflessi' && mgDati?.risposte && !mgDati.risposte.has(p.id)) mgDati.risposte.set(p.id, d.ms == null ? null : Math.max(80, Math.min(2500, Math.round(Number(d.ms)))));
        else if (d.a === 'crono' && mgAttuale === 'crono' && mgDati instanceof Map && !mgDati.has(p.id)) mgDati.set(p.id, Math.max(0, Math.min(30000, Math.round(Number(d.ms)))));
        else if (d.a === 'passa' && mgAttuale === 'patata') mgDati?.passa?.(p.id);
        else if (d.a === 'scuoti' && mgAttuale === 'fune' && mgDati?.has(p.id)) mgDati.set(p.id, mgDati.get(p.id) + Math.max(0, Math.min(8, Number(d.v) || 0)));
        else if (d.a === 'buca' && mgAttuale === 'buca') mgDati?.agg?.(p.id, { n: Math.min(3, Number(d.n) || 0), ms: Number(d.ms) || 0 });
        else if (d.a === 'frittata' && mgAttuale === 'frittata') mgDati?.agg?.(p.id, { punti: Math.max(0, Math.min(500, Math.round(Number(d.punti) || 0))), fatti: Number(d.fatti) || 0 });
        else if (d.a === 'pesca' && mgAttuale === 'pesca') mgDati?.agg?.(p.id, { pesci: Math.min(3, Number(d.pesci) || 0), ms: Number(d.ms) || 0, fine: !!d.fine });
        else if (d.a === 'fermo' && mgAttuale === 'fermo') mgDati?.agg?.(p.id, { v: Math.max(0, Math.round(Number(d.v) || 0)), fine: !!d.fine });
        else if (d.a === 'conta' && mgAttuale === 'conta') mgDati?.agg?.(p.id, { n: Math.max(0, Math.min(99, Math.round(Number(d.n) || 0))) });
        else if (d.a === 'colori' && mgAttuale === 'colori') mgDati?.agg?.(p.id, { ok: Number(d.ok) || 0, ko: Number(d.ko) || 0, fine: !!d.fine });
        else if (d.a === 'porta' && mgAttuale === 'porte') mgDati?.agg?.(p.id, Number(d.d));
        else if (d.a === 'num' && mgAttuale === 'numero') mgDati?.agg?.(p.id, Math.round(Number(d.n)));
        else if (d.a === 'punta' && mgAttuale === 'gara') mgDati?.punta?.(p.id, Number(d.r), Number(d.n));
        else if (d.a === 'boost' && mgAttuale === 'gara') mgDati?.boost?.(p.id);
        else if (d.a === 'buccia' && mgAttuale === 'gara') mgDati?.buccia?.(p.id);
        else if (d.a === 'memoria' && mgAttuale === 'memoria') mgDati?.agg?.(p.id, Math.round(Number(d.i)));
        else if (d.a === 'intruso' && mgAttuale === 'intruso') mgDati?.agg?.(p.id, { n: Math.max(0, Math.min(5, Number(d.n) || 0)), ms: Number(d.ms) || 0, fine: !!d.fine });
        else if (d.a === 'calcolo' && mgAttuale === 'calcolo') mgDati?.agg?.(p.id, { ok: Number(d.ok) || 0, ko: Number(d.ko) || 0, fine: !!d.fine });
        else if (d.a === 'gregge' && mgAttuale === 'gregge') mgDati?.agg?.(p.id, Math.round(Number(d.k)));
        else if (d.a === 'incassa' && mgAttuale === 'incassa') mgDati?.agg?.(p.id);
        else if (d.a === 'simon' && mgAttuale === 'simon') mgDati?.agg?.(p.id, { ok: !!d.ok, ms: Number(d.ms) || 0 });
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

    // --- sensori di movimento ---
    // iPhone: il permesso si può chiedere SOLO dentro un tocco (click/pointerup), mai al caricamento
    // della vista, altrimenti iOS dice di no. Se dice di no si può riprovare con un altro tocco.
    // Android: nessun permesso, i sensori vanno subito.
    const serveConsenso = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
    if (T.movOk === undefined && !serveConsenso) T.movOk = typeof DeviceMotionEvent !== 'undefined';
    const chiediMovimento = () => {          // da chiamare dentro un tocco, senza await prima
      if (T.movOk) return Promise.resolve(true);
      if (!serveConsenso) return Promise.resolve(false);
      let pm, po;
      try { pm = DeviceMotionEvent.requestPermission(); } catch (e) { return Promise.resolve(false); }
      try { po = typeof DeviceOrientationEvent?.requestPermission === 'function' ? DeviceOrientationEvent.requestPermission() : null; } catch (e) { po = null; }
      return Promise.all([pm, (po || Promise.resolve('granted')).catch(() => 'denied')])
        .then(([m]) => { T.movOk = m === 'granted'; T.aggiornaPerm?.(); return T.movOk; })
        .catch(() => false);
    };
    // se arrivano dati veri dal sensore, il permesso c'è (Android, o iPhone già autorizzato)
    if (!T.sensoreVivo) {
      T.sensoreVivo = true;
      addEventListener('devicemotion', e => { if (!T.movOk && (e.acceleration?.x != null || e.accelerationIncludingGravity?.x != null)) { T.movOk = true; T.aggiornaPerm?.(); } });
    }
    // prova silenziosa una volta: su Android/Chrome (che ha la stessa funzione) il permesso arriva
    // subito senza tocco; su iPhone viene rifiutata e basta (si richiede poi dentro un tocco)
    if (serveConsenso && !T.movOk && !T.sondato) {
      T.sondato = true;
      try { DeviceMotionEvent.requestPermission().then(r => { if (r === 'granted') { T.movOk = true; T.aggiornaPerm?.(); } }).catch(() => {}); } catch (e) {}
    }
    // al primo tocco su un telefono iPhone, chiedi il permesso (una volta sola: poi c'è il tasto)
    if (serveConsenso && !T.autoReg) {
      T.autoReg = true;
      const auto = () => { if (T.movOk || T.autoChiesto) return; T.autoChiesto = true; chiediMovimento(); };
      document.addEventListener('pointerup', auto, { capture: true, once: true });
    }
    // tasto "Attiva lo scuotimento" (solo su iPhone finché il permesso non c'è)
    const tastoMovimento = box => {
      if (!serveConsenso || T.movOk || !box) return;
      const b = document.createElement('button');
      b.className = 'btn cielo ptp-perm'; b.textContent = '📱 Attiva lo scuotimento';
      b.onclick = () => { b.textContent = '…'; chiediMovimento().then(ok => { if (ok) b.remove(); else { b.textContent = '🚫 Permesso negato: usa i tocchi'; b.disabled = true; } }); };
      box.appendChild(b);
      T.aggiornaPerm = () => { if (T.movOk) b.remove(); };
    };
    // forza della scossa in m/s² (senza la gravità). Le scosse arrivano sempre, se il permesso
    // viene dato dopo partono da sole.
    const ascoltaScosse = (cb, soglia = 5, pausa = 110) => {
      let ultimo = 0;
      const f = e => {
        let forza;
        const l = e.acceleration;
        if (l && l.x != null) forza = Math.hypot(l.x || 0, l.y || 0, l.z || 0);
        else {
          const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
          forza = Math.abs(Math.hypot(a.x || 0, a.y || 0, a.z || 0) - 9.81);
        }
        const ora = performance.now();
        if (forza > soglia && ora - ultimo > pausa) { ultimo = ora; cb(forza); }
      };
      addEventListener('devicemotion', f);
      pulizia.push(() => removeEventListener('devicemotion', f));
    };
    pulizia.push(() => { T.aggiornaPerm = null; });

    if (view === 'dado') {
      root.innerHTML = `<div class="ptp ptp-dado"><p class="ptp-t">${d.ancora ? '🎲 Tira ancora!' : '🎲 Tocca a te!'}</p>
        <button class="ptp-dadone"><span>🎲</span></button>
        <h1>Scuoti il telefono<br>o tocca il dado</h1>${d.bonus ? `<p class="ptp-bonus">+${d.bonus} passi bonus dal minigioco 🎉</p>` : ''}</div>`;
      api.vibrate([80, 40, 80]);
      let fatto = false;
      const tira = () => {
        if (fatto) return; fatto = true; api.vibrate(60); api.sfx.pop();
        const dd = root.querySelector('.ptp-dadone'), sp = dd.querySelector('span');
        dd.classList.add('gira'); root.querySelector('h1').textContent = 'Sta rotolando…';
        // facce a caso finché la TV non dice il numero (vista 'tirato')
        const g = setInterval(() => { sp.textContent = FACCE[1 + Math.floor(Math.random() * 6)]; api.vibrate(4); }, 120);
        pulizia.push(() => clearInterval(g));
        api.send({ a: 'tira' });
      };
      root.querySelector('.ptp-dadone').onclick = () => { chiediMovimento(); tira(); };
      ascoltaScosse(() => tira(), 12);
      tastoMovimento(root.querySelector('.ptp-dado'));
    } else if (view === 'tirato') {
      root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-num">${d.v}</div><h1>Hai fatto ${d.v}!</h1>${d.bonus ? `<p>+${d.bonus} bonus = <b>${d.v + d.bonus}</b> passi</p>` : ''}<p>Guarda la tua pedina sulla TV 📺</p></div>`;
    } else if (view === 'mg-intro') {
      root.innerHTML = `<div class="ptp ptp-msg"><p class="ptp-t">Minigioco!</p><div class="ptp-big">${d.e}</div><h1>${esc(d.nome)}</h1><p>${esc(d.regole)}</p>
        <p class="ptp-pronti">Preparati…</p></div>`;
      if (MOVIMENTO.includes(d.k)) tastoMovimento(root.querySelector('.ptp-msg'));
    } else if (view === 'mg-tap') {
      let n = 0, ultimo = -1;
      root.innerHTML = `<div class="ptp ptp-tap"><button class="ptp-pad"><span>${d.e}</span><b>${d.testo}</b><i>0</i></button></div>`;
      const pad = root.querySelector('.ptp-pad'), cnt = pad.querySelector('i');
      pad.addEventListener('pointerdown', e => { e.preventDefault(); n++; cnt.textContent = n; pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); api.vibrate(8); });
      const t = setInterval(() => { if (n !== ultimo) { ultimo = n; api.send({ a: 'tap', n }); } }, 200);
      pulizia.push(() => { clearInterval(t); api.send({ a: 'tap', n }); });
    } else if (view === 'mg-scuoti') {
      let acc = 0;
      root.innerHTML = `<div class="ptp ptp-tap scuoti ${d.squadra === 0 ? 'rossa' : d.squadra === 1 ? 'blu' : ''}"><button class="ptp-pad"><span>${d.testo ? '🪢' : '🏃'}</span><b>${d.testo || 'SCUOTI!'}</b><small>(scuoti o tocca a raffica)</small></button></div>`;
      const pad = root.querySelector('.ptp-pad');
      const spinta = v => { acc += v; pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); };
      pad.addEventListener('pointerdown', e => { e.preventDefault(); spinta(0.9); api.vibrate(6); });
      ascoltaScosse(f => { spinta(Math.min(1.8, f / 8)); api.vibrate(5); }, 5.5);
      tastoMovimento(root.querySelector('.ptp-tap'));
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
    } else if (view === 'mg-attesa') {
      root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-big">${d.e || '👀'}</div><h1>${esc(d.t || 'Guarda la TV')}</h1></div>`;
    } else if (view === 'mg-buca') {
      // 🎯 pallina in buca: inclinazione o dito
      root.innerHTML = `<div class="ptp ptp-buca"><p class="ptp-t">🎯 <span class="nb">0</span>/${d.buche} · inclina o trascina</p><div class="ptp-arena"><i class="buca"></i><i class="palla"></i></div></div>`;
      const ar = root.querySelector('.ptp-arena'), palla = ar.querySelector('.palla'), buca = ar.querySelector('.buca'), nb = root.querySelector('.nb');
      let W = ar.clientWidth, H = ar.clientHeight, x = W / 2, y = H / 2, vx = 0, vy = 0, gx = 0, gy = 0, dito = null, n = 0, bx, by, raf;
      const t0 = performance.now(), R = 18, RB = 30;
      const nuovaBuca = () => { do { bx = RB + Math.random() * (W - 2 * RB); by = RB + Math.random() * (H - 2 * RB); } while (Math.hypot(bx - x, by - y) < W * .35); buca.style.transform = `translate(${bx - RB}px, ${by - RB}px)`; };
      nuovaBuca();
      const ori = e => { if (e.gamma == null) return; gx = Math.max(-1, Math.min(1, e.gamma / 35)); gy = Math.max(-1, Math.min(1, (e.beta - 20) / 35)); };
      addEventListener('deviceorientation', ori); pulizia.push(() => removeEventListener('deviceorientation', ori));
      tastoMovimento(root.querySelector('.ptp-buca'));
      const pos = e => { const r = ar.getBoundingClientRect(); dito = [e.clientX - r.left, e.clientY - r.top]; };
      ar.addEventListener('pointerdown', e => { e.preventDefault(); pos(e); try { ar.setPointerCapture(e.pointerId); } catch (x) {} });
      ar.addEventListener('pointermove', e => { if (dito) pos(e); });
      ar.addEventListener('pointerup', () => { dito = null; }); ar.addEventListener('pointercancel', () => { dito = null; });
      const passo = () => {
        if (dito) { vx += (dito[0] - x) * .012; vy += (dito[1] - y) * .012; } else { vx += gx * .9; vy += gy * .9; }
        vx *= .92; vy *= .92; x += vx; y += vy;
        if (x < R) { x = R; vx = -vx * .5; } if (x > W - R) { x = W - R; vx = -vx * .5; }
        if (y < R) { y = R; vy = -vy * .5; } if (y > H - R) { y = H - R; vy = -vy * .5; }
        palla.style.transform = `translate(${x - R}px, ${y - R}px)`;
        if (Math.hypot(bx - x, by - y) < RB * .7 && n < d.buche) {
          n++; nb.textContent = n; api.vibrate([40, 30, 80]); api.sfx.pop();
          api.send({ a: 'buca', n, ms: Math.round(performance.now() - t0) });
          if (n >= d.buche) { root.querySelector('.ptp-t').textContent = '✅ Fatto! Aspetta gli altri'; return; }
          vx = vy = 0; nuovaBuca();
        }
        raf = requestAnimationFrame(passo);
      };
      raf = requestAnimationFrame(passo); pulizia.push(() => cancelAnimationFrame(raf));
    } else if (view === 'mg-frittata') {
      // 🍳 lancetta avanti e indietro: tocca nel verde
      root.innerHTML = `<div class="ptp ptp-fritt"><p class="ptp-t">🍳 Lancio <span class="nl">1</span>/${d.lanci}</p><div class="ptp-padella"><span>🍳</span></div>
        <div class="ptp-barra"><i class="verde"></i><i class="ago"></i></div><p class="ptp-esito">Tocca quando l'ago è nel verde!</p><button class="btn big giallo ptp-gira">🍳 GIRA!</button></div>`;
      let fatti = 0, punti = 0, t0 = performance.now(), vel = 1.4, raf, ferma = false;
      const ago = root.querySelector('.ago'), es = root.querySelector('.ptp-esito'), pad = root.querySelector('.ptp-padella span');
      const posAgo = () => (Math.sin((performance.now() - t0) / 1000 * vel * Math.PI) + 1) / 2;
      const anima = () => { ago.style.left = `${posAgo() * 100}%`; raf = requestAnimationFrame(anima); };
      raf = requestAnimationFrame(anima); pulizia.push(() => cancelAnimationFrame(raf));
      const gira = () => {
        if (ferma || fatti >= d.lanci) return;
        const v = Math.max(0, Math.round(100 - Math.abs(posAgo() - .5) * 2 * 100 * 1.6));
        fatti++; punti += v;
        es.textContent = v >= 85 ? `🤩 Perfetta! +${v}` : v >= 50 ? `🙂 Buona +${v}` : v > 0 ? `😬 Bruciacchiata +${v}` : '💀 Per terra! +0';
        pad.classList.remove('vola'); void pad.offsetWidth; pad.classList.add('vola');
        api.vibrate(v >= 85 ? [30, 30, 60] : 40); api.send({ a: 'frittata', punti, fatti });
        if (fatti >= d.lanci) { ferma = true; root.querySelector('.ptp-gira').disabled = true; root.querySelector('.ptp-t').textContent = `✅ ${punti} punti!`; return; }
        root.querySelector('.nl').textContent = fatti + 1; vel += .35; ferma = true; setTimeout(() => { ferma = false; }, 450);
      };
      root.querySelector('.ptp-gira').addEventListener('pointerdown', e => { e.preventDefault(); gira(); });
    } else if (view === 'mg-pesca') {
      // 🎣 abbocca!
      root.innerHTML = `<div class="ptp ptp-pesca"><p class="ptp-t">🎣 Lancio <span class="nl">1</span>/${d.lanci} · 🐟 <span class="np">0</span></p><div class="ptp-acqua"><span class="gall">🪝</span><b class="avviso"></b></div><button class="btn big cielo ptp-tira">🎣 TIRA!</button></div>`;
      let lancio = 1, pesci = 0, ms = 0, stato = 'aspetta', tAbb = 0, timers = [];
      const acq = root.querySelector('.ptp-acqua'), avv = root.querySelector('.avviso');
      const t = (f, ms2) => { const x = setTimeout(f, ms2); timers.push(x); };
      pulizia.push(() => timers.forEach(clearTimeout));
      const fine = () => { api.send({ a: 'pesca', pesci, ms, fine: true }); stato = 'fine'; root.querySelector('.ptp-t').textContent = `✅ ${pesci} ${pesci === 1 ? 'pesce' : 'pesci'}! Aspetta gli altri`; root.querySelector('.ptp-tira').disabled = true; };
      const prossimo = () => {
        if (lancio > d.lanci) return fine();
        root.querySelector('.nl').textContent = lancio; acq.className = 'ptp-acqua'; avv.textContent = ''; stato = 'aspetta';
        const attesa = 1800 + Math.random() * 3500;
        const finte = Math.floor(Math.random() * 3);
        for (let i = 0; i < finte; i++) t(() => { if (stato !== 'aspetta') return; acq.classList.add('finta'); api.vibrate(25); t(() => acq.classList.remove('finta'), 250); }, Math.random() * (attesa - 400));
        t(() => { if (stato !== 'aspetta') return; stato = 'abbocca'; tAbb = performance.now(); acq.className = 'ptp-acqua abbocca'; avv.textContent = '❗'; api.vibrate([200]);
          t(() => { if (stato === 'abbocca') { stato = 'perso'; acq.className = 'ptp-acqua perso'; avv.textContent = '💨 scappato'; lancio++; api.send({ a: 'pesca', pesci, ms }); t(prossimo, 1200); } }, 900); }, attesa);
      };
      const tira = () => {
        if (stato === 'aspetta') { stato = 'presto'; acq.className = 'ptp-acqua perso'; avv.textContent = '😱 troppo presto!'; lancio++; timers.forEach(clearTimeout); api.send({ a: 'pesca', pesci, ms }); t(prossimo, 1300); }
        else if (stato === 'abbocca') { stato = 'preso'; const r = Math.round(performance.now() - tAbb); pesci++; ms += r; acq.className = 'ptp-acqua preso'; avv.textContent = `🐟 ${r} ms`; root.querySelector('.np').textContent = pesci; api.vibrate([40, 30, 40]); lancio++; api.send({ a: 'pesca', pesci, ms }); t(prossimo, 1300); }
      };
      root.querySelector('.ptp-tira').addEventListener('pointerdown', e => { e.preventDefault(); tira(); });
      ascoltaScosse(() => tira(), 13, 400);
      prossimo();
    } else if (view === 'mg-fermo') {
      // 🧘 dito giù e niente movimento
      root.innerHTML = `<div class="ptp ptp-fermo"><p class="ptp-t">🧘 Tieni premuto e non muoverti</p><button class="ptp-zen"><span>🧘</span><b>TIENI PREMUTO</b></button><div class="ptp-tremo"><i></i></div><p class="ptp-esito"></p></div>`;
      const zen = root.querySelector('.ptp-zen'), bar = root.querySelector('.ptp-tremo i'), es = root.querySelector('.ptp-esito');
      let premuto = false, iniziato = 0, tremo = 0, prima = null, fine = false;
      const mot = e => { const a = e.accelerationIncludingGravity; if (!a || !premuto) return; if (prima) tremo += (Math.abs(a.x - prima.x) + Math.abs(a.y - prima.y) + Math.abs(a.z - prima.z)) * .6; prima = { x: a.x, y: a.y, z: a.z }; };
      addEventListener('devicemotion', mot); pulizia.push(() => removeEventListener('devicemotion', mot));
      tastoMovimento(root.querySelector('.ptp-fermo'));
      zen.addEventListener('pointerdown', e => { e.preventDefault(); if (fine) return; premuto = true; if (!iniziato) iniziato = performance.now(); zen.classList.add('giu'); });
      const su = () => { if (premuto && !fine) { tremo += 25; api.vibrate(80); es.textContent = '😬 Hai alzato il dito! +25'; } premuto = false; zen.classList.remove('giu'); };
      zen.addEventListener('pointerup', su); zen.addEventListener('pointerleave', su); zen.addEventListener('pointercancel', su);
      const iv = setInterval(() => {
        if (!iniziato || fine) return;
        const s2 = (performance.now() - iniziato) / 1000;
        bar.style.width = Math.min(100, tremo) + '%';
        zen.querySelector('b').textContent = s2 < d.sec ? `${Math.ceil(d.sec - s2)}…` : 'FATTO!';
        api.send({ a: 'fermo', v: Math.round(tremo) });
        if (s2 >= d.sec) { fine = true; api.send({ a: 'fermo', v: Math.round(tremo), fine: true }); es.textContent = `✅ Tremarella: ${Math.round(tremo)}`; api.vibrate(60); }
      }, 300);
      pulizia.push(() => clearInterval(iv));
    } else if (view === 'mg-conta') {
      let val = '';
      root.innerHTML = `<div class="ptp ptp-conta"><p class="ptp-t">Quanti ${d.e} erano?</p><div class="ptp-disp">?</div>
        <div class="ptp-tast">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => `<button data-k="${k}" class="${k === '✓' ? 'ok' : ''}">${k}</button>`).join('')}</div></div>`;
      const disp = root.querySelector('.ptp-disp');
      root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        const k = b.dataset.k; api.vibrate(10);
        if (k === '⌫') val = val.slice(0, -1); else if (k === '✓') { if (!val) return; api.send({ a: 'conta', n: Number(val) }); root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-big">${d.e}</div><h1>Hai detto ${val}</h1><p>Vediamo…</p></div>`; return; }
        else if (val.length < 2) val += k;
        disp.textContent = val || '?';
      });
    } else if (view === 'mg-colori') {
      // 🎨 parola colorata (effetto Stroop)
      const C = [['ROSSO', '#FF4D5A'], ['VERDE', '#2DBE6C'], ['BLU', '#3E7BF7'], ['GIALLO', '#F5B800']];
      let ok = 0, ko = 0, giusto = 0, fine = false;
      root.innerHTML = `<div class="ptp ptp-stroop"><p class="ptp-t">✅ <span class="ok">0</span> · ❌ <span class="ko">0</span> · <span class="tm">${d.sec}</span> s</p><div class="ptp-parola"></div>
        <div class="ptp-bott">${C.map(([n, c], i) => `<button data-i="${i}" style="--c:${c}">${n}</button>`).join('')}</div></div>`;
      const par = root.querySelector('.ptp-parola');
      const nuova = () => { const w = Math.floor(Math.random() * 4); giusto = Math.floor(Math.random() * 4); if (giusto === w && Math.random() < .75) giusto = (w + 1 + Math.floor(Math.random() * 3)) % 4; par.textContent = C[w][0]; par.style.color = C[giusto][1]; };
      nuova();
      const t0 = performance.now();
      root.querySelectorAll('[data-i]').forEach(b => b.addEventListener('pointerdown', e => {
        e.preventDefault(); if (fine) return;
        if (Number(b.dataset.i) === giusto) { ok++; api.vibrate(10); } else { ko++; api.vibrate([60]); par.classList.remove('no'); void par.offsetWidth; par.classList.add('no'); }
        root.querySelector('.ok').textContent = ok; root.querySelector('.ko').textContent = ko;
        api.send({ a: 'colori', ok, ko }); nuova();
      }));
      const iv = setInterval(() => { const r = Math.max(0, d.sec - (performance.now() - t0) / 1000); root.querySelector('.tm').textContent = Math.ceil(r); if (r <= 0 && !fine) { fine = true; clearInterval(iv); api.send({ a: 'colori', ok, ko, fine: true }); par.textContent = `${ok - ko} punti!`; par.style.color = 'var(--ink)'; } }, 200);
      pulizia.push(() => clearInterval(iv));
    } else if (view === 'mg-porte') {
      root.innerHTML = `<div class="ptp ptp-porte"><p class="ptp-t">🚪 Giro ${d.giro}: scegli una porta</p><div class="ptp-tre">${[1, 2, 3].map(k => `<button data-k="${k}"><span>🚪</span><b>${k}</b></button>`).join('')}</div><p>Dietro una c'è il 🐊…</p></div>`;
      root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        const k = Number(b.dataset.k);
        api.vibrate(30); api.send({ a: 'porta', d: k });
        // scelta fatta: niente più porte "bloccate" a metà, solo la porta scelta e l'attesa
        root.innerHTML = `<div class="ptp ptp-porte scelta"><p class="ptp-t">🚪 Giro ${d.giro}</p><div class="ptp-tre una"><button disabled class="sel"><span>🚪</span><b>${k}</b></button></div><h1>Porta ${k}</h1><p>Guarda la TV… 🤞</p></div>`;
      });
    } else if (view === 'mg-numero') {
      root.innerHTML = `<div class="ptp ptp-numero"><p class="ptp-t">🎰 Giro ${d.giro}/3</p><h1>Il numero più alto<br>che nessun altro sceglie!</h1><div class="ptp-dieci">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button data-n="${n}">${n}</button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-n]').forEach(x => { x.disabled = true; x.classList.toggle('sel', x === b); }); api.vibrate(30); api.send({ a: 'num', n: Number(b.dataset.n) }); });
    } else if (view === 'mg-memoria') {
      root.innerHTML = `<div class="ptp ptp-mem"><p class="ptp-t">🧠 Giro ${d.giro}/3</p><h1>Dov'era <span class="ptp-em">${d.e}</span>?</h1>
        <div class="ptp-nove">${[...Array(9)].map((_, i) => `<button data-i="${i}">${i + 1}</button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-i]').forEach(x => { x.disabled = true; x.classList.toggle('sel', x === b); }); api.vibrate(30); api.send({ a: 'memoria', i: Number(b.dataset.i) }); });
    } else if (view === 'mg-intruso') {
      const COPPIE = [['😀', '😃'], ['🙂', '🙃'], ['😺', '😸'], ['🌕', '🌝'], ['🍎', '🍅'], ['⚽', '🏐'], ['🐻', '🐨'], ['⭐', '🌟'], ['🍊', '🍑'], ['🐢', '🐸'], ['😐', '😑'], ['🐮', '🐷'], ['🌲', '🌳'], ['🍋', '🍌'], ['🎃', '🍊'], ['😴', '😪'], ['🐧', '🐦'], ['🍪', '🍩']];
      let n = 0, fine = false, blocco = 0, giusta = -1; const t0 = performance.now();
      root.innerHTML = `<div class="ptp ptp-intr"><p class="ptp-t">🔍 <span class="k">1</span>/${d.n} · <span class="tm">${d.sec}</span> s</p><div class="ptp-sedici"></div></div>`;
      const g = root.querySelector('.ptp-sedici');
      const nuova = () => {
        const [a, b] = COPPIE[Math.floor(Math.random() * COPPIE.length)], inv = Math.random() < .5;
        const base = inv ? b : a, diversa = inv ? a : b; giusta = Math.floor(Math.random() * 16);
        g.innerHTML = [...Array(16)].map((_, i) => `<button data-i="${i}">${i === giusta ? diversa : base}</button>`).join('');
        g.querySelectorAll('button').forEach(x => x.addEventListener('pointerdown', e => {
          e.preventDefault(); if (fine || performance.now() < blocco) return;
          if (Number(x.dataset.i) === giusta) {
            n++; api.vibrate(15); api.sfx.pop?.();
            const ms = Math.round(performance.now() - t0);
            if (n >= d.n) { fine = true; api.send({ a: 'intruso', n, ms, fine: true }); g.innerHTML = `<div class="ptp-big">🏆</div>`; root.querySelector('.ptp-t').textContent = `Fatto in ${(ms / 1000).toFixed(1).replace('.', ',')} s!`; return; }
            api.send({ a: 'intruso', n, ms }); root.querySelector('.k').textContent = n + 1; nuova();
          } else { blocco = performance.now() + 1000; api.vibrate([120]); g.classList.remove('no'); void g.offsetWidth; g.classList.add('no'); }
        }));
      };
      nuova();
      const iv = setInterval(() => { const r = Math.max(0, d.sec - (performance.now() - t0) / 1000); const tm = root.querySelector('.tm'); if (tm) tm.textContent = Math.ceil(r); if (r <= 0 && !fine) { fine = true; clearInterval(iv); api.send({ a: 'intruso', n, ms: 0, fine: true }); g.innerHTML = `<div class="ptp-big">⏰</div>`; } }, 200);
      pulizia.push(() => clearInterval(iv));
    } else if (view === 'mg-calcolo') {
      let ok = 0, ko = 0, fine = false, giusto = 0;
      root.innerHTML = `<div class="ptp ptp-calc"><p class="ptp-t">✅ <span class="ok">0</span> · ❌ <span class="ko">0</span> · <span class="tm">${d.sec}</span> s</p><div class="ptp-parola"></div><div class="ptp-bott"></div></div>`;
      const par = root.querySelector('.ptp-parola'), bt = root.querySelector('.ptp-bott');
      const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
      const nuova = () => {
        const t = r(0, 3); let a, b, txt;
        if (t === 0) { a = r(2, 20); b = r(2, 20); giusto = a + b; txt = `${a} + ${b}`; }
        else if (t === 1) { a = r(10, 30); b = r(1, a - 1); giusto = a - b; txt = `${a} − ${b}`; }
        else if (t === 2) { a = r(2, 9); b = r(2, 9); giusto = a * b; txt = `${a} × ${b}`; }
        else { b = r(2, 9); giusto = r(2, 9); a = b * giusto; txt = `${a} : ${b}`; }
        const opz = new Set([giusto]); while (opz.size < 4) { const v = giusto + r(-5, 5); if (v >= 0) opz.add(v); }
        par.textContent = txt;
        const C = ['#FF5A5F', '#2DBE6C', '#3E7BF7', '#F5B800'];
        bt.innerHTML = [...opz].sort(() => Math.random() - .5).map((v, i) => `<button data-v="${v}" style="--c:${C[i]}">${v}</button>`).join('');
        bt.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => {
          e.preventDefault(); if (fine) return;
          if (Number(b.dataset.v) === giusto) { ok++; api.vibrate(10); } else { ko++; api.vibrate([60]); par.classList.remove('no'); void par.offsetWidth; par.classList.add('no'); }
          root.querySelector('.ok').textContent = ok; root.querySelector('.ko').textContent = ko;
          api.send({ a: 'calcolo', ok, ko }); nuova();
        }));
      };
      nuova();
      const t0 = performance.now();
      const iv = setInterval(() => { const rr = Math.max(0, d.sec - (performance.now() - t0) / 1000); root.querySelector('.tm').textContent = Math.ceil(rr); if (rr <= 0 && !fine) { fine = true; clearInterval(iv); api.send({ a: 'calcolo', ok, ko, fine: true }); par.textContent = `${ok - ko} punti!`; bt.innerHTML = ''; } }, 200);
      pulizia.push(() => clearInterval(iv));
    } else if (view === 'mg-gregge') {
      root.innerHTML = `<div class="ptp ptp-greg"><p class="ptp-t">🐑 Domanda ${d.giro}/3</p><h1>${esc(d.dom)}</h1><p>Scegli quello che sceglieranno gli altri!</p>
        <div class="ptp-gopz">${d.opz.map((o, k) => `<button data-k="${k}">${esc(o)}</button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-k]').forEach(x => { x.disabled = true; x.classList.toggle('sel', x === b); }); api.vibrate(30); api.send({ a: 'gregge', k: Number(b.dataset.k) }); });
    } else if (view === 'mg-incassa') {
      root.innerHTML = `<div class="ptp ptp-inc"><p class="ptp-t">💰 Giro ${d.giro}/3</p><p>Il bottino sale sulla TV… ma può esplodere!</p><button class="ptp-incb">💰<b>INCASSA!</b></button></div>`;
      const b = root.querySelector('.ptp-incb');
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; api.vibrate([40, 30, 40]); api.send({ a: 'incassa' }); b.innerHTML = '⏳<b>…</b>'; });
    } else if (view === 'mg-simon') {
      const COL = ['#FF5A5F', '#3BC47E', '#3E8EF7', '#FFC83D'];
      let i = 0, fine = false; const t0 = performance.now(); T.seq = d.seq;
      root.innerHTML = `<div class="ptp ptp-simon"><p class="ptp-t">🧠 Rifai la sequenza: <span class="k">0</span>/${d.n}</p><div class="ptp-quattro">${COL.map((c, k) => `<button data-k="${k}" style="--c:${c}"></button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-k]').forEach(b => b.addEventListener('pointerdown', e => {
        e.preventDefault(); if (fine) return;
        const k = Number(b.dataset.k); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); api.vibrate(15);
        if (k !== d.seq[i]) { fine = true; api.vibrate([200]); root.querySelector('.ptp-t').textContent = '❌ Sbagliato!'; api.send({ a: 'simon', ok: false }); return; }
        i++; root.querySelector('.k').textContent = i;
        if (i >= d.n) { fine = true; root.querySelector('.ptp-t').textContent = '✅ Giusto!'; api.send({ a: 'simon', ok: true, ms: Math.round(performance.now() - t0) }); }
      }));
    } else if (view === 'mg-scommessa') {
      // 🏇 scegli il corridore e quanti gettoni puntare
      let r = null, n = Math.ceil(d.gettoni / 2), mandata = false;
      const t0 = performance.now();
      root.innerHTML = `<div class="ptp ptp-scom"><p class="ptp-t">🏇 Corsa di ${esc(d.tema)} · <span class="tm">${d.sec}</span> s</p><h1>Su chi punti?</h1>
        <div class="ptp-corr">${d.racers.map(c => `<button data-r="${c.i}" style="--c:${c.col}"><i>${c.i + 1}</i><span>${c.e}</span><b>${esc(c.nome)}</b></button>`).join('')}</div>
        <div class="ptp-punt"><button data-d="-1">−</button><div><b class="n">${n}</b> 💰<small>restano <span class="resta">${d.gettoni - n}</span> per sabotare</small></div><button data-d="1">＋</button></div>
        <button class="btn big giallo ptp-ok" disabled>💰 Scegli un corridore</button></div>`;
      const ok = root.querySelector('.ptp-ok');
      const agg = () => {
        root.querySelector('.n').textContent = n; root.querySelector('.resta').textContent = d.gettoni - n;
        root.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('sel', Number(b.dataset.r) === r));
        ok.disabled = r === null;
        ok.textContent = r === null ? '💰 Scegli un corridore' : `${mandata ? '✅ Puntati' : '💰 Punta'} ${n} su ${d.racers[r].nome}`;
        ok.classList.toggle('menta', mandata); ok.classList.toggle('giallo', !mandata);
      };
      root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { r = Number(b.dataset.r); mandata = false; api.vibrate(15); agg(); });
      root.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { n = Math.max(1, Math.min(d.gettoni, n + Number(b.dataset.d))); mandata = false; api.vibrate(10); agg(); });
      ok.onclick = () => { if (r === null) return; mandata = true; api.send({ a: 'punta', r, n }); api.vibrate(40); api.sfx.pop(); agg(); };
      const iv = setInterval(() => { const x = root.querySelector('.tm'); if (x) x.textContent = Math.max(0, Math.ceil(d.sec - (performance.now() - t0) / 1000)); }, 250);
      pulizia.push(() => clearInterval(iv));
    } else if (view === 'mg-sabota') {
      // 🍌 pannello sabotaggio: i gettoni li conta anche la TV
      let g = d.g, pausa = false;
      root.innerHTML = `<div class="ptp ptp-sab"><p class="ptp-t">🏇 Guarda la corsa sulla TV!</p>
        <div class="ptp-borsa">💰 <b>${g}</b> <small>gettoni</small></div>
        ${d.mio ? `<div class="ptp-mio" style="--c:${d.mio.col}"><i>${d.mio.i + 1}</i><span>${d.mio.e}</span><b>Hai puntato su ${esc(d.mio.nome)}</b></div>` : '<p>Non hai puntato: puoi solo tirare bucce 😈</p>'}
        ${d.mio ? `<button class="ptp-sb boost" data-a="boost"><span>🚀</span><b>Boost al mio!</b><small>${d.boost} 💰</small></button>` : ''}
        <button class="ptp-sb buccia" data-a="buccia"><span>🍌</span><b>Buccia al primo!</b><small>${d.buccia} 💰</small></button></div>`;
      const agg = () => {
        root.querySelector('.ptp-borsa b').textContent = g;
        root.querySelectorAll('[data-a]').forEach(b => b.disabled = pausa || g < d[b.dataset.a]);
      };
      root.querySelectorAll('[data-a]').forEach(b => b.addEventListener('pointerdown', e => {
        e.preventDefault(); const k = b.dataset.a;
        if (pausa || g < d[k]) return;
        g -= d[k]; pausa = true; agg();
        api.send({ a: k }); api.vibrate(k === 'buccia' ? [40, 30, 80] : 50); api.sfx.pop();
        b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
        const t = setTimeout(() => { pausa = false; agg(); }, 1000); pulizia.push(() => clearTimeout(t));
      }));
      agg();
    } else if (view === 'mg-fine') {
      root.innerHTML = `<div class="ptp ptp-msg"><div class="ptp-big">${['🥇', '🥈', '🥉'][d.pos - 1] || '🙂'}</div><h1>${d.pos}° posto</h1><p>${esc(d.testo)}</p>${d.bonus ? `<p class="ptp-bonus">${d.punti ? `+${d.bonus} ${d.bonus === 1 ? 'punto' : 'punti'} in classifica!` : `+${d.bonus} passi bonus per il dado!`}</p>` : ''}</div>`;
    }
  },
};
