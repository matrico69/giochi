// ============================================================
//  FUGA DAL PIANETA 🚀  — cooperativo a urla
//  Ognuno ha sul telefono un pannello di comandi dai nomi assurdi.
//  Sul telefono compaiono ORDINI a tempo ("Accendi il Frullatore
//  Quantico"), ma quasi sempre il comando è sul pannello di un
//  ALTRO: bisogna urlarlo. Ordine eseguito = la nave avanza;
//  scaduto = danni allo scafo. 3 settori e siete in salvo.
// ============================================================

function css() {
  const href = new URL('style.css', import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const caso = a => a[Math.floor(Math.random() * a.length)];

// [nome, articolo] (f = femminile → l'aggettivo in -o diventa -a)
const NOMI = [['Flussometro', 'il'], ['Turbina', 'la'], ['Frullatore', 'il'], ['Pistone', 'il'], ['Valvola', 'la'], ['Antenna', "l'", 'f'], ['Bobina', 'la'], ['Propulsore', 'il'], ['Ventola', 'la'], ['Condensatore', 'il'], ['Ciambella', 'la'], ['Tostapane', 'il'], ['Manovella', 'la'], ['Spremitore', 'lo'], ['Diffusore', 'il'], ['Ruotatore', 'il'], ['Pentolone', 'il'], ['Scaldabagno', 'lo'], ['Ammortizzatore', "l'"], ['Grattugia', 'la'], ['Fischietto', 'il'], ['Molla', 'la'], ['Sbattitore', 'lo'], ['Cucchiaione', 'il']];
const femminile = n => n[1] === 'la' || n[2] === 'f';
const accorda = (agg, f) => f && !agg.includes(' ') && agg.endsWith('o') ? agg.slice(0, -1) + 'a' : agg;
const AGG = ['Quantico', 'Gorgonzola', 'Ionico', 'Sbilenco', 'Cosmico', 'Molleggiato', 'Fotonico', 'Croccante', 'Gravitazionale', 'Arrugginito', 'Al Neutrino', 'Tremolante', 'Iperspaziale', 'Fritto', 'Antimateria', 'Nucleare', 'Del Nonno', 'Gommoso', 'Turbo', 'Al Plasma', 'Supersonico', 'Peloso', 'Ribelle', 'Galattico'];
const SETTORI = [
  { nome: 'Decollo', emoji: '🌍', dur: 14 },
  { nome: 'Cintura di asteroidi', emoji: '☄️', dur: 11 },
  { nome: 'Buco nero', emoji: '🕳️', dur: 8.5 },
];

export default {
  nome: 'Fuga dal Pianeta',
  corto: 'Fuga Spaziale',
  icona: '🚀',
  colore: '#4FC3FF',
  descrizione: 'Ognuno ha comandi diversi, gli ordini arrivano agli altri: URLATE per far partire la nave prima che esploda!',
  collegamento: true,
  minGiocatori: 2,
  timerProprio: true,

  // ----------------------------------------------------------
  //  TV
  // ----------------------------------------------------------
  async host(ctx) {
    css();
    const { esc, sfx, renderBust } = ctx;
    const conTel = p => p && !p.local && p.connected !== false;

    let fase = 'impostazioni', giocanti = [], settore = 0;
    let controlli = new Map();          // id → { id, tipo, nome, v, pid }
    let ordini = new Map();             // pid → { id, cid, voluto, testo, scade, dur }
    let fatti = 0, obiettivo = 0, scafo = 100, inPausa = false, tick = null, pausaDa = 0;
    let fattiTot = 0, persiTot = 0;
    const merito = new Map();           // pid → ordini eseguiti (chi ha toccato)
    const diario = [];

    const pulisci = () => clearInterval(tick);

    function impostazioni() {
      pulisci(); fase = 'impostazioni';
      const n = ctx.players().filter(conTel).length;
      ctx.stage.innerHTML = `<div class="fu"><div class="fu-stelle"></div><div class="fu-setup">
        <div class="fu-razzo-big">🚀</div>
        <h1 class="fu-logo">Fuga dal Pianeta</h1>
        <p class="fu-sub">Ognuno ha comandi diversi. Gli ordini arrivano… agli altri. <b>URLATE!</b></p>
        <div class="fu-settori">${SETTORI.map((s, i) => `<div><span>${s.emoji}</span><b>${i + 1}. ${s.nome}</b><small>${s.dur} s a ordine</small></div>`).join('')}</div>
        ${n < 2 ? `<p class="fu-warn">Servono almeno 2 telefoni (ora ${n})</p>` : ''}
        <button class="btn big cielo" data-a="via">🚀 Accendi i motori</button>
      </div></div>`;
      ctx.stage.querySelector('[data-a="via"]').onclick = () => azione('via');
      ctx.setInfo('Fuga dal Pianeta');
      ctx.setControls([{ id: 'via', label: 'Accendi i motori', icon: '🚀', style: 'cielo' }, { id: 'end', label: 'Esci', icon: '🚪', style: 'corallo' }]);
      for (const p of ctx.players().filter(conTel)) ctx.phoneWait(p.id, { title: 'Fuga dal Pianeta 🚀', text: 'Allacciate le cinture…', emoji: '🧑‍🚀' });
    }

    // ---------------- settori ----------------
    function nuoviPannelli() {
      controlli = new Map();
      const nomi = shuffle(NOMI), agg = shuffle(AGG);
      const perTesta = giocanti.length <= 2 ? 5 : 4;
      let k = 0;
      for (const p of giocanti) for (let j = 0; j < perTesta; j++) {
        const tipo = caso(['bottone', 'interruttore', 'interruttore', 'leva']);
        const n = nomi[k % nomi.length];
        const nome = `${n[0]} ${accorda(agg[(k * 7 + 3) % agg.length], femminile(n))}`;
        const id = 'c' + k++;
        controlli.set(id, { id, tipo, nome, art: n[1], v: tipo === 'leva' ? Math.floor(Math.random() * 4) : tipo === 'interruttore' ? Math.random() < .5 : 0, pid: p.id });
      }
    }
    async function avviaSettore() {
      const S = SETTORI[settore];
      fase = 'intro';
      nuoviPannelli();
      ordini = new Map(); fatti = 0; obiettivo = 5 + 3 * giocanti.length;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: `${S.emoji} ${S.nome}`, text: 'Nuovo pannello in arrivo!', emoji: '🧑‍🚀' });
      await ctx.intermezzo('round', { titolo: `${S.emoji} Settore ${settore + 1}: ${S.nome}`, sottotitolo: `${obiettivo} ordini per passare · ${S.dur} secondi a ordine`, durata: 3200 });
      if (fase !== 'intro') return;
      fase = 'gioco';
      for (const p of giocanti) nuovoOrdine(p, 400 + Math.random() * 1500);
      disegna(); mandaTutti();
      pulisci();
      tick = setInterval(controllaScadenze, 250);
      ctx.setControls([{ id: 'salta', label: 'Salta il settore', icon: '⏭️', style: 'panna' }, { id: 'end', label: 'Abbandona la nave', icon: '🚪', style: 'corallo' }]);
    }

    function testoOrdine(c, voluto) {
      const art = c.art === "l'" ? "l'" : c.art + ' ';
      if (c.tipo === 'bottone') return `Premi ${art}${c.nome}!`;
      if (c.tipo === 'interruttore') return `${voluto ? 'Accendi' : 'Spegni'} ${art}${c.nome}!`;
      return `Porta ${art}${c.nome} a ${voluto}!`;
    }
    function nuovoOrdine(p, ritardo = 0) {
      ordini.delete(p.id);
      setTimeout(() => {
        if (fase !== 'gioco' || ordini.has(p.id)) return;
        const occupati = new Set([...ordini.values()].map(o => o.cid));
        const tutti = [...controlli.values()].filter(c => !occupati.has(c.id));
        const altrui = tutti.filter(c => c.pid !== p.id);
        const c = caso(altrui.length && Math.random() < .75 ? altrui : tutti);
        if (!c) return;
        let voluto = 0;
        if (c.tipo === 'interruttore') voluto = !c.v;
        if (c.tipo === 'leva') { const scelte = [0, 1, 2, 3].filter(x => x !== c.v); voluto = caso(scelte); }
        const dur = SETTORI[settore].dur * 1000;
        ordini.set(p.id, { id: Math.random().toString(36).slice(2), cid: c.id, voluto, testo: testoOrdine(c, voluto), scade: performance.now() + dur, dur });
        manda(p);
      }, ritardo);
    }
    function controllaScadenze() {
      if (fase !== 'gioco' || inPausa) return;
      const ora = performance.now();
      for (const [pid, o] of ordini) if (ora > o.scade) {
        scafo -= 8; persiTot++;
        sfx.wrong?.();
        log('💥', `Ordine scaduto: <b>${esc(o.testo)}</b>`);
        const p = giocanti.find(x => x.id === pid);
        ctx.stage.querySelector('.fu-nave')?.classList.add('colpita');
        setTimeout(() => ctx.stage.querySelector('.fu-nave')?.classList.remove('colpita'), 600);
        if (scafo <= 0) return schianto();
        if (p) nuovoOrdine(p, 700);
        aggiornaHud();
      }
    }

    function agisci(p, d) {
      if (fase !== 'gioco') return;
      const c = controlli.get(d.id);
      if (!c || c.pid !== p.id) return;
      if (c.tipo === 'interruttore') c.v = !c.v;
      else if (c.tipo === 'leva') { const v = Number(d.v); if (!(v >= 0 && v <= 3)) return; c.v = v; }
      // un ordine soddisfatto?
      let ok = false;
      for (const [pid, o] of ordini) {
        if (o.cid !== c.id) continue;
        if (c.tipo === 'bottone' || c.v === o.voluto) {
          ok = true; fatti++; fattiTot++;
          merito.set(p.id, (merito.get(p.id) || 0) + 1);
          log('✅', `${esc(o.testo.replace(/!$/, ''))} · <b>${esc(p.name)}</b>`);
          const q = giocanti.find(x => x.id === pid);
          if (q) nuovoOrdine(q, 600);
        }
      }
      ok ? sfx.correct?.() || sfx.pop() : sfx.click?.();
      manda(p);
      if (fatti >= obiettivo) return settoreFatto();
      aggiornaHud();
    }

    // ---------------- TV ----------------
    function log(e, t) { diario.unshift({ e, t }); diario.length = Math.min(diario.length, 4); const d = ctx.stage.querySelector('.fu-diario'); if (d) d.innerHTML = righe(); }
    const righe = () => diario.map((x, i) => `<div class="${i ? '' : 'nuovo'}"><span>${x.e}</span>${x.t}</div>`).join('');
    function disegna() {
      const S = SETTORI[settore];
      ctx.stage.innerHTML = `<div class="fu fu-gioco"><div class="fu-stelle veloci"></div>
        <div class="fu-hud">
          <div class="fu-sett">${S.emoji} Settore ${settore + 1}/3 · <b>${esc(S.nome)}</b></div>
          <div class="fu-scafo"><span>🛡️ Scafo</span><div class="fu-barra"><div></div></div><b></b></div>
        </div>
        <div class="fu-rotta"><span class="fu-da">${S.emoji}</span><div class="fu-linea"><div class="fu-nave">🚀</div></div><span class="fu-a">${settore === 2 ? '🏠' : SETTORI[settore + 1].emoji}</span></div>
        <div class="fu-equip">${giocanti.map(p => `<div class="fu-p" data-id="${p.id}">${renderBust(p.avatar, { size: 70 })}<b>${esc(p.name)}</b></div>`).join('')}</div>
        <div class="fu-diario">${righe()}</div>
      </div>`;
      aggiornaHud();
    }
    function aggiornaHud() {
      const S = ctx.stage;
      const b = S.querySelector('.fu-barra div'); if (b) { b.style.width = Math.max(0, scafo) + '%'; b.classList.toggle('poco', scafo <= 30); }
      const t = S.querySelector('.fu-scafo b'); if (t) t.textContent = Math.max(0, scafo) + '%';
      const n = S.querySelector('.fu-nave'); if (n) n.style.left = `calc(${Math.min(100, fatti / obiettivo * 100)}% - 40px)`;
      ctx.setInfo(`Settore ${settore + 1} · ${fatti}/${obiettivo} ordini · scafo ${scafo}%`);
    }

    // ---------------- telefono ----------------
    function vista(p) {
      const o = ordini.get(p.id);
      return {
        settore: settore + 1, scafo,
        ordine: o ? { id: o.id, testo: o.testo, resta: Math.max(0, o.scade - performance.now()), dur: o.dur } : null,
        controlli: [...controlli.values()].filter(c => c.pid === p.id).map(c => ({ id: c.id, tipo: c.tipo, nome: c.nome, v: c.v })),
      };
    }
    const manda = p => { if (fase === 'gioco') ctx.sendTo(p.id, 'pannello', vista(p)); };
    const mandaTutti = () => giocanti.forEach(manda);

    // ---------------- esiti ----------------
    async function settoreFatto() {
      pulisci(); fase = 'pausa-settore'; ordini = new Map();
      sfx.fanfare?.();
      for (const p of giocanti) ctx.addPoints(p.id, 1);
      if (settore >= SETTORI.length - 1) return salvi();
      ctx.stage.querySelector('.fu-nave')?.classList.add('salto');
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'Settore superato! ✅', text: '+1 a tutti. Si salta nell\'iperspazio…', emoji: '🌌', mood: 'felice' });
      await new Promise(r => setTimeout(r, 2400));
      if (fase !== 'pausa-settore') return;
      settore++;
      avviaSettore();
    }
    async function salvi() {
      fase = 'esito';
      for (const p of giocanti) ctx.addPoints(p.id, 2);
      ctx.confetti?.();
      ctx.stage.innerHTML = `<div class="fu fu-fine"><div class="fu-stelle"></div><div class="fu-big">🏠🚀</div><h1>SIETE IN SALVO!</h1><p>${fattiTot} ordini eseguiti · scafo al ${scafo}% · +2 bonus a tutti</p></div>`;
      for (const p of giocanti) ctx.phoneWait(p.id, { title: 'In salvo! 🏠', text: 'Equipaggio leggendario', emoji: '🚀', mood: 'felice' });
      await chiudi();
    }
    async function schianto() {
      pulisci(); fase = 'esito'; ordini = new Map();
      sfx.buzzer?.();
      ctx.stage.innerHTML = `<div class="fu fu-fine fu-crash"><div class="fu-big">💥🪐</div><h1>SCHIANTO!</h1><p>Lo scafo non ha retto al settore ${settore + 1}. ${fattiTot} ordini eseguiti.</p></div>`;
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
      switch (id) {
        case 'via': case 'next':
          if (fase === 'impostazioni') {
            giocanti = ctx.players().filter(conTel);
            if (giocanti.length < 2) { sfx.wrong(); return impostazioni(); }
            settore = 0; scafo = 100; fattiTot = 0; persiTot = 0; diario.length = 0;
            avviaSettore();
          }
          break;
        case 'salta': if (fase === 'gioco') { fatti = obiettivo; settoreFatto(); } break;
        case 'end': if (fase === 'impostazioni') ctx.end({ podio: false }); else { pulisci(); ctx.end(); } break;
      }
    }

    impostazioni();
    return {
      onAction: azione,
      onInput(p, d) { if (d?.a === 'ctrl') agisci(p, d); },
      onPlayerJoin(p) { if (fase === 'impostazioni') impostazioni(); else if (fase === 'gioco' && giocanti.some(x => x.id === p.id)) manda(p); },
      onPause(on) {
        inPausa = !!on;
        // in pausa le scadenze si fermano: allungo tutti gli ordini del tempo passato in pausa
        if (on) pausaDa = performance.now();
        else { const d = performance.now() - pausaDa; for (const o of ordini.values()) o.scade += d; mandaTutti(); }
      },
      destroy() { pulisci(); fase = 'fine'; },
    };
  },

  // ----------------------------------------------------------
  //  TELEFONO
  // ----------------------------------------------------------
  phone(view, d, api) {
    css();
    const root = api.root, esc = api.esc;
    if (view !== 'pannello') return;
    const vecchio = root.querySelector('.fup')?.dataset.ordine;
    if (d.ordine && d.ordine.id !== vecchio) api.vibrate([120, 50, 120]);
    const ctrl = c => {
      if (c.tipo === 'bottone') return `<button class="fup-c bot" data-id="${c.id}"><b>${esc(c.nome)}</b><span class="fup-tondo"></span></button>`;
      if (c.tipo === 'interruttore') return `<button class="fup-c int ${c.v ? 'on' : ''}" data-id="${c.id}"><b>${esc(c.nome)}</b><span class="fup-sw"><i></i></span><small>${c.v ? 'ACCESO' : 'SPENTO'}</small></button>`;
      return `<div class="fup-c leva"><b>${esc(c.nome)}</b><div class="fup-seg">${[0, 1, 2, 3].map(v => `<button data-id="${c.id}" data-v="${v}" class="${c.v === v ? 'on' : ''}">${v}</button>`).join('')}</div></div>`;
    };
    const o = d.ordine;
    root.innerHTML = `<div class="fup" data-ordine="${o?.id || ''}">
      <div class="fup-ordine ${o ? '' : 'vuoto'}">${o ? `<small>📢 ORDINE</small><h2>${esc(o.testo)}</h2><div class="fup-tempo"><div style="width:${o.resta / o.dur * 100}%; animation-duration:${o.resta}ms"></div></div>` : '<h2>…</h2>'}</div>
      <p class="fup-st">Il comando potrebbe non essere tuo: <b>urlalo!</b> · 🛡️ ${d.scafo}%</p>
      <div class="fup-pannello">${d.controlli.map(ctrl).join('')}</div>
    </div>`;
    root.querySelectorAll('.fup-c.bot, .fup-c.int').forEach(b => b.onclick = () => { api.vibrate(20); b.classList.add('premuto'); api.send({ a: 'ctrl', id: b.dataset.id }); });
    root.querySelectorAll('.fup-seg button').forEach(b => b.onclick = () => { api.vibrate(20); api.send({ a: 'ctrl', id: b.dataset.id, v: Number(b.dataset.v) }); });
  },
};
