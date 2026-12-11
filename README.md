# Adviento · MVP

Prototipo navegable de **Adviento** («El Adviento más grande del mundo»): 26 días de camino hasta Belén con Teodoro, el burrito de la app Theo, para familias católicas. Antes se llamó «Camino a Belén»; el repositorio y la URL conservan ese nombre.

- En vivo: https://camino-a-belen-mvp.vercel.app
- Qué cambió y cuándo: [CAMBIOS.md](CAMBIOS.md).
- Lo publicado sale de la rama `mvp` (`main` quedó atrás). Se publica a mano desde un commit, nunca con archivos sin commit: `git archive <commit> | tar -x -C <carpeta limpia>`, copiar `.vercel/` ahí y `vercel deploy --prod --yes`; después se comparan los md5 de los archivos en producción con los del commit.

## Correrlo

```bash
npm install
npm run dev
```

Abre http://localhost:5190/app.html. `npm run dev` levanta `tools/servidor.py`, que le pide al navegador no guardar nada (`Cache-Control: no-store`): cada recarga trae lo último. Con un servidor que no lo diga (`python3 -m http.server`, `serve`), Chrome guarda las pantallas y los `.js` un rato y se ve la versión anterior. El panel de controles (a la derecha; en el celular, el botón de arriba a la derecha) es solo del prototipo:

- **Arriba, siempre a la vista:** la pantalla donde estás, Día/Noche, copiar el enlace a este estado y el día con ‹ ›.
- **Estado:** Teodoro y su energía, la familia (plan, inscrito, panes), el tiempo (completó hasta, saltar 7 días) y «Empezar de cero».
- **Ajustes:** variantes para comparar (canción del mapa), qué sale en la ruleta y girarla otra vez, la isla dinámica y las zonas seguras del iPhone, el idioma de la carta de Teodoro (español por defecto; inglés para probar) y las reglas que usa el MVP.
- **Al pie, para el equipo:** Recorridos (escenarios del lienzo: antes del 29, un día con trivia, ruleta, juegos sorpresa, Navidad, la carta de Teodoro, gracia, Mundos antes de cerrarse, free…), Pantallas (las del lienzo vistas y por ver) y Notas.

## Qué hay en el repo

```
public/            la app (HTML, CSS y JavaScript sin framework)
  js/data.js       el contenido y las reglas: los 26 días, la trivia, premios, ruleta, días gratis
  js/core.js       estado, fechas y fases (antes · camino · gracia · recuerdo), navegación, pop-ups y hojas
  js/flow.js       Hoy, destacado y pósters de temporada, tab Teodoro, Mundos, reproductor, retos, premios, ruleta
  js/theobox.js    TheoBox, el gran premio de la ruleta: «¡Ganaste!», datos de envío en dos pasos, «Va en camino», «Comparte tu premio», «Mi TheoBox» y Ajustes (pantallas screens/TB-*.html, claras en TB-*-claro.html)
  js/map.js        el mapa del camino (diseño «Mapa Diozen» del Figma) y la hoja de cada día
  js/games.js      trivia y su final, juegos en familia, calificación y los juegos sorpresa (apagados)
  js/compartir-dia.js  compartir: «Invita a otra familia», la imagen 9:16 del reto y las piezas del cierre del día
  js/carta.js      la carta de Teodoro (el gran final): compromiso del día 7, firma, carta bloqueada, sorpresa, la carta con sus números,
                   Imprimir (PDF A4) y Compartir (imagen 9:16), y su ícono arriba en el mapa (ver «La carta de Teodoro»)
  js/carta-motion.js  la coreografía de logro de la carta: resortes interrumpibles, sonidos y confeti; respeta movimiento reducido
  js/firma.js      firmar con el dedo: 5 tintas, goma, deshacer, borrar todo y cambiar el color de lo ya escrito
  js/tabbar.js     la barra de pestañas de Theo
  js/musica.js     el sonido: música, voces de Teodoro, efectos y motivo de Adviento
  js/teo-anim.js   Teodoro animado (Lottie): camina en el mapa, salta donde celebra y en la trivia cambia de pose con transiciones
  js/assets.js     índice de imágenes del lienzo (código → archivo)
  js/app.js        SOLO PROTOTIPO: arranque y panel de controles del equipo
  js/dev*.js       SOLO PROTOTIPO: el modo developer (inspector tipo Figma y descargas de imágenes y animaciones)
  dev/             SOLO PROTOTIPO: catálogo de assets, componentes y estados, y los PNG de Drive para el modo developer
  screens/         las pantallas del lienzo de diseño, ya convertidas a HTML; la app las usa de base y las completa con JS
  assets/          las imágenes que usa la app
    mapa/          el paisaje del mapa en 6 tiras de 600 px (día y noche) y las dos ruletas del camino
    dia-icono/     el ícono de cada día (los del Figma; el mismo de día y de noche)
    pila/          las 12 escenas de Teodoro según la energía (días sin caminar), en día y noche
    poster/        los 7 pósters de temporada del destacado del inicio
    ruleta/ inicio/ tabbar/   ruleta de 8 casillas, fondos del destacado y pestañas
    *.webp/png     el resto, con el código del lienzo como nombre (el índice con nombres legibles está en Drive)
  audio/           «Burrito Sabanero» de Teodoro (mapa), «Quiet Snow Village» (trivias y actividades) y teo/ (9 reacciones de voz de Teodoro)
  anim/            las animaciones Lottie de Teodoro (ver «Teodoro animado»)
  braze/slides-reto/  el in-app de Braze con los slides del reto (al unirse): braze.html se pega en Braze; ver su LEEME.md
  braze/slides-reto-en/  el mismo in-app en inglés (`node tools/braze-slides.mjs --en capturar` y luego `--en`)
tools/             SOLO PROTOTIPO: pruebas de recorrido y capturas (Playwright); no van a la app
                   braze-slides.mjs arma el in-app de Braze desde el MVP («capturar» saca el arte de los slides)
                   servidor.py es el servidor local (npm run dev), sin caché
                   carta-flujo.mjs recorre la carta como un niño; medir-audio.mjs mide el volumen real que sale (ver «Pruebas»)
```

