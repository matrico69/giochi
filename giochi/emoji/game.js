// ============================================================
//  INDOVINA L'EMOJI 🤩 (22/12/2026, richiesta di Marco)
//  Tre emoji, se ne scopre una a turno: a ogni turno UN giocatore
//  scrive la sua risposta sul telefono (o passa).
//  1 emoji = 3 punti · 2 emoji = 2 · 3 emoji = 1.
//  Carte: 2X (raddoppia se è giusta) e ATTACCO (se è giusta toglie
//  1 punto a chi vuoi, se è sbagliata lo perdi tu).
//  La TV controlla la risposta da sola (risposte.js): si gioca
//  uguale col game master o col solo capo lobby.
// ============================================================

import { mescolaNuovi, visto } from '../../js/mazzo.js';
import { giusta } from './risposte.js';
function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const PUNTI = [3, 2, 1];                        // con 1, 2, 3 emoji scoperte
const punti = n => n === 1 ? '1 punto' : `${n} punti`;
const giro = (lista, x) => lista[(lista.indexOf(x) + 1) % lista.length];
const QUANTI = [6, 10, 15], SECONDI = [20, 30, 45], CARTE = [1, 2, 3];

export default {
  nome: 'Indovina l\'Emoji',
  corto: 'Emoji',
  icona: '🤩',
  colore: '#FF8FB8',
  descrizione: 'Tre emoji, una alla volta: che film è? Rispondete a turno dal telefono. Con il 2X raddoppi i punti, con l\'ATTACCO ne togli uno a un amico… ma se sbagli lo perdi tu!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const CAT = (await ctx.loadJSON('indovinelli.json')).categorie;
    const conTel = p => p && !p.local && p.connected !== false;

    let quanti = 10, secondi = 30, carteATesta = 2, categorie = CAT.map(c => c.id);
    // 🔁 impostazioni ricordate per la rivincita
    ({ quanti = quanti, secondi = secondi, carteATesta = carteATesta, categorie = categorie } = ctx.ricordo || {});
    categorie = new Set(categorie);
    ctx.ricorda(() => ({ quanti, secondi, carteATesta, categorie: [...categorie] }));

    let fase = 'impostazioni', vivo = true, inPausa = false, tInt = null, passo = 0;
    let numero = 0, mazzo = [], voce = null, ordine = [], turno = 0, scoperte = 0, resto = 0, tocca = null, primo = 0, sbagliate = [];
    const carte = new Map();                    // pid → { x2, atk } rimaste
    const stat = new Map();                     // pid → { lampo, colpi }
    const carteDi = id => { if (!carte.has(id)) carte.set(id, { x2: carteATesta, atk: carteATesta }); return carte.get(id); };
    const statDi = id => { if (!stat.has(id)) stat.set(id, { lampo: 0, colpi: 0 }); return stat.get(id); };
    const ferma = () => clearInterval(tInt);
    // aspetta (la pausa ferma anche questo); false se intanto il gioco è andato avanti
    const attendi = async ms => {
      const mio = passo;
      for (let t = 0; t < ms;) { await ctx.sleep(100); if (!vivo || mio !== passo) return false; if (!inPausa) t += 100; }
      return true;
    };

    // ---------------- impostazioni ----------------
    function impostazioni() {
      fase = 'impostazioni'; ferma(); ctx.setQuestion(null);
      const seg = (k, lista, ora, dopo = '') => `<div class="ej-seg">${lista.map(v => `<button class="${v === ora ? 'on' : ''}" data-az="${k}:${v}">${v}${dopo}</button>`).join('')}</div>`;
      ctx.stage.innerHTML = `<div class="ej"><div class="ej-setup">
        <div class="ej-trio">${['🎬', '🤔', '🍿'].map(e => `<span>${e}</span>`).join('')}</div>
        <h1 class="ej-logo">Indovina l'Emoji</h1>
        <div class="ej-row">
          <div class="ej-box"><h3>Indovinelli</h3>${seg('q', QUANTI, quanti)}</div>
          <div class="ej-box"><h3>Tempo</h3>${seg('s', SECONDI, secondi, ' s')}</div>
          <div class="ej-box"><h3>2X e ATTACCHI a testa</h3>${seg('c', CARTE, carteATesta)}</div>
        </div>
        <div class="ej-box"><h3>Categorie</h3><div class="ej-seg">${CAT.map(c => `<button class="${categorie.has(c.id) ? 'on' : ''}" data-az="k:${c.id}">${c.icona} ${esc(c.nome)}</button>`).join('')}</div></div>
        <button class="btn big giallo" data-az="via">🤩 Si gioca</button>
      </div></div>`;
      ctx.stage.querySelectorAll('[data-az]').forEach(b => b.onclick = () => azione(b.dataset.az));
      ctx.setInfo('Indovina l\'Emoji · impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Si gioca', icon: '🤩', style: 'giallo' },
        { id: 'q:' + giro(QUANTI, quanti), label: `Indovinelli: ${quanti}`, icon: '🔢', style: 'panna' },
        { id: 's:' + giro(SECONDI, secondi), label: `Tempo: ${secondi} s`, icon: '⏱️', style: 'panna' },
        { id: 'c:' + giro(CARTE, carteATesta), label: `2X e ATTACCHI: ${carteATesta}`, icon: '🃏', style: 'panna' },
        ...CAT.map(c => ({ id: 'k:' + c.id, label: `${c.nome}: ${categorie.has(c.id) ? 'sì' : 'no'}`, icon: categorie.has(c.id) ? '✅' : '⬜', style: 'panna' })),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: 'Indovina l\'Emoji 🤩', text: 'Si comincia tra poco…', emoji: '🍿' });
    }

    async function via() {
      if (ctx.players().filter(conTel).length < 2) { sfx.wrong(); return ctx.toast('Servono almeno 2 telefoni'); }
      fase = 'via'; passo++; ctx.setControls([]);
      numero = 0; mazzo = []; carte.clear(); stat.clear();
      primo = Math.floor(Math.random() * 20);
      await ctx.intermezzo('via', { titolo: 'Indovina l\'Emoji', sottotitolo: 'Una alla volta!' });
      if (vivo) nuovo();
    }

    // le categorie si alternano: ogni giro una voce per categoria accesa
    function pesca() {
      if (!mazzo.length) {
        const liste = CAT.filter(c => categorie.has(c.id)).map(c => mescolaNuovi('emoji', c.voci).map(v => ({ ...v, cat: c })));
        while (liste.some(l => l.length)) {
          const giroCat = mescola(liste.filter(l => l.length));
          for (const l of giroCat) mazzo.push(l.shift());
        }
      }
      const v = mazzo.shift(); visto('emoji', v); return v;
    }
    const mescola = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

    // ---------------- un indovinello ----------------
    function nuovo() {
      if (!vivo) return;
      const tutti = ctx.players().filter(conTel);
      if (!tutti.length) return fine();
      numero++; passo++;
      voce = pesca(); turno = -1; scoperte = 0; sbagliate = [];
      const da = (primo + numero) % tutti.length;     // ogni volta comincia un altro
      ordine = [...tutti.slice(da), ...tutti.slice(0, da)].map(p => p.id);
      sfx.whoosh();
      ctx.stage.innerHTML = `<div class="ej ej-gioco">
        <div class="ej-testa"><span class="ej-num">${numero} di ${quanti}</span><span class="ej-cat">${voce.cat.icona} ${esc(voce.cat.nome)}</span><span class="ej-vale"></span></div>
        <div class="ej-carte">${voce.e.map(e => `<div class="ej-carta"><i>?</i><span>${e}</span></div>`).join('')}</div>
        <div class="ej-centro"></div>
        <div class="ej-no"></div>
      </div>`;
      ctx.setQuestion({ numero: `${numero} di ${quanti}`, titolo: `${voce.e.join(' ')} · ${voce.cat.nome}`, testo: voce.titolo });
      prossimoTurno();
    }

    function prossimoTurno() {
      ferma(); passo++;
      turno++;
      // chi si è scollegato perde il tentativo
      while (ordine.length && !conTel(ctx.player(ordine[turno % ordine.length]))) ordine.splice(turno % ordine.length, 1);
      // tutti hanno almeno un tentativo e si vedono sempre tutte e tre le emoji
      if (!ordine.length || turno >= Math.max(3, ordine.length)) return nessuno();
      if (scoperte < 3) {
        scoperte++;
        ctx.stage.querySelectorAll('.ej-carta')[scoperte - 1]?.classList.add('su');
        sfx.pop();
      }
      tocca = ordine[turno % ordine.length];
      fase = 'turno'; resto = secondi;
      const p = ctx.player(tocca);
      ctx.stage.querySelector('.ej-vale').textContent = `⭐ ${punti(PUNTI[scoperte - 1])}`;
      const c = carteDi(tocca);
      ctx.stage.querySelector('.ej-centro').innerHTML = `<div class="ej-tocca">${renderBust(p.avatar, { size: 130 })}
        <div><small>Tocca a</small><b>${esc(p.name)}</b><div class="ej-mie"><span class="${c.x2 ? '' : 'zero'}">2X · ${c.x2}</span><span class="atk ${c.atk ? '' : 'zero'}">⚔️ · ${c.atk}</span></div></div>
        <div class="ej-tempo">${resto}</div></div>`;
      ctx.setInfo(`${numero} di ${quanti} · tocca a ${p.name}`);
      ctx.setControls([{ id: 'salta', label: `Salta ${p.name}`, icon: '⏭️', style: 'panna' }]);
      for (const x of ctx.players().filter(conTel)) mandaTelefono(x);
      tInt = setInterval(() => {
        if (inPausa) return;
        resto--;
        const t = ctx.stage.querySelector('.ej-tempo');
        if (t) { t.textContent = Math.max(0, resto); t.classList.toggle('poco', resto <= 5); }
        if (resto <= 5 && resto > 0) sfx.tickSu((5 - resto) / 5);
        if (resto <= 0) { sfx.timeUp(); passa('⏰ Tempo scaduto'); }
      }, 1000);
    }

    function mandaTelefono(p) {
      if (p.id === tocca) return ctx.sendTo(p.id, 'turno', {
        k: `${numero}-${turno}`, cat: `${voce.cat.icona} ${voce.cat.nome}`, e: voce.e.slice(0, scoperte), vale: PUNTI[scoperte - 1], ...carteDi(p.id),
        rivali: ctx.players().filter(x => x.id !== p.id).map(x => ({ id: x.id, nome: x.name, avatar: x.avatar, punti: x.score })),
      });
      const poi = turno + 1 < Math.max(3, ordine.length) && ordine[(turno + 1) % ordine.length] === p.id;
      ctx.phoneWait(p.id, { title: `Tocca a ${ctx.player(tocca)?.name || '…'}`, text: poi ? 'Preparati: dopo tocca a te!' : 'Guarda la TV 📺', emoji: poi ? '🔜' : voce.cat.icona });
    }

    async function passa(testo, telefono = testo) {
      if (fase !== 'turno') return;
      fase = 'esito'; ferma(); passo++; ctx.setControls([]);
      ctx.phoneWait(tocca, { title: telefono, text: 'Guarda la TV 📺', emoji: '🤷' });
      ctx.stage.querySelector('.ej-centro').innerHTML = `<div class="ej-dice"><b>${testo}</b></div>`;
      if (await attendi(1300)) prossimoTurno();
    }

    async function risponde(p, d) {
      if (fase !== 'turno' || p.id !== tocca || d.k !== `${numero}-${turno}`) return;
      const testo = String(d.t || '').trim().slice(0, 60);
      if (!testo) return;
      const c = carteDi(p.id);
      let carta = d.carta === 'x2' && c.x2 > 0 ? 'x2' : d.carta === 'atk' && c.atk > 0 ? 'atk' : null;
      const vittima = carta === 'atk' ? ctx.players().find(x => x.id === d.chi && x.id !== p.id) : null;
      if (carta === 'atk' && !vittima) carta = null;
      if (carta) c[carta]--;
      fase = 'esito'; ferma(); passo++; ctx.setControls([]);
      ctx.phoneWait(p.id, { title: testo.toUpperCase(), text: 'Sarà giusta?', emoji: '🤞' });
      // suspense
      ctx.stage.querySelector('.ej-centro').innerHTML = `<div class="ej-dice">
        <div class="ej-chi">${renderBust(p.avatar, { size: 84 })}<span>${esc(p.name)} dice</span>${carta === 'x2' ? '<em class="x2">2X</em>' : carta === 'atk' ? `<em class="atk">⚔️ contro ${esc(vittima.name)}</em>` : ''}</div>
        <b>${esc(testo.toUpperCase())}</b></div>`;
      sfx.whoosh();
      if (!await attendi(carta ? 2400 : 1700)) return;
      const box = ctx.stage.querySelector('.ej-dice');
      if (giusta(testo, voce)) {
        box?.classList.add('si'); sfx.correct(); ctx.confetti?.();
        const n = PUNTI[scoperte - 1] * (carta === 'x2' ? 2 : 1);
        ctx.addPoints(p.id, n);
        if (scoperte === 1) statDi(p.id).lampo++;
        const tolto = !!vittima && vittima.score > 0;   // sotto zero non si va
        if (vittima) { ctx.addPoints(vittima.id, -1); statDi(p.id).colpi++; ctx.emote?.(vittima.id, 'triste', 2500); }
        ctx.emote?.(p.id, 'esulta', 2500);
        ctx.phoneWait(p.id, { title: 'GIUSTO! 🎉', text: `+${punti(n)}`, emoji: '🤩', mood: 'felice' });
        if (vittima) ctx.phoneWait(vittima.id, { title: `${p.name} ti ha attaccato!`, text: tolto ? 'Perdi 1 punto' : 'Ma eri già a zero 😅', emoji: '⚔️' });
        if (await attendi(1500)) soluzione(p, n, vittima, tolto);
        return;
      }
      box?.classList.add('no'); sfx.wrong();
      const perso = !!vittima && p.score > 0;
      if (vittima) {
        ctx.addPoints(p.id, -1); ctx.emote?.(p.id, 'triste', 2500);
        box?.insertAdjacentHTML('beforeend', `<small>Attacco fallito${perso ? `: ${esc(p.name)} −1` : ''} 💥</small>`);
      }
      ctx.phoneWait(p.id, { title: 'Sbagliato 😬', text: perso ? 'Attacco fallito: perdi 1 punto' : vittima ? 'Attacco fallito' : 'Guarda la TV 📺', emoji: '❌' });
      sbagliate.push(testo.toUpperCase());
      const no = ctx.stage.querySelector('.ej-no');
      if (no) no.innerHTML = sbagliate.slice(-5).map(t => `<span>❌ ${esc(t)}</span>`).join('');
      if (await attendi(vittima ? 2600 : 1800)) prossimoTurno();
    }

    function nessuno() { sfx.buzzer(); soluzione(null); }

    async function soluzione(p, n, vittima, tolto) {
      fase = 'soluzione'; ferma(); passo++; tocca = null;
      ctx.stage.querySelectorAll('.ej-carta').forEach(c => c.classList.add('su'));
      ctx.stage.querySelector('.ej-vale').textContent = '';
      ctx.stage.querySelector('.ej-no').innerHTML = '';
      ctx.stage.querySelector('.ej-centro').innerHTML = `<div class="ej-sol ${p ? 'si' : ''}"><b>${esc(voce.titolo)}</b>
        <p>${p ? `${renderBust(p.avatar, { size: 64 })}<span>${esc(p.name)} +${n}</span>${vittima ? `<span class="meno">⚔️ ${esc(vittima.name)} ${tolto ? '−1' : 'era già a 0'}</span>` : ''}` : '<span>Nessuno l\'ha indovinata 🙈</span>'}</p></div>`;
      for (const x of ctx.players().filter(conTel)) if (x.id !== p?.id && x.id !== vittima?.id) ctx.phoneWait(x.id, { title: voce.titolo, text: p ? `L'ha indovinata ${p.name}` : 'Nessuno l\'ha indovinata', emoji: voce.cat.icona });
      ctx.setControls([{ id: 'avanti', label: numero >= quanti ? 'Fine' : 'Prossimo indovinello', icon: '▶️', style: 'giallo' }]);
      // va avanti da solo, o prima con Avanti
      if (await attendi(6500)) avanti();
    }
    function avanti() { if (fase !== 'soluzione') return; numero >= quanti ? fine() : nuovo(); }

    function fine() {
      ferma(); fase = 'fine'; vivo = false; passo++;
      const premia = (k, m) => {
        const max = Math.max(0, ...[...stat.values()].map(s => s[k]));
        if (max) for (const [pid, s] of stat) if (s[k] === max) ctx.medaglia(pid, { ...m, desc: m.desc(max) });
      };
      premia('lampo', { emoji: '⚡', nome: 'Gli basta un\'emoji', desc: x => x === 1 ? '1 indovinata con una sola emoji' : `${x} indovinate con una sola emoji` });
      premia('colpi', { emoji: '⚔️', nome: 'Attaccabrighe', desc: x => x === 1 ? '1 attacco riuscito' : `${x} attacchi riusciti` });
      ctx.setControls([]); ctx.setQuestion(null); ctx.end();
    }

    function azione(id) {
      if (fase === 'impostazioni') {
        const [k, v] = id.split(':');
        if (k === 'q' && QUANTI.includes(+v)) quanti = +v;
        else if (k === 's' && SECONDI.includes(+v)) secondi = +v;
        else if (k === 'c' && CARTE.includes(+v)) carteATesta = +v;
        else if (k === 'k') { if (!categorie.has(v)) categorie.add(v); else if (categorie.size > 1) categorie.delete(v); }   // almeno una resta accesa
        else if (id === 'via' || id === 'next') return via();
        else if (id === 'end') { vivo = false; return ctx.end({ podio: false }); }
        else return;
        sfx.click(); return impostazioni();
      }
      if (id === 'end' && fase !== 'fine') return fine();
      if (id === 'salta') return passa('⏭️ Turno saltato');
      if (id === 'avanti' || id === 'next') return avanti();
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) {
        if (d?.a === 'dico') risponde(p, d);
        else if (d?.a === 'passo' && p.id === tocca && d.k === `${numero}-${turno}`) passa(`${esc(p.name)} passa`, 'Hai passato');
      },
      onPlayerJoin(p) {
        if (fase === 'turno') mandaTelefono(p);
        else ctx.phoneWait(p.id, { title: 'Indovina l\'Emoji 🤩', text: 'Guarda la TV 📺', emoji: '🍿' });
      },
      onPause(on) { inPausa = !!on; },
      destroy() { vivo = false; passo++; ferma(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO (solo chi è di turno)
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    if (view !== 'turno') return;
    const { root, esc } = api;
    let carta = null, chi = null, mandato = false;
    api.vibrate(120);
    root.innerHTML = `<form class="ejp">
      <div class="ejp-su"><span>${esc(d.cat)}</span><b>⭐ ${punti(d.vale)}</b></div>
      <div class="ejp-e">${[0, 1, 2].map(i => `<span class="${d.e[i] ? '' : 'no'}">${d.e[i] || '?'}</span>`).join('')}</div>
      <input class="ejp-t" type="text" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="send" placeholder="LA TUA RISPOSTA">
      <div class="ejp-carte">
        <button type="button" data-c="x2" ${d.x2 ? '' : 'disabled'}><b>2X</b><small>${d.x2 ? `ne hai ${d.x2}` : 'finiti'}</small></button>
        <button type="button" data-c="atk" ${d.atk && d.rivali.length ? '' : 'disabled'}><b>⚔️ ATTACCO</b><small>${d.atk ? `ne hai ${d.atk}` : 'finiti'}</small></button>
      </div>
      <div class="ejp-riv" hidden>${d.rivali.map(r => `<button type="button" data-r="${esc(r.id)}">${api.renderBust ? api.renderBust(r.avatar, { size: 44 }) : ''}<span>${esc(r.nome)}<small>⭐ ${r.punti || 0}</small></span></button>`).join('')}</div>
      <button class="btn big giallo ejp-ok" disabled></button>
      <button type="button" class="ejp-passo">Passo 🤷</button>
    </form>`;
    const q = s => root.querySelector(s), inp = q('.ejp-t'), ok = q('.ejp-ok');
    const aggiorna = () => {
      root.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === carta));
      root.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', b.dataset.r === chi));
      q('.ejp-riv').hidden = carta !== 'atk';
      const scritto = !!inp.value.trim();
      ok.disabled = !scritto || (carta === 'atk' && !chi);
      ok.textContent = !scritto ? 'Scrivi la risposta' : carta === 'atk' && !chi ? 'Chi attacchi?' : carta === 'x2' ? `Rispondo · +${d.vale * 2}` : carta === 'atk' ? '⚔️ Attacco!' : `Rispondo · +${d.vale}`;
    };
    const manda = x => { if (mandato) return; mandato = true; inp.blur(); api.sfx.pop(); api.send({ ...x, k: d.k }); };
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { carta = carta === b.dataset.c ? null : b.dataset.c; api.vibrate(15); aggiorna(); });
    root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { chi = b.dataset.r; api.vibrate(15); aggiorna(); });
    inp.oninput = aggiorna;
    q('form').onsubmit = e => { e.preventDefault(); if (!ok.disabled) manda({ a: 'dico', t: inp.value.trim(), carta, chi }); };
    q('.ejp-passo').onclick = () => manda({ a: 'passo' });
    aggiorna();
  },
};
