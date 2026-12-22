// ---------------------------------------------------------
// Très Jolie · interacciones
//  1. Tarjetas de joyas: se inclinan en 3D hacia el puntero, la joya se acerca
//     y un brillo dorado cruza la tarjeta al entrar.
//  2. Cadena: una sola por página, dibujada eslabón a eslabón; quieta en reposo y
//     se deja arrastrar ligeramente en la dirección en que se mueve el puntero.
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

  // ---- 2. Cadena ----
  // Una cadena continua por página, dibujada eslabón a eslabón sobre un canvas.
  // En reposo está quieta. Al pasar el puntero, los eslabones cercanos se dejan
  // arrastrar un poco en la dirección del movimiento y vuelven despacio a su sitio.
  const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 };
  window.addEventListener('pointermove', (e) => {
    const now = performance.now();
    const dt = Math.max(8, now - (ptr.t || now - 16));
    ptr.vx = (e.clientX - ptr.x) / dt * 16; ptr.vy = (e.clientY - ptr.y) / dt * 16;   // px por fotograma
    if (Math.abs(ptr.vx) > 200) ptr.vx = ptr.vy = 0;                                   // primer movimiento
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = now;
  }, { passive: true });

  const catmull = (pts, steps) => {                  // curva suave que pasa por los puntos
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < steps; k++) {
        const t = k / steps, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((c) => 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };

  const chains = [...chapter.querySelectorAll('.tj-chain')].map((cv) => ({
    cv, ctx: cv.getContext('2d'),
    path: cv.dataset.path.trim().split(/\s+/).map((p) => p.split(',').map(Number)),
    rest: [], off: [], vel: [], w: 0, h: 0, link: 0, dirty: true,
  }));

  function layoutChain(c) {
    const r = c.cv.getBoundingClientRect();
    const box = chapter.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    c.w = r.width; c.h = r.height;
    if (!c.w || !c.h) return;
    c.cv.width = Math.round(c.w * dpr); c.cv.height = Math.round(c.h * dpr);
    c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.link = Math.max(10, innerWidth * 0.0118);                 // eslabón fino
    // puntos: x en vw, y en % del alto de la carpeta → píxeles del canvas
    const pts = c.path.map(([x, y]) => [x / 100 * box.width - (r.left - box.left), y / 100 * c.h]);
    const dense = catmull(pts, 50);
    const rest = [dense[0]];
    let acc = 0;
    for (let i = 1; i < dense.length; i++) {
      const [ax, ay] = dense[i - 1], [bx, by] = dense[i];
      const seg = Math.hypot(bx - ax, by - ay);
      let t0 = 0;
      while (acc + seg * (1 - t0) >= c.link) {
        t0 += (c.link - acc) / seg;
        rest.push([ax + (bx - ax) * t0, ay + (by - ay) * t0]);
        acc = 0;
      }
      acc += seg * (1 - t0);
    }
    c.rest = rest;
    c.off = rest.map(() => [0, 0]);
    c.vel = rest.map(() => [0, 0]);
    c.dirty = true;
  }

  function stepChain(c) {
    const r = c.cv.getBoundingClientRect();
    if (Math.abs(r.width - c.w) > 1 || Math.abs(r.height - c.h) > 1) layoutChain(c);
    if (!c.rest.length) return;
    const px = ptr.x - r.left, py = ptr.y - r.top;
    const R = innerWidth * 0.038, GAIN = 0.45, MAX = innerWidth * 0.013;
    let moving = false;
    const n = c.rest.length;
    for (let i = 0; i < n; i++) {
      const [x, y] = c.rest[i], o = c.off[i], v = c.vel[i];
      const dx = x + o[0] - px, dy = y + o[1] - py;
      const f = Math.exp(-(dx * dx + dy * dy) / (R * R));
      v[0] += ptr.vx * GAIN * f; v[1] += ptr.vy * GAIN * f;            // arrastre con el puntero
      v[0] = (v[0] - o[0] * 0.035) * 0.86; v[1] = (v[1] - o[1] * 0.035) * 0.86;   // vuelve despacio
    }
    for (let i = 0; i < n; i++) {
      const o = c.off[i], v = c.vel[i];
      o[0] += v[0]; o[1] += v[1];
      const m = Math.hypot(o[0], o[1]);
      if (m > MAX) { o[0] *= MAX / m; o[1] *= MAX / m; }
      if (Math.abs(v[0]) + Math.abs(v[1]) > 0.01 || m > 0.05) moving = true;
    }
    for (let it = 0; it < 2; it++)                       // los eslabones vecinos se llevan entre sí
      for (let i = 1; i < n - 1; i++) {
        const a = c.off[i - 1], b = c.off[i], d = c.off[i + 1];
        b[0] += ((a[0] + d[0]) / 2 - b[0]) * 0.35; b[1] += ((a[1] + d[1]) / 2 - b[1]) * 0.35;
      }
    ptr.vx *= 0.6; ptr.vy *= 0.6;
    if (moving || c.dirty) { drawChain(c); c.dirty = false; }
  }

  // ---- Dibujo realista de la cadena ----
  // Luz fija arriba a la izquierda. Eslabones de frente: anillo de oro pulido con
  // reflejo, sombra y bordes; eslabones de canto: hilo redondo con brillo a lo largo.
  const LIGHT = [-0.55, -0.83];
  const GOLD_RING = [[0, '#8a6322'], [0.1, '#f2d896'], [0.19, '#fff8e1'], [0.3, '#dcb05a'], [0.52, '#a77a2a'], [0.78, '#5f4216'], [1, '#2e1e07']];
  const GOLD_WIRE = [[0, '#3a260b'], [0.22, '#94692a'], [0.42, '#f1d58f'], [0.5, '#fffaf0'], [0.6, '#e0b860'], [0.82, '#7a5620'], [1, '#2f1f08']];

  function grad(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }

  function drawChain(c) {
    const ctx = c.ctx, L = c.link, n = c.rest.length;
    ctx.clearRect(0, 0, c.w, c.h);
    const P = (i) => [c.rest[i][0] + c.off[i][0], c.rest[i][1] + c.off[i][1]];
    const links = [];
    for (let i = 0; i < n - 1; i++) {
      const [ax, ay] = P(i), [bx, by] = P(i + 1);
      links.push({ x: (ax + bx) / 2, y: (ay + by) / 2, a: Math.atan2(by - ay, bx - ax), side: i % 2 === 1 });
    }
    const RX = L * 0.68, RY = L * 0.36, T = L * 0.15;     // tamaño del eslabón y grosor del hilo

    // sombra suave
    ctx.save();
    ctx.filter = `blur(${Math.max(1.5, L * 0.18).toFixed(1)}px)`;
    ctx.strokeStyle = 'rgba(70, 45, 12, 0.22)';
    ctx.lineWidth = T * 1.1; ctx.lineCap = 'round';
    links.forEach((k) => {
      ctx.save(); ctx.translate(k.x + L * 0.2, k.y + L * 0.32); ctx.rotate(k.a); ctx.beginPath();
      if (k.side) { ctx.moveTo(-RX, 0); ctx.lineTo(RX, 0); } else ctx.ellipse(0, 0, RX, RY, 0, 0, Math.PI * 2);
      ctx.stroke(); ctx.restore();
    });
    ctx.restore();

    const drawLink = (k) => {
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.a);
      // dirección de la luz en el sistema del eslabón
      const ca = Math.cos(-k.a), sa = Math.sin(-k.a);
      const lx = LIGHT[0] * ca - LIGHT[1] * sa, ly = LIGHT[0] * sa + LIGHT[1] * ca;
      ctx.lineCap = 'round';
      if (!k.side) {
        // anillo de frente
        ctx.lineWidth = T;
        ctx.strokeStyle = grad(ctx, lx * RX, ly * RY * 1.6, -lx * RX, -ly * RY * 1.6, GOLD_RING);
        ctx.beginPath(); ctx.ellipse(0, 0, RX, RY, 0, 0, Math.PI * 2); ctx.stroke();
        // borde interior en sombra y borde exterior iluminado
        ctx.lineWidth = Math.max(0.6, T * 0.18);
        ctx.strokeStyle = 'rgba(35, 22, 5, 0.45)';
        ctx.beginPath(); ctx.ellipse(0, 0, RX - T * 0.48, RY - T * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 246, 214, 0.55)';
        const la = Math.atan2(ly, lx);
        ctx.beginPath(); ctx.ellipse(0, 0, RX + T * 0.42, RY + T * 0.42, 0, la - 0.9, la + 0.9); ctx.stroke();
        // destello
        ctx.fillStyle = 'rgba(255, 252, 238, 0.85)';
        ctx.beginPath(); ctx.ellipse(Math.cos(la) * RX * 0.98, Math.sin(la) * RY * 0.98, T * 0.32, T * 0.16, la + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
      } else {
        // eslabón de canto: hilo redondo
        const ny = ly >= 0 ? 1 : -1;            // lado iluminado del hilo
        ctx.lineWidth = T * 1.15;
        ctx.strokeStyle = grad(ctx, 0, ny * T * 0.6, 0, -ny * T * 0.6, GOLD_WIRE);
        ctx.beginPath(); ctx.moveTo(-RX * 0.97, 0); ctx.lineTo(RX * 0.97, 0); ctx.stroke();
        // brillo a lo largo
        ctx.lineWidth = Math.max(0.5, T * 0.22);
        ctx.strokeStyle = 'rgba(255, 250, 232, 0.75)';
        ctx.beginPath(); ctx.moveTo(-RX * 0.6, ny * T * 0.2); ctx.lineTo(RX * 0.45, ny * T * 0.2); ctx.stroke();
      }
      ctx.restore();
    };
    // primero los de frente y luego los de canto, que pasan por dentro de los anillos
    links.forEach((k) => { if (!k.side) drawLink(k); });
    links.forEach((k) => { if (k.side) drawLink(k); });
  }
  window.addEventListener('resize', () => chains.forEach((c) => { c.w = 0; }));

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

    // cadena: arrastre ligero con el puntero
    chains.forEach(stepChain);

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
