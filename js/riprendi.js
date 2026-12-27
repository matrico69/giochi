// Prima apertura dall'icona sulla Home: riprende chi sei dal cookie lasciato in Safari da js/icona-home.js.
// Script normale (non modulo), va caricato prima di js/phone.js.
(function () {
  if (!window.nellApp) return;
  try {
    var m = document.cookie.match(/(?:^|; )caciara-io=([^;]+)/); if (!m) return;
    var io = JSON.parse(decodeURIComponent(m[1]));
    if (io && io.pid && !localStorage.getItem('caciara-profilo')) {
      localStorage.setItem('caciara-pid', io.pid);
      if (io.profilo) localStorage.setItem('caciara-profilo', JSON.stringify(io.profilo));
      if (io.pin) localStorage.setItem('caciara-ha-pin', io.pid);
    }
    document.cookie = 'caciara-io=; path=' + location.pathname.replace(/[^/]*$/, '') + '; max-age=0';
  } catch (e) {}
})();
