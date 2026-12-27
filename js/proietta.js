// Mostra in un iframe la copia di una schermata (fatta da `copia` di js/regia.js): usata da laboratorio e "Spiega il gioco".
//  c = { html, anim } · viva = le animazioni continue (senza fine) girano, le altre restano dov'erano
export function proietta(frame, c, { viva = false, pronto } = {}) {
  frame.onload = () => {
    const w = frame.contentWindow, d = w.document;
    if (d.documentElement.style.getPropertyValue('--scale')) d.documentElement.style.setProperty('--scale', Math.min(w.innerWidth / 1600, w.innerHeight / 900));
    d.querySelectorAll('[data-scroll]').forEach(e => { e.scrollTop = e.dataset.scroll; });
    const t = new Map(c.anim.map(([i, n, p, x]) => [i + n + p, x]));
    for (const a of d.getAnimations()) {
      const e = a.effect?.target, k = e?.dataset.mv + a.animationName + (a.effect.pseudoElement || '');
      try {
        const fine = a.effect.getComputedTiming().endTime;
        if (viva && fine === Infinity) continue;
        if (viva && a.effect.getTiming().duration <= 1000) { a.finish(); continue; }   // chi stava entrando arriva al suo posto
        if (!t.has(k) || t.get(k) >= fine) a.finish(); else { a.pause(); a.currentTime = t.get(k); }
      } catch (x) { a.pause(); }
    }
    // Chrome a volte lascia bianco ciò che era trasparente quando l'animazione si è fermata: si ridisegna tutto
    // (non con le animazioni vive: nascondere la pagina le farebbe ripartire tutte)
    if (!viva) { d.body.style.display = 'none'; void d.body.offsetHeight; d.body.style.display = ''; }
    pronto?.();
  };
  frame.srcdoc = c.html;
}
