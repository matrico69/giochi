import { eimg } from '../../js/emoji.js';
// ============================================================
//  SARABANDA 🎵 — indovina la canzone (canzoni originali da playlist YouTube)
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
const PAROLE_VIA = /(karaoke|instrumental|strumental|base|testo|lyric|version|versione|cori|\bhd\b|4k|fair use|official|ufficiale|audio|video|clip|visualizer|remaster|live|explicit|prod\.|devocalizzat|sing king|ultrahd)/i;
export function pulisciTitolo(raw = '') {
  let t = raw.replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu, ' ');
  t = t.replace(/[(\[{][^)\]}]*[)\]}]/g, m => (PAROLE_VIA.test(m) ? ' ' : m));
  t = t.split(/\s[|│]\s/)[0];
  t = t.replace(/\s[-–—]\s*(karaoke|base|instrumental|strumentale|versione|sing king)\b.*$/i, '');
  t = t.replace(/\b(karaoke( version| strumentale| italiano| instrumental)?|instrumental|strumentale|base musicale|base karaoke|con testo|ultrahd|sanremo \d{4}|base \+ testo|base|testo)\b/gi, ' ');
  t = t.replace(/[(\[{]\s*[)\]}]/g, ' ');   // parentesi rimaste vuote ('[Sanremo 2021]' → '[ ]')
  t = t.replace(/\s\+\s/g, ' ').replace(/\s{2,}/g, ' ').replace(/\s*[-–—|:+]\s*$/, '').trim();
  // le parti TUTTE MAIUSCOLE diventano "Con Le Iniziali"
  t = t.replace(/[^\s][^-–—]*[^\s]/g, seg => (/\p{Lu}{2}/u.test(seg) && seg === seg.toUpperCase().replace(/FEAT\./, 'FEAT.') || /^[\p{Lu}\s.,'&!?0-9]+ feat\. [\p{Lu}\s.,'&!?0-9]+$/u.test(seg))
    ? seg.toLowerCase().replace(/(^|[\s'(\-"])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bFeat\./, 'feat.') : seg);
  const [a, ...r] = t.split(/\s[-–—]\s/);
  return r.length ? { artista: a.trim(), titolo: r.join(' - ').trim(), completo: t } : { artista: '', titolo: t, completo: t };
}

// ---------- titolo e artista GIUSTI (segnalazione di Marco 14/12: 'l'artista dato come titolo, il titolo con dentro
// altro, l'artista che manca') ----------
// 1) oEmbed di YouTube: titolo del video + nome del canale (riserva noembed)
// 2) indovina(): 'A - B' guardando il canale (se il canale è l'artista, l'altra metà è il titolo; canali '- Topic'/VEVO = artista)
// 3) iTunes (JSONP, niente CORS): cerca la canzone e la accetta SOLO se titolo e artista di iTunes si ritrovano nel
//    titolo del video → titolo e artista puliti, senza feat./remaster/live. Risultati sicuri salvati sulla TV.
function jsonp(url) {
  return new Promise((ok, ko) => {
    const nome = '__sb' + Math.random().toString(36).slice(2);
    const s = document.createElement('script');
    const fine = () => { delete window[nome]; s.remove(); clearTimeout(t); };
    const t = setTimeout(() => { fine(); ko(new Error('tempo scaduto')); }, 7000);
    window[nome] = d => { fine(); ok(d); };
    s.onerror = () => { fine(); ko(new Error('rete')); };
    s.src = url + '&callback=' + nome;
    document.head.appendChild(s);
  });
}
const pulisciNome = a => String(a || '').replace(/\s*[-–]\s*topic$/i, '').replace(/vevo$/i, '').replace(/\b(official|ufficiale|channel|canale)\b/gi, '').replace(/\s{2,}/g, ' ').trim();
const ARTISTA_CANALE = a => /\s[-–]\s*topic$|vevo$/i.test(a || '');
export function pulisciTraccia(t = '') {
  return String(t).replace(/\s*[(\[](feat|ft|with|con|from|dal film|remaster|remastered|live|radio edit|single|versione|version|mono|stereo|explicit|deluxe)[^)\]]*[)\]]/gi, '')
    .replace(/\s[-–]\s.*(remaster|live|version|versione|edit|mix|mono|stereo).*$/i, '')
    .replace(/\s(feat|ft)\.?\s.*$/i, '').replace(/\s{2,}/g, ' ').trim();
}
export function indovina(raw, autore) {
  const p = pulisciTitolo(raw), au = pulisciNome(autore);
  const n = x => normale(x).replace(/\s/g, '');
  if (p.artista) {
    // "Titolo - Artista" (al contrario): il canale dice chi è l'artista
    if (au && simile(n(p.titolo), n(au)) > .75 && simile(n(p.artista), n(au)) < .6) return { artista: p.titolo, titolo: pulisciTraccia(p.artista), completo: p.completo };
    return { ...p, titolo: pulisciTraccia(p.titolo) };
  }
  if (ARTISTA_CANALE(autore) && au) return { ...p, artista: au, titolo: pulisciTraccia(p.titolo) };
  return { ...p, titolo: pulisciTraccia(p.titolo) };
}
const CACHE_INFO = 'caciara-sb-info';
const cacheInfo = (() => { try { return JSON.parse(localStorage.getItem(CACHE_INFO) || '{}'); } catch (e) { return {}; } })();
function salvaInfo(id, i) {
  cacheInfo[id] = { titolo: i.titolo, artista: i.artista };
  const k = Object.keys(cacheInfo); if (k.length > 3000) for (const x of k.slice(0, k.length - 3000)) delete cacheInfo[x];
  try { localStorage.setItem(CACHE_INFO, JSON.stringify(cacheInfo)); } catch (e) {}
}
// la canzone di iTunes che si ritrova davvero nel titolo del video (e nel canale)
async function confermaItunes(base, raw, autore) {
  const dentro = parole(raw + ' ' + pulisciNome(autore));
  const trovata = ws => ws.length ? ws.filter(w => dentro.some(x => x === w || (w.length >= 4 && simile(x, w) >= .8))).length / ws.length : 0;
  let meglio = null;
  for (const q of [[base.artista, base.titolo].filter(Boolean).join(' '), base.completo].filter((x, k, a) => x && a.indexOf(x) === k)) {
    let d; try { d = await jsonp(`https://itunes.apple.com/search?term=${encodeURIComponent(q.slice(0, 120))}&media=music&entity=song&limit=15&country=IT`); } catch (e) { continue; }
    for (const r of d?.results || []) {
      const tit = pulisciTraccia(r.trackName), art = String(r.artistName || '').split(/\s*(,|&| e | x | feat\.? )\s*/i)[0];
      const st = trovata(parole(tit)), sa = trovata(parole(art));
      if (st < .8 || sa < .5) continue;
      const punti = st * .6 + sa * .4 + (parole(tit).length > 1 ? .05 : 0);
      if (!meglio || punti > meglio.punti) meglio = { punti, titolo: tit, artista: r.artistName };
    }
    if (meglio) break;
  }
  return meglio;
}
const titoli = new Map();
// → Promise<{titolo, artista, raw, sicuro}|null>; `riserva` = {title, author} dal player se oEmbed non risponde
export function infoDi(id, riserva) {
  if (cacheInfo[id]) return Promise.resolve({ ...cacheInfo[id], raw: '', sicuro: true });
  if (titoli.has(id)) return titoli.get(id);
  const url = encodeURIComponent('https://www.youtube.com/watch?v=' + id);
  const prova = async u => {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000);
    try { const r = await fetch(u, { signal: ctrl.signal }); if (!r.ok) return null; const j = await r.json(); return j?.title ? j : null; }
    catch (e) { return null; } finally { clearTimeout(t); }
  };
  const p = (async () => {
    const o = (await prova(`https://www.youtube.com/oembed?url=${url}&format=json`)) || (await prova(`https://noembed.com/embed?url=${url}`))
      || (riserva?.title ? { title: riserva.title, author_name: riserva.author } : null);
    if (!o) return null;
    const base = indovina(o.title, o.author_name);
    const it = await confermaItunes(base, o.title, o.author_name).catch(() => null);
    if (it) { const i = { titolo: it.titolo, artista: it.artista, raw: o.title, sicuro: true }; salvaInfo(id, i); return i; }
    return { titolo: base.titolo, artista: base.artista, raw: o.title, sicuro: false };
  })();
  titoli.set(id, p);
  p.then(i => { if (!i) titoli.delete(id); });
  return p;
}

