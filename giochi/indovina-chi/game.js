// ============================================================
//  INDOVINA CHI 🤔  (stile "Chi sono?")
//  Ognuno riceve un'immagine sul telefono e se lo mette sulla
//  fronte: gli altri la vedono, lui no. Facendo domande sì/no
//  deve capire chi (o cosa) è. Quando ci arriva, il game master
//  segna "indovinato" e prende +1.
//  Immagini:
//   - emoji con nome (immagini.json: animali, cibo, oggetti, personaggi)
//   - mostriciattoli generati a caso
//   - i personaggi di CACIARA (tutte le skin)
//   - foto caricate da Mac, iPad o telefoni (salvate sul Mac,
//     IndexedDB "caciara-chisono")
//  Il game master sceglie dall'iPad chi riceve cosa, o a caso.
// ============================================================
import { preparaFoto } from '../../js/ui.js';
import { renderAvatar, randomAvatar, PG } from '../../js/avatar.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const caso = a => a[Math.floor(Math.random() * a.length)];
const tempo = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------- archivio foto sul Mac ----------
const DB = {
  apri() {
    return this._db ||= new Promise((ok, ko) => {
      const r = indexedDB.open('caciara-chisono', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('foto', { keyPath: 'id' });
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    });
  },
  async tutte() { const db = await this.apri(); return new Promise(ok => { const r = db.transaction('foto').objectStore('foto').getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ok([]); }); },
  async metti(x) { const db = await this.apri(); return new Promise(ok => { const t = db.transaction('foto', 'readwrite'); t.objectStore('foto').put(x); t.oncomplete = ok; t.onerror = ok; }); },
  async togli(id) { const db = await this.apri(); return new Promise(ok => { const t = db.transaction('foto', 'readwrite'); t.objectStore('foto').delete(id); t.oncomplete = ok; t.onerror = ok; }); },
  async svuota() { const db = await this.apri(); return new Promise(ok => { const t = db.transaction('foto', 'readwrite'); t.objectStore('foto').clear(); t.oncomplete = ok; t.onerror = ok; }); },
};

// ---------- nomi dei mostriciattoli ----------
const SPECIE = { blob: 'Polpetta', gatto: 'Micio', orso: 'Orsetto', coniglio: 'Coniglietto', mostro: 'Mostrino', alieno: 'Alieno', fantasma: 'Fantasmino', goccia: 'Goccia' };
const COLORE = { rosa: 'rosa', corallo: 'rosso', pesca: 'arancione', giallo: 'giallo', menta: 'menta', prato: 'verde', cielo: 'azzurro', mirtillo: 'blu', lilla: 'viola', nuvola: 'bianco' };
const ACC = { corona: 'con la corona', fiocco: 'col fiocco', festa: 'col cappellino da festa', occhiali: 'con gli occhiali', cuffie: 'con le cuffie', fiore: 'col fiore', berretto: 'col berretto', aureola: "con l'aureola" };
const nomeMostro = av => [SPECIE[av.specie] || 'Mostrino', COLORE[av.colore] || '', ACC[av.accessorio] || ''].filter(Boolean).join(' ');

// disegno di un'immagine (TV e telefono)
function immagine(img, esc, mini = false) {
  if (!img) return '';
  if (img.tipo === 'emoji') return `<div class="ich-emoji"><span>${img.e}</span></div>`;
  if (img.tipo === 'mostro') return `<div class="ich-mostro">${renderAvatar(img.av, { size: mini ? 140 : 320, animato: false })}</div>`;
  return `<img class="ich-img ${img.tipo === 'pg' ? 'pg' : ''}" src="${esc(mini ? (img.mini || img.src) : img.src)}" alt="">`;
}
// miniatura per i bottoni dell'iPad (url o svg)
function miniatura(img) {
  if (!img) return null;
  if (img.tipo === 'url' || img.tipo === 'pg') return img.mini || img.src;
  if (img.tipo === 'mostro') {
    const m = renderAvatar(img.av, { size: 120, animato: false }).match(/<svg[\s\S]*<\/svg>/);
    if (!m) return null;
    let svg = m[0];
    if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }
  return null;
}

export default {
  nome: 'Indovina Chi',
  icona: '🤔',
  colore: '#63B8FF',
  descrizione: "Un'immagine sul telefono in fronte: gli altri la vedono, tu no. Chi sei?",
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('ich-on');
    const { esc, sfx, renderBust } = ctx;
    const EMO = await ctx.loadJSON('immagini.json');
    let FOTO = (await DB.tutte().catch(() => [])).map(x => ({ k: x.id, tipo: 'url', src: x.dati, mini: x.mini, nome: x.nome && x.nome !== 'Foto' ? x.nome : '', da: x.da }));
    const etichetta = x => x?.nome || (x?.tipo === 'url' ? 'una foto' : '—');

    const fonti = { ...Object.fromEntries(Object.keys(EMO).map(c => [c, true])), mostrini: true, personaggi: true, foto: true };
    const conTel = p => p && !p.local && p.connected !== false;
    const P = id => ctx.player(id);

    let fase = 'impostazioni';
    let giocanti = [];
    const ass = new Map();            // pid -> immagine
    const fatto = new Map();          // pid -> ms impiegati (indovinato)
    let scelto = null, opzioni = [];  // GM: scelta per un giocatore
    let t0 = 0, turno = 0, tInt = null, round = 0;
    const vinte = new Map(), veloce = new Map();

    // ---------- immagini disponibili ----------
    function personaggi() {
      const out = [];
      for (const [id, p] of Object.entries(PG.personaggi || {})) for (const [sk, s] of Object.entries(p.skin || {}))
        out.push({ k: `pg:${id}:${sk}`, tipo: 'pg', src: new URL('../../' + s.img, import.meta.url).href, nome: sk === 'base' ? p.nome : `${p.nome} ${s.nome}` });
      return out;
    }
    const nuovoMostro = () => { const av = randomAvatar(); return { k: 'm:' + Math.random().toString(36).slice(2, 8), tipo: 'mostro', av, nome: nomeMostro(av) }; };
    function pool() {
      const out = [];
      for (const [c, l] of Object.entries(EMO)) if (fonti[c]) out.push(...l.map((x, i) => ({ k: `e:${c}:${i}`, tipo: 'emoji', e: x.e, nome: x.nome })));
      if (fonti.personaggi) out.push(...personaggi());
      if (fonti.foto) out.push(...FOTO);
      if (fonti.mostrini) for (let i = 0; i < 12; i++) out.push(nuovoMostro());
      return out;
    }
    const occupate = () => new Set([...ass.values()].map(x => x.k));
    function aCaso(escludi = occupate()) {
      const l = pool().filter(x => !escludi.has(x.k));
      return l.length ? caso(l) : nuovoMostro();
    }

    // ---------- foto ----------
    async function aggiungiFoto(ft, chi) {
      const x = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), dati: ft.dati, mini: ft.mini, nome: '', da: chi?.name || 'game master', t: Date.now() };
      await DB.metti(x).catch(() => {});
      FOTO.push({ k: x.id, tipo: 'url', src: x.dati, mini: x.mini, nome: '', da: x.da });
      sfx.pop(); ctx.toast?.(`📷 Foto aggiunta${chi ? ' da ' + chi.name : ''}`);
      if (fase === 'impostazioni') schermataImpostazioni(); else if (fase === 'assegna') aggiornaGM();
    }
    async function daFile(files) { for (const f of [...files].slice(0, 30)) if (f.type.startsWith('image/')) try { await aggiungiFoto(await preparaFoto(f), null); } catch (e) {} }
    function scegliFile() { const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true }); inp.onchange = () => daFile(inp.files); inp.click(); }
    const onDrop = e => { e.preventDefault(); if (e.dataTransfer?.files?.length) daFile(e.dataTransfer.files); };
    const onDrag = e => e.preventDefault();
    addEventListener('dragover', onDrag); addEventListener('drop', onDrop);

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function schermataImpostazioni() {
      clearInterval(tInt); fase = 'impostazioni';
      ctx.setQuestion(null); ctx.markPlayers({});
      const n = ctx.players().filter(conTel).length;
      const nPg = personaggi().length;
      const chip = (k, label) => `<button class="${fonti[k] ? 'on' : ''}" data-f="${esc(k)}">${label}</button>`;
      ctx.stage.innerHTML = `<div class="ich"><div class="ich-setup">
        <h1 class="ich-title">🤔 Indovina Chi</h1>
        <p class="ich-sub">Metti il telefono sulla fronte: gli altri vedono chi sei, tu no.<br>Fai domande sì/no e scoprilo!</p>
        <div class="ich-box"><h3>Immagini da usare</h3><div class="ich-seg">
          ${Object.entries(EMO).map(([c, l]) => chip(c, `${l[0].e} ${c} (${l.length})`)).join('')}
          ${chip('mostrini', '👾 Mostriciattoli')}
          ${nPg ? chip('personaggi', `🧑‍🤝‍🧑 I nostri personaggi (${nPg})`) : ''}
          ${chip('foto', `📷 Foto caricate (${FOTO.length})`)}
        </div>
        <div class="ich-galleria">${FOTO.slice(-12).reverse().map(x => `<div class="ich-th"><img src="${esc(x.mini || x.src)}" alt=""><button data-x="${x.k}" title="Togli">✕</button></div>`).join('')}
          <button class="ich-add" data-a="foto">＋<small>Aggiungi foto</small></button></div>
        <p class="ich-hint">Trascina le foto qui, oppure caricale dall'iPad o dai telefoni</p></div>
        <p class="ich-hint">Dall'iPad sceglierai chi riceve cosa (o a caso)</p>
        ${n < 2 ? `<p class="ich-warn">Servono almeno 2 giocatori col telefono (ora ${n})</p>` : ''}
        <button class="btn big menta" data-a="via">▶ Distribuisci le immagini</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-f]').forEach(b => b.onclick = () => azione('f:' + b.dataset.f));
      S.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => { await DB.togli(b.dataset.x); FOTO = FOTO.filter(x => x.k !== b.dataset.x); schermataImpostazioni(); });
      S.querySelector('[data-a="foto"]').onclick = scegliFile;
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Distribuisci le immagini', icon: '▶️', style: 'lilla' },
        { id: 'foto', label: 'Aggiungi foto', icon: '📷', style: 'cielo', foto: true },
        ...Object.keys(EMO).map(c => ({ id: 'f:' + c, label: c, icon: fonti[c] ? '✅' : '⬜', style: 'panna' })),
        { id: 'f:mostrini', label: 'Mostriciattoli', icon: fonti.mostrini ? '✅' : '⬜', style: 'panna' },
        ...(nPg ? [{ id: 'f:personaggi', label: 'I nostri personaggi', icon: fonti.personaggi ? '✅' : '⬜', style: 'panna' }] : []),
        { id: 'f:foto', label: `Foto caricate (${FOTO.length})`, icon: fonti.foto ? '✅' : '⬜', style: 'panna' },
        ...(FOTO.length ? [{ id: 'svuota', label: 'Cancella le foto caricate', icon: '🗑️', style: 'corallo' }] : []),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.sendTo(p.id, 'foto', { n: FOTO.filter(x => x.da === p.name).length });
    }

    // ======================================================
    //  ASSEGNAZIONE (dall'iPad)
    // ======================================================
    function assegna(tutteACaso = true) {
      clearInterval(tInt);
      giocanti = ctx.players().filter(conTel);
      if (giocanti.length < 2) { sfx.wrong(); ctx.setInfo('Servono almeno 2 telefoni'); return schermataImpostazioni(); }
      if (!pool().length) { sfx.wrong(); ctx.toast?.('Scegli almeno un tipo di immagini'); return schermataImpostazioni(); }
      fase = 'assegna'; scelto = null; fatto.clear();
      if (tutteACaso) { ass.clear(); for (const p of giocanti) ass.set(p.id, aCaso()); }
      else for (const p of giocanti) if (!ass.has(p.id)) ass.set(p.id, aCaso());
      ctx.stage.innerHTML = `<div class="ich"><div class="ich-setup">
        <div class="ich-big">🤫</div>
        <h1 class="ich-title small">Il game master distribuisce le immagini…</h1>
        <p class="ich-sub">Non sbirciate! Quando arriva, mettete il telefono sulla fronte</p>
        <div class="ich-fila">${giocanti.map(p => `<div class="ich-p">${renderBust(p.avatar, { size: 80 })}<span>${esc(p.name)}</span></div>`).join('')}</div>
      </div></div>`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Aspetta… 🤫', text: 'Il game master sta scegliendo la tua immagine', emoji: '🤔' });
      aggiornaGM();
    }
    function opzioniPer(pid) {
      const occ = occupate(); occ.delete(ass.get(pid)?.k);
      const foto = FOTO.filter(x => !occ.has(x.k)).slice(-12).reverse();
      const resto = shuffle(pool().filter(x => x.tipo !== 'url' && !occ.has(x.k))).slice(0, 24 - foto.length);
      return [...foto, ...resto];
    }

    // ======================================================
    //  GIOCO
    // ======================================================
    function via() {
      fase = 'gioco'; round++; t0 = performance.now(); turno = 0; fatto.clear();
      giocanti = giocanti.filter(p => P(p.id));
      for (const p of giocanti) inviaFronte(p);
      sfx.whoosh();
      disegnaGioco();
      clearInterval(tInt);
      tInt = setInterval(() => { const el = ctx.stage.querySelector('.ich-tempo'); if (el && !ctx.paused) el.textContent = '⏱️ ' + tempo(performance.now() - t0); }, 500);
      aggiornaGM();
    }
    function inviaFronte(p) {
      const img = ass.get(p.id); if (!img) return;
      if (fatto.has(p.id)) return ctx.sendTo(p.id, 'scoperto', { img, nome: img.nome, tempo: tempo(fatto.get(p.id)) });
      ctx.sendTo(p.id, 'fronte', { img, nome: img.nome, round });
    }
    function disegnaGioco() {
      const attivo = giocanti.filter(p => !fatto.has(p.id));
      const chi = attivo.length ? attivo[turno % attivo.length] : null;
      ctx.stage.innerHTML = `<div class="ich ich-gioco">
        <div class="ich-testa"><h2>📱 Telefono sulla fronte! Fate domande sì/no</h2><span class="ich-tempo">⏱️ 0:00</span></div>
        ${chi ? `<div class="ich-turno">${renderBust(chi.avatar, { size: 70, emote: 'saluta' })}<div><small>fa una domanda</small><b>${esc(chi.name)}</b></div></div>` : ''}
        <div class="ich-carte">${giocanti.map(p => {
          const ok = fatto.has(p.id), img = ass.get(p.id);
          return `<div class="ich-c ${ok ? 'ok' : ''} ${chi?.id === p.id ? 'ora' : ''}">
            <div class="ich-cimg">${ok ? immagine(img, esc, true) : '<span class="q">?</span>'}</div>
            <div class="ich-cn">${renderBust(p.avatar, { size: 46 })}<div><b>${esc(p.name)}</b><small>${ok ? `✅ ${esc(img.nome || 'indovinato')} · ${tempo(fatto.get(p.id))}` : '🤔 sta indovinando…'}</small></div></div></div>`;
        }).join('')}</div>
      </div>`;
      ctx.markPlayers(chi ? { [chi.id]: true } : {});
      const el = ctx.stage.querySelector('.ich-tempo'); if (el) el.textContent = '⏱️ ' + tempo(performance.now() - t0);
    }
    function indovinato(pid) {
      if (fase !== 'gioco' || fatto.has(pid) || !ass.has(pid)) return;
      const ms = performance.now() - t0;
      fatto.set(pid, ms);
      ctx.addPoints(pid, 1);
      vinte.set(pid, (vinte.get(pid) || 0) + 1);
      if (!veloce.has(pid) || ms < veloce.get(pid)) veloce.set(pid, ms);
      sfx.correct(); ctx.confetti({ count: 60 }); ctx.emote(pid, 'esulta', 2500);
      const p = P(pid); if (p) inviaFronte(p);
      if (giocanti.every(x => fatto.has(x.id))) return fineRound();
      disegnaGioco();
      aggiornaGM();
    }
    function fineRound() {
      fase = 'fine-round'; clearInterval(tInt);
      sfx.fanfare();
      ctx.stage.innerHTML = `<div class="ich"><div class="ich-setup">
        <h1 class="ich-title small">🎉 Ecco chi eravate!</h1>
        <div class="ich-carte fine">${giocanti.map(p => { const img = ass.get(p.id); return `<div class="ich-c ok"><div class="ich-cimg">${immagine(img, esc, true)}</div>
          <div class="ich-cn">${renderBust(p.avatar, { size: 46 })}<div><b>${esc(p.name)}</b><small>${esc(img.nome || 'foto')}${fatto.has(p.id) ? ` · ✅ ${tempo(fatto.get(p.id))}` : ' · ❌'}</small></div></div></div>`; }).join('')}</div>
      </div></div>`;
      for (const p of giocanti) { const img = ass.get(p.id); ctx.sendTo(p.id, 'scoperto', { img, nome: img.nome, tempo: fatto.has(p.id) ? tempo(fatto.get(p.id)) : null }); }
      ctx.markPlayers({});
      aggiornaGM();
    }

    // ======================================================
    //  iPad
    // ======================================================
    function aggiornaGM() {
      if (fase === 'assegna' && scelto) {
        const p = P(scelto), att = ass.get(scelto);
        ctx.setInfo(`Scegli l'immagine per ${p?.name}`);
        ctx.setQuestion({ titolo: `🖼️ Per ${p?.name}`, testo: `Ora: ${etichetta(att)}`, nota: "Tocca un'immagine per dargliela. In alto le vostre foto." });
        ctx.setControls([
          { id: 'indietro', label: 'Indietro', icon: '↩️', style: 'panna' },
          { id: 'caso1', label: 'A caso', icon: '🎲', style: 'cielo' },
          ...opzioni.map((x, i) => ({ id: 'img:' + i, label: x.nome || `Foto${x.da ? ' di ' + x.da : ''}`, icon: x.e || '🖼️', img: miniatura(x), style: att?.k === x.k ? 'menta' : 'panna' })),
        ]);
        return;
      }
      if (fase === 'assegna') {
        ctx.setInfo('Distribuisci le immagini');
        ctx.setQuestion({ titolo: '🤫 Chi riceve cosa', elenco: giocanti.map(p => ({ t: `${p.name}: ${etichetta(ass.get(p.id))}`, ok: true })), nota: 'Tocca un giocatore per cambiargli immagine. Poi "Via!".' });
        ctx.setControls([
          { id: 'via-gioco', label: 'Via! Manda le immagini', icon: '▶️', style: 'lilla' },
          { id: 'rimescola', label: 'Tutte a caso', icon: '🎲', style: 'cielo' },
          ...giocanti.map(p => { const x = ass.get(p.id); return { id: 'sel:' + p.id, label: `${p.name}: ${etichetta(x)}`, icon: x?.e || '🖼️', img: miniatura(x), style: 'panna' }; }),
          ...giocanti.filter(p => ass.get(p.id)?.tipo === 'url').map(p => ({ id: 'nome:' + p.id, label: `Nome della foto di ${p.name}`, icon: '✏️', style: 'panna', chiedi: `Chi o cosa c'è nella foto di ${p.name}? (lo vedranno gli altri, si può lasciare vuoto)`, valore: ass.get(p.id)?.nome || '' })),
          { id: 'foto', label: 'Aggiungi foto', icon: '📷', style: 'cielo', foto: true },
          { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', style: 'panna' },
        ]);
        return;
      }
      if (fase === 'gioco') {
        const attivi = giocanti.filter(p => !fatto.has(p.id));
        ctx.setInfo(`Indovinati ${fatto.size}/${giocanti.length}`);
        ctx.setQuestion({ titolo: '🤔 Chi è chi', elenco: giocanti.map(p => ({ t: `${p.name}: ${etichetta(ass.get(p.id))}${fatto.has(p.id) ? ` ✅ ${tempo(fatto.get(p.id))}` : ''}`, ok: fatto.has(p.id) })), nota: 'Quando qualcuno dice la risposta giusta, segnalo qui.' });
        ctx.setControls([
          ...attivi.map(p => ({ id: 'ok:' + p.id, label: `${p.name} ha indovinato (${etichetta(ass.get(p.id))})`, icon: ass.get(p.id)?.e || '✅', img: miniatura(ass.get(p.id)), style: 'menta' })),
          { id: 'turno', label: 'Prossimo turno', icon: '⏭️', style: 'lilla' },
          { id: 'finisci', label: 'Svela tutti', icon: '👀', style: 'panna' },
          { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
        ]);
        return;
      }
      if (fase === 'fine-round') {
        ctx.setInfo('Round finito');
        ctx.setQuestion(null);
        ctx.setControls([
          { id: 'nuovo', label: 'Nuovo round', icon: '🔄', style: 'lilla' },
          { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', style: 'panna' },
          { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
        ]);
      }
    }

    function fine() {
      clearInterval(tInt); fase = 'fine';
      const best = Math.max(0, ...vinte.values());
      if (best > 0) for (const [id, n] of vinte) if (n === best) ctx.medaglia(id, { emoji: '🧠', nome: 'Sherlock', desc: `${n} ${n === 1 ? 'indovinato' : 'indovinati'}` });
      if (veloce.size) { const [id, ms] = [...veloce].sort((a, b) => a[1] - b[1])[0]; ctx.medaglia(id, { emoji: '⚡', nome: 'Il più rapido', desc: tempo(ms) }); }
      ctx.setControls([]); ctx.setQuestion(null); ctx.markPlayers({});
      ctx.end();
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id, valore) {
      if (id.startsWith('nome:') && typeof valore === 'string') {
        const x = ass.get(id.slice(5));
        if (x?.tipo === 'url') { x.nome = valore.trim().slice(0, 40); DB.tutte().then(l => { const r = l.find(f => f.id === x.k); if (r) DB.metti({ ...r, nome: x.nome }); }); sfx.pop(); aggiornaGM(); }
        return;
      }
      if (fase === 'impostazioni') {
        if (id.startsWith('f:')) { const f = id.slice(2); fonti[f] = !fonti[f]; sfx.click(); return schermataImpostazioni(); }
        if (id === 'svuota') { if (confirm('Cancellare tutte le foto caricate su questo Mac?')) DB.svuota().then(() => { FOTO = []; schermataImpostazioni(); }); return; }
        if (id === 'foto') return scegliFile();
      }
      if (fase === 'assegna') {
        if (id.startsWith('sel:')) { scelto = id.slice(4); opzioni = opzioniPer(scelto); sfx.click(); return aggiornaGM(); }
        if (id.startsWith('img:')) { const x = opzioni[Number(id.slice(4))]; if (x && scelto) { ass.set(scelto, x); sfx.pop(); } scelto = null; return aggiornaGM(); }
        if (id === 'caso1') { if (scelto) { ass.set(scelto, aCaso(occupate())); sfx.pop(); } scelto = null; return aggiornaGM(); }
        if (id === 'indietro') { scelto = null; return aggiornaGM(); }
        if (id === 'rimescola') { ass.clear(); for (const p of giocanti) ass.set(p.id, aCaso()); sfx.whoosh(); return aggiornaGM(); }
        if (id === 'via-gioco') return via();
      }
      if (fase === 'gioco') {
        if (id.startsWith('ok:')) return indovinato(id.slice(3));
        if (id === 'turno') { turno++; sfx.pop(); disegnaGioco(); return; }
        if (id === 'finisci') return fineRound();
      }
      switch (id) {
        case 'via': if (fase === 'impostazioni') assegna(true); break;
        case 'nuovo': assegna(true); break;
        case 'impostazioni': schermataImpostazioni(); break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
        case 'next':
          if (fase === 'impostazioni') assegna(true);
          else if (fase === 'assegna') { if (scelto) { scelto = null; aggiornaGM(); } else via(); }
          else if (fase === 'gioco') { turno++; sfx.pop(); disegnaGioco(); }
          else if (fase === 'fine-round') assegna(true);
          break;
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onFoto(ft) { aggiungiFoto(ft, null); },
      onInput(p, d) {
        if (d?.a === 'foto' && typeof d.dati === 'string' && d.dati.startsWith('data:image/') && d.dati.length < 1500000)
          aggiungiFoto({ dati: d.dati, mini: typeof d.mini === 'string' && d.mini.startsWith('data:image/') ? d.mini : d.dati }, p)
            .then(() => ctx.sendTo(p.id, 'foto', { n: FOTO.filter(x => x.da === p.name).length }));
      },
      onPlayerJoin(p) {
        if (fase === 'impostazioni') return schermataImpostazioni();
        if (!conTel(p)) return;
        if (!giocanti.some(x => x.id === p.id)) { giocanti.push(p); if (!ass.has(p.id)) ass.set(p.id, aCaso()); }
        if (fase === 'gioco') { inviaFronte(p); disegnaGioco(); }
        else if (fase === 'assegna') ctx.phoneWait(p.id, { title: 'Aspetta… 🤫', text: 'Il game master sta scegliendo la tua immagine', emoji: '🤔' });
        aggiornaGM();
      },
      destroy() { clearInterval(tInt); removeEventListener('dragover', onDrag); removeEventListener('drop', onDrop); document.body.classList.remove('ich-on'); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    if (view === 'foto') {
      root.innerHTML = `<div class="icp icp-msg">
        <div class="icp-big">🤔</div><h1>Indovina Chi</h1>
        <p>Mentre il game master prepara, puoi aggiungere foto da indovinare (amici, vip, oggetti…)</p>
        <button class="btn big cielo icp-foto">📷 Aggiungi foto</button>
        <p class="icp-n">${d.n ? `Hai aggiunto ${d.n} foto ✅` : 'Dalla galleria o scattane una'}</p>
      </div>`;
      root.querySelector('.icp-foto').onclick = () => {
        const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true });
        inp.onchange = async () => {
          const files = [...inp.files].slice(0, 10);
          for (const [i, f] of files.entries()) {
            root.querySelector('.icp-n').textContent = `Invio ${i + 1}/${files.length}…`;
            try { const ft = await preparaFoto(f); api.send({ a: 'foto', ...ft }); } catch (e) {}
          }
        };
        inp.click();
      };
    } else if (view === 'fronte') {
      // prima un velo: si gira solo quando il telefono è già sulla fronte
      root.innerHTML = `<div class="icp icp-fronte coperto">
        <div class="icp-velo"><div class="icp-big">🙈</div><h1>Non guardare!</h1>
          <p>Metti il telefono sulla <b>fronte</b>, con lo schermo verso gli altri, poi <b>tocca</b>: dopo 3 secondi compare la tua immagine.</p>
          <p class="icp-pic">Toccando di nuovo si copre.</p></div>
        <div class="icp-quadro">${immagine(d.img, esc)}${d.nome ? `<div class="icp-nome">${esc(d.nome)}</div>` : ''}</div>
        <div class="icp-conta"></div>
      </div>`;
      const box = root.querySelector('.icp-fronte'), conta = root.querySelector('.icp-conta');
      let t = null;
      box.onclick = () => {
        if (!box.classList.contains('coperto')) { box.classList.add('coperto'); return; }
        if (t) return;
        let n = 3; conta.textContent = n; box.classList.add('conto'); api.vibrate(40);
        t = setInterval(() => {
          n--; api.vibrate(30);
          if (n > 0) conta.textContent = n;
          else { clearInterval(t); t = null; box.classList.remove('coperto', 'conto'); api.vibrate([60, 40, 60]); }
        }, 800);
      };
    } else if (view === 'scoperto') {
      api.vibrate([80, 40, 80, 40, 200]);
      root.innerHTML = `<div class="icp icp-msg">
        <p class="icp-ero">${d.tempo ? `✅ Indovinato in ${esc(d.tempo)}!` : 'Ecco chi eri:'}</p>
        <div class="icp-quadro piccolo">${immagine(d.img, esc)}</div>
        ${d.nome ? `<h1>${esc(d.nome)}</h1>` : ''}
      </div>`;
    }
  },
};
