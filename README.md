# PORTFOLIO-MILA

Portfolio web de **Milagros Pardo Ravena**, graduada en Marketing.

## Estructura

```
index.html        Página principal
css/styles.css    Estilos (colores y tipografías en :root)
css/carpetas.css  Contenido de las carpetas (pantallas 3–9)
js/main.js        Animaciones, puntos magnéticos y recorrido con el scroll
js/peluche.js     Pinza de peluche en About me (pelo WebGL que se aparta con el puntero)
js/tresjolie.js   Très Jolie: tarjetas en 3D con brillo
js/efectos.js     En todas las carpetas: cifras que cuentan y títulos imantados
js/streetxo.js    STREETXO: guindillas que flotan con el puntero y se pueden arrastrar
img/              Fotos y renders de los proyectos
disenos/          Prototipos de cada pantalla
```

## Pantallas

Las pantallas 1 y 2 están unidas por una transición de scroll: la portada se queda fija y,
al bajar, «Graduada en Marketing» sube hasta salir, el nombre se encoge hasta la cabecera,
los iconos suben a la esquina superior derecha y las carpetas entran una tras otra.

1. **Portada**: nombre, «Graduada en Marketing» en vertical e iconos de contacto (email, Instagram y LinkedIn, enlazados). Animación de entrada; trama de puntos magnética que se acerca al puntero; al hacer clic, «Milagros» se escribe letra a letra como a máquina, con un cursor azul. Sombra gris en el nombre.
2. **Carpetas**: nombre pequeño arriba a la izquierda, iconos arriba a la derecha y cuatro carpetas con pestaña (ABOUT ME, Très Jolie, STREET XO, Whisky DYC).

## Ver la web en local

Abre `index.html` en el navegador.

3. **About me**: foto con una pinza de peluche (el pelo se aparta al pasar el puntero), presentación y soft skills (las letras del título se apartan del puntero como un imán; al pasar el puntero por cada habilidad, cambia a cursiva con una línea fina).
4. **Très Jolie** (2 páginas): marca de joyería impresa en 3D, paleta, isotipo y productos (tarjetas que se inclinan en 3D con brillo dorado); resultados que cuentan desde cero, campañas y público objetivo.
5. **StreetXO Dubái** (2 páginas): plan de marketing turístico (las guindillas flotan con el puntero y se pueden coger y arrastrar); estrategia (el paso bajo el puntero queda en foco) y DAFO.
6. **Whisky DYC** (2 páginas): análisis de comunicación; campaña «FeDYC Navidad».

En ordenador, las carpetas se abren solo con un clic en su pestaña: la carpeta sube, las anteriores
quedan apiladas arriba y las siguientes esperan abajo. Dentro, el scroll pasa de la página 1 a la 2, y al llegar al final, seguir bajando abre la carpeta siguiente sin salir.
Para cerrarla y volver al índice: la X que aparece al final de cada carpeta (abajo a la derecha), subir con el scroll por encima de su primera página, volver a hacer clic en su pestaña o la tecla Esc.
Todo el movimiento ligado al scroll va suavizado con inercia. En móvil, los proyectos se leen uno debajo de otro.

En todas las carpetas, las cifras cuentan desde cero al llegar a ellas (los años, desde 1900) y las letras de los títulos se apartan del puntero como un imán.
- STREETXO, página 2: el bogavante gira 360° sobre sí mismo como un objeto en 3D (una vuelta cada 17,5 s; al arrastrarlo y soltarlo coge impulso según cuánto lo hayas arrastrado) (cara delante, cara detrás y un canto hecho con capas oscuras; la luz baja un poco cuando se pone de perfil).
