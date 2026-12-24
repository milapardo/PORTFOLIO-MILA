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
// Recorrido con el scroll + archivador de carpetas
//
//  Portada → índice (pantallas 1 y 2), con el scroll
//   · «Graduada en Marketing» sube hasta salir; el nombre se encoge hasta la
//     cabecera; los iconos suben; las carpetas entran una tras otra.
//
//  Carpetas (pantallas 3 a 9, en ordenador), solo con clic
//   · Clic en una pestaña: esa carpeta sube y se abre; las anteriores quedan
//     apiladas arriba y las siguientes esperan abajo.
//   · Dentro, el scroll pasa de la página 1 a la 2, y al llegar al final,
//     seguir bajando abre la carpeta siguiente sin tener que salir.
//   · Para cerrarla: la X que aparece al final de la información (abajo a la
//     derecha), subir con el scroll por encima de su primera página, volver a
//     hacer clic en su pestaña o la tecla Esc.
//
//  Todo el movimiento ligado al scroll va suavizado (sigue al scroll con inercia).
//  En móvil, tras el índice, los capítulos se leen uno debajo de otro.
// ---------------------------------------------------------
(() => {
  const scroller = document.querySelector('.scroller');
  const stage = document.querySelector('.hero');
  const nameEl = document.querySelector('.hero__name');
  const tag = document.querySelector('.hero__tag');
  const social = document.querySelector('.hero__social');
  const ghost = document.querySelector('.topbar-ghost');
  const closeBtn = document.querySelector('.folder-close');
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

  // ---- Medidas ----
  const INTRO = 3;            // pantallas de scroll de la portada al índice
  const NAME_END = 0.28, FOLDER_START = 0.26, FOLDER_STEP = 0.17, FOLDER_LEN = 0.24;
  const PAGE_LEN = 1.6;       // pantallas de scroll para pasar de una página a la siguiente
  const OPEN_MS = 1000;       // duración de abrir / cerrar una carpeta
  const SMOOTH = 5.5;         // inercia del scroll (más bajo = más suave)
  const CLOSE_UP = 0.08;      // cuánto hay que subir por encima de la carpeta para cerrarla (pantallas)
  // Tras cerrar subiendo, el impulso del scroll se queda en el índice en vez de
  // seguir hasta la portada: se frena mientras sigan llegando movimientos de rueda.
  const HOLD_AFTER = 450, HOLD_MAX = 3500;   // ms
  let holdUntil = 0, holdStart = 0, holdDir = 0;   // -1: tras cerrar subiendo · +1: tras pasar a la siguiente
  // Al final de una carpeta, seguir bajando abre la siguiente sin salir
  const NEXT_DOWN = 0.1;      // cuánto hay que bajar pasado el final (pantallas)
  const NEXT_ROOM = 0.35;     // recorrido extra que se deja al final para poder hacerlo

  const STACK = (j) => 0.043 + j * 0.056;            // pestañas apiladas arriba
  const DOCK = (j) => 0.915 - (N - 1 - j) * 0.04;    // pestañas esperando abajo
  const INDEX_BODY = [0.418, 0.504, 0.589, 0.675];   // cuerpo de cada carpeta en el índice
  let th = 0.054;

  const stIndex = () => folders.map((_, j) => ({ y: INDEX_BODY[j] - th, page: 0, co: 0 }));
  const stIntro = (p) => folders.map((_, j) => {
    const t = ease(clamp01((p - (FOLDER_START + j * FOLDER_STEP)) / FOLDER_LEN));
    return { y: lerp(1.1, INDEX_BODY[j] - th, t), page: 0, co: 0 };
  });
  // Carpeta k abierta; page = 0 → página 1, 1 → página 2 (con valores intermedios)
  const stOpen = (k, page) => folders.map((_, j) => {
    if (j < k) return { y: STACK(j), page: pagesOf[j] - 1, co: 0 };
    if (j > k) return { y: DOCK(j), page: 0, co: 0 };
    const full = clamp01(page);                       // la carpeta sube a pantalla completa al pasar de página
    return { y: lerp(STACK(j), -th - 0.02, ease(full)), page, co: 1 };
  });
  // Mezcla de dos estados; el contenido que entra aparece al final y el que sale se va enseguida
  const mix = (a, b, e) => a.map((fa, j) => ({
    y: lerp(fa.y, b[j].y, e),
    page: lerp(fa.page, b[j].page, e),
    co: lerp(fa.co, b[j].co, b[j].co > fa.co ? Math.pow(e, 3) : 1 - Math.pow(1 - e, 3)),
  }));

  let desktop = false, geo = null;
  let openK = -1;                      // carpeta abierta (-1 = ninguna)
  let tween = null;                    // { from, t0 } mientras se abre o se cierra
  let shown = null;                    // último estado dibujado
  let sSmooth = 0, sTarget = 0, lastT = 0, running = false;

  // ---- Modo ordenador / móvil ----
  const mq = window.matchMedia('(min-width: 821px) and (min-height: 520px)');
  function setHeight() {
    const extra = desktop && openK >= 0 ? (pagesOf[openK] - 1) * PAGE_LEN + (openK < N - 1 ? NEXT_ROOM : 0.15) : 0;
    scroller.style.height = `${(INTRO + extra + 1) * 100}vh`;
  }
  function setMode() {
    desktop = mq.matches;
    chapters.forEach((c, i) => {
      const box = desktop ? folders[i].querySelector('.folder__content') : chaptersBox;
      if (c.parentElement !== box) box.appendChild(c);
    });
    if (!desktop) openK = -1;
    setHeight();
    measure();
  }

  const offset = (el) => {
    let x = 0, y = 0;
    while (el && el !== stage) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x, y };
  };

  function measure() {
    const vh = stage.offsetHeight;
    const tabEl = folders[0] && folders[0].querySelector('.folder__label');
    th = tabEl ? tabEl.offsetHeight / vh : 0.054;
    const scale = parseFloat(getComputedStyle(ghost).fontSize) / parseFloat(getComputedStyle(nameEl).fontSize);
    const ghostY = offset(ghost).y, ghostH = ghost.offsetHeight;
    const moves = words.map((w, i) => {
      const a = offset(w), b = offset(targets[i]);
      return { dx: b.x - a.x, dy: b.y - a.y };
    });
    const tagUp = tag ? -(offset(tag).y + tag.offsetHeight + 40) : 0;
    const navDy = social ? (ghostY + ghostH / 2 - social.offsetHeight / 2) - social.offsetTop : 0;
    geo = { vh, scale, moves, tagUp, navDy };
    sTarget = sSmooth = readScroll();
    draw();
  }

  const readScroll = () => Math.max(0, -scroller.getBoundingClientRect().top / (geo ? geo.vh : innerHeight));

  // Estado al que deberían ir las carpetas ahora mismo
  function targetState(s) {
    if (openK < 0) return s < INTRO ? stIntro(s / INTRO) : stIndex();
    const page = pagesOf[openK] > 1 ? clamp01((s - INTRO) / PAGE_LEN) : 0;
    return stOpen(openK, page);
  }

  function draw() {
    if (!geo) return;
    const vh = geo.vh, s = sSmooth;
    // Con una carpeta abierta, la portada se queda en su estado final
    const p = openK >= 0 ? 1 : clamp01(s / INTRO);

    if (tag) tag.style.translate = `0 ${(geo.tagUp * clamp01(p / NAME_END)).toFixed(1)}px`;
    const a = ease(clamp01(p / NAME_END));
    const sc = 1 + (geo.scale - 1) * a;
    words.forEach((w, i) => {
      w.style.translate = `${(geo.moves[i].dx * a).toFixed(1)}px ${(geo.moves[i].dy * a).toFixed(1)}px`;
      w.style.scale = sc.toFixed(4);
    });
    nameEl.style.setProperty('--sa', (1 - a).toFixed(3));
    if (social) social.style.translate = `0 ${(geo.navDy * a).toFixed(1)}px`;

    // Carpetas
    let st = desktop ? targetState(s) : stIntro(p);
    if (tween) {
      const e = ease(clamp01((performance.now() - tween.t0) / OPEN_MS));
      st = mix(tween.from, st, e);
      if (e >= 1) tween = null;
    }
    shown = st;
    let dark = false;
    folders.forEach((f, i) => {
      const { y, page, co } = st[i];
      f.style.translate = `0 ${(y * vh).toFixed(1)}px`;
      const content = f.querySelector('.folder__content');
      if (content) {
        content.style.translate = `0 ${(-(y + page) * vh).toFixed(1)}px`;
        content.style.setProperty('--co', co.toFixed(3));
        content.style.visibility = co > 0.01 ? 'visible' : 'hidden';
      }
      f.classList.toggle('is-open', i === openK);
      if (co > 0.5 && page > 0.55 && f.dataset.dark === 'true') dark = true;
    });
    stage.classList.toggle('on-dark', dark);
    stage.classList.toggle('at-index', !desktop || (openK < 0 && !tween && s > INTRO - 0.3));
    stage.classList.toggle('has-open', openK >= 0);

    // Botón de cerrar: aparece al llegar al final de la carpeta
    if (closeBtn) {
      let show = false;
      if (desktop && openK >= 0 && !tween) {
        const page = pagesOf[openK] > 1 ? clamp01((s - INTRO) / PAGE_LEN) : 1;
        show = page > 0.97;
        const nextDock = openK < N - 1 ? DOCK(openK + 1) : 1;      // por encima de las pestañas de abajo
        closeBtn.style.bottom = `${((1 - nextDock) * vh + 18).toFixed(0)}px`;
        closeBtn.style.color = getComputedStyle(folders[openK]).getPropertyValue('--t');
      }
      closeBtn.classList.toggle('is-visible', show);
      closeBtn.tabIndex = show ? 0 : -1;
    }
  }

  // Bucle de animación: el dibujo persigue al scroll real con inercia
  function frame(t) {
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    sTarget = readScroll();
    // Con una carpeta abierta, seguir subiendo por encima de su primera página la cierra
    if (desktop && openK >= 0 && !tween && !holdUntil && sTarget < INTRO - CLOSE_UP) {
      closeFolder();
      holdDir = -1; holdStart = performance.now(); holdUntil = holdStart + HOLD_AFTER;
    }
    // Al final de la carpeta, seguir bajando abre la siguiente
    if (desktop && openK >= 0 && openK < N - 1 && !tween && !holdUntil &&
        sTarget > INTRO + (pagesOf[openK] - 1) * PAGE_LEN + NEXT_DOWN) {
      openFolder(openK + 1);
      holdDir = 1; holdStart = performance.now(); holdUntil = holdStart + HOLD_AFTER;
    }
    // Tras el cambio, el impulso de la rueda no arrastra más allá
    if (holdUntil && t < holdUntil) {
      if (holdDir < 0 && openK < 0 && sTarget < INTRO) { jumpTo(INTRO); sTarget = INTRO; }
      if (holdDir > 0 && sTarget > INTRO) { jumpTo(INTRO); sTarget = INTRO; }
    } else holdUntil = 0;
    sSmooth += (sTarget - sSmooth) * (1 - Math.exp(-SMOOTH * dt));
    if (Math.abs(sTarget - sSmooth) < 0.0004) sSmooth = sTarget;
    draw();
    if (sSmooth !== sTarget || tween || holdUntil) requestAnimationFrame(frame);
    else { running = false; lastT = 0; }
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }

  // ---- Abrir y cerrar carpetas ----
  function jumpTo(s) {   // coloca el scroll sin animación (el dibujo lo sigue por la transición)
    window.scrollTo({ top: scroller.offsetTop + s * geo.vh, behavior: 'instant' });
    sSmooth = sTarget = s;
  }
  function openFolder(k) {
    if (!desktop || k === openK) return;
    tween = { from: shown || stIndex(), t0: performance.now() };
    openK = k;
    setHeight();
    jumpTo(INTRO);
    wake();
  }
  function closeFolder() {
    if (openK < 0) return;
    tween = { from: shown, t0: performance.now() };
    openK = -1;
    setHeight();
    jumpTo(INTRO);
    if (closeBtn) closeBtn.blur();
    wake();
  }

  folders.forEach((f, i) => {
    const go = (e) => {
      if (!desktop) return;                // en móvil el enlace baja al capítulo
      e.preventDefault();
      if (i === openK) closeFolder();      // clic en la pestaña de la carpeta abierta: se cierra
      else openFolder(i);
    };
    f.querySelector('.folder__label').addEventListener('click', go);
    f.querySelector('.folder__body').addEventListener('click', go);
  });
  if (closeBtn) closeBtn.addEventListener('click', closeFolder);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeFolder(); });

  document.querySelectorAll('.hero__line').forEach((l) => {
    l.addEventListener('animationend', () => l.classList.add('is-in'));
  });

  window.addEventListener('scroll', wake, { passive: true });
  // mientras siga llegando impulso de la rueda tras cerrar, se alarga el freno (con un máximo)
  window.addEventListener('wheel', (e) => {
    if (holdUntil && e.deltaY * holdDir > 0) holdUntil = Math.min(holdStart + HOLD_MAX, performance.now() + HOLD_AFTER);
  }, { passive: true });
  mq.addEventListener('change', setMode);

  window.scrollFx = { measure, atCover: () => sSmooth < 0.15 && openK < 0 };
  setMode();
})();

