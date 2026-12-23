// ============================================================
//  FUGA DAL PIANETA 🚀  — cooperativo a urla
//  Ognuno ha sul telefono un pannello di comandi dai nomi assurdi.
//  Sul telefono compaiono ORDINI a tempo ("Accendi il Frullatore
//  Quantico"), ma quasi sempre il comando è sul pannello di un
//  ALTRO: bisogna urlarlo. Ordine eseguito = la nave avanza;
//  scaduto = danni allo scafo.
//  Durata a scelta (3/5/7 settori); la difficoltà cresce da sola.
//  Ogni settore ha i suoi IMPREVISTI:
//   ☄️ scuoti  → tutti scuotono il telefono insieme
//   ⚡ disturbo → ordini con qualche lettera disturbata
//   🔧 guasto  → un pannello si rompe: comandi mescolati, uno cambia nome
//   📺 tv      → ordine per tutta la squadra sulla TV (+ allarme sui telefoni)
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const caso = a => a[Math.floor(Math.random() * a.length)];

// [nome, articolo] (f = femminile → l'aggettivo in -o diventa -a)
const NOMI = [['Flussometro', 'il'], ['Turbina', 'la'], ['Frullatore', 'il'], ['Pistone', 'il'], ['Valvola', 'la'], ['Antenna', "l'", 'f'], ['Bobina', 'la'], ['Propulsore', 'il'], ['Ventola', 'la'], ['Condensatore', 'il'], ['Ciambella', 'la'], ['Tostapane', 'il'], ['Manovella', 'la'], ['Spremitore', 'lo'], ['Diffusore', 'il'], ['Ruotatore', 'il'], ['Pentolone', 'il'], ['Scaldabagno', 'lo'], ['Ammortizzatore', "l'"], ['Grattugia', 'la'], ['Fischietto', 'il'], ['Molla', 'la'], ['Sbattitore', 'lo'], ['Cucchiaione', 'il'], ['Padella', 'la'], ['Ombrello', "l'"], ['Trombone', 'il'], ['Zampogna', 'la'], ['Cannocchiale', 'il'], ['Bilancia', 'la']];
const femminile = n => n[1] === 'la' || n[2] === 'f';
const accorda = (agg, f) => f && !agg.includes(' ') && agg.endsWith('o') ? agg.slice(0, -1) + 'a' : agg;
const AGG = ['Quantico', 'Gorgonzola', 'Ionico', 'Sbilenco', 'Cosmico', 'Molleggiato', 'Fotonico', 'Croccante', 'Gravitazionale', 'Arrugginito', 'Al Neutrino', 'Tremolante', 'Iperspaziale', 'Fritto', 'Antimateria', 'Nucleare', 'Del Nonno', 'Gommoso', 'Turbo', 'Al Plasma', 'Supersonico', 'Peloso', 'Ribelle', 'Galattico', 'Profumato', 'Al Ragù', 'Bislacco', 'Magnetico'];

const SETTORI = {
  decollo:     { nome: 'Decollo', emoji: '🌍', eventi: [], desc: 'Prendete confidenza coi comandi' },
  asteroidi:   { nome: 'Cintura di asteroidi', emoji: '☄️', eventi: ['scuoti'], desc: 'Arrivano asteroidi: SCUOTETE tutti!' },
  tempesta:    { nome: 'Tempesta ionica', emoji: '⚡', eventi: ['disturbo', 'scuoti'], desc: 'Gli ordini arrivano disturbati' },
  nebulosa:    { nome: 'Nebulosa elettrica', emoji: '🌫️', eventi: ['guasto'], desc: 'I pannelli si guastano e cambiano' },
  pirati:      { nome: 'Pirati spaziali', emoji: '🏴‍☠️', eventi: ['tv', 'scuoti'], desc: 'Ordini urgenti dalla TV' },
  buconero:    { nome: 'Buco nero', emoji: '🕳️', eventi: ['tv', 'guasto', 'disturbo'], desc: 'Un po\' di tutto, più veloce' },
  atterraggio: { nome: 'Atterraggio', emoji: '🛬', eventi: ['tv', 'scuoti', 'guasto', 'disturbo'], desc: 'Ultimo sforzo: tutto insieme!' },
};
const DURATE = {
  corta: ['decollo', 'asteroidi', 'buconero'],
  media: ['decollo', 'asteroidi', 'tempesta', 'pirati', 'buconero'],
  lunga: ['decollo', 'asteroidi', 'tempesta', 'nebulosa', 'pirati', 'buconero', 'atterraggio'],
};
const NOMI_DURATA = { corta: 'Corta', media: 'Media', lunga: 'Lunga' };
const SIMBOLI = '▒#%&@$?*';
// disturbo "ma non troppo": al massimo UNA lettera per parola (mai la prima), solo in circa metà delle parole lunghe
function disturba(t) {
  return t.split(' ').map(w => {
    const lettere = [...w].map((c, i) => i > 0 && /[a-zà-ù]/i.test(c) ? i : -1).filter(i => i > 0);
    if (w.length < 5 || !lettere.length || Math.random() > .5) return w;
    const i = caso(lettere), a = [...w]; a[i] = caso([...SIMBOLI]); return a.join('');
  }).join(' ');
}
const SCOSSE = 6;   // scosse (o tocchi) a testa per schivare gli asteroidi

