// ---------------------------------------------------------
// «Milagros» con efecto de malla elástica (Mesh Text Hover)
// Adaptado a JavaScript sin React a partir del componente de Originkit.
// El texto se pinta en una textura sobre una malla WebGL; al pasar el
// puntero, los vértices cercanos se arrastran con su movimiento y vuelven
// a su sitio como un muelle, con un ligero desdoblamiento de color.
// Si el navegador no tiene WebGL2, se queda el texto normal.
// ---------------------------------------------------------
(() => {
  const GRID_W = 96;
  const GRID_H = 40;
  const FORCE = 1.8;       // fuerza del arrastre
  const SPRING_K = 0.08;   // rigidez del muelle
  const DAMPING = 0.9;     // amortiguación
  const DT = 0.1;
  const CHROMA = 0.005;    // separación del desdoblamiento de color
  const SPLIT_COLORS = ['#3A5DBF', '#E36A7E']; // azul de la web y un rosa
  const MARGIN = 0.35;     // espacio extra alrededor del texto (× tamaño de letra)

  const span = document.querySelector('.hero__line--italic');
  const hero = document.querySelector('.hero');
  if (!span || !hero) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero__mesh';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return;

  const VERT = `#version 300 es
in vec2 aPos; in vec2 aUv; in vec2 aDisp;
out vec2 vUv; out float vMag;
void main() {
  gl_Position = vec4(aPos + aDisp, 0.0, 1.0);
  vUv = aUv; vMag = length(aDisp);
}`;
  const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; in float vMag; out vec4 outColor;
uniform sampler2D uTex; uniform vec3 uColorA; uniform vec3 uColorB;
void main() {
  vec4 base = texture(uTex, vUv);              // ya premultiplicado
  float o = ${CHROMA.toFixed(5)} * clamp(vMag * 8.0, 0.0, 1.0);
  float aOff = texture(uTex, vUv + vec2(o, 0.0)).a;
  float bOff = texture(uTex, vUv - vec2(o, 0.0)).a;
  vec3 col = base.rgb;
  col += uColorA * max(0.0, aOff - base.a);
  col += uColorB * max(0.0, bOff - base.a);
  outColor = vec4(col, max(base.a, max(aOff, bOff)));
}`;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return; }

  // Malla
  const vertCount = (GRID_W + 1) * (GRID_H + 1);
  const pos = new Float32Array(vertCount * 2), uv = new Float32Array(vertCount * 2);
  for (let y = 0; y <= GRID_H; y++) for (let x = 0; x <= GRID_W; x++) {
    const i = y * (GRID_W + 1) + x, u = x / GRID_W, v = y / GRID_H;
    pos[i * 2] = u * 2 - 1; pos[i * 2 + 1] = 1 - v * 2;
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  const indexCount = GRID_W * GRID_H * 6;
  const idx = new Uint32Array(indexCount);
  let k = 0;
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    const a = y * (GRID_W + 1) + x, b = a + 1, c = a + GRID_W + 1, d = c + 1;
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
  const disp = new Float32Array(vertCount * 2), vel = new Float32Array(vertCount * 2);

  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  function attr(name, data, usage) {
    const loc = gl.getAttribLocation(prog, name), buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return buf;
  }
  attr('aPos', pos, gl.STATIC_DRAW); attr('aUv', uv, gl.STATIC_DRAW);
  const dispBuf = attr('aDisp', disp, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const uTex = gl.getUniformLocation(prog, 'uTex');
  const uA = gl.getUniformLocation(prog, 'uColorA'), uB = gl.getUniformLocation(prog, 'uColorB');
  const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const split = SPLIT_COLORS.map(rgb);

  hero.appendChild(canvas);

  // Coloca el canvas sobre «Milagros» y pinta el texto en la textura
  // con la misma tipografía, tamaño y posición que el texto real.
  function layout() {
    const cs = getComputedStyle(span);
    const size = parseFloat(cs.fontSize);
    const m = size * MARGIN;
    // Posición sin transformaciones (la animación de entrada mueve el texto)
    let x = 0, y = 0, el = span;
    while (el && el !== hero) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    const sr = { width: span.offsetWidth, height: span.offsetHeight };
    const left = x - m, top = y - m;
    const w = sr.width + m * 2, h = sr.height + m * 2;
    Object.assign(canvas.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` });

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(2, Math.round(w * dpr));
    canvas.height = Math.max(2, Math.round(h * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);

    const c2 = document.createElement('canvas');
    c2.width = canvas.width; c2.height = canvas.height;
    const ctx = c2.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    // Color del h1 (el span se vuelve transparente cuando la malla está activa)
    ctx.fillStyle = getComputedStyle(span.parentElement).color;
    ctx.textBaseline = 'alphabetic';
    const mt = ctx.measureText(span.textContent);
    const asc = mt.fontBoundingBoxAscent ?? size * 0.8, desc = mt.fontBoundingBoxDescent ?? size * 0.2;
    const lineH = sr.height;
    const baseline = m + (lineH - (asc + desc)) / 2 + asc;  // misma media interlínea que el CSS
    ctx.fillText(span.textContent, m, baseline);

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);

    document.documentElement.classList.add('has-mesh');
    draw();
  }

  // Puntero (en coordenadas de la malla, -1..1)
  const cur = { x: 99, y: 99, px: 99, py: 99, vx: 0, vy: 0, inside: false };
  hero.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = 1 - ((e.clientY - r.top) / r.height) * 2;
    if (!cur.inside) { cur.px = x; cur.py = y; cur.inside = true; }
    cur.x = x; cur.y = y; wake();
  });
  hero.addEventListener('pointerleave', () => { cur.inside = false; cur.x = cur.y = 99; cur.vx = cur.vy = 0; });

  function draw() {
    gl.bindBuffer(gl.ARRAY_BUFFER, dispBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, disp);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(uTex, 0);
    const n = Math.floor(performance.now() / 400) % split.length;
    gl.uniform3f(uA, ...split[n]); gl.uniform3f(uB, ...split[(n + 1) % split.length]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);
  }

  let running = false;
  function tick() {
    cur.vx = cur.x - cur.px; cur.vy = cur.y - cur.py;
    if (Math.hypot(cur.vx, cur.vy) > 0.3) cur.vx = cur.vy = 0;   // evita saltos al entrar
    cur.px = cur.x; cur.py = cur.y;
    const aspect = canvas.width / canvas.height;
    let energy = 0;
    for (let i = 0; i < vertCount; i++) {
      const i2 = i * 2, dx = disp[i2], dy = disp[i2 + 1];
      const cx = (cur.x - (pos[i2] + dx)) * aspect, cy = cur.y - (pos[i2 + 1] + dy);
      const prox = Math.max(0, 1 / (1 + Math.hypot(cx, cy) / 0.05) - 0.1);
      let vx = vel[i2] + cur.vx * FORCE * prox - dx * SPRING_K;
      let vy = vel[i2 + 1] + cur.vy * FORCE * prox - dy * SPRING_K;
      vx *= DAMPING; vy *= DAMPING;
      vel[i2] = vx; vel[i2 + 1] = vy;
      disp[i2] = Math.max(-1, Math.min(1, dx + vx * DT));
      disp[i2 + 1] = Math.max(-1, Math.min(1, dy + vy * DT));
      energy += Math.abs(vx) + Math.abs(vy) + Math.abs(disp[i2]) + Math.abs(disp[i2 + 1]);
    }
    draw();
    if (cur.inside || energy > 0.002) requestAnimationFrame(tick);
    else { disp.fill(0); vel.fill(0); draw(); running = false; }
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

  window.meshName = { layout };
  layout();
})();
