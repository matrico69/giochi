// ============================================================
//  momenti.js — 🎬 i momenti di ogni gioco che la regia del laboratorio sa raggiungere da sola
//  { e, nome, quando, tasti, prima, dopo, max, gruppo, gioca }
//   quando = cosa deve comparire sulla TV: selettore CSS, oppure (documento, S) => vero/falso
//   tasti  = comandi del game master che il pilota preme appena ci sono, dal più importante
//   prima  = (finestra della TV, S) => prepara il gioco (impostazioni ricordate, interruttori di prova)
//   forza  = [selettore, azione]: appena si vede il selettore manda l'azione al gioco (per i finali che i robot non sanno raggiungere)
//   vel    = velocità della corsa (10) · piano = finché si vede questo selettore si va a velocità normale: per ciò che arriva da internet
//   dopo   = ms da lasciar scorrere prima di fermare (1600) · max = secondi veri prima di arrendersi (90)
//   gioca  = si gioca a mano coi robot invece di fermarsi
//  🏆 Podio lo aggiunge il laboratorio. Gioco nuovo o schermata nuova → aggiungere qui una riga.
// ============================================================
const M = (e, nome, quando, altro = {}) => ({ e, nome, quando, ...altro });
const c = id => (d, S) => !!S.current?.controls?.some(x => x.id === id || x.id.startsWith(id + ':'));   // c'è questo comando
const info = re => (d, S) => re.test(S.current?.info || '');
const testo = (sel, re) => d => [...d.querySelectorAll(sel)].some(x => re.test(x.textContent));
const ricordi = (gioco, o) => (w, S) => { S.ricordi[gioco] = { ...o }; };
const con = (tasti, l, tutti = {}) => l.map(m => ({ ...tutti, ...m, tasti: [...(m.tasti || []), ...tasti] }));

// valore da scrivere quando un comando lo chiede
export const VALORI = { 'gm-indizio': 'FRUTTA 2' };

// ---------- Caciara Party ----------
const MG = [['palloncino', '🎈', 'Gonfia il palloncino'], ['riflessi', '⚡', 'Riflessi'], ['corsa', '🏃', 'Corsa scatenata'], ['crono', '⏱️', 'Ferma a 7 secondi'], ['patata', '💣', 'Patata bollente'],
  ['buca', '🎯', 'Pallina in buca'], ['frittata', '🍳', 'Gira la frittata'], ['pesca', '🎣', 'Pesca'], ['fermo', '🧘', 'Tienilo fermo'], ['conta', '🔢', 'Conta veloce'], ['colori', '🎨', 'Colore giusto'],
  ['porte', '🚪', 'Le tre porte'], ['numero', '🎰', 'Numero unico'], ['fune', '🪢', 'Tiro alla fune'], ['gara', '🏇', 'Corsa delle scommesse'], ['memoria', '🧠', 'Memoria lampo'], ['intruso', '🔍', "Trova l'intruso"],
  ['calcolo', '➕', 'Calcolo lampo'], ['gregge', '🐑', 'Pensa come il gregge'], ['incassa', '💰', 'Incassa o boom'], ['simon', '🧠', 'Sequenza a colori'], ['auto', '🏎️', 'Gran Premio'], ['tiro', '🦆', 'Tiro alle papere'],
  ['labirinto', '🌀', 'Labirinto'], ['scontri', '💥', 'Autoscontri'],
  ['isole', '🏝️', 'Isole colorate'], ['corda', '🔥', 'La corda infuocata'], ['libro', '📖', 'Il libro gigante'], ['bandiere', '🚩', 'Bandierine'], ['torta', '🎂', 'Torre di torta'], ['zombi', '🧟', 'Acchiappa zombi'], ['cannone', '💣', 'Il cannoniere'], ['canoa', '🛶', 'Canoa in due']];
