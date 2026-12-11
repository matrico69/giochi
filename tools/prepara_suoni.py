#!/usr/bin/env python3
"""Robot dei suoni (GitHub Action "Prepara suoni").

1. Richieste da YouTube: suoni/richieste/<id>.json = {"chiave": "emote:ride", "yt": "VIDEOID", "da": 12.3, "a": 14.8}
   → yt-dlp scarica solo quel pezzo → ffmpeg → suoni/emote--ride.mp3
   L'esito va in suoni/esiti/<id>.json ({"ok": true, "file": ...} o {"ok": false, "errore": ...}),
   così lo studio sa quando è pronto. La richiesta viene cancellata.
2. Ogni altro audio in suoni/ che non è già un mp3 pronto (wav dallo studio, m4a/ogg/webm caricati a mano)
   → ffmpeg → mp3 con lo stesso nome; l'originale viene cancellato.
Ogni mp3 esce uguale: mono 44,1 kHz, max 6 s, silenzio iniziale tolto, volume NORMALIZZATO (volume medio −16 dB, picco max −1 dB; niente equalizzazione), dissolvenze corte.
`python3 tools/prepara_suoni.py --normalizza-tutti` rinormalizza tutti gli mp3 già in suoni/.
Se c'è il segreto YT_COOKIES (cookie del proprio account YouTube in formato Netscape) yt-dlp lo usa,
per non farsi bloccare come "bot" dai server di GitHub.
"""
import glob, json, os, re, subprocess, sys, tempfile, time

DIR = 'suoni'
MAX = 6.0
ESTENSIONI = ('.wav', '.m4a', '.aac', '.ogg', '.oga', '.webm', '.mp4', '.mov', '.flac', '.mp3')
CHIAVE_OK = re.compile(r'^(emote|speciale|fusione|gioco):[\w.-]+$')


def file_da_chiave(k):
    return k.replace(':', '--')


