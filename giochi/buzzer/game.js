// ============================================================
//  BUZZER 🔔
//  Un pulsantone su ogni telefono, da usare per qualsiasi gioco
//  inventato al momento (domande a voce, indovinelli, mimo…).
//  Modalità:
//   - 🥇 Solo il primo: vince il primo che preme, gli altri si
//     bloccano. "Sbagliato" lo esclude e riapre per gli altri.
//   - 📋 In ordine: tutti possono premere, la TV mette in fila
//     chi ha premuto con i distacchi dal primo.
//  Il GM (o la tastiera) apre/chiude i buzzer, dà Giusto (+punti)
//  o Sbagliato. Spazio = riapri.
//  Tasti sul Mac: spazio/invio riapri · G giusto · X sbagliato ·
//  C chiudi/apri · M cambia modalità.
// ============================================================
import { COLORI } from '../../js/avatar.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const sec = ms => (ms / 1000).toFixed(2).replace('.', ',');
// colore del pulsante: quello del mostrino, altrimenti uno fisso per giocatore
const TINTE = ['#FF7A6B', '#5ED6A8', '#63B8FF', '#B98BFF', '#FFD25C', '#FF8FB8', '#FFA45C', '#7FD3E8', '#9BE07A', '#E58CFF', '#F2B880', '#8FA8FF'];
const hashStr = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const tinta = p => COLORI[p?.avatar?.colore] || TINTE[hashStr(p?.id) % TINTE.length];

