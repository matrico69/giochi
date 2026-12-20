// ============================================================
//  serata.js — cose "da serata" sulla TV:
//  🎰 slot machine dei giochi, 📜 albo d'oro, 🎁 CACIARA Wrapped
//  Usa lo stato dell'host attraverso l'oggetto `H` passato da host.js.
// ============================================================
import { albo, serataCorrente, chiudiSerata, classificaSempre, look, voce } from './albo.js';
import { pgSkin, normalizzaAvatar } from './avatar.js';

let H = null;
export function initSerata(api) { H = api; }

const esc = s => H.esc(s);
const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pausa = ms => new Promise(r => setTimeout(r, ms));
const busto = (av, size, o = {}) => H.renderBust(av, { size, animato: false, ...o });

// ======================================================
//  🎰 SLOT MACHINE: sceglie un gioco a caso con un rullo che gira
// ======================================================
let girando = false;
export async function slotGiochi() {
  if (girando || H.S.screen !== 'lobby' || H.S.overlay) return;
  const n = Math.max(1, H.playersList().length);
  let ok = H.S.games.filter(g => !g.presto && (g.minGiocatori || 1) <= n);
  if (!ok.length) ok = H.S.games.filter(g => !g.presto);
  if (!ok.length) return;
  // niente bis dell'ultimo gioco fatto, se si può
  const scelti = ok.length > 1 ? ok.filter(g => g.id !== H.S.ultimoGioco) : ok;
  const vince = scelti[Math.floor(Math.random() * scelti.length)];
  girando = true;
  H.chiudiVetrina(true);
  // rullo: tanti giri di carte mescolate, il vincitore in fondo
  const giro = [];
  while (giro.length < 34) giro.push(...mescola(ok));
  giro.length = 34; giro.push(vince, ...mescola(ok).slice(0, 2));
  const H_CARTA = 150, iVince = 34;
  H.openOverlay('slot', `<div class="slot">
    <div class="slot-luci">${'<i></i>'.repeat(14)}</div>
    <h1 class="slot-t">🎰 A CHE GIOCHIAMO?</h1>
    <div class="slot-fin"><div class="slot-rullo">${giro.map(g => `<div class="slot-c" style="--gc:${g.colore || '#B98BFF'}"><span>${g.icona}</span><b>${esc(g.nome)}</b></div>`).join('')}</div><div class="slot-ago"></div></div>
  </div>`);
  for (const p of H.playersList()) H.sendScreen(p.id, { t: 'screen', view: 'wait', data: { title: 'Gira la slot!', text: 'Guarda la TV 📺', emoji: '🎰' } });
  const rullo = document.querySelector('.slot-rullo');
  const fin = document.querySelector('.slot-fin');
  const centro = fin.clientHeight / 2 - H_CARTA / 2;
  const DUR = 4200;
  await pausa(60);
  rullo.style.transition = `transform ${DUR}ms cubic-bezier(.12,.75,.12,1)`;
  rullo.style.transform = `translateY(${centro - iVince * H_CARTA}px)`;
  // ticchettio che rallenta insieme al rullo
  const t0 = performance.now();
  let ultimo = -1;
  const tic = () => {
    const k = Math.min(1, (performance.now() - t0) / DUR);
    const y = -new DOMMatrix(getComputedStyle(rullo).transform).m42;
    const c = Math.floor((y + fin.clientHeight / 2) / H_CARTA);
    if (c !== ultimo) { ultimo = c; H.sfx.tick?.(); }
    if (k < 1) requestAnimationFrame(tic);
  };
  requestAnimationFrame(tic);
  await pausa(DUR + 150);
  const carte = rullo.querySelectorAll('.slot-c');
  carte[iVince]?.classList.add('vince');
  document.querySelector('.slot').classList.add('fatto');
  H.sfx.fanfare?.(); H.confetti({ count: 120 });
  await pausa(1900);
  H.closeOverlay();
  girando = false;
  H.selectGame(vince.id);
  H.rimandaLobby();
}

