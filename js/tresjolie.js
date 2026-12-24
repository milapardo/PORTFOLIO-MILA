// ---------------------------------------------------------
// Très Jolie · interacciones
//  1. Tarjetas de joyas: se inclinan en 3D hacia el puntero, la joya se acerca
//     y un brillo dorado cruza la tarjeta al entrar.
// (Las cifras que cuentan están en js/efectos.js, para todas las carpetas.)
// ---------------------------------------------------------
(() => {
  const chapter = document.querySelector('.chapter--tj');
  if (!chapter) return;

  // ---- 1. Tarjetas ----
  chapter.querySelectorAll('.tj1__cards li').forEach((card) => {
    const st = { rx: 0, ry: 0, trx: 0, try: 0, h: 0, th: 0, raf: 0 };
    const tick = () => {
      st.raf = 0;
      st.rx += (st.trx - st.rx) * 0.14;
      st.ry += (st.try - st.ry) * 0.14;
      st.h += (st.th - st.h) * 0.14;
      card.style.setProperty('--rx', `${st.rx.toFixed(2)}deg`);
      card.style.setProperty('--ry', `${st.ry.toFixed(2)}deg`);
      card.style.setProperty('--h', st.h.toFixed(3));
      if (Math.abs(st.trx - st.rx) + Math.abs(st.try - st.ry) + Math.abs(st.th - st.h) > 0.01) st.raf = requestAnimationFrame(tick);
    };
    const go = () => { if (!st.raf) st.raf = requestAnimationFrame(tick); };
    card.addEventListener('pointerenter', () => {
      st.th = 1;
      card.classList.remove('is-shine'); void card.offsetWidth; card.classList.add('is-shine');
      go();
    });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      st.try = (u - 0.5) * 18;      // giro a izquierda / derecha
      st.trx = (0.5 - v) * 14;      // giro arriba / abajo
      card.style.setProperty('--mx', `${(u * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(v * 100).toFixed(1)}%`);
      go();
    });
    card.addEventListener('pointerleave', () => { st.trx = st.try = 0; st.th = 0; go(); });
  });

})();