Todo lo que está en `public/` lo usa la app o el panel del prototipo (`raw.html` y `sheet.html` son para las capturas de `tools/`). El 26 de octubre de 2026 se borró lo que no se usaba: imágenes y pantallas que nadie pedía, la página «Basura» del lienzo, los archivos fuente del lienzo (`design-source/`, con su conversor `tools/convert.py`) y scripts temporales. Todo sigue en el historial de git.

### Qué es solo del prototipo (no va a la app)

- El panel de controles (`js/app.js`) y sus avisos «PROTOTIPO».
- Las compras: Theo Premium y el Pase de Adviento están simulados.
- El conteo de «pantallas vistas» del panel (`seen(...)` en el código).
- Algunas pantallas de `screens/` solo se abren desde el panel: son el diseño de estados que la app arma con JS (reintento de la trivia, pasar en la adivinanza, segunda carta del desafío, Teodoro cansado, modo sin mascota) o tableros de reglas (Datos, Estados, Simple-Flujo, Simple-Reglas).

### El mapa

El mapa es el «Mapa Diozen» del Figma *Theo · Mapa completo (oscuro)*: el paisaje (cielo, sendero, casas, árboles) es una imagen de fondo en `assets/mapa/`, y encima se pintan en vivo los 26 días, Teodoro, las ruletas y sus etiquetas, en las mismas posiciones del Figma (`CENTRO` y `RULETAS` en `js/map.js`). Los días que aún no se abren llevan candado. Si cambia el dibujo del paisaje en el Figma, hay que volver a exportar las tiras; si solo cambian los días o los textos, basta con el código. `tools/mapa-medidas.mjs` compara caja por caja el mapa del MVP con el Figma.

### Modo developer (para quien construye la app)

Como el modo Dev de Figma, sobre el prototipo: **⇧D** o el botón `</>` del panel (en computador; en el celular no aparece). Solo muestra lo de Adviento: la barra de pestañas, la barra de estado del iPhone, lo de Theo en Hoy y el tab Teodoro, y los mundos que no son Adviento no existen para el modo.

- **Arriba, una fila:** el día (‹ Día 9 ›), día/noche, inspeccionar (la flecha; apagada, se usa la app), copiar enlace y salir.
- **Sobre el teléfono:** al pasar el cursor se ve cada componente con su tamaño en pt; el clic lo elige (la opción de respuesta, el botón de música, el día del mapa) y otro clic o doble clic entra a lo de adentro. Con algo elegido, pasar sobre otra cosa muestra la distancia en rojo. Clic derecho: «Capas aquí». Teclado: Esc soltar · Tab el siguiente · T tocar (el toque llega a la app) · I / U inspeccionar o usar la app.
- **Sin nada elegido:** «Elige algo en el teléfono», «Descargar pantalla», los componentes de la pantalla con su número de estados (la lista de trabajo), sus imágenes y animaciones (las Lottie se ven animadas) y, plegadas, las capas.
- **Con algo elegido, en este orden:** qué es (nombre del componente, tipo y tamaño) → un solo botón principal (descargar la imagen o la animación, o copiar el SF Symbol) → sus **estados** en una fila (al tocar uno: cuándo pasa, qué cambia, sus assets y su pantalla en el diseño) → medidas para SwiftUI (tamaño, al contenedor, separación, esquinas), texto (contenido, fuente PostScript, línea, Dynamic Type, líneas, color), estilo y la etiqueta de VoiceOver → el código SwiftUI, plegado. Cada valor se copia al tocarlo, con punto decimal.
- **Cuándo sale cada animación:** al elegir una animación de Teodoro, debajo de «Descargar animación» está su lógica: qué la dispara y qué clips se encadenan (en la trivia: al abrir la pregunta, si fallan, tras 2 vueltas del farol, si aciertan, «Siguiente»…), con el clip elegido resaltado y cada clip descargable; las reglas comunes (salidas del bucle, respingo, movimiento reducido) van plegadas. Fuente: `js/dev-logica.js` (se mantiene a mano junto a `teo-anim.js`, `games.js` y `map.js`).
- **Día y noche:** lo elegido sigue elegido al cambiar de tema (se reencuentra por su lugar, tipo y nombre), así se comparan sus medidas y colores en los dos temas. Si una imagen tiene versión del otro tema, el bloque «Día y noche» muestra las dos sobre su fondo, cada una descargable; el par se encuentra por el nombre (`-claro`/`-oscuro`, `-dia`/`-noche`) o, si no, buscando en la pantalla del lienzo del otro tema la imagen que ocupa el mismo lugar. «Descargar pantalla» incluye las dos versiones.
- **Cards (lo agrupado):** una card de diseño (un contenedor con esquinas, borde o sombra y arte adentro: las cartas del abanico y los premios de los slides del reto, el póster del inicio…) se elige entera de un clic y su botón principal es «Descargar card»: un PNG @3x con todo unido (contenedor, imágenes, logo, etiquetas y efectos), recto, sin sombra y al tamaño de la card; al lado, @2x, «tal como se ve» (con sombra y giro) y, si la card es una imagen con marco, «solo la imagen». La sombra y el giro van en SwiftUI (`.shadow`, `.rotationEffect`), que se copian en Medidas, Estilo y Código. Los botones de texto o de ícono no entran en la imagen: se arman en código. Debajo, **«Capas»**: cada pieza de adentro con su nombre de Drive; tocar una entra en ella (también doble clic en el teléfono) y la flecha baja solo esa (por ejemplo, solo el logo). Al elegir algo de adentro, el bloque «Card» lleva a la card entera o la baja. Sin nada elegido, la pantalla lista sus «Cards» y «Descargar pantalla» suma `cards/`. No se une: lo que es casi todo texto, lo que ocupa media pantalla o más, lo que lleva algo que se mueve por su cuenta (un Lottie, una animación en bucle) ni Mundos (sus islas y su card se animan por separado: van por capas). La imagen se arma en el navegador con `vendor/html-to-image.min.js` (html-to-image 1.11.11, MIT) e incrusta solo las fuentes que usa la card.
- **Íconos de interfaz:** no son assets; el modo dice qué SF Symbol usar (`speaker.slash.fill`, `xmark`…) con su tamaño, peso y color.
- **Descargas:** «Descargar imagen» baja un solo archivo, el PNG @3x con su nombre de Drive (al lado, @2x y la versión de noche si existe); «Descargar animación» baja el JSON para lottie-ios (en la trivia, también las 8). El JSON es solo de las animaciones. «Descargar pantalla» baja un .zip con `cards/` (cada card unida, PNG @2x y @3x), `imagenes/` (PNG @2x y @3x) y `animaciones/` (JSON de Lottie).
- **De dónde sale cada cosa:** `public/dev/assets.json` (nombre igual al de Drive, descripción, px, pt, ruta en «01 PARA LA APP», si es de Adviento), `public/dev/app/` (los PNG @2x/@3x de Drive: la descarga es la misma calidad de la entrega), `public/dev/componentes.json` (componentes y estados) y `public/dev/fuera.json` (zonas que no son de Adviento). El código está en `js/dev.js` (sobre el teléfono), `js/dev-motor.js` (medidas, colores, qué es una card y su PNG, descargas y el .zip), `js/dev-panel.js` (el inspector) y `js/dev-logica.js` (cuándo sale cada animación).

