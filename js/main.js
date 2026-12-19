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

// La trama de puntos se desplaza suavemente siguiendo al ratón
const dots = document.querySelector('.hero__dots');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (dots && !reduce) {
  window.addEventListener('pointermove', (e) => {
    const x = (e.clientX / window.innerWidth - 0.5) * -24;
    const y = (e.clientY / window.innerHeight - 0.5) * -24;
    dots.style.setProperty('--dx', `${x.toFixed(1)}px`);
    dots.style.setProperty('--dy', `${y.toFixed(1)}px`);
  });
}
