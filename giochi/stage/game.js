// ============================================================
//  IL QUIZ DI FABIO 🎙️ (22/12/2026, richiesta di Marco)
//  Sette stage, ogni concorrente ha le SUE domande sulla materia
//  in cui è ferrato. Fabio presenta dal pannello game master:
//  legge, vede le risposte, fa partire il tempo e segna tutto lui.
//  I concorrenti rispondono a VOCE: il telefono serve solo per le emote
//  (e in finale per scrivere le 15 risposte secche).
//  Le domande arrivano da un foglio Excel caricato sulla TV
//  (foglio.js) e restano in quel browser: MAI nel repo, è pubblico.
//  Lo stesso set si può rigiocare quante volte si vuole.
// ============================================================

import { leggiFile, salvaSet, caricaSet, chiaveFile, PUNTI_BASE } from './foglio.js';

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const STAGE = [1, 2, 3, 4, 5, 6, 7];
const LETTERE = ['A', 'B', 'C', 'D'];
const LIVELLI = { facile: { nome: 'FACILE', e: '🟢' }, media: { nome: 'MEDIA', e: '🟡' }, difficile: { nome: 'DIFFICILE', e: '🔴' } };
const segno = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const mescola = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const leggi = (k, base) => { try { return JSON.parse(localStorage.getItem(k)) ?? base; } catch (e) { return base; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.error(e); } };
const K_STATO = 'caciara-stage', K_FINALE = 'caciara-stage-finale';