### Teodoro animado

Las animaciones son Lottie (lottie-web 5.12.2, versión light, en `vendor/`) hechas con la skill `chroma-to-lottie` a partir de videos de Higgsfield sobre fondo verde. El plan y los archivos están en Drive, «Adviento 2026 › 07 ANIMACIONES TEODORO (trivia)»; los JSON listos, en «04 Lottie listos».

- **Fuera de la trivia:** `teo-caminando.json` (camina en el mapa al llegar un día nuevo) y `teo-celebra.json` (salta en bucle donde estaba el dibujo quieto con estrellas: resultados, fin de los juegos, «¡Te guardé el camino!», Día completo, intro del desafío y el paso 3 de los juegos en familia; `celebrar()` en `teo-anim.js`).
- **En la trivia:** 3 bucles (mapa, farol, celebra) y 5 transiciones entre ellos, todos `teo-trivia-*.json` con el mismo lienzo de 426 × 600, así que se encadenan sin ajustes. Teodoro piensa con el mapa; si fallan, saca el farol (dos vueltas, ~5,6 s, y vuelve al mapa); si aciertan, suelta el mapa o el farol y salta. «Siguiente» abre la pregunta nueva con Teodoro celebrando, que vuelve al mapa. `pasarA()` espera una «salida» del bucle (≤ 0,5 s) o da un respingo para que el cambio no se vea cortado.
- **Sin pausas entre gesto y salto:** los clips traen la pose quieta al principio y al final; cada transición juega solo su `tramo` con movimiento (cuadros 2 a 31), las de celebrar a 1,3× (`vel`), y el bucle de celebrar entra en su cuadro 2 (`inicio`).
- **Bajo un pop-up** (el resultado de la trivia) la pantalla de abajo queda borrosa y en pausa: no compiten dos Teodoros.
- **Cambiar un clip:** reemplaza el JSON en `public/anim/` con el mismo nombre. Si el nuevo no sale del mismo lienzo (426 × 600, Teodoro de 532 px con los pies en 266,6 · 591,3), hay que medirlo y ajustar `LIENZO` en `teo-anim.js`.

### Fondo de la trivia (día)

Desde el 1-dic la trivia de día usa `assets/fondo-trivia-dia.webp`: la misma diagramación que el fondo de noche (pueblo y colina arriba), para que Teodoro se vea parado sobre la colina y no flotando. Lo cambia `fondoTrivia()` en `js/games.js` (trivia y fin de trivia), que además escala el fondo sin deformarlo para que el piso del pueblo (y = 548 de 1846, constante `PISO`) quede justo donde pisa Teodoro (el borde de arriba de la burbuja): desde abajo al centro si hay que subirlo (trivia de texto) y desde arriba al centro si hay que bajarlo (trivia con imágenes); los demás juegos siguen con el fondo de día de siempre. Original en Drive: «01 PARA LA APP / 05 trivia / 1 Pregunta / fondo-trivia-dia@3x.jpg / @2x» y el maestro en «03 MAESTROS».

