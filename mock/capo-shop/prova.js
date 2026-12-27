// MOCK capo lobby + shop: tutto finto, niente rete e niente salvataggi.
// Gli oggetti, i prezzi e le collezioni sono quelli veri (js/albo.js, solo letti).
import { esc, confetti } from '../../js/ui.js';
import { renderAvatar, renderBust } from '../../js/avatar.js';
import { NEGOZIO, COLLEZIONI, SET, IMPRESE, LIVELLI, classiLook } from '../../js/albo.js';

const $ = (s, r = document) => r.querySelector(s);
const vista = new URLSearchParams(location.search).get('v');

if (!vista && innerWidth > 900) {
  document.body.className = 'affianca';
  document.body.innerHTML = ['capo:👑 Capo lobby', 'shop:🛍️ Shop e guardaroba', 'admin:🛠️ Pannello admin'].map(x => x.split(':')).map(([v, t]) => `<figure><figcaption>${t}</figcaption><iframe src="?v=${v}" title="${t}"></iframe></figure>`).join('');
} else avvia();

function avvia() {
  const io = { nome: 'MARCO', avatar: { pg: 'marco', skin: 'base' } };
  $('#me-av').innerHTML = renderBust(io.avatar, { size: 44 }); $('#me-name').textContent = io.nome;

  // niente avvisi "mandato alla TV" (Marco, 27/12): il tasto premuto fa un ✓ e basta
  let premuto = null;
  document.addEventListener('click', e => { const b = e.target.closest('button'), f = b?.closest('.foglio'); premuto = f ? [f, [...f.querySelectorAll('button')].indexOf(b)] : null; }, true);
  const segno = () => { const p = premuto; if (p) requestAnimationFrame(() => { const b = p[0].querySelectorAll('button')[p[1]]; if (!b) return; b.classList.remove('fatto'); void b.offsetWidth; b.classList.add('fatto'); setTimeout(() => b.classList.remove('fatto'), 700); }); };

  // ---------- finestrelle: si chiudono toccando fuori ----------
  function finestra(html, tocco) {
    const v = document.createElement('div'); v.className = 'velo'; v.innerHTML = `<div>${html}</div>`;
    v.onclick = e => { const b = e.target.closest('[data-k]'); if (e.target === v) v.remove(); else if (b && tocco(b.dataset.k, v) !== false) v.remove(); };
    document.body.appendChild(v); return v;
  }
  const chiedi = (titolo, testo, si, fai, cl = 'corallo') => finestra(`<h3>${titolo}</h3><p>${testo}</p><div class="due"><button class="btn panna" data-k="no">No</button><button class="btn ${cl}" data-k="si">${si}</button></div>`, k => { if (k === 'si') fai(); });

  // ============================================================
  //  👑 CAPO LOBBY
  // ============================================================
  const GIOCHI = [['quiz-lampo', '⚡', 'Quiz Lampo', '#FFC94A'], ['passaparola', '🎡', 'Passaparola', '#63B8FF'], ['tabu', '🤐', 'Tabù', '#FF8FB8'], ['cinque', '⏱️', '5 Secondi', '#FF7A6B'], ['sarabanda', '🎵', 'Sarabanda', '#B98BFF'],
    ['feud', '👨‍👩‍👧‍👦', 'Family Feud', '#FFAE6B'], ['impostore', '🕵️', 'Impostore', '#B98BFF'], ['chi', '🤔', 'Indovina Chi', '#63B8FF'], ['meme', '🖼️', 'Che Meme?', '#FFA45C'], ['party', '🎲', 'Caciara Party', '#FFD25C'],
    ['dj', '🎧', 'DJ Guerra', '#7FD3E8'], ['caso', '🔍', 'Caso Chiuso', '#7C8CFF'], ['bomba', '💣', 'Bomba!', '#FF6B4D'], ['fuga', '🚀', 'Fuga dal Pianeta', '#4FC3FF'], ['montagna', '🏔️', 'Sopravvi\u00ADvenza', '#7FD1AE'],
    ['prezzo', '💸', 'Prezzo Giusto', '#FFC93C'], ['pavimento', '🟦', 'Il Pavimento', '#4FA8FF'], ['spie', '🕶️', 'Spie', '#5AA9FF'], ['onda', '📡', 'Stessa onda', '#B784FF'], ['colore', '🎨', 'Che colore è?', '#FF7AC6'],
    ['mimo', '🎭', 'Il Mimo', '#FF9F5A'], ['tram', '🚋', 'Trauma del Tram', '#FF6F7D'], ['emoji', '🤩', 'Indovina Emoji', '#FF8FB8'], ['stage', '🎙️', 'Quiz di Fabio', '#FFC94A']].map(([id, e, nome, c]) => ({ id, e, nome, c }));
  // comandi veri di qualche gioco, fase per fase: il primo è il tasto grande
  const FASI = {
    tabu: [
      ['Tocca alla squadra ROSSA', ['▶️', 'Via! Parte il tempo'], [['🔁', 'Fai descrivere un altro'], ['👥', 'Modifica squadre']], 'Termina partita'],
      ['Si gioca', ['✅', 'Indovinata!', 'resta'], [['⏭️', 'Passo (2)', 'cielo'], ['🚨', 'BIP!', 'corallo'], ['⏹️', 'Chiudi il turno', 'panna', 'avanti']], 'Termina partita'],
      ['Turno finito', ['▶️', 'Tocca ai BLU'], [['👥', 'Modifica squadre']], 'Termina partita']],
    mimo: [
      ['Pronti a mimare', ['▶️', 'Via il tempo!'], [], 'Termina'],
      ['Si mima', ['✅', 'Indovinata!'], [['🗣️', 'Ha parlato', 'corallo'], ['⏱️', '+30 s'], ['🏳️', 'Si arrende']], 'Termina'],
      ['Mimo finito', ['▶️', 'Prossimo mimo'], [], 'Termina']],
    base: [
      ['Domanda 1', ['👁️', 'Mostra risposta'], [['⏭️', 'Salta domanda']], 'Termina gioco'],
      ['Risposta svelata', ['⏭️', 'Avanti'], [], 'Termina gioco']],
    buzzer: [['Ha premuto GAIA', ['✅', 'Giusto (+1 a GAIA)', 'resta'], [['❌', 'Sbagliato', 'corallo'], ['🔄', 'Riapri', 'lilla'], ['🔴', 'Chiudi i buzzer'], ['🥇', 'Solo il primo'], ['⭐', 'Punti: 1']], 'Fine']],
  };
  const st = { dove: 'lobby', gioco: GIOCHI[2], fase: 0, pausa: false, torneo: false, spett: false, vol: { m: 35, e: 50 } };
  let foglio = ['capo', 'shop', 'admin'].includes(vista) ? vista : null;   // quale foglio è aperto sotto la testata
  const fasi = () => FASI[st.gioco.id] || FASI.base;
  const barra = voci => `<div class="n-barra">${voci.map(([k, e, t, cl = '']) => `<button data-c="${k}" class="${cl}"><i>${e}</i>${t}</button>`).join('')}</div>`;
  const ora = (sotto, extra = '') => `<div class="c-chi" style="--gc:${st.gioco.c}"><i>${st.gioco.e}</i><div><b>${esc(st.gioco.nome)}</b><small>${sotto}</small></div>${extra}</div>`;
  const grande = (k, e, t, cl = 'menta') => `<button class="btn ${cl} c-go" data-c="${k}"><i>${e}</i><span>${t}</span></button>`;
  const GIU = () => [['pausa', st.pausa ? '▶️' : '⏸️', st.pausa ? 'Riprendi' : 'Pausa', st.pausa ? 'acceso' : ''], ['classifica', '📊', 'Classifica', st.dove === 'classifica' ? 'on' : ''], ['lobby', '🏠', 'Lobby']];

  function disegnaCapo() {
    const box = $('#capo'); box.hidden = foglio !== 'capo'; if (box.hidden) return;
    let h = '';
    if (st.dove === 'lobby') {
      h += `<div class="c-ora carta">${ora('6 giocatori pronti', '<button class="c-caso carta" data-c="caso" aria-label="Gioco a caso">🎰</button><button class="c-caso carta" data-c="griglia" aria-label="Tutti i giochi sulla TV">📺</button>')}<button class="btn menta c-go" data-c="inizia">▶ Inizia</button></div>
        <div class="c-giochi">${GIOCHI.map(g => `<button class="c-g carta ${g === st.gioco ? 'on' : ''}" data-g="${g.id}" style="--gc:${g.c}"><i>${g.e}</i><small>${esc(g.nome)}</small></button>`).join('')}</div>`
        + barra([['torneo', '🏆', 'Torneo', st.torneo ? 'acceso' : ''], ['foto', '📸', 'Foto'], ['wrapped', '🎁', 'Wrapped'], ['buzzer', '🔔', 'Buzzer']]);
    } else if (st.pausa) h += `<div class="c-gioco"><div class="c-ora carta">${ora('In pausa')}</div>${grande('pausa', '▶️', 'Riprendi', 'giallo')}<div style="flex:1"></div></div>` + barra(GIU());
    else if (st.dove === 'classifica') h += `<div class="c-gioco"><div class="c-ora carta">${ora('Classifica sulla TV')}</div>${grande('chiudi-cl', '⏭️', 'Avanti')}<div style="flex:1"></div></div>` + barra(GIU());
    else if (st.dove === 'podio') h += `<div class="c-gioco"><div class="c-ora carta">${ora('Podio sulla TV')}</div>${grande('fine-podio', '⏭️', 'Avanti')}<div class="c-ctl"><button class="btn giallo" data-c="rivincita">🔁 Rivincita</button></div></div>` + barra(GIU());
    else {
      const [sotto, [e, t, resta], altri, fine] = fasi()[st.fase];
      h += `<div class="c-gioco"><div class="c-ora carta">${ora(sotto)}</div>${grande(resta ? 'fatto' : 'avanti', e, t)}
        ${altri.length ? `<div class="c-ctl">${altri.map(([e, t, cl = 'panna', k = 'fatto']) => `<button class="btn ${cl}" data-c="${k}" data-t="${esc(e + ' ' + t)}">${e} ${t}</button>`).join('')}</div>` : ''}
        <button class="c-fine" data-c="fine">🏁 ${fine}</button></div>` + barra(GIU());
    }
    box.innerHTML = h;
  }
  const CMD = {
        inizia: () => { st.dove = 'gioco'; st.fase = 0; },
    caso: () => { let g; do g = GIOCHI[Math.random() * GIOCHI.length | 0]; while (g === st.gioco); st.gioco = g; },
    avanti: () => { if (++st.fase >= fasi().length) st.fase = 0; },
    fatto: () => segno(),
    pausa: () => { st.pausa = !st.pausa; },
    classifica: () => { st.pausa = false; st.dove = st.dove === 'classifica' ? 'gioco' : 'classifica'; },
    'chiudi-cl': () => { st.dove = 'gioco'; },
    'fine-podio': () => { st.dove = 'lobby'; }, rivincita: () => CMD.inizia(),
    fine: () => { chiedi('Finire la partita?', 'Si va al podio.', '🏁 Finisci', () => { st.dove = 'podio'; disegna(); }); },
    lobby: () => { chiedi('Tornare alla lobby?', 'Il gioco in corso finisce.', '🏠 Lobby', () => { st.dove = 'lobby'; st.pausa = false; disegna(); }); },
    torneo: () => { if (!st.torneo) { st.torneo = true; segno(); } else finestra('<h3>🏆 Torneo in corso</h3><div class="due"><button class="btn cielo" data-k="c">📊 Classifica</button><button class="btn corallo" data-k="x">🏁 Chiudi torneo</button></div>', k => { if (k === 'x') { st.torneo = false; disegna(); } else segno(); }); },
    foto: () => segno(),
    wrapped: () => { chiedi('Chiudere la serata?', 'Parte la Wrapped sulla TV.', '🎁 Wrapped', () => segno(), 'menta'); },
    buzzer: () => { st.gioco = { id: 'buzzer', e: '🔔', nome: 'Buzzer', c: '#FF7A6B' }; CMD.inizia(); },
    griglia: () => segno(),
  };
  $('#capo').onclick = e => {
    const g = e.target.closest('[data-g]'), c = e.target.closest('[data-c]');
    if (g) st.gioco = GIOCHI.find(x => x.id === g.dataset.g); else if (c) CMD[c.dataset.c](c); else return;
    disegna();
  };

  // il telefono sotto, quello di sempre
  function disegnaTel() {
    const v = $('#view'), aspetta = st.dove === 'classifica' || st.dove === 'podio';
    v.innerHTML = st.dove === 'lobby'
      ? `<div class="finto">${renderAvatar(io.avatar, { size: 190, emote: 'saluta' })}<h1>Sei dentro!</h1><p>Aspetta che parta il gioco<br>e guarda la TV 📺</p><button class="btn panna">✏️ Cambia personaggio</button><button class="btn giallo" id="v-capo">🎮 Comandi da capo</button></div>`
      : `<div class="finto"><i>${st.pausa ? '☕' : aspetta ? '📺' : st.gioco.e}</i><h1>${st.pausa ? 'Pausa' : aspetta ? 'Guarda la TV' : esc(st.gioco.nome)}</h1><p>${st.pausa || aspetta ? '' : 'Qui c\'è il gioco normale:<br>il capo gioca come tutti'}</p></div>`;
    $('#aspetta')?.remove();
    if (st.dove !== 'lobby' && (aspetta || st.pausa)) {
      const d = document.createElement('div'); d.id = 'aspetta';
      d.innerHTML = `<button class="btn ${st.pausa ? 'giallo' : 'menta'}">${st.pausa ? '▶️ Riprendi' : '⏭️ Avanti'}</button>`;
      d.firstChild.onclick = () => { CMD[st.pausa ? 'pausa' : st.dove === 'podio' ? 'fine-podio' : 'chiudi-cl'](); disegna(); };
      document.body.appendChild(d);
    }
    if ($('#v-capo')) $('#v-capo').onclick = () => apri('capo');
  }
  // 😀 🛍️ 👑 in alto: aprono il foglio e lo richiudono (da aperto il tasto diventa ✕)
  const apri = f => { chiudiPil(); foglio = foglio === f ? null : f; sh.su = null; disegna(); if (foglio) { const b = $('#' + foglio); b.classList.remove('entra'); void b.offsetWidth; b.classList.add('entra'); } };
  $('#b-capo').onclick = () => apri(foglio === 'admin' ? 'admin' : 'capo'); $('#b-ng').onclick = () => apri('shop'); $('#b-em').onclick = () => segno();
  function disegnaTesta() {
    document.body.classList.toggle('aperto', !!foglio);
    for (const [id, f, e] of [['b-ng', 'shop', '🛍️'], ['b-capo', 'capo', '👑']]) { const su = foglio === f || (id === 'b-capo' && foglio === 'admin'); $('#' + id).classList.toggle('su', su); $('#' + id).textContent = su ? '✕' : e; }
    const p = foglio === 'shop' && sh.su && og(sh.su), t = (p?.tipo === 'tema' && p) || og(b.indossa.tema);   // provi un tema = lo vedi su tutto il telefono
    document.body.className = document.body.className.replace(/\s*tematel-\S+/g, '') + (t ? ' tematel-' + t.css : '');
  }

  // ---------- pillola ⚙️: quella di oggi, più 🛠️ ----------
  const voci = () => [[ 'spett', st.spett ? '🙋' : '👀', 'Spettatore'], ['admin', '🛠️', 'Pannello admin'], st.dove !== 'lobby' && ['pausa', st.pausa ? '▶️' : '⏸️', 'Pausa'], ['e', '🔔', 'Volume emote'], ['m', '🎵', 'Volume musica'], st.dove === 'lobby' && ['voto', '🗳️', 'Rifai la votazione']].filter(Boolean);
  function chiudiPil() { const t = $('#capo-pillola:not(.chiude)'); if (t) { t.classList.add('chiude'); setTimeout(() => t.remove(), 240); } }
  $('#b-pil').onclick = () => {
    if ($('#capo-pillola:not(.chiude)')) return chiudiPil();
    $('#capo-pillola')?.remove();
    const t = document.createElement('div'); t.id = 'capo-pillola';
    t.innerHTML = voci().map(([k, e, l]) => `<button data-m="${k}" class="${st.vol[k] !== undefined ? 'ico-vol' : ''} ${st.vol[k] === 0 ? 'zero' : ''}" aria-label="${l}" title="${l}">${e}</button>`).join('') + '<div class="cp-slider"><div class="cp-bin"><input type="range" min="0" max="100" aria-label="Volume"></div><small></small></div>';
    document.body.appendChild(t);
    const r = $('input', t); let vol = null;
    const scrivi = () => { $('small', t).textContent = r.value + '%'; $('.su', t)?.classList.toggle('zero', r.value === '0'); };
    r.oninput = () => { st.vol[vol] = +r.value; scrivi(); };
    t.onclick = e => {
      const k = e.target.closest('[data-m]')?.dataset.m; if (!k) return;
      if (st.vol[k] !== undefined) { vol = vol ? null : k; t.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('su', x.dataset.m === vol)); t.classList.toggle('slider', !!vol); if (vol) { r.value = st.vol[vol]; scrivi(); } return; }
      chiudiPil();
      if (k === 'admin') { if (foglio !== 'admin') apri('admin'); }
      else if (k === 'pausa') { st.pausa = !st.pausa; disegna(); }
      else if (k === 'spett') { st.spett = !st.spett; segno(); }
      else chiedi('Nuova votazione?', 'Potresti non essere più il capo!', '🗳️ Votiamo', () => segno(), 'menta');
    };
  };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#capo-pillola, #b-pil')) chiudiPil(); }, true);

  // ============================================================
  //  🛠️ PANNELLO DEL CREATORE: scegli chi, poi cosa
  // ============================================================
  const GENTE = [['marco', 'MARCO', 420, 1], ['gaia', 'GAIA', 185, 1], ['fabio', 'FABIO', 90, 1], ['chiara', 'CHIARA', 260, 1], ['luca', 'LUCA', 35, 0], ['giulia', 'GIULIA', 140, 1], ['franci', 'FRANCI', 75, 0], ['anna', 'ANNA', 310, 1]].map(([id, nome, monete, pin]) => ({ id, nome, monete, pin: !!pin, sudoku: false }));
  GENTE[0].capo = true; GENTE[0].io = true;
  const ad = { tab: 'gente', chi: 'gaia', muto: false, mia: false, titolo: 'Il Boss', fumetto: 'Oggi vinco io 😎' };
  function disegnaAdmin() {
    const box = $('#admin'); box.hidden = foglio !== 'admin'; if (box.hidden) return;
    const y = $('.a-gio', box)?.scrollTop || 0, bt = (k, t, cl = 'panna', x = '') => `<button class="btn ${cl}" data-a="${k}" ${x}>${t}</button>`;
    const alt = (k, e, t, cl = '') => `<button data-a="${k}" class="${cl}"><i>${e}</i>${t}</button>`;
    let h;
    if (ad.tab === 'gente') {
      const g = GENTE.find(x => x.id === ad.chi);
      h = `<div class="a-gio">${[null, ...GENTE].map(p => p ? `<button class="a-g carta ${p.id === ad.chi ? 'on' : ''}" data-chi="${p.id}">${renderBust({ pg: p.id, skin: 'base' }, { size: 52, animato: false })}<b>${p.nome}</b><small>${p.monete} 💰</small>${p.capo ? '<em>👑</em>' : ''}</button>` : `<button class="a-g carta ${ad.chi ? '' : 'on'}" data-chi=""><i>👥</i><b>TUTTI</b><small>${GENTE.length} in gioco</small></button>`).join('')}</div>
        <div class="a-fai carta"><div class="a-chi">${g ? renderBust({ pg: g.id, skin: 'base' }, { size: 44, animato: false }) : ''}<div><b>${g ? g.nome : 'TUTTI'}</b><small>${g ? `${g.monete} 💰 · ${g.pin ? '🔑 PIN' : 'niente PIN'}` : 'Un regalo per ognuno'}</small></div></div>
        ${g ? `<div class="a-mon">${bt('monete', '−50 💰', 'panna', 'data-n="-50"')}${bt('monete', '+50 💰', 'giallo', 'data-n="50"')}${bt('monete', '+200 💰', 'giallo', 'data-n="200"')}</div>
        <div class="a-alt">${alt('regalo', '🎁', 'Regalo')}${g.capo ? '' : alt('capo', '👑', 'Capo')}${g.pin ? alt('sudoku', '🧩', 'Sudoku', g.sudoku ? 'on' : '') + alt('pin', '🔑', 'Via PIN') : ''}${g.io ? '' : alt('via', '🚪', 'Togli', 'rosso')}</div>` : bt('tutti', '+50 💰 a tutti', 'giallo')}</div>`;
    } else if (ad.tab === 'tv') h = `<div class="a-pag"><div class="a-sez carta"><b>📣 Annuncio</b><div class="a-scr"><input id="ad-ann" maxlength="80" placeholder="Scrivi un messaggio…">${bt('annuncio', 'Manda', 'giallo')}</div></div>
        <div class="a-sez carta"><b>🌧️ Fai piovere</b><div class="a-emo">${['🎉', '💰', '❤️', '🔥', '😂', '🍕', '⭐', '👑', '💩', '🎈'].map(e => `<button data-a="pioggia">${e}</button>`).join('')}</div></div>
        <div class="a-due">${bt('coriandoli', '🎊 Coriandoli', 'rosa')}${bt('dico', '🎨 Cambia tema', 'lilla')}</div></div>`;
    else if (ad.tab === 'serata') h = `<div class="a-pag"><div class="a-sez carta"><b>${st.dove === 'lobby' ? '🏠 Siete in lobby' : `${st.gioco.e} ${esc(st.gioco.nome)}`}</b><div class="a-due">${st.dove === 'lobby' ? bt('dico', '🎰 Gioco a caso', 'giallo') + bt('dico', '📸 Foto ricordo', 'cielo') + bt('wrapped', '🎁 Wrapped', 'lilla') : bt('pausa', st.pausa ? '▶️ Riprendi' : '⏸️ Pausa', 'giallo') + bt('lobby', '🏠 Lobby', 'corallo')}</div></div>
        <div class="a-sez carta"><b>🎵 Audio</b><div class="a-due">${bt('mia', ad.mia ? '🎮 Musica del gioco' : '🍎 Metto la mia', ad.mia ? 'menta' : 'panna')}${bt('muto', ad.muto ? '🔔 Riaccendi emote' : '🔕 Zitte le emote', ad.muto ? 'menta' : 'panna')}</div></div>
        <div class="a-sez carta"><b>🔧 Stanza</b><div class="a-due">${bt('aggiorna', '🔄 Aggiorna tutti')}${bt('codice', '🔑 Nuovo codice')}</div></div></div>`;
    else h = `<div class="a-pag"><div class="palco carta" style="padding-bottom:6px"><div class="scena">${scena({ tipo: 'fumetto', id: null }, { titolo: '✍️ ' + ad.titolo, fumetto: ad.fumetto })}</div></div>
        <div class="a-sez carta"><b>🏷️ Titolo sotto il nome</b><div class="a-scr"><input id="ad-titolo" data-t="titolo" maxlength="30" value="${esc(ad.titolo)}">${bt('salva', 'Salva', 'giallo')}</div></div>
        <div class="a-sez carta"><b>💬 Frase del fumetto</b><div class="a-scr"><input id="ad-fumetto" data-t="fumetto" maxlength="60" value="${esc(ad.fumetto)}">${bt('salva', 'Salva', 'giallo')}</div></div></div>`;
    box.innerHTML = h + `<div class="n-barra">${[['gente', '👥', 'Giocatori'], ['tv', '📺', 'Sulla TV'], ['serata', '🎮', 'Serata'], ['io', '✍️', 'Le tue frasi']].map(([k, e, t]) => `<button data-tab="${k}" class="${k === ad.tab ? 'on' : ''}"><i>${e}</i>${t}</button>`).join('')}</div>`;
    if ($('.a-gio', box)) $('.a-gio', box).scrollTop = y;
  }
  const sicuro = (t, x, si, fai) => { chiedi(t, x, si, () => { fai(); disegna(); }); };
  const AD = {
    monete: (g, x) => { g.monete = Math.max(0, g.monete + +x.dataset.n); }, tutti: () => sicuro('Regalare 50 💰 a tutti?', '', 'Sì, offro io', () => GENTE.forEach(g => { g.monete += 50; })),
    regalo: () => segno(), capo: g => { GENTE.forEach(x => { x.capo = x === g; }); }, sudoku: g => { g.sudoku = !g.sudoku; },
    pin: g => sicuro(`Azzerare il PIN di ${g.nome}?`, 'Ne sceglierà uno nuovo.', '🔑 Azzera', () => { g.pin = false; }), via: g => sicuro(`Togliere ${g.nome}?`, 'Esce dalla partita.', '🚪 Togli', () => { GENTE.splice(GENTE.indexOf(g), 1); ad.chi = 'marco'; }),
    annuncio: () => { const i = $('#ad-ann'); if (i.value.trim()) segno(); i.value = ''; return false; },
    pioggia: () => segno(), coriandoli: () => confetti({ count: 70, duration: 1600 }), dico: () => segno(),
    wrapped: () => CMD.wrapped(), pausa: () => { st.pausa = !st.pausa; }, lobby: () => CMD.lobby(), mia: () => { ad.mia = !ad.mia; }, muto: () => { ad.muto = !ad.muto; },
    aggiorna: () => sicuro('Ricaricare tutti?', 'TV, iPad e telefoni ripartono.', '🔄 Ricarica', () => {}), codice: () => sicuro('Cambiare codice?', 'La stanza avrà un codice nuovo.', '🔑 Cambia', () => {}),
    salva: () => { segno(); return false; },
  };
  $('#admin').onclick = e => {
    const c = e.target.closest('[data-chi]'), t = e.target.closest('[data-tab]'), a = e.target.closest('[data-a]');
    if (c) ad.chi = c.dataset.chi; else if (t) ad.tab = t.dataset.tab; else if (!a || AD[a.dataset.a](GENTE.find(x => x.id === ad.chi), a) === false) return;
    disegna();
  };
  $('#admin').oninput = e => { const t = e.target.dataset.t; if (!t) return; ad[t] = e.target.value; $('#admin .scena').innerHTML = scena({ tipo: 'fumetto', id: null }, { titolo: '✍️ ' + ad.titolo, fumetto: ad.fumetto }); };

  // ============================================================
  //  🛍️ SHOP E GUARDAROBA
  // ============================================================
  const TIPI = { cornice: '🖼️ Cornici', nome: '🌈 Nome', mossa: '💃 Movenze', titolo: '🏷️ Titoli', animale: '🐾 Animali', podio: '🏆 Podio', tema: '📱 Tema', scatola: '🎁 Scatole', aura: '✨ Aure', sfondo: '🎨 Sfondo', fumetto: '💬 Fumetti', festa: '🎆 Festa', firma: '👑 Firma' };
  const LIV = ['comune', 'raro', 'epico', 'leggendario', 'creatore'];
  const og = id => NEGOZIO.find(o => o.id === id);
  const b = { monete: 420, indossa: { cornice: 'f-fuoco', nome: 'n-oro', mossa: 'm-dondola', titolo: 't-boomer', animale: 'a-gattino' },
    possiede: ['f-fuoco', 'f-ghiaccio', 'f-lava', 'f-bronzo', 'f-argento', 'n-oro', 'n-argento', 'n-neon', 'm-dondola', 'm-disco', 't-boomer', 't-nerd', 't-maranza', 'a-gattino', 'a-cagnolino', 'p-oro', 'p-neve', 'h-fragola', 'u-scintille', 'x-pizza'].filter(og) };
  const sh = { tab: 'negozio', tipo: 'cornice', su: null };
  const mio = o => b.possiede.includes(o.id), messo = o => b.indossa[o.tipo] === o.id;
  const pet = o => `<i class="pet pet-${o.anim || 'salta'}"${o.tinta ? ` style="filter:${o.tinta}"` : ''}>${o.e}</i>`;
  const seiI = '<i></i>'.repeat(6);
  const mini = o => ({
    cornice: () => `<span class="ng-cor cornice-${o.css}"><i>${o.e}</i></span>`, nome: () => `<span class="ng-nome nome-${o.css}"><i><b>${io.nome}</b></i></span>`,
    mossa: () => `<span class="ng-mossa mossa-${o.css}"><i>${o.e}</i></span>`, podio: () => `<span class="ng-pod podio-${o.css}"><b>1</b></span>`,
    tema: () => `<span class="ng-tel tematel-${o.css}"><i>${o.e}</i></span>`, animale: () => `<span class="ng-pet">${pet(o)}</span>`, titolo: () => '',
    sfondo: () => `<span class="ng-sfo sfondo-${o.css}"><i>${o.e}</i></span>`, fumetto: () => `<span class="ng-fum"><i>${esc(o.frase)}</i></span>`,
  }[o.tipo] || (() => `<span class="e">${o.e}</span>`))();
  // quello che hai addosso + l'oggetto che stai provando
  function lookDi(prova) {
    const i = { ...b.indossa }; if (prova && prova.tipo !== 'scatola') i[prova.tipo] = prova.id;
    const l = {}; for (const [t, id] of Object.entries(i)) { const o = og(id); if (o) l[t] = o.css || o; }
    if (i.titolo) l.titolo = `${og(i.titolo).e} ${og(i.titolo).nome}`;
    l.animale = i.animale && og(i.animale); l.fumetto = i.fumetto && og(i.fumetto).frase; l.firma = i.firma && og(i.firma).e;
    const set = SET.find(s => s.pezzi.every(p => Object.values(i).includes(p))); if (set) l.set = set.id;
    return l;
  }
  function scena(p, extra) {
    const l = { ...lookDi(p), ...extra }, t = p?.tipo;
    if (t === 'scatola') return `<div class="s-box">${p.e}</div>`;
    if (t === 'podio' || t === 'festa') return `<div class="s-podio ${l.podio ? 'podio-' + l.podio : ''}">${l.festa && t === 'festa' ? `<div class="festa festa-${l.festa}">${'<i></i>'.repeat(9)}</div>` : ''}${renderAvatar(io.avatar, { size: 128, emote: 'esulta' })}<div class="blk"><span>1</span></div></div>`;
    if (t === 'tema') return `<div class="s-tel"><span class="ng-tel tematel-${p.css}"></span><div>${renderAvatar(io.avatar, { size: 78 })}Sei dentro!</div></div>`;
    if (t === 'firma') return `<div class="s-foto"><div><i>${p.e}</i>${renderAvatar(io.avatar, { size: 112 })}</div></div>`;
    const d = innerHeight <= 600 ? 66 : innerHeight <= 700 ? 88 : 116;
    return `<div class="pl ${classiLook(l)}">${l.aura ? `<span class="aura aura-${l.aura}">${seiI}</span>` : ''}<div class="bub">${renderBust(io.avatar, { size: d })}</div>${l.animale ? pet(l.animale) : ''}${l.fumetto ? `<div class="fumetto">${esc(l.fumetto)}</div>` : ''}<div class="nm"><span>${io.nome}</span></div><div class="tit">${esc(l.titolo || '')}</div></div>`;
  }
  const fonte = o => o.raro ? '💎 Solo nelle scatole' : o.premio ? '🏆 Premio collezione' : o.impresa ? '🎯 Premio impresa' : '';
  const prezzo = o => o.solo ? 'Gratis' : fonte(o) ? fonte(o).split(' ')[0] : o.prezzo + ' 💰';
  function riga(p) {
    if (!p) return `<div><b>Il tuo look</b><small>Tocca qualcosa per provarlo</small></div>`;
    const lv = LIVELLI[p.liv];
    let sotto = `<small class="liv" style="--lc:${lv.col}">${lv.nome}</small>`, tasto;
    if (p.tipo === 'scatola') { tasto = ['compra', `Apri · ${p.prezzo} 💰`, 'giallo', b.monete < p.prezzo]; sotto = '<small>Dentro c\'è una cosa che non hai</small>'; }
    else if (mio(p)) tasto = messo(p) ? ['togli', 'Togli', 'panna'] : ['indossa', 'Indossa', 'menta'];
    else if (fonte(p)) { sotto = `<small>${fonte(p)}</small>`; tasto = p.raro ? ['scatole', '🎁 Scatole', 'lilla'] : ['collezioni', 'Come si vince', 'lilla']; }
    else if (!p.solo && b.monete < p.prezzo) { sotto = `<small>Ti mancano ${p.prezzo - b.monete} 💰</small>`; tasto = ['no', `${p.prezzo} 💰`, 'giallo', true]; }
    else tasto = ['compra', p.solo ? 'Prendi' : `Compra · ${p.prezzo} 💰`, 'giallo'];
    return `<div><b>${esc(p.nome)}</b>${sotto}</div><button class="btn ${tasto[2]}" data-s="${tasto[0]}" ${tasto[3] ? 'disabled' : ''}>${tasto[1]}</button>`;
  }
  const inLista = t => NEGOZIO.filter(o => o.tipo === t && (sh.tab === 'guardaroba' ? mio(o) && t !== 'scatola' : t === 'scatola' || !mio(o))).sort((x, y) => LIV.indexOf(x.liv) - LIV.indexOf(y.liv) || (x.prezzo || 0) - (y.prezzo || 0));
  function lista() {
    const l = inLista(sh.tipo);
    return `<div class="lista ${/^(nome|titolo|fumetto)$/.test(sh.tipo) ? 'larga' : ''}">${l.map(o => `<button class="o carta t-${o.tipo} ${sh.su === o.id ? 'on' : ''} ${mio(o) && messo(o) ? 'su' : ''} ${!mio(o) && (fonte(o) || (!o.solo && b.monete < o.prezzo)) ? 'no' : ''}" data-o="${o.id}" style="--lc:${LIVELLI[o.liv].col}">${mini(o)}<b>${o.tipo === 'titolo' ? o.e + ' ' : ''}${esc(o.nome)}</b>${mio(o) ? messo(o) ? '<small>Indossato</small>' : '' : `<small>${prezzo(o)}</small>`}</button>`).join('') || '<div class="vuoto">Hai già tutto di questo tipo! 🎉</div>'}</div>`;
  }
  const nomeDi = id => { const o = og(id); return o ? `${o.e} ${o.nome}` : id; };
  function disegnaShop(tieni) {
    const box = $('#shop'); box.hidden = foglio !== 'shop'; if (box.hidden) return;
    const y = tieni ? $('.lista', box)?.scrollTop : 0, x = $('.tipi', box)?.scrollLeft || 0;
    const T = { negozio: ['🛍️', 'Shop'], guardaroba: ['👗', 'Guardaroba'], collezioni: ['🏆', 'Collezioni'], stats: ['📊', 'Tu'] };
    let h = '';
    if (sh.tab === 'negozio' || sh.tab === 'guardaroba') {
      const tipi = Object.keys(TIPI).filter(t => inLista(t).length || (sh.tab === 'negozio' && t === sh.tipo));
      if (!tipi.includes(sh.tipo)) sh.tipo = tipi[0];
      const p = sh.su && og(sh.su);
      h += `<div class="palco carta"><span class="mon">${b.monete} 💰</span><div class="scena">${scena(p)}</div><div class="p-riga">${riga(p)}</div></div>
        <div class="tipi">${tipi.map(t => `<button data-tipo="${t}" class="${t === sh.tipo ? 'on' : ''}">${TIPI[t]}</button>`).join('')}</div>${lista()}`;
    } else if (sh.tab === 'collezioni') {
      const fila = (e, nome, sotto, n, tot, premio) => `<button class="col carta ${n >= tot ? 'ok' : ''}" ${premio ? `data-premio="${premio}"` : ''}><i>${e}</i><div><b>${esc(nome)}</b><u style="--p:${n / tot * 100}%"></u><small>${sotto}</small></div><em>${n >= tot ? '✓' : `${n}/${tot}`}</em></button>`;
      const ha = c => c.pezzi.filter(id => b.possiede.includes(id)).length;
      h += `<div class="scorri"><h3>Collezioni</h3>${COLLEZIONI.map(c => fila(c.e, c.nome, 'Premio: ' + esc(nomeDi(c.premio)), ha(c), c.pezzi.length, c.premio)).join('')}
        <h3>Set a tema</h3>${SET.map(c => fila(c.e, c.nome, c.pezzi.map(id => og(id)?.e).join(' '), ha(c), c.pezzi.length)).join('')}
        <h3>Imprese</h3>${IMPRESE.map((m, i) => { const pr = NEGOZIO.find(o => o.impresa === m.id); return fila(m.e, m.nome, pr ? 'Premio: ' + esc(nomeDi(pr.id)) : '', Math.min(m.ob, Math.round(m.ob * [.7, .3, 1, .2][i % 4])), m.ob, pr?.id); }).join('')}</div>`;
    } else h += `<div class="numeri">${[['24', 'Partite'], ['7', 'Vittorie'], ['15', 'Podi'], ['4', 'Serate'], ['3', 'Vinte di fila'], ['2', 'Volte ultimo'], ['318', 'Punti'], [`${b.possiede.length}`, 'Oggetti'], ['0', 'Collezioni']].map(([n, t]) => `<div class="carta"><b>${n}</b><small>${t}</small></div>`).join('')}
        <div class="carta r"><i>🤐</i>Gioco preferito: Tabù</div><div class="carta r"><i>😈</i>La tua nemesi: GAIA</div><div class="carta r"><i>🏅</i>Medaglie: 5</div></div>`;
    h += `<div class="n-barra">${Object.entries(T).map(([k, [e, t]]) => `<button data-tab="${k}" class="${k === sh.tab ? 'on' : ''}"><i>${e}</i>${t}</button>`).join('')}</div>`;
    box.innerHTML = h;
    const l = $('.lista', box), c = $('.tipi', box);
    if (l) l.scrollTop = y || 0;
    if (c) { c.scrollLeft = x; const s = $('.on', c); if (s.offsetLeft < c.scrollLeft + 14 || s.offsetLeft + s.offsetWidth > c.scrollLeft + c.clientWidth - 14) c.scrollLeft = s.offsetLeft - 60; }
  }
  // toccando un oggetto cambiano solo il palco e il bordo: la lista resta ferma dov'è
  function prova(id) {
    sh.su = sh.su === id ? null : id;
    const p = sh.su && og(sh.su);
    $('#shop .scena').innerHTML = scena(p); $('#shop .p-riga').innerHTML = riga(p);
    document.querySelectorAll('#shop [data-o]').forEach(x => x.classList.toggle('on', x.dataset.o === sh.su));
    disegnaTesta();
  }
  const FAI = {
    indossa: p => { b.indossa[p.tipo] = p.id; }, togli: p => { delete b.indossa[p.tipo]; sh.su = null; },
    scatole: () => { sh.tab = 'negozio'; sh.tipo = 'scatola'; sh.su = null; }, collezioni: () => { sh.tab = 'collezioni'; sh.su = null; },
    compra: p => {
      b.monete -= p.solo ? 0 : p.prezzo;
      if (p.tipo === 'scatola') { const c = NEGOZIO.filter(o => !mio(o) && !o.solo && !o.premio && !o.impresa && o.tipo !== 'scatola'); p = c[Math.random() * c.length | 0]; sh.tipo = p.tipo; sh.su = p.id; }
      b.possiede.push(p.id); b.indossa[p.tipo] = p.id; confetti({ count: 70, duration: 1600 });
    },
  };
  $('#shop').onclick = e => {
    const q = s => e.target.closest(`[data-${s}]`)?.dataset[s];
    if (q('o')) return prova(q('o'));
    if (q('tipo')) { sh.tipo = q('tipo'); sh.su = null; return disegna(); }
    if (q('tab')) { sh.tab = q('tab'); sh.su = null; return disegna(); }
    if (q('premio')) { const o = og(q('premio')); sh.tab = mio(o) ? 'guardaroba' : 'negozio'; sh.tipo = o.tipo; sh.su = o.id; disegna(); return $(`#shop [data-o="${o.id}"]`)?.scrollIntoView({ block: 'center' }); }
    const s = q('s'); if (!s) return;
    FAI[s](sh.su && og(sh.su)); disegna();
  };

  // ---------- striscia di prova in alto ----------
  function disegnaProva() {
    const voci = foglio === 'shop' ? [] : [['lobby', 'Lobby'], ['gioco', 'In gioco'], ['classifica', 'Classifica'], ['podio', 'Podio']];
    $('#prova').innerHTML = `<span>PROVA</span>${voci.map(([k, t]) => `<button data-p="${k}" class="${st.dove === k ? 'on' : ''}">${t}</button>`).join('')}`;
  }
  $('#prova').onclick = e => { const k = e.target.dataset.p; if (!k) return; st.dove = k; st.pausa = false; st.fase = 0; disegna(); };
  function disegna() { disegnaTesta(); disegnaProva(); disegnaTel(); disegnaCapo(); disegnaShop(true); disegnaAdmin(); }
  disegna();
  window.__mock = { st, sh, b, disegna };
}
