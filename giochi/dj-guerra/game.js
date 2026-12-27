// ============================================================
//  DJ GUERRA 🎧  (sfida musicale)
//  La TV lancia una categoria strana ("la canzone per entrare al
//  rallentatore in una stanza"). Ognuno cerca un brano sul telefono
//  (ricerca iTunes, Deezer di riserva: anteprime di 30 s gratis,
//  senza login) e lo manda di nascosto. La TV fa sentire tutte le
//  anteprime senza dire di chi sono, poi si vota dal telefono (non
//  la propria). Ogni voto = 1 punto a chi ha scelto il brano.
// ============================================================
function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const voti = n => `${n} ${n === 1 ? 'voto' : 'voti'}`;

// anteprime ammesse (solo i server audio di Apple e Deezer)
const AUDIO_OK = /^https:\/\/([a-z0-9-]+\.)*(mzstatic\.com|apple\.com|dzcdn\.net|deezer\.com)\//i;
const IMG_OK = /^https:\/\/([a-z0-9-]+\.)*(mzstatic\.com|apple\.com|dzcdn\.net|deezer\.com)\//i;
function pulisciBrano(b) {
  if (!b || typeof b !== 'object') return null;
  const url = String(b.url || ''), img = String(b.img || '');
  if (!AUDIO_OK.test(url)) return null;
  return { t: String(b.t || '?').slice(0, 90), a: String(b.a || '').slice(0, 70), url, img: IMG_OK.test(img) ? img : '' };
}

// ---------- ricerca (sul telefono): JSONP, così niente problemi di CORS ----------
function jsonp(url, param = 'callback') {
  return new Promise((ok, ko) => {
    const nome = '__dj' + Math.random().toString(36).slice(2);
    const s = document.createElement('script');
    const fine = () => { delete window[nome]; s.remove(); clearTimeout(t); };
    const t = setTimeout(() => { fine(); ko(new Error('tempo scaduto')); }, 8000);
    window[nome] = d => { fine(); ok(d); };
    s.onerror = () => { fine(); ko(new Error('rete')); };
    s.src = url + (url.includes('?') ? '&' : '?') + param + '=' + nome;
    document.head.appendChild(s);
  });
}
async function cercaBrani(q) {
  const enc = encodeURIComponent(q);
  try {
    const d = await jsonp(`https://itunes.apple.com/search?term=${enc}&media=music&entity=song&limit=20&country=IT`);
    const r = (d.results || []).filter(x => x.previewUrl).map(x => ({ id: 'i' + x.trackId, t: x.trackName, a: x.artistName, img: (x.artworkUrl100 || '').replace('100x100', '300x300'), url: x.previewUrl }));
    if (r.length) return r;
  } catch (e) { /* si prova Deezer */ }
  const d = await jsonp(`https://api.deezer.com/search?q=${enc}&limit=20&output=jsonp`);
  return (d.data || []).filter(x => x.preview).map(x => ({ id: 'd' + x.id, t: x.title, a: x.artist?.name || '', img: x.album?.cover_medium || '', url: x.preview }));
}

