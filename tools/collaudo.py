#!/usr/bin/env python3
# ============================================================
#  🔬 COLLAUDO AUTOMATICO di CACIARA (per Claude, dicembre 2026)
#  Accende TV + iPad + 4 telefoni robot di misure diverse (tools/collaudo.html),
#  fa giocare ogni gioco per un po', scatta foto e cerca da solo:
#   - errori del codice (TV, iPad, telefoni)
#   - testo tagliato, cose sovrapposte, cose fuori dallo schermo
#  Uso: python3 -m http.server 8765 (nella radice) e poi
#       python3 tools/collaudo.py [gioco1,gioco2|tutti] [secondi] [cartella]
#  Risultato: <cartella>/<gioco>/NN.png (TV + telefoni) e <cartella>/report.json
# ============================================================
import sys, json, time, os, hashlib, io
from playwright.sync_api import sync_playwright
from PIL import Image

B = 'http://localhost:8765/'
GIOCHI = sys.argv[1] if len(sys.argv) > 1 else 'tutti'
DURATA = float(sys.argv[2]) if len(sys.argv) > 2 else 120
OUT = sys.argv[3] if len(sys.argv) > 3 else '/tmp/collaudo'
CATTIVO = os.environ.get('CATTIVO') == '1'   # prova cattiva: nomi al limite, 6 telefoni (anche 320 px), cadute e pause
TEL = os.environ.get('TEL', '320x568,360x640,390x844,430x932,375x667,414x736' if CATTIVO else '360x640,390x844,430x932,375x667')
os.makedirs(OUT, exist_ok=True)