// ---------------------------------------------------------
// About me · SOFT SKILLS
//  · El título se divide en letras que se apartan del puntero y se inclinan,
//    como los puntos magnéticos del fondo, y vuelven a su sitio con un rebote.
//  · Cada habilidad va dentro de un <span> para el cambio a cursiva al pasar el puntero.
// ---------------------------------------------------------
(() => {
  const skills = document.querySelector('.about__skills');
  if (!skills) return;
  const h = skills.querySelector('h3');
  const text = h.textContent;
  h.setAttribute('aria-label', text);
  h.textContent = '';
  const letters = [...text].map((c) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = c === ' ' ? '\u00A0' : c;
    h.appendChild(s);
    return { el: s, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 };
  });
  skills.querySelectorAll('li').forEach((li) => { li.innerHTML = `<span>${li.textContent}</span>`; });

  const ptr = { x: -1e4, y: -1e4 };
  let raf = 0, centers = null;
  window.addEventListener('pointermove', (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY;
    const r = h.getBoundingClientRect();
    const pad = r.height * 2.5;
    if (r.width && e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad) wake();
  }, { passive: true });

  function step() {
    raf = 0;
    const size = parseFloat(getComputedStyle(h).fontSize) || 40;
    const R = size * 1.6;            // alcance del imán
    const PUSH = size * 0.32;        // cuánto se apartan como máximo
    const TILT = 16;                 // grados de inclinación como máximo
    let moving = false;
    letters.forEach((l) => {
      // centro de la letra sin su desplazamiento actual
      const b = l.el.getBoundingClientRect();
      const cx = b.left + b.width / 2 - l.x, cy = b.top + b.height / 2 - l.y;
      const dx = cx - ptr.x, dy = cy - ptr.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = Math.exp(-(d * d) / (R * R));
      const tx = (dx / d) * PUSH * f, ty = (dy / d) * PUSH * f * 0.8;
      const tr = Math.max(-1, Math.min(1, dx / R)) * TILT * f;
      // muelle con un poco de rebote
      l.vx = (l.vx + (tx - l.x) * 0.16) * 0.72;
      l.vy = (l.vy + (ty - l.y) * 0.16) * 0.72;
      l.vr = (l.vr + (tr - l.r) * 0.16) * 0.72;
      l.x += l.vx; l.y += l.vy; l.r += l.vr;
      l.el.style.translate = `${l.x.toFixed(2)}px ${l.y.toFixed(2)}px`;
      l.el.style.rotate = `${l.r.toFixed(2)}deg`;
      if (Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.vr) > 0.02 || Math.abs(tx - l.x) + Math.abs(ty - l.y) + Math.abs(tr - l.r) > 0.05) moving = true;
    });
    if (moving) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(step); }
})();
