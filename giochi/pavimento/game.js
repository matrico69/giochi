import { eimg } from '../../js/emoji.js';
// ============================================================
//  IL PAVIMENTO 🟦  (stile "The Floor")
//  Ognuno ha una casella del pavimento con una categoria.
//  Lo sfidante (a caso) sceglie un vicino e lo sfida sulla
//  categoria DELL'ALTRO: sulla TV escono foto, si dice a voce
//  cosa sono. Due cronometri a scacchi: risposta giusta = il
//  tempo passa all'altro; "passo" = 3 secondi di penalità.
//  Chi finisce il tempo perde e il vincitore si prende le sue
//  caselle. Vince chi resta da solo sul pavimento.
//  Giudici: game master (iPad), tasto G sulla TV, oppure i
//  telefoni di chi non sta giocando (vedono la risposta).
//  Senza spettatori e senza GM giudica l'avversario.
//  Foto: Wikipedia (titoli in categorie.json) e flagcdn.
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const COLORI = ['#FF6B6B', '#4FA8FF', '#5ED6A8', '#FFC93C', '#B98BFF', '#FF8FD8', '#FF9A3D', '#3FD0D4', '#A3D65C', '#E5739A', '#8C9EFF', '#D4A373'];
const PASSO_MS = 3000, GIUSTA_MS = 750;
const CACHE = 'caciara-pav-img';
const fmt = ms => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000); return s >= 10 ? String(s) : (ms / 1000).toFixed(1).replace('.', ','); };

// ---------- foto: Wikipedia (50 titoli per richiesta) + bandiere ----------
async function urlWiki(titoli) {
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(CACHE) || '{}'); } catch (e) {}
  const mancano = titoli.filter(t => !(t in cache));
  for (let i = 0; i < mancano.length; i += 50) {
    const pezzo = mancano.slice(i, i + 50);
    try {
      const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=900&titles=' + encodeURIComponent(pezzo.join('|'));
      const ctrl = new AbortController(); const tt = setTimeout(() => ctrl.abort(), 8000);
      const j = await (await fetch(u, { signal: ctrl.signal })).json(); clearTimeout(tt);
      const nome = {};   // titolo richiesto → titolo vero
      for (const t of pezzo) nome[t] = t;
      for (const n of j.query?.normalized || []) for (const t of pezzo) if (nome[t] === n.from) nome[t] = n.to;
      for (const r of j.query?.redirects || []) for (const t of pezzo) if (nome[t] === r.from) nome[t] = r.to;
      const per = {};
      for (const p of Object.values(j.query?.pages || {})) per[p.title] = p.thumbnail?.source || '';
      for (const t of pezzo) cache[t] = per[nome[t]] || '';
    } catch (e) { /* senza rete: niente foto per questo pezzo */ }
  }
  try { localStorage.setItem(CACHE, JSON.stringify(cache)); } catch (e) {}
  return cache;
}
const carica = (url, ms = 7000) => new Promise(ok => {
  const im = new Image(); let fatto = false;
  const fine = v => { if (!fatto) { fatto = true; ok(v); } };
  im.onload = () => fine(im.naturalWidth > 20); im.onerror = () => fine(false);
  setTimeout(() => fine(false), ms);
  im.src = url;
});
async function fotoDi(cat) {
  let voci = cat.voci.map(v => ({ ...v }));
  if (cat.tipo === 'flag') voci.forEach(v => v.url = `https://flagcdn.com/w640/${v.f}.png`);
  else {
    const m = await urlWiki(voci.map(v => v.w));
    voci.forEach(v => v.url = m[v.w] || '');
  }
  voci = voci.filter(v => v.url);
  const ok = await Promise.all(voci.map(v => carica(v.url)));
  return shuffle(voci.filter((v, i) => ok[i]));
}

