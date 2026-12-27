// 📺 Rifà le schermate di "Spiega il gioco": node tools/spiega.mjs [gioco …]  (vuoto = tutti)
// Si può lanciare più volte insieme con giochi diversi (3 alla volta vanno bene).
// Apre il laboratorio, porta ogni gioco ai momenti scelti in js/spiega.js e salva la copia di TV e telefono in spiega/<gioco>.json.
// Se un momento non esce si riprova una volta; quelli che mancano si leggono alla fine (il file vecchio di quel gioco resta).
import { createRequire } from 'module';
import { spawn } from 'child_process';
import { writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { SPIEGA } from '../js/spiega.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const RADICE = fileURLToPath(new URL('..', import.meta.url)), PORTA = 8800 + process.pid % 900, SITO = `http://localhost:${PORTA}/`;
const giochi = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SPIEGA);
mkdirSync(RADICE + 'spiega', { recursive: true });
const server = spawn('python3', ['-m', 'http.server', String(PORTA)], { cwd: RADICE, stdio: 'ignore' });
await new Promise(ok => setTimeout(ok, 1000));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

async function apri() {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, ignoreHTTPSErrors: true });
  await ctx.route('https://api.github.com/**', r => r.fulfill({ json: { full_name: 'prova', permissions: { push: true } }, headers: { 'access-control-allow-origin': '*' } }));
  await ctx.addInitScript(() => { if (window === top) { localStorage.setItem('caciara-gh-token', 'prova'); localStorage.setItem('caciara-lab', JSON.stringify({ robot: 5, tu: true, online: false, gm: true })); } });
  const page = await ctx.newPage();
  await page.goto(SITO + 'laboratorio.html');
  await page.waitForFunction(() => window.__regia?.telefoni().length === 6 && document.querySelector('#f-tv')?.contentWindow?.caciara?.S.games.length > 5, null, { timeout: 60000 });
  return page;
}

const mancano = [];
for (const id of giochi) {
  const page = await apri(), foto = [];
  for (const [momento, titolo, tel] of SPIEGA[id]) {
    let f = null;
    for (let i = 0; i < 2 && !f; i++) f = await page.evaluate(async ([id, momento, tel]) => {
      const { regia, pronti, telefoni } = window.__regia, S = document.querySelector('#f-tv').contentWindow.caciara.S;
      const g = [...S.games, ...(S.strumenti || [])].find(x => x.id === id), m = regia.momenti(id).find(x => x.nome === momento);
      if (!m) throw new Error(`momento sconosciuto: ${id} / ${momento}`);
      await pronti({ id, min: g?.minGiocatori || 1 });
      telefoni().forEach(t => t.bot(true));
      if (!await regia.vai(id, m)) return null;
      const viste = telefoni().map(t => [t.f, t.f.contentWindow.document.querySelector('#view')]);
      const scelto = tel === 0 ? null : viste.find(([, v]) => v && (typeof tel === 'string' ? v.querySelector(tel) : [...v.querySelectorAll('button:not([disabled]), input, textarea, canvas')].some(x => !x.closest('.pron'))));
      // i canvas arrivano come PNG pesanti: diventano webp
      const leggera = async c => {
        c.html = c.html.replace(/<div class="toast"[^>]*>[\s\S]*?<\/div>/g, '');   // via gli avvisi di passaggio
        for (const png of new Set(c.html.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/g) || [])) {
          const im = new Image(); im.src = png; await im.decode();
          const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; t.getContext('2d').drawImage(im, 0, 0);
          c.html = c.html.replaceAll(png, t.toDataURL('image/webp', .85));
        }
        return c;
      };
      return { e: m.e, tv: await leggera(regia.copia(document.querySelector('#f-tv').contentWindow)), tel: scelto ? await leggera(regia.copia(scelto[0].contentWindow)) : null };
    }, [id, momento, tel]).catch(e => { console.log(`  ⚠️ ${id} / ${momento}: ${e.message.split('\n')[0]}`); return null; });
    if (f) foto.push({ e: f.e, t: titolo, tv: f.tv, tel: f.tel }); else mancano.push(`${id} / ${momento}`);
  }
  await page.context().close();
  // indirizzi relativi al sito, e via il segno del laboratorio dal nome
  const json = JSON.stringify(foto).replaceAll(SITO, '').replaceAll('🧪', '');
  if (foto.length) writeFileSync(`${RADICE}spiega/${id}.json`, json);
  console.log(`${id}: ${foto.length}/${SPIEGA[id].length} schermate, ${foto.filter(f => f.tel).length} col telefono, ${Math.round(json.length / 1024)} KB`);
}
if (mancano.length) console.log('Mancano:\n  ' + mancano.join('\n  '));
await browser.close(); server.kill();
