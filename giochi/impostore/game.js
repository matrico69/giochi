// ============================================================
//  L'IMPOSTORE 🕵️
//  1. Ognuno guarda di nascosto la sua carta sul telefono
//     (tieni premuto per vederla): tutti hanno la stessa parola
//     segreta… tranne l'impostore, che vede solo "SEI L'IMPOSTORE"
//     (e, se attivo, la categoria).
//  2. Giro di parole: a turno ognuno dice UNA parola legata
//     alla parola segreta (l'impostore deve bluffare).
//  3. Discussione a tempo, poi voto dal telefono.
//  4. Il più votato viene smascherato:
//     - innocente o parità → vince l'impostore (+2)
//     - impostore → ultima chance: se indovina la parola a voce
//       prende +1, altrimenti +1 a tutti gli altri.
//  Parole in parole.json, divise per categoria.
// ============================================================

import { mescolaNuovi, visto, giaVisto } from '../../js/mazzo.js';
import { renderBust as bustTel } from '../../js/avatar.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const punti = n => `${n} ${n === 1 ? 'punto' : 'punti'}`;

export default {
  nome: "L'Impostore",
  icona: '🕵️',
  colore: '#B98BFF',
  descrizione: 'Tutti hanno la stessa parola segreta… tranne uno. Smascheralo!',
  collegamento: true,
  minGiocatori: 3,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('im-on');
    const cfg = await ctx.loadJSON('parole.json');
    const CAT = cfg.categorie, EMO = cfg.emoji || {};
    const P_IMP = cfg.puntiImpostore ?? 2, P_IND = cfg.puntiIndovina ?? 1, P_CIU = cfg.puntiCiurma ?? 1;
    const { esc, sfx, renderBust } = ctx;

    // impostazioni
    let scelte = new Set(Object.keys(CAT));
    let nImp = 1, indizio = true, giri = 1, tempoDisc = cfg.tempoDiscussione || 90;
    // 🔁 impostazioni ricordate per la rivincita
    ({ nImp = nImp, indizio = indizio, giri = giri, tempoDisc = tempoDisc } = ctx.ricordo || {});
    if (Array.isArray(ctx.ricordo?.scelte)) scelte = new Set(ctx.ricordo.scelte);
    ctx.ricorda(() => ({ nImp, indizio, giri, tempoDisc, scelte: [...scelte] }));

    // stato del round
    let fase = 'impostazioni';
    let parola = '', categoria = '', impostori = new Set();
    let giocanti = [], ordine = [], turno = 0, giro = 0;
    let visti = new Set(), voti = new Map();
    let accusato = null, rest = 0;
    let tInt = null, tOut = null;
    const usate = new Set();
    const stat = new Map();
    const st = id => { if (!stat.has(id)) stat.set(id, { vinteImp: 0, segugio: 0, imp: 0 }); return stat.get(id); };

    const conTel = p => p && !p.local && p.connected !== false;
    const pulisci = () => { clearInterval(tInt); clearTimeout(tOut); };
    const nomeImp = () => [...impostori].map(id => ctx.player(id)?.name).filter(Boolean).join(' e ');
    const bust = (p, s, em) => renderBust(p.avatar, { size: s, emote: em });

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function schermataImpostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null); ctx.markPlayers({});
      const n = ctx.players({ conTelefono: true }).length;
      ctx.stage.innerHTML = `<div class="im"><div class="im-setup">
        <h1 class="im-title">🕵️ L'Impostore</h1>
        <p class="im-sub">Tutti hanno la stessa parola… tranne uno. Chi bluffa?</p>
        <div class="im-box"><h3>Categorie</h3><div class="im-cats">${Object.keys(CAT).map(c =>
          `<button class="im-cat ${scelte.has(c) ? 'on' : ''}" data-c="${esc(c)}"><span>${EMO[c] || '🃏'}</span>${esc(c)}</button>`).join('')}</div></div>
        <div class="im-row">
          <div class="im-box"><h3>Impostori</h3><div class="im-seg">${[1, 2].map(k => `<button class="${nImp === k ? 'on' : ''}" data-n="${k}">${'🕵️'.repeat(k)} ${k}</button>`).join('')}</div></div>
          <div class="im-box"><h3>Giri di parole</h3><div class="im-seg">${[1, 2, 3].map(k => `<button class="${giri === k ? 'on' : ''}" data-g="${k}">${k}</button>`).join('')}</div></div>
          <div class="im-box"><h3>L'impostore vede la categoria?</h3><div class="im-seg"><button class="${indizio ? 'on' : ''}" data-i="1">👀 Sì</button><button class="${!indizio ? 'on' : ''}" data-i="0">🙈 No</button></div></div>
        </div>
        ${n < 3 ? `<p class="im-warn">Servono almeno 3 giocatori col telefono (ora ${n})</p>` : ''}
        <button class="btn big menta" data-a="via">▶ Si gioca</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-c]').forEach(b => b.onclick = () => azione('c:' + b.dataset.c));
      S.querySelectorAll('[data-n]').forEach(b => b.onclick = () => azione('n:' + b.dataset.n));
      S.querySelectorAll('[data-g]').forEach(b => b.onclick = () => azione('g:' + b.dataset.g));
      S.querySelectorAll('[data-i]').forEach(b => b.onclick = () => azione('i:' + b.dataset.i));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(`Impostazioni · ${scelte.size} categorie · ${nImp} impostore${nImp > 1 ? 'i' : ''}`);
      ctx.setControls([
        { id: 'via', label: 'Si gioca!', icon: '▶️', style: 'lilla' },
        { id: 'n:' + (nImp === 1 ? 2 : 1), label: `Impostori: ${nImp} (cambia)`, icon: '🕵️', style: 'panna' },
        { id: 'g:' + (giri % 3 + 1), label: `Giri di parole: ${giri} (cambia)`, icon: '🔁', style: 'panna' },
        { id: 'i:' + (indizio ? 0 : 1), label: indizio ? "L'impostore vede la categoria" : "L'impostore non sa nulla", icon: indizio ? '👀' : '🙈', style: 'panna' },
        { id: 'tutte', label: scelte.size === Object.keys(CAT).length ? 'Togli tutte le categorie' : 'Tutte le categorie', icon: '🃏', style: 'panna' },
        ...Object.keys(CAT).map(c => ({ id: 'c:' + c, label: c, icon: scelte.has(c) ? '✅' : (EMO[c] || '🃏'), style: scelte.has(c) ? 'menta' : 'panna' })),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: "L'Impostore", text: 'Il game master sta preparando… 🤫', emoji: '🕵️' });
    }

    // ======================================================
    //  CARTE
    // ======================================================
    function nuovaParola() {
      const cats = [...scelte].filter(c => CAT[c]?.length);
      if (!cats.length) { ctx.toast?.('Scegli almeno una categoria'); return false; }
      let pool = cats.flatMap(c => CAT[c].map(w => [c, w])).filter(([, w]) => !usate.has(w));
      if (!pool.length) { usate.clear(); pool = cats.flatMap(c => CAT[c].map(w => [c, w])); }
      const mai = pool.filter(([, w]) => !giaVisto('impostore', w));   // prima le parole mai uscite nelle serate passate
      if (mai.length) pool = mai;
      [categoria, parola] = pool[Math.floor(Math.random() * pool.length)];
      usate.add(parola); visto('impostore', parola);
      parola = parola.toUpperCase();  // parola importante = in maiuscolo
      return true;
    }

    function distribuisci() {
      pulisci();
      giocanti = ctx.players().filter(conTel);
      if (giocanti.length < 3) { sfx.wrong(); ctx.setInfo('Servono almeno 3 giocatori col telefono'); return schermataImpostazioni(); }
      if (!nuovaParola()) return;
      const k = Math.min(nImp, giocanti.length - 2);
      impostori = new Set(shuffle(giocanti).slice(0, k).map(p => p.id));
      impostori.forEach(id => st(id).imp++);
      visti = new Set(); voti = new Map(); accusato = null;
      // chi comincia: a caso, ma mai un impostore per primo
      const giro0 = shuffle(giocanti);
      const s = giro0.findIndex(p => !impostori.has(p.id));
      ordine = [...giro0.slice(s), ...giro0.slice(0, s)];
      fase = 'carte';
      sfx.whoosh();
      ctx.stage.innerHTML = `<div class="im"><div class="im-carte">
        <div class="im-tag">${indizio ? `${EMO[categoria] || '🃏'} Categoria: <b>${esc(categoria)}</b>` : '🃏 Categoria segreta'}</div>
        <h1 class="im-title small">🤫 Guardate la vostra carta</h1>
        <p class="im-sub">Tieni premuto sul telefono, di nascosto! Uno di voi è l'impostore…</p>
        <div class="im-grid">${giocanti.map((p, i) => `<div class="im-pl" data-id="${p.id}" style="animation-delay:${i * .05}s">${bust(p, 96)}<span>${esc(p.name)}</span><i>👀</i></div>`).join('')}</div>
        <button class="btn big lilla" data-a="next">Tutti pronti ▶</button>
      </div></div>`;
      ctx.stage.querySelector('[data-a="next"]').onclick = () => azione('next');
      for (const p of giocanti) inviaCarta(p, { stato: 'carta' });
      for (const p of ctx.players()) if (!giocanti.includes(p)) ctx.phoneWait(p.id, { title: 'Guardi e basta 🍿', text: 'Questo round lo giocano gli altri', emoji: '🕵️' });
      aggiornaGM();
    }

    function inviaCarta(p, extra = {}) {
      const imp = impostori.has(p.id);
      ctx.sendTo(p.id, 'gioco', {
        imp, parola: imp ? null : parola, categoria: (!imp || indizio) ? categoria : null, emoji: EMO[categoria] || '🃏',
        nImp: impostori.size, ...extra,
      });
    }

    function aggiornaCarte() {
      ctx.stage.querySelectorAll('.im-pl').forEach(el => el.classList.toggle('ok', visti.has(el.dataset.id)));
      aggiornaGM();
    }

    // ======================================================
    //  GIRO DI PAROLE
    // ======================================================
    function iniziaGiro() {
      pulisci(); fase = 'giro'; turno = 0; giro = 1;
      sfx.whoosh();
      disegnaGiro();
    }
    function disegnaGiro() {
      const chi = ordine[turno];
      ctx.stage.innerHTML = `<div class="im"><div class="im-giro">
        <div class="im-tag">Giro ${giro}/${giri} · ${indizio ? `${EMO[categoria] || '🃏'} ${esc(categoria)}` : '🃏 categoria segreta'}</div>
        <div class="im-turno">${bust(chi, 220, 'saluta')}<div><small>tocca a</small><b>${esc(chi.name)}</b><p>Dì <u>una parola</u> che c'entra con la parola segreta</p></div></div>
        <div class="im-fila">${ordine.map((p, i) => `<div class="im-f ${i < turno ? 'fatto' : i === turno ? 'ora' : ''}">${bust(p, 64)}<span>${esc(p.name)}</span></div>`).join('<b class="im-fr">›</b>')}</div>
        <p class="im-hint">Spazio o "Avanti" per il prossimo</p>
      </div></div>`;
      ctx.emote(chi.id, 'saluta', 2000);
      for (const p of giocanti) inviaCarta(p, { stato: p.id === chi.id ? 'tocca' : 'giro', chi: chi.name });
      ctx.setInfo(`Giro ${giro}/${giri}: tocca a ${chi.name}`);
      aggiornaGM();
    }
    function avantiGiro() {
      if (fase !== 'giro') return;
      sfx.pop();
      turno++;
      if (turno >= ordine.length) { turno = 0; giro++; }
      if (giro > giri) return discussione();
      disegnaGiro();
    }

    // ======================================================
    //  DISCUSSIONE
    // ======================================================
    const RING = 2 * Math.PI * 120;
    function discussione() {
      pulisci(); fase = 'discussione'; rest = tempoDisc;
      sfx.whoosh();
      ctx.stage.innerHTML = `<div class="im"><div class="im-disc">
        <h1 class="im-title">🗣️ Discutete!</h1>
        <p class="im-sub">Chi ha detto la parola più strana? Chi bluffa?</p>
        <div class="im-clock"><svg viewBox="0 0 260 260"><circle class="bg" cx="130" cy="130" r="120"/><circle class="fg" cx="130" cy="130" r="120" style="stroke-dasharray:${RING}"/></svg><span></span></div>
        <div class="im-fila piccola">${giocanti.map(p => `<div class="im-f">${bust(p, 60)}<span>${esc(p.name)}</span></div>`).join('')}</div>
      </div></div>`;
      for (const p of giocanti) inviaCarta(p, { stato: 'discuti' });
      const draw = () => {
        const c = ctx.stage.querySelector('.im-clock'); if (!c) return;
        c.querySelector('.fg').style.strokeDashoffset = RING * (1 - rest / tempoDisc);
        c.querySelector('span').textContent = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
        c.classList.toggle('low', rest <= 10);
      };
      draw(); aggiornaGM();
      tInt = setInterval(() => {
        if (!ctx.alive) return pulisci();
        if (ctx.paused) return;
        rest--; draw();
        if (rest <= 5 && rest > 0) sfx.tick();
        if (rest % 5 === 0) aggiornaGM();
        if (rest <= 0) { sfx.buzzer(); votazione(); }
      }, 1000);
    }

    // ======================================================
    //  VOTO
    // ======================================================
    function votazione() {
      pulisci(); fase = 'voto'; voti = new Map();
      ctx.stage.innerHTML = `<div class="im"><div class="im-voto">
        <h1 class="im-title small">🗳️ Chi è l'impostore?</h1>
        <p class="im-sub">Votate dal telefono · il voto è segreto</p>
        <div class="im-grid">${giocanti.map((p, i) => `<div class="im-pl" data-id="${p.id}" style="animation-delay:${i * .05}s">${bust(p, 96)}<span>${esc(p.name)}</span><i>✅</i></div>`).join('')}</div>
        <p class="im-cont"></p>
      </div></div>`;
      const lista = giocanti.map(p => ({ id: p.id, name: p.name, avatar: p.avatar }));
      for (const p of giocanti) ctx.sendTo(p.id, 'vota', { lista: lista.filter(x => x.id !== p.id) });
      aggiornaVoto();
    }
    function aggiornaVoto() {
      ctx.stage.querySelectorAll('.im-pl').forEach(el => el.classList.toggle('ok', voti.has(el.dataset.id)));
      const c = ctx.stage.querySelector('.im-cont'); if (c) c.textContent = `${voti.size}/${giocanti.length} hanno votato`;
      aggiornaGM();
    }
    function vota(p, id) {
      if (fase !== 'voto' || !giocanti.some(x => x.id === p.id) || !giocanti.some(x => x.id === id) || id === p.id) return;
      voti.set(p.id, id);
      ctx.sendTo(p.id, 'votato', { nome: ctx.player(id)?.name });
      sfx.pop(); aggiornaVoto();
      if (giocanti.filter(conTel).every(x => voti.has(x.id))) { clearTimeout(tOut); tOut = setTimeout(rivela, 700); }
    }

    // ======================================================
    //  RIVELAZIONE
    // ======================================================
    function rivela() {
      if (fase !== 'voto') return;
      pulisci(); fase = 'rivela';
      const conta = new Map(giocanti.map(p => [p.id, []]));
      for (const [chi, su] of voti) conta.get(su)?.push(chi);
      const righe = [...conta].map(([id, chi]) => ({ p: ctx.player(id), chi })).filter(r => r.p).sort((a, b) => b.chi.length - a.chi.length);
      const max = righe[0]?.chi.length || 0;
      const top = righe.filter(r => r.chi.length === max);
      accusato = max > 0 && top.length === 1 ? top[0].p : null;
      for (const [chi, su] of voti) if (impostori.has(su) && !impostori.has(chi)) st(chi).segugio++;
      ctx.stage.innerHTML = `<div class="im"><div class="im-riv">
        <h1 class="im-title small">🗳️ I voti</h1>
        <div class="im-bars">${righe.map((r, i) => `<div class="im-bar ${accusato?.id === r.p.id ? 'top' : ''}" style="animation-delay:${i * .12}s">
          ${bust(r.p, 70)}<b>${esc(r.p.name)}</b>
          <div class="im-chi">${r.chi.map(id => ctx.player(id)).filter(Boolean).map(v => bust(v, 40)).join('')}</div>
          <span class="n">${r.chi.length}</span></div>`).join('')}</div>
      </div></div>`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Ecco i voti…', text: 'Guarda la TV 📺', emoji: '🥁' });
      ctx.setControls([]);
      ctx.setInfo(accusato ? `Accusato: ${accusato.name}` : 'Parità: nessuno accusato');
      sfx.whoosh();
      tOut = setTimeout(smaschera, 4000);
    }

    function smaschera() {
      if (!ctx.alive || fase !== 'rivela') return;
      const riv = ctx.stage.querySelector('.im-riv');
      if (!accusato) {
        riv.insertAdjacentHTML('beforeend', `<div class="im-big ko"><h2>🤝 Parità!</h2><p>Nessuno viene accusato…</p></div>`);
        sfx.wrong();
        tOut = setTimeout(() => esito('scappato'), 3500);
        return;
      }
      const era = impostori.has(accusato.id);
      riv.insertAdjacentHTML('beforeend', `<div class="im-big ${era ? 'ok' : 'ko'}">
        ${renderBust(accusato.avatar, { size: 170, emote: era ? 'sorpreso' : 'triste' })}
        <p class="im-era">${esc(accusato.name)} era…</p>
        <h2 class="im-ver">${era ? "L'IMPOSTORE! 🕵️" : 'INNOCENTE 😇'}</h2></div>`);
      sfx.whoosh();
      tOut = setTimeout(() => {
        if (era) { sfx.correct(); ctx.confetti({ count: 60 }); ultimaChance(); }
        else { sfx.wrong(); tOut = setTimeout(() => esito('scappato'), 3300); }
      }, 1500);
    }

    function ultimaChance() {
      fase = 'ultima';
      const p = accusato;
      ctx.stage.innerHTML = `<div class="im"><div class="im-ult">
        ${renderBust(p.avatar, { size: 200, emote: 'sorpreso' })}
        <h1 class="im-title small">Beccato, ${esc(p.name)}!</h1>
        <p class="im-sub">Ultima chance: <b>di' ad alta voce la parola segreta</b>. Se la indovini, ti salvi!</p>
        <div class="im-tag">${indizio ? `${EMO[categoria] || '🃏'} ${esc(categoria)}` : '🃏 categoria segreta'}</div>
      </div></div>`;
      ctx.sendTo(p.id, 'ultima', { categoria: indizio ? categoria : null });
      for (const x of giocanti) if (x.id !== p.id) ctx.phoneWait(x.id, { title: `${p.name} è l'impostore!`, text: 'Ora prova a indovinare la parola… 🤞', emoji: '🕵️' });
      ctx.setInfo(`${p.name} prova a indovinare: "${parola}"`);
      ctx.setQuestion({ titolo: `🕵️ ${p.name} deve indovinare`, testo: parola, nota: 'Ascolta e decidi: ha indovinato la parola segreta?' });
      ctx.setControls([
        { id: 'indovinata', label: `Indovinata! (+${P_IND} a ${p.name})`, icon: '✅', style: 'menta' },
        { id: 'sbagliata', label: `Sbagliata (+${P_CIU} agli altri)`, icon: '❌', style: 'corallo' },
      ]);
    }

    // ======================================================
    //  ESITO
    // ======================================================
    function esito(come) {
      pulisci(); fase = 'esito';
      const imps = [...impostori].map(id => ctx.player(id)).filter(Boolean);
      const ciurma = giocanti.filter(p => !impostori.has(p.id));
      let titolo, sotto, vincono;
      if (come === 'scappato') {
        vincono = imps; titolo = imps.length > 1 ? 'Vincono gli impostori! 🕵️' : "Vince l'impostore! 🕵️";
        sotto = `${esc(nomeImp())} ${imps.length > 1 ? "l'hanno fatta franca" : "l'ha fatta franca"}: +${punti(P_IMP)}`;
        imps.forEach(p => { ctx.addPoints(p.id, P_IMP); st(p.id).vinteImp++; });
      } else if (come === 'indovinata') {
        vincono = [accusato]; titolo = `${esc(accusato.name)} si salva! 🧠`;
        sotto = `Beccato ma ha indovinato la parola: +${punti(P_IND)}`;
        ctx.addPoints(accusato.id, P_IND); st(accusato.id).vinteImp++;
      } else {
        vincono = ciurma; titolo = 'Impostore smascherato! 🎉';
        sotto = `+${punti(P_CIU)} a tutti gli altri`;
        ciurma.forEach(p => ctx.addPoints(p.id, P_CIU));
      }
      const vinceImp = vincono.some(p => impostori.has(p.id));
      vincono.forEach(p => ctx.emote(p.id, 'esulta', 3000));
      (vinceImp ? ciurma : imps).forEach(p => ctx.emote(p.id, 'triste', 3000));
      if (vinceImp) sfx.wrong(); else { sfx.fanfare(); ctx.confetti({ count: 90 }); }
      ctx.stage.innerHTML = `<div class="im"><div class="im-esito ${vinceImp ? 'imp' : 'ciu'}">
        <div class="im-tag">${EMO[categoria] || '🃏'} ${esc(categoria)}</div>
        <p class="im-lab">La parola era</p>
        <h1 class="im-parola">${esc(parola)}</h1>
        <div class="im-imps">${imps.map(p => `<div>${renderBust(p.avatar, { size: 120, emote: vinceImp ? 'esulta' : 'triste' })}<span>🕵️ ${esc(p.name)}</span></div>`).join('')}</div>
        <h2>${titolo}</h2><p class="im-sub">${sotto}</p>
      </div></div>`;
      for (const p of giocanti) {
        const vinto = vincono.includes(p);
        ctx.phoneWait(p.id, { title: vinto ? 'Hai vinto! 🎉' : 'Hai perso 😬', text: `La parola era: ${parola}`, emoji: impostori.has(p.id) ? '🕵️' : '😇', mood: vinto ? 'felice' : 'triste' });
      }
      ctx.setQuestion(null);
      ctx.setInfo(`La parola era ${parola} · impostore: ${nomeImp()}`);
      ctx.setControls([
        { id: 'nuova', label: 'Nuova parola', icon: '🔄', style: 'lilla' },
        { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
    }

    // ======================================================
    //  iPad
    // ======================================================
    function aggiornaGM() {
      const segreto = { titolo: `🤫 ${parola} · ${categoria}`, testo: `Impostore: ${nomeImp() || '—'}` };
      if (fase === 'carte') {
        ctx.setInfo(`Carte viste: ${visti.size}/${giocanti.length}`);
        ctx.setQuestion({ ...segreto, nota: `Hanno guardato la carta: ${visti.size}/${giocanti.length}. Quando tutti sono pronti, Avanti.` });
        ctx.setControls([
          { id: 'next', label: 'Tutti pronti: via!', icon: '▶️', style: 'lilla' },
          { id: 'rifai', label: 'Cambia parola', icon: '🔄', style: 'panna' },
          { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', style: 'panna' },
        ]);
      } else if (fase === 'giro') {
        ctx.setQuestion({ ...segreto, nota: `Giro ${giro}/${giri} · ordine: ${ordine.map((p, i) => i === turno ? `👉${p.name}` : p.name).join(' › ')}` });
        ctx.setControls([
          { id: 'next', label: `Avanti (dopo ${ordine[turno]?.name})`, icon: '⏭️', style: 'lilla' },
          { id: 'disc', label: 'Basta giri: discussione', icon: '🗣️', style: 'panna' },
          { id: 'voto', label: 'Subito al voto', icon: '🗳️', style: 'panna' },
        ]);
      } else if (fase === 'discussione') {
        ctx.setInfo(`🗣️ Discussione · ${rest}s`);
        ctx.setQuestion({ ...segreto, nota: 'Discussione in corso. Al voto quando vuoi.' });
        ctx.setControls([
          { id: 'voto', label: 'Al voto!', icon: '🗳️', style: 'lilla' },
          { id: 'piu', label: '+30 secondi', icon: '⏱️', style: 'panna' },
          { id: 'ancora', label: 'Un altro giro di parole', icon: '🔁', style: 'panna' },
        ]);
      } else if (fase === 'voto') {
        const conta = {};
        for (const su of voti.values()) conta[su] = (conta[su] || 0) + 1;
        ctx.setInfo(`🗳️ Voti: ${voti.size}/${giocanti.length}`);
        ctx.setQuestion({ ...segreto, elenco: giocanti.map(p => ({ t: `${p.name}: ${conta[p.id] || 0} voti${voti.has(p.id) ? '' : ' · deve ancora votare'}`, ok: impostori.has(p.id) })), nota: 'In verde l’impostore. Puoi chiudere il voto quando vuoi.' });
        ctx.setControls([{ id: 'chiudi', label: 'Chiudi il voto', icon: '🔒', style: 'lilla' }]);
      }
    }

    function fine() {
      pulisci(); fase = 'fine';
      const list = ctx.players().map(p => ({ p, s: st(p.id) }));
      const bImp = Math.max(0, ...list.map(x => x.s.vinteImp));
      if (bImp > 0) list.filter(x => x.s.vinteImp === bImp).forEach(x => ctx.medaglia(x.p.id, { emoji: '🎭', nome: "Maestro dell'inganno", desc: `${x.s.vinteImp} volte franca` }));
      const bSeg = Math.max(0, ...list.map(x => x.s.segugio));
      if (bSeg > 0) list.filter(x => x.s.segugio === bSeg).forEach(x => ctx.medaglia(x.p.id, { emoji: '🔎', nome: 'Segugio', desc: `${x.s.segugio} voti giusti` }));
      ctx.setControls([]); ctx.setQuestion(null);
      ctx.end();
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('c:')) { const c = id.slice(2); scelte.has(c) ? scelte.delete(c) : scelte.add(c); sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('n:')) { nImp = Number(id.slice(2)) || 1; sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('g:')) { giri = Number(id.slice(2)) || 1; sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('i:')) { indizio = id === 'i:1'; sfx.click(); return schermataImpostazioni(); }
        if (id === 'tutte') { scelte = scelte.size === Object.keys(CAT).length ? new Set() : new Set(Object.keys(CAT)); sfx.click(); return schermataImpostazioni(); }
      }
      switch (id) {
        case 'via': if (fase === 'impostazioni') distribuisci(); break;
        case 'rifai': if (fase === 'carte') { impostori.forEach(i => st(i).imp--); distribuisci(); } break;
        case 'disc': if (fase === 'giro') discussione(); break;
        case 'voto': if (fase === 'giro' || fase === 'discussione') votazione(); break;
        case 'piu': if (fase === 'discussione') { rest += 30; tempoDisc = Math.max(tempoDisc, rest); aggiornaGM(); } break;
        case 'ancora': if (fase === 'discussione') { giri++; pulisci(); fase = 'giro'; turno = 0; disegnaGiro(); } break;
        case 'chiudi': if (fase === 'voto') rivela(); break;
        case 'indovinata': if (fase === 'ultima') esito('indovinata'); break;
        case 'sbagliata': if (fase === 'ultima') esito('smascherato'); break;
        case 'nuova': if (fase === 'esito') distribuisci(); break;
        case 'impostazioni': if (fase === 'esito' || fase === 'carte') schermataImpostazioni(); break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
        case 'next':
          if (fase === 'impostazioni') azione('via');
          else if (fase === 'carte') iniziaGiro();
          else if (fase === 'giro') avantiGiro();
          else if (fase === 'discussione') votazione();
          else if (fase === 'voto') rivela();
          else if (fase === 'esito') distribuisci();
          break;
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onInput(p, d) {
        if (d?.a === 'visto' && fase !== 'impostazioni' && !visti.has(p.id)) { visti.add(p.id); if (fase === 'carte') aggiornaCarte(); }
        else if (d?.a === 'fatto' && fase === 'giro' && ordine[turno]?.id === p.id) avantiGiro();
        else if (d?.a === 'voto') vota(p, d.id);
      },
      onPlayerJoin(p) {
        // chi si riconnette ritrova la sua carta
        if (giocanti.some(x => x.id === p.id) && ['carte', 'giro', 'discussione'].includes(fase))
          inviaCarta(p, { stato: fase === 'carte' ? 'carta' : fase === 'giro' ? (ordine[turno]?.id === p.id ? 'tocca' : 'giro') : 'discuti', chi: ordine[turno]?.name });
        else if (fase === 'impostazioni') schermataImpostazioni();
      },
      destroy() { pulisci(); document.body.classList.remove('im-on'); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, data, api) {
    css();
    const root = api.root, esc = api.esc;
    if (view === 'gioco') {
      const d = data;
      const stato = {
        carta: ['🤫', 'Guarda la tua carta di nascosto!'],
        giro: ['👂', `Tocca a <b>${esc(d.chi || '')}</b>: ascolta la sua parola`],
        tocca: ['🗣️', '<b>Tocca a te!</b> Dì UNA parola che c\'entra'],
        discuti: ['🗣️', 'Discutete! Chi è l\'impostore?'],
      }[d.stato] || ['🤫', ''];
      if (d.stato === 'tocca') api.vibrate([150, 60, 150]);
      root.innerHTML = `<div class="imp ${d.stato === 'tocca' ? 'tocca' : ''}">
        <p class="imp-st"><span class="e">${stato[0]}</span><span>${stato[1]}</span></p>
        <div class="imp-card ${d.imp ? 'impo' : ''}">
          <div class="imp-dorso"><span>🕵️</span><b>Tieni premuto</b><small>per vedere la carta</small></div>
          <div class="imp-fronte">${d.imp
            ? `<span class="e">🕵️</span><h2>SEI L'IMPOSTORE</h2>${d.categoria ? `<p>Categoria: <b>${d.emoji} ${esc(d.categoria)}</b></p>` : '<p>Non sai nemmeno la categoria 😅</p>'}<small>Bluffa! Ascolta gli altri e mimetizzati</small>`
            : `${d.categoria ? `<p class="cat">${d.emoji} ${esc(d.categoria)}</p>` : ''}<h2>${esc(d.parola)}</h2><small>${d.nImp > 1 ? 'Tra voi ci sono 2 impostori' : 'Tra voi c\'è un impostore'}: non farti scoprire la parola!</small>`}</div>
        </div>
        ${d.stato === 'tocca' ? '<button class="btn big menta imp-fatto">✓ Ho detto la mia</button>' : ''}
      </div>`;
      const card = root.querySelector('.imp-card');
      const su = () => card.classList.remove('giu');
      card.addEventListener('pointerdown', e => {
        e.preventDefault(); card.classList.add('giu'); api.vibrate(20);
        if (!card._visto) { card._visto = 1; api.send({ a: 'visto' }); }
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => card.addEventListener(ev, su));
      card.addEventListener('contextmenu', e => e.preventDefault());
      const f = root.querySelector('.imp-fatto');
      if (f) f.onclick = () => { f.disabled = true; api.sfx.pop(); api.send({ a: 'fatto' }); };
    } else if (view === 'vota') {
      api.vibrate(60);
      root.innerHTML = `<div class="imp">
        <p class="imp-st"><span class="e">🗳️</span><span>Chi è l'impostore?</span></p>
        <div class="imp-voti">${data.lista.map(p => `<button class="imp-v" data-id="${p.id}"><span class="av">${bustTel(p.avatar, { size: 64 })}</span><b>${esc(p.name)}</b></button>`).join('')}</div>
      </div>`;
      root.querySelectorAll('.imp-v').forEach(b => b.onclick = () => {
        api.vibrate(30); api.sfx.pop();
        root.querySelectorAll('.imp-v').forEach(x => { x.disabled = true; x.classList.toggle('picked', x === b); });
        api.send({ a: 'voto', id: b.dataset.id });
      });
    } else if (view === 'votato') {
      root.innerHTML = `<div class="imp imp-msg"><div class="imp-big">🗳️</div><h1>Hai votato ${esc(data.nome || '')}</h1><p>Aspettiamo gli altri…</p></div>`;
    } else if (view === 'ultima') {
      api.vibrate([200, 80, 200, 80, 200]);
      root.innerHTML = `<div class="imp imp-msg ultima"><div class="imp-big">😱</div><h1>Ti hanno beccato!</h1>
        <p>Ultima chance: <b>di' ad alta voce</b> qual è la parola segreta.</p>
        ${data.categoria ? `<p class="imp-cat">Categoria: <b>${esc(data.categoria)}</b></p>` : ''}
        <p>Se indovini, ti salvi! 🤞</p></div>`;
    }
  },
};
