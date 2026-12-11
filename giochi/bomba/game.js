// ============================================================
//  BOMBA 💣  — disinnesco COOPERATIVO
//  Un artificiere (a turno) ha la bomba sul telefono e la vede sulla
//  TV, ma NON sa come si disinnesca. Gli altri hanno sul telefono
//  le pagine del manuale (divise tra loro) e NON possono toccare
//  la bomba. Si parla, si urla, si taglia il filo giusto.
//  Moduli: fili, pulsante, simboli, interruttori. 3 errori = BOOM.
//  Le regole sono scritte UNA volta qui sotto (testo + funzione).
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const caso = a => a[Math.floor(Math.random() * a.length)];
const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

// ---------------- regole (condivise TV + manuale) ----------------
const COLORI = { rosso: '#FF4D4D', blu: '#3E8BFF', giallo: '#FFD23C', bianco: '#F4F4F4', nero: '#2B2B2B' };
const NOMI_COL = { rosso: 'ROSSO', blu: 'BLU', giallo: 'GIALLO', bianco: 'BIANCO', nero: 'NERO' };
const ORD = ['primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto'];
const ultimaCifra = s => Number([...s].reverse().find(c => /\d/.test(c)));

function soluzioneFili(c, ser) {
  const n = c.length, conta = col => c.filter(x => x === col).length, ultimo = col => c.lastIndexOf(col);
  if (n === 3) { if (!c.includes('blu')) return 0; if (c[2] === 'nero') return 2; return 1; }
  if (n === 4) { if (conta('rosso') >= 2) return ultimo('rosso'); if (ultimaCifra(ser) % 2 === 0) return 1; const g = c.indexOf('giallo'); return g >= 0 ? g : 2; }
  if (n === 5) { if (c[0] === c[4]) return 2; if (!c.includes('bianco')) return 3; return ultimo('bianco'); }
  if (conta('nero') === 1) { const i = c.indexOf('nero'); return i === 5 ? 0 : i + 1; }
  if (conta('blu') > conta('rosso')) return 4;
  return 1;
}
const MANUALE_FILI = [
  ['3 FILI', ['Se NON c\'è nessun filo BLU → taglia il PRIMO.', 'Altrimenti, se l\'ultimo filo è NERO → taglia l\'ULTIMO.', 'Altrimenti → taglia quello in MEZZO.']],
  ['4 FILI', ['Se ci sono 2 o più fili ROSSI → taglia l\'ULTIMO ROSSO.', 'Altrimenti, se il NUMERO DI SERIE finisce con una cifra PARI → taglia il SECONDO.', 'Altrimenti → taglia il primo GIALLO (se non c\'è, il TERZO).']],
  ['5 FILI', ['Se il primo e l\'ultimo filo sono dello STESSO colore → taglia il TERZO.', 'Altrimenti, se NON c\'è nessun filo BIANCO → taglia il QUARTO.', 'Altrimenti → taglia l\'ULTIMO BIANCO.']],
  ['6 FILI', ['Se c\'è UN SOLO filo NERO → taglia quello SUBITO DOPO il nero (se il nero è l\'ultimo, taglia il PRIMO).', 'Altrimenti, se ci sono più fili BLU che ROSSI → taglia il QUINTO.', 'Altrimenti → taglia il SECONDO.']],
];

const P_COL = ['rosso', 'blu', 'giallo', 'bianco'];
const P_SCR = ['PREMI', 'TIENI', 'BOOM', 'ANNULLA'];
function pulsanteDaTenere(colore, scritta) {
  if (scritta === 'BOOM') return false;
  if (colore === 'blu') return true;
  if (colore === 'rosso' && scritta === 'TIENI') return false;
  if (scritta === 'TIENI') return true;
  return false;
}
const cifraStriscia = s => s === 'bianco' ? '1' : s === 'giallo' ? '5' : '4';
const MANUALE_PULSANTE = [
  'Se c\'è scritto BOOM → premi e LASCIA SUBITO.',
  'Altrimenti, se il pulsante è BLU → TIENILO PREMUTO.',
  'Altrimenti, se è ROSSO con scritto TIENI → premi e LASCIA SUBITO.',
  'Altrimenti, se c\'è scritto TIENI → TIENILO PREMUTO.',
  'Altrimenti → premi e LASCIA SUBITO.',
];
const MANUALE_STRISCIA = ['Tenendolo premuto si accende una STRISCIA colorata:', 'BIANCA → lascia quando nel timer c\'è un 1', 'GIALLA → lascia quando nel timer c\'è un 5', 'qualsiasi altro colore → lascia quando nel timer c\'è un 4'];

