// ============================================================
//  IL PREZZO È GIUSTO 💸
//  Sulla TV un prodotto assurdo, sul telefono si scrive quanto
//  costa. Vince chi ci va più vicino, sopra o sotto (19/12, Marco:
//  'punti a chi si avvicina di più, in eccesso o difetto').
//  Prezzo esatto (±2%) = bonus.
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
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const BANDIERA = { IT: '🇮🇹', FR: '🇫🇷', ES: '🇪🇸', DE: '🇩🇪', BE: '🇧🇪', NL: '🇳🇱', AT: '🇦🇹', PT: '🇵🇹', LU: '🇱🇺', IE: '🇮🇪', CH: '🇨🇭' };
// 🛒 prezzo vero da uno scontrino (Open Prices) → prodotto del gioco
const daScontrino = v => ({
  emoji: '🛒', nome: v.nome, prezzo: v.prezzo, img: v.img, fonte: 'super',
  desc: [v.marca, v.qta].filter(Boolean).join(' · '),
  dove: `🧾 ${[v.negozio, v.citta].filter(Boolean).join(', ') || 'supermercato'} ${BANDIERA[v.paese] || ''}${v.data ? ' · ' + MESI[+v.data.slice(5, 7) - 1] + ' ' + v.data.slice(0, 4) : ''}`,
});
// se il file non c'è ancora (il robot non è passato) prova a chiederli dal vivo
async function prezziDalVivo() {
  const out = [];
  for (let pg = 1; pg <= 4; pg++) {
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
      const j = await (await fetch(`https://prices.openfoodfacts.org/api/v1/prices?currency=EUR&type=PRODUCT&size=100&page=${pg}&order_by=-date&location__osm_address_country_code=IT`, { signal: ctrl.signal })).json();
      clearTimeout(t);
      for (const it of j.items || []) {
        const pr = it.product || {}, nome = (pr.product_name || '').trim();
        if (!nome || !pr.image_url || it.price_per || it.price_is_discounted || !(it.price >= .2)) continue;
        const l = it.location || {};
        out.push({ nome, marca: (pr.brands || '').split(',')[0], qta: pr.quantity || '', prezzo: it.price, img: pr.image_url, negozio: l.osm_brand || l.osm_name || '', citta: l.osm_address_city || '', paese: l.osm_address_country_code || 'IT', data: it.date || '' });
      }
    } catch (e) { break; }
  }
  return out;
}
// 🌍 foto dei prodotti famosi da Wikipedia (come nel Pavimento)
async function fotoWiki(titoli) {
  const C = 'caciara-pr-img'; let cache = {};
  try { cache = JSON.parse(localStorage.getItem(C) || '{}'); } catch (e) {}
  const mancano = [...new Set(titoli)].filter(t => !(t in cache));
  if (mancano.length) try {
    const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=900&titles=' + encodeURIComponent(mancano.join('|'));
    const ctrl = new AbortController(); const tt = setTimeout(() => ctrl.abort(), 8000);
    const j = await (await fetch(u, { signal: ctrl.signal })).json(); clearTimeout(tt);
    const nome = Object.fromEntries(mancano.map(t => [t, t]));
    for (const n of [...(j.query?.normalized || []), ...(j.query?.redirects || [])]) for (const t of mancano) if (nome[t] === n.from) nome[t] = n.to;
    const per = {}; for (const pg of Object.values(j.query?.pages || {})) per[pg.title] = pg.thumbnail?.source || '';
    for (const t of mancano) cache[t] = per[nome[t]] || '';
    localStorage.setItem(C, JSON.stringify(cache));
  } catch (e) {}
  return cache;
}
const carica = (url, ms = 6000) => new Promise(ok => {
  const im = new Image(); let fatto = false;
  const fine = v => { if (!fatto) { fatto = true; ok(v); } };
  im.onload = () => fine(im.naturalWidth > 20); im.onerror = () => fine(false);
  setTimeout(() => fine(false), ms); im.src = url;
});
const FONTI = [['super', '🛒 Supermercato'], ['famosi', '🌍 Famosi'], ['assurdi', '🤪 Assurdi'], ['miei', '📝 I vostri']];

