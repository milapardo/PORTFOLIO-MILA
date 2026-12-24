// ---------------------------------------------------------
// STREETXO · guindillas
//  · Quietas en su sitio, giran sobre sí mismas muy despacio (CSS).
//  · Se pueden coger y arrastrar con el puntero (solo por la propia guindilla,
//    no por su hueco transparente). Al soltarlas, vuelven a su sitio con un
//    pequeño rebote.
// ---------------------------------------------------------
(() => {
  const P = [...document.querySelectorAll('.sx-pepper')].map((el) => ({
    el, dx: 0, dy: 0, vx: 0, vy: 0, sc: 1, tsc: 1, drag: null, alpha: null,
  }));
  if (!P.length) return;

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
  // ¿El puntero está sobre la guindilla? (se deshace el giro para mirar en la imagen)
  const solidAt = (p, e) => {
    if (!p.alpha) return true;
    const r = p.el.getBoundingClientRect();
    const w = p.el.offsetWidth, h = p.el.offsetHeight;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const m = new DOMMatrix(getComputedStyle(p.el).rotate === 'none' ? undefined : `rotate(${getComputedStyle(p.el).rotate})`);
    const inv = m.inverse();
    const q = inv.transformPoint(new DOMPoint(e.clientX - cx, e.clientY - cy));
    const u = q.x / w + 0.5, v = q.y / h + 0.5;
    if (u < 0 || v < 0 || u > 1 || v > 1) return false;
    const x = Math.floor(u * p.alpha.w), y = Math.floor(v * p.alpha.h);
    let best = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const xx = Math.min(p.alpha.w - 1, Math.max(0, x + i)), yy = Math.min(p.alpha.h - 1, Math.max(0, y + j));
      best = Math.max(best, p.alpha.d[(yy * p.alpha.w + xx) * 4 + 3]);
    }
    return best > 40;
  };

  P.forEach((p) => {
    p.el.addEventListener('dragstart', (e) => e.preventDefault());
    p.el.addEventListener('pointerdown', (e) => {
      if (!solidAt(p, e)) return;
      e.preventDefault();
      p.el.setPointerCapture(e.pointerId);
      p.drag = { id: e.pointerId, sx: e.clientX - p.dx, sy: e.clientY - p.dy };
      p.el.classList.add('is-dragging');
      p.tsc = 1.06;
      wake();
    });
    p.el.addEventListener('pointermove', (e) => {
      if (!p.drag || e.pointerId !== p.drag.id) {
        p.el.style.cursor = solidAt(p, e) ? '' : 'inherit';   // rayitas solo encima de la guindilla
        return;
      }
      p.dx = e.clientX - p.drag.sx;
      p.dy = e.clientY - p.drag.sy;
      p.vx = p.vy = 0;
      wake();
    });
    const end = (e) => {
      if (!p.drag || e.pointerId !== p.drag.id) return;
      p.drag = null;
      p.el.classList.remove('is-dragging');
      p.tsc = 1;
      wake();                              // vuelve a su sitio (muelle en step)
    };
    p.el.addEventListener('pointerup', end);
    p.el.addEventListener('pointercancel', end);
  });

  let raf = 0;
  function step() {
    raf = 0;
    let moving = false;
    P.forEach((p) => {
      if (!p.drag) {                       // muelle de vuelta con un pequeño rebote
        p.vx = (p.vx - p.dx * 0.09) * 0.8;
        p.vy = (p.vy - p.dy * 0.09) * 0.8;
        p.dx += p.vx; p.dy += p.vy;
        if (Math.abs(p.dx) + Math.abs(p.dy) + Math.abs(p.vx) + Math.abs(p.vy) < 0.1) { p.dx = p.dy = p.vx = p.vy = 0; }
        else moving = true;
      } else moving = true;
      p.sc += (p.tsc - p.sc) * 0.2;
      if (Math.abs(p.tsc - p.sc) > 0.002) moving = true;
      p.el.style.translate = `${p.dx.toFixed(1)}px ${p.dy.toFixed(1)}px`;
      p.el.style.scale = p.sc.toFixed(3);
    });
    if (moving) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(step); }
})();
