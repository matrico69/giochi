// ============================================================
//  CHE MEME? 🖼️  (stile "What Do You Meme")
//  Sulla TV esce un'immagine. Ognuno ha in mano 7 didascalie
//  sul telefono e manda quella che ci sta meglio. Poi:
//   - 👨‍⚖️ Giudice: a turno uno fa da giudice e sceglie la migliore
//   - 🗳️ Voto: votano tutti (non la propria)
//  La didascalia vincente dà +1 a chi l'ha giocata.
//  Immagini:
//   - scene di emoji già pronte (carte.json → scene)
//   - immagini fisse caricate su GitHub in meme/originali/
//     (il robot le prepara in meme/pronte + meme/elenco.json)
//   - foto caricate al momento da Mac, iPad o telefoni:
//     restano salvate sul Mac (IndexedDB "caciara-meme")
// ============================================================
import { preparaFoto } from '../../js/ui.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const punti = n => `${n} ${n === 1 ? 'punto' : 'punti'}`;

// ---------- archivio foto sul Mac (IndexedDB) ----------
const DB = {
  apri() {
    return this._db ||= new Promise((ok, ko) => {
      const r = indexedDB.open('caciara-meme', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('foto', { keyPath: 'id' });
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    });
  },
  async tutte() { const db = await this.apri(); return new Promise(ok => { const r = db.transaction('foto').objectStore('foto').getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ok([]); }); },
  async metti(x) { const db = await this.apri(); return new Promise(ok => { const t = db.transaction('foto', 'readwrite'); t.objectStore('foto').put(x); t.oncomplete = ok; t.onerror = ok; }); },
  async togli(id) { const db = await this.apri(); return new Promise(ok => { const t = db.transaction('foto', 'readwrite'); t.objectStore('foto').delete(id); t.oncomplete = ok; t.onerror = ok; }); },
  async svuota() { const db = await this.apri(); return new Promise(ok => { const t = db.transaction('foto', 'readwrite'); t.objectStore('foto').clear(); t.oncomplete = ok; t.onerror = ok; }); },
};

// disegno di un'immagine (vale per TV e telefono)
function immagine(img, esc, mini = false) {
  if (!img) return '';
  if (img.tipo === 'scena') return `<div class="mm-scena" style="--bg:${img.bg}"><span class="a">${img.e}</span><span class="b">${img.p}</span></div>`;
  return `<img class="mm-img" src="${esc(mini ? (img.mini || img.src) : img.src)}" alt="">`;
}

export default {
  nome: 'Che Meme?',
  icona: '🖼️',
  colore: '#FFA45C',
  descrizione: "Un'immagine sulla TV: scrivete la didascalia più divertente (o pescate dalle carte). Anche con le vostre foto!",
  collegamento: true,
  minGiocatori: 3,
  timerProprio: false,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const cfg = await ctx.loadJSON('carte.json');
    const MANO = cfg.mano || 7, PUNTI = cfg.punti || 1;
    const SCENE = (cfg.scene || []).map((s, i) => ({ id: 'scena-' + i, tipo: 'scena', ...s }));
    let GITHUB = [];
    try {
      const r = await fetch(new URL('../../meme/elenco.json', import.meta.url), { cache: 'no-cache' });
      if (r.ok) GITHUB = (await r.json()).map(x => ({ ...x, tipo: 'url', src: new URL('../../' + x.src, import.meta.url).href, mini: new URL('../../' + x.mini, import.meta.url).href }));
    } catch (e) {}
    let CARICATE = (await DB.tutte().catch(() => [])).map(x => ({ id: x.id, tipo: 'dato', src: x.dati, mini: x.mini, da: x.da }));

    // impostazioni
    let modo = 'giudice';             // giudice | voto
    let fonti = { scene: true, github: true, caricate: true };
    let obiettivo = 5;                // punti per vincere (0 = senza fine)
    let frasi = 'scrivi';             // scrivi (le scrivete voi, di base) | carte (quelle pronte) | misto
    // 🔁 impostazioni ricordate per la rivincita
    ({ modo = modo, fonti = fonti, obiettivo = obiettivo, frasi = frasi } = ctx.ricordo || {});
    ctx.ricorda(() => ({ modo, fonti, obiettivo, frasi }));

    // partita
    let fase = 'impostazioni';
    let mazzo = [], scarti = [], mazzoImg = [];
    const mani = new Map();           // pid -> [testo]
    let giocanti = [], giudiceIdx = -1, giudice = null, img = null, round = 0;
    let inviate = new Map();          // pid -> testo
    let opzioni = [];                 // [{ k, pid, t }]
    let voti = new Map();             // pid -> k
    let tOut = null;
    const vinte = new Map();

    const conTel = p => p && !p.local && p.connected !== false;
    const P = id => ctx.player(id);

    // ======================================================
    //  FOTO
    // ======================================================
    async function aggiungiFoto(ft, chi) {
      if (CARICATE.length >= 300) return;
      const x = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), dati: ft.dati, mini: ft.mini, da: chi?.name || 'game master', t: Date.now() };
      await DB.metti(x).catch(() => {});
      CARICATE.push({ id: x.id, tipo: 'dato', src: x.dati, mini: x.mini, da: x.da });
      sfx.pop();
      ctx.toast?.(`📷 Foto aggiunta${chi ? ' da ' + chi.name : ''}`);
      if (fase === 'impostazioni') schermataImpostazioni();
      else mazzoImg.splice(Math.floor(Math.random() * (mazzoImg.length + 1)), 0, CARICATE[CARICATE.length - 1]);
    }
    async function daFile(files) {
      for (const f of [...files].slice(0, 30)) {
        if (!f.type.startsWith('image/')) continue;
        try { await aggiungiFoto(await preparaFoto(f), null); } catch (e) {}
      }
    }
    function scegliFile() {
      const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true });
      inp.onchange = () => daFile(inp.files);
      inp.click();
    }
    // trascina le immagini sulla TV
    const onDrop = e => { e.preventDefault(); if (e.dataTransfer?.files?.length) daFile(e.dataTransfer.files); };
    const onDrag = e => e.preventDefault();
    addEventListener('dragover', onDrag); addEventListener('drop', onDrop);

    const tutteImg = () => [...(fonti.scene ? SCENE : []), ...(fonti.github ? GITHUB : []), ...(fonti.caricate ? CARICATE : [])];

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function schermataImpostazioni() {
      clearTimeout(tOut); fase = 'impostazioni';
      ctx.setQuestion(null); ctx.markPlayers({});
      const n = ctx.players().filter(conTel).length;
      const custom = [...GITHUB, ...CARICATE];
      ctx.stage.innerHTML = `<div class="mm"><div class="mm-setup">
        <h1 class="mm-title">🖼️ Che Meme?</h1>
        <p class="mm-sub">Un'immagine sulla TV: scrivete (o scegliete) la didascalia, vince la più divertente</p>
        <div class="mm-row">
          <div class="mm-box"><h3>Chi sceglie</h3><div class="mm-seg">
            <button class="${modo === 'giudice' ? 'on' : ''}" data-m="giudice">👨‍⚖️ Un giudice a turno</button>
            <button class="${modo === 'voto' ? 'on' : ''}" data-m="voto">🗳️ Votano tutti</button></div></div>
          <div class="mm-box"><h3>Didascalie</h3><div class="mm-seg">
            <button class="${frasi === 'scrivi' ? 'on' : ''}" data-d="scrivi">✍️ Le scrivete voi</button>
            <button class="${frasi === 'misto' ? 'on' : ''}" data-d="misto">🃏✍️ Carte o scritte</button>
            <button class="${frasi === 'carte' ? 'on' : ''}" data-d="carte">🃏 Solo carte</button></div></div>
          <div class="mm-box"><h3>Si vince a</h3><div class="mm-seg">${[3, 5, 7, 0].map(k => `<button class="${obiettivo === k ? 'on' : ''}" data-o="${k}">${k || '∞'}</button>`).join('')}</div></div>
        </div>
        <div class="mm-box mm-fonti"><h3>Immagini</h3><div class="mm-seg">
          <button class="${fonti.scene ? 'on' : ''}" data-f="scene">😎 Scene emoji (${SCENE.length})</button>
          <button class="${fonti.github ? 'on' : ''}" data-f="github">📁 Da GitHub (${GITHUB.length})</button>
          <button class="${fonti.caricate ? 'on' : ''}" data-f="caricate">📷 Caricate (${CARICATE.length})</button></div>
          <div class="mm-galleria">${custom.slice(-14).reverse().map(x => `<div class="mm-th">${immagine(x, esc, true)}${x.tipo === 'dato' ? `<button data-x="${x.id}" title="Togli">✕</button>` : ''}</div>`).join('') || '<p class="mm-hint">Nessuna foto vostra ancora</p>'}
            <button class="mm-add" data-a="foto">＋<small>Aggiungi foto</small></button></div>
          <p class="mm-hint">Trascina le foto qui, oppure caricale dall'iPad o dai telefoni. Per quelle fisse: cartella <b>meme/originali</b> su GitHub</p>
        </div>
        ${n < 3 ? `<p class="mm-warn">Servono almeno 3 giocatori col telefono (ora ${n})</p>` : ''}
        <button class="btn big menta" data-a="via">▶ Si gioca</button>
      </div></div>`;
      const S = ctx.stage;
      S.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      S.querySelectorAll('[data-o]').forEach(b => b.onclick = () => azione('o:' + b.dataset.o));
      S.querySelectorAll('[data-d]').forEach(b => b.onclick = () => azione('d:' + b.dataset.d));
      S.querySelectorAll('[data-f]').forEach(b => b.onclick = () => azione('f:' + b.dataset.f));
      S.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => { await DB.togli(b.dataset.x); CARICATE = CARICATE.filter(x => x.id !== b.dataset.x); schermataImpostazioni(); });
      S.querySelector('[data-a="foto"]').onclick = scegliFile;
      S.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(`Impostazioni · ${tutteImg().length} immagini`);
      ctx.setControls([
        { id: 'via', label: 'Si gioca!', icon: '▶️', style: 'lilla' },
        { id: 'foto', label: 'Aggiungi foto', icon: '📷', style: 'cielo', foto: true },
        { id: 'm:' + (modo === 'giudice' ? 'voto' : 'giudice'), label: modo === 'giudice' ? 'Chi sceglie: un giudice a turno' : 'Chi sceglie: votano tutti', icon: modo === 'giudice' ? '👨‍⚖️' : '🗳️', style: 'panna' },
        { id: 'd:' + ({ scrivi: 'misto', misto: 'carte', carte: 'scrivi' }[frasi]), label: `Didascalie: ${{ scrivi: 'le scrivete voi', misto: 'carte o scritte', carte: 'solo carte' }[frasi]}`, icon: frasi === 'carte' ? '🃏' : '✍️', style: 'panna' },
        { id: 'o:' + ({ 3: 5, 5: 7, 7: 0, 0: 3 }[obiettivo]), label: `Si vince a: ${obiettivo || '∞'} punti`, icon: '🏁', style: 'panna' },
        { id: 'f:scene', label: `Scene emoji (${SCENE.length})`, icon: fonti.scene ? '✅' : '⬜', style: 'panna' },
        { id: 'f:github', label: `Da GitHub (${GITHUB.length})`, icon: fonti.github ? '✅' : '⬜', style: 'panna' },
        { id: 'f:caricate', label: `Caricate (${CARICATE.length})`, icon: fonti.caricate ? '✅' : '⬜', style: 'panna' },
        ...(CARICATE.length ? [{ id: 'svuota', label: 'Cancella le foto caricate', icon: '🗑️', style: 'corallo' }] : []),
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.sendTo(p.id, 'foto', { n: CARICATE.filter(x => x.da === p.name).length });
    }

    // ======================================================
    //  PARTITA
    // ======================================================
    function pesca() {
      if (!mazzo.length) { mazzo = shuffle(scarti); scarti = []; }
      return mazzo.pop();
    }
    function riempi(id) {
      const m = mani.get(id) || [];
      while (m.length < MANO && (mazzo.length || scarti.length)) m.push(pesca());
      mani.set(id, m);
    }
    function inizia() {
      giocanti = ctx.players().filter(conTel);
      if (giocanti.length < 3) { sfx.wrong(); return schermataImpostazioni(); }
      if (!tutteImg().length) { sfx.wrong(); ctx.toast?.('Scegli almeno una fonte di immagini'); return schermataImpostazioni(); }
      mazzo = shuffle(cfg.didascalie); scarti = []; mani.clear();
      for (const p of giocanti) riempi(p.id);
      mazzoImg = shuffle(tutteImg());
      giudiceIdx = Math.floor(Math.random() * giocanti.length) - 1;
      round = 0;
      nuovoRound();
    }
    function nuovoRound() {
      clearTimeout(tOut);
      giocanti = ctx.players().filter(p => conTel(p) && mani.has(p.id));
      for (const p of ctx.players().filter(conTel)) if (!mani.has(p.id)) { riempi(p.id); giocanti.push(p); }
      if (giocanti.length < 3) { ctx.setInfo('Servono almeno 3 telefoni'); return schermataImpostazioni(); }
      round++;
      if (!mazzoImg.length) mazzoImg = shuffle(tutteImg());
      img = mazzoImg.pop();
      if (modo === 'giudice') { giudiceIdx = (giudiceIdx + 1) % giocanti.length; giudice = giocanti[giudiceIdx]; } else giudice = null;
      inviate = new Map(); opzioni = []; voti = new Map();
      fase = 'risposte';
      sfx.whoosh();
      disegnaRisposte();
      const mini = { ...img, src: img.mini || img.src };
      for (const p of giocanti) {
        if (giudice?.id === p.id) ctx.sendTo(p.id, 'giudice', { img: mini, n: 0, tot: giocanti.length - 1 });
        else ctx.sendTo(p.id, 'mano', datiMano(p));
      }
      for (const p of ctx.players()) if (!giocanti.includes(p) && !p.local) ctx.phoneWait(p.id, { title: 'Guarda la TV 📺', text: 'Entri dal prossimo round', emoji: '🖼️' });
      aggiornaGM();
    }
    // cosa mandare al telefono di chi deve rispondere
    const datiMano = p => ({ img: { ...img, src: img.mini || img.src }, carte: frasi === 'scrivi' ? [] : (mani.get(p.id) || []), giudice: giudice?.name || null, round, scrivi: frasi !== 'carte' });
    const giocatoriRisposta = () => giocanti.filter(p => p.id !== giudice?.id);

    function disegnaRisposte() {
      const chi = giocatoriRisposta();
      ctx.stage.innerHTML = `<div class="mm mm-gioco">
        <div class="mm-quadro nuovo">${immagine(img, esc)}</div>
        <div class="mm-lato">
          <div class="mm-tag">Round ${round}${obiettivo ? ` · si vince a ${obiettivo}` : ''}</div>
          ${giudice ? `<div class="mm-giudice">${renderBust(giudice.avatar, { size: 90 })}<div><small>giudice</small><b>${esc(giudice.name)}</b></div></div>` : '<div class="mm-giudice voto"><span>🗳️</span><div><small>alla fine</small><b>votano tutti</b></div></div>'}
          <h2>${frasi === 'carte' ? 'Scegliete la didascalia! 📱' : 'Scrivete la didascalia! ✍️📱'}</h2>
          <div class="mm-chi">${chi.map(p => `<div class="mm-p ${inviate.has(p.id) ? 'ok' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 62 })}<span>${esc(p.name)}</span><i>✅</i></div>`).join('')}</div>
        </div>
      </div>`;
    }

    function invia(p, t) {
      if (fase !== 'risposte' || giudice?.id === p.id || inviate.has(p.id)) return;
      if (typeof t !== 'string') return;
      const m = mani.get(p.id); const i = frasi === 'scrivi' ? -1 : (m?.indexOf(t) ?? -1);
      if (i >= 0) { m.splice(i, 1); scarti.push(t); riempi(p.id); }
      else {   // didascalia scritta da lui
        if (frasi === 'carte') return;
        t = t.replace(/\s+/g, ' ').trim().slice(0, 100);
        if (!t) return;
      }
      inviate.set(p.id, t);
      sfx.pop();
      ctx.stage.querySelector(`.mm-p[data-id="${p.id}"]`)?.classList.add('ok');
      ctx.sendTo(p.id, 'inviata', { t });
      if (giudice) ctx.sendTo(giudice.id, 'giudice', { img: { ...img, src: img.mini || img.src }, n: inviate.size, tot: giocatoriRisposta().length });
      aggiornaGM();
      if (giocatoriRisposta().filter(conTel).every(x => inviate.has(x.id))) { clearTimeout(tOut); tOut = setTimeout(rivela, 900); }
    }

    // ======================================================
    //  RIVELAZIONE E SCELTA
    // ======================================================
    function rivela() {
      if (fase !== 'risposte') return;
      if (!inviate.size) { ctx.toast?.('Nessuno ha ancora mandato una didascalia'); return; }
      clearTimeout(tOut); fase = 'scelta';
      opzioni = shuffle([...inviate]).map(([pid, t], i) => ({ k: i, pid, t }));
      sfx.whoosh();
      disegnaScelta();
      const lista = opzioni.map(o => ({ k: o.k, t: o.t }));
      const mini = { ...img, src: img.mini || img.src };
      if (modo === 'giudice') {
        ctx.sendTo(giudice.id, 'scegli', { img: mini, opzioni: lista, titolo: 'Sei il giudice: scegli la migliore!' });
        for (const p of giocatoriRisposta()) ctx.phoneWait(p.id, { title: `Sceglie ${giudice.name}…`, text: 'Guarda le didascalie sulla TV 📺', emoji: '👨‍⚖️' });
      } else {
        for (const p of giocanti) ctx.sendTo(p.id, 'scegli', { img: mini, opzioni: lista.filter(o => opzioni[o.k].pid !== p.id), titolo: 'Vota la migliore (non la tua)!' });
      }
      aggiornaGM();
    }
    function disegnaScelta(evid) {
      ctx.stage.innerHTML = `<div class="mm mm-gioco scelta">
        <div class="mm-quadro">${immagine(img, esc)}</div>
        <div class="mm-lato">
          <div class="mm-tag">${modo === 'giudice' ? `👨‍⚖️ Sceglie ${esc(giudice.name)}` : `🗳️ Votate dal telefono · ${voti.size}/${giocanti.length}`}</div>
          <div class="mm-carte">${opzioni.map((o, i) => `<div class="mm-carta ${evid === o.k ? 'evid' : ''}" style="animation-delay:${i * .12}s"><span class="n">${i + 1}</span>${esc(o.t)}</div>`).join('')}</div>
        </div>
      </div>`;
    }
    function scegli(p, k) {
      if (fase !== 'scelta') return;
      const o = opzioni.find(x => x.k === k); if (!o) return;
      if (modo === 'giudice') {
        if (p && p.id !== giudice.id) return;
        return vincitori([o]);
      }
      if (!p || o.pid === p.id || voti.has(p.id) || !giocanti.some(x => x.id === p.id)) return;
      voti.set(p.id, k);
      ctx.sendTo(p.id, 'votato', { t: o.t });
      sfx.pop();
      const tag = ctx.stage.querySelector('.mm-tag'); if (tag) tag.textContent = `🗳️ Votate dal telefono · ${voti.size}/${giocanti.length}`;
      aggiornaGM();
      if (giocanti.filter(conTel).every(x => voti.has(x.id))) { clearTimeout(tOut); tOut = setTimeout(chiudiVoto, 700); }
    }
    function chiudiVoto() {
      if (fase !== 'scelta' || modo !== 'voto') return;
      const conta = new Map(opzioni.map(o => [o.k, 0]));
      for (const k of voti.values()) conta.set(k, conta.get(k) + 1);
      const max = Math.max(0, ...conta.values());
      if (!max) { ctx.toast?.('Nessun voto: aspettiamo ancora'); return; }
      vincitori(opzioni.filter(o => conta.get(o.k) === max), conta);
    }

    function vincitori(lista, conta) {
      clearTimeout(tOut); fase = 'vincitore';
      for (const o of lista) { ctx.addPoints(o.pid, PUNTI); vinte.set(o.pid, (vinte.get(o.pid) || 0) + 1); ctx.emote(o.pid, 'esulta', 3000); }
      sfx.fanfare(); ctx.confetti({ count: 90 });
      const o = lista[0], p = P(o.pid);
      ctx.stage.innerHTML = `<div class="mm mm-vince">
        <div class="mm-meme">
          <div class="mm-quadro">${immagine(img, esc)}</div>
          <div class="mm-didascalia">${esc(o.t)}</div>
        </div>
        <div class="mm-autori">${lista.map(x => { const q = P(x.pid); return q ? `<div class="mm-autore">${renderBust(q.avatar, { size: 110, emote: 'esulta' })}<b>${esc(q.name)}</b><span>+${punti(PUNTI)}${conta ? ` · ${conta.get(x.k)} voti` : ''}</span></div>` : ''; }).join('')}</div>
        ${lista.length > 1 ? `<p class="mm-sub">Pari merito! Anche: ${lista.slice(1).map(x => `“${esc(x.t)}”`).join(' · ')}</p>` : ''}
      </div>`;
      for (const q of giocanti) {
        const vinto = lista.some(x => x.pid === q.id);
        ctx.phoneWait(q.id, { title: vinto ? 'Hai vinto il round! 🏆' : `Vince ${p?.name || ''}`, text: `“${o.t}”`, emoji: vinto ? '🏆' : '🖼️', mood: vinto ? 'felice' : undefined });
      }
      ctx.setQuestion(null);
      ctx.setInfo(`Vince ${lista.map(x => P(x.pid)?.name).join(' e ')}`);
      const arrivato = obiettivo && ctx.players().some(q => q.score >= obiettivo);
      ctx.setControls([
        arrivato ? { id: 'end', label: 'Podio!', icon: '🏆', style: 'lilla' } : { id: 'next', label: 'Prossimo round', icon: '▶️', style: 'lilla' },
        ...(arrivato ? [{ id: 'continua', label: 'Continua lo stesso', icon: '▶️', style: 'panna' }] : []),
        { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      if (arrivato) tOut = setTimeout(() => ctx.alive && fase === 'vincitore' && fine(), 6000);
    }

    // ======================================================
    //  iPad
    // ======================================================
    function aggiornaGM() {
      if (fase === 'risposte') {
        const chi = giocatoriRisposta();
        ctx.setInfo(`Round ${round} · didascalie ${inviate.size}/${chi.length}`);
        ctx.setQuestion({ titolo: `🖼️ Round ${round}${giudice ? ` · giudice ${giudice.name}` : ''}`, testo: 'Aspettiamo le didascalie', elenco: chi.map(p => ({ t: `${p.name}: ${inviate.has(p.id) ? '“' + inviate.get(p.id) + '”' : (frasi === 'carte' ? 'sta scegliendo…' : 'sta scrivendo…')}`, ok: inviate.has(p.id) })) });
        ctx.setControls([
          { id: 'rivela', label: `Mostra le didascalie (${inviate.size})`, icon: '👀', style: 'lilla' },
          { id: 'cambia', label: 'Cambia immagine', icon: '🔄', style: 'panna' },
          { id: 'foto', label: 'Aggiungi foto', icon: '📷', style: 'cielo', foto: true },
          { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
        ]);
      } else if (fase === 'scelta') {
        const conta = {};
        for (const k of voti.values()) conta[k] = (conta[k] || 0) + 1;
        ctx.setInfo(modo === 'giudice' ? `Sceglie ${giudice.name}` : `Voti ${voti.size}/${giocanti.length}`);
        ctx.setQuestion({ titolo: modo === 'giudice' ? `👨‍⚖️ Sceglie ${giudice.name}` : '🗳️ Voto', elenco: opzioni.map((o, i) => ({ t: `${i + 1}. “${o.t}” — ${P(o.pid)?.name}${modo === 'voto' ? ` · ${conta[o.k] || 0} voti` : ''}`, ok: false })), nota: modo === 'giudice' ? 'Puoi scegliere tu al posto del giudice.' : 'Chiudi il voto quando vuoi.' });
        ctx.setControls([
          ...(modo === 'giudice' ? opzioni.map((o, i) => ({ id: 'v:' + o.k, label: `Vince la ${i + 1}`, icon: '🏆', style: 'panna' })) : [{ id: 'chiudi', label: 'Chiudi il voto', icon: '🔒', style: 'lilla' }]),
          { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
        ]);
      }
    }

    function fine() {
      clearTimeout(tOut); fase = 'fine';
      const best = Math.max(0, ...vinte.values());
      if (best > 0) for (const [id, n] of vinte) if (n === best) ctx.medaglia(id, { emoji: '😂', nome: 'Re dei meme', desc: `${n} ${n === 1 ? 'round vinto' : 'round vinti'}` });
      ctx.setControls([]); ctx.setQuestion(null); ctx.markPlayers({});
      ctx.end();
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('m:')) { modo = id.slice(2); sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('d:') && ['scrivi', 'misto', 'carte'].includes(id.slice(2))) { frasi = id.slice(2); sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('o:')) { obiettivo = Number(id.slice(2)) || 0; sfx.click(); return schermataImpostazioni(); }
        if (id.startsWith('f:')) { const f = id.slice(2); fonti[f] = !fonti[f]; sfx.click(); return schermataImpostazioni(); }
        if (id === 'svuota') { if (confirm('Cancellare tutte le foto caricate su questo Mac?')) DB.svuota().then(() => { CARICATE = []; schermataImpostazioni(); }); return; }
        if (id === 'foto') return scegliFile();
      }
      if (id.startsWith('v:')) return scegli(null, Number(id.slice(2)));
      switch (id) {
        case 'via': if (fase === 'impostazioni') inizia(); break;
        case 'rivela': rivela(); break;
        case 'cambia': if (fase === 'risposte') { if (!mazzoImg.length) mazzoImg = shuffle(tutteImg()); img = mazzoImg.pop(); disegnaRisposte(); for (const p of giocanti) { if (giudice?.id === p.id) ctx.sendTo(p.id, 'giudice', { img: { ...img, src: img.mini || img.src }, n: inviate.size, tot: giocatoriRisposta().length }); else if (!inviate.has(p.id)) ctx.sendTo(p.id, 'mano', datiMano(p)); } } break;
        case 'chiudi': chiudiVoto(); break;
        case 'continua': obiettivo = 0; nuovoRound(); break;
        case 'impostazioni': if (fase === 'vincitore') schermataImpostazioni(); break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
        case 'next':
          if (fase === 'impostazioni') inizia();
          else if (fase === 'risposte') rivela();
          else if (fase === 'scelta' && modo === 'voto') chiudiVoto();
          else if (fase === 'vincitore') { const arrivato = obiettivo && ctx.players().some(q => q.score >= obiettivo); arrivato ? fine() : nuovoRound(); }
          break;
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onFoto(ft) { aggiungiFoto(ft, null); },
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'invia') invia(p, d.t);
        else if (d.a === 'scegli') scegli(p, Number(d.k));
        else if (d.a === 'foto' && typeof d.dati === 'string' && d.dati.startsWith('data:image/') && d.dati.length < 1500000) {
          aggiungiFoto({ dati: d.dati, mini: typeof d.mini === 'string' && d.mini.startsWith('data:image/') ? d.mini : d.dati }, p)
            .then(() => ctx.sendTo(p.id, 'foto', { n: CARICATE.filter(x => x.da === p.name).length, ok: true }));
        }
      },
      onPlayerJoin(p) {
        if (fase === 'impostazioni') schermataImpostazioni();
        else if (fase === 'risposte' && giocanti.some(x => x.id === p.id) && !inviate.has(p.id) && giudice?.id !== p.id)
          ctx.sendTo(p.id, 'mano', datiMano(p));
      },
      destroy() { clearTimeout(tOut); removeEventListener('dragover', onDrag); removeEventListener('drop', onDrop); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    const quadretto = d?.img ? `<div class="mmp-img">${immagine(d.img, esc, true)}</div>` : '';

    if (view === 'foto') {
      root.innerHTML = `<div class="mmp mmp-msg">
        <div class="mmp-big">🖼️</div><h1>Che Meme?</h1>
        <p>Mentre il game master prepara, puoi aggiungere le tue foto al mazzo!</p>
        <button class="btn big cielo mmp-foto">📷 Aggiungi foto</button>
        <p class="mmp-n">${d.n ? `Hai aggiunto ${d.n} ${d.n === 1 ? 'foto' : 'foto'} ✅` : 'Dalla galleria o scattane una'}</p>
      </div>`;
      root.querySelector('.mmp-foto').onclick = () => {
        const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true });
        inp.onchange = async () => {
          const files = [...inp.files].slice(0, 10);
          for (const [i, f] of files.entries()) {
            root.querySelector('.mmp-n').textContent = `Invio ${i + 1}/${files.length}…`;
            try { const ft = await preparaFoto(f); api.send({ a: 'foto', ...ft }); } catch (e) {}
          }
        };
        inp.click();
      };
    } else if (view === 'mano') {
      let scelta = null;
      const carte = d.carte || [];
      root.innerHTML = `<div class="mmp">
        ${quadretto}
        <p class="mmp-st">${d.giudice ? `👨‍⚖️ Giudice: <b>${esc(d.giudice)}</b> · ` : ''}${d.scrivi ? (carte.length ? 'scrivi la tua o scegli una carta' : 'scrivi la didascalia più divertente') : 'scegli la didascalia migliore'}</p>
        ${d.scrivi ? `<div class="mmp-scrivi"><textarea maxlength="100" rows="3" placeholder="Quando…"></textarea><small><span class="mmp-n">0</span>/100</small></div>` : ''}
        ${carte.length ? `${d.scrivi ? '<p class="mmp-o">oppure una carta</p>' : ''}<div class="mmp-carte">${carte.map((t, i) => `<button class="mmp-c" data-i="${i}">${esc(t)}</button>`).join('')}</div>` : '<div class="mmp-spazio"></div>'}
        <button class="btn big menta mmp-invia" disabled>${d.scrivi ? 'Scrivi qualcosa' : 'Scegli una carta'}</button>
      </div>`;
      const btn = root.querySelector('.mmp-invia'), ta = root.querySelector('.mmp-scrivi textarea');
      const pronto = (t, testo) => { scelta = t; btn.disabled = !t; btn.textContent = t ? testo : (d.scrivi ? 'Scrivi qualcosa' : 'Scegli una carta'); };
      if (ta) ta.oninput = () => {
        root.querySelector('.mmp-n').textContent = ta.value.length;
        root.querySelectorAll('.mmp-c').forEach(x => x.classList.remove('sel'));
        pronto(ta.value.trim() || null, '📤 Manda la mia');
      };
      root.querySelectorAll('.mmp-c').forEach(b => b.onclick = () => {
        if (ta) ta.value = '', root.querySelector('.mmp-n').textContent = 0;
        root.querySelectorAll('.mmp-c').forEach(x => x.classList.toggle('sel', x === b));
        pronto(carte[Number(b.dataset.i)], '📤 Manda questa'); api.vibrate(15);
      });
      btn.onclick = () => { if (!scelta) return; btn.disabled = true; ta?.blur(); api.sfx.pop(); api.send({ a: 'invia', t: scelta }); };
    } else if (view === 'inviata') {
      root.innerHTML = `<div class="mmp mmp-msg"><div class="mmp-big">📤</div><h1>Mandata!</h1><p class="mmp-q">“${esc(d.t)}”</p><p>Aspettiamo gli altri…</p></div>`;
    } else if (view === 'giudice') {
      root.innerHTML = `<div class="mmp mmp-msg">${quadretto}<div class="mmp-big">👨‍⚖️</div><h1>Sei il giudice!</h1>
        <p>Gli altri stanno scegliendo le didascalie.<br>Poi sceglierai tu la migliore.</p><p class="mmp-n">${d.n}/${d.tot} pronte</p></div>`;
    } else if (view === 'scegli') {
      api.vibrate([60, 40, 60]);
      root.innerHTML = `<div class="mmp">
        ${quadretto}
        <p class="mmp-st"><b>${esc(d.titolo)}</b></p>
        <div class="mmp-carte">${d.opzioni.map(o => `<button class="mmp-c" data-k="${o.k}">${esc(o.t)}</button>`).join('')}</div>
      </div>`;
      root.querySelectorAll('.mmp-c').forEach(b => b.onclick = () => {
        root.querySelectorAll('.mmp-c').forEach(x => { x.disabled = true; x.classList.toggle('sel', x === b); });
        api.vibrate(30); api.sfx.pop();
        api.send({ a: 'scegli', k: Number(b.dataset.k) });
      });
    } else if (view === 'votato') {
      root.innerHTML = `<div class="mmp mmp-msg"><div class="mmp-big">🗳️</div><h1>Votato!</h1><p class="mmp-q">“${esc(d.t)}”</p><p>Aspettiamo gli altri…</p></div>`;
    }
  },
};