export default {
  nome: 'Buzzer',
  icona: '🔔',
  colore: '#FF7A6B',
  descrizione: 'Un pulsantone su ogni telefono per inventare i vostri giochi: chi preme per primo?',
  collegamento: true,
  strumento: true,          // non è una carta della lobby: si apre dal menu del GM o del capo lobby
  minGiocatori: 1,
  timerProprio: false,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;

    let modo = 'primo';       // primo | ordine
    let aperto = true;
    let punti = 1;            // punti per "Giusto"
    let giro = 0;
    let t0 = 0;               // quando si è aperto il giro
    let fila = [];            // [{ id, t }] in ordine di arrivo
    let fuori = new Set();    // esclusi in questo giro (sbagliato)
    let scelto = 0;           // in modo ordine: indice di chi sta rispondendo
    const vinte = new Map(), premuti = new Map();
    let tAuto = null;

    const conTel = p => p && !p.local && p.connected !== false;
    const P = id => ctx.player(id);
    const attivo = () => modo === 'primo' ? fila.find(f => !fuori.has(f.id)) : fila[scelto];

    // ======================================================
    //  DISEGNO
    // ======================================================
    function disegna(nuovo) {
      const tutti = ctx.players().filter(conTel);
      const a = attivo();
      let centro;
      if (!fila.length || (modo === 'primo' && !a)) {
        centro = `<div class="bz-attesa ${aperto ? 'aperto' : 'chiuso'}">
          <div class="bz-campana">${aperto ? '🔔' : '🔕'}</div>
          <h1>${aperto ? 'Buzzer aperti!' : 'Buzzer chiusi'}</h1>
          <p>${aperto ? (fuori.size ? 'Tocca agli altri: chi ci prova?' : 'Il primo che preme risponde') : 'Aspettate la domanda…'}</p>
        </div>`;
      } else if (modo === 'primo') {
        const p = P(a.id);
        centro = `<div class="bz-primo ${nuovo ? 'nuovo' : ''}" style="--c:${tinta(p)}">
          <div class="bz-raggi"></div>
          ${renderBust(p.avatar, { size: 300, emote: 'esulta' })}
          <h1>${esc(p.name)}</h1>
          <p>ha premuto per primo!</p>
        </div>`;
      } else {
        centro = `<div class="bz-ordine">
          <h2>📋 Ordine dei buzz</h2>
          <div class="bz-lista">${fila.map((f, i) => {
            const p = P(f.id); if (!p) return '';
            const st = fuori.has(f.id) ? 'no' : i === scelto ? 'ora' : '';
            return `<div class="bz-riga ${st} ${nuovo && i === fila.length - 1 ? 'nuovo' : ''}" style="--c:${tinta(p)}; animation-delay:${nuovo ? 0 : i * .05}s">
              <span class="pos">${i + 1}°</span>${renderBust(p.avatar, { size: i === 0 ? 84 : 64 })}
              <b>${esc(p.name)}</b><span class="t">${i === 0 ? '⚡ primo' : '+' + sec(f.t - fila[0].t) + ' s'}</span>
              ${fuori.has(f.id) ? '<span class="x">❌</span>' : i === scelto ? '<span class="x">🎤</span>' : ''}</div>`;
          }).join('')}</div>
        </div>`;
      }
      const chi = tutti.map(p => {
        const i = fila.findIndex(f => f.id === p.id);
        const st = fuori.has(p.id) ? 'fuori' : i >= 0 ? 'premuto' : '';
        return `<div class="bz-pl ${st}" style="--c:${tinta(p)}">${renderBust(p.avatar, { size: 58 })}<span>${esc(p.name)}</span>${i >= 0 && modo === 'ordine' ? `<i>${i + 1}</i>` : ''}</div>`;
      }).join('');
      ctx.stage.innerHTML = `<div class="bz">
        <div class="bz-top"><span class="bz-chip">${modo === 'primo' ? '🥇 Solo il primo' : '📋 In ordine'}</span><span class="bz-chip">Giro ${giro}</span><span class="bz-chip ${aperto ? 'on' : 'off'}">${aperto ? '🟢 Aperti' : '🔴 Chiusi'}</span></div>
        <div class="bz-centro">${centro}</div>
        <div class="bz-giocatori">${chi || '<p class="bz-vuoto">Collegate i telefoni dalla lobby per usare i buzzer</p>'}</div>
        <p class="bz-tasti">Spazio riapri · G giusto · X sbagliato · C chiudi/apri · M modalità</p>
      </div>`;
      ctx.markPlayers(Object.fromEntries(fila.map(f => [f.id, true])));
    }

    // ======================================================
    //  TELEFONI E iPad
    // ======================================================
    function statoDi(p) {
      const i = fila.findIndex(f => f.id === p.id), a = attivo();
      if (fuori.has(p.id)) return { stato: 'fuori' };
      if (i >= 0) return { stato: 'premuto', pos: i + 1, primo: a?.id === p.id, modo, dist: i > 0 ? sec(fila[i].t - fila[0].t) : null };
      if (modo === 'primo' && a) return { stato: 'preso', chi: P(a.id)?.name };
      if (!aperto) return { stato: 'chiuso' };
      return { stato: 'aperto' };
    }
    function inviaTutti() {
      for (const p of ctx.players().filter(conTel)) ctx.sendTo(p.id, 'buzz', { ...statoDi(p), giro, colore: tinta(p) });
    }
    function aggiornaGM() {
      const a = attivo(), pa = a && P(a.id);
      ctx.setInfo(`🔔 ${modo === 'primo' ? 'Solo il primo' : 'In ordine'} · ${aperto ? 'aperti' : 'chiusi'}${pa ? ` · risponde ${pa.name}` : ''}`);
      ctx.setQuestion({
        titolo: `🔔 Giro ${giro}`,
        testo: pa ? `Risponde: ${pa.name}` : aperto ? 'Buzzer aperti: aspettiamo il primo…' : 'Buzzer chiusi',
        elenco: fila.map((f, i) => ({ t: `${i + 1}° ${P(f.id)?.name || '?'}${i ? ` (+${sec(f.t - fila[0].t)} s)` : ''}${fuori.has(f.id) ? ' ❌' : ''}`, ok: !fuori.has(f.id) && a?.id === f.id })),
        nota: 'Giusto dà i punti e riapre. Sbagliato passa al prossimo (o riapre agli altri).',
      });
      ctx.setControls([
        ...(pa ? [
          { id: 'giusto', label: `Giusto (+${punti} a ${pa.name})`, icon: '✅', style: 'menta' },
          { id: 'sbagliato', label: 'Sbagliato', icon: '❌', style: 'corallo' },
        ] : []),
        { id: 'riapri', label: 'Riapri (nuovo giro)', icon: '🔄', style: 'lilla' },
        { id: 'apri', label: aperto ? 'Chiudi i buzzer' : 'Apri i buzzer', icon: aperto ? '🔴' : '🟢', style: 'panna' },
        { id: 'modo', label: modo === 'primo' ? 'Passa a: in ordine' : 'Passa a: solo il primo', icon: modo === 'primo' ? '📋' : '🥇', style: 'panna' },
        { id: 'punti', label: `Punti per risposta giusta: ${punti}`, icon: '⭐', style: 'panna' },
        { id: 'end', label: 'Fine', icon: '🏁', style: 'corallo' },
      ]);
    }
    const tutto = nuovo => { disegna(nuovo); inviaTutti(); aggiornaGM(); };

    // ======================================================
    //  AZIONI
    // ======================================================
    function nuovoGiro(apri = true) {
      clearTimeout(tAuto);
      giro++; fila = []; fuori = new Set(); scelto = 0;
      aperto = apri; t0 = performance.now();
      sfx.whoosh();
      tutto();
    }
    // conta il tempo di reazione misurato sul telefono (da quando gli si è aperto il pulsante al tocco),
    // non l'ordine di arrivo: chi ha la rete lenta non è più svantaggiato. Chi arriva entro FINESTRA ms dal primo
    // può ancora "scavalcarlo" se è stato davvero più veloce; dopo, il primo resta primo.
    const FINESTRA = 400;
    function buzz(p, d) {
      if (!aperto || fuori.has(p.id) || fila.some(f => f.id === p.id)) return;
      const arr = ctx.ora ? ctx.ora() : performance.now();
      const t = ctx.reazione ? t0 + ctx.reazione(d, t0) : arr;
      const inFinestra = fila.length && arr - fila[0].arr < FINESTRA;
      if (modo === 'primo' && attivo() && !(inFinestra && t < fila[0].t)) return;
      fila.push({ id: p.id, t, arr });
      if (inFinestra) fila.sort((a, b) => a.t - b.t);
      else if (fila.length > 1) fila = [fila[0], ...fila.slice(1).sort((a, b) => a.t - b.t)];
      if (modo === 'primo' && fila.length > 1) {
        // scavalcato: il vecchio primo diventa "troppo tardi" (tutto() aggiorna i telefoni)
        fila = [fila[0]];
      }
      premuti.set(p.id, (premuti.get(p.id) || 0) + 1);
      const i = fila.length - 1;
      // ogni giocatore ha la sua nota: il primo sente il buzzer pieno
      if (i === 0 || modo === 'primo') sfx.buzzer(); else sfx.pop();
      if (i === 0) { ctx.emote(p.id, 'esulta', 2000); ctx.confetti?.({ count: 25 }); }
      tutto(true);
    }
    function giusto() {
      const a = attivo(); if (!a) return;
      ctx.addPoints(a.id, punti);
      vinte.set(a.id, (vinte.get(a.id) || 0) + 1);
      sfx.correct(); ctx.confetti({ count: 70 }); ctx.emote(a.id, 'balla', 2500);
      ctx.sendTo(a.id, 'buzz', { stato: 'giusto', punti, giro, colore: tinta(P(a.id)) });
      aperto = false; disegna(); aggiornaGM();
      const sotto = ctx.stage.querySelector('.bz-primo p');
      if (sotto) sotto.outerHTML = `<div class="bz-esito ok">✅ Giusto! +${punti}</div>`;
      else ctx.stage.querySelector('.bz-centro')?.insertAdjacentHTML('beforeend', `<div class="bz-esito ok fisso">✅ Giusto! +${punti}</div>`);
      clearTimeout(tAuto); tAuto = setTimeout(() => ctx.alive && nuovoGiro(true), 2800);
    }
    function sbagliato() {
      const a = attivo(); if (!a) return;
      fuori.add(a.id);
      sfx.wrong(); ctx.emote(a.id, 'triste', 2000);
      if (modo === 'ordine') { scelto = fila.findIndex((f, i) => i > scelto && !fuori.has(f.id)); if (scelto < 0) scelto = fila.length; }
      tutto();
    }

    function azione(id) {
      switch (id) {
        case 'next': case 'riapri': nuovoGiro(true); break;
        case 'giusto': giusto(); break;
        case 'sbagliato': sbagliato(); break;
        case 'apri': aperto = !aperto; if (aperto) t0 = performance.now(); sfx.click(); tutto(); break;
        case 'modo': modo = modo === 'primo' ? 'ordine' : 'primo'; sfx.click(); nuovoGiro(aperto); break;
        case 'punti': punti = punti === 1 ? 2 : punti === 2 ? 3 : punti === 3 ? 5 : punti === 5 ? 10 : 1; sfx.click(); aggiornaGM(); break;
        case 'end': fine(); break;
      }
    }
    function fine() {
      clearTimeout(tAuto);
      const bv = Math.max(0, ...vinte.values());
      if (bv > 0) for (const [id, n] of vinte) if (n === bv) ctx.medaglia(id, { emoji: '🧠', nome: 'Cervellone', desc: `${n} ${n === 1 ? 'risposta giusta' : 'risposte giuste'}` });
      const bp = Math.max(0, ...premuti.values());
      if (bp > 0) for (const [id, n] of premuti) if (n === bp) ctx.medaglia(id, { emoji: '⚡', nome: 'Dito più veloce', desc: `${n} buzz` });
      ctx.setControls([]); ctx.setQuestion(null); ctx.markPlayers({});
      ctx.end();
    }

    nuovoGiro(true);

    return {
      onAction: azione,
      onInput(p, d) { if (d?.a === 'buzz') buzz(p, d); },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (k === 'g') giusto();
        else if (k === 'x') sbagliato();
        else if (k === 'c') azione('apri');
        else if (k === 'm') azione('modo');
        else if (k === 'r') azione('riapri');
      },
      onPlayerJoin(p) { disegna(); if (conTel(p)) ctx.sendTo(p.id, 'buzz', { ...statoDi(p), giro, colore: tinta(p) }); aggiornaGM(); },
      destroy() { clearTimeout(tAuto); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    if (view !== 'buzz') return;
    const root = api.root, esc = api.esc;
    const testo = {
      aperto: ['PREMI!', 'Tocca il pulsante più veloce che puoi'],
      chiuso: ['Aspetta…', 'Il game master non ha ancora aperto i buzzer'],
      preso: ['Troppo tardi!', `Ha premuto prima <b>${esc(d.chi || '')}</b>`],
      fuori: ['Sei fuori', 'Hai sbagliato: questo giro tocca agli altri'],
      giusto: [`+${d.punti}!`, 'Risposta giusta! 🎉'],
      premuto: d.primo ? ['Tocca a te!', d.modo === 'ordine' ? `Sei il ${d.pos}° · rispondi!` : 'Sei stato il primo: rispondi!']
        : [`${d.pos}°`, d.dist ? `+${esc(d.dist)} s dal primo` : 'In fila'],
    }[d.stato] || ['', ''];
    const attivo = d.stato === 'aperto';
    root.innerHTML = `<div class="bzp ${d.stato} ${d.primo ? 'primo' : ''}" style="--c:${d.colore || '#FF7A6B'}">
      <button class="bzp-btn" ${attivo ? '' : 'disabled'}><span>${attivo ? '🔔' : d.stato === 'premuto' ? (d.primo ? '🎤' : '⏳') : d.stato === 'giusto' ? '✅' : d.stato === 'fuori' ? '❌' : d.stato === 'preso' ? '😬' : '🔕'}</span></button>
      <h1>${testo[0]}</h1><p>${testo[1]}</p>
    </div>`;
    if (d.stato === 'premuto' && d.primo) api.vibrate([80, 40, 160]);
    if (d.stato === 'giusto') api.vibrate([60, 40, 60, 40, 200]);
    const b = root.querySelector('.bzp-btn');
    if (attivo) {
      let mandato = false;
      const premi = e => {
        e.preventDefault(); if (mandato) return; mandato = true;
        api.send({ a: 'buzz' }); api.vibrate(60);
        b.classList.add('giu'); b.disabled = true;
        root.querySelector('.bzp h1').textContent = '…';
      };
      b.addEventListener('pointerdown', premi);
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
  },
};
