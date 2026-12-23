// ============================================================
//  regia.js — 🎬 REGIA del laboratorio
//  - vai(gioco, momento): fa partire il gioco, i robot e un "pilota" (al posto del game master)
//    giocano velocissimi e il tempo si FERMA appena la TV mostra quel momento (js/momenti.js)
//  - pellicola: ogni schermata diversa viene ricordata (TV + mio telefono) e si può riguardare
//  - tempo: fermo / lento / normale / veloce per TV, iPad, telefoni e robot insieme (js/orologio.js)
//  I giochi non sanno niente della regia: qui si guarda solo cosa c'è sulla TV.
// ============================================================
import { MOMENTI, VALORI } from './momenti.js';

const VELOCE = 10, MAX_FOTO = 90;
const visibile = e => !!e && !e.closest('.hidden') && e.getClientRects().length > 0;
const PARTENZA = /^(via|inizia|parti|start|gioca|comincia|apri|si|ok)$/;
// comandi che il pilota non tocca mai: chiudono la partita o girano le impostazioni
const MAI = /^(end|esci|fine|file|foto|abito|dacapo|adulti|tema|togli|libreria|play|zoom|lobby|def|lampo|chiudi$)/;
const MAI_TESTO = /esci|termina|chiudi|impostazion|finisci|carica|cambia|modalit|quant|durata|tempo:|nuovo giocatore|⬜|✅/i;