export default {
  nome: 'Il Prezzo è Giusto',
  corto: 'Prezzo Giusto',
  icona: '💸',
  colore: '#FFC93C',
  descrizione: 'Prodotti VERI del supermercato con la foto e il prezzo dello scontrino, cose famose e prodotti assurdi: indovina quanto costano: vince chi ci va più vicino!',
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
    let SUPER = []; try { SUPER = ((await ctx.loadJSON('supermercato.json')).prodotti || []).map(daScontrino); } catch (e) {}
    let FAM = []; try { FAM = (await ctx.loadJSON('famosi.json')).prodotti || []; } catch (e) {}
    const conTel = p => p && !p.local && p.connected !== false;
    const attendi = ms => new Promise(r => setTimeout(r, ms));

    let nRound = 8, secondi = 25, fonti = ['famosi', 'assurdi', 'miei'];   // 🛒 supermercato spento di base (Marco: più cose assurde)
    // 🔁 impostazioni ricordate per la rivincita
    ({ nRound = nRound, secondi = secondi, fonti = fonti } = ctx.ricordo || {});
    fonti = new Set(fonti);
    ctx.ricorda(() => ({ nRound, secondi, fonti: [...fonti] }));
    let fase = 'impostazioni', round = 0, mazzo = [], prod = null, stime = new Map(), resto = 0, tInt = null, inPausa = false, vivo = true;
    const esatti = new Map();
    const pulisci = () => clearInterval(tInt);
    const perFonte = k => k === 'super' ? SUPER : k === 'famosi' ? FAM : k === 'assurdi' ? DATI.prodotti : miei();
    const tutti = () => { const l = [...fonti].flatMap(perFonte); return l.length ? l : DATI.prodotti; };

    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      ctx.setQuestion(null);
      const m = miei();
      ctx.stage.innerHTML = `<div class="pr"><div class="pr-setup">
        <div class="pr-big">💸</div>
        <h1 class="pr-logo">Il Prezzo è Giusto</h1>
        <p class="pr-sub">Indovina quanto costa: vince chi ci va <b>più vicino</b>, sopra o sotto! Prezzo esatto = bonus 🎯</p>
        <div class="pr-row">
          <div class="pr-box"><h3>Prodotti</h3><div class="pr-seg">${[5, 8, 12].map(k => `<button class="${nRound === k ? 'on' : ''}" data-r="${k}">${k}</button>`).join('')}</div></div>
          <div class="pr-box"><h3>Tempo</h3><div class="pr-seg">${[15, 25, 40].map(k => `<button class="${secondi === k ? 'on' : ''}" data-s="${k}">${k} s</button>`).join('')}</div></div>
        </div>
        <div class="pr-box"><h3>Quali prodotti</h3><div class="pr-seg">${FONTI.map(([k, t]) => `<button class="${fonti.has(k) ? 'on' : ''}" data-m="${k}" ${perFonte(k).length || k === 'super' ? '' : 'disabled'}>${t} (${k === 'super' && !SUPER.length ? 'dal vivo' : perFonte(k).length})</button>`).join('')}</div></div>
        <p class="pr-nota">🛒 Supermercato = prezzi VERI da scontrini (Open Prices) con la foto del prodotto · 🌍 Famosi = prezzo di listino all'uscita · 🤪 ${esc(DATI.nota)} · ➕ i vostri dall'iPad: "nome prezzo"</p>
        ${m.length ? `<div class="pr-miei">${m.slice(-8).map(x => `<span>${x.emoji || '📦'} ${esc(x.nome)} · ${euro(x.prezzo)}</span>`).join('')}</div>` : ''}
        <button class="btn big giallo" data-a="via">💸 Si gioca</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-r]').forEach(b => b.onclick = () => azione('r:' + b.dataset.r));
      S.querySelectorAll('[data-s]').forEach(b => b.onclick = () => azione('s:' + b.dataset.s));
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));   // accende/spegne una fonte
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(`Il Prezzo è Giusto · ${tutti().length} prodotti`);
      ctx.setControls([
        { id: 'via', label: 'Si gioca', icon: '💸', style: 'giallo' },
        { id: 'aggiungi', label: 'Aggiungi un prodotto', icon: '➕', style: 'cielo', chiedi: 'Nome e prezzo, es: Scaldapiedi USB 24,90' },
        { id: 'r:' + ({ 5: 8, 8: 12, 12: 5 }[nRound]), label: `Prodotti: ${nRound}`, icon: '🔢', style: 'panna' },
        { id: 's:' + ({ 15: 25, 25: 40, 40: 15 }[secondi]), label: `Tempo: ${secondi} s`, icon: '⏱️', style: 'panna' },
        ...FONTI.map(([k, t]) => ({ id: 'm:' + k, label: `${t}: ${fonti.has(k) ? 'sì' : 'no'}`, icon: fonti.has(k) ? '✅' : '⬜', style: 'panna' })),
        ...(m.length ? [{ id: 'togli', label: 'Togli l\'ultimo aggiunto', icon: '🗑️', style: 'corallo' }] : []),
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
      // prende il prossimo prodotto; se ha una foto che non si carica, passa al successivo (max 6 tentativi)
      for (let i = 0; i < 6; i++) {
        if (!mazzo.length) {
          // 🛒 i prodotti del supermercato sono tanti: al massimo 1 su 4, il resto assurdi/famosi/vostri
          const l = tutti(), sup = l.filter(x => x.fonte === 'super'), altri = l.filter(x => x.fonte !== 'super');
          const quanti = altri.length ? Math.min(sup.length, Math.ceil(altri.length / 3)) : sup.length;
          mazzo = mescolaNuovi('prezzo', [...altri, ...mescolaNuovi('prezzo', sup).slice(0, quanti)]).reverse();   // pop = prima i mai visti
        }
        prod = mazzo.pop(); visto('prezzo', prod);
        if (!prod.img || await carica(prod.img)) break;
        prod = { ...prod, img: null };
        if (prod.fonte !== 'super') break;          // i famosi senza foto vanno bene con l'emoji
      }
      if (!vivo) return;
      stime = new Map(); resto = secondi; fase = 'stima';
      sfx.whoosh?.();
      const chi = ctx.players().filter(conTel);
      ctx.stage.innerHTML = `<div class="pr pr-gioco">
        <div class="pr-tag">Prodotto ${round} di ${nRound}</div>
        <div class="pr-vetrina ${prod.img ? 'con-foto' : ''}"><div class="pr-luci"></div>${prod.img ? `<img class="pr-foto" src="${esc(prod.img)}" alt="">` : `<span class="pr-e">${prod.emoji || '📦'}</span>`}<h2>${esc(prod.nome)}</h2><p>${esc(prod.desc || '')}</p>${prod.dove ? `<small class="pr-dove">${esc(prod.dove)}</small>` : ''}</div>
        <div class="pr-sotto"><div class="pr-chi">${chi.map(p => `<div class="pr-p" data-id="${p.id}">${renderBust(p.avatar, { size: 60 })}<i>✅</i></div>`).join('')}</div><div class="pr-tempo">⏱️ <b>${resto}</b></div></div>
      </div>`;
      for (const p of chi) ctx.sendTo(p.id, 'stima', { nome: prod.nome, emoji: prod.emoji || '📦', img: prod.img || null, round });
      ctx.setQuestion({ titolo: `💸 ${prod.nome}`, testo: euro(prod.prezzo), nota: prod.dove || prod.desc || '' });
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
      // classifica: il più vicino, sopra o sotto
      righe.sort((a, b) => Math.abs(a.diff) - Math.abs(b.diff));
      const premi = [3, 2, 1];
      ctx.stage.innerHTML = `<div class="pr pr-svela">
        <div class="pr-vetrina piccola ${prod.img ? 'con-foto' : ''}">${prod.img ? `<img class="pr-foto" src="${esc(prod.img)}" alt="">` : `<span class="pr-e">${prod.emoji || '📦'}</span>`}<h2>${esc(prod.nome)}</h2>${prod.dove ? `<small class="pr-dove">${esc(prod.dove)}</small>` : ''}</div>
        <div class="pr-prezzo">💸 <b data-n="${P}">0,00 €</b></div>
        <div class="pr-righe">${righe.map((r, i) => `<div class="pr-r" style="animation-delay:${2.4 + i * .25}s">${renderBust(r.p.avatar, { size: 54 })}<b>${esc(r.p.name)}</b><span class="v">${euro(r.v)}</span><span class="d">${r.diff === 0 ? 'ESATTO! 🎯' : r.diff < 0 ? `+${euro(-r.diff)} ⬆️` : `−${euro(r.diff)} ⬇️`}</span><span class="pt"></span></div>`).join('') || '<p class="pr-nessuno">Nessuno ha risposto 🙈</p>'}</div>
      </div>`;
      // il prezzo sale come un contatore
      const el = ctx.stage.querySelector('.pr-prezzo b');
      const t0 = performance.now(), dur = 2000;
      await new Promise(r => { const f = () => { const k = Math.min(1, (performance.now() - t0) / dur); el.textContent = euro(P * (1 - Math.pow(1 - k, 3))); k < 1 ? requestAnimationFrame(f) : r(); }; f(); });
      sfx.fanfare?.();
      // punti
      const ok = righe;
      ok.slice(0, 3).forEach((r, i) => {
        let pt = premi[i];
        const esatto = Math.abs(r.diff) <= Math.max(.5, P * .02);
        if (esatto) { pt += 2; esatti.set(r.p.id, (esatti.get(r.p.id) || 0) + 1); }
        ctx.addPoints(r.p.id, pt);
        const rr = ctx.stage.querySelectorAll('.pr-r')[righe.indexOf(r)];
        if (rr) { rr.classList.add('premio'); rr.querySelector('.pt').textContent = `+${pt}`; }
      });
      for (const r of righe) ctx.phoneWait(r.p.id, { title: euro(P), text: r.diff === 0 ? 'Prezzo ESATTO! 🎯' : r.diff < 0 ? `Troppo alto di ${euro(-r.diff)}` : `Troppo basso di ${euro(r.diff)}`, emoji: '💸', mood: ok.slice(0, 1).includes(r) ? 'felice' : undefined });
      ctx.setControls([{ id: 'next', label: round >= nRound ? 'Fine' : 'Prossimo prodotto', icon: '▶️', style: 'giallo' }]);
      await attendi(1200);
      await ctx.waitNext();
      if (fase !== 'svela') return;
      round >= nRound ? fine() : nuovoRound();
    }
    // prima di partire: prezzi dal vivo se il file non c'è, foto dei famosi da Wikipedia
    async function parti() {
      fase = 'carico';
      ctx.stage.innerHTML = `<div class="pr"><div class="pr-setup"><div class="pr-big">🛒</div><h1 class="pr-logo">Vado a fare la spesa…</h1></div></div>`;
      if (fonti.has('super') && !SUPER.length) SUPER = (await prezziDalVivo()).map(daScontrino);
      if (fonti.has('famosi') && FAM.length) { const f = await fotoWiki(FAM.map(x => x.w)); FAM = FAM.map(x => ({ ...x, img: x.img || f[x.w] || null })); }
      if (!vivo) return;
      fase = 'impostazioni'; nuovoRound();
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
        if (id.startsWith('m:')) { const k = id.slice(2); fonti.has(k) ? fonti.delete(k) : fonti.add(k); sfx.click(); return impostazioni(); }
        if (id === 'aggiungi') return valore != null ? aggiungi(valore) : aggiungi(prompt('Nome e prezzo, es: Scaldapiedi USB 24,90'));
        if (id === 'togli') { const l = miei(); l.pop(); localStorage.setItem(CHIAVE, JSON.stringify(l)); sfx.click(); return impostazioni(); }
      }
      switch (id) {
        case 'via': case 'next': if (fase === 'impostazioni') { round = 0; mazzo = []; parti(); } break;
        case 'svela': svela(); break;
        case 'end': vivo = false; if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
      }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) { if (d?.a === 'stima') stima(p, d.v); },
      onPlayerJoin(p) { if (fase === 'impostazioni') impostazioni(); else if (fase === 'stima' && !stime.has(p.id)) ctx.sendTo(p.id, 'stima', { nome: prod.nome, emoji: prod.emoji || '📦', img: prod.img || null, round }); },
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
    root.innerHTML = `<div class="prp"><div class="prp-prod">${d.img ? `<img src="${esc(d.img)}" alt="">` : `<span>${d.emoji}</span>`}<b>${esc(d.nome)}</b></div>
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