const TUTTI = MG.map(x => x[0]);
const unMg = (k, n = 0) => (w, S) => { S.ricordi.party = { modo: 'minigiochi', nRound: n, attivi: [k], conosciuti: TUTTI }; w.__ptMg = k; };
const tab = (o = {}) => (w, S) => { S.ricordi.party = { modo: 'tabellone', lunghezza: o.lunghezza || 40, mappa: o.mappa || 'classica', nSquadre: o.squadre || 0, attivi: TUTTI, conosciuti: TUTTI }; w.__ptMg = 'palloncino'; if (o.forza) w.__ptForza = o.forza; if (o.evento) w.__ptEvento = o.evento; };
const TAB = 'Sul tabellone', EV = 'Sorprese ❓', MAPPA = 'Mappe';
const ev = (id, e, nome) => M(e, nome, testo('.pt-evento', new RegExp(e)), { prima: tab({ forza: ['evento'], evento: id }), gruppo: EV, dritto: true, dopo: 2600 });
const mappa = (id, e, nome) => M(e, nome, '.pt-board', { prima: tab({ mappa: id }), gruppo: MAPPA, dritto: true, dopo: 2500 });

export const MOMENTI = {
  'quiz-lampo': [
    M('❓', 'Domanda', '.ql:not(.revealed) .ql-answers'), M('✅', 'Risposta svelata', '.ql.revealed'), M('🔁', 'Cambio domanda', '.inter-round'),
    M('📊', 'Classifica a metà', '.board', { dopo: 2500 }),
  ],
  passaparola: con(['modo-sfida', 'avanti-cat', 'via'], [
    M('🎛️', 'Scelta del modo', c('modo-solo'), { tasti: [] }), M('👥', 'Scelta dei giocatori', c('avanti-cat')), M('📚', 'Categorie', info(/Passo 3/)),
    M('🔵', 'La ruota', c('giusta')), M('✅', 'Lettera giusta', '.pp-l.st-giusta', { tasti: ['giusta'], dopo: 700 }), M('❌', 'Lettera sbagliata', '.pp-clue.err', { tasti: ['sbagliata'], dopo: 700 }),
    M('⏸️', 'Fine del turno', c('prossimo'), { tasti: ['chiudi-turno'] }), M('🏁', 'Fine della sfida', c('nuova'), { tasti: ['chiudi-turno', 'prossimo', 'riprendi'] }),
  ]),
  tabu: con(['inizia', 'via'], [
    M('👥', 'Squadre', '.tb-setup'), M('🤫', 'Pronti al via', c('cambia-desc')), M('🃏', 'La carta', '.tb-game.in-gioco'), M('✅', 'Parola giusta', '.tb-flash', { tasti: ['giusta'], dopo: 350 }),
    M('🚨', 'BIP! Si vota', '.tb-bip', { tasti: ['bip'] }), M('⚖️', 'Verdetto del BIP', '.tb-bip.fatto', { tasti: ['bip', 'voto-si'], dopo: 700 }),
    M('⏰', 'Fine del turno', '.tb-fine', { tasti: ['fine-turno'] }), M('🏁', 'Risultato finale', c('chiudi'), { tasti: ['fine-turno', 'prossimo'] }),
  ]),
  'cinque-secondi': con(['via', 'caso'], [
    M('🎛️', 'Impostazioni', '.cs-setup'), M('👉', 'Chi tocca?', '.cs-scelta'), M('⏱️', 'I 5 secondi', '.cs-gioco .cs-clock', { dopo: 2500 }), M('🔔', 'TEMPO!', '.cs-buzz', { dopo: 500 }), M('⚖️', 'Si vota', '.cs-trib'),
    M('✅', 'Valida', '.cs-trib.ok', { tasti: ['valida'], dopo: 900 }), M('❌', 'Bocciata', '.cs-trib.ko', { tasti: ['bocciata'], dopo: 900 }),
  ]),
  sarabanda: con(['via', 'via-canzone'], [
    M('🎛️', 'Impostazioni', '.sb-setup'), M('⏳', 'Preparo le canzoni', '.sb-carico', { dopo: 400 }), M('🎵', 'Suona la canzone', '.sb-gioco'), M('🔔', 'Prenotato!', '.sb-pren', { dopo: 900 }),
    M('✅', 'Indovinata', '.sb-riv.ok', { tasti: ['giusta'] }), M('🤷', 'Nessuno la sa', '.sb-riv:not(.ok)', { tasti: ['rivela'] }),
    M('🥊', '1 contro 1: chi si sfida', c('via-sfida'), { prima: ricordi('sarabanda', { gioco: 'sfida' }) }), M('🎤', '1 contro 1: la sfida', '.sbs', { prima: ricordi('sarabanda', { gioco: 'sfida' }), tasti: ['via-sfida', 'via-turno'] }),
    M('🏁', '1 contro 1: chi vince', '.sbs-lato.vince', { prima: ricordi('sarabanda', { gioco: 'sfida' }), tasti: ['via-sfida', 'via-turno', 'giusta'], vel: 6, max: 150 }),
  ], { vel: 3, piano: '.sb-carico, .sb-gioco:not(.suona)' }),
  'family-feud': con(['inizia'], [
    M('👥', 'Squadre', '.ff-setup'), M('📢', 'Inizio round', '.ff-banner.intro'), M('⚡', 'Faccia a faccia', '.ff-fo', { tasti: ['faccia'] }), M('📋', 'Si gioca', c('scambia'), { tasti: ['gioca'] }),
    M('🙌', 'Risposta scoperta', '.ff-c.su', { tasti: ['gioca', 'r'] , dopo: 900 }), M('❌', 'Errore', '.ff-bigx', { tasti: ['gioca', 'errore'], dopo: 500 }), M('🦹', 'Steal', '.ff-banner.steal', { tasti: ['gioca', 'errore'] }),
    M('🏅', 'Round vinto', '.ff-banner.a, .ff-banner.b', { tasti: ['gioca', 'errore', 'r'] }), M('🏁', 'Risultato finale', c('chiudi'), { tasti: ['prossimo', 'gioca', 'errore', 'r'] }),
  ]),
  impostore: con(['via'], [
    M('🎛️', 'Impostazioni', '.im-setup'), M('🃏', 'Le carte segrete', '.im-carte'), M('💬', 'Il giro', '.im-giro'), M('🗣️', 'Discussione', '.im-disc', { tasti: ['disc'] }), M('🗳️', 'Votazione', '.im-voto', { tasti: ['voto'] }),
    M('🥁', 'Chi è stato accusato', '.im-riv', { tasti: ['voto'], dopo: 1200 }), M('🔍', 'Svelato', '.im-riv .im-big', { tasti: ['voto'] }), M('🤔', 'Ultima possibilità', '.im-ult', { tasti: ['voto', 'nuova'] }),
    M('😈', 'Vince l\'impostore', '.im-esito.imp', { tasti: ['voto', 'indovinata', 'nuova'] }), M('🎉', 'Vincono i cittadini', '.im-esito.ciu', { tasti: ['voto', 'sbagliata', 'nuova'] }),
  ]),
  'indovina-chi': con(['via', 'via-gioco'], [
    M('🎛️', 'Impostazioni', c('foto')), M('🖼️', 'Chi riceve cosa', c('rimescola'), { tasti: [] }), M('🤔', 'Si gioca', '.ich-gioco'), M('🎉', 'Uno ha indovinato', info(/Indovinati [1-9]/), { tasti: ['ok'] }), M('🏁', 'Svelati tutti', c('nuovo'), { tasti: ['finisci'] }),
  ]),
  buzzer: [
    M('🔔', 'Buzzer aperti', '.bz-attesa.aperto'), M('🔕', 'Buzzer chiusi', '.bz-attesa.chiuso', { forza: ['.bz-attesa.aperto', 'apri'], dopo: 500 }), M('🥇', 'Primo a premere', '.bz-primo', { dopo: 900 }), M('✅', 'Giusto', '.bz-esito.ok', { tasti: ['giusto'], dopo: 700 }),
    M('❌', 'Sbagliato', '.bz-pl.fuori', { tasti: ['sbagliato'], dopo: 700 }), M('📋', 'In ordine', '.bz-ordine', { tasti: ['modo'], dopo: 3000 }),
  ],
  meme: con(['via'], [
    M('🎛️', 'Impostazioni', '.mm-setup'), M('🖼️', 'Il meme del round', '.mm-gioco:not(.scelta)'), M('🗳️', 'Si sceglie la didascalia', '.mm-gioco.scelta', { dopo: 300 }), M('🏅', 'Chi vince il round', '.mm-vince'),
  ]),
  party: [
    ...MG.map(([k, e, nome]) => ({ e, nome, gioca: true, dritto: true, gruppo: '🎮 Gioca un minigioco (si ripete)', prima: unMg(k) })),
    M('📜', 'Spiegazione', '.pt-mgintro', { gruppo: 'Schermate dei minigiochi', dritto: true, prima: unMg('auto'), dopo: 2500 }), M('⏳', '3, 2, 1…', '.pt-conto', { fermo: d => d.querySelector('.pt-conto b')?.getAnimations().every(a => a.playState === 'finished'), gruppo: 'Schermate dei minigiochi', dritto: true, prima: unMg('auto'), dopo: 0, vel: 4 }),
    M('🎈', 'Palloncino in corso', '.pt-mg', { gruppo: 'Schermate dei minigiochi', dritto: true, prima: unMg('palloncino'), dopo: 2500 }), M('💥', 'Autoscontri in corso', '.pt-mg', { gruppo: 'Schermate dei minigiochi', dritto: true, prima: unMg('scontri'), dopo: 9500 }),
    M('🥇', 'Risultati del minigioco', '.pt-ris', { gruppo: 'Schermate dei minigiochi', dritto: true, prima: unMg('palloncino'), dopo: 2200 }), M('⭐', 'Classifica dei minigiochi', '.pt-mcl', { gruppo: 'Schermate dei minigiochi', dritto: true, prima: unMg('palloncino'), dopo: 2000 }),
    M('🎛️', 'Impostazioni', '.pt-setup', { gruppo: TAB }), M('🎲', 'Si tirano i dadi', '.pt-dadi', { gruppo: TAB, dritto: true, prima: tab() }), M('🚶', 'Una pedina si muove', d => !!d.querySelector('.pt-turno') && !d.querySelector('.pt-dadi'), { gruppo: TAB, dritto: true, prima: tab() }),
    M('🚀', 'Casella avanti', testo('.pt-evento', /avanti|\+3/i), { gruppo: TAB, dritto: true, prima: tab({ forza: ['avanti'] }) }), M('🐌', 'Casella indietro', testo('.pt-evento', /indietro|-3|−3/i), { gruppo: TAB, dritto: true, prima: tab({ forza: ['indietro'] }) }),
    M('🎲', 'Tira ancora', '.pt-ritiro', { gruppo: TAB, dritto: true, prima: tab({ forza: ['ancora'] }) }), M('🌀', 'Scambio di posto', testo('.pt-evento', /⇄/), { gruppo: TAB, dritto: true, prima: tab({ forza: ['scambio'] }), dopo: 900 }),
    M('⚔️', 'Duello: chi sfida?', testo('.pt-evento', /sfidare/), { gruppo: TAB, dritto: true, prima: tab({ forza: ['duello'] }), dopo: 700 }), M('🆚', 'Duello', '.pt-duello', { gruppo: TAB, dritto: true, prima: tab({ forza: ['duello'] }) }),
    M('🔀', 'Bivio', testo('.pt-evento', /scorciatoia ⚡/), { gruppo: TAB, dritto: true, prima: tab({ forza: ['bivio'] }), dopo: 700 }), M('⚡', 'Scorciatoia riuscita', testo('.pt-evento', /riuscita/), { gruppo: TAB, dritto: true, prima: tab({ forza: ['bivio'] }), dopo: 700 }),
    M('🐊', 'Coccodrillo', testo('.pt-evento', /coccodrillo/i), { gruppo: TAB, dritto: true, prima: tab({ forza: ['bivio'] }), dopo: 700 }), M('🔴', 'A squadre', '.pt-dadi', { gruppo: TAB, dritto: true, prima: tab({ squadre: 2 }) }),
    M('🏁', 'Qualcuno arriva al traguardo', '.pt-turno.vince', { gruppo: TAB, dritto: true, prima: tab({ lunghezza: 30, forza: ['avanti'] }), dopo: 2500, max: 150 }),
    ev('terremoto', '🌋', 'Terremoto'), ev('vento', '⛵', 'Vento in poppa'), ev('quadrifoglio', '🍀', 'Quadrifoglio'), ev('buca', '🕳️', 'Buca'), ev('regalo', '🎁', 'Regalo'), ev('alieni', '🛸', 'Alieni'), ev('primo', '🤝', 'Scambio col primo'), ev('calamita', '🧲', 'Calamita'),
    mappa('classica', '🗺️', 'Classica'), mappa('spiaggia', '🏖️', 'Spiaggia'), mappa('dolci', '🍭', 'Dolci'), mappa('castello', '🏰', 'Castello'), mappa('spazio', '🪐', 'Spazio'),
  ],
  'dj-guerra': con(['via'], [
    M('🎛️', 'Impostazioni', '.dj-setup'), M('🔎', 'Si cerca la canzone', '.dj-cerca'), M('🎧', 'Si ascolta', '.dj-ascolta'), M('🗳️', 'Si vota', '.dj-vota', { tasti: ['salta'] }), M('🏅', 'Chi ha vinto', '.dj-rivela', { tasti: ['salta'], dopo: 2500 }), M('🦗', 'Nessuna canzone', '.dj-vuoto', { tasti: ['chiudi'] }),
  ], { vel: 3 }),
  'caso-chiuso': con(['via'], [
    M('🎛️', 'Scelta del caso', '.cc-setup'), M('📂', 'Il dossier', '.cc-intro'), M('🔎', 'Le indagini', '.cc-gioco'), M('💬', 'Un indizio', '.cc-fumetto'), M('👉', 'L\'accusa', '.cc-acc', { tasti: ['accusa'] }), M('⚖️', 'Il verdetto', '.cc-fine', { tasti: ['accusa', 'verdetto'], dopo: 3500 }),
  ]),
  bomba: con(['via'], [
    M('🎛️', 'Impostazioni', '.bo-setup'), M('💣', 'La bomba', '.bo-gioco'), M('😱', 'Un errore', '.bo-cassa.scossa', { forza: ['.bo-gioco', 'prova-errore'], dopo: 400 }), M('💥', 'Esplosa', '.bo-boom', { tasti: ['boom'], dopo: 2200 }),
    M('😮‍💨', 'Disinnescata', '.bo-salvi', { dopo: 2200, forza: ['.bo-gioco', 'prova-salvi'] }),
  ]),
  fuga: con(['via'], [
    M('🎛️', 'Impostazioni', '.fu-setup'), M('🚀', 'Decollo', '.fu-decollo'), M('☄️', 'Asteroidi', '.fu-asteroidi', { tasti: ['salta'] }), M('⛈️', 'Tempesta', '.fu-tempesta', { tasti: ['salta'] }), M('🏴‍☠️', 'Pirati', '.fu-pirati', { tasti: ['salta'] }), M('🕳️', 'Buco nero', '.fu-buconero', { tasti: ['salta'] }),
    M('🚨', 'Allarme', '.fu-allarme', { forza: ['.fu-gioco', 'prova-allarme'], dopo: 900 }), M('💥', 'Colpo alla nave', '.fu-colpo', { dopo: 250 }), M('🎉', 'Salvi!', '.fu-fine:not(.fu-crash)', { tasti: ['salta'], dopo: 2500 }), M('🪐', 'Schianto', '.fu-crash', { forza: ['.fu-gioco', 'prova-schianto'], dopo: 2500 }),
  ]),
  montagna: con(['via'], [
    M('🎛️', 'Impostazioni', '.mo-setup'), M('🃏', 'I ruoli', '.mo-ruoli'), M('☀️', 'Si vota cosa fare', '.mo-giorno'), M('📣', 'Come è andata', '.mo-esito', { tasti: ['chiudi'] }), M('🌙', 'La notte', '.mo-notte', { tasti: ['chiudi'] }), M('🌅', 'Il mattino', '.mo-mattino', { tasti: ['chiudi'], dopo: 3500 }),
    M('🏁', 'La fine', '.mo-fine', { tasti: ['chiudi', 'next'], dopo: 2500 }), M('👉', 'Chi è il traditore?', '.mo-acc', { tasti: ['chiudi', 'next'], max: 150 }), M('🕵️', 'Traditore svelato', '.mo-trad', { tasti: ['chiudi', 'next'], dopo: 2500, max: 150 }),
  ]),
  prezzo: con(['via'], [
    M('🎛️', 'Impostazioni', '.pr-setup'), M('📦', 'Il prodotto', '.pr-gioco'), M('💶', 'Il prezzo vero', '.pr-svela .pr-prezzo', { dopo: 3500 }),
  ]),
  pavimento: con(['via', 'caso'], [
    M('🎛️', 'Impostazioni', '.pv-setup'), M('🗺️', 'La mappa', '.pv-mappa', { tasti: ['via'] }), M('⏳', 'Preparo le foto', '.pv-carico', { dopo: 300 }), M('🆚', 'Il duello', '.pv-duello'), M('⏰', 'Tempo scaduto', '.pv-lato.perso', { dopo: 1200 }), M('🚩', 'Territorio conquistato', c('next'), { dopo: 2000 }),
  ], { vel: 4, max: 120 }),
  spie: con(['inizia', 'gm-indizio'], [
    M('👥', 'Squadre', '.sx-setup'), M('✍️', 'Il capitano pensa', c('gm-indizio')), M('🔎', 'Si cercano gli agenti', c('basta')), M('🫣', 'La carta si gira', '.sx-card.trema', { dopo: 500 }), M('🔁', 'Fine del turno', '.sx-msg:not(.vince)', { tasti: ['basta'], dopo: 900 }),
    M('💀', 'L\'assassino', testo('.sx-msg.vince', /ASSASSINO/), { tasti: ['altra'] }), M('🏅', 'Partita vinta', '.sx-msg.vince'),
  ]),
  onda: con(['via'], [
    M('🎛️', 'Impostazioni', '.od-setup'), M('💭', 'Il sensitivo pensa', c('salta')), M('🎯', 'Si punta', c('svela'), { tasti: ['gm-indizio'] }), M('🎉', 'Svelato', '.od-scena.svela', { dopo: 3500, tasti: ['gm-indizio'] }),
    M('🔴', 'A squadre: svelato', '.od-scena.svela', { prima: ricordi('onda', { modo: 'squadre' }), dopo: 3500, tasti: ['gm-indizio'] }),
  ]),
  colore: con(['via'], [
    M('🎛️', 'Impostazioni', '.cl-setup'), M('👂', 'Si ascolta l\'indizio', c('detto')), M('📍', 'Si sceglie la casella', c('chiudi'), { tasti: ['detto'] }), M('🥁', 'I segnalini', '.cl-ped', { tasti: ['detto'], dopo: 2200 }), M('🎉', 'Svelato', '.cl-gioco.svelato', { tasti: ['detto'], dopo: 2500 }),
  ]),
  mimo: con(['via', 'basta'], [
    M('👥', 'Squadre', '.mi-setup'), M('✍️', 'Tutti scrivono', c('basta'), { prima: ricordi('mimo', { fonte: 'loro' }), tasti: ['via'] }), M('🙋', 'Chi mima', c('go')), M('🎭', 'Si mima', c('resa'), { tasti: ['go'] }),
    M('✅', 'Indovinata', '.mi-esito.ok', { tasti: ['go', 'si'] }), M('❌', 'Non indovinata', '.mi-esito.ko', { tasti: ['go', 'resa'] }),
  ]),
  tram: con(['via'], [
    M('🎛️', 'Impostazioni', '.tm-setup'), M('🃏', 'Si scelgono le carte', '.tm-gioco'), M('🗣️', 'L\'arringa', c('tempo')), M('⚖️', 'Il giudice decide', testo('.tm-top', /leva/i), { tasti: ['next'] }), M('🚋', 'Il tram investe', '.tm-c.colpita', { dopo: 500 }), M('📰', 'Il giornale', '.tm-giornale', { dopo: 2500 }),
  ]),
  emoji: con(['via'], [
    M('🎛️', 'Impostazioni', '.ej-setup'), M('🤔', 'Tocca a…', '.ej-gioco'), M('🃏', 'Tutte le emoji scoperte', d => { const l = [...d.querySelectorAll('.ej-carta')]; return l.length > 1 && l.every(x => x.classList.contains('su')); }, { tasti: ['no'] }),
    M('🎉', 'Indovinata', c('avanti'), { tasti: ['si'] }), M('😶', 'Non la sa nessuno', c('avanti'), { tasti: ['no'] }),
  ]),
  // Il Quiz di Fabio: SEMPRE il set di prova, mai le domande vere
  stage: (() => {
    const T = ['prova', 'via', 'p'], CORRI = ['niente', 'fine', 'l', 'si', 'soluzione', 'avanti'], nello = n => (d, S) => new RegExp(`stage ${n} `).test(S.current?.info || '') && !!d.querySelector('.st-corpo');
    return con(T, [
      M('🎛️', 'Impostazioni', '.st-setup'), M('🎤', 'Chi è il prossimo', '.st-pross'), M('🗓️', 'Tabellone', '.st-tab'), M('📢', 'Inizio di uno stage', '.st-intro', { tasti: ['vai'] }), M('1️⃣', 'Domande secche', '.st-opz', { tasti: ['s:1'] }), M('🤞', 'Risposta detta', '.st-opz .scelta', { tasti: ['o', 's:1'], dopo: 700 }),
      M('✅', 'Risposta scoperta', '.st-opz .giusta', { tasti: ['scopri', 'o', 's:1'] }), M('2️⃣', 'Indizi', '.st-ind', { tasti: ['tutti', 's:2'] }), M('🎉', 'Giusta', '.st-esito.si', { tasti: ['si', 's:2'] }), M('😬', 'Sbagliata', '.st-esito.no', { tasti: ['soluzione', 's:2'] }),
      M('3️⃣', 'Dinne 10', '.st-dieci .su', { tasti: ['v', 's:3'] }), M('4️⃣', 'Completa', nello(4), { tasti: ['s:4'] }), M('5️⃣', 'Foto', nello(5), { tasti: ['s:5'] }), M('6️⃣', 'Articolo', nello(6), { tasti: ['s:6'] }),
      M('7️⃣', 'Zona Mastromat', '.st-porte', { tasti: ['s:7'] }), M('🏧', 'Domanda Mastromat', '.st.mastro .st-dom.grande', { tasti: ['l', 's:7'] }),
      M('📊', 'Classifica: il primo', '.st-class.accesa', { tasti: [...CORRI, 'vai'] }), M('📈', 'Classifica: il secondo', d => !!d.querySelector('.st-class.accesa') && d.querySelectorAll('.st-riga-c:not(.attesa)').length > 1, { tasti: [...CORRI, 'vai'], max: 120 }),
      M('🏆', 'Classifica prima della finale', (d, S) => /prima della finale/.test(S.current?.info || '') && !!d.querySelector('.st-class.accesa'), { tasti: ['finale'] }), M('👑', 'Finale: entrano tutti', '.st-ingresso.fine', { tasti: ['finale', 'avanti'] }), M('🔟', 'Finale: dinne 10', '.st-ff .st-dieci', { tasti: ['inizia', 'finale', 'avanti'] }),
      M('✍️', 'Finale: domande scritte', '.st-ff .st-dom.grande', { tasti: ['no', 'inizia', 'finale', 'avanti', 'vai'] }),
    ]);
  })(),
};