// ======================================================
//  📜 ALBO D'ORO: classifica di sempre, record, ultime serate
// ======================================================
const data = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
export async function mostraAlbo() {
  if (H.S.overlay) return;
  const A = albo(), cl = classificaSempre().slice(0, 8);
  const rec = Object.entries(A.record || {}).filter(([k]) => k.startsWith('punti:')).map(([, r]) => r).sort((a, b) => b.quando - a.quando).slice(0, 6);
  const serie = A.record?.serie;
  const serate = (A.serate || []).filter(s => s.partite?.length).slice(-5).reverse();
  const reDi = s => { const v = {}; for (const p of s.partite) { const w = p.classifica.find(r => r.pos === 1 && r.punti > 0); if (w && p.classifica.length > 1) v[w.pid] = (v[w.pid] || 0) + 1; } const [pid, n] = Object.entries(v).sort((a, b) => b[1] - a[1])[0] || []; return pid && voce(pid) ? { g: voce(pid), n } : null; };
  const riga = (g, i) => {
    const l = look(g.pid);
    return `<div class="al-r ${i < 3 ? 'top' : ''}" style="animation-delay:${.1 + i * .07}s"><span class="al-pos">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="al-av">${busto(g.avatar, 52)}</span>
      <span class="al-n"><b>${esc(g.nome)}</b>${l.titolo ? `<small>${esc(l.titolo)}</small>` : ''}</span>
      <span class="al-s" title="vittorie">🏆 ${g.vittorie}</span><span class="al-s" title="podi">🥉 ${g.podi}</span><span class="al-s" title="medaglie">🏅 ${g.nMedaglie}</span><span class="al-s dim" title="partite">🎮 ${g.partite}</span></div>`;
  };
  H.openOverlay('albo', `<div class="albo">
    <h1 class="logo">📜 Albo d'oro</h1>
    <div class="al-cols">
      <div class="al-box al-cl"><h2>🏆 Classifica di sempre</h2>${cl.length ? cl.map(riga).join('') : '<p class="al-vuoto">Ancora niente: giocate una partita e il primo nome finisce qui! ✍️</p>'}</div>
      <div class="al-side">
        <div class="al-box"><h2>⭐ Record</h2>
          ${serie ? `<div class="al-rec"><span class="e">🔥</span>${busto(serie.avatar, 40)}<span><b>${esc(serie.nome)}</b><small>${serie.valore} vittorie di fila</small></span></div>` : ''}
          ${rec.map(r => `<div class="al-rec"><span class="e">${r.icona}</span>${busto(r.avatar, 40)}<span><b>${esc(r.nome)}</b><small>${r.valore} punti a ${esc(r.gioco)}</small></span></div>`).join('') || (serie ? '' : '<p class="al-vuoto">Nessun record ancora</p>')}
        </div>
        <div class="al-box"><h2>📅 Ultime serate</h2>
          ${serate.map(s => { const re = reDi(s); return `<div class="al-ser"><b>${data(s.inizio)}</b><span>${s.partite.length} ${s.partite.length === 1 ? 'partita' : 'partite'}</span>${re ? `<span class="re">👑 ${busto(re.g.avatar, 28)} ${esc(re.g.nome)}</span>` : ''}</div>`; }).join('') || '<p class="al-vuoto">Questa è la prima!</p>'}
        </div>
      </div>
    </div>
    <p class="al-giu">Avanti per chiudere</p>
  </div>`);
  for (const p of H.playersList()) H.sendScreen(p.id, { t: 'screen', view: 'wait', data: { title: 'Albo d\'oro', text: 'Guarda la TV 📺', emoji: '📜' } });
  H.sfx.fanfare?.();
  await H.waitNext();
  if (H.S.overlay === 'albo') H.closeOverlay();
  H.rimandaLobby();
}

