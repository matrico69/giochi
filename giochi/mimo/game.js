// ============================================================
//  IL MIMO 🤐 (18/12/2026, richiesta di Marco, regole prese dal video "Il gioco del mimo")
//  Due squadre. Le frasi le SCRIVONO gli avversari sul telefono (come nel video: ogni
//  squadra pensa le frasi da far mimare all'altra) oppure si pescano dal mazzo (354 frasi,
//  difficili, 🔞 anche per adulti). A turno un mimo della squadra vede la frase sul suo
//  telefono e la mima SENZA PARLARE; i compagni urlano. Gli AVVERSARI vedono la frase sul
//  telefono e decidono: ✅ indovinata / 🗣️ ha parlato. +1 a tutta la squadra.
// ============================================================
import { mescolaNuovi, visto } from '../../js/mazzo.js';
import { nomiSquadre, salvaNomeSquadra, nomiBaseSquadre, controlliNomi } from '../../js/squadre.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MAIU = s => String(s || '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('it-IT');
const nParole = t => MAIU(t).split(/[\s']+/).filter(Boolean).length;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default {
  nome: 'Il Mimo',
  icona: '🤐',
  colore: '#FF9F5A',
  descrizione: 'A squadre: le frasi le scrivono gli avversari (o le pesca il gioco, anche 🔞). Uno mima SENZA PARLARE, i compagni indovinano, gli avversari giudicano dal telefono.',
  collegamento: true,
  minGiocatori: 4,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('mi-on');
    const { esc, sfx, renderBust, renderAvatar } = ctx;
    const DATI = await ctx.loadJSON('frasi.json');
    const SQ = nomiSquadre();
    const conTel = p => p && !p.local && p.connected !== false;
    const attendi = ms => new Promise(r => setTimeout(r, ms));

    let fonte = 'misto', perTesta = 2, frasiSq = 5, secondi = 120, adulti = true, mostraN = true;
    // 🔁 impostazioni ricordate per la rivincita
    ({ fonte = fonte, perTesta = perTesta, frasiSq = frasiSq, secondi = secondi, adulti = adulti, mostraN = mostraN } = ctx.ricordo || {});
    ctx.ricorda(() => ({ fonte, perTesta, frasiSq, secondi, adulti, mostraN }));

    const squadra = new Map();
    let fase = 'squadre', pile = [[], []], scritte = new Map(), turno = 0, attiva = 0, giroMimo = [0, 0];
    let mimo = null, frase = null, resto = 0, tInt = null, inPausa = false, vivo = true, k = 0, cambiata = false;
    const fatti = [0, 0], tempi = new Map(), stats = new Map();
    const pulisci = () => clearInterval(tInt);
    const membri = s => ctx.players().filter(p => squadra.get(p.id) === s);
    const pronte = () => [0, 1].every(s => membri(s).filter(conTel).length >= 2);
    const assicura = p => { if (!squadra.has(p.id)) squadra.set(p.id, membri(0).length <= membri(1).length ? 0 : 1); };
    const squadreBarra = () => ctx.squadre?.(Object.fromEntries(ctx.players().map(p => [p.id, { i: squadra.get(p.id), emoji: SQ[squadra.get(p.id)]?.emoji }])));
    const mazzo = () => mescolaNuovi('mimo', DATI.frasi.filter(f => adulti || !f.a));

    // ======================================================
    //  SQUADRE + IMPOSTAZIONI
    // ======================================================
    function schermataSquadre() {
      pulisci(); fase = 'squadre';
      ctx.players().forEach(assicura);
      squadreBarra(); ctx.setQuestion(null);
      const ok = pronte();
      const seg = (nome, val, opz) => `<div class="mi-box"><h3>${nome}</h3><div class="mi-seg">${opz.map(([v, t]) => `<button class="${val === v ? 'on' : ''}" data-k="${nome}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
      ctx.stage.innerHTML = `<div class="mi"><div class="mi-setup">
        <h1 class="mi-title">🤐 Il Mimo</h1>
        <div class="mi-teams">${[0, 1].map(s => `<div class="mi-team t${s}"><h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2>
          <div class="mi-mem">${membri(s).map(p => `<button class="mi-pl" data-id="${p.id}">${renderBust(p.avatar, { size: 70 })}<span>${esc(p.name)}</span></button>`).join('') || '<p class="mi-vuoto">Nessuno…</p>'}</div></div>`).join('<div class="mi-vs">VS</div>')}</div>
        <div class="mi-row">
          ${seg('Frasi', fonte, [['scritte', '✍️ Le scrivete voi'], ['misto', '✍️ + 🎲'], ['mazzo', '🎲 Dal mazzo']])}
          ${fonte !== 'mazzo' ? seg('A testa', perTesta, [[1, '1'], [2, '2'], [3, '3']]) : seg('Per squadra', frasiSq, [[3, '3'], [5, '5'], [8, '8']])}
          ${seg('Tempo', secondi, [[60, '1 min'], [120, '2 min'], [180, '3 min'], [0, '∞']])}
          ${seg('Mazzo', adulti ? 1 : 0, [[0, '😇 Normale'], [1, '🔞 Anche adulti']])}
          ${seg('N° parole', mostraN ? 1 : 0, [[1, 'Sulla TV'], [0, 'Le mima']])}
        </div>
        <p class="mi-warn">${ok ? 'Tocca un giocatore per cambiarlo di squadra · le frasi le giudicano gli avversari dal telefono' : '⚠️ Servono almeno 2 telefoni per squadra'}</p>
        <div class="mi-row"><button class="btn panna" data-a="mischia">🔀 Mischia</button><button class="btn big menta" data-a="via" ${ok ? '' : 'disabled'}>▶ Inizia</button></div>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('.mi-pl').forEach(b => b.onclick = () => { squadra.set(b.dataset.id, 1 - squadra.get(b.dataset.id)); sfx.click(); schermataSquadre(); });
      S.querySelectorAll('.mi-team h2').forEach((h, i) => { h.style.cursor = 'pointer'; h.onclick = () => { const v = prompt(`Nome della squadra ${SQ[i].emoji}`, SQ[i].nome); if (v !== null) azione('nome:' + i, v); }; });
      S.querySelectorAll('[data-k]').forEach(b => b.onclick = () => azione(`set:${b.dataset.k}:${b.dataset.v}`));
      S.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo(`Il Mimo · ${DATI.frasi.length} frasi nel mazzo`);
      ctx.setControls([
        { id: 'via', label: 'Inizia', icon: '▶️', style: ok ? 'menta' : 'panna' },
        { id: 'mischia', label: 'Mischia squadre', icon: '🔀', style: 'panna' },
        ...ctx.players().map(p => { const s = squadra.get(p.id); return { id: 'p:' + p.id, label: `${p.name} → ${SQ[1 - s].nome}`, icon: SQ[s].emoji, style: s ? 'cielo' : 'rosa' }; }),
        ...controlliImp(),
        ...controlliNomi(SQ),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) { const s = squadra.get(p.id); ctx.sendTo(p.id, 'squadra', { sq: s, nome: SQ[s].nome, emoji: SQ[s].emoji }); }
    }

    // impostazioni anche dai comandi (iPad e capo lobby): ogni tocco passa all'opzione dopo
    const OPZ = {
      'Frasi': [['scritte', '✍️ Le scrivete voi'], ['misto', '✍️ + 🎲'], ['mazzo', '🎲 Dal mazzo']],
      'A testa': [[1, '1 a testa'], [2, '2 a testa'], [3, '3 a testa']],
      'Per squadra': [[3, '3 a squadra'], [5, '5 a squadra'], [8, '8 a squadra']],
      'Tempo': [[60, '1 min'], [120, '2 min'], [180, '3 min'], [0, '∞']],
      'Mazzo': [[0, '😇 Normale'], [1, '🔞 Anche adulti']],
      'N° parole': [[1, 'sulla TV'], [0, 'nascosto']],
    };
    const valore = k => ({ 'Frasi': fonte, 'A testa': perTesta, 'Per squadra': frasiSq, 'Tempo': secondi, 'Mazzo': adulti ? 1 : 0, 'N° parole': mostraN ? 1 : 0 })[k];
    function controlliImp() {
      return Object.keys(OPZ).filter(k => fonte === 'mazzo' ? k !== 'A testa' : k !== 'Per squadra').map(k => {
        const l = OPZ[k], i = l.findIndex(o => String(o[0]) === String(valore(k)));
        return { id: `set:${k}:${l[(i + 1) % l.length][0]}`, label: `${k}: ${(l[i] || l[0])[1]}`, icon: '⚙️', style: 'panna' };
      });
    }

    // ======================================================
    //  SCRITTURA: ognuno scrive le frasi che mimerà l'ALTRA squadra
    // ======================================================
    function scrittura() {
      fase = 'scrivi'; scritte = new Map(); k++;
      disegnaScrittura();
      for (const p of ctx.players().filter(conTel)) { const s = squadra.get(p.id); ctx.sendTo(p.id, 'scrivi', { n: perTesta, per: SQ[1 - s].nome, emoji: SQ[1 - s].emoji, k, adulti }); }
      ctx.setControls([{ id: 'basta', label: 'Basta scrivere, si parte', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' }]);
      ctx.setQuestion(null);
    }
    function disegnaScrittura() {
      ctx.stage.innerHTML = `<div class="mi"><div class="mi-setup">
        <div class="mi-big">✍️</div>
        <h1 class="mi-title">Scrivete le frasi!</h1>
        <p class="mi-sub">Ognuno scrive <b>${perTesta}</b> ${perTesta > 1 ? 'frasi' : 'frase'} da far mimare agli <b>AVVERSARI</b>. Più sono difficili, meglio è 😈</p>
        <div class="mi-teams">${[0, 1].map(s => `<div class="mi-team t${s}"><h2>${SQ[s].emoji} ${esc(SQ[s].nome)}</h2><div class="mi-mem">${membri(s).filter(conTel).map(p => `<div class="mi-pl ${scritte.has(p.id) ? 'ok' : ''}">${renderBust(p.avatar, { size: 70 })}<span>${esc(p.name)}</span><i>✅</i></div>`).join('')}</div></div>`).join('<div class="mi-vs">VS</div>')}</div>
      </div></div>`;
    }
    function riceviScritte(p, lista, kk) {
      if (fase !== 'scrivi' || kk !== k) return;
      const l = (Array.isArray(lista) ? lista : []).map(t => String(t || '').trim().replace(/\s+/g, ' ').slice(0, 80)).filter(t => t.length >= 2).slice(0, perTesta);
      if (!l.length) return;
      scritte.set(p.id, l); sfx.pop();
      ctx.phoneWait(p.id, { title: 'Frasi consegnate 😈', text: 'Aspetta gli altri…', emoji: '✍️' });
      disegnaScrittura();
      if (ctx.players().filter(conTel).every(x => scritte.has(x.id))) setTimeout(preparaPile, 800);
    }
    function preparaPile() {
      if (fase !== 'scrivi' && fase !== 'parti') return;
      pile = [[], []];
      for (const [pid, l] of scritte) { const s = squadra.get(pid); if (s == null) continue; for (const t of l) pile[1 - s].push({ t, da: pid }); }
      if (fonte === 'misto' || fonte === 'mazzo') {
        const quanti = fonte === 'mazzo' ? frasiSq : Math.max(pile[0].length, pile[1].length, 3);
        const m = mazzo(); let i = 0;
        for (const s of [0, 1]) while (pile[s].length < quanti && i < m.length) { const f = m[i++]; pile[s].push({ t: f.t, mazzo: true }); }
      }
      pile = pile.map(shuffle);
      if (!pile[0].length && !pile[1].length) return schermataSquadre();
      parti();
    }
    async function parti() {
      fase = 'intro'; turno = 0; attiva = Math.random() < .5 ? 0 : 1;
      await ctx.intermezzo('via', { titolo: 'Il Mimo', sottotitolo: 'Chi parla perde! 🤐' });
      if (vivo) prossimo();
    }

    // ======================================================
    //  TURNO
    // ======================================================
    function prossimo() {
      pulisci();
      if (!pile[attiva].length) attiva = 1 - attiva;
      if (!pile[attiva].length) return fine();
      const lista = membri(attiva).filter(conTel);
      if (!lista.length) { pile[attiva] = []; return prossimo(); }
      mimo = lista[giroMimo[attiva]++ % lista.length];
      frase = pile[attiva].shift(); turno++; cambiata = false; k++;
      if (frase.mazzo) visto('mimo', frase.t);
      fase = 'pronto';
      disegna();
      ctx.sendTo(mimo.id, 'mima', { t: MAIU(frase.t), n: nParole(frase.t), pronto: true, cambia: !!frase.mazzo || fonte !== 'scritte', k });
      for (const p of ctx.players().filter(conTel)) if (p.id !== mimo.id) ctx.phoneWait(p.id, { title: `${mimo.name} si prepara…`, text: squadra.get(p.id) === attiva ? 'Tra poco dovrete indovinare!' : 'Tra poco giudicate voi 👀', emoji: '🤐' });
      ctx.setQuestion({ titolo: `🤐 ${MAIU(frase.t)}`, testo: `Mima ${mimo.name} (${SQ[attiva].nome})`, nota: frase.da ? `Scritta da ${ctx.player(frase.da)?.name || '?'}` : 'Dal mazzo' });
      ctx.setControls([{ id: 'go', label: 'Via il tempo!', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      ctx.setInfo(`Turno ${turno} · ${SQ[0].nome} ${fatti[0]} – ${fatti[1]} ${SQ[1].nome}`);
    }
    function cambia() {
      if (fase !== 'pronto' || cambiata) return;
      cambiata = true;
      const m = mazzo(); frase = { t: m[0].t, mazzo: true }; visto('mimo', frase.t);
      ctx.sendTo(mimo.id, 'mima', { t: MAIU(frase.t), n: nParole(frase.t), pronto: true, cambia: false, k });
      ctx.setQuestion({ titolo: `🤐 ${MAIU(frase.t)}`, testo: `Mima ${mimo.name} (${SQ[attiva].nome})`, nota: 'Cambiata, dal mazzo' });
      disegna();
    }
    function via() {
      if (fase !== 'pronto') return;
      fase = 'mimo'; resto = secondi; k++;
      sfx.whoosh?.();
      disegna();
      ctx.sendTo(mimo.id, 'mima', { t: MAIU(frase.t), n: nParole(frase.t), k });
      for (const p of ctx.players().filter(conTel)) {
        if (p.id === mimo.id) continue;
        if (squadra.get(p.id) === attiva) ctx.sendTo(p.id, 'indovina', { chi: mimo.name, n: mostraN ? nParole(frase.t) : null });
        else ctx.sendTo(p.id, 'giudica', { t: MAIU(frase.t), chi: mimo.name, k });
      }
      ctx.setControls([
        { id: 'si', label: 'Indovinata!', icon: '✅', style: 'menta' },
        { id: 'parlato', label: 'Ha parlato', icon: '🗣️', style: 'corallo' },
        { id: 'tempo', label: '+30 s', icon: '⏱️', style: 'panna' },
        { id: 'resa', label: 'Si arrende', icon: '🏳️', style: 'panna' },
      ]);
      if (secondi) tInt = setInterval(() => {
        if (inPausa) return;
        resto--;
        const t = ctx.stage.querySelector('.mi-tempo b'); if (t) t.textContent = mmss(Math.max(0, resto));
        ctx.stage.querySelector('.mi-tempo')?.classList.toggle('poco', resto <= 10);
        if (resto <= 10 && resto > 0) sfx.tickSu?.((10 - resto) / 10);
        if (resto <= 0) esito('tempo');
      }, 1000);
    }

    async function esito(come, chi) {
      if (fase !== 'mimo') return;
      pulisci(); fase = 'esito';
      const ok = come === 'si';
      const usati = secondi ? secondi - resto : null;
      if (ok) {
        fatti[attiva]++;
        const sb = ctx.stage.querySelector(`.mi-sq.t${attiva} b`); if (sb) sb.textContent = fatti[attiva];
        membri(attiva).forEach(p => { ctx.addPoints(p.id, 1); ctx.emote(p.id, 'esulta', 2000); });
        const st = stats.get(mimo.id) || { ok: 0 }; st.ok++; stats.set(mimo.id, st);
        if (usati != null) { const b = tempi.get(mimo.id); if (b == null || usati < b) tempi.set(mimo.id, usati); }
        sfx.correct(); ctx.confetti({ count: 60 });
      } else sfx.wrong();
      const titolo = ok ? '✅ INDOVINATA!' : come === 'parlato' ? '🗣️ HA PARLATO!' : come === 'resa' ? '🏳️ SI ARRENDE' : '⏰ TEMPO SCADUTO';
      ctx.stage.querySelector('.mi')?.insertAdjacentHTML('beforeend', `<div class="mi-esito ${ok ? 'ok' : 'ko'}"><small>${titolo}</small><b>${esc(MAIU(frase.t))}</b>${ok && usati != null ? `<span>in ${mmss(usati)}${chi ? ' · confermata da ' + esc(chi) : ''}</span>` : ''}</div>`);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: titolo, text: MAIU(frase.t), emoji: ok ? '🎉' : '😬', mood: ok && squadra.get(p.id) === attiva ? 'felice' : undefined });
      ctx.setInfo(`${SQ[0].nome} ${fatti[0]} – ${fatti[1]} ${SQ[1].nome}`);
      ctx.setControls([{ id: 'next', label: 'Prossimo mimo', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Termina', icon: '🏁', style: 'corallo' }]);
      ctx.setQuestion(null);
      await attendi(2500);
      await ctx.waitNext();
      if (fase !== 'esito' || !vivo) return;
      attiva = 1 - attiva;
      prossimo();
    }

    function fine() {
      pulisci(); fase = 'fine'; vivo = false;
      const vince = fatti[0] === fatti[1] ? null : fatti[0] > fatti[1] ? 0 : 1;
      if (vince != null) membri(vince).forEach(p => ctx.addPoints(p.id, 2));
      const best = Math.min(...tempi.values());
      if (Number.isFinite(best)) for (const [pid, t] of tempi) if (t === best) ctx.medaglia(pid, { emoji: '⚡', nome: 'Mimo lampo', desc: `Fatta indovinare in ${mmss(t)}` });
      const top = Math.max(0, ...[...stats.values()].map(s => s.ok));
      if (top >= 2) for (const [pid, s] of stats) if (s.ok === top) ctx.medaglia(pid, { emoji: '🎭', nome: 'Mimo d\'oro', desc: `${s.ok} frasi fatte indovinare` });
      ctx.setControls([]); ctx.setQuestion(null); ctx.end();
    }

    // ======================================================
    //  DISEGNO TV
    // ======================================================
    function disegna() {
      const n = nParole(frase.t);
      ctx.stage.innerHTML = `<div class="mi mi-gioco t${attiva}">
        <div class="mi-punti">${[0, 1].map(s => `<div class="mi-sq t${s} ${s === attiva ? 'on' : ''}"><span>${SQ[s].emoji} ${esc(SQ[s].nome)}</span><b>${fatti[s]}</b><small>${pile[s].length} da mimare</small></div>`).join('')}</div>
        <div class="mi-palco">
          <div class="mi-attore">${renderAvatar(mimo.avatar, { size: 300, animato: true })}<div class="mi-nome">${esc(mimo.name)}</div></div>
          <div class="mi-lato">
            ${fase === 'pronto' ? `<div class="mi-prep">🤐 <b>${esc(mimo.name)}</b> legge la frase…<small>Pronto? Si parte dal telefono</small></div>` : ''}
            ${fase === 'mimo' && mostraN ? `<div class="mi-parole">${Array.from({ length: n }, () => '<i></i>').join('')}<small>${n} ${n === 1 ? 'parola' : 'parole'}</small></div>` : ''}
            ${fase === 'mimo' ? `<div class="mi-tempo">${secondi ? `⏱️ <b>${mmss(resto)}</b>` : '⏱️ <b>∞</b>'}</div><div class="mi-zitto">🤫 NON SI PARLA!</div>` : ''}
          </div>
        </div>
      </div>`;
    }

    function azione(id, valore) {
      if (id.startsWith('nome:')) { salvaNomeSquadra(+id.slice(5), valore ?? ''); Object.assign(SQ[+id.slice(5)], nomiSquadre()[+id.slice(5)]); if (fase === 'squadre') schermataSquadre(); return; }
      if (id === 'nomi-base') { nomiBaseSquadre(); [0, 1].forEach(i => Object.assign(SQ[i], nomiSquadre()[i])); if (fase === 'squadre') schermataSquadre(); return; }
      if (fase === 'squadre') {
        if (id.startsWith('p:')) { const pid = id.slice(2); if (squadra.has(pid)) { squadra.set(pid, 1 - squadra.get(pid)); schermataSquadre(); } return; }
        if (id.startsWith('set:')) {
          const [, kk, v] = id.split(':');
          if (kk === 'Frasi') fonte = v;
          if (kk === 'A testa') perTesta = +v;
          if (kk === 'Per squadra') frasiSq = +v;
          if (kk === 'Tempo') secondi = +v;
          if (kk === 'Mazzo') adulti = v === '1';
          if (kk === 'N° parole') mostraN = v === '1';
          sfx.click(); return schermataSquadre();
        }
        if (id === 'mischia') { shuffle(ctx.players()).forEach((p, i) => squadra.set(p.id, i % 2)); sfx.whoosh?.(); return schermataSquadre(); }
        if (id === 'via' || id === 'next') { if (!pronte()) return; return fonte === 'mazzo' ? (fase = 'parti', scritte = new Map(), preparaPile()) : scrittura(); }
      }
      switch (id) {
        case 'basta': if (fase === 'scrivi') preparaPile(); break;
        case 'go': via(); break;
        case 'si': esito('si', 'il game master'); break;
        case 'parlato': esito('parlato'); break;
        case 'resa': esito('resa'); break;
        case 'tempo': if (fase === 'mimo' && secondi) resto += 30; break;
        case 'end': vivo = false; if (fase === 'squadre') ctx.end({ podio: false }); else fine(); break;
      }
    }
    schermataSquadre();

    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'cambia-sq' && fase === 'squadre') { squadra.set(p.id, 1 - squadra.get(p.id)); return schermataSquadre(); }
        if (d.a === 'frasi') return riceviScritte(p, d.l, d.k);
        if (p.id === mimo?.id && d.k === k) {
          if (d.a === 'via') return via();
          if (d.a === 'cambia') return cambia();
          if (d.a === 'resa') return esito('resa');
        }
        // giudicano SOLO gli avversari
        if (fase === 'mimo' && d.k === k && squadra.get(p.id) === 1 - attiva) {
          if (d.a === 'si') return esito('si', p.name);
          if (d.a === 'parlato') return esito('parlato');
        }
      },
      onPlayerJoin(p) {
        assicura(p); squadreBarra();
        if (fase === 'squadre') return schermataSquadre();
        if (!conTel(p)) return;
        if (fase === 'scrivi' && !scritte.has(p.id)) { const s = squadra.get(p.id); ctx.sendTo(p.id, 'scrivi', { n: perTesta, per: SQ[1 - s].nome, emoji: SQ[1 - s].emoji, k, adulti }); }
        if (fase === 'mimo' && p.id !== mimo.id) squadra.get(p.id) === attiva ? ctx.sendTo(p.id, 'indovina', { chi: mimo.name, n: mostraN ? nParole(frase.t) : null }) : ctx.sendTo(p.id, 'giudica', { t: MAIU(frase.t), chi: mimo.name, k });
        if ((fase === 'mimo' || fase === 'pronto') && p.id === mimo.id) ctx.sendTo(p.id, 'mima', { t: MAIU(frase.t), n: nParole(frase.t), pronto: fase === 'pronto', cambia: fase === 'pronto' && !cambiata && (!!frase.mazzo || fonte !== 'scritte'), k });
      },
      onPause(on) { inPausa = !!on; },
      destroy() { vivo = false; pulisci(); document.body.classList.remove('mi-on'); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    if (view === 'squadra') {
      root.innerHTML = `<div class="mip mip-msg"><div class="mip-big">${d.emoji}</div><h1>Sei in ${esc(d.nome)}</h1><button class="btn panna" id="mip-c">🔁 Cambia squadra</button></div>`;
      root.querySelector('#mip-c').onclick = () => { api.vibrate(20); api.send({ a: 'cambia-sq' }); };
    } else if (view === 'scrivi') {
      root.innerHTML = `<div class="mip">
        <h2>✍️ Scrivi ${d.n > 1 ? d.n + ' frasi' : 'una frase'} per ${d.emoji} ${esc(d.per)}</h2>
        <p class="mip-nota">La mimeranno loro. Film, modi di dire, situazioni assurde${d.adulti ? ', anche roba 🔞' : ''}… più è difficile, meglio è 😈</p>
        ${Array.from({ length: d.n }, (_, i) => `<input class="mip-in" maxlength="80" autocomplete="off" placeholder="Frase ${i + 1}">`).join('')}
        <button class="btn big menta" id="mip-manda">📨 Consegna</button>
      </div>`;
      const ins = [...root.querySelectorAll('.mip-in')];
      root.querySelector('#mip-manda').onclick = e => {
        const l = ins.map(i => i.value.trim()).filter(Boolean);
        if (l.length < d.n) { ins.find(i => !i.value.trim())?.focus(); api.vibrate([30, 40, 30]); return; }
        e.target.disabled = true; api.vibrate(40); api.send({ a: 'frasi', l, k: d.k });
      };
    } else if (view === 'mima') {
      root.innerHTML = `<div class="mip mip-mima ${d.pronto ? 'pronto' : ''}">
        <p class="mip-ruolo">🤐 Tocca a TE mimare · ${d.n} ${d.n === 1 ? 'parola' : 'parole'}</p>
        <div class="mip-frase">${esc(d.t)}</div>
        ${d.pronto ? `<button class="btn big menta" id="mip-via">▶️ Sono pronto, VIA!</button>${d.cambia ? '<button class="btn panna" id="mip-cambia">🔄 Cambia frase (una volta)</button>' : ''}`
          : `<p class="mip-zitto">🤫 Non parlare! Niente suoni, niente labiale.</p><button class="btn panna" id="mip-resa">🏳️ Mi arrendo</button>`}
      </div>`;
      root.querySelector('#mip-via')?.addEventListener('click', e => { e.target.disabled = true; api.vibrate(40); api.send({ a: 'via', k: d.k }); });
      root.querySelector('#mip-cambia')?.addEventListener('click', e => { e.target.disabled = true; api.send({ a: 'cambia', k: d.k }); });
      const r = root.querySelector('#mip-resa');
      if (r) r.onclick = () => { if (r.dataset.ok) { r.disabled = true; api.send({ a: 'resa', k: d.k }); } else { r.dataset.ok = 1; r.textContent = '🏳️ Sicuro? Tocca ancora'; } };
    } else if (view === 'indovina') {
      root.innerHTML = `<div class="mip mip-msg"><div class="mip-big">🗣️</div><h1>Indovina!</h1><p>Guarda <b>${esc(d.chi)}</b> e urla la risposta${d.n ? ` · <b>${d.n}</b> ${d.n === 1 ? 'parola' : 'parole'}` : ''}</p></div>`;
    } else if (view === 'giudica') {
      root.innerHTML = `<div class="mip mip-giudica">
        <p class="mip-ruolo">👀 Siete i GIUDICI: mima <b>${esc(d.chi)}</b></p>
        <div class="mip-frase">${esc(d.t)}</div>
        <button class="btn big menta" id="mip-si">✅ L'HANNO DETTA!</button>
        <button class="btn corallo" id="mip-parla">🗣️ Ha parlato!</button>
        <p class="mip-nota">Non suggerite 😏</p>
      </div>`;
      root.querySelector('#mip-si').onclick = e => { e.target.disabled = true; api.vibrate(40); api.send({ a: 'si', k: d.k }); };
      const pb = root.querySelector('#mip-parla');
      pb.onclick = () => { if (pb.dataset.ok) { pb.disabled = true; api.send({ a: 'parlato', k: d.k }); } else { pb.dataset.ok = 1; pb.textContent = '🗣️ Sicuro? Tocca ancora'; api.vibrate(20); } };
    }
  },
};
