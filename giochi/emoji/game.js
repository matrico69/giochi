// ============================================================
//  INDOVINA DALL'EMOJI 🤩 (22/12/2026, richiesta di Marco)
//  Solo col GAME MASTER: si risponde A VOCE e lui segna giusto o
//  sbagliato (vede la soluzione sull'iPad).
//  Con la prima emoji rispondono tutti, uno alla volta; se nessuno
//  indovina si scopre la seconda e si rifà il giro, poi la terza.
//  L'indovinello dopo comincia dal concorrente dopo.
//  1 emoji = 3 punti · 2 emoji = 2 · 3 emoji = 1.
//  Carte (dal telefono): 2X (raddoppia se è giusta) e ATTACCO (se è
//  giusta toglie 1 punto a chi vuoi, se è sbagliata lo perdi tu).
// ============================================================

import { mescolaNuovi, visto } from '../../js/mazzo.js';
function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const PUNTI = [3, 2, 1];                        // con 1, 2, 3 emoji scoperte
const punti = n => n === 1 ? '1 punto' : `${n} punti`;
const giro = (lista, x) => lista[(lista.indexOf(x) + 1) % lista.length];
const QUANTI = [6, 10, 15], SECONDI = [20, 30, 45], CARTE = [1, 2, 3];

export default {
  nome: 'Indovina dall\'Emoji',
  corto: 'Emoji',
  icona: '🤩',
  colore: '#FF8FB8',
  descrizione: 'Tre emoji, una alla volta: che film è? Rispondete a voce, uno alla volta: il game master dice se è giusta. Con il 2X raddoppi i punti, con l\'ATTACCO ne togli uno a un amico… ma se sbagli lo perdi tu!',
  collegamento: true,
  serveGm: true,                               // parte solo col game master collegato
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const CAT = (await ctx.loadJSON('indovinelli.json')).categorie;

    let quanti = 10, secondi = 30, carteATesta = 2, categorie = CAT.map(c => c.id);
    // 🔁 impostazioni ricordate per la rivincita
    ({ quanti = quanti, secondi = secondi, carteATesta = carteATesta, categorie = categorie } = ctx.ricordo || {});
    categorie = new Set(categorie);
    ctx.ricorda(() => ({ quanti, secondi, carteATesta, categorie: [...categorie] }));

    let fase = 'impostazioni', vivo = true, inPausa = false, tInt = null, passo = 0;
    let numero = 0, mazzo = [], voce = null, ordine = [], turno = 0, scoperte = 0, resto = 0, tocca = null, inizia = null, armata = null;   // armata: { carta, chi } scelta da chi è di turno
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
        <h1 class="ej-logo">Indovina dall'Emoji</h1>
        <div class="ej-row">
          <div class="ej-box"><h3>Indovinelli</h3>${seg('q', QUANTI, quanti)}</div>
          <div class="ej-box"><h3>Tempo</h3>${seg('s', SECONDI, secondi, ' s')}</div>
          <div class="ej-box"><h3>2X e ATTACCHI a testa</h3>${seg('c', CARTE, carteATesta)}</div>
        </div>
        <div class="ej-box"><h3>Categorie</h3><div class="ej-seg">${CAT.map(c => `<button class="${categorie.has(c.id) ? 'on' : ''}" data-az="k:${c.id}">${c.icona} ${esc(c.nome)}</button>`).join('')}</div></div>
        <button class="btn big giallo" data-az="via">🤩 Si gioca</button>
      </div></div>`;
      ctx.stage.querySelectorAll('[data-az]').forEach(b => b.onclick = () => azione(b.dataset.az));
      ctx.setInfo('Indovina dall\'Emoji · impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Si gioca', icon: '🤩', style: 'giallo' },
        { id: 'q:' + giro(QUANTI, quanti), label: `Indovinelli: ${quanti}`, icon: '🔢', style: 'panna' },
        { id: 's:' + giro(SECONDI, secondi), label: `Tempo: ${secondi} s`, icon: '⏱️', style: 'panna' },
        { id: 'c:' + giro(CARTE, carteATesta), label: `2X e ATTACCHI: ${carteATesta}`, icon: '🃏', style: 'panna' },
        ...CAT.map(c => ({ id: 'k:' + c.id, label: `${c.nome}: ${categorie.has(c.id) ? 'sì' : 'no'}`, icon: categorie.has(c.id) ? '✅' : '⬜', style: 'panna' })),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: 'Indovina dall\'Emoji 🤩', text: 'Si comincia tra poco…', emoji: '🍿' });
    }

    async function via() {
      if (!ctx.gm) { sfx.wrong(); return ctx.toast('🎛️ Serve il game master'); }
      if (ctx.players().length < 2) { sfx.wrong(); return ctx.toast('Servono almeno 2 giocatori'); }
      fase = 'via'; passo++; ctx.setControls([]);
      numero = 0; mazzo = []; carte.clear(); stat.clear();
      inizia = null;
      await ctx.intermezzo('via', { titolo: 'Indovina dall\'Emoji', sottotitolo: 'Una alla volta!' });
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
      const tutti = ctx.players().map(p => p.id);
      if (!tutti.length) return fine();
      numero++; passo++;
      voce = pesca(); turno = -1; scoperte = 1;
      // il primo a caso, poi comincia sempre il concorrente dopo
      const da = inizia ? (tutti.indexOf(inizia) + 1) % tutti.length : Math.floor(Math.random() * tutti.length);
      inizia = tutti[da];
      ordine = [...tutti.slice(da), ...tutti.slice(0, da)];
      sfx.whoosh();
      ctx.stage.innerHTML = `<div class="ej ej-gioco">
        <div class="ej-testa"><span class="ej-num">${numero} di ${quanti}</span><span class="ej-cat">${voce.cat.icona} ${esc(voce.cat.nome)}</span><span class="ej-vale"></span></div>
        <div class="ej-carte">${voce.e.map(e => `<div class="ej-carta"><i>?</i><span>${e}</span></div>`).join('')}</div>
        <div class="ej-centro"></div>
        <div class="ej-ordine"></div>
      </div>`;
      ctx.setQuestion({ numero: `${numero} di ${quanti}`, titolo: `${voce.e.join(' ')} · ${voce.cat.nome}`, testo: voce.titolo, nota: voce.anche ? `Vale anche: ${voce.anche.join(', ')}` : '' });
      scopri(); prossimoTurno();
    }

    function scopri() { ctx.stage.querySelectorAll('.ej-carta')[scoperte - 1]?.classList.add('su'); sfx.pop(); }

    function prossimoTurno() {
      ferma(); passo++;
      // chi è uscito dalla stanza non conta più
      for (let i = ordine.length - 1; i >= 0; i--) if (!ctx.player(ordine[i])) { ordine.splice(i, 1); if (i <= turno) turno--; }
      if (!ordine.length) return nessuno();
      if (++turno >= ordine.length) {           // giro finito: un'altra emoji e si ricomincia
        if (scoperte >= 3) return nessuno();
        turno = 0; scoperte++; scopri();
      }
      tocca = ordine[turno]; armata = null;
      fase = 'turno'; resto = secondi;
      ctx.stage.querySelector('.ej-vale').textContent = `⭐ ${punti(PUNTI[scoperte - 1])}`;
      ctx.stage.querySelector('.ej-ordine').innerHTML = ordine.map((id, i) => `<span class="${i < turno ? 'fatto' : i === turno ? 'ora' : ''}">${renderBust(ctx.player(id).avatar, { size: 52, animato: false })}</span>`).join('');
      disegnaTurno(); comandi();
      for (const x of ctx.players()) mandaTelefono(x);
      tInt = setInterval(() => {
        if (inPausa || resto <= 0) return;
        resto--;
        const t = ctx.stage.querySelector('.ej-tempo');
        if (t) { t.textContent = resto; t.classList.toggle('poco', resto <= 5); }
        if (resto <= 5 && resto > 0) sfx.tickSu((5 - resto) / 5);
        if (resto <= 0) sfx.timeUp();           // tempo finito: decide comunque il game master
      }, 1000);
    }

    const etichetta = () => !armata ? '' : armata.carta === 'x2' ? '<em class="x2">2X</em>' : `<em class="atk">⚔️ contro ${esc(ctx.player(armata.chi)?.name || '')}</em>`;
    function disegnaTurno() {
      const p = ctx.player(tocca), c = carteDi(tocca);
      ctx.stage.querySelector('.ej-centro').innerHTML = `<div class="ej-tocca">${renderBust(p.avatar, { size: 130 })}
        <div><small>Tocca a</small><b>${esc(p.name)}</b><div class="ej-mie">${armata ? etichetta() : `<span class="${c.x2 ? '' : 'zero'}">2X · ${c.x2}</span><span class="atk ${c.atk ? '' : 'zero'}">⚔️ · ${c.atk}</span>`}</div></div>
        <div class="ej-tempo ${resto <= 5 ? 'poco' : ''}">${resto}</div></div>`;
    }
    function comandi() {
      const p = ctx.player(tocca);
      ctx.setInfo(`${numero} di ${quanti} · tocca a ${p.name}${armata ? (armata.carta === 'x2' ? ' · 2X' : ` · ⚔️ contro ${ctx.player(armata.chi)?.name || ''}`) : ''}`);
      // il numero nel comando scarta i doppi tocchi arrivati al turno dopo
      ctx.setControls([
        { id: `si:${passo}`, label: `${p.name}: GIUSTO`, icon: '✅', style: 'menta', segreto: true },
        { id: `no:${passo}`, label: `${p.name}: SBAGLIATO`, icon: '❌', style: 'corallo', segreto: true },
      ]);
    }

    function mandaTelefono(p) {
      if (p.id === tocca) return ctx.sendTo(p.id, 'turno', {
        k: `${numero}-${passo}`, cat: `${voce.cat.icona} ${voce.cat.nome}`, e: voce.e.slice(0, scoperte), vale: PUNTI[scoperte - 1], ...carteDi(p.id), armata,
        rivali: ctx.players().filter(x => x.id !== p.id).map(x => ({ id: x.id, nome: x.name, avatar: x.avatar, punti: x.score })),
      });
      const poi = ordine[turno + 1] === p.id || (turno + 1 === ordine.length && scoperte < 3 && ordine[0] === p.id);
      ctx.phoneWait(p.id, { title: `Tocca a ${ctx.player(tocca)?.name || '…'}`, text: poi ? 'Preparati: dopo tocca a te!' : 'Guarda la TV 📺', emoji: poi ? '🔜' : voce.cat.icona });
    }

    // chi è di turno sceglie (o toglie) una carta: si consuma solo quando il game master giudica
    function arma(p, d) {
      if (fase !== 'turno' || p.id !== tocca || d.k !== `${numero}-${passo}`) return;
      const c = carteDi(p.id);
      const chi = d.carta === 'atk' ? ctx.players().find(x => x.id === d.chi && x.id !== p.id)?.id : null;
      armata = d.carta === 'x2' && c.x2 ? { carta: 'x2' } : d.carta === 'atk' && c.atk && chi ? { carta: 'atk', chi } : null;
      if (armata) sfx.pop();
      disegnaTurno(); comandi();
    }

    async function verdetto(ok) {
      if (fase !== 'turno') return;
      const p = ctx.player(tocca);
      if (!p) return prossimoTurno();
      const vittima = armata?.carta === 'atk' ? ctx.player(armata.chi) : null;
      const doppio = armata?.carta === 'x2';
      const cartellino = etichetta();
      if (armata) carteDi(p.id)[armata.carta]--;
      fase = 'esito'; ferma(); passo++; ctx.setControls([]);
      const perso = !ok && !!vittima && p.score > 0;   // sotto zero non si va
      ctx.stage.querySelector('.ej-centro').innerHTML = `<div class="ej-dice ${ok ? 'si' : 'no'}">
        <div class="ej-chi">${renderBust(p.avatar, { size: 84 })}<span>${esc(p.name)}</span>${cartellino}</div>
        <b>${ok ? 'GIUSTO!' : 'SBAGLIATO!'}</b>${!ok && vittima ? `<small>Attacco fallito${perso ? `: ${esc(p.name)} −1` : ''} 💥</small>` : ''}</div>`;
      if (ok) {
        sfx.correct(); ctx.confetti?.();
        const n = PUNTI[scoperte - 1] * (doppio ? 2 : 1);
        ctx.addPoints(p.id, n);
        if (scoperte === 1) statDi(p.id).lampo++;
        const tolto = !!vittima && vittima.score > 0;
        if (vittima) { ctx.addPoints(vittima.id, -1); statDi(p.id).colpi++; ctx.emote?.(vittima.id, 'triste', 2500); }
        ctx.emote?.(p.id, 'esulta', 2500);
        ctx.phoneWait(p.id, { title: 'GIUSTO! 🎉', text: `+${punti(n)}`, emoji: '🤩', mood: 'felice' });
        if (vittima) ctx.phoneWait(vittima.id, { title: `${p.name} ti ha attaccato!`, text: tolto ? 'Perdi 1 punto' : 'Ma eri già a zero 😅', emoji: '⚔️' });
        if (await attendi(1700)) soluzione(p, n, vittima, tolto);
        return;
      }
      sfx.wrong();
      if (vittima) { ctx.addPoints(p.id, -1); ctx.emote?.(p.id, 'triste', 2500); }
      ctx.phoneWait(p.id, { title: 'Sbagliato 😬', text: perso ? 'Attacco fallito: perdi 1 punto' : vittima ? 'Attacco fallito' : 'Guarda la TV 📺', emoji: '❌' });
      if (await attendi(vittima ? 2400 : 1500)) prossimoTurno();
    }

    function nessuno() { sfx.buzzer(); soluzione(null); }

    async function soluzione(p, n, vittima, tolto) {
      fase = 'soluzione'; ferma(); passo++; tocca = null;
      ctx.stage.querySelectorAll('.ej-carta').forEach(c => c.classList.add('su'));
      ctx.stage.querySelector('.ej-vale').textContent = '';
      ctx.stage.querySelector('.ej-ordine').innerHTML = '';
      ctx.stage.querySelector('.ej-centro').innerHTML = `<div class="ej-sol ${p ? 'si' : ''}"><b>${esc(voce.titolo)}</b>
        <p>${p ? `${renderBust(p.avatar, { size: 64 })}<span>${esc(p.name)} +${n}</span>${vittima ? `<span class="meno">⚔️ ${esc(vittima.name)} ${tolto ? '−1' : 'era già a 0'}</span>` : ''}` : '<span>Nessuno l\'ha indovinata 🙈</span>'}</p></div>`;
      for (const x of ctx.players()) if (x.id !== p?.id && x.id !== vittima?.id) ctx.phoneWait(x.id, { title: voce.titolo, text: p ? `L'ha indovinata ${p.name}` : 'Nessuno l\'ha indovinata', emoji: voce.cat.icona });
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
      if (fase === 'turno' && id === `si:${passo}`) return verdetto(true);
      if (fase === 'turno' && id === `no:${passo}`) return verdetto(false);
      if (id === 'avanti' || id === 'next') return avanti();
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) {
        if (d?.a === 'carta') arma(p, d);
      },
      onPlayerJoin(p) {
        if (fase === 'turno') mandaTelefono(p);
        else ctx.phoneWait(p.id, { title: 'Indovina dall\'Emoji 🤩', text: 'Guarda la TV 📺', emoji: '🍿' });
      },
      onPause(on) { inPausa = !!on; },
      destroy() { vivo = false; passo++; ferma(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO (solo chi è di turno: risponde a voce, qui ci sono le carte)
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    if (view !== 'turno') return;
    const { root, esc } = api;
    let carta = d.armata?.carta || null, chi = d.armata?.chi || null;
    api.vibrate(120);
    root.innerHTML = `<div class="ejp">
      <div class="ejp-su"><span>${esc(d.cat)}</span><b></b></div>
      <div class="ejp-e">${[0, 1, 2].map(i => `<span class="${d.e[i] ? '' : 'no'}">${d.e[i] || '?'}</span>`).join('')}</div>
      <div class="ejp-voce"><b>Tocca a te!</b><span>Dillo a voce 🗣️</span></div>
      <div class="ejp-carte">
        <button data-c="x2" ${d.x2 ? '' : 'disabled'}><b>2X</b><small>${d.x2 ? `ne hai ${d.x2}` : 'finiti'}</small></button>
        <button data-c="atk" ${d.atk && d.rivali.length ? '' : 'disabled'}><b>⚔️ ATTACCO</b><small>${d.atk ? `ne hai ${d.atk}` : 'finiti'}</small></button>
      </div>
      <div class="ejp-riv" hidden>${d.rivali.map(r => `<button data-r="${esc(r.id)}">${api.renderBust(r.avatar, { size: 44 })}<span>${esc(r.nome)}<small>⭐ ${r.punti || 0}</small></span></button>`).join('')}</div>
    </div>`;
    const q = s => root.querySelector(s);
    const aggiorna = () => {
      root.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === carta));
      root.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', b.dataset.r === chi));
      q('.ejp-riv').hidden = carta !== 'atk';
      q('.ejp-su b').textContent = `⭐ ${punti(d.vale * (carta === 'x2' ? 2 : 1))}`;
    };
    const manda = () => { api.vibrate(15); api.sfx.pop(); aggiorna(); api.send({ a: 'carta', carta: carta === 'atk' && !chi ? null : carta, chi, k: d.k }); };
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { carta = carta === b.dataset.c ? null : b.dataset.c; chi = null; manda(); });
    root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { chi = b.dataset.r; manda(); });
    aggiorna();
  },
};
