// ============================================================
//  🤖 ROBOT del laboratorio: gioca al posto di un telefono finto.
//  Guarda lo schermo del telefono (stesso sito, iframe) e tocca come
//  una persona: a volte sbaglia, non è velocissimo, tiene premuto,
//  trascina, scuote. Regole speciali per i giochi che non bastano
//  i clic (Caciara Party, DJ Guerra, Impostore…), poi un "tocca un
//  bottone a caso" per tutto il resto.
//  const r = robot(iframe); r.attivo = true/false; r.ferma()
// ============================================================
const QUERY_DJ = ['estate', 'amore', 'ballare', 'notte', 'festa', 'roma', 'pizza', 'mare', 'rock', 'disco'];
const caso = a => a[Math.floor(Math.random() * a.length)];
const prob = p => Math.random() < p;

export function robot(frame, { velocita = 1 } = {}) {
  const st = { attivo: true, prossimo: 0, occupato: 0, ultimoGen: 0, dopo: 0, visto: 0, tenuto: null, viste: new WeakSet() };
  // il robot vive nel tempo del SUO telefono: se la regia del laboratorio ferma o accelera, lui fa lo stesso
  const orologio = () => frame.contentWindow.performance.now();
  const setTimeout = (f, ms) => frame.contentWindow?.setTimeout(f, ms);
  const tick = () => {
    if (!st.attivo) return;
    let doc, win;
    try { doc = frame.contentDocument; win = frame.contentWindow; } catch (e) { return; }
    if (!doc?.body || !win) return;
    const ora = orologio();
    if (ora < st.visto) st.occupato = st.prossimo = st.dopo = 0;   // telefono ricaricato: il suo orologio riparte da zero
    st.visto = ora;
    if (ora < st.dopo) return;
    st.dopo = ora + 130 / velocita;
    if (ora < st.occupato) return;
    try { passo(doc, win, ora); } catch (e) { /* il robot non deve mai rompere niente */ }
  };
  const iv = setInterval(tick, 20);

  const q = (doc, s) => doc.querySelector(s), qa = (doc, s) => [...doc.querySelectorAll(s)];
  const visibile = el => el && el.isConnected && !el.disabled && el.offsetParent !== null && !el.closest('.hidden,[hidden]');
  const evento = (win, el, tipo, x, y) => {
    const r = el.getBoundingClientRect();
    el.dispatchEvent(new win.PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x ?? r.left + r.width / 2, clientY: y ?? r.top + r.height / 2 }));
  };
  const premi = (win, el) => { evento(win, el, 'pointerdown'); setTimeout(() => { try { if (!el.isConnected) return; evento(win, el, 'pointerup'); el.click(); } catch (e) {} }, 40 + Math.random() * 60); };
  const tieni = (win, el, ms) => { evento(win, el, 'pointerdown'); st.occupato = orologio() + ms + 100; setTimeout(() => { try { evento(win, el, 'pointerup'); } catch (e) {} }, ms); };
  const pausa = (min, max) => { st.occupato = orologio() + (min + Math.random() * (max - min)) / velocita; };

  function passo(doc, win, ora) {
    // --- finestre che compaiono sopra a tutto ---
    const voto = q(doc, '#capo-voto:not(.hidden) .cvp-c');
    if (voto) { if (prob(.08)) { caso(qa(doc, '#capo-voto .cvp-c')).click(); pausa(800, 2000); } return; }
    if (q(doc, '#fus-chiede:not(.hidden)')) { if (prob(.05)) { q(doc, prob(.85) ? '#fus-si' : '#fus-no')?.click(); } return; }
    const view = q(doc, '#view'); if (!view || view.closest('.hidden')) return;

    // ================= TRAUMA DEL TRAM: la leva del giudice =================
    const guida = q(view, '.tmp-guida');
    if (guida) {
      const r = guida.getBoundingClientRect(), dec = q(view, '.tmp-leva.decidi');
      if (dec && prob(.08)) {
        const y = prob(.5) ? r.top + 2 : r.bottom - 2;
        evento(win, guida, 'pointerdown', r.left + r.width / 2, r.top + r.height / 2);
        setTimeout(() => { try { evento(win, guida, 'pointermove', r.left + r.width / 2, y); evento(win, guida, 'pointerup', r.left + r.width / 2, y); } catch (e) {} }, 300);
        pausa(2000, 3000);
      } else if (!dec && prob(.04)) {
        const y = r.top + Math.random() * r.height;
        evento(win, guida, 'pointerdown', r.left + r.width / 2, y); setTimeout(() => { try { evento(win, guida, 'pointerup', r.left + r.width / 2, y); } catch (e) {} }, 120);
      }
      return;
    }

    // ================= CACIARA PARTY =================
    if (q(view, '.ptp-dadone:not(.gira)')) { if (prob(.06)) premi(win, q(view, '.ptp-dadone')); return; }
    const pad = q(view, '.ptp-tap:not(.patata) .ptp-pad');
    if (pad) { if (prob(.75)) premi(win, pad); return; }
    const patata = q(view, '.ptp-tap.patata .ptp-pad:not([disabled])');
    if (patata) { if (prob(.07)) premi(win, patata); return; }
    const rif = q(view, '.ptp-rif');
    if (rif) { if (rif.classList.contains('verde') && !st.viste.has(rif)) { st.viste.add(rif); setTimeout(() => { try { evento(win, rif, 'pointerdown'); } catch (e) {} }, 220 + Math.random() * 380); } return; }
    // 🏎️ volante del Party: gas quasi sempre, sterzo a caso
    if (q(view, '.ptp-vol-attesa') || win.document.querySelector('.ptp-volfs')) {
      const T = win.__pt;
      if (T?.volFinto) { st.ang = (st.ang ?? 0) + (Math.random() - .5) * .5; T.volFinto(Math.sin(st.ang) * .8, Math.random() < .85, Math.random() < .05); }
      return;
    }
    // 🎮 joystick del Party: il robot "muove il dito" girando a caso e preme il tasto ogni tanto
    if (q(view, '.ptp-joy')) {
      const T = win.__pt;
      if (T?.joyDito) { st.ang = (st.ang ?? Math.random() * 6) + (Math.random() - .5) * .9; T.joyDito(Math.cos(st.ang) * .55, Math.sin(st.ang) * .55); }
      const b = q(view, '.ptp-joyb'); if (b && prob(.2)) evento(win, b, 'pointerdown');
      return;
    }
    // minigiochi di nuovi.js: la TV dice la mossa giusta (__ptAiuto), il robot la fa con un po' di errori
    const dit = q(view, '.ptp-dito'), pre = q(view, '.ptp-premi');
    if (dit || pre) {
      const T = win.__pt, k = Array.from({ length: win.parent.length }, (_, i) => win.parent[i]).map(f => { try { return f.__ptAiuto; } catch (e) { return null; } }).find(Boolean)?.(T.io);
      if (dit) {
        if (!T.ditoFinto || prob(.25)) return;
        st.sbanda = prob(.04) ? Math.random() * 6 : prob(.2) ? null : st.sbanda;
        if (st.sbanda != null) T.ditoFinto(Math.cos(st.sbanda), Math.sin(st.sbanda)); else if (k) T.ditoFinto(k.x + (Math.random() - .5) * .3, k.y + (Math.random() - .5) * .3);
        if (k?.spara && prob(.5)) { const b = q(view, '.ptp-dtasto'); if (b) evento(win, b, 'pointerdown'); }
      } else if (k && prob(.9)) {
        const b = q(pre, `[data-k="${prob(.97) ? k : 'b'}"]`) || q(pre, 'button'); evento(win, b, 'pointerdown');
      }
      return;
    }
    const arena = q(view, '.ptp-arena');
    if (arena) {
      const b = q(arena, '.buca')?.getBoundingClientRect(); if (!b) return;
      if (!st.tenuto) { st.tenuto = arena; evento(win, arena, 'pointerdown', b.left + b.width / 2 + 40, b.top + b.height / 2 + 40); }
      evento(win, arena, 'pointermove', b.left + b.width / 2 + (Math.random() - .5) * 20, b.top + b.height / 2 + (Math.random() - .5) * 20);
      return;
    } else st.tenuto = null;
    const ago = q(view, '.ptp-barra .ago');
    if (ago) { const l = parseFloat(ago.style.left); if (l > 38 && l < 62 && prob(.5)) { evento(win, q(view, '.ptp-gira'), 'pointerdown'); pausa(500, 900); } return; }
    if (q(view, '.ptp-acqua')) { if (q(view, '.ptp-acqua.abbocca') && prob(.6)) { evento(win, q(view, '.ptp-tira'), 'pointerdown'); pausa(800, 1200); } return; }
    const zen = q(view, '.ptp-zen');
    if (zen) { if (!zen.classList.contains('giu')) evento(win, zen, 'pointerdown'); return; }
    if (q(view, '.ptp-tast')) {
      const n = 3 + Math.floor(Math.random() * 12);
      String(n).split('').forEach((c, i) => setTimeout(() => q(view, `[data-k="${c}"]`)?.click(), 200 * (i + 1)));
      setTimeout(() => q(view, '[data-k="✓"]')?.click(), 200 * (String(n).length + 1));
      pausa(2500, 5000); return;
    }
    const bott = qa(view, '.ptp-bott button:not([disabled])');
    if (bott.length) { if (prob(.5)) { evento(win, caso(bott), 'pointerdown'); pausa(350, 900); } return; }
    const tre = qa(view, '.ptp-tre button:not([disabled])');
    if (tre.length) { if (prob(.1)) { caso(tre).click(); pausa(1000, 2000); } return; }
    const dieci = qa(view, '.ptp-dieci button:not([disabled])');
    if (dieci.length) { if (prob(.1)) { caso(dieci).click(); pausa(1000, 2000); } return; }
    const quattro = qa(view, '.ptp-quattro button');
    if (quattro.length) {
      const seq = win.__pt?.seq; if (!seq || st.viste.has(seq)) return;
      st.viste.add(seq); const sbaglia = prob(.15);
      seq.forEach((k, i) => setTimeout(() => { try { evento(win, quattro[sbaglia && i === seq.length - 1 ? (k + 1) % 4 : k], 'pointerdown'); } catch (e) {} }, 450 * (i + 1) + 300));
      pausa(450 * seq.length + 800, 450 * seq.length + 1200); return;
    }
    const corr = qa(view, '.ptp-corr button');
    if (corr.length) {
      if (!q(view, '.ptp-corr button.sel') && prob(.1)) { caso(corr).click(); for (let i = 0; i < Math.random() * 5; i++) q(view, '[data-d="1"]')?.click(); setTimeout(() => q(view, '.ptp-ok')?.click(), 300); pausa(1500, 3000); }
      return;
    }
    // Party: duello, bivio, oggetti, minigiochi nuovi (dicembre 2026)
    const rivali = qa(view, '.ptp-rivali button');
    if (rivali.length) { if (prob(.1)) { caso(rivali).click(); pausa(1000, 2000); } return; }
    const biv = qa(view, '.ptp-biv button');
    if (biv.length) { if (prob(.1)) { caso(biv).click(); pausa(1000, 2000); } return; }
    const ogg = qa(view, '.ptp-ogg > button');
    if (ogg.length && prob(.03)) { caso(ogg).click(); pausa(600, 1200); return; }
    const trucco = qa(view, '.ptp-trucco button');
    if (trucco.length) { caso(trucco).click(); pausa(600, 1200); return; }
    const scarta = qa(view, '.ptp-scarta button');
    if (scarta.length && prob(.1)) { caso(scarta).click(); return; }
    const nove = qa(view, '.ptp-nove button:not([disabled])');
    if (nove.length) { if (prob(.1)) { caso(nove).click(); pausa(800, 1500); } return; }
    const sedici = qa(view, '.ptp-sedici button');
    if (sedici.length) {
      if (prob(.3)) { const c = {}; sedici.forEach(b => c[b.textContent] = (c[b.textContent] || 0) + 1); const giusta = sedici.find(b => c[b.textContent] === 1); evento(win, prob(.85) && giusta ? giusta : caso(sedici), 'pointerdown'); pausa(400, 1100); }
      return;
    }
    const gregge = qa(view, '.ptp-gopz button:not([disabled])');
    if (gregge.length) { if (prob(.1)) { caso(gregge).click(); pausa(800, 1500); } return; }
    const inc = q(view, '.ptp-incb:not([disabled])');
    if (inc) { if (prob(.03)) evento(win, inc, 'pointerdown'); return; }
    const sab = qa(view, '.ptp-sb:not([disabled])');
    if (q(view, '.ptp-sab')) { if (sab.length && prob(.04)) evento(win, caso(sab), 'pointerdown'); return; }

    // ================= DJ GUERRA =================
    const form = q(view, '.djp-form');
    if (form) {
      if (!q(view, '.djp-r') && !q(view, '.djp-mia')) { if (prob(.05)) { q(form, 'input').value = caso(QUERY_DJ); form.requestSubmit(); pausa(2500, 4000); } return; }
      const manda = qa(view, '[data-m]');
      if (manda.length && !q(view, '.djp-mia') && prob(.08)) { caso(manda).click(); pausa(2000, 4000); }
      return;
    }
    const djv = qa(view, '.djp-v:not([disabled])');
    if (djv.length) { if (!q(view, '.djp-v.sel') && prob(.08)) caso(djv).click(); return; }

    // ================= "tieni premuto" (Impostore e simili) =================
    const tieniEl = qa(view, '*').find(e => e.children.length < 6 && /tieni premuto/i.test(e.textContent || '') && e.offsetParent !== null);
    if (tieniEl && !st.viste.has(tieniEl)) { st.viste.add(tieniEl); const c = tieniEl.closest('[class]') || tieniEl; tieni(win, c, 1600 + Math.random() * 800); return; }

    // ================= campi di testo (didascalie del Meme, Sarabanda senza GM…): scrive qualcosa =================
    const campo = qa(view, 'textarea, input[type="text"], input:not([type])').find(e => visibile(e) && !e.value && !e.closest('header'));
    if (campo && ora >= st.prossimo && prob(.5)) {
      const FRASI = ['QUANDO IL WIFI SALTA', 'io il lunedì mattina', 'quando la nonna dice mangia ancora', 'POV: hai finito il caffè', 'il mio conto in banca', 'Quando arriva la pizza'];
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), 'value')?.set;
      setter ? setter.call(campo, caso(FRASI)) : (campo.value = caso(FRASI));
      campo.dispatchEvent(new win.Event('input', { bubbles: true }));
      pausa(800, 2000); return;
    }

    // ================= tutto il resto: un bottone a caso, con calma =================
    if (ora < st.prossimo) return;
    const cand = qa(view, 'button, [role="button"], .card[data-k], [data-r], [data-id].cliccabile').filter(e => visibile(e) && !/cambia|esci|⛶|🗗|nuova votazione|votate il capo|foto|carica|annulla|schermo|scatta|permesso|attiva/i.test(e.textContent || '') && !e.closest('header'));
    if (!cand.length) return;
    // il BIP del Tabù e il PRENOTA si premono di rado, sennò è il caos
    const pesati = cand.flatMap(e => /\bbip\b|prenota/i.test(e.textContent || '') ? (prob(.08) ? [e] : []) : [e, e, e]);
    if (!pesati.length) return;
    const el = caso(pesati);
    premi(win, el);
    st.prossimo = ora + (900 + Math.random() * 1800) / velocita;
  }

  return {
    get attivo() { return st.attivo; },
    set attivo(v) { st.attivo = !!v; st.tenuto = null; },
    ferma() { clearInterval(iv); },
    // 📳 scossa finta (dado, corsa, fune…)
    scuoti(ms = 1200) {
      const win = frame.contentWindow; if (!win) return;
      const t0 = orologio();
      const i = setInterval(() => {
        try { win.dispatchEvent(new win.DeviceMotionEvent('devicemotion', { acceleration: { x: 12 + Math.random() * 10, y: 4, z: 3 }, accelerationIncludingGravity: { x: 12, y: 13, z: 3 }, interval: 16 })); } catch (e) {}
        if (orologio() - t0 > ms) clearInterval(i);
      }, 120);
    },
  };
}