### Cierre del día

Así termina cada día desde el 11-dic (feedback de Rodrigo y César). Las tres pantallas de cierre tienen el mismo orden: un solo botón lleno, el amarillo «Compartir desafío», y debajo las salidas, más livianas. Todas son pantallas de paso: al volver de compartir se reabren con `vuelta: true`, sin repetir confeti, sonidos ni panes.

| Pantalla | Cuándo sale | Botones (de arriba abajo) | Código |
|---|---|---|---|
| «Un paso más hacia Belén» | Días sin trivia, al terminar el video, la canción o el reto | «Compartir desafío» · «Volver al camino» (texto) | `register('completado')` en `js/flow.js` |
| «¿Jugamos a la trivia?» | Días con trivia, al terminar el contenido | «¡A jugar!» · «Ahora no», más el ícono de compartir arriba a la derecha (a la altura de la X; la píldora de panes se corre a su izquierda) | `register('completado')` en `js/flow.js` |
| Fin de la trivia | Al responder la 5.ª pregunta | «Compartir desafío» · «Volver al camino» (botón suave, de vidrio) · «Jugar otra vez» (texto, al fondo) | `register('triviaFin')` en `js/games.js` |
| «¡Ganaron todos!» | Juegos en familia (días 7, 14 y 21) | «Compartir desafío» · «Jugar otra vez» y la frase de la familia («¡Nos abrazamos!» / «¡Lo hicimos!»), que lleva al camino, como texto | `register('juegoFin')` en `js/games.js` |

**Fin de la trivia, a pantalla completa** (usa la plantilla `S-06-Completado(-oscuro)` y le quita lo que no va):

- El cielo ocupa toda la pantalla, con un velo suave abajo para que se lean los botones (`cieloCompleto()` en `js/compartir-dia.js`; también lo usa «Un paso más hacia Belén»).
- Arriba, sin repetir «trivia» dos veces: antetítulo con el resultado («4 de 5 a la primera») y el título según las estrellas: «¡Trivia perfecta!», «¡Gran trivia!», «¡Buen intento!» o, si al repetirla le fue peor, «¡Sigues con N estrellas!».
- Debajo, las 3 estrellas (las ganadas doradas con su halo; entran una tras otra con su nota) y abajo Teodoro saltando en bucle (Lottie).
- El dibujo quieto de Teodoro no se muestra: su pose no es la del primer cuadro y se veía el cambio. La animación se precarga desde la trivia (`precargar(CELEBRA)`) y el dibujo solo vuelve si la animación no carga en 2,5 s o el teléfono pide menos movimiento.
- Panes arriba a la derecha (`+10`); el intro (día 0) no da panes. En el día 0 no hay compartir: el amarillo es «Volver al camino».
- Los juegos sorpresa están apagados (`RULES.sorpresa = {}` en `js/data.js`), así que el fin de la trivia ya no ofrece «Ir al juego sorpresa».

### Compartir

Desde el 10-dic (punto 3 de «Reto de Adviento 2026 · Mejoras», Rodrigo) y rehecho el 11-dic. **Dónde:** el botón amarillo «Compartir desafío» de los cierres del día (ver la tabla de arriba) y el ícono de compartir de «¿Jugamos a la trivia?» y del imprimible. Todos llevan a «Invita a otra familia» (`compartirDia`, pantallas `screens/CD-Compartir(-claro).html`) con `abrirCompartir(n, tipo)`; el texto del botón está en `TXT_BOTON_COMPARTIR`.

**«Invita a otra familia»:** antetítulo «DÍA N DE 26», «Invita a otra familia», «Que más familias preparen el corazón para Jesús», la vista previa de la imagen (girada −4°, flotando), «Compartir desafío» (la hoja del teléfono con la imagen, el texto y el enlace) y «Guardar imagen». Con los colores del MVP y todo en Neue Montreal, sin cafés ni dorados:

| | Claro | Oscuro |
|---|---|---|
| Fondo | degradado `#FFFFFF` → `#E2F3F7` | degradado `#00082B` → `#02254F` |
| Antetítulo | `#0B748A` | `#F5DB78` |
| Titular | todo `#06325A` | blanco, con «otra familia» en `#F5DB78` |
| «Guardar imagen» | `#0B748A` | blanco |

Rayos al 7 % (`.cd-rayos`), halo y sombra del botón en `#F5DB78`. Diseño en Figma: archivo «Trivia Adviento - Mockup», sección «Compartir · pantalla “Invita a otra familia” (MVP 11-dic)» (`36:2636`).

**La imagen (1080 × 1920, `tarjetaDia(n)` en `js/compartir-dia.js`): opción B de «Compartir · v2 · datos del reto» (Figma `34:2403`).** Invita quien comparte, con los datos fijos del reto en vez de los logros de la familia (feedback de Rodrigo, 11-dic; la opción A, «Únete hoy al reto de Adviento», quedó descartada):

- Fondo de noche, logo «El Adviento más grande del mundo» y Teodoro con los tesoros (`assets/compartir/`).
- «Día N de 26», pequeño (lo único que cambia según el día).
- «Únete junto a mí este Adviento», en dos líneas.
- 26 días · 16 historias de la Biblia · 9 trivias bíblicas (`TXT.reto`; son los números reales del reto: 16 videos y 9 trivias).
- Ícono y logo de Theo, «La app para acercar a los niños a la Biblia» y «Descarga Theo gratis» como texto amarillo, sin botón.