export default {
  nome: 'DJ Guerra',
  icona: '🎧',
  colore: '#7FD3E8',
  descrizione: 'Una categoria strana, ognuno cerca la canzone perfetta dal telefono: si ascolta e si vota!',
  collegamento: true,
  minGiocatori: 3,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const CAT = shuffle((await ctx.loadJSON('categorie.json')).categorie);
    const conTel = p => p && !p.local && p.connected !== false;
    const P = id => ctx.player(id);

    // impostazioni
    let nRound = 5, secCerca = 90, secAscolto = 20;
    // 🔁 impostazioni ricordate per la rivincita
    ({ nRound = nRound, secCerca = secCerca, secAscolto = secAscolto } = ctx.ricordo || {});
    ctx.ricorda(() => ({ nRound, secCerca, secAscolto }));
    // partita
    let fase = 'impostazioni', round = 0, cat = null;
    let giocanti = [], scelte = new Map(), brani = [], idx = 0, votiDi = new Map();
    let tInt = null, tFine = 0, audio = null, chiudiOra = null;
    const totVoti = new Map(); let hit = null;  // per le medaglie
    // scheda del giocatore (ricerca e voto): avatar, nome, stato; .ok = ha fatto
    const scheda = (p, stato) => `<div class="dj-p" data-id="${p.id}"><div class="dj-av">${renderBust(p.avatar, { size: 112 })}<i class="dj-spunta">✓</i></div><b class="dj-nome">${esc(p.name)}</b><span class="dj-st">${stato}</span></div>`;
    const segnaFatto = (id, testo) => { const el = ctx.stage.querySelector(`.dj-p[data-id="${id}"]`); if (!el) return; el.classList.add('ok'); el.querySelector('.dj-st').textContent = testo; };
    let fermo = false;
    const vivo = () => ctx.alive && !fermo;
    const pausa = ms => new Promise(ok => { const t = setTimeout(ok, ms); chiudiOra = () => { clearTimeout(t); ok(); }; }).then(() => { chiudiOra = null; });

    // ---------- audio sulla TV ----------
    function suona(url, sec) {
      ferma();
      audio = new Audio(url); audio.volume = 1;
      const a = audio;
      const p = a.play();
      if (p) p.catch(() => {
        // il browser non lascia partire l'audio: basta un tocco o un tasto
        const box = ctx.stage.querySelector('.dj-play-blocco'); if (box) box.hidden = false;
        const via = () => { a.play().catch(() => {}); if (box) box.hidden = true; removeEventListener('pointerdown', via); removeEventListener('keydown', via); };
        addEventListener('pointerdown', via); addEventListener('keydown', via);
      });
      // ultimi 1,5 s in dissolvenza
      a.addEventListener('timeupdate', () => { const r = sec - a.currentTime; if (r < 1.5) a.volume = Math.max(0, r / 1.5); if (r <= 0) a.pause(); });
      return a;
    }
    function ferma() { if (audio) { try { audio.pause(); audio.src = ''; } catch (e) {} audio = null; } }

    // ---------- tempo ----------
    function conto(sec, el, poi) {
      clearInterval(tInt); tFine = Date.now() + sec * 1000;
      const giro = () => {
        const r = Math.max(0, Math.ceil((tFine - Date.now()) / 1000));
        const t = ctx.stage.querySelector(el); if (t) t.textContent = r;
        const b = ctx.stage.querySelector('.dj-tempo i'); if (b) b.style.width = Math.max(0, (tFine - Date.now()) / (sec * 10)) + '%';
        if (r <= 0) { clearInterval(tInt); poi(); }
      };
      giro(); tInt = setInterval(giro, 250);
    }

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function impostazioni() {
      fase = 'impostazioni'; ferma(); clearInterval(tInt);
      ctx.setQuestion(null); ctx.markPlayers({});
      const n = ctx.players().filter(conTel).length;
      const seg = (nome, val, opz, fmt) => `<div class="dj-box"><h3>${nome}</h3><div class="dj-seg">${opz.map(k => `<button class="${val === k ? 'on' : ''}" data-s="${nome}:${k}">${fmt(k)}</button>`).join('')}</div></div>`;
      ctx.stage.innerHTML = `<div class="dj"><div class="dj-setup">
        <div class="dj-disco grande"><span>🎧</span></div>
        <h1 class="dj-title">DJ Guerra</h1>
        <p class="dj-sub">Esce una categoria strana: cercate dal telefono la canzone perfetta e mandatela di nascosto.<br>Si ascoltano tutte (senza sapere di chi sono) e si vota. Ogni voto = 1 punto!</p>
        <div class="dj-row">
          ${seg('Round', nRound, [3, 5, 8], k => k)}
          ${seg('Tempo per cercare', secCerca, [60, 90, 120], k => k + ' s')}
          ${seg('Ascolto', secAscolto, [15, 20, 30], k => k + ' s a brano')}
        </div>
        ${n < 3 ? `<p class="dj-warn">Servono almeno 3 giocatori col telefono (ora ${n})</p>` : ''}
        <button class="btn big menta" data-a="via">▶ Si parte!</button>
      </div></div>`;
      ctx.stage.querySelectorAll('[data-s]').forEach(b => b.onclick = () => azione('s:' + b.dataset.s));
      ctx.stage.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Impostazioni');
      ctx.setControls([
        { id: 'via', label: 'Si parte!', icon: '▶️', style: 'lilla' },
        { id: 's:Round:' + ({ 3: 5, 5: 8, 8: 3 }[nRound]), label: `Round: ${nRound}`, icon: '🔁', style: 'panna' },
        { id: 's:Tempo per cercare:' + ({ 60: 90, 90: 120, 120: 60 }[secCerca]), label: `Tempo per cercare: ${secCerca} s`, icon: '🔎', style: 'panna' },
        { id: 's:Ascolto:' + ({ 15: 20, 20: 30, 30: 15 }[secAscolto]), label: `Ascolto: ${secAscolto} s a brano`, icon: '🎵', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: 'DJ Guerra 🎧', text: 'Preparate le orecchie: tra poco si cercano canzoni!', emoji: '🎧' });
    }

    // ======================================================
    //  PARTITA
    // ======================================================
    async function partita() {
      round = 0;
      while (vivo() && round < nRound) {
        round++;
        giocanti = ctx.players().filter(conTel);
        await ricerca();       if (!vivo()) return;
        await ascolto();       if (!vivo()) return;
        await votazione();     if (!vivo()) return;
        await rivela();        if (!vivo()) return;
      }
      if (vivo()) fine();
    }

    // ---------- 1. ricerca ----------
    async function ricerca() {
      fase = 'ricerca'; scelte = new Map(); ferma();
      cat = CAT[(round - 1) % CAT.length];
      if (round > 1 && (round - 1) % CAT.length === 0) CAT.splice(0, CAT.length, ...shuffle(CAT));
      await ctx.intermezzo('round', { titolo: `Round ${round} di ${nRound}`, sottotitolo: 'Nuova categoria in arrivo…', durata: 1800 });
      if (!vivo()) return;
      ctx.stage.innerHTML = `<div class="dj"><div class="dj-cerca">
        <p class="dj-giro">Round ${round}/${nRound}</p>
        <div class="dj-cat"><span>${cat.e}</span><h1>${esc(cat.t)}</h1></div>
        <div class="dj-tempo"><i></i></div>
        <p class="dj-hint">🔎 Cercate la canzone dal telefono e mandatela · <b class="dj-sec">${secCerca}</b> s</p>
        <div class="dj-chi">${giocanti.map(p => scheda(p, '🎧 cerca<i class="dj-pun"><i>.</i><i>.</i><i>.</i></i>')).join('')}</div>
      </div></div>`;
      sfx.whoosh();
      for (const p of giocanti) ctx.sendTo(p.id, 'cerca', { cat, sec: secCerca });
      controlli();
      await new Promise(ok => {
        chiudiOra = ok;
        conto(secCerca, '.dj-sec', ok);
      });
      chiudiOra = null; clearInterval(tInt);
      for (const p of giocanti) if (!scelte.has(p.id)) ctx.phoneWait(p.id, { title: 'Tempo scaduto!', text: 'Niente canzone per questo round… ascolta quelle degli altri 🎧', emoji: '⏰', mood: 'triste' });
    }
    function scelta(p, b) {
      if (fase !== 'ricerca' || !giocanti.some(q => q.id === p.id)) return;
      const br = pulisciBrano(b); if (!br) return;
      const prima = !scelte.has(p.id);
      scelte.set(p.id, br);
      segnaFatto(p.id, 'Pronto!');
      if (prima) sfx.pop();
      ctx.sendTo(p.id, 'cerca', { cat, sec: Math.max(1, Math.ceil((tFine - Date.now()) / 1000)), mia: br });
      controlli();
      if (giocanti.every(q => scelte.has(q.id))) setTimeout(() => { if (fase === 'ricerca') chiudiOra?.(); }, 1200);
    }

    // ---------- 2. ascolto ----------
    async function ascolto() {
      fase = 'ascolto';
      brani = shuffle([...scelte].map(([id, b]) => ({ ...b, di: id })));
      brani.forEach((b, i) => b.k = i);
      if (!brani.length) {
        ctx.stage.innerHTML = `<div class="dj"><div class="dj-vuoto"><span>🦗</span><h1>Nessuno ha scelto una canzone!</h1></div></div>`;
        await pausa(2500); return;
      }
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Ascolta! 🎧', text: 'Le canzoni suonano sulla TV: indovina di chi sono e preparati a votare', emoji: '🎶' });
      for (idx = 0; idx < brani.length && vivo(); idx++) {
        const b = brani[idx];
        ctx.stage.innerHTML = `<div class="dj"><div class="dj-ascolta">
          <div class="dj-catmini">${cat.e} ${esc(cat.t)}</div>
          <p class="dj-giro">Brano ${idx + 1} di ${brani.length} · di chi sarà? 🤔</p>
          <div class="dj-piatto"><div class="dj-disco gira" style="${b.img ? `--img:url('${esc(b.img)}')` : ''}"><span>${b.img ? '' : '🎵'}</span></div>
            <div class="dj-eq">${'<i></i>'.repeat(14)}</div></div>
          <h1 class="dj-titolo">${esc(b.t)}</h1><p class="dj-artista">${esc(b.a)}</p>
          <div class="dj-tempo"><i></i></div>
          <div class="dj-play-blocco" hidden>🔇 Il browser ha bloccato l'audio: tocca lo schermo o premi un tasto</div>
        </div></div>`;
        controlli();
        suona(b.url, secAscolto);
        await new Promise(ok => { chiudiOra = ok; conto(secAscolto, '.dj-nulla', ok); });
        chiudiOra = null; clearInterval(tInt); ferma();
        if (vivo()) await pausa(400);
      }
    }

    // ---------- 3. voto ----------
    async function votazione() {
      fase = 'voto'; votiDi = new Map();
      if (brani.length < 2) return;
      ctx.stage.innerHTML = `<div class="dj"><div class="dj-vota">
        <div class="dj-catmini">${cat.e} ${esc(cat.t)}</div>
        <h1>🗳️ Votate la migliore dal telefono!</h1>
        <div class="dj-tempo"><i></i></div>
        <div class="dj-griglia">${brani.map(b => `<div class="dj-br"><div class="dj-cover" style="${b.img ? `background-image:url('${esc(b.img)}')` : ''}">${b.img ? '' : '🎵'}</div><div><b>${esc(b.t)}</b><span>${esc(b.a)}</span></div></div>`).join('')}</div>
        <div class="dj-chi">${giocanti.map(p => scheda(p, '🤔 sta votando')).join('')}</div>
        <p class="dj-hint">Non si può votare la propria · <b class="dj-sec">20</b> s</p>
      </div></div>`;
      const lista = brani.map(({ k, t, a, img }) => ({ k, t, a, img }));
      for (const p of giocanti) ctx.sendTo(p.id, 'voto', { brani: lista, mio: brani.find(b => b.di === p.id)?.k ?? null });
      controlli();
      await new Promise(ok => { chiudiOra = ok; conto(20, '.dj-sec', ok); });
      chiudiOra = null; clearInterval(tInt);
    }
    function vota(p, k) {
      if (fase !== 'voto' || !giocanti.some(q => q.id === p.id)) return;
      const b = brani.find(x => x.k === k);
      if (!b || b.di === p.id) return;
      const prima = !votiDi.has(p.id);
      votiDi.set(p.id, k);
      segnaFatto(p.id, 'Ha votato');
      if (prima) sfx.pop();
      controlli();
      // votano tutti quelli che possono (chi ha scelto ha almeno un brano altrui da votare)
      if (giocanti.every(q => votiDi.has(q.id) || !brani.some(x => x.di !== q.id))) setTimeout(() => { if (fase === 'voto') chiudiOra?.(); }, 900);
    }

    // ---------- 4. rivela ----------
    async function rivela() {
      fase = 'rivela';
      if (!brani.length) return;
      const conta = new Map(brani.map(b => [b.k, []]));
      for (const [pid, k] of votiDi) conta.get(k)?.push(pid);
      const ord = [...brani].sort((a, b) => conta.get(b.k).length - conta.get(a.k).length);
      const max = conta.get(ord[0].k).length;
      for (const b of brani) {
        const n = conta.get(b.k).length;
        if (n) ctx.addPoints(b.di, n);
        totVoti.set(b.di, (totVoti.get(b.di) || 0) + n);
        if (n && (!hit || n > hit.n)) hit = { id: b.di, n, t: b.t };
      }
      ctx.stage.innerHTML = `<div class="dj"><div class="dj-rivela">
        <div class="dj-catmini">${cat.e} ${esc(cat.t)}</div>
        <h1>${max ? '🏆 Ecco chi le ha scelte!' : '🤷 Nessun voto!'}</h1>
        <div class="dj-classifica ${ord.length > 4 ? 'fitta' : ''} ${ord.length > 6 ? 'due' : ''}">${ord.map((b, i) => { const p = P(b.di), v = conta.get(b.k); return `<div class="dj-rr ${max && v.length === max ? 'top' : ''}" style="animation-delay:${i * .25}s">
          <div class="dj-cover" style="${b.img ? `background-image:url('${esc(b.img)}')` : ''}">${b.img ? '' : '🎵'}</div>
          <div class="dj-info"><b>${esc(b.t)}</b><span>${esc(b.a)}</span></div>
          <div class="dj-chi-e">${p ? renderBust(p.avatar, { size: 64, emote: max && v.length === max ? 'esulta' : undefined }) : ''}<small>${esc(p?.name || '?')}</small></div>
          <div class="dj-votanti">${v.map(id => P(id) ? renderBust(P(id).avatar, { size: 34 }) : '').join('')}</div>
          <div class="dj-pt">${v.length ? '+' + v.length : '0'}</div></div>`; }).join('')}</div>
      </div></div>`;
      sfx.fanfare(); if (max) ctx.confetti({ count: 70 });
      for (const b of ord) if (max && conta.get(b.k).length === max) ctx.emote(b.di, 'esulta', 3000);
      for (const p of giocanti) {
        const mio = brani.find(b => b.di === p.id);
        const n = mio ? conta.get(mio.k).length : 0;
        ctx.phoneWait(p.id, mio
          ? { title: n ? `+${n} ${n === 1 ? 'punto' : 'punti'}! 🎉` : 'Nessun voto 😅', text: `"${mio.t}" ha preso ${voti(n)}`, emoji: n === max && n ? '🏆' : '🎧', mood: n ? 'felice' : 'triste' }
          : { title: 'Round finito', text: 'Al prossimo round scegli una canzone!', emoji: '🎧' });
      }
      controlli();
      if (round < nRound) await ctx.waitNext(); else await pausa(5000);
    }

    function fine() {
      fase = 'fine'; ferma(); clearInterval(tInt);
      const best = Math.max(0, ...totVoti.values());
      if (best) for (const [id, n] of totVoti) if (n === best) ctx.medaglia(id, { emoji: '🎧', nome: 'DJ della serata', desc: voti(n) });
      if (hit) ctx.medaglia(hit.id, { emoji: '💿', nome: 'Hit del round', desc: `"${hit.t}" · ${voti(hit.n)}` });
      ctx.setControls([]); ctx.setQuestion(null);
      ctx.end();
    }

    // ---------- iPad / capo ----------
    function controlli() {
      if (!vivo()) return;
      const c = [];
      if (fase === 'ricerca') {
        c.push({ id: 'chiudi', label: `Basta cercare (${scelte.size}/${giocanti.length})`, icon: '⏹️', style: 'lilla' }, { id: 'tempo+', label: '+30 secondi', icon: '⏱️', style: 'panna' });
        ctx.setQuestion({ titolo: `${cat.e} ${cat.t}`, elenco: giocanti.map(p => ({ t: `${p.name}: ${scelte.has(p.id) ? `${scelte.get(p.id).t} · ${scelte.get(p.id).a}` : 'sta cercando…'}`, ok: scelte.has(p.id) })) });
        ctx.setInfo(`Ricerca · ${scelte.size}/${giocanti.length}`);
      } else if (fase === 'ascolto') {
        c.push({ id: 'salta', label: idx + 1 < brani.length ? 'Prossimo brano' : 'Al voto!', icon: '⏭️', style: 'lilla' }, { id: 'ripeti', label: 'Ricomincia il brano', icon: '🔁', style: 'panna' });
        ctx.setQuestion({ titolo: `Brano ${idx + 1}/${brani.length}`, elenco: brani.map((b, i) => ({ t: `${b.t} → ${P(b.di)?.name || '?'}`, ok: i === idx })) });
        ctx.setInfo(`Ascolto ${idx + 1}/${brani.length}`);
      } else if (fase === 'voto') {
        c.push({ id: 'chiudi', label: `Chiudi il voto (${votiDi.size})`, icon: '🗳️', style: 'lilla' });
        ctx.setInfo(`Voto · ${votiDi.size}/${giocanti.length}`);
      } else if (fase === 'rivela') {
        ctx.setInfo(`Round ${round}/${nRound} finito`);
      }
      c.push({ id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' });
      ctx.setControls(c);
    }

    function azione(id) {
      if (fase === 'impostazioni') {
        if (id.startsWith('s:')) {
          const [, nome, v] = id.split(':'); const n = Number(v);
          if (nome === 'Round' && [3, 5, 8].includes(n)) nRound = n;
          if (nome === 'Tempo per cercare' && [60, 90, 120].includes(n)) secCerca = n;
          if (nome === 'Ascolto' && [15, 20, 30].includes(n)) secAscolto = n;
          sfx.click(); return impostazioni();
        }
        if (id === 'via' || id === 'next') {
          if (ctx.players().filter(conTel).length < 3) { sfx.wrong(); return; }
          return void partita();
        }
        if (id === 'end') return ctx.end({ podio: false });
        return;
      }
      if (id === 'chiudi' || id === 'salta' || id === 'next') return void chiudiOra?.();
      if (id === 'tempo+' && fase === 'ricerca') { tFine += 30000; sfx.pop(); return; }
      if (id === 'ripeti' && fase === 'ascolto' && brani[idx]) { suona(brani[idx].url, secAscolto); conto(secAscolto, '.dj-nulla', () => chiudiOra?.()); return; }
      if (id === 'end') { fermo = true; ferma(); clearInterval(tInt); chiudiOra?.(); ctx.setControls([]); ctx.setQuestion(null); ctx.end(); }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) {
        if (!d) return;
        if (d.a === 'scelta') scelta(p, d.b);
        else if (d.a === 'voto') vota(p, Number(d.k));
      },
      onPause(on) { if (audio) on ? audio.pause() : audio.play().catch(() => {}); },
      onPlayerJoin(p) { if (fase === 'impostazioni') impostazioni(); },
      destroy() { fermo = true; ferma(); clearInterval(tInt); chiudiOra?.(); },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phoneFine() { const T = window.__dj; T?.stop?.(); if (T) T.stop = null; },   // uscita dal gioco: ferma timer e anteprime

  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    const T = (window.__dj ||= {});
    T.stop?.(); T.stop = null;
    const pulizia = [];
    T.stop = () => pulizia.forEach(f => f());
    // anteprima sul telefono (piano, per scegliere)
    const ferma = () => { if (T.audio) { T.audio.pause(); T.audio = null; } root.querySelectorAll('.djp-r.suona').forEach(x => x.classList.remove('suona')); };
    pulizia.push(ferma);

    if (view === 'cerca') {
      const t0 = performance.now();
      root.innerHTML = `<div class="djp">
        <div class="djp-cat"><span>${d.cat.e}</span><b>${esc(d.cat.t)}</b><i class="djp-tm">${d.sec}</i></div>
        <form class="djp-form"><input type="search" placeholder="Titolo o cantante…" autocomplete="off" enterkeyhint="search" value="${esc(T.q || '')}"><button class="btn cielo">🔎</button></form>
        ${d.mia ? `<div class="djp-mia">✅ Hai mandato <b>${esc(d.mia.t)}</b><small>Puoi ancora cambiarla</small></div>` : ''}
        <div class="djp-lista">${T.ris?.length ? '' : '<p class="djp-vuoto">Cerca una canzone: senti 30 s di anteprima e mandala alla TV 🎶</p>'}</div>
      </div>`;
      const lista = root.querySelector('.djp-lista'), inp = root.querySelector('input');
      const disegna = ris => {
        T.ris = ris;
        if (!ris.length) { lista.innerHTML = '<p class="djp-vuoto">Nessun risultato 😕 prova con altre parole</p>'; return; }
        lista.innerHTML = ris.map((b, i) => `<div class="djp-r ${d.mia?.url === b.url ? 'mia' : ''}" data-i="${i}">
          <button class="djp-play" data-p="${i}" style="${b.img ? `background-image:url('${esc(b.img)}')` : ''}"><span>▶</span></button>
          <div class="djp-ti"><b>${esc(b.t)}</b><small>${esc(b.a)}</small></div>
          <button class="btn sm menta djp-manda" data-m="${i}">${d.mia?.url === b.url ? '✅' : 'Manda'}</button></div>`).join('');
        lista.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
          const r = b.closest('.djp-r'), on = r.classList.contains('suona');
          ferma(); if (on) return;
          T.audio = new Audio(T.ris[Number(b.dataset.p)].url); T.audio.volume = .6; T.audio.play().catch(() => {});
          T.audio.onended = ferma; r.classList.add('suona');
        });
        lista.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
          ferma(); const x = T.ris[Number(b.dataset.m)];
          api.send({ a: 'scelta', b: { t: x.t, a: x.a, img: x.img, url: x.url } });
          api.vibrate(40); api.sfx.pop();
          b.textContent = '…';
        });
      };
      if (T.ris?.length) disegna(T.ris);
      root.querySelector('form').onsubmit = async e => {
        e.preventDefault(); const q = inp.value.trim(); if (!q) return;
        T.q = q; inp.blur(); ferma();
        lista.innerHTML = '<p class="djp-vuoto">🔎 Cerco…</p>';
        try { disegna(await cercaBrani(q)); }
        catch (err) { lista.innerHTML = '<p class="djp-vuoto">😵 Ricerca non riuscita: controlla la connessione e riprova</p>'; }
      };
      const iv = setInterval(() => { const x = root.querySelector('.djp-tm'); if (x) x.textContent = Math.max(0, Math.ceil(d.sec - (performance.now() - t0) / 1000)); }, 500);
      pulizia.push(() => clearInterval(iv));
      if (!d.mia && !T.ris?.length) setTimeout(() => inp.focus(), 300);
    } else if (view === 'voto') {
      T.ris = null; T.q = '';
      root.innerHTML = `<div class="djp"><h1 class="djp-h">🗳️ Qual è la migliore?</h1>
        <div class="djp-lista">${d.brani.map(b => `<button class="djp-v ${b.k === d.mio ? 'mia' : ''}" data-k="${b.k}" ${b.k === d.mio ? 'disabled' : ''}>
          <span class="djp-cov" style="${b.img ? `background-image:url('${esc(b.img)}')` : ''}"></span>
          <span class="djp-ti"><b>${esc(b.t)}</b><small>${b.k === d.mio ? '⭐ la tua' : esc(b.a)}</small></span></button>`).join('')}</div>
        <p class="djp-nota"></p></div>`;
      root.querySelectorAll('.djp-v:not([disabled])').forEach(b => b.onclick = () => {
        root.querySelectorAll('.djp-v').forEach(x => x.classList.toggle('sel', x === b));
        api.send({ a: 'voto', k: Number(b.dataset.k) }); api.vibrate(30); api.sfx.pop();
        root.querySelector('.djp-nota').textContent = 'Voto mandato! Puoi ancora cambiarlo';
      });
    }
  },
};
