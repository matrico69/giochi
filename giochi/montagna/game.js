// ============================================================
//  SOPRAVVIVENZA IN MONTAGNA 🏔️  — scelte a voto + traditore
//  7 giorni bloccati in una baita. Ogni giorno un imprevisto:
//  si vota dal telefono cosa fare. Cibo, fuoco, salute e morale
//  non devono MAI arrivare a zero. Ogni notte si consuma un po'.
//  Se attivo, uno di voi è il TRADITORE: di notte sabota in
//  segreto. Alla fine si vota chi è stato.
//  Eventi in eventi.json.
// ============================================================

import { mescolaNuovi, visto, giaVisto } from '../../js/mazzo.js';
import { renderBust as bustTel } from '../../js/avatar.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RIS = [['cibo', '🍖', 'Cibo'], ['calore', '🔥', 'Fuoco'], ['salute', '❤️', 'Salute'], ['morale', '😊', 'Morale']];
const MAX = 10, GIORNI = 7;

export default {
  nome: 'Sopravvivenza',
  corto: 'Sopravvivenza',
  icona: '🏔️',
  colore: '#7FD1AE',
  descrizione: 'Bloccati in una baita per 7 giorni: votate ogni scelta, gestite cibo e fuoco… e attenti al traditore!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const DATI = await ctx.loadJSON('eventi.json');
    const conTel = p => p && !p.local && p.connected !== false;
    const attendi = ms => new Promise(r => setTimeout(r, ms));

    let traditoreOn = true, durataVoto = 25;
    // 🔁 impostazioni ricordate per la rivincita
    ({ traditoreOn = traditoreOn, durataVoto = durataVoto } = ctx.ricordo || {});
    ctx.ricorda(() => ({ traditoreOn, durataVoto }));
    let fase = 'impostazioni', giocanti = [], traditore = null, giorno = 0;
    let ris = {}, mazzo = [], evento = null, voti = new Map(), tVoto = null, resto = 0, sab = null, inPausa = false;
    let sventato = false;
    let crisi = new Set(), ultimoSab = null;   // ⚠️ risorse a zero (al secondo controllo a zero si perde) · il traditore non ripete lo stesso sabotaggio
    let attivo = true;

    const pulisci = () => clearInterval(tVoto);

    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null);
      const n = ctx.players().filter(conTel).length;
      ctx.stage.innerHTML = `<div class="mo"><div class="mo-monti"></div><div class="mo-setup">
        <div class="mo-big">🏔️</div>
        <h1 class="mo-logo">Sopravvivenza</h1>
        <p class="mo-sub">${esc(DATI.intro)}</p>
        <div class="mo-row">
          <div class="mo-box"><h3>🕵️ Traditore segreto</h3><div class="mo-seg"><button class="${traditoreOn ? 'on' : ''}" data-t="1">Sì</button><button class="${traditoreOn ? '' : 'on'}" data-t="0">No</button></div><small>${n < 3 ? 'serve almeno 3 giocatori' : 'di notte sabota in segreto'}</small></div>
          <div class="mo-box"><h3>⏱️ Tempo per votare</h3><div class="mo-seg">${[20, 25, 40].map(k => `<button class="${durataVoto === k ? 'on' : ''}" data-d="${k}">${k} s</button>`).join('')}</div></div>
        </div>
        ${n < 2 ? `<p class="mo-warn">Servono almeno 2 telefoni (ora ${n})</p>` : ''}
        <button class="btn big menta" data-a="via">🏔️ Si parte</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-t]').forEach(b => b.onclick = () => azione('t:' + b.dataset.t));
      S.querySelectorAll('[data-d]').forEach(b => b.onclick = () => azione('d:' + b.dataset.d));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Sopravvivenza · impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Si parte', icon: '🏔️', style: 'menta' },
        { id: 't:' + (traditoreOn ? 0 : 1), label: `Traditore: ${traditoreOn ? 'sì' : 'no'}`, icon: '🕵️', style: 'panna' },
        { id: 'd:' + ({ 20: 25, 25: 40, 40: 20 }[durataVoto]), label: `Voto: ${durataVoto} s`, icon: '⏱️', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Sopravvivenza 🏔️', text: 'Preparate gli zaini…', emoji: '🎒' });
    }

    // ---------------- risorse ----------------
    function applica(eff = {}) {
      const delta = {};
      for (const [k] of RIS) if (eff[k]) { const prima = ris[k]; ris[k] = Math.max(0, Math.min(MAX, ris[k] + eff[k])); delta[k] = ris[k] - prima; }
      return delta;
    }
    const barre = () => `<div class="mo-ris">${RIS.map(([k, e, n]) => `<div class="mo-r ${ris[k] <= 2 ? 'poco' : ''}" data-k="${k}"><span class="e">${e}</span><div><small>${n}</small><div class="mo-pip">${Array.from({ length: MAX }, (_, i) => `<i class="${i < ris[k] ? 'su' : ''}"></i>`).join('')}</div></div><b>${ris[k]}</b></div>`).join('')}</div>`;
    const deltaHtml = d => Object.entries(d).filter(([, v]) => v).map(([k, v]) => `<span class="${v > 0 ? 'piu' : 'meno'}">${RIS.find(r => r[0] === k)[1]} ${v > 0 ? '+' : ''}${v}</span>`).join('') || '<span>niente cambia</span>';
    const morto = () => RIS.find(([k]) => ris[k] <= 0);
    // BILANCIAMENTO (14/12, 'un po' rotto'): una risorsa a zero NON uccide subito: è in CRISI. Se al controllo dopo
    // (fine giornata → mattino → fine giornata…) è ancora a zero, è finita. Simulazione: senza traditore ~60-90 % salvi,
    // col traditore ~20-45 % (prima: 0 %).
    function controlla() {
      const zero = RIS.filter(([k]) => ris[k] <= 0);
      const finita = zero.find(([k]) => crisi.has(k));
      crisi = new Set(zero.map(([k]) => k));
      return { finita, zero };
    }
    const avvisoCrisi = zero => zero.length ? `<div class="mo-esito ko mo-crisi">⚠️ ${zero.map(r => `${r[1]} ${r[2]}`).join(' e ')} A ZERO! Rimediate subito o è finita</div>` : '';

    // ---------------- partita ----------------
    async function inizia() {
      giocanti = ctx.players().filter(conTel);
      if (giocanti.length < 2) { sfx.wrong(); return impostazioni(); }
      ris = { cibo: 7, calore: 7, salute: 6, morale: 6 }; crisi = new Set(); ultimoSab = null;
      mazzo = mescolaNuovi('montagna', DATI.eventi).reverse(); giorno = 0;   // pop = prima gli eventi mai capitati sventato = false;
      traditore = traditoreOn && giocanti.length >= 3 ? giocanti[Math.floor(Math.random() * giocanti.length)] : null;
      fase = 'ruoli';
      ctx.stage.innerHTML = `<div class="mo mo-ruoli"><div class="mo-monti"></div><div class="mo-big">🎒</div><h1>Guardate il telefono di nascosto</h1><p>${traditore ? 'Uno di voi è il <b>TRADITORE</b>… 🕵️' : 'Niente traditori questa volta: tutti per uno!'}</p></div>`;
      for (const p of giocanti) ctx.sendTo(p.id, 'ruolo', { traditore: traditore?.id === p.id, conTraditore: !!traditore });
      ctx.setControls([{ id: 'next', label: 'Inizia il giorno 1', icon: '☀️', style: 'menta' }]);
      await ctx.waitNext();
      if (fase !== 'ruoli') return;
      prossimoGiorno();
    }

    async function prossimoGiorno() {
      if (!attivo) return;
      giorno++;
      if (giorno > GIORNI) return finale(true);
      evento = mazzo.pop() || shuffle(DATI.eventi)[0];
      visto('montagna', evento);
      voti = new Map(); resto = durataVoto; fase = 'voto';
      sfx.whoosh?.();
      ctx.stage.innerHTML = `<div class="mo mo-giorno"><div class="mo-monti"></div>
        <div class="mo-top"><div class="mo-gg">☀️ Giorno <b>${giorno}</b> di ${GIORNI}</div>${barre()}</div>
        <div class="mo-evento"><span class="e">${evento.emoji}</span><h2>${esc(evento.titolo)}</h2><p>${esc(evento.testo)}</p>
          <div class="mo-scelte">${evento.scelte.map((s, k) => `<div class="mo-s" data-k="${k}"><span>${s.e}</span><b>${esc(s.t)}</b><i class="mo-nv"></i></div>`).join('')}</div>
        </div>
        <div class="mo-sotto"><div class="mo-chi">${giocanti.map(p => `<div class="mo-p" data-id="${p.id}">${renderBust(p.avatar, { size: 54 })}<i>✅</i></div>`).join('')}</div><div class="mo-tempo">⏱️ <b>${resto}</b></div></div>
      </div>`;
      const dati = { giorno, titolo: evento.titolo, emoji: evento.emoji, testo: evento.testo, scelte: evento.scelte.map((s, k) => ({ k, e: s.e, t: s.t })) };
      for (const p of giocanti) ctx.sendTo(p.id, 'scelta', dati);
      ctx.setInfo(`Giorno ${giorno}: ${evento.titolo}`);
      ctx.setControls([{ id: 'chiudi', label: 'Chiudi il voto', icon: '🗳️', style: 'lilla' }]);
      pulisci();
      tVoto = setInterval(() => {
        if (inPausa) return;
        resto--;
        const t = ctx.stage.querySelector('.mo-tempo b'); if (t) t.textContent = resto;
        if (resto <= 0) esito();
      }, 1000);
    }
    function vota(p, k) {
      if (fase !== 'voto' || !evento?.scelte[k] || !giocanti.some(x => x.id === p.id)) return;
      voti.set(p.id, k); sfx.pop();
      ctx.stage.querySelector(`.mo-p[data-id="${p.id}"]`)?.classList.add('ok');
      ctx.phoneWait(p.id, { title: 'Voto dato 🗳️', text: 'Aspettiamo gli altri sopravvissuti…', emoji: '🏔️' });
      if (giocanti.filter(x => conTel(ctx.player(x.id))).every(x => voti.has(x.id))) setTimeout(esito, 700);
    }

    async function esito() {
      if (fase !== 'voto') return;
      pulisci(); fase = 'esito';
      const conta = evento.scelte.map((_, k) => [...voti.values()].filter(v => v === k).length);
      const max = Math.max(...conta);
      const top = conta.map((n, k) => n === max ? k : -1).filter(k => k >= 0);
      const k = top[Math.floor(Math.random() * top.length)];
      const s = evento.scelte[k];
      let eff, testo, fort = null;
      if (s.rischio) { fort = Math.random() < s.rischio.p; const r = fort ? s.rischio.ok : s.rischio.ko; eff = r.eff; testo = r.t; }
      else { eff = s.eff; testo = s.t2 || ''; }
      // conteggi sulle scelte
      ctx.stage.querySelectorAll('.mo-s').forEach((el, i) => { el.querySelector('.mo-nv').textContent = conta[i] ? `${conta[i]} 🗳️` : ''; el.classList.toggle('vinta', i === k); el.classList.toggle('persa', i !== k); });
      sfx.click?.();
      await attendi(1600);
      if (fase !== 'esito' || !ctx.alive) return;
      const delta = applica(eff);
      fort === null ? sfx.pop() : fort ? sfx.correct?.() : sfx.wrong?.();
      ctx.stage.querySelector('.mo-evento').insertAdjacentHTML('beforeend', `<div class="mo-esito ${fort === false ? 'ko' : 'ok'}">${fort === null ? '' : fort ? '🍀 ' : '💀 '}${esc(testo)}<div class="mo-delta">${deltaHtml(delta)}</div></div>`);
      ctx.stage.querySelector('.mo-top').innerHTML = `<div class="mo-gg">☀️ Giorno <b>${giorno}</b> di ${GIORNI}</div>${barre()}`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: `${s.e} ${s.t}`, text: testo, emoji: fort === false ? '💀' : '🏔️' });
      const c1 = controlla();
      if (c1.finita) { await attendi(3500); return finale(false, c1.finita); }
      if (c1.zero.length) { ctx.stage.querySelector('.mo-evento').insertAdjacentHTML('beforeend', avvisoCrisi(c1.zero)); sfx.wrong?.(); }
      ctx.setControls([{ id: 'next', label: 'Arriva la notte', icon: '🌙', style: 'lilla' }]);
      await ctx.waitNext();
      if (fase !== 'esito') return;
      notte();
    }

    async function notte() {
      fase = 'notte'; sab = null;
      ctx.stage.innerHTML = `<div class="mo mo-notte"><div class="mo-stelle"></div><div class="mo-big">🌙</div><h1>Notte ${giorno}</h1><p>Tutti dormono… ${traditore ? 'o quasi. 🕵️' : '💤'}</p></div>`;
      for (const p of giocanti) {
        if (traditore?.id === p.id) ctx.sendTo(p.id, 'notte', { azioni: DATI.sabotaggi.filter(x => x.id === 'niente' || x.id !== ultimoSab).map(x => ({ id: x.id, e: x.e, t: x.t })), giorno });
        else ctx.phoneWait(p.id, { title: 'Buonanotte 😴', text: 'Copritevi bene. Il traditore è sveglio?', emoji: '🌙' });
      }
      ctx.setControls([]);
      // il traditore ha 15 s; se non sceglie, notte tranquilla
      const t0 = Date.now();
      while (fase === 'notte' && !sab && Date.now() - t0 < (traditore ? 15000 : 3500)) await attendi(300);
      if (fase !== 'notte') return;
      await attendi(traditore ? 800 + Math.random() * 1500 : 0);   // nessuno capisce dal tempo chi ha toccato
      // consumo della notte
      // freddo e fame pesano anche su salute e morale (così contano tutte e 4 le risorse)
      const consumo = applica({ cibo: -1, calore: -1, salute: ris.calore <= 2 ? -1 : 0, morale: ris.cibo <= 2 ? -1 : 0 });
      if (sab === ultimoSab && sab !== 'niente') sab = null;
      const sb = DATI.sabotaggi.find(x => x.id === (sab || 'niente'));
      if (traditore && sb.id !== 'niente') ultimoSab = sb.id;
      const c2 = controlla();
      const dSab = traditore ? applica(sb.eff) : {};
      fase = 'mattino';
      ctx.stage.innerHTML = `<div class="mo mo-mattino"><div class="mo-monti"></div>
        <div class="mo-top"><div class="mo-gg">🌅 Mattino del giorno ${giorno + 1}</div>${barre()}</div>
        <div class="mo-evento"><span class="e">🌅</span><h2>La notte è passata</h2>
          <div class="mo-esito ok">🍽️ Avete mangiato e tenuto acceso il fuoco${consumo.salute ? ' · 🥶 il freddo vi indebolisce' : ''}${consumo.morale ? ' · 😩 la fame vi butta giù' : ''}<div class="mo-delta">${deltaHtml(consumo)}</div></div>
          ${traditore ? `<div class="mo-esito ${sb.id === 'niente' ? 'ok' : 'ko'}">${esc(sb.notizia)}<div class="mo-delta">${deltaHtml(dSab)}</div></div>` : ''}
          ${c2.finita ? '' : avvisoCrisi(c2.zero)}
        </div></div>`;
      sfx.pop();
      for (const p of giocanti) ctx.phoneWait(p.id, { title: '🌅 Buongiorno', text: traditore && sb.id !== 'niente' ? sb.notizia : 'Notte tranquilla', emoji: '☕' });
      if (c2.finita) { await attendi(3500); return finale(false, c2.finita); }
      ctx.setControls([{ id: 'next', label: giorno >= GIORNI ? 'Arrivano i soccorsi?' : `Giorno ${giorno + 1}`, icon: '☀️', style: 'menta' }]);
      await ctx.waitNext();
      if (fase !== 'mattino') return;
      prossimoGiorno();
    }

    async function finale(salvi, m = null) {
      pulisci(); fase = 'finale';
      m = m || morto();
      ctx.stage.innerHTML = salvi
        ? `<div class="mo mo-fine"><div class="mo-monti"></div><div class="mo-big">🚁</div><h1>I SOCCORSI SONO ARRIVATI!</h1><p>Siete sopravvissuti 7 giorni. ${barre()}</p></div>`
        : `<div class="mo mo-fine ko"><div class="mo-stelle"></div><div class="mo-big">🥶</div><h1>Non ce l'avete fatta…</h1><p>${m ? `${m[1]} ${m[2]} a zero per troppo tempo (giorno ${giorno}).` : ''}</p></div>`;
      salvi ? (sfx.fanfare?.(), ctx.confetti?.()) : sfx.buzzer?.();
      for (const p of giocanti) ctx.phoneWait(p.id, { title: salvi ? 'Salvi! 🚁' : 'Congelati 🥶', text: traditore ? 'Ora: chi era il traditore?' : '', emoji: salvi ? '🎉' : '🥶', mood: salvi ? 'felice' : 'triste' });
      await attendi(3500);
      if (traditore) return accusa(salvi);
      for (const p of giocanti) if (salvi) ctx.addPoints(p.id, 3);
      chiudi();
    }

    function accusa(salvi) {
      fase = 'accusa'; voti = new Map(); resto = 40;
      ctx.stage.innerHTML = `<div class="mo mo-acc"><div class="mo-stelle"></div><h1>🕵️ Chi era il traditore?</h1><p>Votate dal telefono</p>
        <div class="mo-chi grande">${giocanti.map(p => `<div class="mo-p" data-id="${p.id}">${renderBust(p.avatar, { size: 96 })}<b>${esc(p.name)}</b><i>✅</i></div>`).join('')}</div><div class="mo-tempo">⏱️ <b>${resto}</b></div></div>`;
      for (const p of giocanti) ctx.sendTo(p.id, 'accusa', { candidati: giocanti.filter(x => x.id !== p.id).map(x => ({ id: x.id, name: x.name, avatar: x.avatar })) });
      ctx.setControls([{ id: 'chiudi', label: 'Chiudi il voto', icon: '🗳️', style: 'lilla' }]);
      tVoto = setInterval(() => { if (inPausa) return; resto--; const t = ctx.stage.querySelector('.mo-tempo b'); if (t) t.textContent = resto; if (resto <= 0) smaschera(salvi); }, 1000);
      accusa.salvi = salvi;
    }
    function votaTraditore(p, id) {
      if (fase !== 'accusa' || id === p.id || !giocanti.some(x => x.id === id)) return;
      voti.set(p.id, id); sfx.pop();
      ctx.stage.querySelector(`.mo-p[data-id="${p.id}"]`)?.classList.add('ok');
      ctx.phoneWait(p.id, { title: 'Accusa fatta 🗳️', text: 'Vediamo chi era…', emoji: '🕵️' });
      if (giocanti.filter(x => conTel(ctx.player(x.id))).every(x => voti.has(x.id))) setTimeout(() => smaschera(accusa.salvi), 700);
    }
    async function smaschera(salvi) {
      if (fase !== 'accusa') return;
      pulisci(); fase = 'smaschera';
      const conta = {}; for (const v of voti.values()) conta[v] = (conta[v] || 0) + 1;
      const max = Math.max(0, ...Object.values(conta));
      const top = Object.keys(conta).filter(k => conta[k] === max);
      const preso = top.length === 1 && top[0] === traditore.id;
      sventato = preso;
      ctx.stage.innerHTML = `<div class="mo mo-fine ${preso ? '' : 'ko'}"><div class="mo-stelle"></div><h1>${preso ? '🎯 Preso!' : '😈 Fatta franca!'}</h1>
        <div class="mo-trad">${renderBust(traditore.avatar, { size: 180, emote: preso ? 'triste' : 'ride' })}<b>${esc(traditore.name)}</b><span>era il traditore</span></div></div>`;
      preso ? sfx.correct?.() : sfx.buzzer?.();
      // punti: sopravvissuti onesti +3, chi ha votato giusto +1; traditore non preso +4 (+2 se il gruppo è morto), preso 0
      for (const p of giocanti) {
        if (p.id === traditore.id) { ctx.addPoints(p.id, preso ? 0 : 4 + (salvi ? 0 : 2)); continue; }   // preso = 0 punti, anche se il gruppo è morto
        if (salvi) ctx.addPoints(p.id, 3);
        if (voti.get(p.id) === traditore.id) { ctx.addPoints(p.id, 1); ctx.medaglia(p.id, { emoji: '🔎', nome: 'Fiuto', desc: 'Ha scoperto il traditore' }); }
      }
      if (!preso) ctx.medaglia(traditore.id, { emoji: '😈', nome: 'Serpe in seno', desc: 'Traditore mai scoperto' });
      for (const p of giocanti) ctx.phoneWait(p.id, { title: preso ? 'Traditore preso! 🎯' : 'Fatta franca 😈', text: `Era ${traditore.name}`, emoji: '🕵️' });
      chiudi();
    }
    async function chiudi() {
      ctx.setControls([{ id: 'next', label: 'Fine', icon: '🏁', style: 'lilla' }]);
      await ctx.waitNext();
      attivo = false; ctx.setControls([]); ctx.end();
    }

    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('t:')) { traditoreOn = id === 't:1'; sfx.click(); return impostazioni(); }
        if (id.startsWith('d:')) { durataVoto = Number(id.slice(2)) || 25; sfx.click(); return impostazioni(); }
      }
      switch (id) {
        case 'via': case 'next': if (fase === 'impostazioni') inizia(); break;
        case 'chiudi': if (fase === 'voto') esito(); else if (fase === 'accusa') smaschera(accusa.salvi); break;
        case 'end': attivo = false; if (fase === 'impostazioni') ctx.end({ podio: false }); else { pulisci(); ctx.end(); } break;
      }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'scelta') vota(p, Number(d.k));
        else if (d.a === 'sabota' && traditore?.id === p.id && fase === 'notte' && DATI.sabotaggi.some(x => x.id === d.id)) { sab = d.id; ctx.phoneWait(p.id, { title: 'Fatto 😈', text: 'Ora torna a "dormire"…', emoji: '🌙' }); }
        else if (d.a === 'accusa') votaTraditore(p, String(d.id));
      },
      onPlayerJoin(p) {
        if (fase === 'impostazioni') return impostazioni();
        if (!giocanti.some(x => x.id === p.id)) return ctx.phoneWait(p.id, { title: 'Sopravvivenza 🏔️', text: 'Entri nella prossima avventura', emoji: '🏔️' });
        if (fase === 'voto' && !voti.has(p.id)) ctx.sendTo(p.id, 'scelta', { giorno, titolo: evento.titolo, emoji: evento.emoji, testo: evento.testo, scelte: evento.scelte.map((s, k) => ({ k, e: s.e, t: s.t })) });
        if (fase === 'ruoli') ctx.sendTo(p.id, 'ruolo', { traditore: traditore?.id === p.id, conTraditore: !!traditore });
      },
      onPause(on) { inPausa = !!on; },
      destroy() { attivo = false; pulisci(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    if (view === 'ruolo') {
      root.innerHTML = `<div class="mop mop-ruolo"><div class="mop-carta ${d.traditore ? 'trad' : ''}"><div class="mop-dorso">🎒<b>Tocca per vedere chi sei</b><small>di nascosto!</small></div>
        <div class="mop-fronte">${d.traditore ? '<span>🕵️</span><h2>SEI IL TRADITORE</h2><p>Di notte sabota il gruppo senza farti scoprire. Di giorno fai finta di niente!</p>' : `<span>🧗</span><h2>Sei un sopravvissuto</h2><p>${d.conTraditore ? 'Ma tra voi c\'è un traditore: tenete gli occhi aperti!' : 'Tutti per uno: sopravvivete insieme!'}</p>`}</div></div></div>`;
      const c = root.querySelector('.mop-carta');
      c.onclick = () => { c.classList.toggle('girata'); api.vibrate(20); };
      return;
    }
    if (view === 'scelta') {
      api.vibrate([80, 40, 80]);
      root.innerHTML = `<div class="mop"><p class="mop-gg">☀️ Giorno ${d.giorno}</p><div class="mop-ev"><span>${d.emoji}</span><h2>${esc(d.titolo)}</h2><p>${esc(d.testo)}</p></div>
        <div class="mop-scelte">${d.scelte.map(s => `<button data-k="${s.k}"><span>${s.e}</span>${esc(s.t)}</button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-k]').forEach(x => x.disabled = true); b.classList.add('sel'); api.sfx.pop(); api.send({ a: 'scelta', k: Number(b.dataset.k) }); });
      return;
    }
    if (view === 'notte') {
      api.vibrate([200, 80, 200]);
      root.innerHTML = `<div class="mop mop-notte"><span class="mop-luna">🌙</span><h2>Notte ${d.giorno}: tutti dormono…</h2><p>Cosa fai di nascosto? (copri lo schermo!)</p>
        <div class="mop-scelte">${d.azioni.map(a => `<button data-s="${a.id}"><span>${a.e}</span>${esc(a.t)}</button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-s]').forEach(x => x.disabled = true); api.send({ a: 'sabota', id: b.dataset.s }); });
      return;
    }
    if (view === 'accusa') {
      root.innerHTML = `<div class="mop"><h2 class="mop-tit">🕵️ Chi era il traditore?</h2><div class="mop-cand">${d.candidati.map(c => `<button data-id="${c.id}">${bustTel(c.avatar, { size: 64 })}<b>${esc(c.name)}</b></button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-id]').forEach(x => x.disabled = true); b.classList.add('sel'); api.send({ a: 'accusa', id: b.dataset.id }); });
    }
  },
};