Siempre de noche, sin el nombre del niño, todo dentro de la zona segura de las historias de Instagram. El texto que acompaña la imagen está en `TXT.mensaje`. **En la app:** el enlace es el deeplink al registro del reto (THEO-3597 / 3596) y se mide con `eng_quest_share_click` (`entry_point` = `day_completed`, `game_completed` o `printable`; falta definir con producto el del fin de la trivia).

### La carta de Teodoro (el gran final)

Desde el 20 de noviembre de 2026 reemplaza al final de 3 pasos («¡Llegamos a Belén!»). Diseño: lienzo «Gran final · 26 días», opción B (pantallas `screens/CARTA-1…4`, `CARTA-HIST` y `CARTA-A4`, claras y oscuras). Código: `js/carta.js`, `js/carta-motion.js` y `js/firma.js`. Las reglas completas, con cada texto, están en Drive, «02 REFERENCIA/00 Como funciona cada seccion.md», sección «Día 26 y la carta de Teodoro».

- **El flujo, en tres momentos (actualizado el 30-nov).** 1) **El compromiso:** al terminar el día 7 (`DIA_COMPROMISO`; si empezó tarde, su primer cuento desde el 7), cuando el día termina, Teodoro aparece con su carta («¡Vamos N días juntos! ¿Seguimos hasta el final del camino?» (N = días que lleva hechos; «¡Vamos 1 día juntos!» si es uno: la invitación puede salir después del día 7 si actualizó la app tarde o empezó tarde) · «Firmar mi compromiso»); el niño firma («¡Firma tu compromiso!») y Teodoro le dice «¡Trato hecho!». Si toca «Firmar después», ve el aviso «Tu carta te espera en el mapa» y la carta queda junto al pesebre con su punto y al tocarla vuelve la invitación. 2) **Bloqueada:** con el candado de los días bloqueados en el mapa; al tocarla, «¡Desbloquea tu sorpresa!» · «Cada día te acerca a Belén», la carta tapada con un velo y «Podrás revelarla al completar el reto de Adviento», el panel «✦ TE FALTAN N DÍAS ✦» y los botones «Ir al día N» y «Volver al mapa». 3) **La sorpresa:** al completar los 26 días (`DIAS_PARA_ABRIR`, por confirmar) o desde el 7 de enero, primero «¡Completaste el camino!» con la carta que firmó (puede firmar de nuevo) y con «Siguiente» Teodoro se la entrega al Niño Jesús («¡La carta era para Jesús!») y se lee con sus números y su firma. Si nunca firmó, el día 26 Teodoro trae la carta sorpresa y la firma ahí.
- **La carta sorpresa (la primera pantalla):** Teodoro es el protagonista, de frente y grande (Lottie `anim/teo-carta.json`, `CARTA` en `teo-anim.js`), sobre el fondo del pesebre bajo la estrella, de día o de noche (`assets/carta/fondo-entrega-dia.webp` y `-noche.webp`; originales en Drive «07 ANIMACIONES TEODORO (trivia)/04 Lottie listos/teo_carta»). La primera vez sube a su sitio, saca el sobre y se lo ofrece al niño (cuadros 0–28, con un destello en el sobre) y queda feliz con el sobre en bucle (29–61); si vuelve, entra directo al bucle; tocar la pantalla salta la entrada; con menos movimiento queda quieto con el sobre. El video del día 26 precarga la animación y el fondo (`precargarCarta()`).
- **La sorpresa (la entrega al Niño):** la animación `anim/teo-pesebre-cierre.json` (`CIERRE` en `teo-anim.js`; Drive «07 ANIMACIONES TEODORO (trivia)/07 Pantalla de cierre (pesebre)») trae el pesebre con la Virgen, san José y el Niño, y a Teodoro de espaldas caminando por el camino hasta él para ofrecerle la carta al Niño. Va sobre el fondo del claro de día o de noche (`assets/carta/fondo-cierre-dia.webp` y `-noche.webp`): el pesebre llena el claro (`encuadrarCierre()`: la escena final, Teodoro junto al Niño y el pesebre, cabe entera con 12 px a cada lado; la estrella queda justo bajo el subtítulo; el fondo se escala para que el claro mida lo mismo que la paja y la franja de cielo que sobra arriba se rellena con su mismo color, fundido). Los textos de la carta sorpresa y de la sorpresa llevan un velo del color del cielo detrás y un halo suave (`.carta-titulo-fondo`, `.carta-sub-fondo`): sobre el dibujo no se leían. Arranca al entrar, se juega una vez (~5 s) y queda en el último cuadro; cuando Teodoro llega al Niño con la carta (cuadro 36, ~3 s) se encienden la luz y la estrella, se revela «¡La carta era para Jesús!» y el botón sube enseguida (~4 s en total). Tocar la pantalla salta al final; con menos movimiento ya está junto al Niño. Si no carga, vuelven las imágenes del lienzo. Se precarga desde `abrirCarta()` cuando la carta ya se puede abrir.
- **Cuándo entra al final:** al terminar el último cuento que le falte (el 26 u otro, por ejemplo el 7), el día sigue normal (completado, trivia, juego) y, cuando el día termina de verdad (vuelve al mapa, a «Mañana seguimos» o a una pestaña), entra solo a la sorpresa con un puente de ~2 s: «¡Completaste el camino! · Teodoro tiene una sorpresa para ti», con lluvia dorada (se salta al tocar). Lo hace `ponerDesvio()` de `core.js`, que pone `carta.js` (`S.carta.sorpresaPendiente`). Si cierra la sorpresa sin abrir la carta, el mapa abre arriba, en Belén, con la carta brillando y su globo.
- **Feedback de Rodrigo y César (24-nov):** «sorpresa», nunca «secreto», en todo el copy. **El compromiso:** al terminar el día 7 (desde el 30-nov; antes era el primer día), cuando el día termina, Teodoro aparece con su carta («¡Vamos N días juntos! ¿Seguimos hasta el final del camino?» (N = días que lleva hechos; «¡Vamos 1 día juntos!» si es uno: la invitación puede salir después del día 7 si actualizó la app tarde o empezó tarde) · «Firmar mi compromiso»); el niño firma («¡Firma tu compromiso!») y Teodoro le dice «¡Trato hecho! Este es nuestro compromiso…»; vuelve al mapa con la carta junto al pesebre. Si toca «Ahora no», la carta queda en el mapa junto al pesebre (con su punto) y al tocarla vuelve la invitación a firmar. **Bloqueada:** la carta existe desde que la firma; en el mapa lleva el candado de los días bloqueados y, al tocarla, «¡Desbloquea tu sorpresa!» · «Cada día te acerca a Belén» (si falta uno: «¡Ya casi llegas a Belén!»); el número va solo en el panel «✦ TE FALTAN N DÍAS ✦»; botones «Ir al día N» y «Volver al mapa», con la carta tapada por un velo y el candado grande («Podrás revelarla al completar el reto de Adviento»; `DIAS_PARA_ABRIR`, por confirmar). **Al terminar:** vuelve a ver su carta («¡Completaste el camino!» · «Esta es la carta que firmaste. ¿Vamos a entregársela a Jesús?»), puede firmar de nuevo, y «Siguiente» lleva a la entrega. Estado: `S.carta.compromiso`, `compromisoVisto`, `revisada`.
- **Pantallas:** `cartaSecreta` (Teodoro con la carta; con `compromiso: true` es la invitación del día 7) → `cartaFirma` → `cartaGuardada` (bloqueada, o «¡Completaste el camino!» cuando ya se abre) → `cartaSorpresa` → `carta`. `abrirCarta()` decide a cuál ir según el estado; `trasCuento(n)` deja pendiente el compromiso (día 7) o la sorpresa (último día que faltaba) y el desvío de fin de día los abre. `estadoCarta()` muestra la carta en el mapa desde que Teodoro la trae (día 7).
- **En el mapa, sobre el arbusto de la derecha del pesebre de Belén** (`decorarCarta()`): la carta recta con un meneo suave (±4°), con un resplandor dorado grande que late, un halo de rayos que gira lento, destellos y un leve flote (quieta con menos movimiento). Es el único acceso a la carta en el mapa (ya no hay ícono arriba): lleva el punto si falta firmarla, el número de días por completar y, cuando está lista, el globo «¡Tu carta está lista!» sobre la pared del pesebre con la cola hacia ella. Tocarla abre la carta.
- **Regla de los textos:** cortos y sin explicar; el número de días va una sola vez (el panel «✦ TE FALTAN N DÍAS ✦») y los botones dicen a dónde llevan. Lo que falta se dice como días del reto, nunca como espera.
- **Los números** (`numerosCarta()`): historias de la Biblia (cuentos vistos), juegos en familia (juegos sorpresa hechos + juegos en familia vistos), estrellas ganadas, panes y tiempo juntos (minutos estimados por contenido, trivia y juego). Solo íconos que usa hoy el MVP: los de los días del mapa, la estrella dorada y el pan; la lámpara ya no va. Las filas en 0 no salen.
- **La barra de arriba (todas las pantallas de la carta):** a la izquierda «Volver» (a la pantalla anterior, sin el video del día 26 de por medio; si no hay, al mapa); a la derecha «Cerrar» (al mapa) y, a su izquierda, la música y la voz de Teodoro (`bindMute`). Los tres son del mismo vidrio, de 44 px (`cerrarX()` en `carta.js`).
- **Corregir y salir:** la firma es simple para un niño: 3 tintas del reto que contrastan en el papel (azul noche, verde y rojo lacre; la elegida con aro y ✓) y dos íconos estándar de vidrio, deshacer (el último trazo) y borrar todo (Lucide, como los SF Symbols); cada trazo guarda su color (cambiar de tinta no recolorea lo ya escrito). Se puede volver a firmar desde «¡Completaste el camino!» y desde la carta. Cada paso tiene salida («Ahora no» o la X) sin perder nada.
- **Imprimir y Compartir bajan directo:** Imprimir baja el PDF A4 «Carta al Niño Jesús» (con espacio para un dibujo) y Compartir baja la imagen 9:16 para historias. Se arman en el navegador con `vendor/html-to-image.min.js` y las fuentes incrustadas (Allura, Caveat y Gloria Hallelujah, cargadas en `index.html` y `app.html`).
- **Teodoro firma con la huella de su casco** (es un burro): la pared del casco en U con la ranura en V adentro, derecha (el círculo va girado -14° y el dibujo +14°), en el círculo dorado de la carta, el A4 y la historia, y en el sello rojo de «¡Carta firmada!». Nunca una huella de perro; dos cascos chicos no se entendían.
- **Sonido:** suena la ambiental de las trivias desde que entra (no se retiene; el video del día 26 la precarga), a +9 dB en la carta y +6 al firmar (`NIVEL` en `musica.js`; en la trivia va a -6). A 0 dB quedaba a -40 dBFS y no se oía bajo las campanas y la voz; ahora queda a la altura del burrito del mapa (comprobar con `tools/medir-audio.mjs`). Voces de Teodoro, solo audio: «¡Gran aventura!» al traer la carta, «¡Qué buen trabajo!» tras el golpe del sello, «¡Increíble!» al revelarse y «¡Gran aventura!» al abrirse.
- **Idioma:** español por defecto, como todo el MVP (`S.idiomaCarta`; la clave vieja `finalIdioma`, que la dejaba en inglés, se borra al cargar). El inglés se prueba en panel › Ajustes › Idioma. En la app, la carta sigue el idioma de la app.
- **Lo que guarda** (`S.carta`): si la vio, la firma (PNG), el color de tinta, el día en que firmó (da la fecha: 24 dic «Nochebuena, 2026», 25 «Navidad, 2026»), si la dejó para después y si ya la abrió.
- **Imágenes para la app:** todas las del flujo en una sola carpeta de Drive, «01 PARA LA APP/09 final/0 La carta de Teodoro (nuevo final)» (fondos en JPG, lo transparente en PNG, @3x y @2x, las dos Lottie y un LEEME pantalla por pantalla; también en `INDICE.csv`). En el modo developer salen con su nombre (`dev/assets.json`, archivos en `dev/app/09 carta/`) y cada pantalla las baja con «Descargar pantalla».
- **Por definir (César):** con plan free los días de pago cuentan como pendientes, así que ese niño no la abre antes del 7 de enero; y los textos que propuso la revisión de copy.

