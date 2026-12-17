// ============================================================
//  IL PREZZO È GIUSTO 💸
//  Sulla TV un prodotto assurdo, sul telefono si scrive quanto
//  costa. Vince chi ci va più vicino SENZA superarlo (se sforano
//  tutti, vince il più vicino). Prezzo esatto (±2%) = bonus.
//  Prodotti in prodotti.json + quelli aggiunti dall'iPad
//  ("nome prezzo", salvati sul Mac in localStorage).
// ============================================================

import { mescolaNuovi, visto, giaVisto } from '../../js/mazzo.js';
function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const euro = n => n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const CHIAVE = 'caciara-prezzi';
const miei = () => { try { return JSON.parse(localStorage.getItem(CHIAVE) || '[]'); } catch (e) { return []; } };

export default {
  nome: 'Il Prezzo è Giusto',
  corto: 'Prezzo Giusto',
  icona: '💸',
  colore: '#FFC93C',
  descrizione: 'Prodotti assurdi: indovina quanto costano senza sforare! Potete aggiungere i vostri dall\'iPad.',
  collegamento: true,
  minGiocatori: 1,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const avviso = t => (ctx.toast || (x => console.log(x)))(t);
    const DATI = await ctx.loadJSON('prodotti.json');
    const conTel = p => p && !p.local && p.connected !== false;
    const attendi = ms => new Promise(r => setTimeout(r, ms));

    let nRound = 8, secondi = 25, soloMiei = false;
    // 🔁 impostazioni ricordate per la rivincita
    ({ nRound = nRound, secondi = secondi, soloMiei = soloMiei } = ctx.ricordo || {});
    ctx.ricorda(() => ({ nRound, secondi, soloMiei }));
    let fase = 'impostazioni', round = 0, mazzo = [], prod = null, stime = new Map(), resto = 0, tInt = null, inPausa = false, vivo = true;
    const esatti = new Map();
    const pulisci = () => clearInterval(tInt);
    const tutti = () => soloMiei && miei().length ? miei() : [...DATI.prodotti, ...miei()];

    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null);
      const m = miei();
      ctx.stage.innerHTML = `<div class="pr"><div class="pr-setup">
        <div class="pr-big">💸</div>
        <h1 class="pr-logo">Il Prezzo è Giusto</h1>
        <p class="pr-sub">Indovina quanto costa, <b>senza sforare</b>! Prezzo esatto = bonus 🎯</p>
        <div class="pr-row">
          <div class="pr-box"><h3>Prodotti</h3><div class="pr-seg">${[5, 8, 12].map(k => `<button class="${nRound === k ? 'on' : ''}" data-r="${k}">${k}</button>`).join('')}</div></div>
          <div class="pr-box"><h3>Tempo</h3><div class="pr-seg">${[15, 25, 40].map(k => `<button class="${secondi === k ? 'on' : ''}" data-s="${k}">${k} s</button>`).join('')}</div></div>
          <div class="pr-box"><h3>Quali</h3><div class="pr-seg"><button class="${soloMiei ? '' : 'on'}" data-m="0">Tutti (${DATI.prodotti.length + m.length})</button><button class="${soloMiei ? 'on' : ''}" data-m="1" ${m.length ? '' : 'disabled'}>Solo i vostri (${m.length})</button></div></div>
        </div>
        <p class="pr-nota">${esc(DATI.nota)} · Aggiungete i vostri (anche presi da Amazon) dall'iPad: ➕ "nome prezzo"</p>
        ${m.length ? `<div class="pr-miei">${m.slice(-8).map(x => `<span>${x.emoji || '📦'} ${esc(x.nome)} · ${euro(x.prezzo)}</span>`).join('')}</div>` : ''}
        <button class="btn big giallo" data-a="via">💸 Si gioca</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-r]').forEach(b => b.onclick = () => azione('r:' + b.dataset.r));
      S.querySelectorAll('[data-s]').forEach(b => b.onclick = () => azione('s:' + b.dataset.s));
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(`Il Prezzo è Giusto · ${tutti().length} prodotti`);
      ctx.setControls([
        { id: 'via', label: 'Si gioca', icon: '💸', style: 'giallo' },
        { id: 'aggiungi', label: 'Aggiungi un prodotto', icon: '➕', style: 'cielo', chiedi: 'Nome e prezzo, es: Scaldapiedi USB 24,90' },
        { id: 'r:' + ({ 5: 8, 8: 12, 12: 5 }[nRound]), label: `Prodotti: ${nRound}`, icon: '🔢', style: 'panna' },
        { id: 's:' + ({ 15: 25, 25: 40, 40: 15 }[secondi]), label: `Tempo: ${secondi} s`, icon: '⏱️', style: 'panna' },
        ...(m.length ? [{ id: 'm:' + (soloMiei ? 0 : 1), label: soloMiei ? 'Usa tutti i prodotti' : 'Solo i nostri prodotti', icon: '📦', style: 'panna' }, { id: 'togli', label: 'Togli l\'ultimo aggiunto', icon: '🗑️', style: 'corallo' }] : []),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Il Prezzo è Giusto 💸', text: 'Tenete pronto il portafoglio…', emoji: '🛒' });
    }

    function aggiungi(testo) {
      const t = String(testo || '').trim();
      const m = t.match(/(\d+(?:[.,]\d{1,2})?)\s*€?\s*$/);
      if (!m) return avviso('Scrivi il nome e alla fine il prezzo, es: Ombrello per gatti 12,90');
      const prezzo = Number(m[1].replace(',', '.'));
      const nome = t.slice(0, m.index).replace(/[-–:,]\s*$/, '').trim();
      if (!nome || !(prezzo > 0)) return avviso('Manca il nome o il prezzo');
      const l = miei(); l.push({ emoji: '📦', nome: nome.slice(0, 60), desc: 'Aggiunto da voi', prezzo });
      localStorage.setItem(CHIAVE, JSON.stringify(l.slice(-200)));
      sfx.pop(); avviso(`📦 Aggiunto: ${nome} · ${euro(prezzo)}`);
      impostazioni();
    }

    async function nuovoRound() {
      if (!vivo) return;
      round++;
      if (!mazzo.length) mazzo = mescolaNuovi('prezzo', tutti()).reverse();   // pop = prima i mai visti
      prod = mazzo.pop(); visto('prezzo', prod);
      stime = new Map(); resto = secondi; fase = 'stima';
      sfx.whoosh?.();
      const chi = ctx.players().filter(conTel);
      ctx.stage.innerHTML = `<div class="pr pr-gioco">
        <div class="pr-tag">Prodotto ${round} di ${nRound}</div>
        <div class="pr-vetrina"><div class="pr-luci"></div><span class="pr-e">${prod.emoji || '📦'}</span><h2>${esc(prod.nome)}</h2><p>${esc(prod.desc || '')}</p></div>
        <div class="pr-sotto"><div class="pr-chi">${chi.map(p => `<div class="pr-p" data-id="${p.id}">${renderBust(p.avatar, { size: 60 })}<i>✅</i></div>`).join('')}</div><div class="pr-tempo">⏱️ <b>${resto}</b></div></div>
      </div>`;
      for (const p of chi) ctx.sendTo(p.id, 'stima', { nome: prod.nome, emoji: prod.emoji || '📦', round });
      ctx.setQuestion({ titolo: `💸 ${prod.nome}`, testo: euro(prod.prezzo) });
      ctx.setControls([{ id: 'svela', label: 'Svela il prezzo', icon: '💸', style: 'giallo' }]);
      pulisci();
      tInt = setInterval(() => {
        if (inPausa) return;
        resto--;
        const t = ctx.stage.querySelector('.pr-tempo b'); if (t) t.textContent = resto;
        if (resto <= 5 && resto > 0) sfx.tickSu?.((5 - resto) / 5);
        if (resto <= 0) svela();
      }, 1000);
    }
    function stima(p, v) {
      if (fase !== 'stima') return;
      const n = Math.round(Number(v) * 100) / 100;
      if (!(n >= 0 && n < 1e6)) return;
      stime.set(p.id, n); sfx.pop();
      ctx.stage.querySelector(`.pr-p[data-id="${p.id}"]`)?.classList.add('ok');
      ctx.phoneWait(p.id, { title: `Hai detto ${euro(n)}`, text: 'Guarda la TV 📺', emoji: '🤑' });
      if (ctx.players().filter(conTel).every(x => stime.has(x.id))) setTimeout(svela, 700);
    }

    async function svela() {
      if (fase !== 'stima') return;
      pulisci(); fase = 'svela';
      const P = prod.prezzo;
      const righe = [...stime].map(([pid, v]) => ({ p: ctx.player(pid), v, diff: P - v })).filter(r => r.p);
      // classifica: prima chi non ha sforato (più vicino), poi chi ha sforato (più vicino)
      righe.sort((a, b) => ((a.diff < 0) - (b.diff < 0)) || Math.abs(a.diff) - Math.abs(b.diff));
      const tuttiSforano = righe.length && righe.every(r => r.diff < 0);
      const premi = [3, 2, 1];
      ctx.stage.innerHTML = `<div class="pr pr-svela">
        <div class="pr-vetrina piccola"><span class="pr-e">${prod.emoji || '📦'}</span><h2>${esc(prod.nome)}</h2></div>
        <div class="pr-prezzo">💸 <b data-n="${P}">0,00 €</b></div>
        <div class="pr-righe">${righe.map((r, i) => `<div class="pr-r ${r.diff < 0 ? 'sfora' : ''}" style="animation-delay:${2.4 + i * .25}s">${renderBust(r.p.avatar, { size: 54 })}<b>${esc(r.p.name)}</b><span class="v">${euro(r.v)}</span><span class="d">${r.diff < 0 ? `sforato di ${euro(-r.diff)} 💥` : r.diff === 0 ? 'ESATTO! 🎯' : `−${euro(r.diff)}`}</span><span class="pt"></span></div>`).join('') || '<p class="pr-nessuno">Nessuno ha risposto 🙈</p>'}</div>
        ${tuttiSforano ? '<p class="pr-avviso">Avete sforato tutti! Vince comunque il più vicino 😅</p>' : ''}
      </div>`;
      // il prezzo sale come un contatore
      const el = ctx.stage.querySelector('.pr-prezzo b');
      const t0 = performance.now(), dur = 2000;
      await new Promise(r => { const f = () => { const k = Math.min(1, (performance.now() - t0) / dur); el.textContent = euro(P * (1 - Math.pow(1 - k, 3))); k < 1 ? requestAnimationFrame(f) : r(); }; f(); });
      sfx.fanfare?.();
      // punti
      const ok = tuttiSforano ? righe : righe.filter(r => r.diff >= 0);
      ok.slice(0, 3).forEach((r, i) => {
        let pt = premi[i];
        const esatto = Math.abs(r.diff) <= Math.max(.5, P * .02);
        if (esatto && r.diff >= 0) { pt += 2; esatti.set(r.p.id, (esatti.get(r.p.id) || 0) + 1); }
        ctx.addPoints(r.p.id, pt);
        const rr = ctx.stage.querySelectorAll('.pr-r')[righe.indexOf(r)];
        if (rr) { rr.classList.add('premio'); rr.querySelector('.pt').textContent = `+${pt}`; }
      });
      for (const r of righe) ctx.phoneWait(r.p.id, { title: euro(P), text: r.diff < 0 ? 'Hai sforato! 💥' : r.diff === 0 ? 'Prezzo ESATTO! 🎯' : `Mancavano ${euro(r.diff)}`, emoji: '💸', mood: ok.slice(0, 1).includes(r) ? 'felice' : undefined });
      ctx.setControls([{ id: 'next', label: round >= nRound ? 'Fine' : 'Prossimo prodotto', icon: '▶️', style: 'giallo' }]);
      await attendi(1200);
      await ctx.waitNext();
      if (fase !== 'svela') return;
      round >= nRound ? fine() : nuovoRound();
    }
    function fine() {
      pulisci(); fase = 'fine'; vivo = false;
      const best = Math.max(0, ...esatti.values());
      if (best) for (const [pid, n] of esatti) if (n === best) ctx.medaglia(pid, { emoji: '🎯', nome: 'Occhio da commesso', desc: `${n} prezzi esatti` });
      ctx.setControls([]); ctx.setQuestion(null); ctx.end();
    }

    function azione(id, valore) {
      if (fase === 'impostazioni') {
        if (id.startsWith('r:')) { nRound = Number(id.slice(2)) || 8; sfx.click(); return impostazioni(); }
        if (id.startsWith('s:')) { secondi = Number(id.slice(2)) || 25; sfx.click(); return impostazioni(); }
        if (id.startsWith('m:')) { soloMiei = id === 'm:1'; sfx.click(); return impostazioni(); }
        if (id === 'aggiungi') return valore != null ? aggiungi(valore) : aggiungi(prompt('Nome e prezzo, es: Scaldapiedi USB 24,90'));
        if (id === 'togli') { const l = miei(); l.pop(); localStorage.setItem(CHIAVE, JSON.stringify(l)); sfx.click(); return impostazioni(); }
      }
      switch (id) {
        case 'via': case 'next': if (fase === 'impostazioni') { round = 0; mazzo = []; nuovoRound(); } break;
        case 'svela': svela(); break;
        case 'end': vivo = false; if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
      }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) { if (d?.a === 'stima') stima(p, d.v); },
      onPlayerJoin(p) { if (fase === 'impostazioni') impostazioni(); else if (fase === 'stima' && !stime.has(p.id)) ctx.sendTo(p.id, 'stima', { nome: prod.nome, emoji: prod.emoji || '📦', round }); },
      onPause(on) { inPausa = !!on; },
      destroy() { vivo = false; pulisci(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    if (view !== 'stima') return;
    let s = '';
    root.innerHTML = `<div class="prp"><div class="prp-prod"><span>${d.emoji}</span><b>${esc(d.nome)}</b></div>
      <div class="prp-disp"><span class="n">0</span> €</div>
      <div class="prp-tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9, ',', 0, '⌫'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>
      <button class="btn big giallo prp-manda" disabled>Scrivi il prezzo</button></div>`;
    const disp = root.querySelector('.prp-disp .n'), btn = root.querySelector('.prp-manda');
    const aggiorna = () => { disp.textContent = s || '0'; btn.disabled = !s || s === ','; btn.textContent = btn.disabled ? 'Scrivi il prezzo' : `💸 Dico ${s} €`; };
    root.querySelector('.prp-tasti').onclick = e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (k == null) return;
      api.vibrate(12);
      if (k === '⌫') s = s.slice(0, -1);
      else if (k === ',') { if (!s.includes(',')) s = (s || '0') + ','; }
      else if (s.includes(',') ? s.split(',')[1].length < 2 : s.replace(/^0$/, '').length < 6) s = (s === '0' ? '' : s) + k;
      aggiorna();
    };
    btn.onclick = () => { btn.disabled = true; api.sfx.pop(); api.send({ a: 'stima', v: Number(s.replace(',', '.')) }); };
  },
};