# controlli di grafica fatti DENTRO ogni schermo (TV, iPad, telefono)
CONTROLLA = r"""
(() => {
  const W = innerWidth, out = [];
  // pagina che scorre (telefono): quello sotto la piega si raggiunge scorrendo
  const H = Math.max(innerHeight, document.scrollingElement?.scrollHeight || 0);
  const vis = el => { const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < .05) return false;
    for (let a = el; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none' || +c.opacity < .05 || a.classList?.contains('hidden')) return false; }
    const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3; };
  const desc = el => { const t = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${[...el.classList].slice(0, 3).map(c => '.' + c).join('')}${t ? ' «' + t + '»' : ''}`; };
  const testoDiretto = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
  const scorre = el => { for (let a = el.parentElement; a; a = a.parentElement) { const c = getComputedStyle(a); if (/(auto|scroll)/.test(c.overflowY + c.overflowX)) return true; } return false; };
  const tutti = [...document.querySelectorAll('body *')].filter(e => !['SCRIPT', 'STYLE', 'svg', 'path', 'IFRAME'].includes(e.tagName));
  // 1) testo tagliato (contenitore che nasconde il testo, senza i "…")
  for (const el of tutti) {
    if (!testoDiretto(el) || !vis(el)) continue;
    const cs = getComputedStyle(el);
    const nasconde = cs.overflowX === 'hidden' || cs.overflowY === 'hidden' || cs.overflow === 'clip';
    if (nasconde && cs.textOverflow !== 'ellipsis' && (el.scrollWidth > el.clientWidth + 3 || el.scrollHeight > el.clientHeight + 6)) out.push(['tagliato', desc(el)]);
  }
  // 1b) riga unica più larga del suo riquadro (sborda sopra le cose vicine)
  for (const el of tutti) {
    if (!testoDiretto(el) || !vis(el) || scorre(el)) continue;
    const cs = getComputedStyle(el), p = el.parentElement;
    if (!p || !/nowrap|pre/.test(cs.whiteSpace) || /absolute|fixed/.test(cs.position) || cs.textOverflow === 'ellipsis') continue;
    const pc = getComputedStyle(p); if (pc.textOverflow === 'ellipsis' && /hidden|clip/.test(pc.overflowX)) continue;   // il padre mette i puntini
    const spazio = p.clientWidth - parseFloat(pc.paddingLeft) - parseFloat(pc.paddingRight);
    if (el.offsetWidth > spazio + 3 && spazio > 10) out.push(['largo', desc(el) + ` (${el.offsetWidth}px in ${Math.round(spazio)}px)`]);
  }
  // 2) fuori dallo schermo (testo e bottoni), se non dentro qualcosa che scorre
  for (const el of tutti) {
    if (!(testoDiretto(el) || el.tagName === 'BUTTON') || !vis(el) || scorre(el)) continue;
    if (getComputedStyle(el).pointerEvents === 'none' && !/[\p{L}\p{N}]/u.test(el.textContent || '')) continue;   // decorazioni che escono apposta
    // tagliato apposta da un contenitore dentro lo schermo (telecamera del Party, scene che scorrono)
    let clip = null;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (/hidden|clip/.test(c.overflowX + c.overflowY)) { clip = a.getBoundingClientRect(); break; } }
    if (clip && clip.left >= -4 && clip.top >= -4 && clip.right <= W + 4 && clip.bottom <= H + 4) continue;
    const r = el.getBoundingClientRect();
    if (r.right > W + 4 || r.left < -4 || r.bottom > H + 4 || r.top < -4) {
      // le cose fuori dalla tela ma dentro la finestra (TV con bande) vanno bene
      if (r.left > W || r.top > H || r.right < 0 || r.bottom < 0) continue;   // completamente fuori = nascosto apposta
      out.push(['fuori', desc(el) + ` [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}]`]);
    }
  }
  // 3) sovrapposizioni tra testi/bottoni/avatar che si vedono davvero (quello sopra copre quello sotto)
  const cand = tutti.filter(el => (testoDiretto(el) || el.tagName === 'BUTTON' || el.classList.contains('avatar')) && vis(el) && !el.closest('.hidden, .em-vola, .pioggia-tv, .coriandoli, .dock'));
  const R = cand.map(el => el.getBoundingClientRect());
  // veli e finestre sopra al gioco (pausa, podio, intermezzi, toast): coprire è voluto
  const VELI = '[class*="esito"], .overlay, .inter, #velo-pausa, [class*="velo"], .modale, .pt-conto, .cc-prova, .toasts, .podio, #podium, .wrapped';
  // in più: un livello absolute/fixed grande (≥ 25% dello schermo) con uno sfondo suo = velo
  const pieno = c => { const m = (c.backgroundColor || '').match(/rgba?\(([^)]+)\)/); const a = m ? (m[1].split(',')[3] ?? 1) : 0; return +a > .3 || (c.backgroundImage && c.backgroundImage !== 'none'); };
  const velo = el => { const v = el.closest(VELI); if (v) return v;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a); if (!/absolute|fixed/.test(c.position)) continue;
      const r = a.getBoundingClientRect(); if (r.width * r.height < innerWidth * innerHeight * .25) continue;
      if (pieno(c) || pieno(getComputedStyle(a, '::before'))) return a;
    }
    return null; };
  // decorazioni: solo emoji e non si toccano (scenari, sfondi)
  const decoro = el => getComputedStyle(el).pointerEvents === 'none' && !/[\p{L}\p{N}]/u.test(el.textContent || '');
  // sovrapposti apposta (guardati uno per uno il 27/12): etichette sugli avatar, fumetti, razzo sul pianeta, papere che volano
  const APPOSTA = '.sb-p i, .cl-lato .pt, .od-ago, .tb-lab, .cc-fumetto, .fu-nave, .pt-bers';
  let n = 0;
  for (let i = 0; i < cand.length && n < 12; i++) for (let j = i + 1; j < cand.length && n < 12; j++) {
    const a = cand[i], b = cand[j]; if (a.contains(b) || b.contains(a) || velo(a) !== velo(b)) continue;
    if (a.classList.contains('avatar') && b.classList.contains('avatar')) continue;   // busti in fila apposta (votanti, folla)
    if (decoro(a) || decoro(b) || a.closest(APPOSTA) || b.closest(APPOSTA)) continue;
    if (a.parentElement === b.parentElement && getComputedStyle(a).display === 'inline' && getComputedStyle(b).display === 'inline') continue;   // grassetti nella stessa frase che va a capo
    const ra = R[i], rb = R[j];
    const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (w <= 4 || h <= 4) continue;
    const piccola = Math.min(ra.width * ra.height, rb.width * rb.height);
    if (w * h < piccola * .3) continue;
    // si vedono entrambi? (al centro dell'incrocio c'è uno dei due, e l'altro non è sotto un velo)
    const cx = Math.max(ra.left, rb.left) + w / 2, cy = Math.max(ra.top, rb.top) + h / 2;
    const top = document.elementFromPoint(cx, cy); if (!top) continue;
    if (!(a.contains(top) || b.contains(top) || top.contains(a) || top.contains(b))) continue;
    // entrambi devono vedersi davvero (non coperti da un velo/overlay al loro centro)
    const libero = (el, r) => { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && (el.contains(t) || t.contains(el) || a.contains(t) || b.contains(t)); };
    if (!libero(a, ra) || !libero(b, rb)) continue;
    out.push(['sovrapposti', desc(a) + '  ⟷  ' + desc(b)]); n++;
  }
  return out;
})()
"""