export default {
  nome: 'Il Pavimento',
  icona: '🟦',
  colore: '#4FA8FF',
  descrizione: 'Stile The Floor: sfida un vicino sulla SUA categoria. Escono foto, dici cosa sono: giusta = il tempo passa all\'altro. Chi resta a zero perde le caselle!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust, renderAvatar } = ctx;
    const avviso = t => (ctx.toast || (x => console.log(x)))(t);
    const DATI = await ctx.loadJSON('categorie.json');
    const CAT = Object.fromEntries(DATI.categorie.map(c => [c.id, c]));
    const conTel = p => p && !p.local && p.connected !== false;
    const attendi = ms => new Promise(r => setTimeout(r, ms));

    let secondi = 45, fase = 'impostazioni', vivo = true, inPausa = false;
    // 🔁 impostazioni ricordate per la rivincita
    ({ secondi = secondi } = ctx.ricordo || {});
    ctx.ricorda(() => ({ secondi }));
    let gioc = [], celle = [], catDi = new Map(), colDi = new Map(), cols = 1, righe = 1;
    let sfidante = null, duello = null, tLoop = null, vinteDi = new Map(), ultimoSfidante = null;

    const vivi = () => gioc.filter(p => celle.some(c => c.owner === p.id));
    const p = id => gioc.find(x => x.id === id) || ctx.player(id);
    const vicini = pid => {
      const mie = celle.filter(c => c.owner === pid), out = new Set();
      for (const c of mie) for (const d of celle) if (d.owner && d.owner !== pid && Math.abs(d.r - c.r) + Math.abs(d.c - c.c) === 1) out.add(d.owner);
      return [...out];
    };

    // ---------------- impostazioni ----------------
    function impostazioni() {
      fase = 'impostazioni'; ctx.setQuestion(null);
      const chi = ctx.players().filter(conTel);
      ctx.stage.innerHTML = `<div class="pv"><div class="pv-setup">
        <div class="pv-big">🟦</div>
        <h1 class="pv-logo">Il Pavimento</h1>
        <p class="pv-sub">Sfida un vicino sulla <b>sua</b> categoria: escono foto, di' cosa sono! Risposta giusta = il tempo passa all'altro. A zero si perde la casella.</p>
        <div class="pv-row">
          <div class="pv-box"><h3>Tempo a testa</h3><div class="pv-seg">${[30, 45, 60].map(k => `<button class="${secondi === k ? 'on' : ''}" data-s="${k}">${k} s</button>`).join('')}</div></div>
          <div class="pv-box"><h3>Giocatori</h3><p class="pv-n">${chi.length} ${chi.length === 1 ? 'telefono' : 'telefoni'}</p></div>
        </div>
        <div class="pv-cats-tit">🗂️ ${DATI.categorie.length} categorie</div>
        <div class="pv-cats"><div class="pv-scorri">${(() => { const l = DATI.categorie.map(c => `<span>${c.emoji} ${esc(c.nome)}</span>`).join(''); return `<div>${l}</div><div aria-hidden="true">${l}</div>`; })()}</div></div>
        <p class="pv-nota">Giudica il game master (o il tasto G sulla TV). Senza game master giudicano i telefoni di chi guarda.</p>
        <button class="btn big giallo" data-a="via" ${chi.length < 2 ? 'disabled' : ''} style="display:inline-flex;align-items:center;gap:.5em">${eimg('🟦')}<span>Si gioca</span></button>
      </div></div>`;
      ctx.stage.querySelectorAll('[data-s]').forEach(b => b.onclick = () => azione('s:' + b.dataset.s));
      ctx.stage.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Il Pavimento');
      ctx.setControls([
        { id: 'via', label: 'Si gioca', icon: '🟦', style: 'giallo' },
        { id: 's:' + ({ 30: 45, 45: 60, 60: 30 }[secondi]), label: `Tempo: ${secondi} s`, icon: '⏱️', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const x of chi) ctx.phoneWait(x.id, { title: 'Il Pavimento 🟦', text: 'Ripassa tutto quello che sai…', emoji: '🧠' });
    }

    function prepara() {
      gioc = shuffle(ctx.players().filter(conTel));
      if (gioc.length < 2) return avviso('Servono almeno 2 telefoni');
      const n = gioc.length;
      cols = Math.ceil(Math.sqrt(n * 1.6)); righe = Math.ceil(n / cols);
      const cats = shuffle(DATI.categorie);
      celle = gioc.map((x, i) => ({ r: Math.floor(i / cols), c: i % cols, owner: x.id }));
      gioc.forEach((x, i) => { catDi.set(x.id, cats[i % cats.length].id); colDi.set(x.id, COLORI[i % COLORI.length]); });
      vinteDi = new Map(); ultimoSfidante = null;
      mappa();
    }

    // ---------------- mappa e scelta dello sfidante ----------------
    function disegnaMappa(evid = {}) {
      const W = 1380, H = 560, g = 14;
      const lato = Math.min((W - g * (cols - 1)) / cols, (H - g * (righe - 1)) / righe);
      return `<div class="pv-mappa" style="--lato:${lato}px;--cols:${cols};--g:${g}px">${celle.map(c => {
        const o = p(c.owner), cat = CAT[catDi.get(c.owner)];
        return `<div class="pv-cella ${evid[c.owner] || ''}" style="grid-row:${c.r + 1};grid-column:${c.c + 1};--col:${colDi.get(c.owner)}">
          <div class="pv-cb">${renderBust(o.avatar, { size: Math.min(110, lato * .42) })}</div>
          <b>${esc(o.name)}</b><span>${cat.emoji} ${esc(cat.nome)}</span></div>`;
      }).join('')}</div>`;
    }
    function mappa() {
      if (!vivo) return;
      const rimasti = vivi();
      if (rimasti.length <= 1) return fine();
      fase = 'scelta';
      const possibili = rimasti.filter(x => vicini(x.id).length && x.id !== ultimoSfidante);
      sfidante = (possibili.length ? possibili : rimasti.filter(x => vicini(x.id).length))[Math.floor(Math.random() * (possibili.length || 1))] || rimasti[0];
      ultimoSfidante = sfidante.id;
      const riv = vicini(sfidante.id).map(p);
      sfx.whoosh?.();
      ctx.stage.innerHTML = `<div class="pv pv-gioco">
        <div class="pv-titolo">🎯 Tocca a <b style="color:${colDi.get(sfidante.id)}">${esc(sfidante.name)}</b>: scegli chi sfidare dal telefono!</div>
        ${disegnaMappa({ [sfidante.id]: 'sfida', ...Object.fromEntries(riv.map(r => [r.id, 'bersaglio'])) })}
      </div>`;
      ctx.setInfo(`Il Pavimento · sfida ${sfidante.name}`);
      ctx.setControls([
        ...riv.map(r => ({ id: 'c:' + r.id, label: `Sfida ${r.name} (${CAT[catDi.get(r.id)].nome})`, icon: CAT[catDi.get(r.id)].emoji, style: 'cielo' })),
        { id: 'caso', label: 'Avversario a caso', icon: '🎲', style: 'panna' },
        { id: 'altro', label: 'Cambia sfidante', icon: '🔄', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      for (const x of gioc) {
        if (!conTel(ctx.player(x.id))) continue;
        if (x.id === sfidante.id) ctx.sendTo(x.id, 'scegli', { rivali: riv.map(r => ({ id: r.id, name: r.name, colore: colDi.get(r.id), cat: CAT[catDi.get(r.id)].nome, e: CAT[catDi.get(r.id)].emoji })), mia: CAT[catDi.get(x.id)].nome });
        else ctx.phoneWait(x.id, { title: `Sceglie ${sfidante.name}…`, text: riv.some(r => r.id === x.id) ? 'Potresti essere tu! 😬' : 'Guarda la TV 📺', emoji: '🎯' });
      }
      for (const x of ctx.players().filter(conTel)) if (!gioc.some(g => g.id === x.id)) ctx.phoneWait(x.id, { title: 'Il Pavimento', text: 'Guardi e giudichi 👀', emoji: '🟦' });
    }

    // ---------------- duello ----------------
    async function sfida(aId, dId) {
      if (fase !== 'scelta' || !vicini(aId).includes(dId)) return;
      fase = 'carico';
      const A = p(aId), D = p(dId), cat = CAT[catDi.get(dId)];
      ctx.stage.innerHTML = `<div class="pv pv-gioco"><div class="pv-carico">
        <div class="pv-vs">${renderBust(A.avatar, { size: 150 })}<b>VS</b>${renderBust(D.avatar, { size: 150 })}</div>
        <h2>${esc(A.name)} sfida ${esc(D.name)}</h2><p>${cat.emoji} <b>${esc(cat.nome.toUpperCase())}</b></p><small>📸 Carico le foto…</small></div></div>`;
      ctx.setControls([]);
      for (const x of ctx.players().filter(conTel)) ctx.phoneWait(x.id, { title: `${A.name} 🆚 ${D.name}`, text: `${cat.emoji} ${cat.nome}`, emoji: '⚔️' });
      let foto = await fotoDi(cat);
      if (!vivo) return;
      if (foto.length < 8) { avviso(`📸 Poche foto per ${cat.nome}: uso le bandiere`); foto = await fotoDi(CAT.bandiere); }
      if (!foto.length) { avviso('📸 Non riesco a scaricare le foto: c\'è internet sulla TV?'); fase = 'scelta'; ultimoSfidante = null; return mappa(); }
      await ctx.intermezzo('round', { titolo: `${A.name} 🆚 ${D.name}`, sottotitolo: `${cat.emoji} ${cat.nome}` });
      if (!vivo) return;
      duello = { a: aId, d: dId, cat, foto, k: -1, turno: aId, tempo: { [aId]: secondi * 1000, [dId]: secondi * 1000 }, blocco: false, ultimo: performance.now(), giuste: { [aId]: 0, [dId]: 0 }, msg: null };
      fase = 'duello';
      disegnaDuello();
      ctx.setControls([
        { id: 'giusto', label: 'Giusto!', icon: '✅', style: 'menta' },
        { id: 'passo', label: 'Passo (3 s)', icon: '⏭️', style: 'giallo' },
      ]);
      prossima();
      clearInterval(tLoop);
      tLoop = setInterval(tick, 50);
    }
    function disegnaDuello() {
      const { a, d, cat } = duello, A = p(a), D = p(d);
      const lato = (x, cl) => `<div class="pv-lato ${cl}" data-id="${x.id}" style="--col:${colDi.get(x.id)}">${renderAvatar(x.avatar, { size: 230 })}<b class="pv-nome">${esc(x.name)}</b><div class="pv-orologio"><span>${fmt(duello.tempo[x.id])}</span></div><i class="pv-tocca">🎤 TOCCA A TE</i></div>`;
      ctx.stage.innerHTML = `<div class="pv pv-duello">
        <div class="pv-cat">${cat.emoji} ${esc(cat.nome.toUpperCase())}</div>
        ${lato(A, 'sx')}
        <div class="pv-foto"><img alt=""><div class="pv-risp"></div></div>
        ${lato(D, 'dx')}
      </div>`;
    }
    function statoTel() {
      const { a, d, turno, k, foto } = duello, v = foto[k % foto.length];
      const giudici = ctx.players().filter(conTel).filter(x => x.id !== a && x.id !== d);
      const giudicaRivale = !ctx.gm && !giudici.length;
      const base = { a: p(a).name, d: p(d).name, turnoNome: p(turno).name, cat: duello.cat.nome, e: duello.cat.emoji, k, tempo: { a: duello.tempo[a], d: duello.tempo[d] }, blocco: duello.blocco };
      for (const id of [a, d]) if (conTel(ctx.player(id))) {
        const mio = turno === id;
        ctx.sendTo(id, 'duello', { ...base, ruolo: mio ? 'gioca' : 'rivale', puoGiudicare: !mio && giudicaRivale, risposta: !mio && giudicaRivale ? v.r : null, alt: !mio && giudicaRivale ? v.alt || [] : [] });
      }
      for (const x of giudici) ctx.sendTo(x.id, 'duello', { ...base, ruolo: 'giudice', puoGiudicare: true, risposta: v.r, alt: v.alt || [] });
      ctx.setQuestion({ titolo: `📸 ${duello.cat.nome} · tocca a ${p(turno).name}`, testo: v.r + (v.alt?.length ? ` (va bene anche: ${v.alt.join(', ')})` : '') });
    }
    function prossima() {
      const D = duello; D.k++; D.blocco = false; D.msg = null;
      if (D.k > 0 && D.k % D.foto.length === 0) D.foto = shuffle(D.foto);
      const v = D.foto[D.k % D.foto.length];
      const img = ctx.stage.querySelector('.pv-foto img');
      if (img) { img.classList.remove('entra'); img.src = v.url; void img.offsetWidth; img.classList.add('entra'); }
      const r = ctx.stage.querySelector('.pv-risp'); if (r) { r.className = 'pv-risp'; r.textContent = ''; }
      ctx.stage.querySelectorAll('.pv-lato').forEach(l => l.classList.toggle('attivo', l.dataset.id === D.turno));
      D.ultimo = performance.now();
      statoTel();
    }
    function tick() {
      if (fase !== 'duello' || !duello) return;
      const ora = performance.now(), dt = ora - duello.ultimo; duello.ultimo = ora;
      if (inPausa) return;
      if (duello.blocco === 'giusta') return;     // durante la risposta giusta i tempi sono fermi
      const t = duello.tempo, id = duello.turno;
      const prima = t[id]; t[id] = Math.max(0, t[id] - dt);
      const el = ctx.stage.querySelector(`.pv-lato[data-id="${id}"] .pv-orologio span`);
      if (el) el.textContent = fmt(t[id]);
      if (t[id] <= 10000) ctx.stage.querySelector(`.pv-lato[data-id="${id}"]`)?.classList.add('poco');
      if (Math.ceil(prima / 1000) !== Math.ceil(t[id] / 1000) && t[id] <= 5000 && t[id] > 0) sfx.tickSu?.((5000 - t[id]) / 5000);
      if (t[id] <= 0) perde(id);
    }
    function giusto(k) {
      if (fase !== 'duello' || duello.blocco) return;
      if (k != null && Number(k) !== duello.k) return;      // tocco arrivato in ritardo su una foto vecchia
      const D = duello, v = D.foto[D.k % D.foto.length];
      D.blocco = 'giusta'; D.giuste[D.turno]++;
      sfx.correct?.();
      const r = ctx.stage.querySelector('.pv-risp'); if (r) { r.textContent = '✅ ' + v.r; r.className = 'pv-risp giusta'; }
      ctx.emote?.(D.turno, 'esulta', 900);
      setTimeout(() => { if (fase !== 'duello' || duello !== D) return; D.turno = D.turno === D.a ? D.d : D.a; prossima(); }, GIUSTA_MS);
    }
    function passo(chi) {
      if (fase !== 'duello' || duello.blocco) return;
      if (chi && chi !== duello.turno) return;
      const D = duello, v = D.foto[D.k % D.foto.length];
      D.blocco = 'passo';     // il tempo di chi passa continua a scorrere: è la penalità
      sfx.wrong?.();
      const r = ctx.stage.querySelector('.pv-risp'); if (r) { r.textContent = '⏭️ ' + v.r; r.className = 'pv-risp passo'; }
      statoTel();
      setTimeout(() => { if (fase !== 'duello' || duello !== D) return; prossima(); }, PASSO_MS);
    }
    async function perde(id) {
      if (fase !== 'duello') return;
      fase = 'esito'; clearInterval(tLoop);
      const D = duello, vinc = id === D.a ? D.d : D.a, W = p(vinc), L = p(id);
      sfx.buzzer?.();
      ctx.stage.querySelector(`.pv-lato[data-id="${id}"]`)?.classList.add('perso');
      ctx.stage.querySelector(`.pv-lato[data-id="${vinc}"]`)?.classList.add('vinto');
      const r = ctx.stage.querySelector('.pv-risp'); if (r) { r.textContent = `⏰ TEMPO! Vince ${W.name.toUpperCase()}`; r.className = 'pv-risp fine'; }
      ctx.setQuestion(null); ctx.setControls([]);
      await attendi(2200);
      if (!vivo) return;
      sfx.fanfare?.(); ctx.confetti?.();
      // il vincitore si prende le caselle (e tiene la sua categoria)
      for (const c of celle) if (c.owner === id) c.owner = vinc;
      ctx.addPoints(vinc, 1);
      vinteDi.set(vinc, (vinteDi.get(vinc) || 0) + 1);
      ctx.emote?.(vinc, 'esulta', 2500); ctx.emote?.(id, 'triste', 2500);
      ctx.stage.innerHTML = `<div class="pv pv-gioco">
        <div class="pv-titolo">🏆 <b style="color:${colDi.get(vinc)}">${esc(W.name)}</b> si prende il pavimento di ${esc(L.name)}!</div>
        ${disegnaMappa({ [vinc]: 'presa' })}
      </div>`;
      ctx.phoneWait(vinc, { title: 'HAI VINTO! 🏆', text: `Le caselle di ${L.name} sono tue`, emoji: '🟦', mood: 'felice' });
      ctx.phoneWait(id, { title: 'Eliminato 😵', text: 'Adesso giudichi tu dal telefono 👀', emoji: '⏰' });
      const ancora = vivi().length > 1;
      ctx.setControls([{ id: 'next', label: ancora ? 'Prossima sfida' : 'Fine', icon: '▶️', style: 'giallo' }]);
      await attendi(1500);
      await ctx.waitNext();
      if (fase !== 'esito') return;
      ancora ? mappa() : fine();
    }
    function fine() {
      clearInterval(tLoop); fase = 'fine'; vivo = false;
      const r = vivi();
      if (r.length === 1) { ctx.addPoints(r[0].id, 3); ctx.medaglia(r[0].id, { emoji: '🟦', nome: 'Re del Pavimento', desc: 'Ultimo rimasto in piedi' }); }
      const best = Math.max(0, ...vinteDi.values());
      if (best >= 2) for (const [pid, n] of vinteDi) if (n === best) ctx.medaglia(pid, { emoji: '⚔️', nome: 'Spadaccino', desc: `${n} duelli vinti` });
      ctx.setControls([]); ctx.setQuestion(null); ctx.end();
    }

    function azione(id, valore) {
      if (fase === 'impostazioni') {
        if (id.startsWith('s:')) { secondi = Number(id.slice(2)) || 45; sfx.click(); return impostazioni(); }
        if (id === 'via' || id === 'next') return prepara();
      }
      if (fase === 'scelta') {
        if (id.startsWith('c:')) return sfida(sfidante.id, id.slice(2));
        if (id === 'caso') { const v = vicini(sfidante.id); return sfida(sfidante.id, v[Math.floor(Math.random() * v.length)]); }
        if (id === 'altro') { ultimoSfidante = sfidante.id; return mappa(); }
      }
      if (fase === 'duello') {
        if (id === 'giusto' || id === 'next') return giusto();
        if (id === 'passo') return passo();
      }
      if (id === 'end') { vivo = false; clearInterval(tLoop); if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(pl, d) {
        if (!d) return;
        if (d.a === 'sfida' && fase === 'scelta' && pl.id === sfidante?.id) return sfida(pl.id, String(d.id));
        if (d.a === 'caso' && fase === 'scelta' && pl.id === sfidante?.id) return azione('caso');
        if (fase !== 'duello') return;
        if (d.a === 'passo') return passo(pl.id);
        if (d.a === 'giusto') {
          // giudica chi non gioca; l'avversario solo se non c'è nessun altro (né GM né spettatori)
          const giudici = ctx.players().filter(conTel).filter(x => x.id !== duello.a && x.id !== duello.d);
          const ok = (pl.id !== duello.a && pl.id !== duello.d) || (!ctx.gm && !giudici.length && pl.id !== duello.turno);
          if (ok) giusto(d.k);
        }
      },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (fase === 'duello' && (k === 'g' || k === 'arrowup')) giusto();
        else if (fase === 'duello' && (k === 'x' || k === 'arrowdown')) passo();
      },
      onPlayerJoin(pl) {
        if (fase === 'impostazioni') impostazioni();
        else if (fase === 'duello') statoTel();
        else if (fase === 'scelta' && pl.id === sfidante?.id) mappa();
      },
      onPause(on) { inPausa = !!on; if (duello) duello.ultimo = performance.now(); },
      destroy() { vivo = false; clearInterval(tLoop); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    clearInterval(window.__pvT);
    if (view === 'scegli') {
      root.innerHTML = `<div class="pvp"><h2>🎯 Chi sfidi?</h2><p>Si gioca sulla categoria di chi scegli. La tua è <b>${esc(d.mia)}</b>.</p>
        <div class="pvp-riv">${d.rivali.map(r => `<button data-id="${r.id}" style="--col:${r.colore}"><b>${esc(r.name)}</b><span>${r.e} ${esc(r.cat)}</span></button>`).join('')}</div>
        <button class="btn panna pvp-caso">🎲 A caso</button></div>`;
      root.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { api.vibrate(20); api.sfx.pop(); root.querySelectorAll('button').forEach(x => x.disabled = true); api.send({ a: 'sfida', id: b.dataset.id }); });
      root.querySelector('.pvp-caso').onclick = () => { api.vibrate(20); root.querySelectorAll('button').forEach(x => x.disabled = true); api.send({ a: 'caso' }); };
      return;
    }
    if (view !== 'duello') return;
    const orologi = `<div class="pvp-or"><span><em>${esc(d.a)}</em> <b data-t="a">${Math.ceil(d.tempo.a / 1000)}</b></span><span><em>${esc(d.d)}</em> <b data-t="d">${Math.ceil(d.tempo.d / 1000)}</b></span></div>`;
    if (d.ruolo === 'gioca') {
      if (d.k !== window.__pvK) api.vibrate(40);
      root.innerHTML = `<div class="pvp gioca"><div class="pvp-cat">${d.e} ${esc(d.cat)}</div>
        <div class="pvp-tu">🎤<b>TOCCA A TE!</b><small>Di' a voce cosa vedi sulla TV</small></div>
        <button class="pvp-passo" ${d.blocco ? 'disabled' : ''}>⏭️ PASSO<small>−3 secondi</small></button>${orologi}</div>`;
      root.querySelector('.pvp-passo').onclick = e => { e.currentTarget.disabled = true; api.vibrate(30); api.send({ a: 'passo' }); };
    } else {
      root.innerHTML = `<div class="pvp ${d.puoGiudicare ? 'giudice' : ''}"><div class="pvp-cat">${d.e} ${esc(d.cat)}</div>
        <p class="pvp-chi">Tocca a <b>${esc(d.turnoNome)}</b></p>
        ${d.puoGiudicare ? `<div class="pvp-risp"><small>La risposta è</small><b>${esc(d.risposta)}</b>${d.alt?.length ? `<i>va bene anche: ${d.alt.map(esc).join(', ')}</i>` : ''}</div>
        <button class="pvp-giusto" ${d.blocco ? 'disabled' : ''}>✅ L'HA DETTA!</button><p class="pvp-nota">Tocca solo quando la dice giusta</p>` : `<div class="pvp-guarda">👀<b>Guarda la TV</b></div>`}
        ${orologi}</div>`;
      const b = root.querySelector('.pvp-giusto');
      if (b) b.onclick = () => { b.disabled = true; api.vibrate(25); api.sfx.pop(); api.send({ a: 'giusto', k: d.k }); };
    }
    window.__pvK = d.k;
    // l'orologio di chi gioca scende anche sul telefono (si riallinea a ogni foto)
    const chi = d.turnoNome === d.a ? 'a' : 'd', el = root.querySelector(`[data-t="${chi}"]`), t0 = performance.now(), base = d.tempo[chi];
    if (el && d.blocco !== 'giusta') window.__pvT = setInterval(() => { el.textContent = Math.max(0, Math.ceil((base - (performance.now() - t0)) / 1000)); }, 200);
  },
};
