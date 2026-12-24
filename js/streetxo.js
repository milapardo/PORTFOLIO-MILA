// ---------------------------------------------------------
// STREETXO · guindillas
//  · Flotan en profundidad: al mover el puntero por la página, la roja y la
//    dorada se desplazan un poco en sentidos opuestos.
//  · Se pueden coger y arrastrar con el puntero (solo por la propia guindilla,
//    no por su hueco transparente). Dos segundos después de soltarlas vuelven
//    solas a su sitio (y también al cerrar la carpeta).
// ---------------------------------------------------------
(() => {
  const peppers = [...document.querySelectorAll('.sx-pepper')];
  if (!peppers.length) return;
  const page = peppers[0].closest('.page');

  const P = peppers.map((el, i) => ({
    el,
    depth: i === 0 ? 1 : -1.3,          // dorada hacia un lado, roja hacia el otro y algo más
    px: 0, py: 0, tpx: 0, tpy: 0,       // parallax actual y objetivo
    dx: 0, dy: 0,                       // desplazamiento por arrastre
    rot: 0, trot: 0, sc: 1, tsc: 1,
    drag: null, alpha: null, timer: 0, returning: false,
  }));

  // Mapa de opacidad para coger solo por la guindilla
  P.forEach((p) => {
    const read = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 64; c.height = Math.max(1, Math.round(64 * p.el.naturalHeight / p.el.naturalWidth));
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(p.el, 0, 0, c.width, c.height);
        p.alpha = { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
      } catch (e) { p.alpha = null; }
    };
    if (p.el.complete && p.el.naturalWidth) read(); else p.el.addEventListener('load', read);
  });
  const solidAt = (p, e) => {
    if (!p.alpha) return true;
    const r = p.el.getBoundingClientRect();
    // deshacer el giro de la imagen no hace falta: el margen de error es pequeño
    const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
    if (u < 0 || v < 0 || u > 1 || v > 1) return false;
    const x = Math.floor(u * p.alpha.w), y = Math.floor(v * p.alpha.h);
    let best = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {   // un poco de margen alrededor
      const xx = Math.min(p.alpha.w - 1, Math.max(0, x + i)), yy = Math.min(p.alpha.h - 1, Math.max(0, y + j));
      best = Math.max(best, p.alpha.d[(yy * p.alpha.w + xx) * 4 + 3]);
    }
    return best > 40;
  };

  // Parallax con el puntero
  window.addEventListener('pointermove', (e) => {
    const k = Math.min(innerWidth, innerHeight) * 0.022;            // recorrido máximo
    const u = e.clientX / innerWidth - 0.5, v = e.clientY / innerHeight - 0.5;
    P.forEach((p) => { p.tpx = u * k * p.depth * 2; p.tpy = v * k * p.depth * 2; });
    wake();
  }, { passive: true });

  // Arrastrar
  P.forEach((p) => {
    p.el.addEventListener('dragstart', (e) => e.preventDefault());
    p.el.addEventListener('pointerdown', (e) => {
      if (!solidAt(p, e)) return;
      e.preventDefault();
      clearTimeout(p.timer); p.returning = false;     // si la vuelves a coger, no regresa
      p.el.setPointerCapture(e.pointerId);
      p.drag = { id: e.pointerId, sx: e.clientX - p.dx, sy: e.clientY - p.dy, lx: e.clientX };
      p.el.classList.add('is-dragging');
      p.tsc = 1.06;
      wake();
    });
    p.el.addEventListener('pointermove', (e) => {
      if (!p.drag || e.pointerId !== p.drag.id) {
        // fuera de un arrastre: el puntero con rayitas solo encima de la guindilla
        p.el.style.cursor = solidAt(p, e) ? '' : 'inherit';
        return;
      }
      p.dx = e.clientX - p.drag.sx;
      p.dy = e.clientY - p.drag.sy;
      p.trot = Math.max(-14, Math.min(14, (e.clientX - p.drag.lx) * 0.8));   // se inclina al moverla
      p.drag.lx = e.clientX;
      wake();
    });
    const end = (e) => {
      if (!p.drag || e.pointerId !== p.drag.id) return;
      p.drag = null;
      p.el.classList.remove('is-dragging');
      p.tsc = 1; p.trot = 0;
      clearTimeout(p.timer);
      p.timer = setTimeout(() => { p.returning = true; wake(); }, 2000);   // a los 2 s, de vuelta a su sitio
      wake();
    };
    p.el.addEventListener('pointerup', end);
    p.el.addEventListener('pointercancel', end);
  });

  // Al cerrar la carpeta, vuelven a su sitio
  const folder = () => page && page.closest('.folder');
  let wasOpen = false;
  setInterval(() => {
    const f = folder();
    const open = !!f && f.classList.contains('is-open');
    if (!open && wasOpen) { P.forEach((p) => { p.dx = p.dy = 0; }); wake(); }
    wasOpen = open;
  }, 300);

  let raf = 0;
  function step() {
    raf = 0;
    let moving = false;
    P.forEach((p) => {
      const k = 0.12;
      p.px += (p.tpx - p.px) * k; p.py += (p.tpy - p.py) * k;
      p.rot += (p.trot - p.rot) * 0.15; p.sc += (p.tsc - p.sc) * 0.2;
      if (p.returning && !p.drag) {                    // vuelta suave a su sitio
        p.dx += (0 - p.dx) * 0.07; p.dy += (0 - p.dy) * 0.07;
        if (Math.abs(p.dx) + Math.abs(p.dy) < 0.3) { p.dx = p.dy = 0; p.returning = false; }
      }
      if (!p.drag) p.trot *= 0.85;
      p.el.style.transform = `translate(${(p.dx + p.px).toFixed(1)}px, ${(p.dy + p.py).toFixed(1)}px) rotate(${p.rot.toFixed(2)}deg) scale(${p.sc.toFixed(3)})`;
      if (p.returning || Math.abs(p.tpx - p.px) + Math.abs(p.tpy - p.py) + Math.abs(p.trot - p.rot) + Math.abs(p.tsc - p.sc) > 0.05 || Math.abs(p.trot) > 0.05) moving = true;
    });
    if (moving) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(step); }
})();