// ---------- senza game master: la TV controlla da sola la risposta scritta ----------
const VUOTE = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'una', 'uno', 'di', 'a', 'e', 'the', 'an', 'of', 'and', 'feat', 'ft']);
const normale = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\b(feat|ft)\.?\b.*$/, ' ')
  .replace(/[^a-z0-9]+/g, ' ').trim();
const parole = t => normale(t).split(' ').filter(w => w && !VUOTE.has(w));
function distanza(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prima = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const ora = [i];
    for (let j = 1; j <= n; j++) ora[j] = Math.min(prima[j] + 1, ora[j - 1] + 1, prima[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prima = ora;
  }
  return prima[n];
}
const simile = (a, b) => { const d = distanza(a, b); return 1 - d / Math.max(a.length, b.length, 1); };
// 0..1: quanto la risposta assomiglia al titolo (si perdonano errori di battitura, articoli, maiuscole e accenti)
export function voto(risposta, titolo) {
  const r = parole(risposta), t = parole(titolo);
  if (!r.length || !t.length) return 0;
  // ogni parola del titolo trovata (anche con un errorino) nella risposta
  const trovate = t.filter(w => r.some(x => x === w || (w.length >= 4 && simile(x, w) >= .75))).length / t.length;
  // tutta la frase, senza spazi
  const intera = simile(r.join(''), t.join(''));
  // risposte lunghissime con dentro anche il titolo: va bene lo stesso, ma non si vince scrivendo un romanzo
  const troppe = r.length > t.length * 2 + 3 ? .15 : 0;
  return Math.max(0, Math.max(trovate, intera) - troppe);
}

export default {
  nome: 'Sarabanda',
  icona: '🎵',
  colore: '#B98BFF',
  descrizione: 'Parte la canzone: chi la riconosce per primo prenota dal telefono!',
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
    const { esc, sfx, renderBust, renderAvatar } = ctx;

    let scelte = new Set(CAT.slice(0, 1).map(c => c.id));
    let modo = 'inizio';                 // inizio | caso
    let gioco = 'tutti';                 // tutti (prenota dal telefono) | sfida (1 contro 1)
    // 🔁 impostazioni ricordate per la rivincita
    ({ modo = modo, gioco = gioco } = ctx.ricordo || {});
    if (Array.isArray(ctx.ricordo?.scelte)) scelte = new Set(ctx.ricordo.scelte.filter(id => CAT.some(c => c.id === id)));
    if (!scelte.size) scelte = new Set([CAT[0].id]);   // categorie tolte (es. le vecchie basi karaoke)
    ctx.ricorda(() => ({ modo, gioco, scelte: [...scelte] }));
    let sfidanti = [];
    let fase = 'impostazioni';           // impostazioni | carico | pronto | ascolto | prenotato | rivela
    let player = null, ytPlayer = null;
    const ids = new Map();               // categoria -> [videoId]
    const usati = new Set();
    let n = 0, canzone = null;           // { cat, id, info }
    let prenota = null, bloccati = new Set(), ascoltati = 0, tInt = null, tOut = null, avvio = null;
    let tRisp = null, dubbio = null;     // senza GM: tempo per scrivere la risposta, voto degli altri nei casi incerti
    const SCRIVI = 20, VOTO = 12;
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
    window.__sarabanda = { player, ids, get canzone() { return canzone; }, get fase() { return fase; }, get sf() { return sf; } };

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

    function pulisci() { clearInterval(tInt); clearTimeout(tOut); clearTimeout(avvio); clearInterval(tRisp); }

    // ======================================================
    //  IMPOSTAZIONI
    // ======================================================
    function schermataImpostazioni() {
      pulisci(); fase = 'impostazioni';
      try { player.stopVideo(); } catch (e) {}
      ctx.setQuestion(null); ctx.markPlayers({});
      ctx.stage.innerHTML = `<div class="sbg"><div class="sb-setup">
        <h1 class="sb-title">🎵 Sarabanda</h1>
        <div class="sb-row">
          <button class="sb-modo big ${gioco === 'tutti' ? 'on' : ''}" data-g="tutti"><span>${eimg('🔔', 'inl')}Tutti contro tutti</span> <small>chi prenota per primo dal telefono</small></button>
          <button class="sb-modo big ${gioco === 'sfida' ? 'on' : ''}" data-g="sfida"><span>${eimg('⚔️', 'inl')}1 contro 1</span> <small>8 canzoni a testa, 90 secondi</small></button>
        </div>
        <p class="sb-sub">Categorie (anche più di una) e come parte la canzone</p>
        <div class="sb-cats">${CAT.map(c => `<button class="sb-cat ${scelte.has(c.id) ? 'on' : ''}" data-c="${c.id}"><span class="e">${eimg(c.emoji)}</span><b>${esc(c.nome)}</b></button>`).join('')}</div>
        <div class="sb-row">
          <button class="sb-modo ${modo === 'inizio' ? 'on' : ''}" data-m="inizio">${eimg('⏮️', 'inl')}Dall'inizio</button>
          <button class="sb-modo ${modo === 'caso' ? 'on' : ''}" data-m="caso">${eimg('🎲', 'inl')}Da un punto a caso</button>
          <button class="btn big menta" data-a="via">▶ Si gioca</button>
        </div>
      </div></div>`;
      ctx.stage.querySelectorAll('[data-c]').forEach(b => b.onclick = () => azione('c:' + b.dataset.c));
      ctx.stage.querySelectorAll('[data-m]').forEach(b => b.onclick = () => azione('m:' + b.dataset.m));
      ctx.stage.querySelectorAll('[data-g]').forEach(b => b.onclick = () => azione('g:' + b.dataset.g));
      ctx.stage.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo(`Categorie: ${[...scelte].map(id => catDi(id)?.nome).join(', ')} · ${modo === 'inizio' ? 'dall\'inizio' : 'punto a caso'}`);
      ctx.setControls([
        { id: 'g:tutti', label: 'Tutti contro tutti', icon: gioco === 'tutti' ? '✅' : '🔔', style: gioco === 'tutti' ? 'lilla' : 'panna' },
        { id: 'g:sfida', label: '1 contro 1', icon: gioco === 'sfida' ? '✅' : '⚔️', style: gioco === 'sfida' ? 'lilla' : 'panna' },
        ...CAT.map(c => ({ id: 'c:' + c.id, label: c.nome, icon: scelte.has(c.id) ? '✅' : c.emoji, style: scelte.has(c.id) ? 'menta' : 'panna' })),
        { id: 'c:*', label: scelte.size === CAT.length ? 'Solo la prima' : 'Tutte mischiate', icon: '🔀', style: 'cielo' },
        { id: 'm:inizio', label: 'Dall\'inizio', icon: modo === 'inizio' ? '✅' : '⏮️', style: modo === 'inizio' ? 'menta' : 'panna' },
        { id: 'm:caso', label: 'Da un punto a caso', icon: modo === 'caso' ? '✅' : '🎲', style: modo === 'caso' ? 'menta' : 'panna' },
        { id: 'via', label: gioco === 'sfida' ? 'Avanti: chi si sfida?' : 'Si gioca!', icon: '▶️', style: 'menta' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      ctx.phoneWait(null, { title: 'Sarabanda', text: 'Il game master sceglie le categorie… 🎶', emoji: '🎵' });
    }

    async function preparaCanzoni() {
      fase = 'carico';
      ctx.setControls([]);
      ctx.stage.innerHTML = `<div class="sbg"><div class="sb-carico"><div class="sb-disco small"></div><h2>Preparo le canzoni…</h2><p></p></div></div>`;
      const p = ctx.stage.querySelector('.sb-carico p');
      for (const id of scelte) {
        if (ids.has(id) && ids.get(id).length) continue;
        const c = catDi(id); if (p) p.textContent = `${c.emoji} ${c.nome}`;
        ids.set(id, await leggiPlaylist(c.playlist));
        if (!ctx.alive) return;
      }
      const tot = [...scelte].reduce((s, id) => s + (ids.get(id)?.length || 0), 0);
      if (!tot) { ctx.toast('⚠️ Non riesco a caricare le playlist: controlla internet'); return schermataImpostazioni(); }
      if (gioco === 'sfida') iniziaSfida(); else prossima();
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
      const c = { cat, id, info: null };
      infoDi(id).then(i => { if (i && (i.sicuro || !c.info?.titolo)) { c.info = i; if (canzone === c) infoGM(); } });
      return c;
    }

    function prossima() {
      pulisci();
      fase = 'pronto'; n++; prenota = null; bloccati = new Set(); ascoltati = 0; dubbio = null; clearInterval(tRisp);
      canzone = pesca();
      const c = catDi(canzone.cat);
      ctx.stage.innerHTML = `<div class="sbg sb-gioco">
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

    // fa partire la canzone attuale (comune alle due modalità)
    function avviaVideo() {
      player.loadVideoById({ videoId: canzone.id, startSeconds: 0 });
      try { player.unMute(); player.setVolume(100); } catch (e) {}
      let primo = true;
      const cb = s => {
        if (s !== YT.PlayerState.PLAYING || !primo) return;
        primo = false; statoCb.delete(cb);
        const d = player.getVideoData?.() || {};
        if (d.title && !canzone.info?.titolo) { const c = canzone; c.info = { ...indovina(d.title, d.author), raw: d.title }; infoDi(c.id, d).then(i => { if (i?.sicuro && canzone === c) { c.info = i; infoGM(); } }); }
        if (modo === 'caso') { const dur = player.getDuration() || 180; player.seekTo(Math.round(dur * (.2 + Math.random() * .4)), true); }
        infoGM();
      };
      statoCb.add(cb);
      clearTimeout(avvio);
      avvio = setTimeout(() => {
        if (fase === 'ascolto' && player.getPlayerState() !== YT.PlayerState.PLAYING) {
          const g = ctx.stage.querySelector('.sb-gioco, .sbs');
          if (g && !g.querySelector('.sb-sblocca')) {
            g.insertAdjacentHTML('beforeend', '<button class="sb-sblocca">🔊 Tocca lo schermo (o premi spazio) per far partire la musica</button>');
            g.querySelector('.sb-sblocca').onclick = e => { e.currentTarget.remove(); player.playVideo(); };
            ctx.setInfo('⚠️ Il Mac ha bloccato l\'audio: tocca lo schermo del Mac una volta');
          }
        }
      }, 3000);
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
        if (d.title && !canzone.info?.titolo) { const c = canzone; c.info = { ...indovina(d.title, d.author), raw: d.title }; infoDi(c.id, d).then(i => { if (i?.sicuro && canzone === c) { c.info = i; infoGM(); } }); }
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
        titolo: gioco === 'sfida' && sf?.att ? `⚔️ ${sf.g[sf.att.g].p.name} · casella ${sf.att.s + 1} · ${c.emoji} ${c.nome}` : `🎵 Canzone ${n} · ${c.emoji} ${c.nome}`,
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
      // solo chi ha sbagliato ed è fuori per questa canzone (prima c'erano tutti: sembravano un doppione della barra punti)
      const fuori = ctx.players().filter(p => conTel(p) && bloccati.has(p.id));
      g.innerHTML = fuori.length ? `<span class="sb-fuori">🔒 Fuori per questa canzone:</span>` + fuori.map(p => `<span class="sb-p off">${renderBust(p.avatar, { size: 54 })}<i>🔒</i></span>`).join('') : '';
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
      g?.insertAdjacentHTML('beforeend', `<div class="sb-pren"><div class="av">${renderBust(p.avatar, { size: 190 })}</div><h2>${esc(p.name)}</h2><p>ha prenotato! 🔔 Che canzone è?</p></div>`);
      for (const x of ctx.players()) if (conTel(x) && x.id !== p.id) ctx.phoneWait(x.id, { title: `${p.name} ha prenotato!`, text: 'Vediamo se ci prende… 👀', emoji: '🔔' });
      ctx.setInfo(`🔔 ${p.name} ha prenotato`);
      if (!ctx.gm) return aspettaRisposta(p);
      ctx.sendTo(p.id, 'rispondi', {});
      ctx.setControls([
        { id: 'giusta', label: `Giusta! +${PUNTI} a ${p.name}`, icon: '✅', style: 'menta' },
        { id: 'sbagliata', label: 'Sbagliata (riparte la musica)', icon: '❌', style: 'corallo' },
      ]);
    }
    // ---------- senza game master ----------
    // chi prenota SCRIVE il titolo sul telefono; la TV lo confronta col titolo vero:
    // sicuro giusto → punto; sicuro sbagliato → bloccato e riparte; a metà → decidono gli altri col voto
    function aspettaRisposta(p) {
      ctx.sendTo(p.id, 'rispondi', { scrivi: true, sec: SCRIVI });
      const pr = ctx.stage.querySelector('.sb-pren p');
      if (pr) pr.innerHTML = `sta scrivendo la risposta… ✍️ <b class="sb-sec">${SCRIVI}</b>`;
      ctx.setControls([
        { id: 'rivela', label: 'Nessuno: rivela', icon: '👁️', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
      let resta = SCRIVI;
      clearInterval(tRisp);
      tRisp = setInterval(() => {
        if (ctx.paused) return;
        if (fase !== 'prenotato' || prenota !== p) return clearInterval(tRisp);
        resta--;
        const b = ctx.stage.querySelector('.sb-sec'); if (b) b.textContent = Math.max(0, resta);
        if (resta <= 0) { clearInterval(tRisp); esitoScritto(p, '', 0); }
      }, 1000);
    }
    function rispostaScritta(p, testo) {
      if (fase !== 'prenotato' || prenota?.id !== p.id || dubbio) return;
      clearInterval(tRisp);
      testo = String(testo || '').slice(0, 80).trim();
      const titolo = canzone.info?.titolo || '';
      // titolo sconosciuto (YouTube non l'ha dato): decidono gli altri
      const v = titolo ? voto(testo, titolo) : .5;
      esitoScritto(p, testo, v);
    }
    function esitoScritto(p, testo, v) {
      const g = ctx.stage.querySelector('.sb-pren');
      const scritta = testo ? `«${esc(testo.toUpperCase())}»` : '⏰ Tempo scaduto!';
      if (g) g.querySelector('p').innerHTML = `<span class="sb-scritta">${scritta}</span>`;
      if (v >= .75) { ctx.toast?.('✅ Giusta!'); return setTimeout(() => giudica(true), 1400); }
      if (!testo || v < .4) { sfx.wrong(); return setTimeout(() => giudica(false), 1800); }
      chiediVoto(p, testo);
    }
    function chiediVoto(p, testo) {
      const titolo = canzone.info?.titolo || '???', artista = canzone.info?.artista || '';
      const votanti = ctx.players().filter(x => conTel(x) && x.id !== p.id);
      if (!votanti.length) return giudica(true);   // nessuno da far votare: buona fede
      dubbio = { p, voti: new Map(), votanti: new Set(votanti.map(x => x.id)) };
      const g = ctx.stage.querySelector('.sb-pren');
      if (g) g.innerHTML = `<div class="av">${renderBust(p.avatar, { size: 120 })}</div><h2 class="sb-dub-n">${esc(p.name)}</h2>
        <p class="sb-scritta">ha scritto «${esc(testo.toUpperCase())}»</p>
        <p class="sb-dub-vero">Il titolo è: <b>${esc(titolo.toUpperCase())}</b>${artista ? ` <small>(${esc(artista)})</small>` : ''}</p>
        <p class="sb-dub-q">Vale? Votate dal telefono! 👍👎 <b class="sb-sec">${VOTO}</b></p>`;
      sfx.pop();
      for (const x of votanti) ctx.sendTo(x.id, 'vota', { chi: p.name, testo, titolo, artista, sec: VOTO });
      ctx.phoneWait(p.id, { title: 'Gli altri stanno votando…', text: `Hai scritto «${testo}»`, emoji: '🗳️' });
      let resta = VOTO;
      clearInterval(tRisp);
      tRisp = setInterval(() => {
        if (ctx.paused) return;
        resta--;
        const b = ctx.stage.querySelector('.sb-sec'); if (b) b.textContent = Math.max(0, resta);
        if (resta <= 0 || dubbio?.voti.size >= dubbio?.votanti.size) chiudiVoto();
      }, 1000);
    }
    function chiudiVoto() {
      if (!dubbio) return;
      clearInterval(tRisp);
      const si = [...dubbio.voti.values()].filter(Boolean).length, no = dubbio.voti.size - si;
      const p = dubbio.p; dubbio = null;
      // parità (o nessun voto) = vale: chi ha prenotato è in buona fede
      if (si >= no) return giudica(true);
      // il titolo ormai si è visto: la canzone finisce senza vincitore
      st(p.id).sbagliate++; sfx.wrong(); ctx.emote(p.id, 'triste', 2000);
      ctx.sendTo(p.id, 'bloccato', { voto: true });
      prenota = null; fase = 'ascolto';
      rivela(null);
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
      pulisci(); dubbio = null;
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
      // titolo non ancora arrivato: si aggiorna appena c'è
      if (!i.titolo) {
        const c = canzone;
        infoDi(c.id).then(t => {
          if (!t || canzone !== c || fase !== 'rivela') return;
          c.info = t;
          const box = ctx.stage.querySelector('.sb-riv'); if (!box) return;
          box.querySelector('h1').textContent = c.info.titolo;
          if (c.info.artista && !box.querySelector('h2')) box.querySelector('h1').insertAdjacentHTML('afterend', `<h2>${esc(c.info.artista)}</h2>`);
          ctx.setInfo(`Era: ${c.info.titolo}${c.info.artista ? ' — ' + c.info.artista : ''}`);
        });
      }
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
      if (gioco === 'sfida') return cambiaCanzoneSfida(errore);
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
    //  1 CONTRO 1 — 8 caselle a testa, 90 secondi a testa
    //  Ordine: G1 caselle 1-4, G2 1-4, G1 5-8, G2 5-8; poi le caselle
    //  PASSATE si rigiocano una a testa. Il tempo scorre solo mentre
    //  suona la canzone del giocatore di turno.
    //  Vince chi ha più verdi; a parità chi ha più tempo rimasto.
    // ======================================================
    const CASELLE = 8, TEMPO_SFIDA = cfg.tempoSfida || 90;
    let sf = null;   // { g: [{ p, cas: [null|'giusta'|'sbagliata'|'passo'], tempo }], coda: [{g,s}], att: {g,s} }
    const fmtT = t => String(Math.max(0, Math.ceil(t)));

    function schermataSfidanti() {
      pulisci(); fase = 'sfidanti';
      sfidanti = sfidanti.filter(id => ctx.player(id)).slice(0, 2);
      const list = ctx.players();
      ctx.stage.innerHTML = `<div class="sbg"><div class="sb-setup">
        <h1 class="sb-title small">⚔️ Chi si sfida?</h1>
        <p class="sb-sub">Scegli 2 giocatori: il n° 1 parte per primo</p>
        <div class="sbs-pick">${list.map(p => `<button class="sbs-pl ${sfidanti.includes(p.id) ? 'on' : ''}" data-id="${p.id}">${renderBust(p.avatar, { size: 100, emote: sfidanti.includes(p.id) ? 'saluta' : undefined })}<span>${esc(p.name)}</span>${sfidanti.includes(p.id) ? `<i>${sfidanti.indexOf(p.id) + 1}</i>` : ''}</button>`).join('')}</div>
        <div class="sb-row"><button class="btn panna" data-a="impostazioni">↩ Impostazioni</button><button class="btn big menta" data-a="via-sfida" ${sfidanti.length === 2 ? '' : 'disabled'}>▶ Via alla sfida</button></div>
      </div></div>`;
      ctx.stage.querySelectorAll('.sbs-pl').forEach(b => b.onclick = () => azione('p:' + b.dataset.id));
      ctx.stage.querySelectorAll('[data-a]').forEach(b => b.onclick = () => azione(b.dataset.a));
      ctx.setInfo('1 contro 1: scegli 2 giocatori');
      ctx.setControls([
        ...list.map(p => ({ id: 'p:' + p.id, label: p.name + (sfidanti.includes(p.id) ? ` (${sfidanti.indexOf(p.id) + 1}°)` : ''), icon: sfidanti.includes(p.id) ? '🟢' : '⚪', style: sfidanti.includes(p.id) ? 'menta' : 'panna' })),
        { id: 'via-sfida', label: 'Via alla sfida', icon: '▶️', style: sfidanti.length === 2 ? 'lilla' : 'panna' },
        { id: 'impostazioni', label: 'Impostazioni', icon: '↩️', style: 'panna' },
      ]);
    }

    function iniziaSfida() {
      sf = { g: sfidanti.map(id => ({ p: ctx.player(id), cas: Array(CASELLE).fill(null), tempo: TEMPO_SFIDA })), coda: [], att: null };
      for (const [g, da] of [[0, 0], [1, 0], [0, 4], [1, 4]]) for (let s = da; s < da + 4; s++) sf.coda.push({ g, s });
      n = 0;
      disegnaSfida();
      prossimoTurno();
    }

    function disegnaSfida() {
      ctx.stage.innerHTML = `<div class="sbg sbs">
        ${sf.g.map((x, g) => `
          <div class="sbs-lato g${g}"><div class="sbs-pg">${renderAvatar(x.p.avatar, { size: 290 })}</div><div class="sbs-nome">${esc(x.p.name)}</div><div class="sbs-tempo">${fmtT(x.tempo)}</div></div>
          <div class="sbs-cas g${g}">${x.cas.map((c, s) => `<i data-s="${s}"><b>${s + 1}</b></i>`).join('')}</div>`).join('')}
        <div class="sbs-centro">
          <div class="sb-top"><span class="sb-pill sbs-n">Canzone</span><span class="sb-pill cat sbs-cat"></span></div>
          <div class="sb-disco"><i></i></div>
          <div class="sb-eq">${Array.from({ length: 12 }, (_, i) => `<i style="animation-delay:${(-i * .13).toFixed(2)}s"></i>`).join('')}</div>
          <div class="sb-stato"></div>
          <div class="sbs-riv"></div>
        </div>
      </div>`;
      aggiornaSfida();
    }
    function aggiornaSfida() {
      const root = ctx.stage.querySelector('.sbs'); if (!root || !sf) return;
      sf.g.forEach((x, g) => {
        const lato = root.querySelector(`.sbs-lato.g${g}`);
        lato.classList.toggle('on', sf.att?.g === g && fase !== 'fine-sfida');
        lato.classList.toggle('fuori', x.tempo <= 0);
        const t = lato.querySelector('.sbs-tempo'); t.textContent = fmtT(x.tempo); t.classList.toggle('low', x.tempo <= 10 && x.tempo > 0);
        root.querySelectorAll(`.sbs-cas.g${g} i`).forEach((el, s) => {
          el.className = (x.cas[s] || '') + (sf.att?.g === g && sf.att?.s === s && ['ascolto', 'cambio', 'giudicata'].includes(fase) ? ' cur' : '');
        });
      });
      const c = canzone && catDi(canzone.cat);
      const nn = root.querySelector('.sbs-n'); if (nn) nn.textContent = sf.att ? `${sf.g[sf.att.g].p.name} · casella ${sf.att.s + 1}` : 'Sfida';
      const cc = root.querySelector('.sbs-cat'); if (cc) cc.textContent = c ? `${c.emoji} ${c.nome}` : '';
    }
    function setAvatarSfida(g, emote, ms = 2200) {
      const el = ctx.stage.querySelector(`.sbs-lato.g${g} .sbs-pg`); if (!el) return;
      el.innerHTML = renderAvatar(sf.g[g].p.avatar, { size: 290, emote });
      clearTimeout(el._t); el._t = setTimeout(() => { if (el.isConnected) el.innerHTML = renderAvatar(sf.g[g].p.avatar, { size: 290 }); }, ms);
    }

    function prossimoTurno() {
      pulisci();
      let t = null;
      while (sf.coda.length) { const x = sf.coda.shift(); if (sf.g[x.g].tempo > 0 && sf.g[x.g].cas[x.s] === null) { t = x; break; } }
      if (!t) {
        // recupero: le caselle passate, una a testa (si alterna)
        const ordine = sf.att ? [1 - sf.att.g, sf.att.g] : [0, 1];
        for (const g of ordine) { const s = sf.g[g].tempo > 0 ? sf.g[g].cas.findIndex(c => c === 'passo') : -1; if (s >= 0) { t = { g, s }; break; } }
      }
      if (!t) return fineSfida();
      const cambio = !sf.att || sf.att.g !== t.g;
      sf.att = t;
      canzone = pesca(); n++;
      ctx.stage.querySelector('.sbs-riv').innerHTML = '';
      const x = sf.g[t.g];
      for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, p.id === x.p.id
        ? { title: 'Tocca a te!', text: 'Ascolta e dì il titolo a voce 🎤', emoji: '🎵' }
        : { title: `${sf.g[0].p.name} vs ${sf.g[1].p.name}`, text: `Tocca a ${x.p.name}`, emoji: '⚔️' });
      if (cambio) {
        fase = 'cambio';
        aggiornaSfida();
        ctx.stage.querySelector('.sb-stato').innerHTML = `Tocca a <b>${esc(x.p.name)}</b>! <small>${fmtT(x.tempo)} secondi</small>`;
        ctx.stage.querySelector('.sbs')?.classList.remove('suona');
        setAvatarSfida(t.g, 'saluta', 3000);
        sfx.whoosh();
        ctx.setInfo(`⚔️ Tocca a ${x.p.name} · premi Via`);
        ctx.setQuestion({ titolo: `⚔️ Tocca a ${x.p.name} (${fmtT(x.tempo)} s)`, testo: 'Premi “Via” quando è pronto', nota: '' });
        ctx.setControls([
          { id: 'via-turno', label: `Via! (${x.p.name})`, icon: '▶️', style: 'menta' },
          { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
        ]);
      } else partiSfida();
    }

    function partiSfida() {
      fase = 'ascolto';
      aggiornaSfida();
      const x = sf.g[sf.att.g];
      ctx.stage.querySelector('.sbs')?.classList.add('suona');
      ctx.stage.querySelector('.sb-stato').textContent = `${x.p.name}, che canzone è? 🎤`;
      ctx.stage.querySelector('.sbs-riv').innerHTML = '';
      avviaVideo();
      infoGM();
      controlliSfida();
      clearInterval(tInt);
      tInt = setInterval(() => {
        if (!ctx.alive) return pulisci();
        if (fase !== 'ascolto' || ctx.paused || player.getPlayerState() !== YT.PlayerState.PLAYING) return;
        x.tempo = Math.max(0, x.tempo - .1);
        const el = ctx.stage.querySelector(`.sbs-lato.g${sf.att.g} .sbs-tempo`);
        if (el) { el.textContent = fmtT(x.tempo); el.classList.toggle('low', x.tempo <= 10); }
        if (x.tempo <= 10 && Math.abs(x.tempo % 1) < .05 && x.tempo > 0) sfx.tick();
        if (x.tempo <= 0) tempoFinito();
      }, 100);
    }
    function controlliSfida() {
      const x = sf.g[sf.att.g];
      ctx.setInfo(`⚔️ ${x.p.name} · casella ${sf.att.s + 1} · ⏱ ${fmtT(x.tempo)} s`);
      ctx.setControls([
        { id: 'giusta', label: 'Giusto', icon: '✅', style: 'menta' },
        { id: 'sbagliata', label: 'Sbagliato', icon: '❌', style: 'corallo' },
        { id: 'passo', label: 'Passo', icon: '⏭️', style: 'giallo' },
        { id: 'pausa', label: 'Ferma / riprendi (ferma anche il tempo)', icon: '⏯️', style: 'cielo' },
        { id: 'avanti10', label: '+10 secondi nel brano', icon: '⏩', style: 'panna' },
        { id: 'salta', label: 'Cambia canzone (non conta)', icon: '🔄', style: 'panna' },
        { id: 'end', label: 'Fine partita', icon: '🏁', style: 'corallo' },
      ]);
    }
    function giudicaSfida(esito) {
      if (fase !== 'ascolto' || !sf?.att) return;
      pulisci();
      const { g, s } = sf.att, x = sf.g[g];
      x.cas[s] = esito;
      fase = 'giudicata';
      try { player.pauseVideo(); } catch (e) {}
      ctx.stage.querySelector('.sbs')?.classList.remove('suona');
      if (esito === 'giusta') { ctx.addPoints(x.p.id, PUNTI); st(x.p.id).giuste++; sfx.correct(); setAvatarSfida(g, 'esulta'); }
      else if (esito === 'sbagliata') { st(x.p.id).sbagliate++; sfx.wrong(); setAvatarSfida(g, 'triste'); }
      else { sfx.whoosh(); }
      aggiornaSfida();
      const i = canzone.info || {};
      ctx.stage.querySelector('.sb-stato').textContent = esito === 'giusta' ? '✅ Giusto!' : esito === 'sbagliata' ? '❌ Sbagliato!' : '⏭️ Passo';
      ctx.stage.querySelector('.sbs-riv').innerHTML = i.titolo ? `<div class="card"><b>${esc(i.titolo)}</b>${i.artista ? `<span>${esc(i.artista)}</span>` : ''}</div>` : '';
      ctx.setControls([]);
      tOut = setTimeout(() => { if (ctx.alive && fase === 'giudicata') prossimoTurno(); }, 2600);
    }
    function tempoFinito() {
      pulisci();
      const { g } = sf.att, x = sf.g[g];
      fase = 'giudicata';
      try { player.pauseVideo(); } catch (e) {}
      sfx.timeUp(); setAvatarSfida(g, 'triste', 3000);
      ctx.stage.querySelector('.sbs')?.classList.remove('suona');
      ctx.stage.querySelector('.sb-stato').textContent = `⏰ Tempo finito per ${x.p.name}!`;
      aggiornaSfida();
      ctx.setControls([]);
      tOut = setTimeout(() => { if (ctx.alive && fase === 'giudicata') prossimoTurno(); }, 3300);
    }
    function cambiaCanzoneSfida(errore) {
      if (!['ascolto', 'cambio'].includes(fase)) return;
      if (errore) ctx.toast('⏭️ Questa canzone non si può riprodurre: ne metto un\'altra');
      canzone = pesca();
      if (fase === 'ascolto') { try { player.stopVideo(); } catch (e) {} avviaVideo(); infoGM(); }
      aggiornaSfida();
    }
    function fineSfida() {
      pulisci(); fase = 'fine-sfida';
      try { player.stopVideo(); } catch (e) {}
      const v = sf.g.map(x => x.cas.filter(c => c === 'giusta').length);
      const w = v[0] !== v[1] ? (v[0] > v[1] ? 0 : 1) : sf.g[0].tempo !== sf.g[1].tempo ? (sf.g[0].tempo > sf.g[1].tempo ? 0 : 1) : -1;
      aggiornaSfida();
      sf.g.forEach((x, g) => setAvatarSfida(g, w < 0 || w === g ? 'esulta' : 'triste', 600000));
      const root = ctx.stage.querySelector('.sbs');
      root.classList.remove('suona');
      if (w >= 0) root.querySelector(`.sbs-lato.g${w}`).classList.add('vince');
      root.querySelector('.sb-stato').innerHTML = w < 0 ? '🤝 Pareggio perfetto!' : `🏆 Vince <b>${esc(sf.g[w].p.name)}</b>!`;
      root.querySelector('.sbs-riv').innerHTML = `<div class="card fin"><b>${v[0]} – ${v[1]}</b><span>${v[0] === v[1] && w >= 0 ? 'Pari di verdi: vince chi ha più tempo' : 'canzoni indovinate'}</span></div>`;
      if (w >= 0) { sfx.fanfare(); ctx.confetti(); ctx.medaglia(sf.g[w].p.id, { emoji: '⚔️', nome: 'Re della Sarabanda', desc: `${v[w]} su ${CASELLE}` }); }
      for (const p of ctx.players()) if (!p.local) ctx.phoneWait(p.id, w < 0 ? { title: 'Pareggio!', emoji: '🤝' } : p.id === sf.g[w].p.id ? { title: 'Hai vinto la sfida!', emoji: '🏆', mood: 'felice' } : { title: `Vince ${sf.g[w].p.name}`, text: `${v[0]} – ${v[1]}`, emoji: '⚔️' });
      ctx.setInfo(w < 0 ? `Pareggio ${v[0]} – ${v[1]}` : `Vince ${sf.g[w].p.name} · ${v[0]} – ${v[1]}`);
      ctx.setQuestion(null);
      ctx.setControls([
        { id: 'nuova-sfida', label: 'Nuova sfida', icon: '⚔️', style: 'menta' },
        { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', style: 'panna' },
        { id: 'end', label: 'Fine partita (podio)', icon: '🏁', style: 'corallo' },
      ]);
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
      if (id.startsWith('g:') && fase === 'impostazioni') { gioco = id.slice(2); sfx.click(); return schermataImpostazioni(); }
      if (id.startsWith('p:') && fase === 'sfidanti') {
        const pid = id.slice(2);
        if (sfidanti.includes(pid)) sfidanti = sfidanti.filter(x => x !== pid); else { sfidanti.push(pid); if (sfidanti.length > 2) sfidanti.shift(); }
        sfx.click(); return schermataSfidanti();
      }
      if (gioco === 'sfida' && ['giusta', 'sbagliata', 'passo'].includes(id)) return giudicaSfida(id);
      switch (id) {
        case 'via': if (fase === 'impostazioni') { if (gioco === 'sfida') schermataSfidanti(); else preparaCanzoni(); } break;
        case 'via-sfida': if (fase === 'sfidanti' && sfidanti.length === 2) preparaCanzoni(); break;
        case 'via-turno': if (fase === 'cambio') partiSfida(); break;
        case 'nuova-sfida': if (fase === 'fine-sfida') schermataSfidanti(); break;
        case 'via-canzone': parti(); break;
        case 'prossima': if (fase === 'rivela') prossima(); break;
        case 'salta': if (['pronto', 'ascolto', 'cambio'].includes(fase)) saltaCanzone(false); break;
        case 'pausa':
          if (fase === 'ascolto') { const s = player.getPlayerState(); if (s === YT.PlayerState.PLAYING) player.pauseVideo(); else player.playVideo(); if (gioco !== 'sfida') setTimeout(controlliAscolto, 300); }
          break;
        case 'avanti10': if (fase === 'ascolto') player.seekTo((player.getCurrentTime() || 0) + 10, true); break;
        case 'rivela': rivela(null); break;
        case 'giusta': giudica(true); break;
        case 'sbagliata': giudica(false); break;
        case 'impostazioni': if (['pronto', 'rivela', 'sfidanti', 'fine-sfida'].includes(fase)) schermataImpostazioni(); break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else fine(); break;
        case 'next':
          if (fase === 'impostazioni') azione('via');
          else if (fase === 'pronto') parti();
          else if (fase === 'rivela') prossima();
          else if (fase === 'sfidanti') azione('via-sfida');
          else if (fase === 'cambio') partiSfida();
          else if (fase === 'fine-sfida') fine();
          break;
      }
    }

    schermataImpostazioni();

    return {
      onAction: azione,
      onInput(p, d) {
        if (d?.a === 'prenota' && d.n === n) prenotazione(p);
        else if (d?.a === 'risposta') rispostaScritta(p, d.testo);
        else if (d?.a === 'voto' && dubbio?.votanti.has(p.id)) dubbio.voti.set(p.id, !!d.si);
      },
      onKey(e) {
        const k = e.key.toLowerCase();
        if (k === 'g') azione('giusta');
        else if (k === 'x') azione('sbagliata');
        else if (k === 'n' && gioco === 'sfida') azione('passo');
        else if (k === 'r') azione('rivela');
      },
      onPause(v) {
        if (fase !== 'ascolto') return;
        try { v ? player.pauseVideo() : player.playVideo(); } catch (e) {}
      },
      onPlayerJoin(p) { if (fase === 'ascolto' && gioco === 'tutti' && conTel(p)) { ctx.sendTo(p.id, 'prenota', { n, bloccato: bloccati.has(p.id) }); disegnaGiu(); } },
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
      </div>`;
      const b = root.querySelector('#sbp-b');
      b.onclick = () => { b.disabled = true; b.classList.add('premuto'); api.vibrate(80); api.send({ a: 'prenota', n: data.n }); };
    } else if (view === 'rispondi' && data.scrivi) {
      // senza game master: si scrive il titolo e la TV controlla
      api.vibrate([150, 60, 150]);
      root.innerHTML = `<div class="sbp sbp-scrivi"><p class="sbp-top">🎤 Tocca a te! <b class="sbp-sec">${data.sec}</b></p>
        <h1>Scrivi il TITOLO</h1>
        <input id="sbp-in" type="text" maxlength="80" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="es. Il mio canto libero">
        <button class="btn big menta" id="sbp-ok">Invia ✅</button>
        <p class="sbp-hint">Basta il titolo: maiuscole, accenti e piccoli errori non contano</p></div>`;
      const inp = root.querySelector('#sbp-in'), ok = root.querySelector('#sbp-ok'), sec = root.querySelector('.sbp-sec');
      setTimeout(() => inp.focus(), 50);
      let resta = data.sec;
      const t = setInterval(() => { resta--; if (sec) sec.textContent = Math.max(0, resta); if (resta <= 0) clearInterval(t); }, 1000);
      const manda = () => { if (!inp.value.trim()) return inp.focus(); clearInterval(t); api.vibrate(40); api.send({ a: 'risposta', testo: inp.value }); root.innerHTML = `<div class="sbp sbp-msg"><div class="big">🤞</div><h1>${api.esc(inp.value.toUpperCase())}</h1><p>Guarda la TV…</p></div>`; };
      ok.onclick = manda;
      inp.onkeydown = e => { if (e.key === 'Enter') manda(); };
    } else if (view === 'rispondi') {
      api.vibrate([150, 60, 150]);
      root.innerHTML = `<div class="sbp sbp-msg"><div class="big">🎤</div><h1>Tocca a te!</h1><p>Dì titolo (e cantante) a voce alta!</p></div>`;
    } else if (view === 'vota') {
      api.vibrate([60, 40, 60]);
      root.innerHTML = `<div class="sbp sbp-vota"><p class="sbp-top">🗳️ Vale? <b class="sbp-sec">${data.sec}</b></p>
        <p>${api.esc(data.chi)} ha scritto</p><h1>«${api.esc(data.testo.toUpperCase())}»</h1>
        <p>Il titolo è <b>${api.esc(data.titolo.toUpperCase())}</b>${data.artista ? ` <small>(${api.esc(data.artista)})</small>` : ''}</p>
        <div class="sbp-due"><button class="btn big menta" data-si="1">👍 Vale</button><button class="btn big corallo" data-si="0">👎 No</button></div></div>`;
      root.querySelectorAll('[data-si]').forEach(b => b.onclick = () => {
        root.querySelectorAll('[data-si]').forEach(x => { x.disabled = true; x.classList.toggle('sel', x === b); });
        api.vibrate(30); api.send({ a: 'voto', si: b.dataset.si === '1' });
      });
    } else if (view === 'bloccato') {
      api.vibrate(250);
      root.innerHTML = data.voto
        ? `<div class="sbp sbp-msg"><div class="big">👎</div><h1>Non vale!</h1><p>Gli altri hanno votato no.<br>Alla prossima! 🍀</p></div>`
        : `<div class="sbp sbp-msg"><div class="big">🔒</div><h1>Sbagliata!</h1><p>Per questa canzone sei fuori.<br>Alla prossima! 🍀</p></div>`;
    }
  },
};