// ======================================================
//  🎁 CACIARA WRAPPED: il riassunto della serata a schermate
// ======================================================
const PUNTI_POS = [10, 8, 6, 5, 4, 3, 2, 1];
function calcolaWrapped(s) {
  const A = albo(), G = pid => voce(pid) || { nome: '?', avatar: null };
  const conta = () => ({});
  const vitt = conta(), podi = conta(), ultimi = conta(), punti = conta(), monete = conta(), giochi = {}, med = [];
  for (const p of s.partite) {
    giochi[p.id] ||= { nome: p.nome, icona: p.icona, n: 0 }; giochi[p.id].n++;
    const n = p.classifica.length, ultimoPos = Math.max(...p.classifica.map(r => r.pos));
    for (const r of p.classifica) {
      punti[r.pid] = (punti[r.pid] || 0) + (n > 1 ? PUNTI_POS[r.pos - 1] || 0 : 0);
      if (r.pos === 1 && r.punti > 0 && n > 1) vitt[r.pid] = (vitt[r.pid] || 0) + 1;
      if (r.pos <= 3 && n > 1) podi[r.pid] = (podi[r.pid] || 0) + 1;
      if (n > 2 && r.pos === ultimoPos && r.pos > 1) ultimi[r.pid] = (ultimi[r.pid] || 0) + 1;
    }
    for (const [pid, m] of Object.entries(p.monete || {})) monete[pid] = (monete[pid] || 0) + m;
    for (const m of p.medaglie || []) med.push({ ...m, avatar: G(m.pid).avatar, nome2: G(m.pid).nome });
  }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
  const classifica = Object.keys({ ...punti, ...s.emote }).map(pid => ({ pid, ...G(pid), punti: punti[pid] || 0, vitt: vitt[pid] || 0, monete: monete[pid] || 0 }))
    .filter(r => s.partite.some(p => p.classifica.some(c => c.pid === r.pid))).sort((a, b) => b.punti - a.punti || b.vitt - a.vitt);
  const em = top(s.emote || {});
  let preferita = null;
  if (em) { const pr = top(s.emotePreferite?.[em[0]] || {}); preferita = pr ? pr[0] : null; }
  const fus = {}; for (const f of s.fusioni || []) { fus[f.id] ||= { ...f, n: 0 }; fus[f.id].n++; }
  const fusTop = Object.values(fus).sort((a, b) => b.n - a.n)[0];
  const sf = top(ultimi);
  return {
    data: s.inizio, minuti: Math.max(1, Math.round(((s.ultima || Date.now()) - s.inizio) / 60000)),
    partite: s.partite.length, giochi: Object.values(giochi).sort((a, b) => b.n - a.n),
    classifica, mvp: classifica[0], medaglie: med,
    emote: em ? { ...G(em[0]), pid: em[0], n: em[1], preferita } : null,
    emoteTot: Object.values(s.emote || {}).reduce((a, b) => a + b, 0),
    fusioni: (s.fusioni || []).length, fusTop,
    sfiga: sf && sf[1] > 0 ? { ...G(sf[0]), n: sf[1] } : null,
  };
}

