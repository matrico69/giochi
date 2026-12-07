// ============================================================
//  PASSAPAROLA 🎡 — la ruota dell'alfabeto
//  A turno, ogni giocatore ha la sua ruota di lettere e un tempo.
//  Risponde a voce; il game master (o la tastiera) dice giusta/sbagliata.
//  "Passaparola" salta la lettera: si ritorna dopo il giro.
//  Domande in domande.json (3 definizioni per lettera).
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const etichetta = q => (q.tipo === 'contiene' ? 'Contiene la' : 'Inizia con');

export default {
  nome: 'Passaparola',
  icona: '🎡',
  colore: '#63B8FF',
  descrizione: 'Una lettera alla volta, contro il tempo. Non la sai? Passaparola!',
  collegamento: false,
  minGiocatori: 1,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const cfg = await ctx.loadJSON('domande.json');
    const LETTERE = Object.keys(cfg.lettere);
    const tempo = cfg.tempo || 150, punti = cfg.puntiGiusta || 100, bonus = cfg.bonusPerfetto || 500;
    const { esc, sfx, renderBust } = ctx;

    // per ogni lettera mescolo le varianti: il giocatore i prende la variante i (così i primi 3 non si ripetono)
    const varianti = Object.fromEntries(LETTERE.map(l => [l, shuffle(cfg.lettere[l])]));
    const giocatori = ctx.players();
    const risultati = new Map(); // pid -> { giuste, sbagliate, avanzo, perfetto }

    let turno = null; // { p, ruota: [{l, q, stato}], i, giuste, sbagliate }
    let fase = 'idle', turnoFinito = null;

    // ---------- disegno ----------
    function draw() {
      const t = turno;
      const R = 318, CX = 470, CY = 385;
      // la ruota si disegna una volta per turno; poi si aggiornano solo le classi
      if (!ctx.stage.querySelector('.pp') || ctx.stage.dataset.turno !== t.p.id) {
        ctx.stage.dataset.turno = t.p.id;
        ctx.stage.innerHTML = `
          <div class="pp">
            <div class="pp-wheel">
              ${t.ruota.map((x, k) => {
                const a = (k / t.ruota.length) * Math.PI * 2 - Math.PI / 2;
                return `<div class="pp-l" data-k="${k}" style="left:${CX + R * Math.cos(a) - 38}px;top:${CY + R * Math.sin(a) - 38}px;animation-delay:${k * .03}s">${x.l}</div>`;
              }).join('')}
              <div class="pp-center" style="left:${CX - 150}px;top:${CY - 150}px"></div>
            </div>
            <div class="pp-side"></div>
          </div>`;
      }
      ctx.stage.querySelectorAll('.pp-l').forEach(el => {
        const x = t.ruota[el.dataset.k];
        el.className = `pp-l st-${x.stato} ${Number(el.dataset.k) === t.i ? 'cur' : ''}`;
      });
      const cur = t.ruota[t.i];
      ctx.stage.querySelector('.pp-center').innerHTML = `<div class="pp-big">${cur.l}</div>`;
      ctx.stage.querySelector('.pp-side').innerHTML = `
        <div class="pp-who">${renderBust(t.p.avatar, { size: 96 })}<div><div class="pp-name">${esc(t.p.name)}</div><div class="pp-count"><span class="ok">✓ <b>${t.giuste}</b></span><span class="ko">✗ <b>${t.sbagliate}</b></span><span class="rest">${t.ruota.filter(x => x.stato === 'attesa' || x.stato === 'passata').length} da fare</span></div></div></div>
        <div class="pp-clue card">
          <div class="pp-tag">${etichetta(cur.q)} <b>${cur.l}</b></div>
          <div class="pp-def">${esc(cur.q.definizione)}</div>
        </div>
        <div class="pp-keys"><span><kbd>G</kbd> giusta</span><span><kbd>X</kbd> sbagliata</span><span><kbd>SPAZIO</kbd> passaparola</span></div>`;
    }

    function syncGM() {
      const t = turno, cur = t.ruota[t.i];
      const nxt = prossimo(t.i);
      ctx.setQuestion({
        numero: `${cur.l} · ${t.p.name}`,
        testo: `${etichetta(cur.q)} ${cur.l}: ${cur.q.definizione}`,
        risposte: [cur.q.risposta], corretta: 0,
        nota: cur.stato === 'passata' ? 'Lettera già passata una volta' : '',
        prossima: nxt >= 0 && nxt !== t.i ? `${t.ruota[nxt].l} — ${t.ruota[nxt].q.definizione}` : '',
      });
      ctx.setInfo(`${t.p.name}: ${t.giuste} giuste, ${t.sbagliate} sbagliate`);
      // telefoni: chi gioca vede la definizione e può dire passaparola
      if (!t.p.local) ctx.sendTo(t.p.id, 'turno', { lettera: cur.l, tag: etichetta(cur.q), def: cur.q.definizione });
    }

    // prossima lettera ancora da fare dopo la posizione k (giro circolare)
    function prossimo(k) {
      const r = turno.ruota;
      for (let s = 1; s <= r.length; s++) {
        const j = (k + s) % r.length;
        if (r[j].stato === 'attesa' || r[j].stato === 'passata') return j;
      }
      return -1;
    }

    function giudica(esito) {
      if (fase !== 'turno') return;
      const t = turno, cur = t.ruota[t.i];
      if (esito === 'giusta') { cur.stato = 'giusta'; t.giuste++; ctx.addPoints(t.p.id, punti); ctx.emote(t.p.id, 'esulta', 1200); sfx.correct(); }
      else if (esito === 'sbagliata') { cur.stato = 'sbagliata'; t.sbagliate++; ctx.emote(t.p.id, 'triste', 1200); sfx.wrong(); }
      else { cur.stato = 'passata'; sfx.whoosh(); }
      const n = prossimo(t.i);
      if (n < 0) return fineTurno('completo');
      t.i = n;
      draw(); syncGM();
    }

    async function fineTurno(motivo) {
      if (fase !== 'turno') return;
      fase = 'fine';
      const avanzo = ctx.timer.remaining;
      ctx.timer.stop();
      const t = turno;
      const perfetto = t.giuste === t.ruota.length;
      if (perfetto) { ctx.addPoints(t.p.id, bonus); ctx.confetti(); sfx.fanfare(); }
      risultati.set(t.p.id, { giuste: t.giuste, sbagliate: t.sbagliate, avanzo: motivo === 'completo' ? avanzo : 0, perfetto });
      ctx.setQuestion(null);
      ctx.setControls([{ id: 'next', label: 'Avanti', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Termina gioco', icon: '🏁', style: 'corallo' }]);
      ctx.stage.querySelector('.pp-side').innerHTML = `
        <div class="pp-who">${renderBust(t.p.avatar, { size: 96, emote: t.giuste >= t.sbagliate ? 'esulta' : 'triste' })}<div><div class="pp-name">${esc(t.p.name)}</div></div></div>
        <div class="pp-sum card">
          <div class="pp-tag">${motivo === 'tempo' ? '⏰ Tempo scaduto!' : motivo === 'stop' ? 'Turno finito' : '🎉 Ruota completata!'}</div>
          <div class="pp-res"><div><b>${t.giuste}</b><span>giuste</span></div><div><b>${t.sbagliate}</b><span>sbagliate</span></div><div><b>+${t.giuste * punti + (perfetto ? bonus : 0)}</b><span>punti</span></div></div>
          ${perfetto ? `<div class="pp-perf">⭐ Perfetto! +${bonus} bonus</div>` : ''}
        </div>
        <div class="pp-keys"><span><kbd>SPAZIO</kbd> avanti</span></div>`;
      ctx.stage.querySelector('.pp-center').innerHTML = `<div class="pp-big small">${t.giuste}/${t.ruota.length}</div>`;
      if (!t.p.local) ctx.phoneWait(t.p.id, { title: `${t.giuste} giuste!`, text: perfetto ? 'Ruota perfetta! ⭐' : 'Bel turno 👏', emoji: '🎡', mood: t.giuste >= t.sbagliate ? 'felice' : 'triste' });
      await ctx.waitNext();
      turnoFinito && turnoFinito();
    }

    async function giocaTurno(p, idx) {
      turno = {
        p, i: 0, giuste: 0, sbagliate: 0,
        ruota: LETTERE.map(l => ({ l, q: varianti[l][idx % varianti[l].length], stato: 'attesa' })),
      };
      ctx.markPlayers(Object.fromEntries(giocatori.map(g => [g.id, g.id === p.id])));
      ctx.phoneWait(null, { title: `Tocca a ${p.name}`, text: 'Guarda la ruota sulla TV 🎡', emoji: '🎡' });
      await ctx.intermezzo('round', { titolo: `Tocca a ${p.name}!`, sottotitolo: `${LETTERE.length} lettere · ${tempo} secondi`, durata: 2200 });
      if (!ctx.alive) return;
      fase = 'turno';
      draw(); syncGM();
      ctx.setControls([
        { id: 'giusta', label: 'Giusta', icon: '✅', style: 'menta' },
        { id: 'sbagliata', label: 'Sbagliata', icon: '❌', style: 'corallo' },
        { id: 'passo', label: 'Passaparola', icon: '⏭️', style: 'cielo' },
        { id: 'stop', label: 'Chiudi turno', icon: '🏁', style: 'panna' },
      ]);
      ctx.timer.start(tempo, { onEnd: () => fineTurno('tempo') });
      await new Promise(r => turnoFinito = r);
    }

    function medaglie() {
      const arr = [...risultati].map(([pid, r]) => ({ pid, ...r }));
      if (!arr.length) return;
      const maxG = Math.max(...arr.map(r => r.giuste));
      if (maxG > 0) arr.filter(r => r.giuste === maxG).forEach(r => ctx.medaglia(r.pid, { emoji: '📚', nome: 'Enciclopedia', desc: `${r.giuste} giuste` }));
      arr.filter(r => r.perfetto).forEach(r => ctx.medaglia(r.pid, { emoji: '⭐', nome: 'Ruota perfetta' }));
      const veloce = arr.filter(r => r.avanzo > 0).sort((a, b) => b.avanzo - a.avanzo)[0];
      if (veloce) ctx.medaglia(veloce.pid, { emoji: '🏃', nome: 'Turbo', desc: `${veloce.avanzo}s avanzati` });
      arr.filter(r => r.sbagliate === 0 && r.giuste > 0 && !r.perfetto).forEach(r => ctx.medaglia(r.pid, { emoji: '🧊', nome: 'Sangue freddo', desc: 'zero errori' }));
    }

    async function run() {
      await ctx.intermezzo('via');
      for (let k = 0; k < giocatori.length; k++) {
        if (!ctx.alive) return;
        if (!ctx.player(giocatori[k].id)) continue; // rimosso nel frattempo
        await giocaTurno(giocatori[k], k);
      }
      if (!ctx.alive) return;
      ctx.setControls([]); ctx.markPlayers({});
      medaglie();
      await ctx.intermezzo('classifica', { titolo: 'E il re dell\'alfabeto è…' });
      await ctx.showScores({ title: 'Classifica finale' });
      ctx.end();
    }
    run();

    return {
      onAction(id) {
        if (id === 'giusta' || id === 'sbagliata') giudica(id);
        else if (id === 'passo' || (id === 'next' && fase === 'turno')) giudica('passo');
        else if (id === 'stop') fineTurno('stop');
        else if (id === 'end') { fase = 'chiuso'; ctx.timer.stop(); ctx.setQuestion(null); ctx.setControls([]); medaglie(); ctx.showScores({ title: 'Classifica finale' }).then(() => ctx.end()); }
      },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (k === 'g' || k === 'arrowup') giudica('giusta');
        else if (k === 'x' || k === 'arrowdown') giudica('sbagliata');
      },
      onInput(p, d) {
        if (d?.passo && turno && p.id === turno.p.id) giudica('passo');
      },
      onPlayerJoin(p) {
        if (fase === 'turno' && turno && p.id === turno.p.id) syncGM();
      },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO (solo per chi sta giocando il turno)
  // ----------------------------------------------------------
  phone(view, data, api) {
    css();
    if (view !== 'turno') return;
    api.root.innerHTML = `<div class="ppp">
      <div class="ppp-l">${api.esc(data.lettera)}</div>
      <div class="ppp-tag">${api.esc(data.tag)} ${api.esc(data.lettera)}</div>
      <p class="ppp-def">${api.esc(data.def)}</p>
      <p class="ppp-hint">Rispondi a voce! 🗣️</p>
      <button class="btn big cielo ppp-pass">⏭️ Passaparola</button>
    </div>`;
    api.root.querySelector('.ppp-pass').onclick = e => { api.vibrate(30); api.sfx.pop(); e.currentTarget.disabled = true; api.send({ passo: true }); };
  },
};