### Mundos: los días antes de cerrarse

Del 31 de diciembre al 6 de enero, si faltan cuentos, debajo de la card amarilla de Adviento asoma una lengüeta más chica y centrada (blanca de día, azul #274E7C de noche) con un reloj de arena: «Quedan N días» y el 6 de enero «¡Último día!». Sale desde debajo de la amarilla; con movimiento reducido solo aparece. Código: `cierreMundo()` en `js/flow.js` y `.mundos-cierre` en `app.css`. El reloj es «Hourglass not done» de Microsoft Fluent Emoji (licencia MIT), en `assets/reloj-arena.webp`.

## Reglas principales

- **Calendario:** 26 días, del domingo 29 de noviembre al 24 de diciembre. Antes del 29 hay invitación y cuenta regresiva, y el 28 (día 0, un día antes) además se abre el intro en la casa del mapa: video y trivia de presentación con sus 3 estrellas, sin panes; Teodoro espera ahí y el 29 camina al día 1.
- **Pre registro (antes del 29, flujo 1 del lienzo «Pre registro · artes»):** el inicio trae el póster «El Adviento más grande del mundo» y la card de Adviento detrás de un vidrio empañado con «Únete al reto»; al abrir la app sale el pop-up con la cuenta regresiva. Al unirse (desde el pop-up o la card) se abre «¡Ya estás dentro!»; con «Volver al inicio» (o «Volver al cuarto de Teodoro» si se unió desde el cuarto) vuelve a donde estaba y ahí el vidrio se limpia y aparece Teodoro de espaldas mirando el pesebre. El vidrio también se limpia con el dedo, libre (arranca donde sea, también fuera del vidrio, y en cualquier dirección): lo que se arrastra se despeja; al despejar ~42 % se revela todo y se abre «¡Ya estás dentro!», igual que con «Únete al reto» (al volver, la card ya está limpia). Tocarlo sin arrastrar abre el pop-up. Para iOS hay un componente de referencia en `ios/VidrioEmpanado.swift` (guía en `ios/LEEME.md`). La card del tab Teodoro es siempre la misma del inicio. El destacado del inicio es el póster del evento («El Adviento más grande del mundo», con su logo) hasta que la familia EMPIEZA el reto: es su publicidad. Lo ve quien no se ha unido (también después del 29 y en la gracia, con «Unirme gratis») y quien se unió pero aún no ve ningún día («Seguir la aventura» antes del 29, «Iniciar la aventura» desde el 29). Cuando ya vio su primer día, entra el póster de la temporada. Ya dentro, «Seguir la aventura» abre Mundos con la cuenta regresiva.
- **Cada día:** un contenido (historia, video o canción). Trivia solo los días 1, 2, 3, 4, 9, 11, 17, 18 y 24 (5 preguntas, 4 respuestas); los demás días no tienen estrellas.
- **Juegos sorpresa: apagados en Adviento** (11-dic). El código sigue (Memorama, Adivinanza y Desafío en familia, `js/games.js`); para prenderlos otra vez se llena `RULES.sorpresa` en `js/data.js` (el valor anterior está en el comentario).
- **Ruleta** de 8 casillas los días 4, 11, 18 y 24, solo al tocarla en el mapa y después de ver el cuento de su día (antes dice «Termina el día N»; en el recuerdo, «Cerrada»): fondo nuevo, prenda al azar, prenda de la semana, otra oportunidad y panes.
- **Energía de Teodoro:** un contenido lo deja lleno; cada día sin caminar baja una rayita y cambia su escena (`assets/pila`, de feliz a congelado en 10 días). Teodoro siempre está en el día del calendario, aunque la familia vaya atrasada.
- **Gracia:** del 25 de diciembre al 6 de enero se puede terminar el camino («Quedan N días»); los últimos 7 días Mundos lo cuenta bajo la card de Adviento. Desde el 7 de enero queda como recuerdo (y la carta firmada se abre con lo que hizo).
- **Free y Premium (igual en US y LATAM):** gratis los días 0, 1, 4, 8, 11, 15, 18, 22, 25 y 26; el resto con Theo Premium o el Pase de Adviento (US$19,99, pago único).
- **Destacado del inicio:** del 29 de noviembre al 6 de enero es el póster de la temporada (Esperanza, Paz, Alegría, Amor, Nochebuena, «¡Feliz Navidad!» solo el 25 y Tiempo de Navidad). La energía de Teodoro se ve en la pieza grande de Hoy y en el tab Teodoro.
- Al terminar cada video o canción: «¿Te gustó…?» con 5 estrellas y el cierre del día (ver «Cierre del día»).
- **TheoBox (gran premio de la ruleta):** una sola para todo el reto, en la casilla dorada; solo sale en la ruleta del día 24, una vez (en la app la decide el servidor; en el panel, «Qué sale al girar › TheoBox»). Al salir, la rueda se oscurece menos la casilla dorada («¡Cayó en la dorada!») y se abre «¡Ganaste la TheoBox!» → «Reclamar mi TheoBox» → quién la recibe (para un adulto) → dirección (estado y ciudad según el país) → «Va en camino» → «Comparte tu premio» con la imagen para historias (assets/theobox/historia.jpg, 1080 × 1920; se comparte con las opciones del teléfono o se guarda). Abajo lleva el ícono de la app y el logo dorado de Theo, siempre sobre blanco (assets/marca/); la imagen sale de tools/historia-theobox.html con `node tools/historia-theobox.mjs`. Con «Ahora no», la TheoBox espera en vidrio encima de la hoja del día hasta reclamarla. Ya reclamada, mientras viaja (`S.theoboxPaso`: 2 la preparan, 3 salió, 4 llegó) el mismo aviso del mapa dice «Tu TheoBox va en camino · Ver envío», el inicio muestra una card entre Adviento y Misiones Diarias, y el engrane abre Ajustes con «Mis premios › Mi TheoBox»; los tres llevan a «Mi TheoBox» (seguimiento por pasos, guía de la paquetería desde que sale, a quién se entrega y soporte). Cada pantalla tiene versión clara y oscura. En el panel: «TheoBox (gran premio)» llega hasta «Salió hacia la casa» y «Ya llegó». Diseño aprobado en el lienzo «TheoBox · Gran premio».
- **Sonido** (propuesta de diseño sonoro en Drive «05 MUSICA»): el mapa con «Burrito Sabanero» de Teodoro (al 12,5 % del master, muy ambiental) y las trivias y actividades con «Quiet Snow Village»; igual de día y de noche. En modo noche el ícono de silencio queda blanco también al tocarlo. La música se aparta cuando habla Teodoro o gira la ruleta, baja sola si nadie toca y calla donde habla la familia (adivinanza, «Busquen la estrella»). Ritual del día: Teodoro camina en silencio, dice «¡Vamos a la aventura!» y entra la canción; en «Mañana seguimos» se despide con su final. 9 reacciones de voz de Teodoro, sin globos de texto, con reglas (una a la vez, 8 s entre voces, 6 de paso al día, nunca la misma seguida, nunca encima de un diálogo de la canción), 8 efectos sintetizados y el motivo «La estrella de Teodoro». El botón de silencio calla la música y las reacciones de voz de Teodoro (los efectos siguen). En la carta de Teodoro suena la ambiental de las trivias más alta (ver «La carta de Teodoro»). Cambiar de pantalla cuenta como actividad para el reposo: después de un video largo sin tocar, la música no entra callada.

## Pruebas

Con `npm run dev` corriendo, cada recorrido en su propio proceso:

```bash
node tools/e2e.mjs dia /tmp/e2e mobile
```

Recorridos: `dia ruleta memorama adivinanza desafio juegos antes reto regreso atrasado nochebuena oscuro post nav cerrado inicio paginas hoja volver libre sintrivia titulos teodoro vidrio poster completo`. `completo` es la familia entera de punta a punta (teaser, inscripción, el intro del 28, los 26 días con sus trivias, juegos y ruletas, Nochebuena y Navidad) y tarda unos 30 minutos. Las herramientas buscan Chrome en `~/Library/Caches/ms-playwright/chromium-1243`; en otro computador, cambia esa ruta.

La carta de Teodoro tiene su propio recorrido, como un niño (día 26 con un día pendiente → firma → carta bloqueada → termina el día que faltaba → sorpresa → carta, Imprimir y Compartir con sus descargas), y el sonido se mide de verdad en la salida del audio:

```bash
node tools/carta-flujo.mjs /tmp/carta      # termina con «FALLOS: ninguno · ERRORES: ninguno»
node tools/medir-audio.mjs                 # dBFS reales en trivia, carta y mapa
BASE=https://camino-a-belen-mvp.vercel.app node tools/carta-flujo.mjs /tmp/carta   # lo mismo contra producción
```

## Dónde está lo demás

En Drive, carpeta «Adviento 2026»: todas las imágenes ordenadas por sección y con índice, capturas de cada pantalla, el flujo y las decisiones, las escenas de Teodoro, los pósters de temporada, la música y los archivos fuente del lienzo. El lienzo de diseño es el artefacto «Theo Quest · Camino a Belén» de Claude. Las pantallas nuevas de diciembre (compartir, cierre del día) están en el Figma «Trivia Adviento - Mockup».

El contenido, las ilustraciones y la marca Theo pertenecen a Familify.
