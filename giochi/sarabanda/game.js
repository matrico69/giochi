// ============================================================
//  SARABANDA 🎵 — indovina la canzone (basi karaoke, senza voce)
//  La musica parte dal Mac (player YouTube nascosto) e il titolo
//  arriva da solo sull'iPad del game master.
//  - Il GM sceglie le categorie (playlist YouTube in categorie.json).
//  - La base parte: chi preme per primo PRENOTA sul telefono la ferma
//    e risponde a voce. Il GM giudica: giusta (+1) o sbagliata
//    (quel giocatore resta bloccato e la musica riparte).
//  - Modalità: dall'inizio del brano, oppure da un punto a caso.
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- YouTube ----------
let ytPronto = null;
function caricaYT() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytPronto) ytPronto = new Promise(res => {
    const prima = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prima?.(); res(window.YT); };
    document.head.appendChild(Object.assign(document.createElement('script'), { src: 'https://www.youtube.com/iframe_api' }));
  });
  return ytPronto;
}

// "LUCIO BATTISTI - IL MIO CANTO LIBERO (KARAOKE STRUMENTALE) [base karaoke italiano]🎤" → { artista, titolo }
const PAROLE_VIA = /(karaoke|instrumental|strumental|base|testo|lyrics|version|versione|cori|\bhd\b|4k|fair use|official|ufficiale|audio|devocalizzat|sing king|ultrahd)/i;
export function pulisciTitolo(raw = '') {
  let t = raw.replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu, ' ');
  t = t.replace(/[(\[{][^)\]}]*[)\]}]/g, m => (PAROLE_VIA.test(m) ? ' ' : m));
  t = t.split(/\s[|│]\s/)[0];
  t = t.replace(/\s[-–—]\s*(karaoke|base|instrumental|strumentale|versione|sing king)\b.*$/i, '');
  t = t.replace(/\b(karaoke( version| strumentale| italiano| instrumental)?|instrumental|strumentale|base musicale|base karaoke|con testo|ultrahd|sanremo \d{4}|base \+ testo|base|testo)\b/gi, ' ');
  t = t.replace(/\s\+\s/g, ' ').replace(/\s{2,}/g, ' ').replace(/\s*[-–—|:+]\s*$/, '').trim();
  // le parti TUTTE MAIUSCOLE diventano "Con Le Iniziali"
  t = t.replace(/[^\s][^-–—]*[^\s]/g, seg => (/\p{Lu}{2}/u.test(seg) && seg === seg.toUpperCase().replace(/FEAT\./, 'FEAT.') || /^[\p{Lu}\s.,'&!?0-9]+ feat\. [\p{Lu}\s.,'&!?0-9]+$/u.test(seg))
    ? seg.toLowerCase().replace(/(^|[\s'(\-"])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bFeat\./, 'feat.') : seg);
  const [a, ...r] = t.split(/\s[-–—]\s/);
  return r.length ? { artista: a.trim(), titolo: r.join(' - ').trim(), completo: t } : { artista: '', titolo: t, completo: t };
}

export default {
  nome: 'Sarabanda',
  icona: '🎵',
  colore: '#B98BFF',
  descrizione: 'Parte la base: chi la riconosce per primo prenota dal telefono!',
  collegamento: true,
  minGiocatori: 1,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    document.body.classList.add('sb-on');
    const cfg = await ctx.loadJSON('categorie.json');
    const CAT = cfg.categorie;
    const DURATA = cfg.durata || 30;
    const PUNTI = cfg.punti ?? 1;
    const { esc, sfx, renderBust } = ctx;

    let scelte = new Set(CAT.slice(0, 1).map(c => c.id));
    let modo = 'inizio';                 // inizio | caso
    let fase = 'impostazioni';           // impostazioni | carico | pronto | ascolto | prenotato | rivela
    let player = null, ytPlayer = null;
    const ids = new Map();               // categoria -> [videoId]
    const usati = new Set();
    let n = 0, canzone = null;           // { cat, id, info }
    let prenota = null, bloccati = new Set(), ascoltati = 0, tInt = null, tOut = null, avvio = null;
    const stats = new Map();
    const st = pid => { if (!stats.has(pid)) stats.set(pid, { giuste: 0, sbagliate: 0, veloce: Infinity }); return stats.get(pid); };
    const conTel = p => p && !p.local && p.connected !== false;
    const catDi = id => CAT.find(c => c.id === id);

    // ---------- player nascosto (fuori dalla tela, così non si rifà ad ogni schermata) ----------
    const box = Object.assign(document.createElement('div'), { id: 'sb-yt-box' });
    box.innerHTML = '<div id="sb-yt"></div>';
    document.body.appendChild(box);
    const YT = await caricaYT();
    const statoCb = new Set();
    await new Promise(res => {
      ytPlayer = new YT.Player('sb-yt', {
        width: 320, height: 180,
        playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3, origin: location.origin },
        events: {
          onReady: res,
          onStateChange: e => statoCb.forEach(f => f(e.data)),
          onError: e => { console.warn('YouTube errore', e.data); if (['ascolto', 'carico-canzone'].includes(fase)) saltaCanzone(true); },
        },
      });
    });
    player = ytPlayer;
    // per controlli e prove dalla console
    window.__sarabanda = { player, ids, get canzone() { return canzone; }, get fase() { return fase; } };

    // id dei video di una playlist: la "metto in coda" e aspetto che l'elenco cambi
    async function leggiPlaylist(list) {
      const prima = JSON.stringify(player.getPlaylist() || []);
      player.cuePlaylist({ listType: 'playlist', list, index: 0 });
      const t0 = Date.now();
      while (Date.now() - t0 < 9000) {
        await new Promise(r => setTimeout(r, 250));
        const ora = player.getPlaylist() || [];
        if (ora.length && JSON.stringify(ora) !== prima) return ora;
      }
      return [];
    }

    // il browser a volte vuole un tocco vero sul Mac per far suonare: qualsiasi tocco o tasto va bene
    const sblocca = () => {
      if (fase === 'ascolto' && player?.getPlayerState?.() !== 1) { try { player.playVideo(); } catch (e) {} ctx.stage.querySelector('.sb-sblocca')?.remove(); }
    };
    addEventListener('pointerdown', sblocca, true);
    addEventListener('keydown', sblocca, true);

    function pulisci() { clearInterval(tInt); clearTimeout(tOut); clearTimeout(avvio); }

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function schermataImpostazioni() {
      pulisci(); fase = 'impostazioni';
      try { player.stopVideo(); } catch (e) {}
      ctx.setQuestion(null); ctx.markPlayers({});
      ctx.stage.innerHTML = `<div class="sb"><div class="sb-setup">
        <h1 class="sb-title">🎵 Sarabanda</h1>
        <p class="sb-sub">Scegli le categorie (anche più di una) e come parte la canzone</p>
        <div class="sb-cats">${CAT.map(c => `<button class="sb-cat ${scelte.has(c.id) ? 'on' : ''}" data-c="${c.id}"><span class="e">${c.emoji}</span><b>${esc(c.nome)}</b></button>`).join('')}</div>
        <div class="sb-row">
          <button class="sb-modo ${modo === 'inizio' ? 'on' : ''}" data-m="inizio">⏮️ Dall'inizio</button>
          <button class="sb-modo ${modo === 'caso' ? 'on' : ''}" data-m="caso">🎲 Da un punto a caso</button>
          <button class="btn big menta" data-a="via">▶ Si gioca</button>
        </div>
      </div></div>`;
      ctx.stage.querySelectorAll('[data-c]').forEach(b => b.onclick = () => azione('c:' + b.dataset.c));
      ctx.stage.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      ctx.stage.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(`Categorie: ${[...scelte].map(id => catDi(id)?.nome).join(', ')} · ${modo === 'inizio' ? 'dall\'inizio' : 'punto a caso'}`);
      ctx.setControls([
        ...CAT.map(c => ({ id: 'c:' + c.id, label: c.nome, icon: scelte.has(c.id) ? '✅' : c.emoji, style: scelte.has(c.id) ? 'menta' : 'panna' })),
        { id: 'c:*', label: scelte.size === CAT.length ? 'Solo la prima' : 'Tutte mischiate', icon: '🔀', style: 'cielo' },
        { id: 'm:inizio', label: 'Dall\'inizio', icon: modo === 'inizio' ? '✅' : '⏮️', style: modo === 'inizio' ? 'menta' : 'panna' },
        { id: 'm:caso', label: 'Da un punto a caso', icon: modo === 'caso' ? '✅' : '🎲', style: modo === 'caso' ? 'menta' : 'panna' },
        { id: 'via', label: 'Si gioca!', icon: '▶️', style: 'lilla' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: 'Sarabanda', text: 'Il game master sceglie le categorie… 🎶', emoji: '🎵' });
    }

    async function preparaCanzoni() {
      fase = 'carico';
      ctx.setControls([]);
      ctx.stage.innerHTML = `<div class="sb"><div class="sb-carico"><div class="sb-disco small"></div><h2>Preparo le canzoni…</h2><p></p></div></div>`;
      const p = ctx.stage.querySelector('.sb-carico p');
      for (const id of scelte) {
        if (ids.has(id) && ids.get(id).length) continue;
        const c = catDi(id); if (p) p.textContent = `${c.emoji} ${c.nome}`;
        ids.set(id, await leggiPlaylist(c.playlist));
        if (!ctx.alive) return;
      }
      const tot = [...scelte].reduce((s, id) => s + (ids.get(id)?.length || 0), 0);
      if (!tot) { ctx.toast('⚠️ Non riesco a caricare le playlist: controlla internet'); return schermataImpostazioni(); }
      prossima();
    }

    // ======================================================
    //  UNA CANZONE
    // ======================================================
    function pesca() {
      const cats = shuffle([...scelte].filter(id => ids.get(id)?.some(v => !usati.has(v))));
      if (!cats.length) { usati.clear(); return pesca(); }
      const cat = cats[0], libere = ids.get(cat).filter(v => !usati.has(v));
      const id = libere[Math.floor(Math.random() * libere.length)];
      usati.add(id);
      return { cat, id, info: null };
    }

    function prossima() {
      pulisci();
      fase = 'pronto'; n++; prenota = null; bloccati = new Set(); ascoltati = 0;
      canzone = pesca();
      const c = catDi(canzone.cat);
      ctx.stage.innerHTML = `<div class="sb sb-gioco">
        <div class="sb-top"><span class="sb-pill">Canzone ${n}</span><span class="sb-pill cat">${c.emoji} ${esc(c.nome)}</span></div>
        <div class="sb-centro">
          <div class="sb-disco"><i></i></div>
          <div class="sb-eq">${Array.from({ length: 14 }, (_, i) => `<i style="animation-delay:${(-i * .13).toFixed(2)}s"></i>`).join('')}</div>
          <div class="sb-stato">Pronti? 🎧</div>
          <div class="sb-bar"><i></i></div>
        </div>
        <div class="sb-giu"></div>
      </div>`;
      disegnaGiu();
      ctx.setInfo(`Canzone ${n} · ${c.nome} · premi Via`);
      ctx.setQuestion({ titolo: `🎵 Canzone ${n} · ${c.emoji} ${c.nome}`, testo: 'Il titolo arriva appena parte la musica', nota: 'Premi “Via” per farla partire' });
      ctx.setControls([
        { id: 'via-canzone', label: 'Via la musica!', icon: '▶️', style: 'menta' },
        { id: 'salta', label: 'Cambia canzone', icon: '🔄', style: 'panna' },
        { id: 'impostazioni', label: 'Categorie', icon: '⚙️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, { title: `Canzone ${n}`, text: `${c.emoji} ${c.nome} · tieniti pronto a prenotare!`, emoji: '🎧' });
    }

    function parti() {
      if (fase !== 'pronto') return;
      fase = 'ascolto';
      const start = 0;
      player.loadVideoById({ videoId: canzone.id, startSeconds: start });
      try { player.unMute(); player.setVolume(100); } catch (e) {}
      let primo = true;
      const cb = s => {
        if (s !== YT.PlayerState.PLAYING || !primo) return;
        primo = false; statoCb.delete(cb);
        const d = player.getVideoData?.() || {};
        canzone.info = { ...pulisciTitolo(d.title || ''), raw: d.title || '' };
        if (modo === 'caso') { const dur = player.getDuration() || 180; player.seekTo(Math.round(dur * (.2 + Math.random() * .4)), true); }
        infoGM();
      };
      statoCb.add(cb);
      ctx.stage.querySelector('.sb-gioco')?.classList.add('suona');
      stato('Chi la riconosce? 🔔');
      sfx.whoosh();
      for (const p of ctx.players()) if (conTel(p)) ctx.sendTo(p.id, 'prenota', { n, bloccato: false });
      controlliAscolto();
      // se il browser blocca l'audio, chiedo un tocco sul Mac
      avvio = setTimeout(() => {
        if (fase === 'ascolto' && player.getPlayerState() !== YT.PlayerState.PLAYING) {
          const g = ctx.stage.querySelector('.sb-gioco');
          if (g && !g.querySelector('.sb-sblocca')) {
            g.insertAdjacentHTML('beforeend', '<button class="sb-sblocca">🔊 Tocca lo schermo (o premi spazio) per far partire la musica</button>');
            g.querySelector('.sb-sblocca').onclick = e => { e.currentTarget.remove(); player.playVideo(); };
            ctx.setInfo('⚠️ Il Mac ha bloccato l\'audio: tocca lo schermo del Mac una volta');
          }
        }
      }, 3000);
      clearInterval(tInt);
      tInt = setInterval(() => {
        if (!ctx.alive) return pulisci();
        if (fase !== 'ascolto' || ctx.paused || player.getPlayerState() !== YT.PlayerState.PLAYING) return;
        ascoltati += .1;
        const b = ctx.stage.querySelector('.sb-bar i'); if (b) b.style.width = Math.min(100, ascoltati / DURATA * 100) + '%';
        if (ascoltati >= DURATA) rivela(null);
      }, 100);
    }

    function infoGM() {
      const c = catDi(canzone.cat), i = canzone.info || {};
      ctx.setQuestion({
        titolo: `🎵 Canzone ${n} · ${c.emoji} ${c.nome}`,
        testo: i.titolo ? `${i.titolo}${i.artista ? ' — ' + i.artista : ''}` : '…',
        nota: i.raw ? `Su YouTube: ${i.raw}` : '',
      });
    }
    function controlliAscolto() {
      ctx.setControls([
        { id: 'pausa', label: player?.getPlayerState?.() === 2 ? 'Riprendi la musica' : 'Ferma la musica', icon: '⏯️', style: 'cielo' },
        { id: 'avanti10', label: '+10 secondi nel brano', icon: '⏩', style: 'panna' },
        { id: 'rivela', label: 'Nessuno: rivela', icon: '👁️', style: 'panna' },
        { id: 'salta', label: 'Salta (canzone che non va)', icon: '⏭️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      ctx.setInfo(`Canzone ${n} · in ascolto${bloccati.size ? ` · bloccati: ${[...bloccati].map(id => ctx.player(id)?.name).join(', ')}` : ''}`);
    }
    function stato(t) { const s = ctx.stage.querySelector('.sb-stato'); if (s) s.textContent = t; }

    function disegnaGiu() {
      const g = ctx.stage.querySelector('.sb-giu');
      if (!g) return;
      const tel = ctx.players().filter(conTel);
      g.innerHTML = tel.map(p => `<span class="sb-p ${bloccati.has(p.id) ? 'off' : ''}">${renderBust(p.avatar, { size: 54 })}${bloccati.has(p.id) ? '<i>🔒</i>' : ''}</span>`).join('');
    }

    // ---------- prenotazione ----------
    function prenotazione(p) {
      if (fase !== 'ascolto' || bloccati.has(p.id) || !conTel(p)) return;
      fase = 'prenotato'; prenota = p;
      try { player.pauseVideo(); } catch (e) {}
      sfx.bip ? sfx.bip() : sfx.buzz();
      const s = st(p.id); s.veloce = Math.min(s.veloce, ascoltati);
      ctx.emote(p.id, 'sorpreso', 2500);
      const g = ctx.stage.querySelector('.sb-gioco');
      g?.classList.remove('suona');
      g?.insertAdjacentHTML('beforeend', `<div class="sb-pren"><div class="av">${renderBust(p.avatar, { size: 190, emote: 'sorpreso' })}</div><h2>${esc(p.name)}</h2><p>ha prenotato! 🔔 Che canzone è?</p></div>`);
      ctx.sendTo(p.id, 'rispondi', {});
      for (const x of ctx.players()) if (conTel(x) && x.id !== p.id) ctx.phoneWait(x.id, { title: `${p.name} ha prenotato!`, text: 'Vediamo se ci prende… 👀', emoji: '🔔' });
      ctx.setInfo(`🔔 ${p.name} ha prenotato`);
      ctx.setControls([
        { id: 'giusta', label: `Giusta! +${PUNTI} a ${p.name}`, icon: '✅', style: 'menta' },
        { id: 'sbagliata', label: 'Sbagliata (riparte la musica)', icon: '❌', style: 'corallo' },
      ]);
    }
    function giudica(ok) {
      if (fase !== 'prenotato' || !prenota) return;
      const p = prenota;
      ctx.stage.querySelector('.sb-pren')?.remove();
      if (ok) {
        ctx.addPoints(p.id, PUNTI); st(p.id).giuste++;
        return rivela(p);
      }
      st(p.id).sbagliate++;
      sfx.wrong(); ctx.emote(p.id, 'triste', 2000);
      bloccati.add(p.id); prenota = null;
      disegnaGiu();
      ctx.sendTo(p.id, 'bloccato', {});
      const liberi = ctx.players().filter(x => conTel(x) && !bloccati.has(x.id));
      if (!liberi.length) return rivela(null);
      fase = 'ascolto';
      for (const x of liberi) ctx.sendTo(x.id, 'prenota', { n, bloccato: false });
      stato(`❌ No! Si riparte… 🔔`);
      ctx.stage.querySelector('.sb-gioco')?.classList.add('suona');
      try { player.playVideo(); } catch (e) {}
      controlliAscolto();
    }

    function rivela(vince) {
      if (!['ascolto', 'prenotato'].includes(fase)) return;
      pulisci();
      fase = 'rivela';
      const i = canzone.info || { titolo: '???', artista: '' };
      const g = ctx.stage.querySelector('.sb-gioco');
      g?.classList.add('suona');
      ctx.stage.querySelector('.sb-pren')?.remove();
      try { if (player.getPlayerState() !== YT.PlayerState.PLAYING) player.playVideo(); } catch (e) {}
      g?.insertAdjacentHTML('beforeend', `<div class="sb-riv card ${vince ? 'ok' : ''}">
        <span class="tag">${vince ? '✅ Indovinata!' : '😶 Nessuno l\'ha presa'}</span>
        <h1>${esc(i.titolo || '???')}</h1>${i.artista ? `<h2>${esc(i.artista)}</h2>` : ''}
        ${vince ? `<div class="chi">${renderBust(vince.avatar, { size: 64, emote: 'esulta' })}<b>${esc(vince.name)}</b><span>+${PUNTI}</span></div>` : ''}
      </div>`);
      if (vince) { sfx.correct(); ctx.emote(vince.id, 'esulta', 3000); ctx.confetti({ count: 80 }); } else sfx.wrong();
      for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, p.id === vince?.id
        ? { title: `Giusta! +${PUNTI}`, text: `${i.titolo}${i.artista ? ' — ' + i.artista : ''}`, emoji: '🎉', mood: 'felice' }
        : { title: i.titolo || 'Era…', text: i.artista || '', emoji: '🎵' });
      ctx.setInfo(`Era: ${i.titolo}${i.artista ? ' — ' + i.artista : ''}`);
      ctx.setControls([
        { id: 'prossima', label: 'Prossima canzone', icon: '▶️', style: 'menta' },
        { id: 'impostazioni', label: 'Categorie', icon: '⚙️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      // la canzone va avanti ancora un po' e sfuma
      tOut = setTimeout(() => sfuma(), 7000);
    }
    function sfuma() {
      let v = 100;
      const t = setInterval(() => { v -= 10; try { player.setVolume(Math.max(0, v)); } catch (e) {} if (v <= 0) { clearInterval(t); try { player.pauseVideo(); player.setVolume(100); } catch (e) {} } }, 120);
    }
    function saltaCanzone(errore) {
      pulisci();
      try { player.stopVideo(); } catch (e) {}
      if (errore) ctx.toast('⏭️ Questa canzone non si può riprodurre: passo alla prossima');
      n--; prossima();
      if (errore) parti();
    }

    function fine() {
      pulisci();
      try { player.stopVideo(); } catch (e) {}
      fase = 'fine';
      const list = ctx.players().map(p => ({ p, s: st(p.id) }));
      const v = list.filter(x => x.s.veloce < Infinity).sort((a, b) => a.s.veloce - b.s.veloce)[0];
      if (v) ctx.medaglia(v.p.id, { emoji: '⚡', nome: 'Orecchio bionico', desc: `${v.s.veloce.toFixed(1)}s` });
      const best = Math.max(0, ...list.map(x => x.s.giuste));
      if (best) list.filter(x => x.s.giuste === best).forEach(x => ctx.medaglia(x.p.id, { emoji: '🎧', nome: 'Juke-box umano', desc: `${x.s.giuste} canzoni` }));
      list.filter(x => x.s.sbagliate >= 3).forEach(x => ctx.medaglia(x.p.id, { emoji: '🙉', nome: 'Stonato', desc: `${x.s.sbagliate} sbagliate` }));
      ctx.setControls([]); ctx.setQuestion(null);
      ctx.end();
    }

    // ======================================================
    //  AZIONI
    // ======================================================
    function azione(id) {
      if (id.startsWith('c:') && fase === 'impostazioni') {
        const c = id.slice(2);
        if (c === '*') scelte = scelte.size === CAT.length ? new Set([CAT[0].id]) : new Set(CAT.map(x => x.id));
        else if (scelte.has(c)) { if (scelte.size > 1) scelte.delete(c); }
        else scelte.add(c);
        sfx.click(); return schermataImpostazioni();
      }
      if (id.startsWith('m:') && fase === 'impostazioni') { modo = id.slice(2); sfx.click(); return schermataImpostazioni(); }
      switch (id) {
        case 'via': if (fase === 'impostazioni') preparaCanzoni(); break;
        case 'via-canzone': parti(); break;
        case 'prossima': if (fase === 'rivela') prossima(); break;
        case 'salta': if (['pronto', 'ascolto'].includes(fase)) saltaCanzone(false); break;
        case 'pausa':
          if (fase === 'ascolto') { const s = player.getPlayerState(); if (s === YT.PlayerState.PLAYING) player.pauseVideo(); else player.playVideo(); setTimeout(controlliAscolto, 300); }
          break;
        case 'avanti10': if (fase === 'ascolto') player.seekTo((player.getCurrentTime() || 0) + 10, true); break;
        case 'rivela': rivela(null); break;
        case 'giusta': giudica(true); break;
        case 'sbagliata': giudica(false); break;
        case 'impostazioni': if (['pronto', 'rivela'].includes(fase)) schermataImpostazioni(); break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
        case 'next':
          if (fase === 'impostazioni') azione('via');
          else if (fase === 'pronto') parti();
          else if (fase === 'rivela') prossima();
          break;
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onInput(p, d) { if (d?.a === 'prenota' && d.n === n) prenotazione(p); },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (k === 'g') azione('giusta');
        else if (k === 'x') azione('sbagliata');
        else if (k === 'r') azione('rivela');
      },
      onPause(v) {
        if (fase !== 'ascolto') return;
        try { v ? player.pauseVideo() : player.playVideo(); } catch (e) {}
      },
      onPlayerJoin(p) { if (fase === 'ascolto' && conTel(p)) { ctx.sendTo(p.id, 'prenota', { n, bloccato: bloccati.has(p.id) }); disegnaGiu(); } },
      destroy() {
        pulisci();
        try { player.destroy(); } catch (e) {}
        box.remove();
        delete window.__sarabanda;
        removeEventListener('pointerdown', sblocca, true);
        removeEventListener('keydown', sblocca, true);
        document.body.classList.remove('sb-on');
      },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, data, api) {
    css();
    const root = api.root;
    if (view === 'prenota') {
      root.innerHTML = `<div class="sbp">
        <p class="sbp-top">Canzone ${data.n} · la riconosci?</p>
        <button class="sbp-btn" id="sbp-b"><span>🔔</span>PRENOTA</button>
        <p class="sbp-hint">Premi e rispondi a voce!</p>
      </div>`;
      const b = root.querySelector('#sbp-b');
      b.onclick = () => { b.disabled = true; b.classList.add('premuto'); api.vibrate(80); api.send({ a: 'prenota', n: data.n }); };
    } else if (view === 'rispondi') {
      api.vibrate([150, 60, 150]);
      root.innerHTML = `<div class="sbp sbp-msg"><div class="big">🎤</div><h1>Tocca a te!</h1><p>Dì titolo (e cantante) a voce alta!</p></div>`;
    } else if (view === 'bloccato') {
      api.vibrate(250);
      root.innerHTML = `<div class="sbp sbp-msg"><div class="big">🔒</div><h1>Sbagliata!</h1><p>Per questa canzone sei fuori.<br>Alla prossima! 🍀</p></div>`;
    }
  },
};