const COLONNE = [
  ['🐙', '🔺', '🌀', '🍄', '⚓', '🦷'],
  ['🌀', '🎲', '🐙', '🪐', '🔔', '🧲'],
  ['🎲', '🦷', '🌵', '🪐', '🧿', '🍄'],
  ['🔔', '⚓', '🧿', '🦴', '🌵', '🎈'],
  ['🧲', '🦴', '🔺', '🎈', '🪁', '🌙'],
];

const INTERRUTTORI = [
  ['A–E', [1, 0, 1, 0, 1]], ['F–J', [1, 1, 0, 0, 1]], ['K–O', [0, 1, 1, 0, 0]], ['P–T', [1, 0, 0, 1, 1]], ['U–Z', [0, 0, 1, 1, 0]],
];
function obiettivoInterruttori(ser) {
  const l = ser[0], i = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(l);
  let p = INTERRUTTORI[Math.min(4, Math.floor(i / 5))][1].map(Boolean);
  if (ser.includes('7')) p = p.map(x => !x);
  return p;
}
const MANUALE_INTERRUTTORI = 'Guarda la PRIMA LETTERA del numero di serie e metti gli interruttori così (↑ = su, ↓ = giù), poi premi CONFERMA. Se nel numero di serie c\'è un 7, fai TUTTO AL CONTRARIO.';

let TENENDO = false;   // telefono: il dito è sul pulsante → non ridisegnare (si perderebbe il rilascio)
const TIPI = ['fili', 'pulsante', 'simboli', 'interruttori'];
const NOME_MOD = { fili: '✂️ Fili', pulsante: '🔴 Pulsante', simboli: '🔣 Simboli', interruttori: '🎚️ Interruttori' };

function nuovoSeriale() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXZ', D = '0123456789';
  return caso(L) + Array.from({ length: 4 }, () => caso(Math.random() < .5 ? L : D)).join('') + caso(D);
}
function nuovoModulo(tipo, ser) {
  if (tipo === 'fili') {
    const n = 3 + Math.floor(Math.random() * 4);
    const colori = Array.from({ length: n }, () => caso(Object.keys(COLORI)));
    return { tipo, colori, giusto: soluzioneFili(colori, ser), tagliati: [] };
  }
  if (tipo === 'pulsante') {
    const colore = caso(P_COL), scritta = caso(P_SCR);
    return { tipo, colore, scritta, tieni: pulsanteDaTenere(colore, scritta), striscia: null };
  }
  if (tipo === 'simboli') {
    for (let k = 0; k < 50; k++) {
      const col = caso(COLONNE), ordine = shuffle(col).slice(0, 4);
      const altre = COLONNE.filter(c => c !== col && ordine.every(s => c.includes(s)));
      if (altre.length) continue;
      const giusto = col.filter(s => ordine.includes(s));
      return { tipo, mostrati: shuffle(ordine), giusto, premuti: [] };
    }
  }
  const obiettivo = obiettivoInterruttori(ser);
  let stato; do { stato = Array.from({ length: 5 }, () => Math.random() < .5); } while (stato.every((x, i) => x === obiettivo[i]));
  return { tipo: 'interruttori', stato, obiettivo };
}

let TOK = 0;
let PAG = { seriale: null, i: 0, risolti: [] };   // telefono dell'artificiere: modulo mostrato

