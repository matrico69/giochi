// Mock della scheda "Tu" dello shop (non tocca il gioco): tre impaginazioni con gli stessi dati.
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const DATI = {
  tuoi: { partite: 6, vittorie: 3, podi: 4, serate: 5, serieMax: 2, ultimi: 0, punti: 348, oggetti: 10, collezioni: 0, forte: 1, nemesi: null, vittima: null, medaglie: [['Dito più veloce', 2], ['Cervellone', 1]],
    giochi: [['🔔', 'Buzzer', 2, 0], ['🎙️', 'Il Quiz di Fabio', 2, 2], ['🤐', 'Tabù', 1, 1], ['🚋', 'Il Trauma del Tram', 1, 0]] },
  pieno: { partite: 148, vittorie: 41, podi: 96, serate: 17, serieMax: 5, ultimi: 12, punti: 38450, oggetti: 214, collezioni: 6, forte: 3, nemesi: ['juj', 42, 31], vittima: ['Antonio', 39, 18], medaglie: [['Dito più veloce', 21], ['Occhio di falco', 14], ['Mani d\'acciaio', 9], ['Lingua lunga', 7]],
    giochi: [['🚋', 'Il Trauma del Tram', 34, 8], ['🎲', 'Caciara Party', 27, 7], ['👨‍👩‍👧‍👦', 'Family Feud', 21, 6], ['🤩', 'Indovina dall\'Emoji', 14, 9], ['🎵', 'Sarabanda', 13, 4]] },
};
const q = new URLSearchParams(location.search);
let v = q.get('v') || 'A', chi = q.get('d') || 'tuoi';
const part = n => `${n} ${n === 1 ? 'partita' : 'partite'}`;

function sopra(s) {
  const pc = n => `<em>${Math.round(n / s.partite * 100)}%</em>`;
  return `<div class="ms-tre">${[[s.partite, 'Partite', ''], [s.vittorie, 'Vittorie', pc(s.vittorie)], [s.podi, 'Podi', pc(s.podi)]].map(([n, t, x]) => `<div class="fg-carta"><b>${n}</b><small>${t}${x}</small></div>`).join('')}</div>
    <div class="ms-sei fg-carta">${[[s.punti, 'Punti'], [s.serate, 'Serate'], [s.serieMax, 'Vinte di fila'], [`${s.oggetti}<u>/533</u>`, 'Oggetti'], [`${s.collezioni}<u>/14</u>`, 'Collezioni'], [s.ultimi, 'Volte ultimo']].map(([n, t]) => `<div><b>${n}</b><small>${t}</small></div>`).join('')}</div>`;
}
const medaglie = s => `<div class="ms-me fg-carta"><h4>🎖️ Medaglie</h4><div>${s.medaglie.map(([n, x]) => `<span>${esc(n)} ×${x}</span>`).join('')}</div></div>`;
const giocati = s => `<div class="ms-gi fg-carta"><h4>Partite per gioco</h4><div>${s.giochi.map(g => `<span><i>${g[0]}</i>${g[2]}</span>`).join('')}</div></div>`;
function voci(s) {   // [titolo, emoji, nome, dettaglio]
  const p = s.giochi[0], f = s.giochi[s.forte];
  return [['Giochi di più a', p[0], p[1], part(p[2])], ['Vinci di più a', f[0], f[1], `${f[3]} su ${f[2]}`],
    s.nemesi && ['Perdi spesso con', '😈', s.nemesi[0], `${s.nemesi[1]} a ${s.nemesi[2]}`], s.vittima && ['Batti spesso', '😇', s.vittima[0], `${s.vittima[1]} a ${s.vittima[2]}`]].filter(Boolean);
}
const VERSIONI = {
  A: s => `<div class="ms-el fg-carta">${voci(s).map(([t, e, n, d]) => `<div><h4>${t}</h4><p>${esc(n)}<small>${d}</small></p><i>${e}</i></div>`).join('')}</div>${medaglie(s)}${giocati(s)}`,
  B: s => `<div class="ms-ca">${voci(s).map(([t, e, n, d]) => `<div class="fg-carta"><h4>${t}</h4><p><i>${e}</i>${esc(n)}</p><small>${d}</small></div>`).join('')}</div>${medaglie(s)}${giocati(s)}`,
  C: s => `<div class="ms-ta fg-carta"><div class="ms-r t"><h4>I tuoi giochi</h4><span>Partite</span><span>Vinte</span></div>${s.giochi.map((g, i) => `<div class="ms-r"><i>${g[0]}</i><span>${esc(g[1])}</span><span class="${i === 0 ? 'top' : ''}">${g[2]}</span><span class="${i === s.forte ? 'top' : ''}">${g[3]}</span></div>`).join('')}</div>
    ${s.nemesi || s.vittima ? `<div class="ms-ri">${voci(s).slice(2).map(([t, e, n, d]) => `<div class="fg-carta"><i>${e}</i><small>${t}</small><p>${esc(n)} <small>${d}</small></p></div>`).join('')}</div>` : ''}${medaglie(s)}`,
};
function disegna() {
  const s = DATI[chi];
  document.querySelector('#ms-prova').innerHTML = `${q.get('v') ? '' : Object.keys(VERSIONI).map(k => `<button data-v="${k}" class="${k === v ? 'on' : ''}">${k}</button>`).join('')}<button class="dati" data-d>${chi === 'tuoi' ? 'I tuoi dati' : 'Profilo pieno'} ⇄</button>`;
  document.querySelector('#ms').innerHTML = sopra(s) + VERSIONI[v](s) + `<div class="fg-barra">${[['🛍️', 'Shop'], ['👗', 'Guardaroba'], ['🏆', 'Collezioni'], ['📱', 'Icona'], ['📊', 'Tu']].map(([e, t]) => `<button class="${t === 'Tu' ? 'on' : ''}"><i>${e}</i>${t}</button>`).join('')}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('#ms-prova button'); if (!b) return; if (b.dataset.v) v = b.dataset.v; else chi = chi === 'tuoi' ? 'pieno' : 'tuoi'; disegna(); });
if (innerWidth > 900 && !q.get('v')) document.body.innerHTML = `<div class="ms-pc">${['A', 'B', 'C'].map(k => `<div><h3>${k}</h3><iframe src="?v=${k}"></iframe></div>`).join('')}</div>`;
else disegna();
