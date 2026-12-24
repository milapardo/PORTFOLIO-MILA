// ---------------------------------------------------------
// Efectos comunes a todas las carpetas
//  1. Cifras que cuentan desde cero al llegar a ellas (se repite cada vez que
//     se abre la carpeta). Los años cuentan desde 1900.
//  2. Títulos imantados: las letras se apartan del puntero y se inclinan, como
//     los puntos del fondo, y vuelven a su sitio con un pequeño rebote.
// ---------------------------------------------------------
(() => {
  // ============ 1. Cifras ============
  const groups = [...document.querySelectorAll('.chapter .stats')].map((stats) => ({
    stats,
    start: 0,
    wasOn: false,
    nums: [...stats.querySelectorAll('strong')].map((el) => {
      const txt = el.textContent.trim();
      const m = txt.match(/^([^\d]*)([\d.]+)(.*)$/);           // «+10.000 €» → «+», 10000, « €»
      const target = m ? parseInt(m[2].replace(/\./g, ''), 10) : 0;
      const year = m && !m[2].includes('.') && target >= 1800 && target <= 2100;
      el.style.display = 'inline-block';
      return { el, txt, pre: m ? m[1] : '', post: m ? m[3] : '', target, from: year ? 1900 : 0, year, done: true };
    }).filter((n) => n.target > 0),
  }));
  const fmt = (n, year) => year ? String(n) : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // 330.000

  // ¿La carpeta de este grupo está abierta (ordenador) o a la vista (móvil)?
  const isOn = (g) => {
    const folder = g.stats.closest('.folder');
    if (folder) return folder.classList.contains('is-open');
    return true;
  };
  const inView = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.top < innerHeight * 0.85 && r.bottom > innerHeight * 0.05;
  };

  let raf = 0;
  function frame(t) {
    raf = 0;
    let busy = false;
    groups.forEach((g) => {
      const on = isOn(g);
      if (on && !g.wasOn) {                      // se acaba de abrir: preparar desde cero
        g.nums.forEach((n) => {
          n.el.style.minWidth = ''; n.el.textContent = n.txt;
          n.el.style.minWidth = `${n.el.offsetWidth}px`;       // ancho fijo: el texto de al lado no se mueve
          n.el.textContent = n.pre + fmt(n.from, n.year) + n.post; n.done = false;
        });
        g.start = 0;
      }
      if (!on && g.wasOn) g.nums.forEach((n) => { n.el.textContent = n.txt; n.done = true; });
      g.wasOn = on;
      if (!on || g.nums.every((n) => n.done)) return;
      busy = true;
      if (!g.start && inView(g.stats)) g.start = t;
      if (!g.start) return;
      const p = Math.min(1, (t - g.start) / 1600);
      const e = 1 - Math.pow(1 - p, 3);
      g.nums.forEach((n, i) => {
        const q = Math.min(1, Math.max(0, e * 1.15 - i * 0.05));
        n.el.textContent = n.pre + fmt(Math.round(n.from + (n.target - n.from) * q), n.year) + n.post;
        if (p >= 1) { n.el.textContent = n.txt; n.done = true; }
      });
    });
    if (busy) raf = requestAnimationFrame(frame);
    else setTimeout(() => { if (!raf) raf = requestAnimationFrame(frame); }, 400);
  }
  if (groups.length) raf = requestAnimationFrame(frame);

  // ============ 2. Títulos imantados ============
  const SEL = '.about__skills h3, .tj1__title, .tj2__title, .sx1__title, .sx2__title, .dyc1__title, .dyc2__title';
  const titles = [...document.querySelectorAll(SEL)].map((h) => {
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    h.classList.add('mag');
    const letters = [];
    // Divide el texto en palabras (que no se parten) y letras, respetando <br> y <i>
    const split = (node) => {
      [...node.childNodes].forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span');
            w.className = 'mag-word';
            w.setAttribute('aria-hidden', 'true');
            [...part].forEach((c) => {
              const s = document.createElement('span');
              s.className = 'ch';
              s.textContent = c;
              w.appendChild(s);
              letters.push({ el: s, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 });
            });
            frag.appendChild(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') split(ch);
      });
    };
    split(h);
    return { h, letters, raf: 0 };
  });

  const ptr = { x: -1e4, y: -1e4 };
  window.addEventListener('pointermove', (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY;
    titles.forEach((t) => {
      const r = t.h.getBoundingClientRect();
      if (!r.width) return;
      const pad = Math.min(r.height, 160) * 1.5;
      if (e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad) wakeT(t);
    });
  }, { passive: true });

  function stepT(t) {
    t.raf = 0;
    const size = parseFloat(getComputedStyle(t.h).fontSize) || 40;
    const R = Math.min(size * 1.5, 200);       // alcance del imán
    const PUSH = Math.min(size * 0.3, 26);     // cuánto se apartan como máximo (px)
    const TILT = 14;                           // grados de inclinación como máximo
    let moving = false;
    t.letters.forEach((l) => {
      const b = l.el.getBoundingClientRect();
      const cx = b.left + b.width / 2 - l.x, cy = b.top + b.height / 2 - l.y;
      const dx = cx - ptr.x, dy = cy - ptr.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = Math.exp(-(d * d) / (R * R));
      const tx = (dx / d) * PUSH * f, ty = (dy / d) * PUSH * f * 0.8;
      const tr = Math.max(-1, Math.min(1, dx / R)) * TILT * f;
      l.vx = (l.vx + (tx - l.x) * 0.16) * 0.72;
      l.vy = (l.vy + (ty - l.y) * 0.16) * 0.72;
      l.vr = (l.vr + (tr - l.r) * 0.16) * 0.72;
      l.x += l.vx; l.y += l.vy; l.r += l.vr;
      l.el.style.translate = `${l.x.toFixed(2)}px ${l.y.toFixed(2)}px`;
      l.el.style.rotate = `${l.r.toFixed(2)}deg`;
      if (Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.vr) > 0.02 || Math.abs(tx - l.x) + Math.abs(ty - l.y) + Math.abs(tr - l.r) > 0.05) moving = true;
    });
    if (moving) wakeT(t);
  }
  function wakeT(t) { if (!t.raf) t.raf = requestAnimationFrame(() => stepT(t)); }
})();
