# Cambios del MVP de Adviento

Lo que cambió en el MVP (https://camino-a-belen-mvp.vercel.app, rama `mvp`), lo más nuevo arriba. Cada entrada dice qué cambió, por qué y dónde está en el código. El detalle de cómo funciona cada parte está en el [README](README.md). Lo anterior al 10 de diciembre está en el historial de git.

## 11 de diciembre de 2026 · Cierre del día y compartir

Feedback de Rodrigo en Slack sobre la pantalla después de la trivia, y ajustes de César sobre las pantallas y el Figma.

**Juegos sorpresa apagados**
- Adviento ya no tiene juegos sorpresa: `RULES.sorpresa = {}` en `js/data.js`. El código sigue ahí; para prenderlos otra vez se vuelve a llenar ese objeto (el valor anterior está en el comentario).
- En el panel del prototipo ya no salen Memorama, Adivinanza ni Desafío en familia.

**Cierre del día: un solo botón principal, «Compartir desafío»**
- «Un paso más hacia Belén» (días sin trivia): el amarillo es «Compartir desafío» y debajo, «Volver al camino» como texto.
- «¿Jugamos a la trivia?» (días con trivia): sigue «¡A jugar!»; el ícono de compartir va arriba a la derecha.
- Juegos en familia («¡Ganaron todos!», días 7, 14 y 21): el amarillo es «Compartir desafío»; «Jugar otra vez» y la frase de la familia, que lleva al camino, quedan como texto.
- El texto del botón está en un solo lugar: `TXT_BOTON_COMPARTIR` en `js/compartir-dia.js`. Antes decía «Compartir mi experiencia».

**Fin de la trivia a pantalla completa** (`register('triviaFin')` en `js/games.js`)
- El cielo ocupa toda la pantalla, con un velo suave abajo (`cieloCompleto()`). También en «Un paso más hacia Belén».
- Copys sin repetir: arriba «4 de 5 a la primera» y el título según las estrellas: «¡Trivia perfecta!», «¡Gran trivia!», «¡Buen intento!» o «¡Sigues con N estrellas!».
- Las estrellas arriba y Teodoro saltando debajo.
- Sin el dibujo quieto antes de la animación: la animación se precarga durante la trivia y el dibujo solo aparece si no carga en 2,5 s o el teléfono pide menos movimiento.
- Botones: «Compartir desafío» (amarillo) · «Volver al camino» (botón suave, de vidrio) · «Jugar otra vez» (texto, al fondo). En el día 0 no hay compartir y el amarillo es «Volver al camino».

**«Invita a otra familia» con los colores del MVP** (`screens/CD-Compartir(-claro).html`, clases `.cd-*` en `app.css`)
- Fuera los cafés y dorados: fondos, antetítulo, titular, rayos y «Guardar imagen» con noche, `#F5DB78`, `#0B748A` y `#06325A`. Todo en Neue Montreal.
- En claro, el titular va de un solo color (`#06325A`). La sombra del botón es amarilla (`#F5DB78`), como en el Figma.
- El botón dice «Compartir desafío».

**La imagen para compartir: opción B** (`tarjetaDia(n)` en `js/compartir-dia.js`)
- «Únete junto a mí este Adviento», con «Día N de 26» arriba y los datos del reto: 26 días · 16 historias de la Biblia · 9 trivias bíblicas. Ya no usa los logros de la familia.
- «Descarga Theo gratis» como texto amarillo, sin botón.
- Elegida por César entre A («Únete hoy al reto de Adviento», descartada) y B.

**Figma** (archivo «Trivia Adviento - Mockup»)
- Sección «Compartir · v2 · datos del reto» (`34:2228`): B marcada como elegida e implementada, y A en gris como descartada.
- Sección nueva «Compartir · pantalla “Invita a otra familia” (MVP 11-dic)» (`36:2636`): la pantalla en claro y en oscuro, igual al MVP.
- Tablero de lógica (`29:133`), punto 6 al día.

**Pruebas** (`tools/e2e.mjs`)
- Al día con los botones nuevos del cierre.
- Los recorridos de los juegos sorpresa (`memorama`, `adivinanza`, `desafio` y la segunda parte de `sintrivia`) los prenden solo en la página de prueba (`prenderSorpresas()`).
- El estado base marca como visto el compromiso del día 7, y los juegos en familia aceptan la carta del compromiso como salida válida.

**Pendiente**
- Definir con producto el `entry_point` de `eng_quest_share_click` para el fin de la trivia (hoy existen `day_completed`, `game_completed` y `printable`).

## 10 de diciembre de 2026 · Compartir el día

Punto 3 de «Reto de Adviento 2026 · Mejoras» (Rodrigo).
- Compartir al terminar el día, con la pantalla «Invita a otra familia» y la imagen 9:16 para historias.
- Ícono de compartir arriba a la derecha en las pantallas finales (a la altura de la X).
- La imagen con el estilo del handoff de Adviento (noche, logo, Teodoro con los tesoros, logo de Theo).
