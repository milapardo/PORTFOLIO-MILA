// Portfolio · Milagros Pardo Ravena

document.documentElement.classList.add('js');

// Ajusta el tamaño del nombre para que la línea más larga ocupe el ancho del diseño
// (≈ 77 % de la pantalla en escritorio), sin pasarse de alto.
// En móvil el apellido se parte en dos líneas para que el nombre se vea grande.
const name = document.querySelector('.hero__name');
const lines = document.querySelectorAll('.hero__line');
function fitName() {
  if (!name || !lines.length) return;
  const vw = window.innerWidth, vh = window.innerHeight;
  const targetW = vw * (vw <= 600 ? 0.8 : 0.77);
  name.style.fontSize = '100px';
  const w = Math.max(...[...lines].map(l => l.getBoundingClientRect().width));
  const byWidth = (100 * targetW) / w;
  const byHeight = vh * (vw <= 600 ? 0.2 : 0.28); // límite de alto por línea
  name.style.fontSize = `${Math.min(byWidth, byHeight).toFixed(1)}px`;

  // El texto vertical mide lo mismo que el bloque del nombre
  const tag = document.querySelector('.hero__tag');
  if (tag) {
    tag.style.fontSize = '20px';
    const tagLen = tag.scrollHeight;
    const nameH = name.getBoundingClientRect().height;
    tag.style.fontSize = `${((20 * nameH * 0.96) / tagLen).toFixed(2)}px`;
  }
}
fitName();
window.addEventListener('resize', fitName);

// Arranca la animación de entrada cuando las fuentes están listas
const start = () => { fitName(); document.body.classList.add('is-ready'); };
if (document.fonts && document.fonts.ready) {
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(start);
} else {
  window.addEventListener('load', start);
}

// ---------------------------------------------------------
// Trama de puntos magnética
// Los puntos cercanos al puntero se ven atraídos hacia él y,
// cuando el puntero se aleja, vuelven a su sitio con un pequeño rebote.
// ---------------------------------------------------------
const canvas = document.querySelector('.hero__dots');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (canvas) {
  const ctx = canvas.getContext('2d');
  const SPACING = 11;     // distancia entre puntos (px)
  const DOT = 1.3;        // radio del punto en reposo (px)
  const GROW = 1;       // cuánto crece un punto junto al puntero (px)
  const RADIUS = 150;     // alcance del imán (px)
  const PULL = 0.4;      // fuerza del imán (0–1)
  const STIFF = 0.12;     // rigidez del muelle que los devuelve
  const DAMP = 0.8;       // amortiguación (menos = más rebote)
  const NEAR = 'rgba(126,20,36,.4)'; // color de los puntos atraídos
  const COLOR = getComputedStyle(document.documentElement).getPropertyValue('--dot').trim() || 'rgba(126,20,36,.13)';

  let W = 0, H = 0, dpr = 1;
  let px, py, ox, oy, vx, vy, n = 0;               // posiciones, desplazamientos y velocidades
  const pointer = { x: -9999, y: -9999, active: false };
  let running = false;

  function build() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width; H = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = Math.ceil(W / SPACING) + 1, rows = Math.ceil(H / SPACING) + 1;
    n = cols * rows;
    px = new Float32Array(n); py = new Float32Array(n);
    ox = new Float32Array(n); oy = new Float32Array(n);
    vx = new Float32Array(n); vy = new Float32Array(n);
    let i = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      px[i] = c * SPACING + SPACING / 2;
      py[i] = r * SPACING + SPACING / 2;
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // Puntos en reposo
    ctx.fillStyle = COLOR;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (Math.abs(ox[i]) + Math.abs(oy[i]) > 0.6) continue;
      const x = px[i] + ox[i], y = py[i] + oy[i];
      ctx.moveTo(x + DOT, y);
      ctx.arc(x, y, DOT, 0, Math.PI * 2);
    }
    ctx.fill();
    // Puntos atraídos: más grandes y más oscuros cuanto más se han movido
    ctx.fillStyle = NEAR;
    for (let i = 0; i < n; i++) {
      const m = Math.abs(ox[i]) + Math.abs(oy[i]);
      if (m <= 0.6) continue;
      const t = Math.min(m / 30, 1);
      const x = px[i] + ox[i], y = py[i] + oy[i];
      ctx.globalAlpha = 0.25 + 0.75 * t;
      ctx.beginPath();
      ctx.arc(x, y, DOT + GROW * t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function step() {
    let moving = false;
    const R2 = RADIUS * RADIUS;
    for (let i = 0; i < n; i++) {
      let tx = 0, ty = 0;                           // desplazamiento objetivo
      if (pointer.active) {
        const dx = pointer.x - px[i], dy = pointer.y - py[i];
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const f = 1 - Math.sqrt(d2) / RADIUS;     // 1 en el centro, 0 en el borde
          const k = PULL * f * f;                   // caída suave
          tx = dx * k; ty = dy * k;
        }
      }
      vx[i] = (vx[i] + (tx - ox[i]) * STIFF) * DAMP;
      vy[i] = (vy[i] + (ty - oy[i]) * STIFF) * DAMP;
      ox[i] += vx[i]; oy[i] += vy[i];
      if (!moving && (Math.abs(vx[i]) > 0.02 || Math.abs(vy[i]) > 0.02 ||
          Math.abs(ox[i] - tx) > 0.05 || Math.abs(oy[i] - ty) > 0.05)) moving = true;
    }
    draw();
    if (moving || pointer.active) requestAnimationFrame(step);
    else running = false;
  }

  function wake() {
    if (!running) { running = true; requestAnimationFrame(step); }
  }

  const hero = canvas.parentElement;
  hero.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    pointer.active = true; wake();
  });
  hero.addEventListener('pointerleave', () => { pointer.active = false; wake(); });
  hero.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { pointer.active = false; wake(); } });

  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 120); });
  build();
}

// ---------------------------------------------------------
// «Milagros» se escribe como a máquina cada vez que se hace clic
// Las letras se ocultan sin dejar de ocupar su sitio (así nada se mueve)
// y van apareciendo una a una detrás de un cursor que parpadea al final.
// ---------------------------------------------------------
(() => {
  const word = document.querySelector('.hero__line--italic');
  if (!word) return;

  const text = word.textContent.trim();
  word.setAttribute('aria-label', text);
  word.textContent = '';
  const chars = [...text].map((c) => {
    const s = document.createElement('span');
    s.className = 'type-char';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = c;
    word.appendChild(s);
    return s;
  });
  const caret = document.createElement('span');
  caret.className = 'type-caret';
  caret.setAttribute('aria-hidden', 'true');

  let timer = null, hideTimer = null;

  function type() {
    clearTimeout(timer); clearTimeout(hideTimer);
    chars.forEach((c) => c.classList.add('is-hidden'));
    word.insertBefore(caret, chars[0]);
    caret.classList.remove('is-done');
    caret.classList.add('is-typing');
    let i = 0;
    const next = () => {
      chars[i].classList.remove('is-hidden');
      chars[i].after(caret);
      i++;
      if (i < chars.length) {
        timer = setTimeout(next, 70 + Math.random() * 90);   // ritmo irregular, como al teclear
      } else {
        caret.classList.remove('is-typing');                  // al terminar, parpadea un rato y se va
        hideTimer = setTimeout(() => caret.classList.add('is-done'), 2200);
      }
    };
    timer = setTimeout(next, 350);                            // pequeña pausa antes de empezar
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;                // los iconos funcionan con normalidad
    type();
  });
})();
