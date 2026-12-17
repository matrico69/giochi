// ============================================================
//  QUIZ LAMPO ⚡ — domande a 4 risposte, si risponde dal telefono
//  Le domande stanno in domande.json (stessa cartella)
// ============================================================

const SHAPES = [
  '<svg viewBox="0 0 40 40"><path d="M20 5 L36 33 L4 33 Z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>',
  '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" rx="5" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 40 40"><path d="M20 3 L37 20 L20 37 L3 20 Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
];

import { mescolaNuovi, visto, giaVisto } from '../../js/mazzo.js';
function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export default {
  nome: 'Quiz Lampo',
  icona: '⚡',
  colore: '#FFC94A',
  descrizione: 'Rispondi dal telefono: chi è più veloce prende più punti!',
  collegamento: true,
  minGiocatori: 1,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const cfg = await ctx.loadJSON('domande.json');
    const tempo = cfg.tempo || 20;
    const domande = cfg.mescola ? mescolaNuovi('quiz-lampo', cfg.domande) : cfg.domande;   // prima le domande mai uscite
    const ogni = cfg.classificaOgni || 5;
    const { esc, renderAvatar, sfx } = ctx;

    let n = -1, phase = 'idle', answers = new Map(), t0 = 0, revealDone = null, skipped = false;
    const stats = new Map(); // pid -> { giuste, serie, serieMax, piuVeloce }
    const st = pid => { if (!stats.has(pid)) stats.set(pid, { giuste: 0, serie: 0, serieMax: 0, piuVeloce: Infinity }); return stats.get(pid); };

    const phonePlayers = () => ctx.players({ conTelefono: true }).filter(p => p.connected);

    function draw(q) {
      ctx.stage.innerHTML = `
        <div class="ql">
          <div class="ql-top"><span class="ql-pill">Domanda ${n + 1} <b>/ ${domande.length}</b></span></div>
          <div class="ql-q card">${q.immagine ? `<img src="${esc(new URL(q.immagine, ctx.base).href)}" alt="">` : ''}<h1>${esc(q.domanda)}</h1></div>
          <div class="ql-answers">${q.risposte.map((r, i) => `
            <div class="ql-a a${i}" style="animation-delay:${.25 + i * .08}s">
              <span class="sh">${SHAPES[i]}</span><span class="tx">${esc(r)}</span><span class="who"></span>
            </div>`).join('')}</div>
          <div class="ql-count"><span class="num">0</span><span class="lab">risposte</span></div>
        </div>`;
    }

    function updateCount() {
      const c = ctx.stage.querySelector('.ql-count .num');
      if (c) { c.textContent = answers.size; c.parentElement.classList.remove('bump'); void c.offsetWidth; c.parentElement.classList.add('bump'); }
      const marks = {}; for (const p of ctx.players()) marks[p.id] = answers.has(p.id);
      ctx.markPlayers(marks);
      ctx.setInfo(`Domanda ${n + 1}/${domande.length} · risposte ${answers.size}/${phonePlayers().length}`);
    }

    async function ask(i) {
      n = i; answers = new Map(); phase = 'question'; skipped = false;
      const q = domande[n];
      visto('quiz-lampo', q);
      draw(q);
      sfx.whoosh();
      updateCount();
      ctx.setControls([
        { id: 'reveal', label: 'Mostra risposta', icon: '👁️' },
        { id: 'skip', label: 'Salta domanda', icon: '⏭️' },
        { id: 'end', label: 'Termina quiz', icon: '🏁', style: 'corallo' },
      ]);
      ctx.setQuestion({ numero: `${n + 1}/${domande.length}`, testo: q.domanda, risposte: q.risposte, corretta: q.corretta, nota: q.nota, prossima: domande[n + 1]?.domanda });
      ctx.sendAll('answer', { n, risposte: q.risposte, domanda: q.domanda }, p => !p.local);
      ctx.players().filter(p => p.local).forEach(p => ctx.phoneWait(p.id, { title: 'Guarda la TV', emoji: '📺' }));
      t0 = ctx.ora ? ctx.ora() : performance.now();
      ctx.timer.start(tempo, { onEnd: reveal });
      await new Promise(r => revealDone = r);
    }

    function reveal() {
      if (phase !== 'question') return;
      phase = 'reveal';
      ctx.timer.stop();
      const q = domande[n];
      const root = ctx.stage.querySelector('.ql');
      if (!root) return;
      if (skipped) { revealDone && revealDone(); return; }
      root.classList.add('revealed');
      root.querySelectorAll('.ql-a').forEach((a, i) => a.classList.add(i === q.corretta ? 'right' : 'wrong'));
      // avatar sulle risposte scelte
      for (const [pid, { a }] of answers) {
        const p = ctx.player(pid); const who = root.querySelector(`.ql-a.a${a} .who`);
        if (p && who) who.insertAdjacentHTML('beforeend', renderAvatar(p.avatar, { size: 66, animato: false }));
      }
      let anyRight = false;
      for (const p of phonePlayers()) {
        const ans = answers.get(p.id);
        if (ans && ans.a === q.corretta) {
          const pts = Math.round(1000 - 500 * Math.min(1, ans.t / (tempo * 1000)));
          ctx.addPoints(p.id, pts); anyRight = true; ctx.emote(p.id, 'esulta');
          const s = st(p.id); s.giuste++; s.serie++; s.serieMax = Math.max(s.serieMax, s.serie); s.piuVeloce = Math.min(s.piuVeloce, ans.t);
          ctx.sendTo(p.id, 'result', { ok: true, pts, giusta: q.risposte[q.corretta] });
        } else {
          ctx.sendTo(p.id, 'result', { ok: false, giusta: q.risposte[q.corretta], nessuna: !ans });
          ctx.emote(p.id, ans ? 'triste' : 'sorpreso');
          st(p.id).serie = 0;
        }
      }
      anyRight ? sfx.correct() : sfx.wrong();
      ctx.markPlayers({});
      ctx.setControls([{ id: 'next', label: 'Avanti', icon: '▶️', style: 'menta' }, { id: 'end', label: 'Termina quiz', icon: '🏁', style: 'corallo' }]);
      ctx.setInfo(`Domanda ${n + 1}/${domande.length} · risposta: ${q.risposte[q.corretta]}`);
      revealDone && revealDone();
    }

    async function run() {
      await ctx.intermezzo('via');
      for (let i = 0; i < domande.length; i++) {
        if (!ctx.alive) return;
        if (i > 0) await ctx.intermezzo('round', i === domande.length - 1 ? { titolo: 'Ultima domanda!', durata: 2200 } : { titolo: `Domanda ${i + 1}`, durata: 1500 });
        if (!ctx.alive) return;
        await ask(i);
        if (!ctx.alive) return;
        if (!skipped) await ctx.waitNext();
        if (!ctx.alive) return;
        const last = i === domande.length - 1;
        if (!last && (i + 1) % ogni === 0) { ctx.phoneWait(null, { title: 'Classifica!', text: 'Guarda la TV 🏆', emoji: '📊' }); await ctx.intermezzo('classifica'); await ctx.showScores({ title: 'Classifica' }); }
      }
      if (!ctx.alive) return;
      ctx.phoneWait(null, { title: 'Fine!', text: 'Ecco i risultati…', emoji: '🏁' });
      ctx.setControls([]); ctx.setQuestion(null);
      assegnaMedaglie();
      await ctx.intermezzo('classifica', { titolo: 'E il vincitore è…' });
      await ctx.showScores({ title: 'Classifica finale' });
      ctx.end();
    }
    function assegnaMedaglie() {
      const list = ctx.players({ conTelefono: true }).map(p => ({ p, s: st(p.id) }));
      if (!list.length) return;
      const best = (f, min) => { const v = Math.max(...list.map(x => f(x.s))); return v >= min ? list.filter(x => f(x.s) === v) : []; };
      const veloce = list.filter(x => x.s.piuVeloce < Infinity).sort((a, b) => a.s.piuVeloce - b.s.piuVeloce)[0];
      if (veloce) ctx.medaglia(veloce.p.id, { emoji: '⚡', nome: 'Fulmine', desc: `${(veloce.s.piuVeloce / 1000).toFixed(1)}s` });
      best(s => s.giuste, 1).forEach(x => ctx.medaglia(x.p.id, { emoji: '🎯', nome: 'Cecchino', desc: `${x.s.giuste} giuste` }));
      best(s => s.serieMax, 3).forEach(x => ctx.medaglia(x.p.id, { emoji: '🔥', nome: 'In fiamme', desc: `${x.s.serieMax} di fila` }));
      list.filter(x => x.s.giuste === 0).forEach(x => ctx.medaglia(x.p.id, { emoji: '🍀', nome: 'Sarà per la prossima' }));
    }

    run();

    return {
      onInput(p, d) {
        if (phase !== 'question' || !d || d.n !== n || answers.has(p.id)) return;
        const a = Number(d.a);
        if (!(a >= 0 && a < domande[n].risposte.length)) return;
        // tempo di reazione da quando la domanda è comparsa SUL SUO telefono: la rete lenta non toglie punti
        answers.set(p.id, { a, t: ctx.reazione ? ctx.reazione(d, t0) : performance.now() - t0 });
        ctx.sendTo(p.id, 'locked', { a });
        sfx.pop();
        updateCount();
        if (answers.size >= phonePlayers().length) setTimeout(reveal, 500);
      },
      onAction(id) {
        if (id === 'reveal' || (id === 'next' && phase === 'question')) reveal();
        else if (id === 'skip' && phase === 'question') { skipped = true; ctx.phoneWait(null, { title: 'Domanda saltata', emoji: '⏭️' }); reveal(); }
        else if (id === 'end') { phase = 'ended'; ctx.timer.stop(); ctx.setControls([]); ctx.setQuestion(null); assegnaMedaglie(); ctx.showScores({ title: 'Classifica finale' }).then(() => ctx.end()); }
      },
      onPlayerJoin(p) {
        if (phase === 'question' && !p.local && !answers.has(p.id)) ctx.sendTo(p.id, 'answer', { n, risposte: domande[n].risposte, domanda: domande[n].domanda });
      },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, data, api) {
    css();
    const root = api.root;
    if (view === 'answer') {
      root.innerHTML = `<div class="qp">
        <p class="qp-q">${api.esc(data.domanda)}</p>
        <div class="qp-grid">${data.risposte.map((r, i) => `<button class="qp-b a${i}" data-i="${i}"><span class="sh">${SHAPES[i]}</span><span>${api.esc(r)}</span></button>`).join('')}</div>
      </div>`;
      root.querySelectorAll('.qp-b').forEach(b => b.onclick = () => {
        api.vibrate(40); api.sfx.pop();
        root.querySelectorAll('.qp-b').forEach(x => { x.disabled = true; x.classList.toggle('picked', x === b); });
        api.send({ n: data.n, a: Number(b.dataset.i) });
      });
    } else if (view === 'locked') {
      root.innerHTML = `<div class="qp-msg"><div class="qp-dot a${data.a}">${SHAPES[data.a]}</div><h2>Risposta inviata!</h2><p>Incrocia le dita 🤞</p></div>`;
    } else if (view === 'result') {
      api.vibrate(data.ok ? [30, 40, 30] : 200);
      root.innerHTML = `<div class="qp-msg ${data.ok ? 'ok' : 'ko'}">
        <div class="qp-av">${api.renderAvatar(api.me.avatar, { size: 150, emote: data.ok ? 'esulta' : 'triste' })}</div>
        <h2>${data.ok ? 'Giusto!' : data.nessuna ? 'Tempo scaduto!' : 'Sbagliato!'}</h2>
        ${data.ok ? `<div class="qp-pts">+${data.pts}</div>` : `<p>Era: <b>${api.esc(data.giusta)}</b></p>`}
      </div>`;
      if (data.ok) api.sfx.correct(); else api.sfx.wrong();
    }
  },
};