export async function wrapped() {
  if (H.S.overlay) return;
  const s = serataCorrente(false);
  if (!s || !s.partite.length) return H.toast('🎁 Serve almeno una partita finita per la Wrapped');
  const W = calcolaWrapped(s);
  const emojiEmote = id => H.emojiEmote?.(id) || '😀';
  for (const p of H.playersList()) H.sendScreen(p.id, { t: 'screen', view: 'wait', data: { title: 'CACIARA Wrapped', text: 'Guarda la TV 📺', emoji: '🎁' } });
  H.musica?.suona?.('lobby');
  const SLIDE = [];
  SLIDE.push(() => `<div class="wr-s wr-intro"><div class="wr-big">🎁</div><h1>CACIARA<br>WRAPPED</h1><p>${new Date(W.data).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}</p><div class="wr-num"><b>${W.partite}</b> ${W.partite === 1 ? 'partita' : 'partite'} · <b>${W.minuti}</b> minuti di caciara</div></div>`);
  SLIDE.push(() => `<div class="wr-s"><h2>🎮 I giochi della serata</h2><div class="wr-giochi">${W.giochi.map((g, i) => `<div class="wr-g" style="animation-delay:${i * .12}s"><span>${g.icona}</span><b>${esc(g.nome)}</b><i>×${g.n}</i></div>`).join('')}</div>
    <p class="wr-sotto">Il preferito: <b>${W.giochi[0].icona} ${esc(W.giochi[0].nome.toUpperCase())}</b>${W.giochi[0].n > 1 ? ` (${W.giochi[0].n} volte)` : ''}</p></div>`);
  if (W.mvp) SLIDE.push(() => `<div class="wr-s wr-mvp"><h2>👑 Re della serata</h2><div class="wr-av">${H.renderAvatar(W.mvp.avatar, { size: 300, emote: 'esulta' })}</div><h1>${esc(W.mvp.nome.toUpperCase())}</h1><p>${W.mvp.vitt} ${W.mvp.vitt === 1 ? 'vittoria' : 'vittorie'} · ${W.mvp.punti} punti serata</p></div>`);
  if (W.medaglie.length) SLIDE.push(() => `<div class="wr-s"><h2>🏅 Le medaglie</h2><div class="wr-med">${W.medaglie.slice(0, 18).map((m, i) => `<span class="wr-m" style="animation-delay:${i * .08}s"><i>${m.emoji}</i>${busto(m.avatar, 40)}<b>${esc(m.nome)}</b><small>${esc(m.nome2)}</small></span>`).join('')}</div></div>`);
  if (W.emote) SLIDE.push(() => `<div class="wr-s wr-mvp"><h2>😂 Re delle emote</h2><div class="wr-av">${H.renderAvatar(W.emote.avatar, { size: 260, emote: 'ride' })}<span class="wr-em">${emojiEmote(W.emote.preferita)}</span></div><h1>${esc(W.emote.nome.toUpperCase())}</h1><p>${W.emote.n} ${W.emote.n === 1 ? 'emote mandata' : 'emote mandate'} (su ${W.emoteTot} in tutto)${W.fusioni ? ` · ${W.fusioni} ${W.fusioni === 1 ? 'fusione' : 'fusioni'}${W.fusTop ? ` (la più amata: ${W.fusTop.emoji} ${esc(W.fusTop.nome)})` : ''}` : ''}</p></div>`);
  if (W.sfiga) SLIDE.push(() => `<div class="wr-s wr-mvp sfiga"><h2>🐈‍⬛ Premio sfiga</h2><div class="wr-av">${H.renderAvatar(W.sfiga.avatar, { size: 260, emote: 'triste' })}</div><h1>${esc(W.sfiga.nome.toUpperCase())}</h1><p>ultimo ${W.sfiga.n} ${W.sfiga.n === 1 ? 'volta' : 'volte'}… la prossima va meglio 🍀</p></div>`);
  SLIDE.push(() => `<div class="wr-s"><h2>📈 Classifica della serata</h2><div class="wr-cl">${W.classifica.map((r, i) => `<div class="wr-r" style="animation-delay:${i * .1}s"><span class="p">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${busto(r.avatar, 48)}<b>${esc(r.nome)}</b><span class="pt">${r.punti} pt</span><span class="mo">+${r.monete} 💰</span></div>`).join('')}</div><p class="wr-sotto">Punti serata: 10 al primo, 8 al secondo, 6 al terzo… in ogni partita</p></div>`);
  SLIDE.push(() => `<div class="wr-s wr-intro"><div class="wr-big">📲</div><h1>Alla prossima<br>caciara!</h1><p>Il riassunto è sui vostri telefoni: mandatelo nel gruppo 😎</p></div>`);

  const o = H.openOverlay('wrapped', `<div class="wrapped"><div class="wr-bar">${SLIDE.map(() => '<i><b></b></i>').join('')}</div><div class="wr-corpo"></div></div>`);
  const corpo = o.querySelector('.wr-corpo'), barre = o.querySelectorAll('.wr-bar i');
  const DURATA = 7000;
  for (let i = 0; i < SLIDE.length; i++) {
    if (H.S.overlay !== 'wrapped') return;
    corpo.innerHTML = SLIDE[i]();
    barre.forEach((b, j) => { b.className = j < i ? 'fatto' : j === i ? 'ora' : ''; b.querySelector('b').style.animationDuration = DURATA + 'ms'; });
    o.querySelector('.wrapped').style.setProperty('--h', (i * 47) % 360);
    H.sfx.whoosh?.();
    if (i === 2) setTimeout(() => H.confetti({ count: 120 }), 600);
    if (i === SLIDE.length - 1) inviaImmagine(W);
    await Promise.race([pausa(DURATA), H.waitNext()]);
    H.svuotaAttese?.();
  }
  if (H.S.overlay === 'wrapped') H.closeOverlay();
  chiudiSerata();
  H.rimandaLobby();
}