export default {
  nome: 'Il Quiz di Fabio',
  corto: 'Quiz Fabio',
  icona: '🎙️',
  colore: '#FFC94A',
  descrizione: 'Sette stage, ognuno sulla materia che conosce meglio. Presenta Fabio, poi la finale per tutti!',
  collegamento: true,
  pannelloNuovo: true,          // iPad del game master: js/gm-nuovo.js
  minGiocatori: 2,
  puntiNegativi: true,          // la zona Mastromat può mandare sotto zero

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust, renderAvatar } = ctx;
    const SKIN = Object.keys((await ctx.loadJSON('../../personaggi/personaggi.json')).personaggi?.fabio?.skin || {});

    let abito = SKIN[0] || 'base';
    ({ abito = abito } = ctx.ricordo || {});
    ctx.ricorda(() => ({ abito }));

    let vivo = true, fase = 'impostazioni', attesa = null, set = null, errore = '', buono = '';
    let conc = [], stato = null, ora = null, guadagno = 0, fin = null, setScelto = null, duello = leggi(K_FINALE, false), rifai = false;   // duello = finale solo per i primi due, da 0 a 0 (la accende Fabio)
    const url = new Map();

    // ---------------- eventi: i tocchi di Fabio ----------------
    const evento = () => new Promise(r => { attesa = r; });
    const manda = e => { const r = attesa; attesa = null; r?.(e); };
    const $ = s => ctx.stage.querySelector(s);
    // i comandi sono tutti `segreto`: se Fabio si scollega, il capo lobby (che gioca) non deve vedere le risposte
    // vista = come li mette il pannello nuovo dell'iPad (js/gm-nuovo.js): titolo, stage fatti, carte dei giocatori
    const comandi = (l, vista = vistaStage()) => ctx.setControls(l.filter(Boolean).map(x => ({ style: 'panna', ...x, segreto: true })), vista);
    function vistaStage() {
      if (!ora) return null;
      const { c, n, s, i = 0 } = ora, ci = STAGE.filter(k => c.stage[k]);
      return { testa: `${chi(c)} · ${s.titolo}${s.q.length > 1 ? ` · ${i + 1} di ${s.q.length}` : ''}`, passi: ci, fatti: ci.filter(k => fatto(c, k) !== undefined), ora: n };
    }

    // ---------------- foto, audio, video ----------------
    function indirizzo(n) {
      if (/^https?:/i.test(n)) return { src: n, tipo: /\.(mp3|m4a|wav)(\?|$)/i.test(n) ? 'audio' : /\.(mp4|mov|webm)(\?|$)/i.test(n) ? 'video' : 'image' };
      const k = chiaveFile(n), b = set.media?.[k]; if (!b) return null;
      if (!url.has(k)) url.set(k, URL.createObjectURL(b));
      return { src: url.get(k), tipo: b.type.split('/')[0] };
    }
    function figura(n) {
      if (!n) return '';
      if (n.startsWith('emoji:')) return `<div class="st-fig finta">${esc(n.slice(6))}</div>`;
      const m = indirizzo(n);
      if (!m) return '<div class="st-fig finta">📷<small>Foto in arrivo</small></div>';
      if (m.tipo === 'audio') return `<div class="st-fig finta">🎵<audio src="${esc(m.src)}"></audio></div>`;
      if (m.tipo === 'video') return `<div class="st-fig"><video src="${esc(m.src)}" playsinline></video></div>`;
      return `<div class="st-fig"><img src="${esc(m.src)}" alt=""></div>`;
    }
    const cmdFigura = () => [
      $('.st-fig audio, .st-fig video') && { id: 'play', label: 'Play / Stop', icon: '⏯️' },
      $('.st-fig img') && { id: 'zoom', label: 'Foto grande / piccola', icon: '🔍' },
    ];
    // comandi uguali in tutte le domande; true = già fatto
    function comune(id, sec) {
      if (id === 'tempo') { ctx.timer.start(sec); sfx.whoosh(); return true; }
      if (id === 'play') { const m = $('.st-fig audio, .st-fig video'); if (m) m.paused ? m.play().catch(() => {}) : m.pause(); return true; }
      if (id === 'zoom') { $('.st')?.classList.toggle('zoom'); return true; }
      return false;
    }
    const fermaMedia = () => ctx.stage.querySelectorAll('audio, video').forEach(m => m.pause());

    // ---------------- Fabio sulla TV ----------------
    const fabio = (emote = 'idle', size = 250) => renderAvatar({ pg: 'fabio', skin: abito }, { size, emote });
    function umore(emote) { const f = $('.st-fabio'); if (f) f.innerHTML = fabio(emote); }

    // ============================================================
    //  IMPOSTAZIONI: caricare il foglio, chi è chi
    // ============================================================
    // si riprende anche con un foglio cambiato (un concorrente in più, una domanda corretta), se c'è ancora chi ha già giocato
    const ripresa = () => { const s = leggi(K_STATO, null), gia = Object.keys(s?.fatti || {}); return set && !set.dati.prova && (gia.length || Object.values(s?.punti || {}).some(Boolean)) && gia.every(n => set.dati.concorrenti.some(c => c.nome === n)) ? s : null; };

    function usa(s) {
      set = s; url.forEach(u => URL.revokeObjectURL(u)); url.clear();
      const liberi = [...ctx.players()], vecchi = ripresa()?.chi || {};
      const prendi = f => { const i = liberi.findIndex(f); return i < 0 ? null : liberi.splice(i, 1)[0].id; };
      conc = s.dati.concorrenti.map(c => ({ ...c, pid: null }));
      for (const c of conc) c.pid = prendi(p => p.id === vecchi[c.nome]);
      for (const c of conc) c.pid ||= prendi(p => norm(p.name) === norm(c.nome));
      for (const c of conc) c.pid ||= prendi(p => p.avatar?.pg === norm(c.nome).replace(/\W/g, ''));
      if (s.dati.prova) for (const c of conc) c.pid ||= prendi(() => true);
    }
    async function carica(files) {
      if (!files?.length || fase !== 'impostazioni') return;
      errore = buono = '';
      try {
        const { set: s, esito } = await leggiFile(files, set && !set.dati.prova ? set : await caricaSet());
        // se la TV non riesce a salvarlo si gioca lo stesso
        const salvato = await salvaSet(s).then(() => true, e => { console.warn(e); return false; });
        if (!vivo || fase !== 'impostazioni') return;
        const prima = set?.id === s.id ? conc.map(c => c.pid) : null;
        if (!salvato) ctx.toast('💾 Foglio non salvato: se ricarichi la TV va caricato di nuovo');
        usa(s); if (prima) conc.forEach((c, i) => c.pid = prima[i]);
        buono = esito; sfx.correct();
      } catch (e) { console.warn(e); errore = e.message; sfx.wrong(); }
      impostazioni();
    }
    function scegliFile() {
      const i = Object.assign(document.createElement('input'), { type: 'file', multiple: true, hidden: true, accept: '.xlsx,.zip,image/*,audio/*,video/*' });
      i.onchange = () => { carica([...i.files]); i.remove(); };
      i.oncancel = () => i.remove();
      document.body.append(i); i.click();   // fuori dalla pagina Safari può dimenticarselo
    }
    // file o cartella trascinati sulla TV (il Mac spesso apre lo zip da solo e resta una cartella)
    async function trascinati(dt) {
      const voci = [...dt.items].map(x => x.webkitGetAsEntry?.()).filter(Boolean), sciolti = [...dt.files], out = [];
      const apri = async v => {
        if (v.isFile) return out.push(await new Promise((si, no) => v.file(si, no)));
        const r = v.createReader();
        for (let l; (l = await new Promise((si, no) => r.readEntries(si, no))).length;) for (const x of l) await apri(x);
      };
      try { for (const v of voci) await apri(v); } catch (e) { console.warn(e); }
      carica(out.length ? out : sciolti);
    }
    async function prova() { errore = buono = ''; usa({ id: 'prova', dati: { punti: PUNTI_BASE, ...await ctx.loadJSON('prova.json') } }); impostazioni(); }

    // finale per tutti (di solito) o solo per i primi due: Fabio la cambia prima di cominciare o tra uno stage e l'altro
    const cmdModo = () => ({ id: 'modo', breve: duello ? 'Finale: primi due' : 'Finale: tutti', label: duello ? 'Finale: solo i primi due (tocca per cambiare)' : 'Finale: giocano tutti (tocca per cambiare)', icon: duello ? '⚔️' : '👥', style: 'cielo' });
    function cambiaModo() { duello = !duello; if (!set?.dati.prova) scrivi(K_FINALE, duello); sfx.click(); }

    // chi fa quale set: Fabio tocca il set e poi il giocatore. Se quello ne aveva già un altro, i due si scambiano
    const chi = c => ctx.player(c.pid)?.name || c.nome;
    // un set già finito lascia il posto al nuovo, senza scambio
    const chiuso = k => { const f = (stato || ripresa())?.fatti[k.nome]; return !!f && STAGE.every(n => !k.stage[n] || f[n] !== undefined); };
    function assegna(c, pid) { const altro = pid && conc.find(k => k !== c && k.pid === pid); if (altro) altro.pid = chiuso(altro) ? null : c.pid; c.pid = pid || null; }
    function cmdSet(liberi) {
      const c = liberi.includes(setScelto) ? setScelto : null;
      if (!c) return liberi.map(k => ({ id: 'a:' + conc.indexOf(k), pid: k.pid, nome: `Set ${k.nome}`, sotto: k.pid && ctx.player(k.pid) ? 'lo fa ' + chi(k) : 'nessuno', label: `Set ${k.nome}: ${k.pid && ctx.player(k.pid) ? 'lo fa ' + chi(k) : 'nessuno'}`, icon: k.pid ? '📱' : '❓', style: 'panna' }));
      return [
        ...ctx.players().filter(p => !conc.some(k => k.pid === p.id && !liberi.includes(k) && !chiuso(k))).map(p => { const suo = conc.find(k => k.pid === p.id); return { id: 'g:' + p.id, pid: p.id, nome: p.name, sotto: suo && suo !== c ? `ora ha ${suo.nome}` : '', label: `${p.name}${suo && suo !== c ? ` (ora ha ${suo.nome})` : ''}`, icon: suo === c ? '👉' : '👤', style: suo === c ? 'giallo' : 'cielo' }; }),
        c.pid && { id: 'g:', nome: 'Nessuno', label: 'Nessuno', icon: '🚫' }, { id: 'set-no', label: 'Indietro', icon: '↩️' },
      ];
    }
    function toccaSet(id, liberi) {
      if (id.startsWith('a:') && liberi.includes(conc[+id.slice(2)])) { const c = conc[+id.slice(2)]; setScelto = setScelto === c ? null : c; return true; }
      if (id === 'set-no') { setScelto = null; return true; }
      if (id.startsWith('g:') && liberi.includes(setScelto)) { const pid = id.slice(2); if (pid && (!ctx.player(pid) || conc.some(k => k.pid === pid && !liberi.includes(k) && !chiuso(k)))) return true; assegna(setScelto, pid); setScelto = null; return true; }
      return false;
    }
    const inGioco = () => conc.filter(c => c.pid && ctx.player(c.pid));
    const pronto = () => !!set && inGioco().length > 0;

    function impostazioni() {
      if (!vivo) return;
      fase = 'impostazioni'; ctx.setQuestion(null);
      const nomeDi = c => ctx.player(c.pid)?.name;
      if (!conc.includes(setScelto)) setScelto = null;
      ctx.stage.innerHTML = `<div class="st st-setup">
        <div class="st-sin"><div class="st-fabio-g">${fabio('saluta', 380)}</div></div>
        <div class="st-des">
          <h1 class="st-logo">Il Quiz di Fabio</h1>
          ${set ? `<div class="st-conc ${conc.length > 10 ? 'folla' : ''}">${conc.map((c, i) => `<button data-az="a:${i}" class="${c === setScelto ? 'scelto' : c.pid && ctx.player(c.pid) ? '' : 'vuoto'}">${c.pid && ctx.player(c.pid) ? renderBust(ctx.player(c.pid).avatar, { size: 58 }) : '<i>❓</i>'}<span><b>${esc(c.nome)}</b><small>${esc(c.categoria || '')}</small></span><em>${nomeDi(c) ? `📱 ${esc(nomeDi(c))}` : 'chi è?'}</em></button>`).join('')}</div>${setScelto ? `<div class="st-chi-fa"><b>Chi fa il set ${esc(setScelto.nome)}?</b>${cmdSet(conc).filter(Boolean).map(x => `<button class="btn ${x.style || 'panna'}" data-az="${esc(x.id)}">${x.icon} ${esc(x.label)}</button>`).join('')}</div>` : ''}`
            : '<div class="st-carica">📄<b>Carica le domande</b><small>Trascina qui lo zip o la cartella, oppure caricali dal tuo iPad</small></div>'}
          ${buono && !setScelto ? `<p class="st-avviso si">✅ ${esc(buono)}</p>` : ''}
          ${errore ? `<p class="st-avviso no">⚠️ ${esc(errore)}</p>` : ''}
          <div class="st-riga"><button class="btn cielo" data-az="file"><i class="st-ic">📂</i>${set ? 'Cambia foglio' : 'Carica il foglio'}</button>
            ${set?.dati.prova ? '' : '<button class="btn panna" data-az="prova"><i class="st-ic">🧪</i>Set di prova</button>'}
            ${ripresa() && pronto() ? '<button class="btn panna" data-az="dacapo"><i class="st-ic">🔄</i>Da capo</button>' : ''}
            <button class="btn big giallo" data-az="via" ${pronto() ? '' : 'disabled'}>${ripresa() ? '<i class="st-ic">▶️</i>Riprendi' : '<i class="st-ic">🎙️</i>Si comincia'}</button></div>
        </div></div>`;
      ctx.stage.querySelectorAll('[data-az]').forEach(b => b.onclick = () => azione(b.dataset.az));
      const st = $('.st-setup');
      st.ondragover = e => { e.preventDefault(); st.classList.add('sopra'); };
      st.ondragleave = () => st.classList.remove('sopra');
      st.ondrop = e => { e.preventDefault(); trascinati(e.dataTransfer); };
      ctx.setInfo(buono ? `✅ ${buono}` : !set ? 'Carica il foglio con le foto, oppure usa il set di prova' : 'Controlla chi è chi, poi si comincia');
      // niente avvisi su domande mancanti (richiesta di Marco, 27/12): si vede solo se un caricamento non è riuscito
      if (errore) ctx.setQuestion({ titolo: 'Caricamento non riuscito', testo: errore });
      ctx.setControls([
        { id: 'file', label: set && !set.dati.prova ? 'Cambia foglio' : 'Carica foglio e foto', icon: '📂', style: 'cielo', file: true },
        pronto() && ripresa() && { id: 'dacapo', label: 'Ricomincia da capo', icon: '🔄', style: 'panna' },
        pronto() && { id: 'via', label: ripresa() ? 'Riprendi il quiz' : 'Si comincia', icon: '🎙️', style: 'giallo' },
        set && !setScelto && cmdModo(),
        ...cmdSet(conc),
        { id: 'abito', label: 'Cambia vestito', icon: '👔', style: 'panna', segreto: true },
        !set?.dati.prova && { id: 'prova', label: 'Set di prova', icon: '🧪', style: 'panna' },
        { id: 'esci', label: 'Esci', icon: '🚪', style: 'corallo' },
      ].filter(Boolean), { testa: 'Il Quiz di Fabio', aperto: true });
      ctx.phoneWait(null, { title: 'Il Quiz di Fabio 🎙️', text: 'Si comincia tra poco…', emoji: '🎙️' });
    }
    const sopra = e => { if (fase === 'impostazioni') e.preventDefault(); };
    const molla = e => { if (fase === 'impostazioni') { e.preventDefault(); carica([...e.dataTransfer.files]); } };
    document.addEventListener('dragover', sopra); document.addEventListener('drop', molla);

    // ============================================================
    //  SERATA
    // ============================================================
    const puntiDi = c => ctx.player(c.pid)?.score || 0;
    const fatto = (c, n) => stato.fatti[c.nome]?.[n];
    const daFare = c => STAGE.filter(n => c.stage[n] && fatto(c, n) === undefined);
    const finito = c => !!stato.fatti[c.nome] && !daFare(c).length;
    // un concorrente alla volta, tutti i suoi stage di fila; poi Fabio sceglie il prossimo. In finale solo quando hanno giocato tutti
    const giocabili = () => inGioco().filter(c => STAGE.some(n => c.stage[n]));
    const inCorso = () => { const c = giocabili().find(k => k.nome === stato.ora); return c && !finito(c) ? c : null; };
    // si salva solo dal tabellone: se la TV si ricarica a metà stage, quello stage ricomincia da capo
    function salva() {
      if (set.dati.prova) return;
      stato.punti = Object.fromEntries(inGioco().map(c => [c.nome, puntiDi(c)]));
      stato.chi = Object.fromEntries(inGioco().map(c => [c.nome, c.pid]));
      scrivi(K_STATO, stato);
    }

    async function via() {
      if (!pronto()) return sfx.wrong();
      if (!ctx.gm) { sfx.wrong(); return ctx.toast('🎛️ Prima Fabio si collega come game master'); }
      fase = 'gioco'; ctx.setControls([]);
      const r = ripresa();
      stato = r || { id: set.id, fatti: {}, punti: {} };
      // i punti seguono il giocatore: chi ha finito il suo set e ne prende un altro riparte da quelli che aveva
      const suoi = Object.fromEntries(Object.entries(r?.chi || {}).filter(([n, pid]) => pid && n in r.punti).map(([n, pid]) => [pid, r.punti[n]]));
      if (r) for (const c of inGioco()) ctx.addPoints(c.pid, (suoi[c.pid] ?? r.punti[c.nome] ?? 0) - puntiDi(c), { silent: true });
      await ctx.intermezzo('via', { titolo: 'Il Quiz di Fabio', sottotitolo: r ? 'Si riprende!' : 'Presenta Fabio' });
      let subito = false;   // dal tabellone ha chiesto la finale: manca solo il sì
      while (vivo) {
        const c = inCorso();
        if (!c) {
          const x = await scegli(subito); if (!vivo) return; subito = false;
          if (x === 'finale') return finale();
          if (x === 'classifica') await classifica(null); else stato.ora = x.nome;
          continue;
        }
        const n = await tabellone(c); if (!vivo) return;
        if (n === 'classifica') { await classifica(null); continue; }
        if (n === 'modo') { cambiaModo(); continue; }
        if (n === 'cambia' || n === 'finale') { stato.ora = null; subito = n === 'finale'; continue; }
        await stage(c, n); if (!vivo) return;
        if (finito(c)) { stato.ora = null; salva(); await classifica(c); }
      }
    }

    // ---------------- chi è il prossimo: lo sceglie Fabio ----------------
    async function scegli(sicuro = false) {
      fase = 'scegli'; ora = null; setScelto = null;
      let scambio = false;
      ctx.timer.stop(); ctx.setQuestion(null); salva();
      ctx.phoneWait(null, { title: 'Chi è il prossimo?', text: 'Guarda la TV 📺', emoji: '🎙️' });
      for (;;) {
        const lista = giocabili(), restano = lista.filter(c => !finito(c)), tutti = lista.length > 0 && !restano.length;
        ctx.stage.innerHTML = `<div class="st st-pross"><h1 class="st-logo piccolo">${tutti ? 'Hanno giocato tutti!' : 'Chi è il prossimo?'}</h1>
          <div class="st-scelta ${lista.length > 4 ? 'tanti' : ''} ${lista.length > 8 ? 'nove' : ''}">${lista.map(c => `<div class="${finito(c) ? 'fatto' : ''}">${renderBust(ctx.player(c.pid).avatar, { size: lista.length > 4 ? 120 : 160 })}<b>${esc(chi(c))}</b><small>${esc(c.categoria || '')}</small>${finito(c) ? `<em>⭐ ${puntiDi(c)}</em>` : ''}</div>`).join('')}</div>
          <div class="st-fabio">${fabio(tutti ? 'esulta' : 'idle')}</div></div>`;
        // si può cambiare solo il set di chi non ha ancora cominciato
        const liberi = conc.filter(c => !stato.fatti[c.nome]);
        ctx.setInfo(scambio ? (setScelto ? `Chi fa il set ${setScelto.nome}?` : 'Tocca il set da cambiare') : tutti ? 'Hanno giocato tutti: si va in finale!' : 'Tocca chi gioca adesso');
        if (tutti) sicuro = false;
        if (sicuro) ctx.setInfo('Si va in finale adesso, con i punti che ci sono?');
        comandi(sicuro ? [{ id: 'finale-si', label: 'Sì, vai alla finale', icon: '🏆', style: 'giallo' }, { id: 'finale-no', label: 'No, torna indietro', icon: '↩️', style: 'panna' }] : scambio ? [...cmdSet(liberi), !setScelto && { id: 'fatto', label: 'Fatto', icon: '✅', style: 'giallo' }] : [
          ...restano.map(c => ({ id: 'p:' + conc.indexOf(c), label: `${chi(c)} · ${c.categoria || 'set ' + c.nome}${stato.fatti[c.nome] ? ' (già iniziato)' : ''}`, icon: '🎤', style: 'giallo' })),
          { id: 'finale', label: 'Vai alla finale', icon: '🏆', style: tutti ? 'giallo' : 'panna' },
          liberi.length > 0 && { id: 'scambio', label: 'Cambia chi fa quale set', icon: '🔀', style: 'cielo' },
          lista.some(finito) && { id: 'classifica', label: 'Classifica', icon: '📊' },
          cmdModo(),
        ], { testa: sicuro ? 'Finale adesso?' : scambio ? 'Chi fa quale set' : tutti ? 'Hanno giocato tutti!' : 'Chi gioca adesso?',
          carte: !scambio && !sicuro && lista.map(c => ({ c: 'p:' + conc.indexOf(c), pid: c.pid, sotto: finito(c) ? `✅ ⭐ ${puntiDi(c)}` : stato.fatti[c.nome] ? `riprende dallo stage ${daFare(c)[0]}` : c.categoria || 'deve giocare' })) });
        const e = await evento(); if (!vivo) return;
        const id = String(e.id || '');
        if (sicuro) { if (id === 'finale-si') return 'finale'; if (id === 'finale-no') sicuro = false; continue; }
        if (scambio) { if (id === 'fatto') { scambio = false; setScelto = null; } else if (toccaSet(id, liberi)) sfx.click(); continue; }
        if (id === 'modo') { cambiaModo(); continue; }
        if (id === 'scambio' && liberi.length) { scambio = true; continue; }
        if (tutti && (id === 'finale' || id === 'next')) return 'finale';
        if (id === 'finale') { sicuro = true; continue; }
        if (id === 'classifica' && lista.some(finito)) return 'classifica';
        if (id === 'next' && restano.length === 1) return restano[0];
        const c = id.startsWith('p:') && conc[+id.slice(2)];
        if (c && restano.includes(c)) return c;
      }
    }

    // ---------------- tabellone: concorrenti × stage ----------------
    async function tabellone(c) {
      fase = 'tabellone'; ora = null;
      ctx.timer.stop(); ctx.setQuestion(null); salva();
      ctx.phoneWait(null, { title: 'Il Quiz di Fabio 🎙️', text: 'Guarda la TV 📺', emoji: '🎙️' });
      const lista = giocabili(), da = daFare(c), n1 = da[0];
      ctx.stage.innerHTML = `<div class="st st-tab"><h1 class="st-logo piccolo">Il Quiz di Fabio</h1>
        <div class="st-griglia ${lista.length > 6 ? 'tanti' : ''} ${lista.length > 8 ? 'nove' : ''}">
          <div class="st-r testa"><span></span>${STAGE.map(n => `<b>${n}</b>`).join('')}<b>⭐</b></div>
          ${lista.map(k => `<div class="st-r ${k === c ? 'ora' : ''}"><span class="st-chi">${renderBust(ctx.player(k.pid).avatar, { size: 58 })}<span><b>${esc(chi(k))}</b><small>${esc(k.categoria || '')}</small></span></span>
            ${STAGE.map(n => { const f = fatto(k, n); return `<i class="${f !== undefined ? (f < 0 ? 'meno' : f ? 'si' : 'zero') : !k.stage[n] ? 'no' : k === c && n === n1 ? 'pross' : ''}">${f !== undefined ? segno(f) : ''}</i>`; }).join('')}<em>${puntiDi(k)}</em></div>`).join('')}
        </div><div class="st-fabio">${fabio('idle')}</div></div>`;
      ctx.setInfo(`Gioca ${chi(c)} (${c.categoria || '?'}), stage ${n1} · ${c.stage[n1].titolo}`);
      comandi([
        { id: 'vai', label: `${chi(c)} · stage ${n1}`, icon: '▶️', style: 'giallo' },
        ...da.slice(1).map(n => ({ id: 's:' + n, label: `${n} · ${c.stage[n].titolo}`, icon: '🎯' })),
        lista.some(finito) && { id: 'classifica', label: 'Classifica', icon: '📊' },
        { id: 'cambia', label: 'Cambia concorrente', icon: '🔀' },
        { id: 'finale', label: 'Vai alla finale', icon: '🏆', style: 'panna' },
        cmdModo(),
      ], { testa: `Tocca a ${chi(c)}`, passi: STAGE.filter(n => c.stage[n]), fatti: STAGE.filter(n => fatto(c, n) !== undefined), ora: n1 });
      for (;;) {
        const e = await evento(); if (!vivo) return;
        const [k, v] = String(e.id || '').split(':');
        if (k === 'vai' || k === 'next') return n1;
        if (k === 'cambia' || k === 'finale' || k === 'modo' || (k === 'classifica' && lista.some(finito))) return k;
        if (k === 's' && da.includes(+v)) return +v;
      }
    }

    // ---------------- classifica: a fine di ogni concorrente ----------------
    // Come nel calcio: i posti restano fermi, le righe salgono e scendono. Chi arriva entra in fondo, conta i punti e poi sale al suo posto.
    // Solo se in finale vanno i primi due (`duello`) quei due posti si illuminano (a pari punti col secondo si allarga).
    async function classifica(nuovo, finalisti = null) {
      fase = 'classifica'; ora = null; ctx.timer.stop(); ctx.setQuestion(null); ctx.setControls([]);
      const perPunti = (a, b) => puntiDi(b) - puntiDi(a);
      const lista = finalisti || giocabili(), ok = c => !!finalisti || finito(c);
      const dopo = lista.filter(ok).sort(perPunti), prima = dopo.filter(c => c !== nuovo);
      const mancano = lista.filter(c => !ok(c)), tot = dopo.length + mancano.length;
      const inizio = nuovo ? [...prima, nuovo, ...mancano] : [...dopo, ...mancano], fine = [...dopo, ...mancano];
      const secondo = dopo[1] ? puntiDi(dopo[1]) : -Infinity;
      const zona = dopo.length < 2 ? Math.min(2, tot) : Math.max(2, dopo.filter(c => puntiDi(c) >= secondo).length), nZona = () => duello ? zona : 0;
      const passo = Math.min(84, 620 / tot);
      ctx.stage.innerHTML = `<div class="st st-class" style="--passo:${passo}px"><h1 class="st-logo piccolo">Classifica</h1>
        <div class="st-posti" style="height:${passo * tot}px">
          ${fine.map((_, i) => `<div class="st-posto" style="top:${i * passo}px"><b>${i + 1}</b>${i < zona ? '<span><i>🏆</i>FINALE</span>' : ''}</div>`).join('')}
          ${inizio.map((c, i) => `<div class="st-riga-c ${ok(c) ? '' : 'attesa'} ${c === nuovo ? 'nuovo' : ''}" data-c="${conc.indexOf(c)}" style="transform:translateY(${i * passo}px)">${renderBust(ctx.player(c.pid).avatar, { size: 58 })}<span class="st-chi"><span><b>${esc(chi(c))}</b><small>${esc(c.categoria || '')}</small></span></span><em>${!ok(c) ? '–' : c === nuovo ? 0 : puntiDi(c)}</em></div>`).join('')}
        </div><div class="st-fabio">${fabio('idle')}</div></div>`;
      const illumina = () => {
        $('.st-class').classList.toggle('due', duello);
        ctx.stage.querySelectorAll('.st-posto').forEach((x, i) => x.classList.toggle('zona', i < nZona()));
        dopo.forEach((c, i) => riga(c).classList.toggle('dentro', i < nZona()));
      };
      const riga = c => $(`.st-riga-c[data-c="${conc.indexOf(c)}"]`);
      ctx.setInfo(finalisti ? 'Classifica prima della finale' : nuovo ? `Classifica dopo ${chi(nuovo)}` : 'Classifica');
      illumina(); sfx.whoosh();
      if (nuovo) {
        const p = puntiDi(nuovo), em = riga(nuovo).querySelector('em');
        await ctx.sleep(1100); if (!vivo) return;
        for (let i = 1; i <= 20; i++) { em.textContent = Math.round(p * i / 20); if (i % 4 === 0) sfx.click(); await ctx.sleep(60); if (!vivo) return; }
        await ctx.sleep(500); if (!vivo) return;
        fine.forEach((c, i) => { riga(c).style.transform = `translateY(${i * passo}px)`; });
        if (dopo.indexOf(nuovo) < prima.length) sfx.whoosh();
        await ctx.sleep(1300); if (!vivo) return;
      }
      $('.st-class').classList.add('accesa');
      if (nuovo) {
        const su = dopo.indexOf(nuovo) < (nZona() || 1);
        su ? sfx.fanfare() : sfx.pop(); if (su) ctx.confetti?.();
        umore(su ? 'esulta' : 'saluta');
      }
      for (;;) {
        dopo.forEach((c, i) => ctx.phoneWait(c.pid, { title: i < nZona() ? 'Sei in zona finale! 🏆' : `Sei ${i + 1}° in classifica`, text: `${puntiDi(c)} punti`, emoji: i < (nZona() || 1) ? '🤩' : '📊' }));
        comandi([{ id: 'avanti', label: finalisti ? 'Comincia la finale' : 'Si va avanti', icon: finalisti ? '🏆' : '▶️', style: 'giallo' }, cmdModo()], { testa: '📊 Classifica' });
        const e = await evento(); if (!vivo || e.id === 'avanti' || e.id === 'next') return;
        if (e.id === 'modo') { cambiaModo(); illumina(); }
      }
    }

    // ---------------- uno stage di un concorrente ----------------
    async function stage(c, n) {
      const s = c.stage[n], p = ctx.player(c.pid);
      fase = 'stage'; ora = { c, n, s }; guadagno = 0;
      ctx.setInfo(`${chi(c)} · ${c.categoria || ''} · stage ${n} · ${s.titolo}`); comandi([]);
      sfx.fanfare();
      ctx.stage.innerHTML = `<div class="st st-intro ${n === 7 ? 'mastro' : ''}"><div class="st-fabio-g">${fabio('saluta', 400)}</div>
        <div class="st-tit"><span>${n === 7 ? '🏧 ' : ''}STAGE ${n}</span><h1>${esc(s.titolo)}</h1><div class="st-chi">${renderBust(p.avatar, { size: 110 })}<span><b>${esc(chi(c))}</b><small>${esc((c.categoria || '').toUpperCase())}</small></span></div></div></div>`;
      ctx.phoneWait(null, { title: `Tocca a ${chi(c)}`, text: 'Guarda la TV 📺', emoji: '🎙️' });
      const aTe = () => ctx.phoneWait(c.pid, { title: 'Tocca a te!', text: `${c.categoria || s.titolo} · rispondi a voce 🎤`, emoji: '🎙️' });
      aTe();
      await ctx.sleep(3600); if (!vivo) return;
      const FAI = { opzioni, indizi, foto: secca, frase, borsa, buchi, elenco, mastro };
      for (const [i, q] of s.q.entries()) {
        ora.i = i;
        // ↩️ dopo un esito sbagliato Fabio torna alla domanda: `mem` ricorda com'era (ordine delle opzioni, indizi già dati)
        const mem = {};
        do {
          rifai = false; await FAI[q.t](q, mem); if (!vivo) return;
          if (rifai) aTe();
        } while (rifai);
      }
      (stato.fatti[c.nome] ||= {})[n] = guadagno;
    }

    // cornice comune: concorrente, titolo dello stage, quanto vale, Fabio nell'angolo
    function scena(corpo, { vale = '', classe = '' } = {}) {
      const { c, n, s, i } = ora, p = ctx.player(c.pid);
      ctx.stage.innerHTML = `<div class="st ${classe}"><div class="st-testa">${renderBust(p.avatar, { size: 76 })}<div class="st-nome"><b>${esc(chi(c))}</b><small>${esc(c.categoria || '')}</small></div><span class="st-stage">${n} · ${esc(s.titolo)}</span>${s.q.length > 1 ? `<span>${i + 1} di ${s.q.length}</span>` : ''}<span class="st-vale">${vale}</span></div>
        <div class="st-corpo">${corpo}</div><div class="st-fabio">${fabio('idle')}</div></div>`;
    }
    // punti e secondi della domanda: i secondi vanno a tipo di gioco, i punti a stage (la scala degli indizi vale per ogni gioco a indizi)
    const puntiQ = p => {
      const D = set.dati.punti, S = D.stage || PUNTI_BASE.stage, x = S[ora.n];
      return { ...PUNTI_BASE[p], ...D[p], ...(Number.isFinite(x) && { si: x }), scala: Object.values(S).find(Array.isArray) || [30] };
    };
    const vale = t => { const v = $('.st-vale'); if (v) v.textContent = t; };
    const altTelefono = (title, text, emoji) => ctx.phoneWait(ora.c.pid, { title, text, emoji });
    function dai(n) { if (!n) return; guadagno += n; ctx.addPoints(ora.c.pid, n); }
    const cmdTempo = sec => sec > 0 && !ctx.timer.total && { id: 'tempo', label: `Via al tempo · ${sec} s`, icon: '⏱️', style: 'cielo' };
    // Avanti fa partire il tempo se non è ancora partito
    const tempoDaPartire = sec => sec > 0 && !ctx.timer.total;

    async function esito(giusta, risposta, nota, n) {
      ctx.timer.stop(); fermaMedia(); $('.st')?.classList.remove('zoom');
      if (giusta === true) { sfx.correct(); ctx.confetti?.(); umore('esulta'); ctx.emote?.(ora.c.pid, 'esulta', 2500); }
      else if (giusta === false) { sfx.wrong(); umore('triste'); ctx.emote?.(ora.c.pid, 'triste', 2500); }
      dai(n); vale(n ? `⭐ ${segno(n)}` : '');
      if (risposta) $('.st-corpo')?.insertAdjacentHTML('beforeend', `<div class="st-esito ${giusta ? 'si' : 'no'}"><b>${esc(risposta.toUpperCase())}</b>${nota ? `<small>${esc(nota)}</small>` : ''}</div>`);
      else if (nota) $('.st-corpo')?.insertAdjacentHTML('beforeend', `<div class="st-esito nota"><small>${esc(nota)}</small></div>`);
      altTelefono(giusta === true ? 'GIUSTO! 🎉' : giusta === false ? 'Sbagliato 😬' : 'Finito!', n ? `${segno(n)} punti` : 'Guarda la TV 📺', giusta === true ? '🤩' : giusta === false ? '❌' : '⭐');
      await avanti(true); if (!vivo) return;
      if (rifai) { dai(-n); sfx.whoosh(); }
    }
    async function avanti(annullabile) {
      comandi([{ id: 'avanti', label: 'Si va avanti', icon: '▶️', style: 'giallo' }, ...cmdFigura(), annullabile && { id: 'annulla', label: 'Annulla: rifai la domanda', icon: '↩️' }]);
      for (;;) {
        const e = await evento(); if (!vivo || e.id === 'next' || e.id === 'avanti') return;
        if (e.id === 'annulla' && annullabile) { rifai = true; return; }
        comune(e.id);
      }
    }

    // 1) quattro opzioni: il concorrente dice la lettera, Fabio la segna e poi scopre
    async function opzioni(q, mem) {
      const P = puntiQ(q.p), o = mem.o ||= mescola([q.r, ...q.s]), giusta = o.indexOf(q.r);
      let scelta = -1;
      const lunga = Math.max(...o.map(x => x.length));
      scena(`${figura(q.foto)}<h2 class="st-dom">${esc(q.d)}</h2><div class="st-opz ${lunga > 60 ? 'piccole' : lunga > 26 ? 'medie' : ''}">${o.map((x, i) => `<div><b>${LETTERE[i]}</b><span>${esc(x)}</span></div>`).join('')}</div>`, { vale: `⭐ ${P.si}`, classe: q.foto ? 'opz-foto' : '' });
      ctx.setQuestion({ titolo: `${chi(ora.c)} · ${ora.s.titolo}`, testo: q.d, risposte: o, corretta: giusta, nota: q.n });
      for (;;) {
        comandi([
          scelta >= 0 && { id: 'scopri', label: `Scopri (ha detto ${LETTERE[scelta]})`, icon: '🥁', style: 'giallo' },
          cmdTempo(P.sec), ...cmdFigura(),
          ...o.map((x, i) => ({ id: 'o:' + i, label: `Ha detto ${LETTERE[i]}`, icon: i === scelta ? '👉' : '🗣️' })),
          scelta < 0 && { id: 'niente', label: 'Non risponde', icon: '🤷' },
        ]);
        const e = await evento(); if (!vivo) return;
        if (e.id === 'next') { if (tempoDaPartire(P.sec) && scelta < 0) e.id = 'tempo'; else if (scelta >= 0) e.id = 'scopri'; }
        if (comune(e.id, P.sec)) continue;
        if (e.id === 'scopri' && scelta >= 0) break;
        if (e.id === 'niente') break;
        const i = /^o:\d$/.test(e.id) ? +e.id.slice(2) : -1;
        if (!(i in o)) continue;
        scelta = i; sfx.pop(); ctx.timer.pause();
        ctx.stage.querySelectorAll('.st-opz > div').forEach((x, j) => x.classList.toggle('scelta', j === i));
        altTelefono(`${LETTERE[i]} · ${o[i]}`, 'Sarà giusta?', '🤞');
      }
      const ok = scelta === giusta;
      ctx.stage.querySelectorAll('.st-opz > div').forEach((x, j) => x.classList.add(j === giusta ? 'giusta' : j === scelta ? 'sbagliata' : 'spenta'));
      await esito(ok, '', q.n, ok ? P.si : scelta < 0 ? 0 : P.no);
    }

    // 2) indizi uno alla volta: prima indovini, più vale
    async function indizi(q, mem) {
      const P = puntiQ('indizi');
      let su = 0, ok = false;
      const valore = () => P.scala[Math.min(Math.max(su, 1), P.scala.length) - 1];
      scena(`${figura(q.foto)}<h2 class="st-dom">${esc(q.d || 'Che cos\'è?')}</h2><div class="st-ind ${q.v.length > 5 ? 'due' : ''}">${q.v.map((x, i) => `<div><b>${i + 1}</b><span></span></div>`).join('')}</div>`, { classe: q.foto ? 'con-fig' : '' });
      const mostra = () => { const r = ctx.stage.querySelectorAll('.st-ind > div')[su]; if (!r) return; r.querySelector('span').textContent = q.v[su]; r.classList.add('su'); su++; vale(`⭐ ${valore()}`); };
      do mostra(); while (su < (mem.su || 1)); sfx.pop();
      for (;;) {
        ctx.setQuestion({ titolo: `Risposta: ${q.r}`, testo: q.d || 'Che cos\'è?', elenco: q.v.map((t, i) => ({ t, ok: i < su })), nota: q.n });
        comandi([
          { id: 'si', label: 'GIUSTA', icon: '✅', style: 'menta' }, { id: 'no', label: 'SBAGLIATA', icon: '❌', style: 'corallo' },
          su < q.v.length && { id: 'altro', label: `Altro indizio (${su} di ${q.v.length})`, icon: '➕', style: 'giallo' },
          su < q.v.length && { id: 'tutti', label: 'Tutti gli indizi', icon: '📋' }, cmdTempo(P.sec), ...cmdFigura(),
          { id: 'soluzione', label: 'Non la sa: soluzione', icon: '🏳️' },
        ]);
        const e = await evento(); if (!vivo) return;
        if (e.id === 'si') { ok = true; break; }
        if (e.id === 'soluzione') break;
        if (e.id === 'no') { sfx.wrong(); umore('ride'); dai(P.no); }
        else if (e.id === 'altro' || e.id === 'next') { if (su < q.v.length) { mostra(); sfx.pop(); umore('idle'); } }
        else if (e.id === 'tutti') { while (su < q.v.length) mostra(); sfx.whoosh(); }
        else comune(e.id, P.sec);
      }
      const n = ok ? valore() : 0; mem.su = su;
      while (su < q.v.length) mostra();
      soluzioneFoto(q);
      await esito(ok, q.r, q.n, n);
    }
    function soluzioneFoto(q) { if (q.fotoSol) { const f = $('.st-fig'); if (f) f.outerHTML = figura(q.fotoSol); } }

    // 5) foto (o audio, o video) e risposta a voce
    async function secca(q) {
      const P = puntiQ('foto');
      scena(`${figura(q.foto)}<h2 class="st-dom">${esc(q.d || 'Che cos\'è?')}</h2>`, { vale: `⭐ ${P.si}`, classe: 'con-fig' });
      const ok = await giudizio(q, P); if (!vivo) return;
      soluzioneFoto(q);
      await esito(ok, q.r, q.n, ok ? P.si : P.no);
    }
    // 4) chi l'ha detto (e "com'è morto": un personaggio per volta, con la sua foto se un file si chiama come lui): una frase per volta, risposta a voce (autore, personaggio, opera…)
    async function frase(q) {
      const P = puntiQ('frase'), l = q.f.length;
      const viso = q.morto && indirizzo(q.f) ? figura(q.f) : '';
      scena(`${viso}<h2 class="st-dom">${esc(q.d)}</h2><blockquote class="st-frase ${q.morto ? 'morto' : ''} ${l > 260 ? 'fitta' : l > 120 ? 'media' : ''}">${esc(q.morto ? q.f.toUpperCase() : q.f)}</blockquote>`, { vale: `⭐ ${P.si}`, classe: viso ? 'con-fig viso' : '' });
      const ok = await giudizio(q, P); if (!vivo) return;
      await esito(ok, q.r, q.n, ok ? P.si : P.no);
    }
    // sale o scende: Fabio segna che cosa ha detto, poi la linea della Borsa si allunga dalla parte giusta.
    // Il grafico cresce da una domanda all'altra: i pezzi già disegnati sono le risposte giuste di prima.
    // Il punto di adesso sta SEMPRE a metà altezza e la scala dipende solo dal passato: così lo spazio sopra e sotto non suggerisce la risposta (Marco, 28/12)
    async function borsa(q) {
      const P = puntiQ('borsa'), tutte = ora.s.q.filter(x => x.t === 'borsa'), qui = tutte.indexOf(q);
      const W = 1000, H = 330, somme = tutte.slice(0, qui + 1).reduce((a, x) => [...a, a.at(-1) + (x.r === 'sale' ? 1 : -1)], [0]);
      const ora0 = somme[qui], passo = Math.min(90, (H / 2 - 30) / Math.max(1, ...somme.slice(0, qui + 1).map(x => Math.abs(x - ora0))));
      const punto = i => [30 + i * (W - 80) / tutte.length, H / 2 + (ora0 - somme[i]) * passo];
      const tratto = (i, cl = '') => { const [a, b] = punto(i), [c, d] = punto(i + 1); return `<path class="${tutte[i].r} ${cl}" pathLength="1" d="M${a} ${b} L${a + (c - a) * .4} ${b + (d - b) * .55} L${a + (c - a) * .6} ${b + (d - b) * .35} L${c} ${d}"/>`; };
      const [px, py] = punto(qui);
      scena(`<h2 class="st-dom">${esc(q.d)}</h2><div class="st-caso ${q.f.length > 130 ? 'lungo' : ''}">${esc(q.f)}</div>
        <div class="st-borsa"><div data-v="sale"><b>▲</b>SALE</div><svg viewBox="0 0 ${W} ${H}">${[1, 2, 3].map(i => `<line x1="0" x2="${W}" y1="${i * H / 4}" y2="${i * H / 4}"/>`).join('')}${tutte.slice(0, qui).map((_, i) => tratto(i)).join('')}<circle cx="${px}" cy="${py}" r="13"/></svg><div data-v="scende"><b>▼</b>SCENDE</div></div>`, { vale: `⭐ ${P.si}` });
      const tasti = () => ctx.stage.querySelectorAll('.st-borsa [data-v]');
      ctx.setQuestion({ titolo: `Risposta: ${q.r.toUpperCase()}`, testo: q.f, nota: q.n });
      let detto = '';
      for (;;) {
        comandi([
          detto && { id: 'scopri', label: `Scopri (ha detto ${detto.toUpperCase()})`, icon: '🥁', style: 'giallo' },
          { id: 'sale', label: 'Ha detto SALE', icon: detto === 'sale' ? '👉' : '🔼' }, { id: 'scende', label: 'Ha detto SCENDE', icon: detto === 'scende' ? '👉' : '🔽' },
          cmdTempo(P.sec), !detto && { id: 'niente', label: 'Non risponde', icon: '🤷' },
        ]);
        const e = await evento(); if (!vivo) return;
        if (e.id === 'next') { if (detto) e.id = 'scopri'; else if (tempoDaPartire(P.sec)) e.id = 'tempo'; }
        if (comune(e.id, P.sec)) continue;
        if (e.id === 'niente' || (e.id === 'scopri' && detto)) break;
        if (e.id !== 'sale' && e.id !== 'scende') continue;
        detto = e.id; sfx.pop(); ctx.timer.pause();
        tasti().forEach(x => x.classList.toggle('scelta', x.dataset.v === detto));
        altTelefono(detto.toUpperCase(), 'Sarà giusto?', '🤞');
      }
      // la linea parte piano, poi si vede dove va
      comandi([]);
      const svg = $('.st-borsa svg'), palla = svg.querySelector('circle'), [nx, ny] = punto(qui + 1);
      palla.insertAdjacentHTML('beforebegin', tratto(qui, 'nuovo')); sfx.whoosh();
      palla.style.transform = `translate(${nx - px}px, ${ny - py}px)`;
      await ctx.sleep(1500); if (!vivo) return;
      const ok = detto === q.r;
      tasti().forEach(x => x.classList.add(x.dataset.v === q.r ? 'giusta' : x.dataset.v === detto ? 'sbagliata' : 'spenta'));
      await esito(ok, '', q.n, ok ? P.si : detto ? P.no : 0);
    }
    async function giudizio(q, P) {
      ctx.setQuestion({ titolo: `Risposta: ${q.r}`, testo: q.d, nota: q.n });
      for (;;) {
        comandi([{ id: 'si', label: 'GIUSTA', icon: '✅', style: 'menta' }, { id: 'no', label: 'SBAGLIATA', icon: '❌', style: 'corallo' }, cmdTempo(P.sec), ...cmdFigura()]);
        const e = await evento(); if (!vivo) return false;
        if (e.id === 'si' || e.id === 'no') return e.id === 'si';
        if (e.id === 'next' && tempoDaPartire(P.sec)) e.id = 'tempo';
        comune(e.id, P.sec);
      }
    }

    // 4 e 6) cose da completare: foto con parti nascoste, o articolo col testo oscurato.
    // L'articolo (stage 6) ha il giornale a tutta altezza; alla fine diventa quello intero (`fotoSol`)
    async function buchi(q) {
      const P = puntiQ(q.p), prese = new Set(), giornale = q.p === 'articolo';
      // nello stage 5 i punti sono della foto intera: con più risposte se ne perde uno per ognuna che manca
      const intero = ora.n === 5, punti = k => !intero ? k * P.si : k ? Math.max(1, P.si - q.v.length + k) : 0;
      let k = 0;
      const lung = (q.testo || '').length;
      const coperte = t => t.split(/(\[[^\]]+\])/).map(x => /^\[[^\]]+\]$/.test(x) ? `<mark data-b="${k}">${++k}</mark>` : esc(x)).join('');
      // strofa di canzone: un verso per riga (`versi`), con la foto o l'audio accanto se c'è
      const art = q.versi ? `<div class="st-strofa ${q.versi.length > 6 ? 'fitta' : ''}">${q.versi.map(x => `<p>${coperte(x)}</p>`).join('')}</div>` : q.testo ? `<div class="st-art ${lung > 420 ? 'fitto' : lung > 220 ? 'medio' : ''}">${q.titolo ? `<h3>${esc(q.titolo)}</h3>` : ''}<p>${coperte(q.testo)}</p></div>` : '';
      const voci = art ? '' : `<div class="st-voci">${q.v.map((x, i) => `<div data-b="${i}"><b>${i + 1}</b><span>${x.e ? `<small>${esc(x.e)}</small>` : ''}<em>?</em></span></div>`).join('')}</div>`;
      const lato = `<div class="st-lato"><h2 class="st-dom">${esc(q.d || (q.versi ? 'Completa la strofa' : 'Completa'))}</h2>${voci}${q.versi ? figura(q.foto) : ''}</div>`;
      scena(q.versi ? lato + art : (art || figura(q.foto)) + lato, { vale: intero ? `⭐ ${P.si}` : `⭐ ${P.si} l'una`, classe: q.versi ? 'strofa' : giornale ? 'giornale' : q.foto || art ? 'con-fig' : '' });
      // la foto intera si carica subito, così alla fine compare senza scatti
      const intera = giornale && !art && q.fotoSol && indirizzo(q.fotoSol);
      if (intera) $('.st-fig')?.insertAdjacentHTML('beforeend', `<img class="intera" src="${esc(intera.src)}" alt="">`);
      const mostra = (i, come) => ctx.stage.querySelectorAll(`[data-b="${i}"]`).forEach(b => { b.classList.remove('si', 'no'); if (come) b.classList.add(come); const t = come ? q.v[i].r.toUpperCase() : null; if (b.tagName === 'MARK') b.textContent = t || i + 1; else b.querySelector('em').textContent = t || '?'; });
      for (;;) {
        ctx.setQuestion({ titolo: ora.s.titolo, testo: q.d || 'Completa', elenco: q.v.map((x, i) => ({ t: `${x.e ? x.e + ': ' : ''}${x.r}`, ok: prese.has(i) })), nota: q.n });
        comandi([
          ...q.v.map((x, i) => ({ id: 'b:' + i, label: `${i + 1} · ${x.r}`, icon: prese.has(i) ? '✅' : '⬜', style: prese.has(i) ? 'menta' : 'panna' })),
          { id: 'errore', label: 'Sbagliata', icon: '❌', style: 'corallo' }, cmdTempo(P.sec), ...cmdFigura(),
          { id: 'fine', label: intera ? 'Finito: giornale intero' : 'Finito: mostra tutto', icon: '🏁', style: 'giallo' },
        ]);
        const e = await evento(); if (!vivo) return;
        if (e.id === 'next' && tempoDaPartire(P.sec)) e.id = 'tempo';
        if (comune(e.id, P.sec)) continue;
        if (e.id === 'errore') { sfx.wrong(); umore('ride'); dai(P.no); }
        if (e.id === 'fine') break;
        const i = /^b:\d+$/.test(e.id) ? +e.id.slice(2) : -1;
        if (!q.v[i]) continue;
        // ritoccandola si annulla
        const prima = punti(prese.size);
        if (prese.delete(i)) { mostra(i, null); dai(punti(prese.size) - prima); } else { prese.add(i); mostra(i, 'si'); dai(punti(prese.size) - prima); sfx.correct(); umore('esulta'); if (prese.size === q.v.length) break; }
      }
      q.v.forEach((x, i) => prese.has(i) || mostra(i, 'no'));
      if (intera) $('.st-fig')?.classList.add('svelata'); else if (!art) soluzioneFoto(q);
      await conto(prese.size, q.v.length, q.n, punti(prese.size));
    }

    // 3) dinne 10 (o quante dice `tot`): Fabio tocca quelle che sente
    async function elenco(q) {
      const P = puntiQ(q.p), dette = [], TOT = q.tot || 10;
      const valide = [...q.v];
      scena(`<h2 class="st-dom">${esc(q.d)}</h2><div class="st-dieci">${Array.from({ length: TOT }, (_, i) => `<div><b>${i + 1}</b><span></span></div>`).join('')}</div>`, { vale: `⭐ ${P.si} l'una` });
      const disegna = () => ctx.stage.querySelectorAll('.st-dieci > div').forEach((r, i) => { r.classList.toggle('su', !!dette[i]); r.querySelector('span').textContent = (dette[i] || '').toUpperCase(); });
      while (dette.length < TOT) {
        ctx.setQuestion({ titolo: `${ora.s.titolo} · ${dette.length} di ${TOT}`, testo: q.d, nota: q.n });
        comandi([
          { id: 'altra', label: 'Altra risposta buona', icon: '➕', chiedi: 'Che cosa ha detto?' },
          { id: 'errore', label: 'Sbagliata', icon: '❌', style: 'corallo' }, cmdTempo(P.sec),
          { id: 'fine', label: 'Finito', icon: '🏁', style: 'giallo' },
          ...valide.map((x, i) => ({ id: 'v:' + i, label: x, icon: dette.includes(x) ? '✅' : '⬜', style: dette.includes(x) ? 'menta' : 'panna' })),
        ], { ...vistaStage(), conta: [dette.length, TOT] });
        const e = await evento(); if (!vivo) return;
        if (e.id === 'next' && tempoDaPartire(P.sec)) e.id = 'tempo';
        if (comune(e.id, P.sec)) continue;
        if (e.id === 'fine') break;
        if (e.id === 'errore') { sfx.wrong(); umore('ride'); dai(P.no); continue; }
        let x = /^v:\d+$/.test(e.id) ? valide[+e.id.slice(2)] : null;
        if (e.id === 'altra') { x = String(e.valore || '').trim(); if (x && !valide.includes(x)) valide.push(x); }
        if (!x) continue;
        const gia = dette.indexOf(x);
        if (gia >= 0) { dette.splice(gia, 1); dai(-P.si); } else { dette.push(x); dai(P.si); sfx.correct(); umore('esulta'); }
        disegna();
      }
      const altre = valide.filter(x => !dette.includes(x)).slice(0, 6);
      if (altre.length) $('.st-dieci')?.insertAdjacentHTML('afterend', `<div class="st-altre"><b>C'erano anche</b>${altre.map(x => `<span>${esc(x)}</span>`).join('')}</div>`);
      await conto(dette.length, TOT, q.n, dette.length * P.si);
    }
    // fine di una prova a più risposte: i punti sono già stati dati
    async function conto(prese, tot, nota, n) {
      ctx.timer.stop(); fermaMedia(); $('.st')?.classList.remove('zoom');
      vale(`${prese} su ${tot} · ⭐ ${segno(n)}`);
      if (prese === tot) { ctx.confetti?.(); sfx.fanfare(); umore('esulta'); } else { sfx.whoosh(); umore('saluta'); }
      if (nota) ($('.giornale .st-lato') || $('.st-corpo'))?.insertAdjacentHTML('beforeend', `<div class="st-esito nota"><small>${esc(nota)}</small></div>`);
      altTelefono(`${prese} su ${tot}`, `${segno(n)} punti`, prese === tot ? '🤩' : '⭐');
      await avanti();
    }

    // 7) zona Mastromat: tre domande, se ne scelgono due
    async function mastro(q) {
      const PT = set.dati.punti, usate = [];
      let rifatta = null;   // ↩️ la stessa domanda da rifare
      for (let giro = 1; giro <= 2; giro++) {
        let l = rifatta; rifatta = null;
        ctx.timer.stop();
        const liberi = Object.keys(LIVELLI).filter(x => !usate.includes(x));
        scena(`<h2 class="st-dom">${giro === 1 ? 'Scegli la prima domanda' : 'Scegli la seconda domanda'}</h2><div class="st-porte">${Object.entries(LIVELLI).map(([k, x]) => `<div class="${k} ${usate.includes(k) ? 'usata' : ''}"><h3>${x.nome}</h3><p><b>✅ ${segno(PT[k].si)}</b><b>❌ ${segno(PT[k].no)}</b></p></div>`).join('')}</div>`, { vale: '🏧', classe: 'mastro' });
        ctx.setQuestion(null);
        ctx.setInfo(`${chi(ora.c)} sceglie la domanda ${giro} di 2 a voce: toccala tu`);
        if (!l) comandi(liberi.map(k => ({ id: 'l:' + k, nome: LIVELLI[k].nome, sotto: `${segno(PT[k].si)} / ${segno(PT[k].no)}`, label: `${LIVELLI[k].nome} ${segno(PT[k].si)} / ${segno(PT[k].no)}`, icon: LIVELLI[k].e })));
        while (!l) {
          const e = await evento(); if (!vivo) return;
          const x = String(e.id || '').startsWith('l:') ? e.id.slice(2) : null;
          if (liberi.includes(x)) l = x;
        }
        usate.push(l); sfx.whoosh();
        const d = q.v[l], P = PT[l];
        scena(`<h2 class="st-dom grande">${esc(d.d)}</h2>`, { vale: `${LIVELLI[l].nome} · ${segno(P.si)} / ${segno(P.no)}`, classe: 'mastro' });
        ctx.setInfo(`${chi(ora.c)} · Mastromat ${LIVELLI[l].nome}`);
        altTelefono(LIVELLI[l].nome, 'Rispondi a voce 🎤', '🏧');
        const ok = await giudizio(d, P); if (!vivo) return;
        await esito(ok, d.r, d.n, ok ? P.si : P.no); if (!vivo) return;
        if (rifai) { rifai = false; rifatta = usate.pop(); giro--; altTelefono('Tocca a te!', 'Rispondi a voce 🎤', '🎙️'); }
      }
    }

    // ============================================================
    //  FINALE (regole di Marco, 27/12): la fanno tutti quelli che hanno giocato e i punti si sommano a quelli già fatti.
    //  Se Fabio ha scelto "solo i primi due" (`duello`): vanno i due migliori, da 0 a 0, e chi vince la sfida vince il quiz.
    //  0) classifica aggiornata
    //  1) dinne 10, una risposta a testa, le risposte le scrive Fabio
    //  2) 15 domande secche: tutti scrivono dal telefono, Fabio decide giusta o sbagliata
    // ============================================================
    const carta = (c, p = puntiDi(c)) => `<div class="st-carta">${renderBust(ctx.player(c.pid).avatar, { size: 190 })}<b>${esc(chi(c))}</b><span>⭐ ${p}</span></div>`;
    // punti della finale: quelli veri, oppure quelli della sola sfida a due (`fin.p`)
    const inFinale = c => fin.p ? fin.p.get(c) : puntiDi(c);
    const segna = (c, n, zitto) => { if (fin.p) fin.p.set(c, fin.p.get(c) + n); else if (n) ctx.addPoints(c.pid, n, { silent: !!zitto }); };
    const puntiF = k => set.dati.punti[k] || PUNTI_BASE[k];

    async function finale() {
      fase = 'finale'; ora = null; ctx.setControls([]); ctx.setQuestion(null); salva();
      // si può andare in finale quando si vuole: se qualcuno non ha finito ci vanno tutti lo stesso, con i punti che hanno
      const haGiocato = giocabili(), g = (haGiocato.length && haGiocato.every(finito) ? haGiocato : inGioco()).sort((a, b) => puntiDi(b) - puntiDi(a));
      await classifica(null, g); if (!vivo) return;
      fase = 'finale'; ctx.setControls([]);
      if (duello && g.length > 2) { const due = await primiDue(g); if (!vivo) return; fin = { g: due }; } else fin = { g };
      if (duello) fin.p = new Map(fin.g.map(c => [c, 0]));
      const tutti = fin.g;
      ctx.phoneWait(null, { title: 'La finale 🏆', text: duello ? tutti.map(chi).join(' contro ') : 'Guarda la TV 📺', emoji: '⚔️' });
      if (duello) await ctx.intermezzo('classifica', { titolo: 'La finale', sottotitolo: tutti.map(chi).join(' contro ') }); else await ingresso(tutti);
      if (!vivo) return;
      await finaleDieci(); if (!vivo) return;
      await finaleSecche(); if (!vivo) return;
      const c = await vincitore(); if (!vivo) return;
      if (duello) {   // chi vince la sfida vince il quiz: se era dietro passa davanti di un punto, così il podio è giusto
        const max = Math.max(...ctx.players().filter(p => p.id !== c.pid).map(p => p.score));
        if (puntiDi(c) <= max) ctx.addPoints(c.pid, max + 1 - puntiDi(c));
      }
      ctx.medaglia(c.pid, { emoji: '🎙️', nome: 'Campione di Fabio', desc: 'ha vinto Il Quiz di Fabio' });
      // partita finita: la prossima volta lo stesso set riparte da zero
      if (!set.dati.prova) { localStorage.removeItem(K_STATO); localStorage.removeItem(K_FINALE); }
      chiudi(true);
    }

    // finale per tutti: entrano uno alla volta, dall'ultimo al primo, ognuno sul suo gradino (più punti = più alto).
    // Sotto c'è quanto manca al primo; chi è in testa entra per ultimo con la corona
    async function ingresso(g) {
      g = [...g].sort((a, b) => puntiDi(b) - puntiDi(a));   // Fabio può aver corretto i punti durante la classifica
      const p = g.map(puntiDi), max = p[0], min = p.at(-1), N = g.length, size = Math.round(Math.min(230, 1360 / N / .8));
      const primo = i => p[i] === max && max > min, alto = i => max > min ? 145 + Math.round(120 * (p[i] - min) / (max - min)) : 145;
      ctx.stage.innerHTML = `<div class="st st-ingresso"><h1 class="st-logo">La finale</h1><div class="st-gradini">${g.map((c, i) => `<div class="st-gr ${primo(i) ? 'primo' : ''}">
        <div class="st-gr-pg">${primo(i) ? '<i>👑</i>' : ''}${renderAvatar(ctx.player(c.pid).avatar, { size, emote: primo(i) ? 'esulta' : 'saluta' })}</div>
        <div class="st-gr-b" style="height:${alto(i)}px"><b>${esc(chi(c))}</b><em>${p[i]}</em>${max > min && !primo(i) ? `<small>−${max - p[i]}</small>` : ''}</div></div>`).join('')}</div></div>`;
      const gr = [...ctx.stage.querySelectorAll('.st-gr')], testa = gr.filter(x => x.classList.contains('primo'));
      sfx.whoosh(); await ctx.sleep(1500); if (!vivo) return;
      for (const x of gr.filter(x => !testa.includes(x)).reverse()) { x.classList.add('su'); sfx.pop(); await ctx.sleep(Math.min(750, 4500 / N)); if (!vivo) return; }
      if (testa.length) {
        for (let i = 0; i < 12; i++) { sfx.tick(); await ctx.sleep(90); if (!vivo) return; }
        testa.forEach(x => x.classList.add('su'));
      }
      sfx.fanfare(); ctx.confetti?.();
      ctx.stage.querySelector('.st-ingresso').classList.add('fine');
      await ctx.sleep(4200);
    }

    // solo per la sfida a due: i primi due in classifica; se sono pari al secondo posto decide Fabio
    async function primiDue(g) {
      const taglio = puntiDi(g[1]), due = g.filter(c => puntiDi(c) > taglio), pari = g.filter(c => puntiDi(c) === taglio);
      while (due.length < 2 && due.length + pari.length > 2) {
        ctx.stage.innerHTML = `<div class="st st-fin"><h1 class="st-logo">Pari merito!</h1><div class="st-duello ${pari.length > 3 ? 'tanti' : ''}">${pari.map(c => carta(c)).join('')}</div><div class="st-fabio">${fabio('sorpreso')}</div></div>`;
        ctx.setInfo('Pari merito: chi va in finale?');
        comandi(pari.map((c, i) => ({ id: 'f:' + i, pid: c.pid, nome: chi(c), label: `In finale ${chi(c)}`, icon: '🏆' })), { testa: 'Pari merito' });
        const e = await evento(); if (!vivo) return;
        const c = /^f:\d+$/.test(e.id) && pari[+e.id.slice(2)];
        if (c) { due.push(c); pari.splice(pari.indexOf(c), 1); }
      }
      return [...due, ...pari].slice(0, 2);
    }

    // schermata della finale: in alto a che punto siamo e i giocatori (i punti sono già nella barra in basso)
    function arena(centro, corpo, { turno = -1, stati = [], umore: u = 'idle' } = {}) {
      ctx.stage.innerHTML = `<div class="st st-ff ${fin.g.length > 4 ? 'tanti' : ''}"><div class="st-fd"><h2>${centro}</h2>${fin.g.map((c, i) => `<div class="st-fg ${turno === i ? 'turno' : ''}">${renderBust(ctx.player(c.pid).avatar, { size: fin.g.length > 4 ? 54 : 72 })}<b>${esc(chi(c))}</b>${stati[i] ? `<i>${stati[i]}</i>` : ''}${fin.p ? `<em>${inFinale(c)}</em>` : ''}</div>`).join('')}</div><div class="st-corpo">${corpo}</div><div class="st-fabio">${fabio(u)}</div></div>`;
    }

    // il turno passa da solo al prossimo, ma decide Fabio: può darlo a chi vuole e chiudere quando vuole.
    // Dopo due giri di fila in cui sbagliano tutti il pannello glielo segnala soltanto
    async function finaleDieci() {
      const P = puntiF('finale10'), TOT = 10, N = fin.g.length, mosse = [];   // { g: chi, t: risposta o null, n: punti }
      let d = set.dati.finale?.d10 || '', turno = -1, u = 'idle';
      for (;;) {
        const giuste = mosse.filter(m => m.t), piene = giuste.length >= TOT, iniziato = turno >= 0;
        let errori = 0; while (errori < mosse.length && !mosse.at(-1 - errori).t) errori++;
        const vuoti = errori >= N * 2, basta = piene || vuoti;
        arena('Dinne 10', !iniziato ? '<h1 class="st-logo">Dinne 10</h1>' : `<h2 class="st-dom">${esc(d)}</h2><div class="st-dieci">${Array.from({ length: TOT }, (_, i) => { const m = giuste[i]; return `<div class="${m ? 'su' : ''} ${m && m === mosse.at(-1) ? 'ultima' : ''}">${m ? renderBust(ctx.player(fin.g[m.g].pid).avatar, { size: 52 }) : `<b>${i + 1}</b>`}<span>${esc((m?.t || '').toUpperCase())}</span></div>`; }).join('')}</div><div class="st-err">${Array.from({ length: N * 2 }, (_, i) => `<i class="${i < errori ? 'su' : ''}">✕</i>`).join('')}</div>`, { turno: piene ? -1 : turno, umore: u });
        const nome = iniziato ? chi(fin.g[turno]) : '';
        ctx.setQuestion({ titolo: `Finale · Dinne 10 · ${giuste.length} di ${TOT}`, testo: d || 'Scrivi tu la richiesta' });
        ctx.setInfo(!iniziato ? 'Chi comincia?' : piene ? 'Trovate tutte e 10!' : `Tocca a ${nome}`);
        fin.g.forEach((c, i) => ctx.phoneWait(c.pid, turno === i && !piene ? { title: 'Tocca a te!', text: 'Dilla a voce 🎤', emoji: '🎙️' } : { title: 'Dinne 10', text: piene || !iniziato ? 'Guarda la TV 📺' : `Tocca a ${nome}`, emoji: '⚔️' }));
        const chiudi10 = { id: 'vai', label: 'Fine: si passa alle domande', icon: '🏁', style: basta ? 'giallo' : 'panna' };
        comandi(!iniziato ? [
          ...(d ? fin.g.map((c, i) => ({ id: 'inizia:' + i, pid: c.pid, nome: chi(c), label: `Comincia ${chi(c)}`, icon: '▶️', style: 'giallo' })) : []),
          { id: 'testo', label: d ? 'Cambia la richiesta' : 'Scrivi la richiesta', icon: '✏️', chiedi: 'Che cosa devono dire? (Dimmi 10…)', valore: d, style: d ? 'panna' : 'giallo' },
        ] : [
          basta && chiudi10,
          !piene && { id: 'ok', label: `GIUSTA: scrivi la risposta di ${nome}`, icon: '✅', style: 'menta', chiedi: `Che cosa ha detto ${nome}?` },
          !piene && { id: 'no', label: `${nome} sbaglia o non la sa`, icon: '❌', style: 'corallo' },
          !piene && cmdTempo(P.sec),
          mosse.length > 0 && { id: 'annulla', label: "Annulla l'ultima", icon: '↩️' },
          !basta && chiudi10,
          ...(piene ? [] : fin.g.map((c, i) => i !== turno && { id: 'turno:' + i, label: `Dai il turno a ${chi(c)}`, icon: '🔀', style: 'cielo' })),
        ], { testa: 'Finale · Dinne 10', conta: iniziato ? [giuste.length, TOT] : null, carte: iniziato && !piene && fin.g.map((c, i) => ({ c: 'turno:' + i, pid: c.pid, on: i === turno, sotto: i === turno ? 'sta giocando' : 'dai il turno' })) });
        const e = await evento(); if (!vivo) return;
        if (e.id === 'next') e.id = piene ? 'vai' : iniziato && tempoDaPartire(P.sec) ? 'tempo' : '';
        if (!iniziato) {
          if (e.id === 'testo') d = String(e.valore || '').trim() || d;
          const v = /^inizia:(\d+)$/.exec(e.id); if (v && d && fin.g[+v[1]]) { turno = +v[1]; sfx.whoosh(); }
          continue;
        }
        if (e.id === 'vai') { ctx.timer.stop(); return; }
        if (e.id === 'annulla' && mosse.length) { const m = mosse.pop(); turno = m.g; segna(fin.g[m.g], -m.n, true); u = 'idle'; ctx.timer.stop(); continue; }
        if (piene || comune(e.id, P.sec)) continue;
        const a = /^turno:(\d+)$/.exec(e.id);
        if (a && fin.g[+a[1]]) { turno = +a[1]; u = 'idle'; ctx.timer.stop(); sfx.whoosh(); continue; }
        const t = e.id === 'ok' ? String(e.valore || '').trim() : null;
        if (e.id !== 'no' && !t) continue;
        const n = t ? P.si : P.no;
        mosse.push({ g: turno, t, n }); segna(fin.g[turno], n);
        turno = (turno + 1) % N; ctx.timer.stop();
        t ? sfx.correct() : sfx.wrong(); u = t ? 'esulta' : 'triste';
      }
    }

    async function finaleSecche() {
      const lista = set.dati.finale?.q || [], tot = lista.length || 15;
      for (let i = 0; i < tot; i++) {
        let q = lista[i];
        // senza domande nel foglio le scrive Fabio al momento
        while (!q) {
          arena(`${i + 1} di ${tot}`, `<h1 class="st-logo">Domanda ${i + 1}</h1>`);
          ctx.setQuestion(null); ctx.setInfo(`Finale: scrivi la domanda ${i + 1}`);
          fin.g.forEach(c => ctx.phoneWait(c.pid, { title: `Domanda ${i + 1}`, text: 'Guarda la TV 📺', emoji: '⚔️' }));
          comandi([{ id: 'testo', label: `Scrivi la domanda ${i + 1}`, icon: '✏️', style: 'giallo', chiedi: `Domanda ${i + 1}` }, { id: 'basta', label: 'Finisci le domande', icon: '🏁' }], { testa: `Finale · domanda ${i + 1} di ${tot}` });
          const e = await evento(); if (!vivo) return;
          if (e.id === 'basta') return;
          const t = e.id === 'testo' && String(e.valore || '').trim(); if (t) q = { d: t, r: '' };
        }
        if (await domandaScritta(q, `${i + 1} di ${tot}`, `Domanda ${i + 1}`) === 'basta' || !vivo) return;
      }
    }

    // scrivono tutti dal telefono; sulla TV si vede solo chi ha risposto, le risposte le legge Fabio.
    // g = chi risponde: tutti, oppure solo chi è pari nello spareggio
    async function domandaScritta(q, centro, titolo, g = fin.g) {
      fin.g = g;
      const P = puntiF('finaleq'), k = Math.random().toString(36).slice(2), risp = g.map(() => ''), voto = g.map(() => false);
      const tutte = () => risp.every(Boolean), pulita = t => norm(t).replace(/[^a-z0-9]/g, '');
      let chiuse = false, attendo = false;
      const manda1 = i => { const c = g[i]; if (chiuse && !attendo) ctx.phoneWait(c.pid, { title: risp[i] ? risp[i].toUpperCase() : 'Tempo scaduto', text: 'Guarda la TV 📺', emoji: risp[i] ? '🤞' : '⏱️' }); else ctx.sendTo(c.pid, attendo ? 'tempo' : 'scrivi', { k, titolo, d: q.d, mia: risp[i] }); };
      const mandaTutti = () => g.forEach((_, i) => manda1(i));
      // allo scadere il telefono manda da solo quello che si stava scrivendo
      function ferma() {
        if (chiuse) return;
        chiuse = attendo = true; ctx.timer.stop();
        g.forEach((_, i) => { if (!risp[i]) manda1(i); });
        setTimeout(() => { if (!vivo || fin.k !== k) return; attendo = false; mandaTutti(); manda({ id: 'agg' }); }, 1300);
      }
      Object.assign(fin, { k, ferma, rimanda: pid => { const i = g.findIndex(c => c.pid === pid); if (i >= 0) manda1(i); return i >= 0; },
        scrive(pid, x) {
          const i = g.findIndex(c => c.pid === pid), t = String(x?.t || '').trim().slice(0, 60);
          if (i < 0 || x.k !== k || !t || (chiuse && !attendo)) return;
          // uguale alla risposta del foglio = già segnata giusta (Fabio può cambiarla)
          risp[i] = t; voto[i] = !!q.r && !!pulita(t) && pulita(t) === pulita(q.r); sfx.pop(); if (!attendo) manda1(i);
          if (tutte()) ctx.timer.stop();
          manda({ id: 'agg' });
        } });
      mandaTutti(); sfx.whoosh();
      const finite = () => !attendo && (chiuse || tutte());
      let ultima = null;
      for (;;) {
        // la TV si ridisegna solo se cambia qualcosa, così non lampeggia
        const stati = risp.map(r => r ? '✅' : chiuse ? '⏱️' : '✍️');
        if (ultima !== stati.join()) { ultima = stati.join(); arena(centro, `<h2 class="st-dom grande">${esc(q.d)}</h2>`, { stati }); }
        ctx.setQuestion({ titolo: q.r ? `Risposta: ${q.r}` : titolo, testo: q.d, elenco: g.map((c, i) => ({ t: `${chi(c)}: ${risp[i] ? risp[i].toUpperCase() : chiuse ? 'niente' : 'sta scrivendo…'}`, ok: voto[i] })), nota: q.n });
        ctx.setInfo(`Finale · ${titolo}${risp.some(Boolean) ? ' · tocca le risposte giuste' : ''}`);
        comandi([
          finite() && { id: 'scopri', label: 'Scopri sulla TV', icon: '🥁', style: 'giallo' },
          // un tasto a testa: parte sbagliata, si tocca se è giusta
          ...g.map((c, i) => risp[i] && { id: 'v:' + i, label: `${chi(c)}: ${risp[i].toUpperCase()}`, icon: voto[i] ? '✅' : '❌', style: voto[i] ? 'menta' : 'panna' }),
          !chiuse && !tutte() && cmdTempo(P.sec),
          !chiuse && !tutte() && { id: 'ferma', label: 'Stop, basta scrivere', icon: '✋' },
          { id: 'basta', label: 'Finisci le domande', icon: '🏁' },
        ], { testa: `Finale · ${titolo}` });
        const e = await evento(); if (!vivo) return;
        if (e.id === 'next') e.id = finite() ? 'scopri' : !chiuse && !tutte() && tempoDaPartire(P.sec) ? 'tempo' : '';
        if (e.id === 'tempo' && (chiuse || tutte())) continue;
        if (e.id === 'basta') { chiuse = true; attendo = false; fin.k = ''; ctx.timer.stop(); mandaTutti(); return 'basta'; }
        if (e.id === 'ferma') { ferma(); continue; }
        const v = /^v:(\d+)$/.exec(e.id);
        if (v && risp[+v[1]]) { voto[+v[1]] = !voto[+v[1]]; sfx.click(); continue; }
        if (e.id === 'scopri' && finite()) break;
        comune(e.id, P.sec);
      }
      chiuse = true; fin.k = ''; ctx.timer.stop();
      g.forEach((c, i) => { const n = !risp[i] ? 0 : voto[i] ? P.si : P.no; segna(c, n); ctx.phoneWait(c.pid, { title: voto[i] ? 'GIUSTO! 🎉' : risp[i] ? 'Sbagliato 😬' : 'Niente risposta', text: n ? `${segno(n)} punti` : 'Guarda la TV 📺', emoji: voto[i] ? '🤩' : '❌' }); });
      const bene = voto.includes(true);
      bene ? (sfx.correct(), ctx.confetti?.()) : sfx.wrong();
      arena(centro, `<h2 class="st-dom">${esc(q.d)}</h2><div class="st-risp">${g.map((c, i) => `<div class="${voto[i] ? 'si' : 'no'}"><small>${esc(chi(c))}</small><b>${risp[i] ? esc(risp[i].toUpperCase()) : '—'}</b></div>`).join('')}</div>${q.r ? `<div class="st-esito si"><b>${esc(q.r.toUpperCase())}</b>${q.n ? `<small>${esc(q.n)}</small>` : ''}</div>` : ''}`, { umore: bene ? 'esulta' : 'triste' });
      comandi([{ id: 'avanti', label: 'Si va avanti', icon: '▶️', style: 'giallo' }], { testa: `Finale · ${titolo}` });
      for (;;) { const e = await evento(); if (!vivo || e.id === 'avanti' || e.id === 'next') return; }
    }

    // vince chi ha più punti (in tutto, o nella sola sfida a due). Se in testa sono pari: spareggio solo tra loro, oppure sceglie Fabio (un punto in più)
    async function vincitore() {
      const tutti = fin.g;
      for (;;) {
        const max = Math.max(...tutti.map(inFinale)), primi = tutti.filter(c => inFinale(c) === max);
        if (primi.length === 1) return primi[0];
        ctx.setQuestion(null);
        ctx.stage.innerHTML = `<div class="st st-fin"><h1 class="st-logo">Pareggio!</h1><div class="st-duello ${primi.length > 3 ? 'tanti' : ''}">${primi.map(c => carta(c, inFinale(c))).join('')}</div><div class="st-fabio">${fabio('sorpreso')}</div></div>`;
        ctx.setInfo('Pareggio in testa: fai una domanda in più, oppure scegli tu chi vince');
        ctx.phoneWait(null, { title: 'Pareggio! 🏆', text: 'Guarda la TV 📺', emoji: '🏆' });
        comandi([
          { id: 'testo', label: 'Domanda di spareggio', icon: '✏️', style: 'giallo', chiedi: 'Domanda di spareggio' },
          ...primi.map((c, i) => ({ id: 'w:' + i, pid: c.pid, nome: chi(c), sotto: 'vince', label: `Vince ${chi(c)}`, icon: '🏆' })),
        ], { testa: 'Finale · pareggio' });
        const e = await evento(); if (!vivo) return;
        const v = /^w:(\d+)$/.exec(e.id); if (v && primi[+v[1]]) { segna(primi[+v[1]], 1); continue; }
        const t = e.id === 'testo' && String(e.valore || '').trim();
        if (t) { await domandaScritta({ d: t, r: '' }, 'Spareggio', 'Spareggio', primi); if (!vivo) return; }
      }
    }
    function chiudi(podio) { vivo = false; fase = 'fine'; ctx.setControls([]); ctx.setQuestion(null); ctx.end({ podio }); }

    function azione(id, valore) {
      if (fase === 'fine') return;
      if (id === 'end') return chiudi(fase !== 'impostazioni');
      if (fase === 'impostazioni') {
        if (id === 'via' || id === 'next') return via();
        if (id === 'dacapo') { localStorage.removeItem(K_STATO); return via(); }
        if (id === 'file') return scegliFile();
        if (id === 'prova') return prova();
        if (id === 'modo') { cambiaModo(); return impostazioni(); }
        if (id === 'esci') return chiudi(false);
        if (id === 'abito') abito = SKIN[(SKIN.indexOf(abito) + 1) % SKIN.length] || abito;
        else if (!toccaSet(id, conc)) return;
        sfx.click(); return impostazioni();
      }
      // senza Fabio collegato non si va avanti: un tasto a caso scoprirebbe le risposte
      if (!ctx.gm) return ctx.toast('🎛️ Fabio si deve ricollegare');
      manda({ id, valore });
    }

    const salvato = await caricaSet();
    if (salvato?.dati) usa(salvato);
    impostazioni();
    // l'avviso "Fabio deve collegarsi" va e viene da solo
    let cera = ctx.gm;
    const tGm = setInterval(() => {
      // punti corretti a mano mentre si sta sul tabellone: si salvano subito, così una ricarica non li perde
      if (vivo && ['scegli', 'tabellone'].includes(fase) && inGioco().some(c => stato.punti[c.nome] !== puntiDi(c))) salva();
      if (ctx.gm !== cera) { cera = ctx.gm; if (fase === 'impostazioni') impostazioni(); } }, 1000);
    return {
      onAction: azione,
      onFile: carica,              // file mandati dall'iPad di Fabio
      onTimerEnd() { if (fin?.k) fin.ferma(); },
      onInput(p, d) { if (fin?.k && d?.k === fin.k) fin.scrive(p.id, d); },     // solo in finale: le risposte scritte
      onPlayerJoin(p) {
        if (fase === 'impostazioni') { if (set) { const v = conc.map(c => c.pid); usa(set); conc.forEach((c, i) => { if (v[i] && !conc.some(k => k !== c && k.pid === v[i])) c.pid = v[i]; }); } return impostazioni(); }
        if (fin?.k && fin.rimanda(p.id)) return;
        ctx.phoneWait(p.id, { title: 'Il Quiz di Fabio 🎙️', text: 'Guarda la TV 📺', emoji: '🎙️' });
      },
      destroy() {
        vivo = false; attesa = null; clearInterval(tGm);
        document.removeEventListener('dragover', sopra); document.removeEventListener('drop', molla);
        url.forEach(u => URL.revokeObjectURL(u));
      },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO: serve solo in finale, per scrivere le risposte
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const T = (window.__stage ||= {}), manda = t => { T.k = d.k; T.bozza = t; api.send({ k: d.k, t }); };
    if (T.k !== d.k) { T.k = d.k; T.bozza = ''; }
    if (view === 'tempo') {           // tempo scaduto: parte da sola la risposta lasciata a metà
      const t = (api.root.querySelector('#stp-in')?.value || T.bozza || '').trim();
      if (t) manda(t);
      api.root.innerHTML = `<div class="stp"><h2>⏱️ STOP!</h2>${t ? `<p class="stp-mia">${api.esc(t.toUpperCase())}</p>` : ''}</div>`;
      return;
    }
    if (d.mia && !T.cambia) {
      api.root.innerHTML = `<div class="stp"><small>${api.esc(d.titolo)}</small><h2>${api.esc(d.d)}</h2><p class="stp-mia">✅ ${api.esc(d.mia.toUpperCase())}</p><button class="btn panna" id="stp-cambia">✏️ Cambia</button></div>`;
      api.root.querySelector('#stp-cambia').onclick = () => { T.cambia = true; this.phone(view, d, api); };
      return;
    }
    api.root.innerHTML = `<form class="stp"><small>${api.esc(d.titolo)}</small><h2>${api.esc(d.d)}</h2><input id="stp-in" type="text" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="La tua risposta…" value="${api.esc(T.bozza || d.mia || '')}"><button class="btn big giallo">Invia</button></form>`;
    const inp = api.root.querySelector('#stp-in');
    inp.oninput = () => { T.bozza = inp.value; };
    api.root.querySelector('form').onsubmit = e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return inp.focus(); T.cambia = false; inp.blur(); api.vibrate(40); api.sfx.pop(); manda(t); };
  },
};
