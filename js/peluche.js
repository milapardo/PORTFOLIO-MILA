// ---------------------------------------------------------
// Pinza de peluche (About me)
// Adaptación del efecto «Plush Tile» de Originkit a la forma de la pinza:
// cada pelo es una hebra dibujada con WebGL2 que nace sobre la pinza, toma su
// color del dibujo y se peina hacia fuera y hacia abajo. Las hebras del borde
// sobresalen y dan el halo esponjoso.
//  · Al pasar el puntero, el pelo se aparta como si pasaras un dedo.
//  · La pinza se inclina un poco hacia el puntero.
//  · Una brisa con rachas suaves mueve el pelo aunque no la toques.
// Sin WebGL2 se queda la imagen normal de la pinza.
// ---------------------------------------------------------
(() => {
  const wrap = document.querySelector('.about__clip');
  if (!wrap) return;
  const img = wrap.querySelector('img');
  const canvas = wrap.querySelector('.plush');
  const gl = canvas && canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;

  const MARGIN = 0.14;          // el canvas sobresale un 14 % por cada lado (halo)
  const DENSITY = 0.6;          // hebras por píxel CSS de pinza
  const SEG = 5;                // tramos por hebra

  const VERT = `#version 300 es
  precision highp float;
  layout(location=0) in vec4 aA;   // raíz xy, dirección xy
  layout(location=1) in vec4 aB;   // largo, fase, grosor, borde
  layout(location=2) in vec4 aC;   // color rgb, elevación
  uniform vec2 uRes;               // tamaño del canvas en px
  uniform vec4 uBrush;             // xy, radio, fuerza
  uniform float uTime, uBreeze, uGrow;
  out vec4 vCol; out float vDist; out float vHalf;
  const int SEG = ${SEG};
  void main() {
    int seg = gl_VertexID >> 1;
    float side = (gl_VertexID & 1) == 0 ? -1.0 : 1.0;
    float s = float(seg) / float(SEG);
    vec2 R = aA.xy, D = aA.zw;
    float L = aB.x * uGrow, ph = aB.y, rim = aB.w, lift = aC.w;
    // dedo: las hebras cerca del puntero se apartan y se tumban
    vec2 dv = R - uBrush.xy;
    float dd = dot(dv, dv);
    float fb = uBrush.w * exp(-dd / (uBrush.z * uBrush.z));
    vec2 away = dv * inversesqrt(dd + 1e-3);
    // las hebras «levantadas» se ven más cortas (apuntan hacia ti)
    float vis = mix(1.0, 0.45, lift * (1.0 - min(fb, 1.0)));
    vec2 d0 = normalize(D + away * fb * 1.6);
    vec2 bend = vec2(0.0, 0.35) + away * fb * 1.8
              // brisa: ondas que recorren la pinza (casi igual en hebras vecinas) + un poco de temblor propio
              + (vec2(sin(uTime * 1.6 + R.x * 0.035 + R.y * 0.02 + ph * 0.3),
                      cos(uTime * 1.15 + R.y * 0.03 - R.x * 0.015 + ph * 0.3)) * 0.85
                 + vec2(sin(uTime * 3.1 + ph), cos(uTime * 2.7 - ph)) * 0.15) * uBreeze;
    vec2 perpD = vec2(-d0.y, d0.x);
    float curl = sin(ph + s * 4.0) * 0.12 * s;
    vec2 P = R + L * vis * (d0 * s + bend * 0.5 * s * s + perpD * curl);
    vec2 T = normalize(d0 + bend * s + perpD * 0.3 * cos(ph + s * 4.0));
    vec2 n = vec2(-T.y, T.x);
    float w = aB.z * (1.0 - 0.55 * s);
    float cov = min(w, 1.0);
    w = max(w, 1.0);
    float hw = 0.5 * w + 0.6;
    vDist = side * hw; vHalf = 0.5 * w;
    vec2 px = P + n * side * hw;
    gl_Position = vec4(px / uRes * 2.0 - 1.0, 0.0, 1.0);
    gl_Position.y = -gl_Position.y;
    // luz: raíz en sombra, puntas iluminadas, brillo de la hebra según su dirección
    vec2 Ld = normalize(vec2(-0.35, -1.0));
    float t = dot(T, Ld);
    float sheen = pow(max(1.0 - t * t, 0.0), 10.0) * 0.32 * smoothstep(0.2, 0.9, s);
    float shade = mix(0.42, 1.08, smoothstep(0.0, 1.0, s)) * mix(1.0, 1.12, rim * s);
    vec3 col = aC.rgb * shade + vec3(1.0, 0.86, 0.82) * sheen;
    float a = cov * (1.0 - 0.35 * smoothstep(0.6, 1.0, s));
    vCol = vec4(col * a, a);
  }`;
  const FRAG = `#version 300 es
  precision highp float;
  in vec4 vCol; in float vDist; in float vHalf;
  out vec4 o;
  void main() {
    float cov = clamp(vHalf + 0.5 - abs(vDist), 0.0, 1.0);
    o = vCol * cov;
  }`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return null; }
    return sh;
  }
  const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return; }
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uBrush = U('uBrush'), uTime = U('uTime'), uBreeze = U('uBreeze'), uGrow = U('uGrow');
  const vao = gl.createVertexArray();
  const buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }

  // Mapa del dibujo de la pinza (color + opacidad), a resolución pequeña
  const MAP = 96;
  let map = null;
  function readMap() {
    const c = document.createElement('canvas');
    c.width = c.height = MAP;
    const x = c.getContext('2d', { willReadFrequently: true });
    const k = Math.min(MAP / img.naturalWidth, MAP / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    x.drawImage(img, (MAP - w) / 2, (MAP - h) / 2, w, h);
    try { map = { d: x.getImageData(0, 0, MAP, MAP).data, ox: (MAP - w) / 2 / MAP, oy: (MAP - h) / 2 / MAP, sx: w / MAP, sy: h / MAP }; }
    catch (e) { map = null; }   // imagen sin permiso de lectura: se queda la pinza normal
  }
  // u, v en el dibujo (0..1) → valores del mapa
  const at = (u, v, ch) => {
    const x = Math.min(MAP - 1, Math.max(0, Math.floor((map.ox + u * map.sx) * MAP)));
    const y = Math.min(MAP - 1, Math.max(0, Math.floor((map.oy + v * map.sy) * MAP)));
    return map.d[(y * MAP + x) * 4 + ch] / 255;
  };

  let count = 0, W = 0, H = 0, dpr = 1, cw = 0, ch = 0;
  function build() {
    if (!map) return;
    const r = wrap.getBoundingClientRect();
    cw = wrap.offsetWidth; ch = wrap.offsetHeight;      // tamaño sin giros
    if (cw < 4 || ch < 4) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(cw * (1 + 2 * MARGIN) * dpr);
    H = Math.round(ch * (1 + 2 * MARGIN) * dpr);
    canvas.width = W; canvas.height = H;
    const area = cw * ch * 0.45;                         // la pinza ocupa ~45 % de su caja
    const target = Math.min(30000, Math.round(area * DENSITY));
    const data = [];
    const L = Math.max(5, cw * 0.075) * dpr;             // largo del pelo
    const ox = cw * MARGIN * dpr, oy = ch * MARGIN * dpr;
    const eps = 1.5 / MAP;
    let k = 0;
    for (let tries = 0; data.length / 12 < target && tries < target * 6; tries++, k++) {
      // secuencia R2: reparto uniforme sin grumos
      const u = (0.5 + k * 0.7548776662466927) % 1, v = (0.5 + k * 0.5698402909980532) % 1;
      const al = at(u, v, 3);
      if (al < 0.5) continue;
      // borde: gradiente de opacidad → las hebras del borde salen hacia fuera
      const gx = at(u + eps, v, 3) - at(u - eps, v, 3);
      const gy = at(u, v + eps, 3) - at(u, v - eps, 3);
      const g = Math.hypot(gx, gy);
      const rim = Math.min(1, g * 1.6);
      const h1 = Math.sin(k * 12.9898) * 43758.5453 % 1, h2 = Math.sin(k * 78.233) * 12345.678 % 1;
      // peinado: hacia fuera desde el centro y un poco hacia abajo
      let dx = (u - 0.5) * 0.8, dy = (v - 0.45) * 0.8 + 0.55;
      if (g > 0.05) { dx = dx * (1 - rim) - (gx / g) * rim * 1.2; dy = dy * (1 - rim) - (gy / g) * rim * 1.2; }
      const fan = h1 * 0.9;
      const c = Math.cos(fan), s = Math.sin(fan);
      const ddx = dx * c - dy * s, ddy = dx * s + dy * c;
      const dl = Math.hypot(ddx, ddy) || 1;
      const jit = 0.85 + 0.3 * Math.abs(h2);
      data.push(
        ox + u * cw * dpr, oy + v * ch * dpr, ddx / dl, ddy / dl,
        L * (0.6 + 0.7 * Math.abs(h2)) * (rim > 0.3 ? 0.8 : 1), Math.abs(h1) * 6.283, (0.8 + 0.4 * Math.abs(h1)) * dpr * 0.9, rim,
        at(u, v, 0) * jit, at(u, v, 1) * jit, at(u, v, 2) * jit, rim > 0.3 ? 0.2 : 0.55 + 0.4 * Math.abs(h2)
      );
    }
    count = data.length / 12;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    wrap.classList.add('has-fur');
    wake();
  }

  // Puntero: posición en píxeles del canvas (sin contar el giro de la foto)
  const ptr = { x: -1e4, y: -1e4, over: false };
  const sm = { bx: -1e4, by: -1e4, bw: 0, rx: 0, ry: 0 };
  window.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const near = e.clientX > r.left - r.width * 0.3 && e.clientX < r.right + r.width * 0.3 &&
                 e.clientY > r.top - r.height * 0.3 && e.clientY < r.bottom + r.height * 0.3;
    ptr.over = near;
    if (near) {
      ptr.x = (e.clientX - r.left) / r.width * W;
      ptr.y = (e.clientY - r.top) / r.height * H;
      ptr.u = (e.clientX - r.left) / r.width - 0.5;
      ptr.v = (e.clientY - r.top) / r.height - 0.5;
    }
    wake();
  }, { passive: true });

  const visible = () => {
    if (!count) return false;
    let el = wrap;
    while (el && el !== document.body) {
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.02) return false;
      el = el.parentElement;
    }
    const r = wrap.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };

  let raf = 0, last = 0, clock = 0, grow = 0, checkT = 0, isVis = false;
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (now - checkT > 250) { isVis = visible(); checkT = now; }
    if (!isVis) { grow = 0; last = 0; setTimeout(wake, 300); return; }
    clock += dt;
    grow += (1 - grow) * (1 - Math.exp(-dt * 2.5));     // el pelo crece al aparecer la carpeta
    const k = 1 - Math.exp(-dt * 14);
    if (ptr.over) {
      if (sm.bw < 0.02) { sm.bx = ptr.x; sm.by = ptr.y; }
      sm.bx += (ptr.x - sm.bx) * k; sm.by += (ptr.y - sm.by) * k;
    }
    sm.bw += ((ptr.over ? 1.2 : 0) - sm.bw) * (1 - Math.exp(-dt * 7));
    // la pinza se inclina hacia el puntero
    const tx = ptr.over ? ptr.v * -16 : 0, ty = ptr.over ? ptr.u * 16 : 0;
    sm.rx += (tx - sm.rx) * (1 - Math.exp(-dt * 6)); sm.ry += (ty - sm.ry) * (1 - Math.exp(-dt * 6));
    wrap.style.transform = `perspective(500px) rotateX(${sm.rx.toFixed(2)}deg) rotateY(${sm.ry.toFixed(2)}deg)`;

    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    gl.uniform2f(uRes, W, H);
    gl.uniform4f(uBrush, sm.bx, sm.by, Math.max(W, H) * 0.16, sm.bw);
    gl.uniform1f(uTime, clock);
    // brisa suave con rachas: sube y baja despacio
    gl.uniform1f(uBreeze, 0.2 + 0.09 * Math.sin(clock * 0.55) + 0.05 * Math.sin(clock * 1.3 + 1.7));
    gl.uniform1f(uGrow, 0.25 + 0.75 * grow);
    gl.bindVertexArray(vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, count);
    wake();                                               // 60 fps mientras se ve la carpeta
  }
  function wake(delay = 0) {
    if (raf) return;
    if (delay) { raf = -1; setTimeout(() => { raf = 0; wake(); }, delay); return; }
    raf = requestAnimationFrame(frame);
  }

  const start = () => { readMap(); build(); };
  if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start);
  new ResizeObserver(() => build()).observe(wrap);
  // al mover el capítulo entre móvil y ordenador cambia de tamaño: se reconstruye
  window.addEventListener('resize', () => setTimeout(build, 150));
})();