// immagine riassunto (disegnata su canvas) → ai telefoni, da condividere
function inviaImmagine(W) {
  try {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 1080, 1350); gr.addColorStop(0, '#5B2E86'); gr.addColorStop(.55, '#B23A8A'); gr.addColorStop(1, '#FF8A4C');
    g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
    const font = (px, peso = 800) => `${peso} ${px}px Fredoka, Nunito, "Apple Color Emoji", sans-serif`;
    const testo = (t, x, y, px, col = '#fff', al = 'center', peso) => { g.font = font(px, peso); g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); };
    testo('🎁 CACIARA WRAPPED', 540, 130, 76);
    testo(new Date(W.data).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), 540, 195, 38, 'rgba(255,255,255,.85)', 'center', 600);
    testo(`${W.partite} ${W.partite === 1 ? 'partita' : 'partite'} · ${W.minuti} minuti di caciara`, 540, 260, 40);
    let y = 360;
    const box = (h) => { g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.roundRect(70, y - 60, 940, h, 34); g.fill(); };
    if (W.mvp) { box(130); testo('👑 Re della serata', 120, y, 34, 'rgba(255,255,255,.8)', 'left', 700); testo(W.mvp.nome.toUpperCase(), 120, y + 52, 52, '#FFE38A', 'left'); testo(`${W.mvp.vitt} 🏆`, 960, y + 30, 50, '#fff', 'right'); y += 160; }
    if (W.emote) { box(130); testo('😂 Re delle emote', 120, y, 34, 'rgba(255,255,255,.8)', 'left', 700); testo(W.emote.nome, 120, y + 52, 48, '#fff', 'left'); testo(`${W.emote.n} ${H.emojiEmote?.(W.emote.preferita) || '😀'}`, 960, y + 30, 50, '#fff', 'right'); y += 160; }
    if (W.sfiga) { box(130); testo('🐈‍⬛ Premio sfiga', 120, y, 34, 'rgba(255,255,255,.8)', 'left', 700); testo(W.sfiga.nome, 120, y + 52, 48, '#fff', 'left'); testo(`${W.sfiga.n}× ultimo`, 960, y + 30, 40, '#fff', 'right'); y += 160; }
    testo('📈 Classifica della serata', 540, y + 10, 40, '#fff', 'center');
    y += 80;
    W.classifica.slice(0, 8).forEach((r, i) => {
      testo(`${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'}`, 140, y, 42, '#fff', 'left');
      testo(r.nome, 230, y, 42, '#fff', 'left', 700);
      testo(`${r.punti} pt`, 940, y, 42, '#FFE38A', 'right');
      y += 62;
    });
    testo('🎲 ' + W.giochi.map(x => x.icona).join(' '), 540, 1300, 44, '#fff', 'center');
    const url = c.toDataURL('image/jpeg', .86);
    for (const p of H.playersList()) if (!p.local) H.manda(p.id, { t: 'wrapped', img: url });
  } catch (e) { console.warn('immagine wrapped', e); }
}

