// Cosa toglierei dallo shop (id → perché). Marco può cambiare tutto dalla pagina. Mai pezzi di collezioni, set o premi.
export const TOGLI = {
  // cornici
  'f-vulcano7': 'Come Lava', 'f-limonata': 'C\'è già Limonata', 'f-carbone7': 'C\'è già Carbone', 'f-neve2': 'Come Pupazzo di neve', 'f-viola2': 'Come Mirtillo', 'f-lampone': 'Come Fragola', 'f-bosco27': 'Come Foresta', 'f-lagoon': 'Come Oceano', 'f-tramonto2': 'C\'è già Tramonto', 'f-sherbet': 'Come Caramella', 'f-cuoricini': 'Come Batticuore', 'f-vulcano': 'Come Lava', 'f-bubble': 'Come Perla',
  // nomi
  'n-vulcano7': 'Come Lava', 'n-vulcano': 'Come Lava', 'n-deserto': 'Come Tramonto', 'n-miele': 'Come Nome d\'oro', 'n-autunno': 'Come Caramello', 'n-limonata': 'C\'è già Nome limone', 'n-lampone': 'Come Nome fragola', 'n-bosco2': 'Come Nome smeraldo', 'n-lagoon': 'Come Oceano', 'n-viola2': 'Come Nome mirtillo', 'n-tramonto2': 'C\'è già Tramonto', 'n-sherbet': 'Come Nome pastello', 'n-menta2': 'Come Menta', 'n-ciliegia': 'Come Nome del conte', 'n-bolle': 'Come Nome di ghiaccio', 'n-mare': 'Come Oceano', 'n-corallo': 'Si legge male',
  // movenze
  'm-altalena2': 'Come Altalena', 'm-freddo': 'Come Tremarella',
  // titoli
  't-dormiglione7': 'C\'è già Dormiglione', 't-sonnambulo': 'Come Dormiglione', 't-ritardatario': 'Scritto uguale due volte', 't-pizzaiolo7': 'Scritto uguale due volte', 't-cuoco7': 'C\'è già Chef stellato', 't-cuoco2': 'Troppi cuochi', 't-cuoco': 'Troppi cuochi', 't-rockstar7': 'Scritto uguale due volte', 't-detective7': 'Scritto uguale due volte', 't-influencer7': 'Scritto uguale due volte', 't-filosofo7': 'C\'è già Filosofo da bar', 't-ninja7': 'C\'è già Ninja', 't-nonno7': 'C\'è già Nonno saggio', 't-fortunato7': 'C\'è già Baciato dalla fortuna', 't-gelataio': 'Scritto uguale due volte', 't-golosone': 'Come Festeggiato', 't-divano': 'Come Pantofolaio', 't-gufo': 'Come Nottambulo', 't-sirena2': 'C\'è già Sirena', 't-panda2': 'C\'è già Panda pigro', 't-mago2': 'C\'è già Il Mago', 't-tigre': 'Non fa ridere', 't-aquila': 'Non fa ridere', 't-volpe': 'Come Il Furbetto', 't-meteo': 'Non fa ridere', 't-chimico': 'Come Scienziato pazzo', 't-oracolo': 'Come Astrologo', 't-surfista': 'Non fa ridere', 't-cactus': 'Non fa ridere', 't-vulcano': 'Non fa ridere', 't-narratore': 'Non fa ridere', 't-tartaruga': 'Come Ninja', 't-vichingo2': 'C\'è già Vichingo', 't-coniglio': 'Non fa ridere', 't-ciclone': 'Come Re del Caos', 't-calciatore': 'C\'è già Bomber',
  't-bigboss': 'C\'è già Il Boss', 't-c6': 'C\'è già Il Boss', 't-c0': 'Come Imperatore', 't-c3': 'Lo comprano anche gli altri', 't-reale2': 'Lo comprano anche gli altri', 't-onnipotente': 'Come Dio della Caciara', 't-padreterno': 'Come Dio della Caciara', 't-mastermind': 'Come Mente suprema', 't-sviluppatore': 'Come Scrive il codice', 't-diavolo': 'Come Re dei Demoni', 't-c1': 'Come Caciaraverse',
  // animali
  'a-pinguino2': 'C\'è già Pinguino', 'a-volpe2': 'C\'è già Volpe', 'a-panda3': 'C\'è già Panda', 'a-rana': 'C\'è già Ranocchio', 'a-polpo7': 'C\'è già Polpo', 'a-delfino7': 'C\'è già Delfino', 'a-farfalla7': 'C\'è già Farfalla', 'a-gufo7': 'C\'è già Gufo', 'a-ape2': 'C\'è già Ape', 'a-riccio7': 'C\'è già Riccio', 'a-tartaruga7': 'C\'è già Tartaruga', 'a-pulcino7': 'C\'è già Pulcino', 'a-koala7': 'C\'è già Koala', 'a-fenicottero7': 'C\'è già Fenicottero', 'a-squalo7': 'C\'è già Squalo',
  // podi
  'p-polo': 'Come Neve', 'p-elettrico': 'Come Fulmini', 'p-lava': 'Come Fiamme',
  // temi
  'h-albicocca': 'Come Pesca', 'h-polo': 'Come Neve', 'h-nuvole': 'Come Cielo', 'h-pistacchio': 'Come Lime', 'h-arcobaleno2': 'C\'è già Arcobaleno',
  // sfondi
  'b-pesca': 'Come Arancia', 'b-oceano': 'Come Mare', 'b-foresta': 'Come Prato', 'b-notte': 'Come Galassia', 'b-lava': 'Come Fuoco',
};
// 💡 oggetti nuovi da accettare o no (disegnati in nuovi.css). solo = per il creatore
const x = (id, tipo, e, nome, prezzo, altro = {}) => ({ id, tipo, e, nome, prezzo, css: id.slice(2), nuovo: true, ...altro });
const io = { solo: true };
export const NUOVI = [
  ['🏎️ Scuderia, solo tuo', [
    x('f-scuderia', 'cornice', '🏎️', 'Rosso corsa', 0, io), x('n-scuderia', 'nome', '🏁', 'Nome da corsa', 0, io), x('m-sgommata', 'mossa', '🛞', 'Sgommata', 0, io), x('b-scuderia', 'sfondo', '🏁', 'Bandiera a scacchi', 0, io), x('u-scuderia', 'aura', '🏁', 'Aura: Traguardo', 0, io), x('p-scuderia', 'podio', '🏁', 'Podio del Gran Premio', 0, io),
    x('a-monoposto', 'animale', '🏎️', 'Monoposto', 0, io), x('x-box', 'fumetto', '💬', 'Box, box, box!', 0, { ...io, frase: 'Box, box, box!' }), x('t-poleposition', 'titolo', '🏁', 'Pole position', 0, io), x('t-caposcuderia', 'titolo', '🏎️', 'Capo scuderia', 0, io)]],
  ['🪩 Set Discoteca, per tutti', [
    x('f-disco', 'cornice', '🪩', 'Palla da discoteca', 110), x('n-disco', 'nome', '🪩', 'Nome da pista', 90), x('m-pista', 'mossa', '🕺', 'Mani in alto', 90), x('t-disco', 'titolo', '🪩', 'Ultimo in pista', 80)]],
  ['⚽ Set Calcio, per tutti', [
    x('f-calcio', 'cornice', '⚽', 'Pallone', 110), x('n-calcio', 'nome', '🏟️', 'Nome da stadio', 90), x('m-calcio', 'mossa', '⚽', 'Palleggio', 90), x('t-calcio', 'titolo', '🥅', 'Rigore sbagliato', 80)]],
  ['📱 Temi, per tutti', [
    x('h-discoteca', 'tema', '🪩', 'Discoteca', 170, { scuro: true }), x('h-stadio', 'tema', '⚽', 'Stadio', 130, { scuro: true })]],
  ['💬 Fumetti anche per gli altri', [
    x('x-rivincita', 'fumetto', '💬', 'Voglio la rivincita!', 80, { frase: 'Voglio la rivincita!' }), x('x-arbitro', 'fumetto', '💬', 'Arbitro venduto!', 80, { frase: 'Arbitro venduto!' }), x('x-culo', 'fumetto', '💬', 'Tutta fortuna', 80, { frase: 'Tutta fortuna' })]],
  ['🏷️ Titoli, per tutti', [
    x('t-arrivo', 'titolo', '🛵', '5 minuti e arrivo', 50), x('t-visualizza', 'titolo', '📵', 'Visualizza e non risponde', 60), x('t-panna', 'titolo', '🍝', 'Carbonara con la panna', 60), x('t-giro', 'titolo', '🍻', 'Mai offerto un giro', 60), x('t-autista', 'titolo', '🚗', 'Autista designato', 50), x('t-regole', 'titolo', '📜', 'Non ha capito le regole', 50), x('t-vocale', 'titolo', '🎙️', 'Vocali da 7 minuti', 60), x('t-bonifico', 'titolo', '💸', 'Ti faccio il bonifico', 70)]],
];
