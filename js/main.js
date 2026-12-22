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

  // Las posiciones de la transición de scroll dependen del tamaño del nombre
  if (window.scrollFx) window.scrollFx.measure();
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
    if (e.target.closest('a, button')) return;                // los iconos y pestañas funcionan con normalidad
    // En la portada vale cualquier clic; más abajo, solo un clic en el propio nombre
    const onCover = !window.scrollFx || window.scrollFx.atCover();
    if (onCover || e.target.closest('.hero__name')) type();
  });
})();


// ---------------------------------------------------------
// Recorrido con el scroll (todo ocurre en un escenario fijo)
//
//  Portada → índice (pantallas 1 y 2)
//   · «Graduada en Marketing» sube al ritmo del scroll hasta salir.
//   · El nombre se encoge hasta la cabecera y los iconos suben arriba a la derecha.
//   · Las carpetas entran desde abajo, una tras otra.
//
//  Archivador (pantallas 3 a 9, solo en ordenador)
//   · Al seguir bajando, cada carpeta sube y se abre; las ya vistas quedan
//     apiladas arriba como pestañas y las que faltan esperan abajo.
//   · Las carpetas con dos páginas pasan a la segunda tapando toda la pantalla.
//   · Clic en una pestaña: el scroll viaja hasta esa carpeta.
//  En móvil, tras el índice, los capítulos se leen uno debajo de otro.
// ---------------------------------------------------------
(() => {
  const scroller = document.querySelector('.scroller');
  const stage = document.querySelector('.hero');
  const nameEl = document.querySelector('.hero__name');
  const tag = document.querySelector('.hero__tag');
  const social = document.querySelector('.hero__social');
  const ghost = document.querySelector('.topbar-ghost');
  if (!scroller || !stage || !nameEl || !ghost) return;

  const words = [document.querySelector('.hero__line--italic'), ...document.querySelectorAll('.hero__name .word')];
  const targets = [...ghost.querySelectorAll('.g-word')];
  const folders = [...document.querySelectorAll('.folder')];
  const chapters = [...document.querySelectorAll('.chapter')];
  const chaptersBox = document.querySelector('.chapters');
  const pagesOf = chapters.map((c) => c.querySelectorAll('.page').length);
  const N = folders.length;

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---- Medidas (en "pantallas" de scroll) ----
  const INTRO = 3;                       // portada → índice
  const NAME_END = 0.28, FOLDER_START = 0.26, FOLDER_STEP = 0.17, FOLDER_LEN = 0.24;   // dentro de INTRO
  const MOVE = 1.15, HOLD = 0.7;         // duración de cada cambio y pausa para leer

  // Posiciones de la parte de arriba de cada pestaña (fracción del alto de pantalla)
  const STACK = (j) => 0.043 + j * 0.056;            // apiladas arriba
  const DOCK = (j) => 0.915 - (N - 1 - j) * 0.04;   // esperando abajo
  const INDEX_BODY = [0.418, 0.504, 0.589, 0.675];   // cuerpo de cada carpeta en el índice (pantalla 2)
  let th = 0.054;                                    // alto de la pestaña / alto de pantalla

  // Estados del archivador: para cada carpeta, posición (y), página visible y opacidad del contenido
  const stIndex = () => folders.map((_, j) => ({ y: INDEX_BODY[j] - th, page: 0, co: 0 }));
  const stOpen = (k, page) => folders.map((_, j) => {
    if (j < k) return { y: STACK(j), page: pagesOf[j] - 1, co: 0 };
    if (j > k) return { y: DOCK(j), page: 0, co: 0 };
    return { y: page ? -th - 0.02 : STACK(j), page, co: 1 };
  });

  // Línea de tiempo: [posición de scroll, estado]
  let timeline = [], desktop = false, total = INTRO, geo = null;
  function buildTimeline() {
    timeline = [];
    let t = INTRO;
    timeline.push([t, stIndex()]); t += HOLD * 0.7;
    timeline.push([t, stIndex()]);
    folders.forEach((_, k) => {
      for (let pg = 0; pg < pagesOf[k]; pg++) {
        t += MOVE; timeline.push([t, stOpen(k, pg)]);
        if (pg === 0) folders[k].dataset.scrollAt = t;   // a dónde viaja el clic en la pestaña
        t += HOLD; timeline.push([t, stOpen(k, pg)]);
      }
    });
    total = t;
  }

  function stateAt(s) {
    if (s <= timeline[0][0]) return timeline[0][1];
    for (let i = 1; i < timeline.length; i++) {
      const [t1, b] = timeline[i];
      if (s <= t1) {
        const [t0, a] = timeline[i - 1];
        const e = ease(clamp01((s - t0) / Math.max(1e-6, t1 - t0)));
        return a.map((fa, j) => ({ y: lerp(fa.y, b[j].y, e), page: lerp(fa.page, b[j].page, e), co: lerp(fa.co, b[j].co, e) }));
      }
    }
    return timeline[timeline.length - 1][1];
  }

  // ---- Modo ordenador / móvil ----
  const mq = window.matchMedia('(min-width: 821px) and (min-height: 520px)');
  function setMode() {
    desktop = mq.matches;
    chapters.forEach((c, i) => {
      const box = desktop ? folders[i].querySelector('.folder__content') : chaptersBox;
      if (c.parentElement !== box) box.appendChild(c);
    });
    buildTimeline();
    scroller.style.height = `${((desktop ? total : INTRO) + 1) * 100}vh`;
    measure();
  }

  // Posición de un elemento dentro del escenario, sin contar transformaciones
  const offset = (el) => {
    let x = 0, y = 0;
    while (el && el !== stage) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x, y };
  };

  function measure() {
    const vh = stage.offsetHeight;
    const tabEl = folders[0] && folders[0].querySelector('.folder__label');
    th = tabEl ? tabEl.offsetHeight / vh : 0.054;
    buildTimeline();
    const scale = parseFloat(getComputedStyle(ghost).fontSize) / parseFloat(getComputedStyle(nameEl).fontSize);
    const ghostY = offset(ghost).y, ghostH = ghost.offsetHeight;
    const moves = words.map((w, i) => {
      const a = offset(w), b = offset(targets[i]);
      return { dx: b.x - a.x, dy: b.y - a.y };
    });
    const tagUp = tag ? -(offset(tag).y + tag.offsetHeight + 40) : 0;
    let navDy = 0;
    if (social) navDy = (ghostY + ghostH / 2 - social.offsetHeight / 2) - social.offsetTop;
    geo = { vh, scale, moves, tagUp, navDy };
    update();
  }

  let lastS = 0;
  function update() {
    if (!geo) return;
    const vh = geo.vh;
    const s = Math.max(0, -scroller.getBoundingClientRect().top / vh);   // pantallas recorridas
    lastS = s;
    const p = clamp01(s / INTRO);

    // 1. Texto vertical
    if (tag) tag.style.translate = `0 ${(geo.tagUp * clamp01(p / NAME_END)).toFixed(1)}px`;

    // 2. Nombre e iconos
    const a = ease(clamp01(p / NAME_END));
    const sc = 1 + (geo.scale - 1) * a;
    words.forEach((w, i) => {
      w.style.translate = `${(geo.moves[i].dx * a).toFixed(1)}px ${(geo.moves[i].dy * a).toFixed(1)}px`;
      w.style.scale = sc.toFixed(4);
    });
    nameEl.style.setProperty('--sa', (1 - a).toFixed(3));
    if (social) social.style.translate = `0 ${(geo.navDy * a).toFixed(1)}px`;

    // 3. Carpetas
    const st = desktop && s > INTRO ? stateAt(s) : null;
    const idx = stIndex();
    let openK = -1, darkHead = false;
    folders.forEach((f, i) => {
      let y, page = 0, co = 0;
      if (st) { ({ y, page, co } = st[i]); }
      else {   // entrada desde abajo, una tras otra
        const t = ease(clamp01((p - (FOLDER_START + i * FOLDER_STEP)) / FOLDER_LEN));
        y = lerp(1.1, idx[i].y, t);
      }
      f.style.translate = `0 ${(y * vh).toFixed(1)}px`;
      const content = f.querySelector('.folder__content');
      if (content) {
        content.style.translate = `0 ${(-(y + page) * vh).toFixed(1)}px`;
        content.style.setProperty('--co', co.toFixed(3));
        content.style.visibility = co > 0.01 ? 'visible' : 'hidden';
      }
      f.classList.toggle('is-open', co > 0.6);
      if (co > 0.6) openK = i;
      // cabecera clara sobre la segunda página granate (StreetXO)
      if (co > 0.5 && page > 0.55 && f.dataset.dark === 'true') darkHead = true;
    });
    stage.classList.toggle('on-dark', darkHead);
    stage.classList.toggle('at-index', !desktop || (s > INTRO - 0.4 && s < INTRO + HOLD));
  }

  // Clic en una pestaña: viaja hasta esa carpeta (en ordenador)
  folders.forEach((f) => {
    const go = (e) => {
      if (!desktop) return;                    // en móvil el enlace baja al capítulo
      e.preventDefault();
      const top = scroller.offsetTop + parseFloat(f.dataset.scrollAt) * geo.vh + 2;
      window.scrollTo({ top, behavior: 'smooth' });
    };
    f.querySelector('.folder__label').addEventListener('click', go);
    f.querySelector('.folder__body').addEventListener('click', go);
  });

  // Al acabar la animación de entrada se quita, para que no recorte el nombre al moverse
  document.querySelectorAll('.hero__line').forEach((l) => {
    l.addEventListener('animationend', () => l.classList.add('is-in'));
  });

  let queued = false;
  window.addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); }
  }, { passive: true });
  mq.addEventListener('change', setMode);

  window.scrollFx = { measure, atCover: () => lastS < 0.15 };
  setMode();
})();