let ALL = null;      // telefono: stato dell'allarme scosse (contatore locale)

export default {
  nome: 'Fuga dal Pianeta',
  corto: 'Fuga Spaziale',
  icona: '🚀',
  colore: '#4FC3FF',
  descrizione: 'Ognuno ha comandi diversi, gli ordini arrivano agli altri: URLATE! Asteroidi, tempeste, pannelli che si rompono e ordini dalla TV.',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,
  senzaPunti: true,   // cooperativo: niente numeri nella barra e niente podio

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const conTel = p => p && !p.local && p.connected !== false;

    let durata = 'media';
    // 🔁 impostazioni ricordate per la rivincita
    ({ durata = durata } = ctx.ricordo || {});
    ctx.ricorda(() => ({ durata }));
    let fase = 'impostazioni', giocanti = [], rotta = [], settore = 0;
    let controlli = new Map();          // id → { id, tipo, nome, art, v, pid, ordine (posizione sul pannello) }
    let ordini = new Map();             // pid → { id, cid, voluto, testo, visto, scade, dur }
    let evento = null;                  // { tipo, testo, scade, dur, fatti:Set, … }
    let fatti = 0, obiettivo = 0, scafo = 100, inPausa = false, tick = null, pausaDa = 0, prossimoEvento = 0;
    let fattiTot = 0, persiTot = 0;
    const merito = new Map();           // pid → ordini eseguiti (chi ha toccato)
    const diario = [];

    const S = () => SETTORI[rotta[settore]];
    const k = () => settore / Math.max(1, rotta.length - 1);          // 0 → 1 lungo la rotta: la difficoltà cresce
    // dicembre 2026 (Marco: 'sembra impossibile'): ordini più lunghi (+1 s per ogni giocatore oltre 3), danni più bassi, riparazioni tra i settori
    const durOrdine = () => Math.round((16 - 5 * k() + Math.max(0, giocanti.length - 3)) * 1000);   // 16 s → 11 s
    const danno = () => Math.round(5 + 4 * k());                       // 5 → 9
    const RIPARA = 15;
    const pulisci = () => clearInterval(tick);
    const ora = () => performance.now();

    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      const n = ctx.players().filter(conTel).length;
      const r = DURATE[durata];
      ctx.stage.innerHTML = `<div class="fu"><div class="fu-stelle"></div><div class="fu-setup">
        <div class="fu-razzo-big">🚀</div>
        <h1 class="fu-logo">Fuga dal Pianeta</h1>
        <p class="fu-sub">Ognuno ha comandi diversi. Gli ordini arrivano… agli altri. <b>URLATE!</b> Più si va avanti, più è dura.</p>
        <div class="fu-box"><h3>Durata del viaggio</h3><div class="fu-seg">${Object.keys(DURATE).map(d => `<button class="${d === durata ? 'on' : ''}" data-d="${d}">${NOMI_DURATA[d]} <small>${DURATE[d].length} settori</small></button>`).join('')}</div></div>
        <div class="fu-settori">${r.map((id, i) => `<div style="animation-delay:${i * .07}s"><span>${SETTORI[id].emoji}</span><b>${i + 1}. ${SETTORI[id].nome}</b><small>${SETTORI[id].desc}</small></div>`).join('')}<div class="arrivo"><span>🏠</span><b>Casa!</b></div></div>
        ${n < 2 ? `<p class="fu-warn">Servono almeno 2 telefoni (ora ${n})</p>` : ''}
        <button class="btn big cielo" data-a="via">🚀 Accendi i motori</button>
      </div></div>`;
      ctx.stage.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.stage.querySelectorAll('[data-d]').forEach(b => b.onclick = () => azione('d:' + b.dataset.d));
      ctx.setInfo(`Fuga dal Pianeta · viaggio ${NOMI_DURATA[durata].toLowerCase()}`);
      ctx.setControls([
        { id: 'via', label: 'Accendi i motori', icon: '🚀', style: 'cielo' },
        { id: 'd:' + ({ corta: 'media', media: 'lunga', lunga: 'corta' }[durata]), label: `Durata: ${NOMI_DURATA[durata]}`, icon: '🗺️', style: 'panna' },
        { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' },
      ]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Fuga dal Pianeta 🚀', text: 'Allacciate le cinture…', emoji: '🧑‍🚀' });
    }

    // ---------------- settori ----------------
    const nomeNuovo = (usati) => {
      for (let t = 0; t < 50; t++) { const n = caso(NOMI), a = caso(AGG), nome = `${n[0]} ${accorda(a, femminile(n))}`; if (!usati.has(nome)) return { nome, art: n[1] }; }
      return { nome: 'Coso ' + Math.floor(Math.random() * 99), art: 'il' };
    };
    function nuoviPannelli() {
      controlli = new Map();
      const perTesta = giocanti.length <= 2 ? 6 : giocanti.length <= 4 ? 5 : 4;
      const usati = new Set();
      let kk = 0;
      for (const p of giocanti) for (let j = 0; j < perTesta; j++) {
        const tipo = caso(['bottone', 'interruttore', 'interruttore', 'leva']);
        const { nome, art } = nomeNuovo(usati); usati.add(nome);
        const id = 'c' + kk++;
        controlli.set(id, { id, tipo, nome, art, v: tipo === 'leva' ? Math.floor(Math.random() * 4) : tipo === 'interruttore' ? Math.random() < .5 : 0, pid: p.id, ordine: j });
      }
    }
    async function avviaSettore() {
      fase = 'intro';
      nuoviPannelli();
      ordini = new Map(); evento = null; fatti = 0;
      obiettivo = 4 + 3 * giocanti.length + Math.round(3 * k());
      const riparato = settore > 0 && scafo < 100 ? Math.min(RIPARA, 100 - scafo) : 0;
      scafo += riparato;
      const s = S();
      for (const p of giocanti) ctx.phoneWait(p.id, { title: `${s.emoji} ${s.nome}`, text: 'Nuovo pannello in arrivo!', emoji: '🧑‍🚀' });
      await ctx.intermezzo('round', { titolo: `${s.emoji} Settore ${settore + 1}/${rotta.length}: ${s.nome}`, sottotitolo: `${s.desc} · ${obiettivo} ordini · ${(durOrdine() / 1000).toFixed(1).replace('.0', '')} s a ordine${riparato ? ` · 🔧 scafo riparato +${riparato}%` : ''}`, durata: 3600 });
      if (fase !== 'intro') return;
      fase = 'gioco';
      prossimoEvento = ora() + 14000 + Math.random() * 6000;
      giocanti.forEach((p, i) => nuovoOrdine(p, 500 + i * 900 + Math.random() * 600));   // ordini sfalsati: non scadono tutti insieme
      disegna(); mandaTutti();
      pulisci();
      tick = setInterval(giro, 200);
      ctx.setControls([{ id: 'salta', label: 'Salta il settore', icon: '⏭️', style: 'panna' }, { id: 'end', label: 'Abbandona la nave', icon: '🚪', style: 'corallo' }]);
    }

    const articolo = c => c.art === "l'" ? "l'" : c.art + ' ';
    const Articolo = c => { const a = articolo(c); return a[0].toUpperCase() + a.slice(1); };
    function testoOrdine(c, voluto) {
      if (c.tipo === 'bottone') return `Premi ${articolo(c)}${c.nome}!`;
      if (c.tipo === 'interruttore') return `${voluto ? 'Accendi' : 'Spegni'} ${articolo(c)}${c.nome}!`;
      return `Porta ${articolo(c)}${c.nome} a ${voluto}!`;
    }
    function nuovoOrdine(p, ritardo = 0) {
      ordini.delete(p.id);
      setTimeout(() => {
        if (fase !== 'gioco' || ordini.has(p.id)) return;
        if (!conTel(ctx.player(p.id))) return nuovoOrdine(p, 2000);       // telefono scollegato: niente ordini (e niente danni)
        const occupati = new Set([...ordini.values()].map(o => o.cid));
        const tutti = [...controlli.values()].filter(c => !occupati.has(c.id) && conTel(ctx.player(c.pid)));
        const altrui = tutti.filter(c => c.pid !== p.id);
        const c = caso(altrui.length && Math.random() < .8 ? altrui : tutti);
        if (!c) return;
        let voluto = 0;
        if (c.tipo === 'interruttore') voluto = !c.v;
        if (c.tipo === 'leva') voluto = caso([0, 1, 2, 3].filter(x => x !== c.v));
        const dur = durOrdine(), testo = testoOrdine(c, voluto);
        ordini.set(p.id, { id: Math.random().toString(36).slice(2), cid: c.id, voluto, testo, visto: S().eventi.includes('disturbo') ? disturba(testo) : testo, scade: ora() + dur, dur });
        manda(p);
      }, ritardo);
    }

    // ---------------- il cuore: scadenze ed eventi ----------------
    function giro() {
      if (fase !== 'gioco' || inPausa) return;
      const t = ora();
      for (const [pid, o] of ordini) {
        const c = controlli.get(o.cid);
        if (!conTel(ctx.player(pid)) || (c && !conTel(ctx.player(c.pid)))) {   // qualcuno è caduto dalla rete: l'ordine si annulla, niente danni
          ordini.delete(pid); const p = giocanti.find(x => x.id === pid); if (p) nuovoOrdine(p, 1500); continue;
        }
        if (t <= o.scade) continue;
        colpo(danno(), `Ordine di <b>${esc(ctx.player(pid)?.name || '?')}</b> scaduto: ${esc(o.testo)}`, pid);
        if (fase !== 'gioco') return;
        const p = giocanti.find(x => x.id === pid);
        if (p) nuovoOrdine(p, 700);
      }
      if (evento && t > evento.scade) fineEvento(false);
      if (!evento && t > prossimoEvento) avviaEvento();
      aggiornaCerchi();
    }
    function colpo(d, testo, pid) {
      scafo -= d; persiTot++;
      sfx.wrong?.();
      log('💥', testo);
      // il motivo del danno, grande sulla TV (così non sembra 'a caso')
      const box = ctx.stage.querySelector('.fu-gioco');
      if (box) {
        box.querySelector('.fu-colpo')?.remove();
        const el = document.createElement('div'); el.className = 'fu-colpo';
        el.innerHTML = `<b>💥 −${d}%</b><span>${testo}</span>`;
        box.appendChild(el); setTimeout(() => el.remove(), 2600);
      }
      if (pid) { const a = ctx.stage.querySelector(`.fu-p[data-id="${pid}"]`); a?.classList.remove('colpito'); void a?.offsetWidth; a?.classList.add('colpito'); }
      const n = ctx.stage.querySelector('.fu-nave'); n?.classList.remove('colpita'); void n?.offsetWidth; n?.classList.add('colpita');
      ctx.stage.querySelector('.fu-schermo')?.classList.add('rosso'); setTimeout(() => ctx.stage.querySelector('.fu-schermo')?.classList.remove('rosso'), 450);
      if (scafo <= 0) return schianto();
      aggiornaHud(); mandaTutti();
    }

    // ---- imprevisti
    function avviaEvento(voluto) {
      const tipi = voluto ? [voluto] : S().eventi.filter(e => e !== 'disturbo');
      prossimoEvento = ora() + 22000 + Math.random() * 8000 - 6000 * k();
      if (!tipi.length) return;
      const tipo = caso(tipi);
      if (tipo === 'guasto') return guasto();
      if (tipo === 'scuoti') {
        evento = { tipo, testo: '☄️ ASTEROIDI! SCUOTETE TUTTI IL TELEFONO!', dur: 11000, scade: ora() + 11000, fatti: new Set() };
        sfx.buzzer?.();
      } else {   // ordine dalla TV per tutta la squadra
        const ci = [...controlli.values()];
        const scelte = [];
        if (ci.some(c => c.tipo === 'interruttore')) scelte.push({ k: 'int', v: true, testo: 'ACCENDETE tutti i vostri interruttori!' }, { k: 'int', v: false, testo: 'SPEGNETE tutti i vostri interruttori!' });
        if (ci.some(c => c.tipo === 'leva')) { const v = Math.floor(Math.random() * 4); scelte.push({ k: 'leva', v, testo: `Mettete TUTTE le vostre leve a ${v}!` }); }
        if (ci.some(c => c.tipo === 'bottone')) scelte.push({ k: 'bot', testo: 'Premete TUTTI un bottone del vostro pannello!' });
        const s = caso(scelte); if (!s) return;
        evento = { tipo: 'tv', ...s, testo: '📺 ' + s.testo, dur: 15000 - 3000 * k(), scade: 0, fatti: new Set() };
        evento.scade = ora() + evento.dur;
        sfx.fanfare?.();
        controllaTv();
      }
      log(tipo === 'scuoti' ? '☄️' : '📺', `<b>${esc(evento.testo.replace(/^\S+ /, ''))}</b>`);
      disegna(); mandaTutti();
    }
    // per l'ordine dalla TV: chi ha già sistemato il suo pannello? (chi non ha quel tipo di comando è a posto)
    function controllaTv() {
      if (evento?.tipo !== 'tv') return;
      for (const p of giocanti) {
        const miei = [...controlli.values()].filter(c => c.pid === p.id);
        let ok = true;
        if (evento.k === 'int') ok = miei.filter(c => c.tipo === 'interruttore').every(c => c.v === evento.v);
        if (evento.k === 'leva') ok = miei.filter(c => c.tipo === 'leva').every(c => c.v === evento.v);
        if (evento.k === 'bot') ok = evento.fatti.has(p.id) || !miei.some(c => c.tipo === 'bottone');
        if (ok) evento.fatti.add(p.id); else if (evento.k !== 'bot') evento.fatti.delete(p.id);
      }
      if (giocanti.every(p => evento.fatti.has(p.id) || !conTel(ctx.player(p.id)))) fineEvento(true);
    }
    function scossa(p) {
      if (fase !== 'gioco' || evento?.tipo !== 'scuoti') return;
      evento.fatti.add(p.id);
      ctx.stage.querySelector(`.fu-p[data-id="${p.id}"]`)?.classList.add('scosso');
      if (giocanti.every(q => evento.fatti.has(q.id) || !conTel(ctx.player(q.id)))) fineEvento(true);
      else manda(p);
    }
    function fineEvento(ok) {
      const e = evento; evento = null;
      if (ok) {
        fatti += 2; fattiTot += 2; sfx.correct?.();
        log('🛡️', e.tipo === 'scuoti' ? 'Asteroidi schivati! +2' : 'Ordine della TV eseguito! +2');
        if (fatti >= obiettivo) return settoreFatto();
        aggiornaHud(); disegna(); mandaTutti();
      } else {
        const manca = giocanti.filter(q => !e.fatti.has(q.id) && conTel(ctx.player(q.id))).map(q => q.name).join(', ');
        colpo(danno(), (e.tipo === 'scuoti' ? 'Gli asteroidi ci hanno preso!' : 'Ordine della TV non eseguito!') + (manca ? ` Mancava: <b>${esc(manca)}</b>` : ''));
        if (fase === 'gioco') { disegna(); mandaTutti(); }
      }
    }
    function guasto() {
      const p = caso(giocanti); if (!p) return;
      const miei = shuffle([...controlli.values()].filter(c => c.pid === p.id));
      miei.forEach((c, i) => { c.ordine = i; });
      const c = caso(miei), vecchio = `${Articolo(c)}${c.nome}`;
      const usati = new Set([...controlli.values()].map(x => x.nome));
      Object.assign(c, nomeNuovo(usati));
      // gli ordini su quel comando cambiano nome anche loro
      for (const [pid, o] of ordini) if (o.cid === c.id) { o.testo = testoOrdine(c, o.voluto); o.visto = S().eventi.includes('disturbo') ? disturba(o.testo) : o.testo; const q = giocanti.find(x => x.id === pid); if (q) manda(q); }
      sfx.buzzer?.();
      log('🔧', `Guasto sul pannello di <b>${esc(p.name)}</b>: ${esc(vecchio)} ora si chiama <b>${esc(c.nome)}</b>!`);
      ctx.stage.querySelector(`.fu-p[data-id="${p.id}"]`)?.classList.add('guasto');
      setTimeout(() => ctx.stage.querySelector(`.fu-p[data-id="${p.id}"]`)?.classList.remove('guasto'), 1600);
      manda(p, { guasto: `${vecchio} → ${c.nome}` });
    }

    function agisci(p, d) {
      if (fase !== 'gioco') return;
      const c = controlli.get(d.id);
      if (!c || c.pid !== p.id) return;
      if (c.tipo === 'interruttore') c.v = !c.v;
      else if (c.tipo === 'leva') { const v = Number(d.v); if (!(v >= 0 && v <= 3)) return; c.v = v; }
      else if (evento?.tipo === 'tv' && evento.k === 'bot') evento.fatti.add(p.id);
      // un ordine soddisfatto?
      let ok = false;
      for (const [pid, o] of ordini) {
        if (o.cid !== c.id) continue;
        if (c.tipo === 'bottone' || c.v === o.voluto) {
          ok = true; fatti++; fattiTot++;
          merito.set(p.id, (merito.get(p.id) || 0) + 1);
          log('✅', `${esc(o.testo.replace(/!$/, ''))} · <b>${esc(p.name)}</b>`);
          const q = giocanti.find(x => x.id === pid);
          ctx.stage.querySelector(`.fu-p[data-id="${pid}"]`)?.classList.add('ok');
          setTimeout(() => ctx.stage.querySelector(`.fu-p[data-id="${pid}"]`)?.classList.remove('ok'), 700);
          if (q) nuovoOrdine(q, 600);
        }
      }
      ok ? sfx.correct?.() || sfx.pop() : sfx.click?.();
      if (fatti >= obiettivo) return settoreFatto();
      controllaTv();
      if (fase !== 'gioco') return;
      manda(p);
      aggiornaHud();
    }

    // ---------------- TV ----------------
    function log(e, t) { diario.unshift({ e, t }); diario.length = Math.min(diario.length, 3); const d = ctx.stage.querySelector('.fu-diario'); if (d) d.innerHTML = righe(); }
    const righe = () => diario.map((x, i) => `<div class="${i ? '' : 'nuovo'}"><span>${x.e}</span><p>${x.t}</p></div>`).join('');
    const SCENA = { decollo: '🏙️ 🌳 🏭', asteroidi: '☄️ 🪨 ☄️ 🪨', tempesta: '⚡ 🌩️ ⚡', nebulosa: '🌫️ ✨ 🌫️', pirati: '🏴‍☠️ 🛸 💣', buconero: '🌀 🕳️ 🌀', atterraggio: '🏠 🌍 🛬' };
    function disegna() {
      const s = S(), prossimo = settore < rotta.length - 1 ? SETTORI[rotta[settore + 1]].emoji : '🏠';
      ctx.stage.innerHTML = `<div class="fu fu-gioco fu-${rotta[settore]}"><div class="fu-stelle veloci"></div>
        <div class="fu-scena">${SCENA[rotta[settore]].split(' ').map((e, i) => `<span style="--i:${i}">${e}</span>`).join('')}</div>
        <div class="fu-hud">
          <div class="fu-sett"><span>${s.emoji}</span><div><b>${esc(s.nome)}</b><div class="fu-tappe">${rotta.map((id, i) => `<i class="${i < settore ? 'fatto' : i === settore ? 'qui' : ''}">${SETTORI[id].emoji}</i>`).join('')}<i>🏠</i></div></div></div>
          <div class="fu-scafo"><span>🛡️ Scafo</span><div class="fu-barra"><div></div></div><b></b></div>
        </div>
        <div class="fu-schermo">
          <div class="fu-rotta"><span class="fu-da">${s.emoji}</span><div class="fu-linea"><div class="fu-nave"><span>🚀</span><em class="fumo">💨</em><em class="fuoco">🔥</em></div></div><span class="fu-a">${prossimo}</span></div>
          <div class="fu-conta"><b class="fu-f"></b> / ${obiettivo} ordini</div>
        </div>
        ${evento ? `<div class="fu-allarme ${evento.tipo}"><h2>${esc(evento.testo)}</h2><div class="fu-acerchio"><i></i></div>${evento.tipo === 'scuoti' ? '<p>Scuotete (o toccate) finché il telefono non dice OK!</p>' : '<p>Ognuno lo fa sul SUO pannello</p>'}</div>` : ''}
        <div class="fu-equip">${giocanti.map(p => `<div class="fu-p ${evento?.fatti.has(p.id) ? 'scosso' : ''}" data-id="${p.id}"><div class="fu-anello">${renderBust(p.avatar, { size: 120 })}</div><b>${esc(p.name)}</b><em class="fu-sec"></em></div>`).join('')}</div>
        <div class="fu-diario">${righe()}</div>
      </div>`;
      aggiornaHud(); aggiornaCerchi();
    }
    function aggiornaHud() {
      const St = ctx.stage;
      const b = St.querySelector('.fu-barra div'); if (b) { b.style.width = Math.max(0, scafo) + '%'; b.classList.toggle('poco', scafo <= 30); }
      const t = St.querySelector('.fu-scafo b'); if (t) t.textContent = Math.max(0, scafo) + '%';
      const n = St.querySelector('.fu-nave'); if (n) { n.style.left = `calc(${Math.min(100, fatti / obiettivo * 100)}% - 60px)`; n.classList.toggle('danni', scafo <= 55); n.classList.toggle('fiamme', scafo <= 30); }
      const f = St.querySelector('.fu-f'); if (f) f.textContent = Math.min(fatti, obiettivo);
      ctx.setInfo(`${S().nome} · ${fatti}/${obiettivo} ordini · scafo ${scafo}%`);
    }
    // cerchio a tempo attorno a ogni giocatore = quanto manca al suo ordine (il testo resta sul telefono: va urlato!)
    function aggiornaCerchi() {
      const t = ora();
      for (const p of giocanti) {
        const o = ordini.get(p.id), e = ctx.stage.querySelector(`.fu-p[data-id="${p.id}"] .fu-anello`);
        if (!e) continue;
        const q = o ? Math.max(0, (o.scade - t) / o.dur) : 0;
        e.style.setProperty('--q', q.toFixed(3)); e.classList.toggle('urgente', !!o && q < .3);
        const sec = e.parentElement.querySelector('.fu-sec'); if (sec) sec.textContent = o ? `⏱️ ${Math.ceil(Math.max(0, o.scade - t) / 1000)}` : '';
      }
      if (evento) { const a = ctx.stage.querySelector('.fu-acerchio'); a?.style.setProperty('--q', Math.max(0, (evento.scade - t) / evento.dur).toFixed(3)); }
    }

    // ---------------- telefono ----------------
    function vista(p, extra = {}) {
      const o = ordini.get(p.id);
      return {
        settore: settore + 1, nomeSettore: S().nome, emoji: S().emoji, scafo, disturbo: S().eventi.includes('disturbo'),
        ordine: o ? { id: o.id, testo: o.visto, resta: Math.max(0, o.scade - ora()), dur: o.dur } : null,
        evento: evento ? { tipo: evento.tipo, testo: evento.testo, resta: Math.max(0, evento.scade - ora()), dur: evento.dur, fatto: evento.fatti.has(p.id), scosse: SCOSSE } : null,
        controlli: [...controlli.values()].filter(c => c.pid === p.id).sort((a, b) => a.ordine - b.ordine).map(c => ({ id: c.id, tipo: c.tipo, nome: c.nome, v: c.v })),
        ...extra,
      };
    }
    const manda = (p, extra) => { if (fase === 'gioco') ctx.sendTo(p.id, 'pannello', vista(p, extra)); };
    const mandaTutti = () => giocanti.forEach(p => manda(p));

    // ---------------- esiti ----------------
    async function settoreFatto() {
      pulisci(); fase = 'pausa-settore'; ordini = new Map(); evento = null;
      sfx.fanfare?.();
      for (const p of giocanti) ctx.addPoints(p.id, 1);
      if (settore >= rotta.length - 1) return salvi();
      disegna();
      ctx.stage.querySelector('.fu-nave')?.classList.add('salto');
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Settore superato! ✅', text: '+1 a tutti. Si salta nell\'iperspazio…', emoji: '🌌', mood: 'felice' });
      await new Promise(r => setTimeout(r, 2600));
      if (fase !== 'pausa-settore') return;
      settore++;
      avviaSettore();
    }
    async function salvi() {
      fase = 'esito';
      const bonus = 2 + (rotta.length >= 5 ? 1 : 0) + (rotta.length >= 7 ? 1 : 0);
      for (const p of giocanti) ctx.addPoints(p.id, bonus);
      ctx.confetti?.();
      ctx.stage.innerHTML = `<div class="fu fu-fine"><div class="fu-stelle"></div><div class="fu-big">🏠🚀</div><h1>SIETE IN SALVO!</h1><p>${rotta.length} settori · ${fattiTot} ordini eseguiti · scafo al ${scafo}% · +${bonus} bonus a tutti</p></div>`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'In salvo! 🏠', text: 'Equipaggio leggendario', emoji: '🚀', mood: 'felice' });
      await chiudi();
    }
    async function schianto() {
      pulisci(); fase = 'esito'; ordini = new Map(); evento = null;
      sfx.buzzer?.();
      ctx.stage.innerHTML = `<div class="fu fu-fine fu-crash"><div class="fu-big">💥🪐</div><h1>SCHIANTO!</h1><p>Lo scafo non ha retto: ${S().emoji} ${esc(S().nome)} (settore ${settore + 1} di ${rotta.length}). ${fattiTot} ordini eseguiti.</p></div>`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Schianto! 💥', text: 'La prossima volta urlate di più', emoji: '🪐', mood: 'triste' });
      await chiudi();
    }
    async function chiudi() {
      const best = Math.max(0, ...merito.values());
      if (best) for (const [pid, n] of merito) if (n === best) ctx.medaglia(pid, { emoji: '🧑‍🚀', nome: 'Capitano', desc: `${n} ordini eseguiti` });
      ctx.setControls([{ id: 'next', label: 'Fine', icon: '🏁', style: 'lilla' }]);
      await ctx.waitNext();
      ctx.setControls([]); ctx.end();
    }

    function azione(id) {
      if (fase === 'impostazioni' && id.startsWith('d:')) { durata = DURATE[id.slice(2)] ? id.slice(2) : 'media'; sfx.click(); return impostazioni(); }
      switch (id) {
        case 'via': case 'next':
          if (fase === 'impostazioni') {
            giocanti = ctx.players().filter(conTel);
            if (giocanti.length < 2) { sfx.wrong(); return impostazioni(); }
            rotta = DURATE[durata]; settore = 0; scafo = 100; fattiTot = 0; persiTot = 0; diario.length = 0; merito.clear();
            avviaSettore();
          }
          break;
        case 'salta': if (fase === 'gioco') { fatti = obiettivo; settoreFatto(); } break;
        case 'prova-allarme': if (window.__orologio && !evento) avviaEvento('scuoti'); break;
        case 'prova-schianto': if (window.__orologio) schianto(); break;   // solo dal laboratorio (js/momenti.js)
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else { pulisci(); fase = 'fine'; ctx.end(); } break;
      }
    }

    window.__fuga = { evento: () => { if (fase === 'gioco' && !evento) { prossimoEvento = 0; giro(); } }, guasto: () => fase === 'gioco' && guasto() };   // debug/laboratorio
    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) { if (d?.a === 'ctrl') agisci(p, d); else if (d?.a === 'scossa') scossa(p); },
      onPlayerJoin(p) { if (fase === 'impostazioni') impostazioni(); else if (fase === 'gioco' && giocanti.some(x => x.id === p.id)) manda(p); },
      onPause(on) {
        inPausa = !!on;
        // in pausa le scadenze si fermano: allungo ordini, evento e prossimo imprevisto del tempo passato in pausa
        if (on) pausaDa = ora();
        else { const d = ora() - pausaDa; for (const o of ordini.values()) o.scade += d; if (evento) evento.scade += d; prossimoEvento += d; mandaTutti(); }
      },
      destroy() { pulisci(); fase = 'fine'; delete window.__fuga; },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phoneFine() { ALL?.stop(); ALL = null; },   // uscita dal gioco: spegne il sensore delle scosse

  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    if (view !== 'pannello') return;
    const vecchio = root.querySelector('.fup')?.dataset.ordine;
    if (d.ordine && d.ordine.id !== vecchio) api.vibrate([120, 50, 120]);
    if (d.guasto) api.vibrate([60, 30, 60, 30, 200]);
    const ev = d.evento;
    // allarme scosse: contatore locale (non si ridisegna a ogni scossa)
    if (!ev || ev.tipo !== 'scuoti' || ev.fatto) { if (ALL) { ALL.stop(); ALL = null; } }
    const ctrl = c => {
      if (c.tipo === 'bottone') return `<button class="fup-c bot" data-id="${c.id}"><b>${esc(c.nome)}</b><span class="fup-tondo"></span></button>`;
      if (c.tipo === 'interruttore') return `<button class="fup-c int ${c.v ? 'on' : ''}" data-id="${c.id}"><b>${esc(c.nome)}</b><span class="fup-sw"><i></i></span><small>${c.v ? 'ACCESO' : 'SPENTO'}</small></button>`;
      return `<div class="fup-c leva"><b>${esc(c.nome)}</b><div class="fup-seg">${[0, 1, 2, 3].map(v => `<button data-id="${c.id}" data-v="${v}" class="${c.v === v ? 'on' : ''}">${v}</button>`).join('')}</div></div>`;
    };
    const o = d.ordine;
    const nuovoEv = ev && root.querySelector('.fup')?.dataset.ev !== ev.tipo + ev.testo;
    if (nuovoEv) api.vibrate([300, 100, 300]);
    root.innerHTML = `<div class="fup ${d.disturbo ? 'disturbo' : ''}" data-ordine="${o?.id || ''}" data-ev="${ev ? ev.tipo + ev.testo : ''}">
      <div class="fup-top"><span>${d.emoji} ${esc(d.nomeSettore)}</span><span class="${d.scafo <= 30 ? 'rosso' : ''}">🛡️ ${Math.max(0, d.scafo)}%</span></div>
      ${ev && ev.tipo === 'tv' ? `<div class="fup-tv ${ev.fatto ? 'ok' : ''}"><small>📺 ORDINE DALLA TV · per TUTTI</small><h3>${esc(ev.testo.replace(/^📺 /, ''))}</h3>${ev.fatto ? '<p>✅ Il tuo pannello è a posto!</p>' : '<p>Fallo sul TUO pannello qui sotto</p>'}</div>` : ''}
      <div class="fup-ordine ${o ? '' : 'vuoto'} ${o && o.resta < 3500 ? 'urgente' : ''}">${o ? `<small>📢 IL TUO ORDINE: urlalo se non è tuo!</small><h2>${esc(o.testo)}</h2><div class="fup-tempo"><div style="width:${o.resta / o.dur * 100}%; animation-duration:${o.resta}ms"></div></div>` : '<h2>In attesa di ordini…</h2>'}</div>
      ${d.guasto ? `<div class="fup-guasto">🔧 GUASTO! Il pannello si è mescolato: <b>${esc(d.guasto)}</b></div>` : ''}
      <div class="fup-pannello">${d.controlli.map(ctrl).join('')}</div>
      ${ev && ev.tipo === 'scuoti' ? `<div class="fup-scuoti ${ev.fatto ? 'ok' : ''}"><div class="fup-sbox">${ev.fatto ? '<h2>✅ SCHIVATO!</h2><p>Aspettate gli altri…</p>' : `<h2>☄️ SCUOTI IL TELEFONO!</h2><div class="fup-sbar"><i style="width:0%"></i></div><p>…oppure TOCCA qui velocissimo</p>`}</div></div>` : ''}
    </div>`;
    clearTimeout(window.__fuUrg);
    if (o && o.resta > 3000) window.__fuUrg = setTimeout(() => { root.querySelector('.fup-ordine')?.classList.add('urgente'); api.vibrate([80, 60, 80, 60, 80]); }, o.resta - 3000);
    root.querySelectorAll('.fup-c.bot, .fup-c.int').forEach(b => b.onclick = () => { api.vibrate(20); b.classList.add('premuto'); api.send({ a: 'ctrl', id: b.dataset.id }); });
    root.querySelectorAll('.fup-seg button').forEach(b => b.onclick = () => { api.vibrate(20); api.send({ a: 'ctrl', id: b.dataset.id, v: Number(b.dataset.v) }); });
    if (ev && ev.tipo === 'scuoti' && !ev.fatto) {
      const chiave = ev.testo + ev.dur;
      if (!ALL || ALL.chiave !== chiave) {
        ALL?.stop();
        let n = 0, ultimo = 0, mandato = false;
        const conta = () => {
          if (mandato) return; n++;
          const bar = root.querySelector('.fup-sbar i'); if (bar) bar.style.width = Math.min(100, n / ev.scosse * 100) + '%';
          api.vibrate(15);
          if (n >= ev.scosse) { mandato = true; api.sfx.pop(); api.send({ a: 'scossa' }); }
        };
        const f = e => {
          const a = e.acceleration?.x != null ? e.acceleration : null, g = e.accelerationIncludingGravity;
          const forza = a ? Math.hypot(a.x || 0, a.y || 0, a.z || 0) : g ? Math.abs(Math.hypot(g.x || 0, g.y || 0, g.z || 0) - 9.81) : 0;
          const t = performance.now(); if (forza > 9 && t - ultimo > 180) { ultimo = t; conta(); }
        };
        addEventListener('devicemotion', f);
        ALL = { chiave, conta, stop: () => removeEventListener('devicemotion', f), n: () => n };
      }
      const box = root.querySelector('.fup-sbox');
      const bar = root.querySelector('.fup-sbar i'); if (bar) bar.style.width = Math.min(100, ALL.n() / ev.scosse * 100) + '%';
      box.onpointerdown = () => {
        // iPhone: il permesso dei sensori si chiede solo dentro un tocco
        try { if (typeof DeviceMotionEvent?.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {}); } catch (e) {}
        ALL.conta();
      };
    }
  },
};