export function creaRegia({ tv, frames, onStato = () => {}, onPreso = () => {} }) {
  const T = () => { try { return tv()?.contentWindow; } catch (e) { return null; } };
  const st = { vel: 1, pilota: null, cerca: null, foto: [], guardo: -1 };
  const ora = () => T()?.__orologio?.ora || 0;

  function velocita(v) {
    st.vel = v;
    for (const f of frames()) try { f.contentWindow.__orologio?.velocita(v); } catch (e) {}
    onStato(st);
  }

  // ---------- pilota: preme Avanti e i comandi del game master quando la partita aspetta ----------
  // modo 'corri' = tira dritto fino al momento; 'gioca' = una persona sta giocando: aspetta molto di più
  let firma = '', tFirma = 0, premuti = 0;
  function pilota() {
    const w = T(), c = w?.caciara; if (!c || !st.pilota || !st.vel) return;
    const S = c.S; if (S.screen !== 'game' || S.paused || !S.current) return;
    const adesso = ora(), ctl = S.current.controls || [], P = st.pilota;
    const f = [S.current.meta.id, S.overlay, S.nextWaiters.length, S.current.info, ctl.map(x => x.id + x.label).join(), w.document.querySelector('#stage > *')?.className].join('|');
    if (f !== firma || adesso < tFirma) { firma = f; tFirma = adesso; premuti = 0; }
    const fermo = adesso - tFirma, corri = P.modo === 'corri';
    const premi = id => { tFirma = adesso - (corri ? 1500 : 0); premuti++; id === null ? c.next() : c.action(id, VALORI[id]); };
    // tasti voluti da questo momento (in ordine)
    for (const t of P.tasti || []) {
      const r = t instanceof RegExp ? t : new RegExp(`^${t}(:|$)`), x = ctl.find(y => r.test(y.id));
      if (x && fermo > 500 && premuti < 4) return premi(x.id);
    }
    const via = ctl.find(x => PARTENZA.test(x.id));
    if (via && fermo > (corri ? 700 : 1200) && premuti < 3) return premi(via.id);
    if (S.nextWaiters.length) { if (fermo > (corri ? 1500 : 7000)) premi(null); return; }
    if (fermo < (corri ? P.calma || 4000 : 30000)) return;
    const buoni = ctl.filter(x => !MAI.test(x.id) && !MAI_TESTO.test(x.label || '') && !x.file && !x.chiedi && !x.segreto || (x.segreto && !MAI.test(x.id)));
    if (!buoni.length || Math.random() < .4) return premi(null);
    premi(buoni[Math.floor(Math.random() * buoni.length)].id);
  }

  // ---------- cerca il momento ----------
  function trovato(m) {
    const w = T(), d = w?.document, S = w?.caciara?.S; if (!d || S?.current?.meta?.id !== st.cerca.gioco) return false;
    if (typeof m.quando === 'function') return !!m.quando(d, S);
    return [...d.querySelectorAll(m.quando)].some(visibile);
  }
  function controlla() {
    const c = st.cerca; if (!c || c.preso) return;
    if (performance.now() > c.scade) { st.cerca = null; st.pilota = null; velocita(0); c.fine(false); return; }
    if (c.m.forza && !c.forzato && trovato({ quando: c.m.forza[0] })) { c.forzato = true; T().caciara.action(c.m.forza[1]); }
    if (c.m.piano) { const v = trovato({ quando: c.m.piano }) ? 1 : c.m.vel || VELOCE; if (v !== st.vel) velocita(v); }
    if (!trovato(c.m)) return;
    c.preso = true; st.pilota = null; onPreso(); velocita(1);   // fermi pilota e robot, se no vanno avanti
             // l'entrata si vede a velocità normale…
    c.stop = ora() + (c.m.dopo ?? 1600);  // …poi si ferma
  }
  function fermaSeArrivato() {
    const c = st.cerca; if (!c?.preso || ora() < c.stop) return;
    if (c.m.fermo && ora() < c.stop + 4000 && !c.m.fermo(T().document)) return;   // schermate lampo: si ferma nell'istante giusto
    // sopra c'è ancora un intermezzo ("E vincono…"): si aspetta che passi
    if (!/inter/.test(c.m.quando) && ora() < c.stop + 9000 && visibile(T().document.querySelector('.inter'))) { c.dopoInter = true; return; }
    if (c.dopoInter) { c.dopoInter = false; c.stop = ora() + 1500; return; }
    st.cerca = null; st.pilota = null; velocita(0); scatta(true); c.fine(true);
  }

  // ---------- pellicola ----------
  let ultimaForma = '', tScatto = 0, vista = '', tVista = 0;
  const forma = d => [...d.querySelectorAll('#stage *, #overlay *, .inter, .inter *')].slice(0, 260).map(e => e.tagName + (e.getAttribute('class') || '')).join();
  function copia(w) {
    const d = w.document, app = d.body.cloneNode(true), veri = [...d.body.querySelectorAll('*')], finti = [...app.querySelectorAll('*')], anim = [];
    veri.forEach((e, i) => {
      if (e.tagName === 'CANVAS') try { const im = d.createElement('img'); im.src = e.toDataURL(); im.className = e.className; im.style.cssText = e.style.cssText; if (!e.style.width) im.style.width = w.getComputedStyle(e).width; if (!e.style.height) im.style.height = w.getComputedStyle(e).height; finti[i].replaceWith(im); } catch (x) {}
      if (e.tagName === 'INPUT') finti[i].setAttribute('value', e.value);
      if (e.scrollTop) finti[i].dataset.scroll = e.scrollTop;
    });
    const ind = new Map(veri.map((e, i) => [e, i]));
    for (const a of d.getAnimations?.() || []) { const i = ind.get(a.effect?.target); if (i !== undefined && a.animationName) { finti[i].dataset.mv = i; anim.push([i, a.animationName, a.effect.pseudoElement || '', a.currentTime]); } }
    app.querySelectorAll('script, iframe').forEach(x => x.remove());
    const testa = [...d.querySelectorAll('link[rel=stylesheet], style')].filter(x => d.head.contains(x)).map(x => x.tagName === 'LINK' ? `<link rel="stylesheet" href="${x.href}">` : x.outerHTML).join('');
    const attr = e => [...e.attributes].map(a => `${a.name}="${a.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`).join(' ');
    return { html: `<!DOCTYPE html><html ${attr(d.documentElement)}><head><meta charset="utf-8"><base href="${d.baseURI}">${testa}</head><body ${attr(d.body)}>${app.innerHTML}</body></html>`, anim };
  }
  function scatta(forza) {
    const w = T(), d = w?.document, S = w?.caciara?.S; if (!d?.body || S?.screen !== 'game') return;
    const adesso = ora(), tu = frames('tu'); if (adesso < tScatto) tScatto = tVista = 0;
    let f = forma(d); try { f += [...tu.contentDocument.querySelectorAll('#view *')].slice(0, 120).map(e => e.tagName).join(); } catch (e) {}
    // si scatta a schermata assestata (0,6 s senza cambi), o comunque ogni 2 s se cambia di continuo
    if (f !== vista) { vista = f; tVista = adesso; }
    if (!forza && (f === ultimaForma || adesso - tVista < 600 && adesso - tScatto < 2000)) return;
    ultimaForma = f; tScatto = adesso;
    try {
      st.foto.push({ gioco: S.current?.meta?.nome || '', tv: copia(w), tel: tu ? copia(tu.contentWindow) : null });
      if (st.foto.length > MAX_FOTO) st.foto.shift();
      onStato(st);
    } catch (e) { console.warn('pellicola', e); }
  }
  // mostra una schermata ricordata dentro un iframe (animazioni ferme dov'erano)
  function proietta(frame, c) {
    frame.onload = () => {
      const w = frame.contentWindow, d = w.document;
      if (d.documentElement.style.getPropertyValue('--scale')) d.documentElement.style.setProperty('--scale', Math.min(w.innerWidth / 1600, w.innerHeight / 900));
      d.querySelectorAll('[data-scroll]').forEach(e => { e.scrollTop = e.dataset.scroll; });
      const t = new Map(c.anim.map(([i, n, p, x]) => [i + n + p, x]));
      for (const a of d.getAnimations()) { const e = a.effect?.target, k = e?.dataset.mv + a.animationName + (a.effect.pseudoElement || ''); try { const fine = a.effect.getComputedTiming().endTime; if (!t.has(k) || t.get(k) >= fine) a.finish(); else { a.pause(); a.currentTime = t.get(k); } } catch (x) { a.pause(); } }
      // Chrome a volte lascia bianco ciò che era trasparente quando l'animazione si è fermata: si ridisegna tutto
      d.body.style.display = 'none'; void d.body.offsetHeight; d.body.style.display = '';
    };
    frame.srcdoc = c.html;
  }

  const ivs = [setInterval(() => { controlla(); fermaSeArrivato(); pilota(); if (st.vel) scatta(); }, 25)];

  async function prepara(gioco) {
    const w = T(); if (!w?.caciara) return false;
    velocita(1); st.cerca = null; st.pilota = null; st.foto = []; ultimaForma = ''; tScatto = 0; firma = '';
    const c = w.caciara;
    if (c.S.nextWaiters.length) c.S.nextWaiters.length = 0;
    c.lobby(); if (c.S.paused) c.S.paused = false;
    delete w.__ptMg; delete w.__ptForza; delete w.__ptEvento; delete c.S.ricordi[gioco];
    return true;
  }

  return {
    st, velocita, proietta, scatta,
    momenti: id => [...(MOMENTI[id] || [])],
    // → Promise: true = fermo sul momento, false = non ci è arrivato in tempo
    async vai(gioco, m) {
      if (!await prepara(gioco)) return false;
      const w = T(), c = w.caciara;
      m.prima?.(w, c.S);
      return new Promise(fine => {
        st.cerca = { gioco, m, fine, scade: performance.now() + (m.max || 90) * 1000 };
        if (m.podio) { st.cerca.m = { quando: '.podium', dopo: 4200 }; c.provaPodio(gioco); return; }
        st.pilota = { modo: 'corri', tasti: m.tasti, calma: m.calma };
        c.startGame(gioco, { rivincita: !!m.dritto });
        velocita(m.vel || VELOCE);
      });
    },
    // una persona gioca coi robot: tempo normale, il pilota spinge solo se la partita resta ferma a lungo
    async gioca(gioco, m = {}) {
      if (!await prepara(gioco)) return false;
      const w = T(); m.prima?.(w, w.caciara.S);
      st.pilota = { modo: 'gioca' };
      w.caciara.startGame(gioco, { rivincita: !!m.dritto });
      return true;
    },
    annulla() { const c = st.cerca; st.cerca = null; st.pilota = null; velocita(1); c?.fine(null); },
    ferma() { ivs.forEach(clearInterval); },
  };
}