def durata(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return MAX


OBIETTIVO_DB = -16.0   # volume medio delle parti che suonano
PICCO_DB = -1.0


def guadagno_db(path):
    """Quanti dB servono per portare il volume medio a OBIETTIVO_DB senza superare PICCO_DB."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'],
                       capture_output=True, text=True)
    media = re.search(r'mean_volume: (-?[\d.]+) dB', r.stderr)
    picco = re.search(r'max_volume: (-?[\d.]+) dB', r.stderr)
    if not media or not picco:
        return 0.0
    # il picco può superare il tetto di max 6 dB: ci pensa il limitatore (LIMITA) a schiacciarlo
    return max(-30.0, min(OBIETTIVO_DB - float(media.group(1)), PICCO_DB - float(picco.group(1)) + 6.0, 24.0))


def filtro_volume(path):
    return f'volume={guadagno_db(path):.2f}dB,{LIMITA}'


LIMITA = 'alimiter=limit=0.89:level=false:attack=2:release=60'


MAX_MUSICA = 240.0   # le musiche (suoni/musica--<id>) restano lunghe: girano in loop

def a_mp3(sorgente, dest, inizio=0.0, lung=None):
    """Taglia, toglie il silenzio iniziale, uniforma il volume e comprime in mp3."""
    musica = os.path.basename(dest).startswith('musica--')
    massimo = MAX_MUSICA if musica else MAX
    lung = min(massimo, lung or massimo)
    with tempfile.TemporaryDirectory() as t:
        tmp = os.path.join(t, 'p.wav')
        # 1) pezzo mono senza silenzio iniziale, al massimo 6 s
        filtro = f'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.01,atrim=0:{lung:.3f}'
        cmd = ['ffmpeg', '-v', 'error', '-y']
        if inizio > 0:
            cmd += ['-ss', f'{inizio:.3f}']
        cmd += ['-i', sorgente, '-t', f'{lung + 2:.3f}', '-vn', '-ac', '1', '-ar', '44100', '-af', filtro, tmp]
        subprocess.run(cmd, check=True)
        d = durata(tmp)
        if d < 0.05:
            raise RuntimeError('il pezzo è vuoto (solo silenzio?)')
        # 2) volume normalizzato + dissolvenze + mp3
        fuori = max(0.0, d - 0.04)
        vol = filtro_volume(tmp)
        filtro2 = f'{vol},afade=t=in:d=0.01,afade=t=out:st={fuori:.3f}:d=0.04'
        if musica:   # niente dissolvenze (si sentirebbe il "buco" del loop)
            filtro2 = vol
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', filtro2, '-ac', '1', '-ar', '44100',
                        '-codec:a', 'libmp3lame', '-b:a', '192k', dest], check=True)


def togli_altri(nome_base, tieni):
    for f in os.listdir(DIR):
        p = os.path.join(DIR, f)
        if os.path.isfile(p) and os.path.splitext(f)[0] == nome_base and f != tieni:
            os.remove(p)


def youtube(req_path):
    rid = os.path.splitext(os.path.basename(req_path))[0]
    esito = {'ok': False, 'quando': int(time.time())}
    try:
        d = json.load(open(req_path, encoding='utf-8'))
        chiave, vid = str(d.get('chiave', '')), str(d.get('yt', ''))
        da, a = float(d.get('da', 0)), float(d.get('a', 0))
        if not CHIAVE_OK.match(chiave):
            raise ValueError(f'chiave non valida: {chiave}')
        if not re.match(r'^[\w-]{11}$', vid):
            raise ValueError('link YouTube non valido')
        if not (0 < a - da <= MAX + 0.5) or da < 0:
            raise ValueError('inizio/fine non validi')
        esito['chiave'] = chiave
        with tempfile.TemporaryDirectory() as t:
            cmd = ['yt-dlp', '--no-playlist', '--quiet', '--no-warnings', '-f', 'bestaudio/best',
                   '--download-sections', f'*{max(0, da - 0.3):.2f}-{a + 0.6:.2f}',
                   '-x', '--audio-format', 'wav', '-o', os.path.join(t, 'clip.%(ext)s'),
                   f'https://www.youtube.com/watch?v={vid}']
            cookie = os.environ.get('YT_COOKIES', '').strip()
            if cookie:
                cp = os.path.join(t, 'cookies.txt')
                open(cp, 'w').write(cookie + '\n')
                cmd[1:1] = ['--cookies', cp]
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
            presi = glob.glob(os.path.join(t, 'clip.*'))
            if r.returncode != 0 or not presi:
                msg = (r.stderr or r.stdout or '').strip().splitlines()
                testo = msg[-1] if msg else 'errore sconosciuto'
                if re.search(r'sign in|bot|cookies', testo, re.I):
                    testo = 'YouTube ha bloccato il robot (chiede di dimostrare di non essere un bot): servono i cookie del tuo account (segreto YT_COOKIES)'
                raise RuntimeError(testo)
            # il pezzo scaricato parte 0,3 s prima di "da" (margine per i fotogrammi chiave)
            inizio = min(0.3, da)
            nome = file_da_chiave(chiave) + '.mp3'
            a_mp3(presi[0], os.path.join(DIR, nome), inizio, a - da)
            togli_altri(file_da_chiave(chiave), nome)
            esito.update(ok=True, file=nome)
    except Exception as e:  # noqa: BLE001
        esito['errore'] = str(e)[:300]
    os.makedirs(os.path.join(DIR, 'esiti'), exist_ok=True)
    json.dump(esito, open(os.path.join(DIR, 'esiti', rid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    os.remove(req_path)
    print(('✅ ' if esito['ok'] else '❌ ') + rid + ': ' + json.dumps(esito, ensure_ascii=False))


def converti_caricati():
    # per ogni chiave: se c'è un file non-mp3 è il più recente (lo studio/l'utente l'ha appena caricato) → diventa l'mp3
    for f in sorted(os.listdir(DIR)):
        p = os.path.join(DIR, f)
        base, est = os.path.splitext(f)
        if not os.path.isfile(p) or est.lower() not in ESTENSIONI or est.lower() == '.mp3':
            continue
        dest = base + '.mp3'
        try:
            a_mp3(p, os.path.join(DIR, dest))
            os.remove(p)
            togli_altri(base, dest)
            print(f'🎵 {f} → {dest}')
        except Exception as e:  # noqa: BLE001
            print(f'⚠️  {f}: {e}')


def pulisci_esiti():
    # gli esiti servono solo allo studio per qualche minuto
    for p in glob.glob(os.path.join(DIR, 'esiti', '*.json')):
        if time.time() - os.path.getmtime(p) > 86400:
            try:
                if time.time() - json.load(open(p)).get('quando', 0) > 86400:
                    os.remove(p)
            except Exception:  # noqa: BLE001
                os.remove(p)


def normalizza_tutti():
    for p in sorted(glob.glob(os.path.join(DIR, '*.mp3'))):
        g = guadagno_db(p)
        if abs(g) < 0.5:
            print(f'= {p} già a posto'); continue
        tmp = p + '.tmp.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-af', f'volume={g:.2f}dB,{LIMITA}', '-ac', '1', '-ar', '44100',
                        '-codec:a', 'libmp3lame', '-b:a', '192k', tmp], check=True)
        os.replace(tmp, p)
        print(f'🔊 {p}: {g:+.1f} dB')


if __name__ == '__main__':
    os.makedirs(DIR, exist_ok=True)
    if '--normalizza-tutti' in sys.argv:
        normalizza_tutti(); sys.exit(0)
    for r in sorted(glob.glob(os.path.join(DIR, 'richieste', '*.json'))):
        youtube(r)
    converti_caricati()
    pulisci_esiti()
    sys.exit(0)
