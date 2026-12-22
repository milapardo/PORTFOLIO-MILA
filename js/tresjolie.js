// ---------------------------------------------------------
// Très Jolie · interacciones
//  1. Tarjetas de joyas: se inclinan en 3D hacia el puntero, la joya se acerca
//     y un brillo dorado cruza la tarjeta al entrar.
//  2. Cadenas: se balancean con una brisa suave y se apartan un poco del puntero.
//  4. Cifras de la página 2: cuentan desde cero al llegar a ellas
//     (se repite cada vez que se abre la carpeta).
// Solo se anima mientras la carpeta está abierta.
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

  // ---- 2. Cadenas ----
  const chains = [...chapter.querySelectorAll('.tj1__chain, .tj2__chainA, .tj2__chainB')].map((el, i) => ({
    el, a: 0, v: 0, ph: i * 1.7, amp: 2.4 + i * 0.4,
  }));
  const ptr = { x: -1e4, y: -1e4 };
  window.addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true });

  // ---- 4. Cifras ----
  const stats = chapter.querySelector('.tj2__stats');
  const nums = stats ? [...stats.querySelectorAll('strong')].map((el) => {
    const txt = el.textContent.trim();
    const m = txt.match(/^([^\d]*)([\d.]+)(.*)$/);           // «330.000 €» → «», 330000, « €»
    const target = m ? parseInt(m[2].replace(/\./g, ''), 10) : 0;
    el.style.display = 'inline-block';
    return { el, txt, pre: m ? m[1] : '', post: m ? m[3] : '', target, done: false };
  }) : [];
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');      // 330.000 con punto
  const fixWidths = () => nums.forEach((n) => { n.el.style.minWidth = ''; n.el.textContent = n.txt; n.el.style.minWidth = `${n.el.offsetWidth}px`; });
  let countStart = 0;

  function isOpen() {
    const f = chapter.closest('.folder');
    return f ? f.classList.contains('is-open') : chapter.getBoundingClientRect().bottom > 0; // móvil: siempre
  }

  let t0 = 0, raf = 0, wasOpen = false;
  function frame(t) {
    raf = 0;
    const open = isOpen();
    if (open && !wasOpen) { fixWidths(); nums.forEach((n) => { n.done = false; n.el.textContent = n.pre + '0' + n.post; }); countStart = 0; }
    if (!open && wasOpen) nums.forEach((n) => { n.el.textContent = n.txt; });
    wasOpen = open;
    if (!open) { setTimeout(wake, 400); return; }
    const time = t / 1000;

    // cadenas: brisa + empujón del puntero, con muelle
    chains.forEach((c) => {
      const r = c.el.getBoundingClientRect();
      if (!r.width) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.55;
      const dx = cx - ptr.x, dy = cy - ptr.y;
      const d = Math.hypot(dx, dy);
      const R = Math.max(r.width, r.height) * 0.55;
      const push = d < R * 1.6 ? Math.sign(dx) * (1 - d / (R * 1.6)) * 7 : 0;
      const breeze = Math.sin(time * 0.9 + c.ph) * c.amp + Math.sin(time * 2.1 + c.ph * 2) * c.amp * 0.3;
      c.v = (c.v + (breeze + push - c.a) * 0.06) * 0.88;
      c.a += c.v;
      c.el.style.transform = `rotate(${c.a.toFixed(2)}deg)`;
    });

    // cifras: empiezan cuando la página 2 ya se ve
    if (stats && nums.length) {
      const r = stats.getBoundingClientRect();
      if (!countStart && r.top < innerHeight * 0.8 && r.bottom > 0) countStart = t;
      if (countStart) {
        const p = Math.min(1, (t - countStart) / 1600);
        const e = 1 - Math.pow(1 - p, 3);
        nums.forEach((n, i) => {
          if (n.done) return;
          const q = Math.min(1, Math.max(0, (e * 1.15 - i * 0.05)));
          n.el.textContent = n.pre + fmt(Math.round(n.target * q)) + n.post;
          if (p >= 1) { n.el.textContent = n.txt; n.done = true; }
        });
      }
    }
    wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  wake();
})();