// ======================================================
//  📸 FOTO RICORDO: tutti in posa sulla TV, 3-2-1, flash → foto sui telefoni
// ======================================================
const POSE = ['esulta', 'ride', 'saluta', 'balla', 'esulta', 'sorpreso'];
export async function fotoRicordo() {
  if (H.S.overlay || H.S.screen !== 'lobby') return;
  const gente = H.playersList().slice(0, 12);
  if (!gente.length) return H.toast('📸 Serve almeno un giocatore');
  H.chiudiVetrina?.(true);
  for (const p of gente) H.sendScreen(p.id, { t: 'screen', view: 'wait', data: { title: 'Foto ricordo! 📸', text: 'Guarda la TV e sorridi 😁', emoji: '📸' } });
  const due = gente.length > 6, dietro = due ? gente.slice(0, Math.floor(gente.length / 2)) : [], davanti = due ? gente.slice(dietro.length) : gente;
  const size = gente.length <= 3 ? 520 : gente.length <= 6 ? 420 : 300;
  const posa = (p, i) => {
    const l = look(p.id);
    return `<div class="fo-p" style="--i:${i}; --s:${size}px">${l.firmaE ? `<i class="fo-firma">${l.firmaE}</i>` : ''}${H.renderAvatar(p.avatar, { size, emote: POSE[(i * 7 + p.name.length) % POSE.length] })}<b class="fo-n ${l.nome ? 'nome-' + l.nome : ''}">${esc(p.name)}</b>${l.titolo ? `<small>${esc(l.titolo)}</small>` : ''}</div>`;
  };
  const data = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const o = H.openOverlay('foto', `<div class="foto"><div class="fo-cornice"><div class="fo-set">
      ${due ? `<div class="fo-fila dietro">${dietro.map(posa).join('')}</div>` : ''}<div class="fo-fila">${davanti.map((p, i) => posa(p, i + dietro.length)).join('')}</div>
    </div><div class="fo-dida"><b>CACIARA</b><span>${esc(data)}</span></div></div>
    <div class="fo-conto"></div><div class="fo-flash"></div></div>`);
  const conto = o.querySelector('.fo-conto');
  H.musica?.attenua?.(.4);
  for (const n of ['Sorridete!', '3', '2', '1']) {
    if (H.S.overlay !== 'foto') return;
    conto.textContent = n; conto.classList.remove('pop'); void conto.offsetWidth; conto.classList.add('pop');
    H.sfx.click?.();
    await pausa(n === 'Sorridete!' ? 1400 : 900);
  }
  conto.textContent = '';
  o.querySelector('.foto').classList.add('scattata');
  H.sfx.speciale?.('selfie');
  H.musica?.attenua?.(1);
  inviaFoto(gente, data).catch(e => console.warn('foto', e));
  await Promise.race([pausa(15000), H.waitNext()]);
  H.svuotaAttese?.();
  if (H.S.overlay === 'foto') H.closeOverlay();
  H.rimandaLobby();
}
// la foto vera (canvas) → telefoni
const caricaImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; setTimeout(() => res(null), 4000); });
async function inviaFoto(gente, data) {
  const W = 1600, Ht = 1150, c = document.createElement('canvas'); c.width = W; c.height = Ht;
  const g = c.getContext('2d');
  g.fillStyle = '#FFF8EE'; g.fillRect(0, 0, W, Ht);                                     // cornice polaroid
  const gr = g.createLinearGradient(0, 40, 0, 940); gr.addColorStop(0, '#3B1E6B'); gr.addColorStop(1, '#B23A8A');
  g.fillStyle = gr; g.beginPath(); g.roundRect(40, 40, W - 80, 900, 26); g.fill();
  const luce = g.createRadialGradient(W / 2, 860, 40, W / 2, 860, 700); luce.addColorStop(0, 'rgba(255,230,160,.45)'); luce.addColorStop(1, 'rgba(255,230,160,0)');
  g.fillStyle = luce; g.fillRect(40, 40, W - 80, 900);
  const font = (px, peso = 800) => `${peso} ${px}px Fredoka, Nunito, "Apple Color Emoji", sans-serif`;
  const due = gente.length > 6, dietro = due ? gente.slice(0, Math.floor(gente.length / 2)) : [], davanti = due ? gente.slice(dietro.length) : gente;
  const alto = gente.length <= 3 ? 840 : gente.length <= 6 ? 720 : 540;
  async function fila(lista, yPiedi, h) {
    const passo = Math.min(h * .42, (W - 160) / lista.length);
    const x0 = W / 2 - passo * (lista.length - 1) / 2;
    for (let i = 0; i < lista.length; i++) {
      const p = lista[i], av = normalizzaAvatar(p.avatar), s = av?.pg && pgSkin(av);
      const x = x0 + i * passo;
      if (s) { const img = await caricaImg(new URL('../' + s.img + (s.v ? '?v=' + s.v : ''), import.meta.url).href); if (img) g.drawImage(img, x - h / 2, yPiedi - h, h, h); }
      const fir = look(p.id).firmaE;   // 👑 firma del creatore sopra la testa
      if (fir) { g.font = font(Math.round(h * .17)); g.textAlign = 'center'; g.fillText(fir, x, yPiedi - h * .83); }
      g.font = font(Math.max(34, Math.round(h / 16))); g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = 'rgba(30,10,50,.75)'; g.strokeText(p.name, x, yPiedi + 6); g.fillStyle = '#fff'; g.fillText(p.name, x, yPiedi + 6);
    }
  }
  if (due) await fila(dietro, 600, alto * .8);
  await fila(davanti, 890, alto);
  g.textAlign = 'left'; g.fillStyle = '#2A1840'; g.font = font(64); g.fillText('📸 CACIARA', 70, 1060);
  g.textAlign = 'right'; g.fillStyle = '#7A6E8A'; g.font = font(38, 700); g.fillText(data, W - 70, 1055);
  const url = c.toDataURL('image/jpeg', .88);
  for (const p of gente) if (!p.local) H.manda(p.id, { t: 'foto', img: url });
}