# bot dell'iPad: Avanti e controlli del gioco a caso (mai "fine", "lobby", foto…)
GM_BOT = r"""
(() => {
  const bs = [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled);
  const av = bs.find(b => /avanti/i.test(b.textContent));
  if (av && Math.random() < .5) { av.click(); return 'avanti'; }
  const ctl = [...document.querySelectorAll('.gn main [data-a], .gn footer [data-a], #c-game [data-a]')].filter(b => b.offsetParent && !b.disabled && !/^(end|lobby)$|esci|termina|fine partita|foto|cancella|svuota|🗑|togli/i.test(b.dataset.a + ' ' + b.textContent));
  if (ctl.length && Math.random() < .55) { const b = ctl[Math.floor(Math.random() * ctl.length)]; b.click(); return 'ctl ' + b.textContent.trim().slice(0, 30); }
  return '';
})()
"""
# sulla TV: preme i bottoni "via / si parte / inizia" delle impostazioni
TV_VIA = r"""
(() => { const b = [...document.querySelectorAll('#stage button')].find(b => b.offsetParent && !b.disabled && /▶|si parte|inizia|comincia|^via|gioca|start/i.test(b.textContent.trim()));
  if (b) { b.click(); return b.textContent.trim().slice(0, 30); } return ''; })()
"""

def main():
    with open(os.path.join(os.path.dirname(__file__), '..', 'giochi', 'elenco.js')) as f:
        tutti = [l.strip().strip("',") for l in f if l.strip().startswith("'")]
    giochi = tutti if GIOCHI == 'tutti' else GIOCHI.split(',')
    report = {}
    rp = os.path.join(OUT, 'report.json')
    if os.path.exists(rp): report = json.load(open(rp))
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        for g in giochi:
            t0 = time.time()
            errori, problemi, eventi = [], {}, []
            cx = br.new_context(viewport={'width': 2820, 'height': 1900})
            pg = cx.new_page()
            pg.on('dialog', lambda d: d.dismiss())
            def err(m, chi='?'):
                if any(x in m for x in ['ERR_', '403', 'Failed to load resource', 'PeerJS']): return
                if m not in errori: errori.append(m)
            pg.on('pageerror', lambda e: err(f'pageerror: {e}'))
            pg.on('console', lambda m: m.type == 'error' and err(f'console: {m.text}'))
            pg.goto(B + f'tools/collaudo.html?tel={TEL}' + ('&cattivo=1' if CATTIVO else ''))
            pg.wait_for_timeout(2500)
            tv = pg.frame(name='tv')
            tv.evaluate("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter'}))")
            pg.wait_for_timeout(1500)
            code = tv.evaluate("sessionStorage.getItem('caciara-code')"); pin = tv.evaluate("sessionStorage.getItem('caciara-pin')")
            pg.evaluate(f"avvia('{code}', '{pin}')")
            pg.wait_for_timeout(6000)
            tv.evaluate(f"void caciara.startGame('{g}')")
            pg.wait_for_timeout(4500)
            dir_ = os.path.join(OUT, g); os.makedirs(dir_, exist_ok=True)
            for f_ in os.listdir(dir_): os.remove(os.path.join(dir_, f_))
            ultimo, k, via = None, 0, 0
            fine = time.time() + DURATA
            prossimaFoto = 0
            # prova cattiva: cose brutte in momenti a caso della partita
            guai = {0.35: 'ricarica', 0.55: 'pausa', 0.75: 'ricarica2'} if CATTIVO else {}
            while time.time() < fine:
                quota = 1 - (fine - time.time()) / DURATA
                for q_, cosa in list(guai.items()):
                    if quota < q_: continue
                    del guai[q_]
                    try:
                        if cosa == 'ricarica': pg.evaluate("ricarica(1)"); eventi.append('💥 telefono 1 caduto e ricollegato')
                        elif cosa == 'ricarica2': pg.evaluate("ricarica(4)"); eventi.append('💥 telefono 4 caduto e ricollegato')
                        elif cosa == 'pausa':
                            tv.evaluate("caciara.setPaused(true)"); pg.wait_for_timeout(1500)
                            ultimo, k = foto(pg, g, dir_, ultimo, k, problemi, etichetta='pausa')
                            pg.wait_for_timeout(1500); tv.evaluate("caciara.setPaused(false)"); eventi.append('⏸️ pausa di 3 s')
                    except Exception as e: eventi.append(f'guaio {cosa}: {str(e)[:80]}')
                try:
                    if via < 4:
                        r = tv.evaluate(TV_VIA)
                        if r: eventi.append(f'TV: {r}'); via += 1
                    gm = pg.frame(name='gm')
                    if gm:
                        r = gm.evaluate(GM_BOT)
                        if r: eventi.append(f'iPad: {r}')
                    if k % 3 == 0: pg.evaluate("scuotiTutti()")
                except Exception as e: eventi.append(f'bot: {str(e)[:80]}')
                if time.time() >= prossimaFoto:
                    prossimaFoto = time.time() + 5
                    ultimo, k = foto(pg, g, dir_, ultimo, k, problemi)
                pg.wait_for_timeout(1500)
            # fine partita → podio → foto
            try:
                tv.evaluate("caciara.action('end')"); pg.wait_for_timeout(5000)
                ultimo, k = foto(pg, g, dir_, ultimo, k, problemi, etichetta='fine')
                if tv.evaluate("caciara.S.screen") == 'game': tv.evaluate("caciara.lobby()")
            except Exception as e: eventi.append(f'fine: {str(e)[:80]}')
            report[g] = {'secondi': round(time.time() - t0), 'foto': k, 'errori': errori[:30], 'problemi': problemi, 'eventi': eventi[-40:]}
            json.dump(report, open(rp, 'w'), ensure_ascii=False, indent=1)
            print(f'{g}: {k} foto, {len(errori)} errori, {sum(len(v) for v in problemi.values())} problemi di grafica', flush=True)
            cx.close()
        br.close()