// ---------------------------------------------------------
// STREETXO · bogavante en 3D
//  Gira sobre sí mismo como un objeto con grosor: una cara delante, otra
//  detrás y varias capas oscuras en medio que forman el canto.
// ---------------------------------------------------------
(() => {
  const spin = document.querySelector('.lob3d__spin');
  if (!spin) return;
  const LAYERS = 22;                       // capas del canto
  const add = (src, cls, z) => {
    const img = document.createElement('img');
    img.src = src; img.alt = ''; img.draggable = false; img.className = cls;
    img.style.setProperty('--z', z);
    spin.appendChild(img);
  };
  for (let i = 0; i < LAYERS; i++) add(spin.dataset.edge, 'lob3d__edge', ((i / (LAYERS - 1)) * 2 - 1) * 0.9);   // el canto queda dentro, sin tapar las caras
  // la cara de delante ya está en el HTML (se ve aunque falle el JS)
  add(spin.dataset.src, 'lob3d__face', -1);  // detrás

  // Giro con JS (no con animación CSS): así se mueve en cualquier navegador.
  // Si lo coges y lo arrastras, se queda en su sitio pero gira con el puntero;
  // al soltarlo conserva el impulso y poco a poco vuelve a su giro lento.
  const faces = spin.querySelectorAll('.lob3d__face');
  const box = spin.parentNode.parentNode;           // .lob3d
  const BASE = 360 / 17.5;                          // grados por segundo (una vuelta cada 17,5 s)
  const DEG_PER_PX = 0.6;                           // cuánto gira por cada píxel de arrastre
  const MAX_VEL = 1600;                             // tope de velocidad tras el impulso
  const CALM = 1.6;                                 // segundos que tarda en calmarse el impulso
  let ang = 0, vel = BASE, last = 0, on = true;
  let drag = null;                                  // { x, t, v } mientras se arrastra

  box.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    box.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, t: performance.now(), v: 0 };
    box.classList.add('is-dragging');
  });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const now = performance.now(), dt = Math.max(1, now - drag.t) / 1000;
    const d = (e.clientX - drag.x) * DEG_PER_PX;
    ang += d;
    drag.v = drag.v * 0.6 + (d / dt) * 0.4;         // velocidad del puntero, suavizada
    drag.x = e.clientX; drag.t = now;
  });
  const release = () => {
    if (!drag) return;
    const still = performance.now() - drag.t > 90;  // si lo sueltas quieto, no hay impulso
    vel = still ? BASE : Math.max(-MAX_VEL, Math.min(MAX_VEL, drag.v));
    drag = null;
    box.classList.remove('is-dragging');
  };
  box.addEventListener('pointerup', release);
  box.addEventListener('pointercancel', release);

  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { last = 0; requestAnimationFrame(tick); } })
    .observe(box);
  function tick(t) {
    if (!on) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (!drag) {
      vel = BASE + (vel - BASE) * Math.exp(-dt / CALM);   // el impulso se va apagando
      ang += vel * dt;
    }
    ang %= 360;
    spin.style.transform = `rotateY(${ang.toFixed(2)}deg)`;
    // luz: la cara se apaga un poco cuando se pone de perfil
    const b = (1 - 0.28 * Math.abs(Math.sin(ang * Math.PI / 180))).toFixed(3);
    faces.forEach(f => { f.style.filter = `brightness(${b})`; });
    requestAnimationFrame(tick);
  }
})();