export default {
  nome: 'Bomba!',
  icona: '💣',
  colore: '#FF6B4D',
  descrizione: 'Uno ha la bomba, gli altri il manuale. Parlate in fretta e tagliate il filo giusto prima del BOOM!',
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

    let nRound = 3, minuti = 4, moduliIniziali = 2;
    let fase = 'impostazioni', round = 0, giocanti = [], artIdx = -1, art = null;
    let ser = '', moduli = [], errori = 0, resto = 0, inPausa = false, tInt = null, tieniDa = null;
    const salvate = new Map();

    const pulisci = () => clearInterval(tInt);

    // ---------------- impostazioni ----------------
    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null);
      const n = ctx.players().filter(conTel).length;
      ctx.stage.innerHTML = `<div class="bo"><div class="bo-setup">
        <h1 class="bo-logo">💣 Bomba!</h1>
        <p class="bo-sub">Uno disinnesca, gli altri leggono il manuale. <b>Nessuno vede tutto.</b></p>
        <div class="bo-row">
          <div class="bo-box"><h3>Bombe</h3><div class="bo-seg">${[3, 5, 8].map(k => `<button class="${nRound === k ? 'on' : ''}" data-r="${k}">${k}</button>`).join('')}</div></div>
          <div class="bo-box"><h3>Tempo</h3><div class="bo-seg">${[3, 4, 5].map(k => `<button class="${minuti === k ? 'on' : ''}" data-t="${k}">${k} min</button>`).join('')}</div></div>
          <div class="bo-box"><h3>Difficoltà</h3><div class="bo-seg">${[[2, 'Facile'], [3, 'Media'], [4, 'Pazza']].map(([k, t]) => `<button class="${moduliIniziali === k ? 'on' : ''}" data-d="${k}">${t}</button>`).join('')}</div></div>
        </div>
        ${n < 2 ? `<p class="bo-warn">Servono almeno 2 telefoni (ora ${n})</p>` : ''}
        <button class="btn big corallo" data-a="via">💣 Arma la prima bomba</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-r]').forEach(b => b.onclick = () => azione('r:' + b.dataset.r));
      S.querySelectorAll('[data-t]').forEach(b => b.onclick = () => azione('t:' + b.dataset.t));
      S.querySelectorAll('[data-d]').forEach(b => b.onclick = () => azione('d:' + b.dataset.d));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Bomba · impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Arma la bomba', icon: '💣', style: 'corallo' },
        { id: 'r:' + ({ 3: 5, 5: 8, 8: 3 }[nRound]), label: `Bombe: ${nRound}`, icon: '🔢', style: 'panna' },
        { id: 't:' + ({ 3: 4, 4: 5, 5: 3 }[minuti]), label: `Tempo: ${minuti} min`, icon: '⏱️', style: 'panna' },
        { id: 'd:' + ({ 2: 3, 3: 4, 4: 2 }[moduliIniziali]), label: `Difficoltà: ${{ 2: 'facile', 3: 'media', 4: 'pazza' }[moduliIniziali]}`, icon: '🌶️', style: 'panna' },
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
      ser = nuovoSeriale();
      const n = Math.min(4, moduliIniziali + Math.floor((round - 1) / 2));
      moduli = shuffle(TIPI).slice(0, n).map(t => ({ ...nuovoModulo(t, ser), risolto: false }));
      errori = 0; resto = minuti * 60; tieniDa = null; inPausa = false;
      fase = 'intro';
      ctx.setControls([]);
      for (const p of giocanti) ctx.phoneWait(p.id, p.id === art.id ? { title: 'Disinneschi TU! ✂️', text: 'Preparati: la bomba arriva sul tuo telefono', emoji: '💣' } : { title: `Disinnesca ${art.name}`, text: 'Tu avrai il MANUALE: leggilo ad alta voce!', emoji: '📖' });
      await ctx.intermezzo('round', { titolo: `💣 Bomba ${round} di ${nRound}`, sottotitolo: `✂️ Disinnesca ${art.name}`, durata: 3200 });
      if (fase !== 'intro') return;
      fase = 'gioco';
      // manuale diviso tra gli esperti
      const esperti = giocanti.filter(p => p.id !== art.id);
      const pagine = new Map(esperti.map(p => [p.id, []]));
      moduli.forEach((m, i) => { pagine.get(esperti[i % esperti.length].id).push(m.tipo); });
      // se ci sono più esperti che moduli, gli altri ricevono una copia di qualcosa
      esperti.forEach((p, i) => { if (!pagine.get(p.id).length) pagine.get(p.id).push(moduli[i % moduli.length].tipo); });
      for (const p of esperti) ctx.sendTo(p.id, 'manuale', { pagine: pagine.get(p.id), art: art.name });
      sfx.whoosh();
      disegna(); mandaBomba();
      pulisci();
      tInt = setInterval(() => {
        if (inPausa || fase !== 'gioco') return;
        resto--;
        const t = ctx.stage.querySelector('.bo-timer'); if (t) t.textContent = mmss(resto);
        if (resto <= 30) sfx.tick?.();
        if (resto <= 0) esplodi();
      }, 1000);
      ctx.setControls([{ id: 'boom', label: 'Fai esplodere (arrendersi)', icon: '💥', style: 'corallo' }, { id: 'piu', label: '+30 secondi', icon: '⏱️', style: 'panna' }]);
      ctx.setQuestion({ titolo: `💣 Bomba ${round} · seriale ${ser}`, elenco: moduli.map(m => ({ t: `${NOME_MOD[m.tipo]}: ${soluzioneTesto(m)}`, ok: m.risolto })) });
    }
    function soluzioneTesto(m) {
      if (m.tipo === 'fili') return `taglia il ${ORD[m.giusto]} (${NOMI_COL[m.colori[m.giusto]]})`;
      if (m.tipo === 'pulsante') return m.tieni ? 'tieni premuto' : 'premi e lascia';
      if (m.tipo === 'simboli') return m.giusto.join(' ');
      return m.obiettivo.map(x => x ? '↑' : '↓').join(' ');
    }

    // stato pubblico (TV + telefono dell'artificiere)
    const pubblico = () => moduli.map((m, i) => {
      const b = { i, tipo: m.tipo, risolto: m.risolto };
      if (m.tipo === 'fili') Object.assign(b, { colori: m.colori, tagliati: m.tagliati });
      if (m.tipo === 'pulsante') Object.assign(b, { colore: m.colore, scritta: m.scritta, striscia: m.striscia });
      if (m.tipo === 'simboli') Object.assign(b, { mostrati: m.mostrati, premuti: m.premuti });
      if (m.tipo === 'interruttori') Object.assign(b, { stato: m.stato });
      return b;
    });
    const mandaBomba = () => ctx.sendTo(art.id, 'bomba', { moduli: pubblico(), errori, seriale: ser });

    function disegnaModulo(m) {
      let dentro = '';
      if (m.tipo === 'fili') dentro = `<div class="bo-fili">${m.colori.map((c, i) => `<div class="bo-filo ${m.tagliati.includes(i) ? 'tagliato' : ''}" style="--c:${COLORI[c]}"><span>${i + 1}</span><i></i></div>`).join('')}</div>`;
      if (m.tipo === 'pulsante') dentro = `<div class="bo-puls"><div class="bo-tasto" style="--c:${COLORI[m.colore]}"><b>${m.scritta}</b></div><div class="bo-striscia" style="--c:${m.striscia ? COLORI[m.striscia] : '#333'}"></div></div>`;
      if (m.tipo === 'simboli') dentro = `<div class="bo-simb">${m.mostrati.map(s => `<span class="${m.premuti.includes(s) ? 'ok' : ''}">${s}</span>`).join('')}</div>`;
      if (m.tipo === 'interruttori') dentro = `<div class="bo-int">${m.stato.map(x => `<span class="${x ? 'su' : 'giu'}"><i></i></span>`).join('')}</div>`;
      return `<div class="bo-mod ${m.risolto ? 'ok' : ''}" data-i="${moduli.indexOf(m)}"><div class="bo-led"></div><h4>${NOME_MOD[m.tipo]}</h4>${dentro}</div>`;
    }
    function disegna() {
      ctx.stage.innerHTML = `<div class="bo bo-gioco">
        <div class="bo-chi">${renderBust(art.avatar, { size: 70 })}<span>✂️ Disinnesca <b>${esc(art.name)}</b> · 📖 gli altri hanno il manuale</span></div>
        <div class="bo-cassa">
          <div class="bo-testa">
            <div class="bo-seriale"><small>N. DI SERIE</small><b>${ser}</b></div>
            <div class="bo-timer ${resto <= 30 ? 'poco' : ''}">${mmss(resto)}</div>
            <div class="bo-errori">${[0, 1, 2].map(i => `<span class="${i < errori ? 'su' : ''}">✕</span>`).join('')}</div>
          </div>
          <div class="bo-moduli n${moduli.length}">${moduli.map(disegnaModulo).join('')}</div>
        </div>
      </div>`;
      ctx.setInfo(`Bomba ${round}/${nRound} · ${moduli.filter(m => m.risolto).length}/${moduli.length} moduli · ${errori} errori`);
    }
    function aggiorna() {
      disegna(); mandaBomba();
      ctx.setQuestion({ titolo: `💣 Bomba ${round} · seriale ${ser}`, elenco: moduli.map(m => ({ t: `${NOME_MOD[m.tipo]}: ${soluzioneTesto(m)}`, ok: m.risolto })) });
    }

    function sbaglio() {
      errori++; resto = Math.max(1, resto - 15);
      sfx.buzzer?.() || sfx.wrong();
      ctx.stage.querySelector('.bo-cassa')?.classList.add('scossa');
      setTimeout(() => ctx.stage.querySelector('.bo-cassa')?.classList.remove('scossa'), 600);
      if (errori >= 3) return esplodi();
      aggiorna();
    }
    function giusto(m) {
      m.risolto = true; sfx.correct?.() || sfx.pop();
      if (moduli.every(x => x.risolto)) return salvi();
      aggiorna();
    }

    function input(p, d) {
      if (fase !== 'gioco' || p.id !== art.id) return;
      const m = moduli[d.i]; if (!m || m.risolto) return;
      if (m.tipo === 'fili' && d.a === 'taglia') {
        const k = Number(d.k); if (m.tagliati.includes(k) || !(k >= 0 && k < m.colori.length)) return;
        m.tagliati.push(k); sfx.click?.();
        return k === m.giusto ? giusto(m) : sbaglio();
      }
      if (m.tipo === 'pulsante') {
        if (d.a === 'giu') {
          tieniDa = { i: d.i, t: performance.now() };
          setTimeout(() => { if (tieniDa?.i === d.i && fase === 'gioco') { m.striscia = caso(['bianco', 'giallo', 'blu', 'rosso']); aggiorna(); } }, 700);
        } else if (d.a === 'su' && tieniDa?.i === d.i) {
          const tenuto = performance.now() - tieniDa.t > 650;
          tieniDa = null;
          const striscia = m.striscia; m.striscia = null;
          if (!m.tieni) return tenuto ? sbaglio() : giusto(m);
          if (!tenuto || !striscia) return sbaglio();
          return mmss(resto).includes(cifraStriscia(striscia)) ? giusto(m) : sbaglio();
        }
        return;
      }
      if (m.tipo === 'simboli' && d.a === 'simbolo') {
        if (!m.mostrati.includes(d.s) || m.premuti.includes(d.s)) return;
        if (m.giusto[m.premuti.length] === d.s) { m.premuti.push(d.s); sfx.pop(); return m.premuti.length === 4 ? giusto(m) : aggiorna(); }
        m.premuti = []; return sbaglio();
      }
      if (m.tipo === 'interruttori') {
        if (d.a === 'leva') { const k = Number(d.k); if (k >= 0 && k < 5) { m.stato[k] = !m.stato[k]; sfx.click?.(); aggiorna(); } return; }
        if (d.a === 'conferma') return m.stato.every((x, i) => x === m.obiettivo[i]) ? giusto(m) : sbaglio();
      }
    }

    async function esplodi() {
      if (fase !== 'gioco') return;
      pulisci(); fase = 'esito';
      sfx.buzzer?.();
      ctx.stage.innerHTML = `<div class="bo bo-boom"><div class="bo-esplo">💥</div><h1>BOOOM!</h1><p>${errori >= 3 ? 'Tre errori…' : resto <= 0 ? 'Il tempo è finito…' : 'Vi siete arresi…'} ${esc(art.name)} è ricoperto di fuliggine 🫥</p></div>`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'BOOOM! 💥', text: 'La bomba è esplosa', emoji: '💥', mood: 'triste' });
      await dopo();
    }
    async function salvi() {
      pulisci(); fase = 'esito';
      const pt = 2 + (errori === 0 ? 1 : 0);
      for (const p of giocanti) ctx.addPoints(p.id, pt);
      salvate.set(art.id, (salvate.get(art.id) || 0) + 1);
      sfx.fanfare?.(); ctx.confetti?.();
      ctx.stage.innerHTML = `<div class="bo bo-salvi"><div class="bo-esplo">😮‍💨</div><h1>DISINNESCATA!</h1><p>Con ${mmss(resto)} ancora sul timer${errori === 0 ? ' e <b>zero errori</b>' : ''}: +${pt} a tutti</p>${renderBust(art.avatar, { size: 160, emote: 'esulta' })}</div>`;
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
        if (id.startsWith('t:')) { minuti = Number(id.slice(2)) || 4; sfx.click(); return impostazioni(); }
        if (id.startsWith('d:')) { moduliIniziali = Number(id.slice(2)) || 2; sfx.click(); return impostazioni(); }
      }
      switch (id) {
        case 'via': case 'next': if (fase === 'impostazioni') { round = 0; artIdx = -1; nuovaBomba(); } break;
        case 'boom': esplodi(); break;
        case 'piu': if (fase === 'gioco') resto += 30; break;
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
          const esperti = giocanti.filter(x => x.id !== art.id);
          const i = esperti.findIndex(x => x.id === p.id);
          ctx.sendTo(p.id, 'manuale', { pagine: moduli.filter((m, k) => k % esperti.length === i).map(m => m.tipo).concat(i >= moduli.length ? [moduli[i % moduli.length].tipo] : []), art: art.name });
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
      const pag = t => {
        if (t === 'fili') return `<section><h2>✂️ Fili</h2><p class="bop-n">Taglia UN SOLO filo. I fili si contano dall'alto (1) in giù.</p>${MANUALE_FILI.map(([tit, r]) => `<h4>${tit}</h4><ol>${r.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`).join('')}</section>`;
        if (t === 'pulsante') return `<section><h2>🔴 Pulsante</h2><ol>${MANUALE_PULSANTE.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="bop-n">${MANUALE_STRISCIA.map(esc).join('<br>')}</p></section>`;
        if (t === 'simboli') return `<section><h2>🔣 Simboli</h2><p class="bop-n">Solo UNA colonna contiene tutti e 4 i simboli della bomba. Premili nell'ordine in cui compaiono in quella colonna, dall'alto in basso.</p><div class="bop-col">${COLONNE.map((c, i) => `<div><b>${i + 1}</b>${c.map(s => `<span>${s}</span>`).join('')}</div>`).join('')}</div></section>`;
        return `<section><h2>🎚️ Interruttori</h2><p class="bop-n">${esc(MANUALE_INTERRUTTORI)}</p><table class="bop-tab">${INTERRUTTORI.map(([l, p]) => `<tr><td>${l}</td><td>${p.map(x => x ? '↑' : '↓').join(' ')}</td></tr>`).join('')}</table></section>`;
      };
      root.innerHTML = `<div class="bop bop-man"><div class="bop-tit">📖 Manuale di disinnesco</div><p class="bop-st">✂️ Disinnesca <b>${esc(d.art)}</b>: guarda la bomba sulla TV e dagli istruzioni!</p>${[...new Set(d.pagine)].map(pag).join('')}</div>`;
      api.vibrate([80, 40, 80]);
      return;
    }
    if (view === 'bomba') {
      if (TENENDO && root.querySelector('.bop-tasto')) {   // aggiorno solo la striscia
        const m = d.moduli.find(x => x.tipo === 'pulsante');
        const st = root.querySelector('.bop-striscia'); if (st && m) st.style.setProperty('--c', m.striscia ? COLORI[m.striscia] : '#444');
        if (m?.striscia) api.vibrate(40);
        return;
      }
      const prima = !root.querySelector('.bop-bomba');
      const mod = m => {
        let x = '';
        if (m.tipo === 'fili') x = `<div class="bop-fili">${m.colori.map((c, i) => `<button class="${m.tagliati.includes(i) ? 'tagliato' : ''}" data-i="${m.i}" data-a="taglia" data-k="${i}" style="--c:${COLORI[c]}" ${m.risolto || m.tagliati.includes(i) ? 'disabled' : ''}><span>${i + 1}</span><i></i><em>✂️</em></button>`).join('')}</div>`;
        if (m.tipo === 'pulsante') x = `<div class="bop-puls"><button class="bop-tasto" data-i="${m.i}" style="--c:${COLORI[m.colore]}" ${m.risolto ? 'disabled' : ''}><b>${m.scritta}</b></button><div class="bop-striscia" style="--c:${m.striscia ? COLORI[m.striscia] : '#444'}"></div></div>`;
        if (m.tipo === 'simboli') x = `<div class="bop-simb">${m.mostrati.map(s => `<button data-i="${m.i}" data-a="simbolo" data-s="${s}" class="${m.premuti.includes(s) ? 'ok' : ''}" ${m.risolto ? 'disabled' : ''}>${s}</button>`).join('')}</div>`;
        if (m.tipo === 'interruttori') x = `<div class="bop-int">${m.stato.map((v, k) => `<button data-i="${m.i}" data-a="leva" data-k="${k}" class="${v ? 'su' : 'giu'}" ${m.risolto ? 'disabled' : ''}><i></i></button>`).join('')}</div>${m.risolto ? '' : `<button class="btn panna bop-conf" data-i="${m.i}" data-a="conferma">✔️ Conferma</button>`}`;
        return `<div class="bop-mod ${m.risolto ? 'ok' : ''}"><h3>${NOME_MOD[m.tipo]} ${m.risolto ? '✅' : ''}</h3>${x}</div>`;
      };
      // un modulo alla volta, con le frecce: nuova bomba = si riparte dal primo;
      // modulo appena risolto = si passa da soli al prossimo da fare
      const n = d.moduli.length, tok = ++TOK;
      if (PAG.seriale !== d.seriale) PAG = { seriale: d.seriale, i: 0, risolti: [] };
      const appena = d.moduli.findIndex((m, k) => m.risolto && !PAG.risolti.includes(k));
      PAG.risolti = d.moduli.map((m, k) => m.risolto ? k : -1).filter(k => k >= 0);
      if (appena === PAG.i) { const prox = [...Array(n).keys()].map(k => (PAG.i + 1 + k) % n).find(k => !d.moduli[k].risolto); if (prox != null) setTimeout(() => { if (tok !== TOK) return; PAG.i = prox; api.vibrate(30); disegna(); }, 900); }
      PAG.i = Math.min(PAG.i, n - 1);
      const disegna = () => {
        root.innerHTML = `<div class="bop bop-bomba"><div class="bop-tit">💣 Disinneschi TU <span>${'✕'.repeat(d.errori)}</span></div>
          <p class="bop-st">Descrivi la bomba agli altri e fai quello che dicono. Seriale <b>${d.seriale}</b></p>
          <div class="bop-pag"><button class="bop-fr" data-p="-1" ${n < 2 ? 'disabled' : ''}>‹</button>
            <div class="bop-pall">${d.moduli.map((m, k) => `<button data-v="${k}" class="${k === PAG.i ? 'on' : ''} ${m.risolto ? 'ok' : ''}">${m.risolto ? '✅' : NOME_MOD[m.tipo].split(' ')[0]}</button>`).join('')}</div>
            <button class="bop-fr" data-p="1" ${n < 2 ? 'disabled' : ''}>›</button></div>
          ${mod(d.moduli[PAG.i])}
          <p class="bop-quanti">Modulo ${PAG.i + 1} di ${n} · risolti ${PAG.risolti.length}</p></div>`;
        root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { PAG.i = (PAG.i + Number(b.dataset.p) + n) % n; api.vibrate(12); disegna(); });
        root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { PAG.i = Number(b.dataset.v); api.vibrate(12); disegna(); });
        collega();
      };
      const collega = () => {
      root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { api.vibrate(25); api.send({ a: b.dataset.a, i: Number(b.dataset.i), k: b.dataset.k != null ? Number(b.dataset.k) : undefined, s: b.dataset.s }); });
      const t = root.querySelector('.bop-tasto');
      if (t) {
        const i = Number(t.dataset.i);
        let giu = false;
        const su = () => { if (!giu) return; giu = false; TENENDO = false; t.classList.remove('giu'); removeEventListener('pointerup', su); removeEventListener('pointercancel', su); api.send({ a: 'su', i }); };
        t.addEventListener('pointerdown', e => { e.preventDefault(); giu = true; TENENDO = true; t.classList.add('giu'); api.vibrate(30); api.send({ a: 'giu', i }); addEventListener('pointerup', su); addEventListener('pointercancel', su); });
        t.addEventListener('contextmenu', e => e.preventDefault());
      }
      };
      if (prima) api.vibrate([200, 80, 200]);
      disegna();
    }
  },
};