def foto(pg, g, dir_, ultimo, k, problemi, etichetta=''):
    # controlli di grafica su ogni schermo, subito prima delle foto (stesso momento)
    trovati = []
    for nomeF in ['tv', 'gm'] + [f'tel{i}' for i in range(8)]:
        f = pg.frame(name=nomeF)
        if not f: continue
        try:
            for tipo, d in f.evaluate(CONTROLLA): trovati.append(f'{nomeF}: {tipo}: {d}')
        except Exception: pass
    try:
        imgs = [Image.open(io.BytesIO(pg.locator('#tv').screenshot()))]
        tels = []
        for i in range(8):
            loc = pg.locator(f'#tel{i}')
            if not loc.count(): break
            tels.append(Image.open(io.BytesIO(loc.screenshot())))
        gm = pg.locator('#gm')
        gmi = Image.open(io.BytesIO(gm.screenshot())) if gm.count() else None
    except Exception as e:
        return ultimo, k
    h = hashlib.md5(imgs[0].tobytes()[::97] + b''.join(t.tobytes()[::97] for t in tels)).hexdigest()
    if h == ultimo: return ultimo, k
    k += 1
    # composizione: TV grande + iPad in alto, telefoni sotto
    tvi = imgs[0].resize((1200, 675))
    W = 1200 + (gmi and 640 or 0)
    th = 560
    tel_r = [t.resize((round(t.width * th / t.height), th)) for t in tels]
    W = max(W, sum(t.width for t in tel_r) + 20 * len(tel_r))
    out = Image.new('RGB', (W, 675 + 20 + th), (34, 34, 34))
    out.paste(tvi, (0, 0))
    if gmi: out.paste(gmi.resize((640, round(820 * 640 / 1180))), (1200, 0))
    x = 0
    for t in tel_r: out.paste(t, (x, 695)); x += t.width + 20
    nome = f'{k:02d}{"-" + etichetta if etichetta else ""}.png'
    out.save(os.path.join(dir_, nome))
    if trovati: problemi[nome] = trovati
    return h, k

if __name__ == '__main__':
    main()
