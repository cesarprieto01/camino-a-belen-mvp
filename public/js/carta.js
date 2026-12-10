// La carta de Teodoro: el gran final del reto (lienzo «Gran final · 26 días», opción B). Reemplaza al final de 3 pasos.
// Dos momentos:
//  1 · La firma: la primera vez que el niño termina el cuento del día 26 (Nochebuena), aunque le falten días. Teodoro trae
//      una carta SORPRESA (no se dice para quién es) y el niño la firma sin leerla: todavía no hay números que contar.
//      («sorpresa», nunca «secreto»: feedback de Rodrigo, 24-nov, nada de secretos entre niños y adultos)
//  2 · La sorpresa: justo al terminar el último cuento que le falte, el día que sea (no tiene que volver al 26), o desde el
//      7 de enero con lo que haya hecho. Teodoro entrega la carta al Niño Jesús («¡Era una carta para Jesús!») y se lee,
//      con sus números y su firma; se puede imprimir (A4) o compartir (historia 9:16).
// Entre los dos, el ícono de la carta vive arriba en el mapa, junto a la batería, y cuenta los días del reto por completar.
import { S, save, A, $$, on, find, go, back, ponerDesvio, register, cur, toast, nota, dark, reduced, textEl, replaceText, confetti, vistos, contentDone, stars, fase } from './core.js';
import { DAYS, TYPES, RULES, JUEGOS, IMG, iconOf, hasTrivia } from './data.js';
import { sparkles, goldRain } from './flow.js';
import { teoDice, sonido, motivo, bindMute } from './musica.js';
import { entradaSecreta, botonListo, selloCarta, coreografiaSorpresa, abrirCartaAnim, presionable } from './carta-motion.js'; // coreografía de logro
import { teoAnimado, CARTA as TEO_CARTA, CIERRE as TEO_CIERRE, precargar as precargarAnim } from './teo-anim.js'; // Teodoro trae la carta sorpresa y la entrega al Niño (Lottie)

// ---------- Estado ----------
const C = () => (S.carta ||= { vista: false, firma: null, color: 1, firmadaDia: null, pospuesta: false, saltoFirma: false, abierta: false });
// La carta se revela al completar los 26 días del reto (o desde el 7 de enero con lo que haya hecho). Es la regla del diseño actual:
// Rodrigo pidió «Completa al menos X días»; si el umbral cambia, se ajusta solo aquí (POR CONFIRMAR, 24-nov)
export const DIAS_PARA_ABRIR = 26;
/** El compromiso: Teodoro trae la carta al terminar el día 7 (César, 30-nov; antes era el primer día). Si empezó tarde, al terminar su primer cuento desde el 7. */
export const DIA_COMPROMISO = 7;
const llegoCompromiso = () => { if (C().compromisoVisto) return true; for (let n = DIA_COMPROMISO; n <= 26; n++) if (contentDone(n)) return true; return false; };
const completa = () => vistos() >= DIAS_PARA_ABRIR;
/** Desde el 7 de enero la carta se abre con lo que haya hecho: nadie pierde la carta que firmó. */
const seAbre = () => completa() || fase() === 'recuerdo';
/** Días del reto que le faltan por completar (cuentos sin ver), en orden. */
export const diasPendientes = () => { const p = []; for (let n = 1; n <= 26; n++) if (!contentDone(n)) p.push(n); return p; };
/** Estado del ícono de arriba: oculto (aún no llega el día 26) · firmar · faltan · lista · abierta. */
export function estadoCarta() {
  const c = C();
  if (!c.vista && !c.firma) return llegoCompromiso() ? 'firmar' : 'oculto'; // aparece cuando Teodoro la trae (día 7): si no ha firmado el compromiso, lo invita a firmarlo
  if (c.abierta) return 'abierta';
  if (seAbre()) return 'lista';
  return c.firma ? 'faltan' : 'firmar';
}

// ---------- Textos (español por defecto, como todo el MVP; inglés en panel › Ajustes › Idioma: S.idiomaCarta) ----------
// Regla de César: lo que le falta al niño se dice como días DEL RETO POR COMPLETAR («Completa 4 días más», «Completa el día 11»),
// nunca como espera («te faltan 4 días» se lee «en 4 días se abre»). El texto de la carta es el del lienzo (opción B).
const TXT = {
  es: {
    secreta: ['Teodoro te trae', 'una carta sorpresa'], altSecreta: 'Teodoro sostiene una carta sellada', firmarBtn: 'Firmar la carta',
    firmaT: n => `¡Ahora firma tú, ${n}!`, firmaSub: 'Escribe tu nombre con el dedo', firmaOtra: n => `Firma de nuevo, ${n}`, cambiarFirma: 'Firmar de nuevo', firmaCaja: n => `Firma de ${n}`, borrar: 'Borrar', listo: '¡Listo, firmé!', ahoraNo: 'Ahora no',
    guardadaT: '¡Desbloquea tu sorpresa!', guardadaSub: k => k === 1 ? '¡Ya casi llegas a Belén!' : 'Cada día te acerca a Belén', volverMapa: 'Volver al mapa',
    candado: 'Podrás revelarla al completar el reto de Adviento', revisarT: '¡Completaste el camino!', revisarSub: 'Esta es la carta que firmaste. ¿Vamos a entregársela a Jesús?', siguiente: 'Siguiente', verCarta: 'Ver mi carta',
    invita: n => [n === 1 ? '¡Vamos 1 día juntos!' : `¡Vamos ${n} días juntos!`, '¿Seguimos hasta el final del camino?'] /* los días que lleva de verdad: la invitación puede salir después del 7 (si actualizó la app tarde o empezó tarde) */, firmarCompromiso: 'Firmar mi compromiso',
    compromisoT: () => '¡Firma tu compromiso!', compromisoSub: 'Prometemos llegar juntos al final', tratoT: n => `¡Trato hecho, ${n}!`, tratoS: '¡Seguimos juntos hasta el final! Allí te espera una sorpresa.',
    faltanKicker: k => k === 1 ? '✦ TE FALTA 1 DÍA ✦' : `✦ TE FALTAN ${k} DÍAS ✦`, preparando: 'Preparando…',
    seguir: n => `Ir al día ${n}`, mas: k => `+${k}`,
    logro: n => `¡Lo lograste, ${n}!`, logroSub: d => `Caminaste los ${d} días con Teodoro`,
    momento: n => `¡Llegó el momento, ${n}!`, momentoSub: d => d === 1 ? 'Caminaste 1 día con Teodoro' : `Caminaste ${d} días con Teodoro`,
    altCamina: 'Teodoro, de espaldas, mira el pesebre', altEntrega: 'Teodoro le entrega la carta al Niño Jesús en el pesebre',
    era: '¡La carta era para Jesús!', eraSub: 'Léela en familia', leer: 'Leer la carta',
    querido: 'Querido Jesús:',
    cuerpo: (n, d, llego) => `${n} caminó conmigo <b style="font-weight: 700">${d} ${d === 1 ? 'día' : 'días'}</b> ${llego ? 'hasta' : 'hacia'} Belén para prepararte el corazón. Soy testigo de todo lo que hizo:`,
    filas: { cuentos: v => [v, v === 1 ? 'historia de la Biblia' : 'historias de la Biblia'], juegos: v => [v, v === 1 ? 'juego en familia' : 'juegos en familia'], estrellas: v => [v, v === 1 ? 'estrella ganada' : 'estrellas ganadas'], panes: v => [v, v === 1 ? 'pan para mí en el camino' : 'panes para mí en el camino'], tiempo: v => [v, 'juntos'] },
    cierre: 'Esta Navidad, ilumina nuestros corazones con tu presencia.', cariño: 'Con cariño,', y: 'y',
    histT: (n, d, llego) => llego ? `¡${n} caminó ${d} días hasta Belén!` : `¡${n} caminó ${d} ${d === 1 ? 'día' : 'días'} con Teodoro!`,
    a4: 'CARTA AL NIÑO JESÚS', dibujo: 'Haz aquí un dibujo para Jesús', pie: ['El Adviento más grande del mundo', 'en la app Theo'],
    imprimir: 'Imprimir', compartir: 'Compartir', cerrar: 'Cerrar', volver: 'Volver', salirCarta: 'Volver al camino',
    compartirT: 'Comparte tu carta', imprimirT: 'Imprime tu carta', compartirBtn: 'Compartir', guardarImg: 'Guardar', imprimirBtn: 'Imprimir',
    shareTitulo: 'Una carta para Jesús', shareTxt: (n, d, llego) => llego ? `${n} caminó ${d} días con Teodoro hasta Belén y firmó una carta para Jesús.` : `${n} caminó ${d} días con Teodoro y firmó una carta para Jesús.`,
    archivo: n => `Carta para Jesús - ${n}`,
    guardada: ['Imagen guardada', 'Ya puedes compartirla'],
    toastPospuesta: ['Tu carta te espera en el mapa', 'Fírmala cuando quieras'], firmarDespues: 'Firmar después',
    diaCompleto: (n, k, sig) => [`¡Día ${n} completo!`, k === 1 ? `Solo te falta el día ${sig}` : `Te quedan ${k} días por completar`],
    icono: { firmar: 'Carta sorpresa. Falta tu firma', faltan: (k, dia) => `Carta bloqueada. ${k === 1 ? `Te falta el día ${dia}` : `Te faltan ${k} días`}`, lista: 'Carta lista. Descubre para quién es', abierta: 'Tu carta para Jesús. Leerla otra vez' },
    globo: '¡Tu carta está lista!',
    puente: ['¡Completaste el camino!', 'Teodoro tiene una sorpresa para ti'],
  },
  en: {
    secreta: ['Theodore brings you', 'a surprise letter'], altSecreta: 'Theodore holds a sealed letter', firmarBtn: 'Sign the letter',
    firmaT: n => `Now you sign, ${n}!`, firmaSub: 'Write your name with your finger', firmaOtra: n => `Sign again, ${n}`, cambiarFirma: 'Sign again', firmaCaja: n => `${n}’s signature`, borrar: 'Clear', listo: 'I signed it!', ahoraNo: 'Not now',
    guardadaT: 'Unlock your surprise!', guardadaSub: k => k === 1 ? 'You’re almost in Bethlehem!' : 'Every day brings you closer to Bethlehem', volverMapa: 'Back to the map',
    candado: 'You can reveal it when you complete the Advent challenge', revisarT: 'You finished the journey!', revisarSub: 'This is the letter you signed. Ready to give it to Jesus?', siguiente: 'Next', verCarta: 'See my letter',
    invita: n => [n === 1 ? 'One day together!' : `${n} days together!`, 'Shall we go all the way?'], firmarCompromiso: 'Sign my promise',
    compromisoT: () => 'Sign your promise!', compromisoSub: 'We promise to reach the end together', tratoT: n => `It’s a deal, ${n}!`, tratoS: 'We’ll go all the way together! A surprise is waiting at the end.',
    faltanKicker: k => k === 1 ? '✦ 1 DAY LEFT TO FINISH ✦' : `✦ ${k} DAYS LEFT TO FINISH ✦`, preparando: 'Getting it ready…',
    seguir: n => `Go to day ${n}`, mas: k => `+${k}`,
    logro: n => `You did it, ${n}!`, logroSub: d => `You walked all ${d} days with Theodore`,
    momento: n => `It’s time, ${n}!`, momentoSub: d => d === 1 ? 'You walked 1 day with Theodore' : `You walked ${d} days with Theodore`,
    altCamina: 'Theodore, seen from behind, looks at the manger', altEntrega: 'Theodore gives the letter to Baby Jesus in the manger',
    era: 'The letter was for Jesus!', eraSub: 'Read it together', leer: 'Read the letter',
    querido: 'Dear Jesus,',
    cuerpo: (n, d, llego) => `${n} walked with me for <b style="font-weight: 700">${d} ${d === 1 ? 'day' : 'days'}</b> ${llego ? 'to' : 'on the way to'} Bethlehem to get ready for you. I saw everything ${n} did:`,
    filas: { cuentos: v => [v, v === 1 ? 'Bible story' : 'Bible stories'], juegos: v => [v, v === 1 ? 'family game' : 'family games'], estrellas: v => [v, v === 1 ? 'star earned' : 'stars earned'], panes: v => [v, v === 1 ? 'bread roll for me along the way' : 'bread rolls for me along the way'], tiempo: v => [v, 'together'] },
    cierre: 'This Christmas, light up our hearts with your presence.', cariño: 'With love,', y: 'and',
    histT: (n, d, llego) => llego ? `${n} walked ${d} days to Bethlehem!` : `${n} walked ${d} ${d === 1 ? 'day' : 'days'} with Theodore!`,
    a4: 'A LETTER TO BABY JESUS', dibujo: 'Draw a picture for Jesus here', pie: ['The Biggest Advent in the World', 'on the Theo app'],
    imprimir: 'Print', compartir: 'Share', cerrar: 'Close', volver: 'Back', salirCarta: 'Back to the journey',
    compartirT: 'Share your letter', imprimirT: 'Print your letter', compartirBtn: 'Share', guardarImg: 'Save', imprimirBtn: 'Print',
    shareTitulo: 'A letter to Jesus', shareTxt: (n, d, llego) => llego ? `${n} walked ${d} days to Bethlehem with Theodore and signed a letter to Jesus.` : `${n} walked ${d} days with Theodore and signed a letter to Jesus.`,
    archivo: n => `Letter to Jesus - ${n}`,
    guardada: ['Image saved', 'Now you can share it'],
    toastPospuesta: ['Your letter is waiting on the map', 'Sign it whenever you like'], firmarDespues: 'Sign later',
    diaCompleto: (n, k, sig) => [`Day ${n} done!`, k === 1 ? `Only day ${sig} left` : `${k} more days to complete`],
    icono: { firmar: 'Surprise letter. It needs your signature', faltan: (k, dia) => `Locked letter. ${k === 1 ? `Day ${dia} left` : `${k} days left`}`, lista: 'Your letter is ready. Find out who it’s for', abierta: 'Your letter to Jesus. Read it again' },
    globo: 'Your letter is ready!',
    puente: ['You finished the journey!', 'Teodoro has a surprise for you'],
  },
};
const ingles = () => S.idiomaCarta === 'en'; // la carta va en español; el inglés se elige en panel › Ajustes › Idioma
const tx = () => TXT[ingles() ? 'en' : 'es'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nombre = () => esc(S.nombre || 'Lucía');

// ---------- Números de la carta ----------
/** Lo que hizo en el camino. El tiempo se calcula con la duración de cada contenido (la app real lo mide). */
export function numerosCarta() {
  let estrellas = 0, minutos = 0;
  const sorpresas = Object.keys(RULES.sorpresa).filter(d => S.sorpresas[d] === 'hecha').length;
  for (let n = 0; n <= 26; n++) {
    estrellas += stars(n);
    if (contentDone(n)) minutos += TYPES[DAYS[n]?.type]?.min || 5;
    if (hasTrivia(n) && S.completos[n]?.trivia) minutos += 3;
  }
  minutos += sorpresas * 6;
  const juegos = sorpresas + Object.keys(JUEGOS).filter(n => contentDone(+n)).length;
  return { cuentos: vistos(), juegos, estrellas, panes: S.panes, minutos };
}
const horas = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
/** La estrella dorada del mapa (map.js), la misma que gana en cada trivia. */
const ESTRELLA = 'M7.5 1.1875 9.4125 5.25 13.8125 5.7875 10.5625 8.83125 11.4188 13.225 7.5 11.0438 3.58125 13.225 4.4375 8.83125 1.1875 5.7875 5.5875 5.25Z';
const icoEstrella = px => `<svg aria-hidden="true" width="${px}" height="${px}" viewBox="0 0 15 15" style="flex: none"><path d="${ESTRELLA}" fill="#F7C948" stroke="#E0A63A" stroke-width=".56" stroke-linejoin="round"/><path d="M7.5 2.875 8.6875 5.4375 10.3125 5.625 8.25 6.3125Z" fill="#FFF3C4" opacity=".85"/></svg>`;
// solo íconos que usa hoy el MVP: los de los días del mapa, la estrella dorada y el pan (la lámpara y el mapa viejo ya no van)
const ICONOS = { cuentos: 'assets/dia-icono/pergamino.webp', juegos: 'assets/dia-icono/rompecabezas.webp', estrellas: null, panes: () => A(IMG.pan), tiempo: 'assets/dia-icono/vela.webp' };
function filasHTML(px = 30, fs = 16, num = 20, gap = 6, color = '#06325A') {
  const v = numerosCarta(), t = tx().filas;
  return ['cuentos', 'juegos', 'estrellas', 'panes', 'tiempo'].filter(k => (k === 'tiempo' ? v.minutos : v[k]) > 0).map((k, i) => {
    const [n, txt] = t[k](k === 'tiempo' ? horas(v.minutos) : v[k]);
    const ico = k === 'estrellas' ? icoEstrella(px) : `<img alt="" src="${typeof ICONOS[k] === 'function' ? ICONOS[k]() : ICONOS[k]}" style="width: ${px}px; height: ${px}px; object-fit: contain; flex: none">`;
    return `<div class="carta-fila" style="display: flex; align-items: center; gap: 10px; margin-top: ${i ? gap : 0}px">${ico}<div style="font-size: ${fs}px; line-height: ${Math.round(fs * 1.4)}px; color: ${color}"><b style="font-weight: 700; font-size: ${num}px">${n}</b> ${txt}</div></div>`;
  }).join('');
}
/** La fecha de la carta: el día en que la firmó (24 dic = Nochebuena, 25 = Navidad). */
function fechaCarta() {
  const d = C().firmadaDia ?? Math.min(S.hoy, 26), es = !ingles();
  if (d === 26) return es ? 'Nochebuena, 2026' : 'Christmas Eve, 2026';
  if (d === 27) return es ? 'Navidad, 2026' : 'Christmas Day, 2026';
  const fecha = new Date(2026, 10, 29 + d - 1);
  const mes = fecha.toLocaleDateString(es ? 'es' : 'en', { month: 'long' });
  return es ? `${fecha.getDate()} de ${mes}, ${fecha.getFullYear()}` : `${mes[0].toUpperCase() + mes.slice(1)} ${fecha.getDate()}, ${fecha.getFullYear()}`;
}

/** Viste una carta (B3, historia o A4) con el nombre, los días, los 5 números, la fecha y la firma real. */
function vestirCarta(root, { px = 30, fs = 16, num = 20, gap = 6, firmaAlto = 40 } = {}) {
  const t = tx();
  replaceText(root, /Lucía/g, S.nombre || 'Lucía');
  const fecha = textEl(root, /Nochebuena, 2026/); if (fecha) fecha.textContent = fechaCarta();
  const querido = textEl(root, /^Querido Jesús:$/); if (querido) querido.textContent = t.querido;
  const cuerpo = [...root.querySelectorAll('div')].find(d => /caminó conmigo/.test(d.textContent) && d.querySelector('b') && d.children.length <= 2 && !d.querySelector('img'));
  if (cuerpo) cuerpo.innerHTML = t.cuerpo(nombre(), vistos(), completa());
  // las filas de números: el contenedor que tiene las filas con ícono
  const filas = [...root.querySelectorAll('div')].find(d => d.children.length >= 3 && [...d.children].every(c => c.style.display === 'flex' && c.querySelector('img')));
  if (filas) filas.innerHTML = filasHTML(px, fs, num, gap, filas.querySelector('div > div')?.style.color || '#06325A');
  const cierre = textEl(root, /^Esta Navidad, ilumina/); if (cierre) cierre.textContent = t.cierre;
  const cariño = textEl(root, /^Con cariño,$/); if (cariño) cariño.textContent = t.cariño;
  const a4 = textEl(root, /^CARTA AL NIÑO JESÚS$/); if (a4) a4.textContent = t.a4;
  const dibujo = textEl(root, /^Haz aquí un dibujo para Jesús$/); if (dibujo) dibujo.textContent = t.dibujo;
  const hist = textEl(root, /caminó \d+ días hasta Belén!$/); if (hist) hist.textContent = t.histT(S.nombre || 'Lucía', vistos(), completa());
  const pie = [...root.querySelectorAll('div')].find(d => /^El Adviento más grande del mundo/.test(d.textContent.trim()) && d.children.length <= 2);
  if (pie) pie.innerHTML = `${esc(t.pie[0])} · <b style="font-weight: 700">${esc(t.pie[1])}</b>`;
  // la firma del niño: su trazo real (si firmó) en lugar del nombre escrito
  const firma = C().firma;
  const escrito = [...root.querySelectorAll('span')].find(s => /Gloria Hallelujah/.test(s.style.fontFamily) && s.textContent.trim() === (S.nombre || 'Lucía'));
  if (firma && escrito) {
    const img = document.createElement('img'); img.src = firma; img.alt = `Firma de ${S.nombre}`;
    img.style.cssText = `height: ${firmaAlto}px; width: auto; max-width: ${firmaAlto * 3.6}px; object-fit: contain; display: block; transform: rotate(-3deg)`;
    escrito.replaceWith(img);
  }
  const y = [...root.querySelectorAll('span')].find(s => s.textContent.trim() === 'y'); if (y) y.textContent = t.y;
}

// ---------- Entrada única: decide qué momento toca ----------
export function abrirCarta(anim = 'fade', opts = {}, params = {}) {
  const c = C();
  if (!c.vista) precargarCarta(); // la carta sorpresa viene: que Teodoro y el fondo estén bajados
  else if (seAbre() && !c.abierta) precargarCierre(); // la sorpresa viene: la entrega al Niño y su fondo
  // el día 26 Teodoro trae la carta (la primera vez); si ya la firmó al unirse, desde ahí la ve
  // antes del día 26 y sin firma: tocarla en el mapa abre la invitación de Teodoro a firmar el compromiso
  if (!c.vista && !c.firma && !params.nochebuena && !contentDone(26) && llegoCompromiso()) return go('cartaSecreta', { ...params, compromiso: true }, anim, opts);
  if (!c.vista && (!c.firma || params.nochebuena)) return go('cartaSecreta', params, anim, opts);
  if (!seAbre()) return go(c.firma ? 'cartaGuardada' : 'cartaFirma', params, anim, opts); // bloqueada (o le falta firmar)
  if (!c.firma && !c.saltoFirma) return go('cartaFirma', { ...params, antesDeAbrir: true }, anim, opts);
  if (c.abierta) return go('carta', params, anim, opts);
  // terminó: primero vuelve a ver la carta que firmó (puede firmar de nuevo) y con «Siguiente» se la entrega a Jesús
  return go(c.firma && !c.revisada ? 'cartaGuardada' : 'cartaSorpresa', params, anim, opts);
}
/** Al terminar un cuento: si era el último que faltaba, la sorpresa queda pendiente y el día sigue normal (completado, trivia, juego);
 *  cuando el día termina de verdad, el desvío entra al final. Si no era el último, «¡Uno menos!». true = ya navegó. */
export function trasCuento(n) {
  const c = C();
  // el día 7 (o su primer cuento desde el 7 si empezó tarde): al terminarlo Teodoro lo invita a firmar su compromiso en la carta (César, 30-nov)
  if (!c.firma && !c.compromisoVisto && n >= DIA_COMPROMISO && n <= 25 && fase() !== 'recuerdo') { c.compromisoPendiente = true; save(); precargarCarta(); }
  if (!c.vista || c.abierta || n === 26) return false;
  if (completa()) { c.sorpresaPendiente = true; save(); precargarCierre(); return false; }
  const pend = diasPendientes(), k = pend.length; if (k > 0 && k <= 25) { const [a, b] = tx().diaCompleto(n, k, pend[0]); setTimeout(() => toast(a, b), 900); }
  return false;
}
const alMapa = () => go('mapa', {}, 'down', { replace: true });
// el día que completaba el reto terminó (vuelve al mapa, a «Mañana seguimos» o a una pestaña): entra al final, con el puente
const FIN_DEL_DIA = new Set(['mapa', 'cerrado', 'hoy', 'teodoro', 'mundos']);
ponerDesvio(name => {
  const c = S.carta; if (!FIN_DEL_DIA.has(name) || /^carta/.test(cur?.name || '')) return null;
  if (c?.compromisoPendiente) { c.compromisoPendiente = false; c.compromisoVisto = true; save(); if (!c.firma) return ['cartaSecreta', { compromiso: true }, 'fade', { replace: true }]; }
  if (!c?.sorpresaPendiente) return null;
  c.sorpresaPendiente = false; save();
  if (c.abierta || !seAbre()) return null;
  if (c.firma && !c.revisada) return ['cartaGuardada', { fin: true }, 'fade', { replace: true }];
  return [c.firma || c.saltoFirma ? 'cartaSorpresa' : 'cartaFirma', c.firma || c.saltoFirma ? { puente: true } : { antesDeAbrir: true }, 'fade', { replace: true }];
});
const entra = (el, { de = 'translateY(18px)', t = '', ms = 520, delay = 0 } = {}) => {
  if (!el || reduced()) return;
  el.animate([{ opacity: 0, transform: `${t} ${de}`.trim() }, { opacity: 1, transform: t || 'none' }], { duration: ms, delay, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
};
/** Un título en una sola línea: baja la letra lo justo para que quepa (nombres largos, inglés). */
function caber(el, max = 342) {
  if (!el) return; el.dataset.fs ??= el.style.fontSize || getComputedStyle(el).fontSize; // el tamaño del lienzo (34 px), una sola vez
  el.style.fontSize = el.dataset.fs; el.style.whiteSpace = 'nowrap';
  const fs = parseFloat(el.dataset.fs), w = el.scrollWidth;
  if (w > max) el.style.fontSize = Math.max(22, fs * max / w).toFixed(1) + 'px';
}
const imgAlt = (root, re) => $$(root, 'img').find(i => re.test(i.alt || ''));
const ponerTitulo = (el, lineas) => { if (!el) return; const hijos = [...el.children]; if (hijos.length >= 2 && lineas.length === 2) { hijos[0].textContent = lineas[0]; hijos[1].textContent = lineas[1]; } else el.innerHTML = lineas.map(esc).join('<br>'); el.setAttribute('aria-label', lineas.join(' ')); };
const boton = (root, txt, nuevo) => { const b = find(root, txt); const s = b && [...b.querySelectorAll('span')].pop(); if (s) s.textContent = nuevo; else if (b) b.lastChild.textContent = nuevo; b?.setAttribute('aria-label', nuevo); return b; };
/** Botones como los del resto de Adviento (medidos en el MVP): principal amarillo plano 56 px, radio 18, Neue Montreal 700 19 px
 *  en #0B748A, sin sombra; secundario transparente con aro de 1,5 px, 50 px, 16 px. Uno solo va a 727; dos, a 693 y 755. */
function estiloMVP(b, tipo, top, { left = 19, right = 19 } = {}) {
  if (!b) return;
  const d = dark(), prim = tipo === 'prim', color = prim ? '#0B748A' : d ? '#FFFFFF' : '#0B748A';
  Object.assign(b.style, { left: left + 'px', right: right + 'px', top: top + 'px', height: prim || tipo === 'par' ? '56px' : '50px', borderRadius: '18px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
    background: prim ? '#F5DB78' : d ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.38)', boxShadow: prim ? 'none' : `inset 0 0 0 1.5px ${d ? 'rgba(255,255,255,.55)' : '#1E8DA5'}`,
    fontFamily: "'Neue Montreal', Mulish, system-ui, sans-serif", fontWeight: '700', fontSize: prim ? '19px' : tipo === 'par' ? '18px' : '16px', color, textDecoration: 'none' });
  b.classList.add('carta-toque'); if (!prim) b.classList.add('carta-vidrio'); presionable(b);
  b.querySelectorAll('span').forEach(x => { x.style.color = color; });
  b.querySelectorAll('svg').forEach(x => { x.setAttribute('stroke', color); x.setAttribute('width', '20'); x.setAttribute('height', '20'); });
}
// el cielo de Mundos (nubes de día; nubes y estrellas de noche) en lugar de los rayos del lienzo, con bruma arriba y abajo para leer
const CIELO = { claro: 'assets/e61f3266236935daf349df4ae724951b.webp', oscuro: 'assets/83988f1014aa164cda81619d4d403dd2.webp' };
// la carta sorpresa (23-nov, Drive «teo_carta/FONDO»): el pesebre bajo la estrella a la izquierda y el camino que sube hasta él, de día
// y de noche (1024 × 1536). Se recorta por los lados al 8 % para que el pesebre quede entero
const FONDO_CARTA = { claro: 'assets/carta/fondo-entrega-dia.webp', oscuro: 'assets/carta/fondo-entrega-noche.webp', pos: '8% 50%' };
/** Teodoro con el sobre (Lottie) y el fondo del pesebre: se bajan mientras ve el video del día 26 (flow.js), así la carta sorpresa entra lista. */
export function precargarCarta() { precargarAnim(TEO_CARTA); [FONDO_CARTA.claro, FONDO_CARTA.oscuro].forEach(src => { new Image().src = src; }); }
// la sorpresa (23-nov, Drive «07 Pantalla de cierre (pesebre)»): cielo, colinas y un claro de tierra donde se para el pesebre de la
// animación, con el camino que llega a él desde abajo a la izquierda (941 × 1672). «claro»: el centro del claro, en px del dibujo
const FONDO_CIERRE = { claro: 'assets/carta/fondo-cierre-dia.webp', oscuro: 'assets/carta/fondo-cierre-noche.webp', w: 941, h: 1672, centro: [578, 897], ancho: 665,
  cielo: { claro: 'rgb(107,185,248)', oscuro: 'rgb(64,132,225)' } }; // el claro mide ~665 × 150; «cielo»: el color del borde de arriba del dibujo
/** La sorpresa: el pesebre de la animación llena el claro del fondo. La escena del final (Teodoro junto al Niño y el pesebre) cabe entera
 *  con 12 px a cada lado, la estrella queda justo bajo el subtítulo y el fondo se escala para que el claro mida lo mismo que la paja y
 *  quede debajo de ella; la franja de arriba que queda se rellena con su mismo cielo (fundido). */
function encuadrarCierre(root, img, arriba) {
  const W = root.clientWidth || 390, H = root.clientHeight || 844, F = FONDO_CIERRE, P = TEO_CIERRE.paja, [e0, e1] = TEO_CIERRE.escena;
  const kk = (W - 24) / (e1 - e0), izq = W / 2 - (e0 + e1) / 2 * kk;           // la escena final entera, centrada
  const s = Math.max(H / F.h, P.ancho * kk / F.ancho);                           // el claro tan ancho como la paja (sin huecos abajo)
  const px = izq + P.cx * kk, cy = arriba + P.cy * kk;                            // el centro de la paja en pantalla
  const x0 = Math.min(0, Math.max(W - F.w * s, px - F.centro[0] * s)), y0 = cy - F.centro[1] * s;
  if (img) Object.assign(img.style, { width: F.w * s + 'px', height: F.h * s + 'px', left: x0 + 'px', top: y0 + 'px', objectFit: 'fill' });
  if (img && y0 > 0) { // la franja de arriba: el mismo cielo del borde del dibujo, fundido sobre él para que no se vea la unión
    const c = F.cielo[dark() ? 'oscuro' : 'claro'], tapa = document.createElement('div'); tapa.className = 'carta-cielo-tapa'; tapa.setAttribute('aria-hidden', 'true');
    const f = c.replace('rgb(', 'rgba(').replace(')', ''); // fundido largo y en curva: sin borde visible donde empieza el dibujo
    tapa.style.cssText = `height: ${y0 + 160}px; background: linear-gradient(180deg, ${c} 0, ${c} ${y0}px, ${f},.8) ${y0 + 30}px, ${f},.5) ${y0 + 70}px, ${f},.22) ${y0 + 110}px, ${f},.06) ${y0 + 140}px, ${f},0) ${y0 + 160}px)`;
    img.after(tapa);
  }
  return { kk, izq };
}
/** La entrega al Niño y su fondo: se bajan cuando la carta ya se puede abrir (abrirCarta), antes de la sorpresa. */
function precargarCierre() { precargarAnim(TEO_CIERRE); [FONDO_CIERRE.claro, FONDO_CIERRE.oscuro].forEach(src => { new Image().src = src; }); }
/** Fuera del lienzo lo que el fondo ya trae: los resplandores cálidos, los destellos sueltos y (si se pide) el pesebre dibujado. */
function limpiarLienzo(contenedor, { pesebre = true } = {}) {
  [...(contenedor?.children || [])].forEach(el => { const st = el.getAttribute('style') || '';
    if ((el.tagName === 'DIV' && !el.className && /radial-gradient/.test(st) && /border-radius: 50%/.test(st)) || (el.tagName.toLowerCase() === 'svg' && /position: absolute/.test(st)) || (pesebre && el.tagName === 'IMG' && /^El pesebre/.test(el.alt || ''))) el.remove(); });
}
function cielo(root, { src = CIELO[dark() ? 'oscuro' : 'claro'], pos = '50% 50%', bruma: claseBruma = 'carta-bruma' } = {}) {
  const hijos = [...root.children];
  const img = hijos.find(e => e.tagName === 'IMG' && /object-fit: cover/.test(e.getAttribute('style') || ''));
  if (img) { img.src = src; img.alt = ''; img.style.objectPosition = pos; }
  // fuera las capas del lienzo que tapaban el cielo (el degradado opaco y los rayos); quedan los resplandores cálidos
  hijos.forEach(e => { const st = e.getAttribute('style') || ''; if (e.getAttribute('aria-hidden') === 'true' && (/repeating-conic-gradient/.test(st) || /inset: 0/.test(st) && /#B9E6F4|#0C244C|rgba\(255,255,255,\.35\)|rgba\(0,8,43,\.15\)/.test(st))) e.remove(); });
  const bruma = document.createElement('div'); bruma.className = claseBruma; bruma.setAttribute('aria-hidden', 'true');
  if (img) img.after(bruma); else root.prepend(bruma);
  return { img, bruma };
}

/** La barra de arriba de la carta: a la izquierda «Volver» (a la pantalla anterior; sin el video del día 26 de por medio; si no hay,
 *  al mapa); a la derecha «Cerrar» (al mapa) y, a su izquierda, la música y la voz de Teodoro (encender/silenciar). Los tres de vidrio. */
const cerrarX = root => {
  const x = find(root, 'Cerrar'); if (!x) return;
  x.classList.add('carta-x', 'carta-toque'); presionable(x); x.setAttribute('aria-label', tx().cerrar); on(root, x, alMapa);
  const color = x.querySelector('svg')?.getAttribute('stroke') || 'currentColor';
  const copia = () => { const b = x.cloneNode(true); b.removeAttribute('data-bound'); x.after(b); presionable(b); return b; };
  // volver: la misma pastilla de vidrio, a la izquierda (donde estaba la X)
  const v = copia(); v.setAttribute('aria-label', tx().volver);
  v.querySelector('svg').innerHTML = '<path d="m15 18-6-6 6-6"/>';
  on(root, v, () => back('mapa', 'back', ['reproductor']));
  // la X a la derecha y el sonido a su izquierda (10 px entre los dos)
  Object.assign(x.style, { left: 'auto', right: '14px' });
  const m = document.createElement('button'); m.type = 'button'; m.className = x.className; m.style.cssText = x.style.cssText; Object.assign(m.style, { right: '68px', border: '0', padding: '0', color });
  x.before(m); presionable(m); bindMute(m);
  m.querySelector('svg')?.setAttribute('width', '22'); m.querySelector('svg')?.setAttribute('height', '22');
};

// ---------- 1 · La carta sorpresa (B2) ----------
register('cartaSecreta', {
  file: () => dark() ? 'CARTA-2-oscuro' : 'CARTA-2',
  noScroll: true,
  mount(root, p, layer) {
    const c = C(), t = tx(), primera = !c.vista && !p.compromiso;
    if (!p.compromiso) { c.vista = true; save(); }
    // el pesebre bajo la estrella, de día o de noche (23-nov), con una bruma suave solo detrás del título
    const fondo = cielo(root, { src: FONDO_CARTA[dark() ? 'oscuro' : 'claro'], pos: FONDO_CARTA.pos, bruma: 'carta-bruma carta-bruma-fondo' });
    limpiarLienzo(fondo.img?.parentElement);
    const titulo = [...root.querySelectorAll('div')].find(d => /Teodoro le trae/.test(d.textContent) && d.children.length <= 3);
    const inv = t.invita(Math.max(1, vistos())); ponerTitulo(titulo, p.compromiso ? inv : t.secreta); titulo?.classList.add('carta-titulo-fondo'); // se lee sobre el dibujo
    // el compromiso con dos pesos: la celebración en Medium y la pregunta en Bold (César, 30-nov)
    if (titulo && p.compromiso) { titulo.innerHTML = `<span class="carta-t-suave">${esc(inv[0])}</span><br><span class="carta-t-fuerte">${esc(inv[1])}</span>`; titulo.setAttribute('aria-label', inv.join(' ')); }
    // Teodoro es el protagonista (Lottie): grande, sobre el camino, con los pies sobre el botón. La imagen fija queda escondida por si no carga
    const quieto = imgAlt(root, /^Teodoro/); if (quieto) { quieto.alt = t.altSecreta; quieto.style.visibility = 'hidden'; }
    const capa = document.createElement('div'); capa.className = 'carta-teo-capa'; capa.setAttribute('role', 'img'); capa.setAttribute('aria-label', t.altSecreta);
    fondo.bruma.after(capa);
    const ubic = { cx: 206, pies: 708, alto: 420 }, k = ubic.alto / TEO_CARTA.pie;
    const sobre = { x: ubic.cx + (TEO_CARTA.sobre[0] - TEO_CARTA.x) * k, y: ubic.pies + (TEO_CARTA.sobre[1] - TEO_CARTA.suelo) * k };
    let anim = null;
    const enBucle = () => { if (!anim) return; anim.loop = true; anim.playSegments(TEO_CARTA.bucle, true); };
    teoAnimado(capa, TEO_CARTA, { ...ubic, loop: false, autoplay: false, clase: 'carta-teo' }).then(r => {
      if (!r) { if (quieto) quieto.style.visibility = ''; return; }
      if (!root.isConnected) return;
      anim = r.anim; const caja = r.caja; caja.style.opacity = '1';
      if (reduced()) { anim.goToAndStop(40, true); return; } // con menos movimiento: quieto, ya con el sobre en la mano
      // sube a su sitio y, la primera vez, saca el sobre y te lo ofrece; si vuelve, ya lo tiene en la mano
      caja.animate([{ opacity: 0, translate: '0px 40px', scale: '.96' }, { opacity: 1, translate: '0px -6px', scale: '1', offset: .6 }, { opacity: 1, translate: '0px 0px', scale: '1' }],
        { duration: 620, easing: 'cubic-bezier(.2,.75,.35,1)' });
      if (!primera) return enBucle();
      anim.loop = false;
      const ofrece = () => {
        if (anim.currentFrame < TEO_CARTA.ofrece) return;
        anim.removeEventListener('enterFrame', ofrece);
        // el sobre que ofrece brilla un instante, con su campanita
        const ch = document.createElement('div'); ch.className = 'cm-chispa'; ch.setAttribute('aria-hidden', 'true'); ch.style.cssText = `left: ${sobre.x}px; top: ${sobre.y}px`;
        ch.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#FFFFFF" d="M12 0c.9 6.6 4.8 10.6 12 12-7.2 1.4-11.1 5.4-12 12-.9-6.6-4.8-10.6-12-12C7.2 10.6 11.1 6.6 12 0Z"/></svg>';
        root.append(ch);
        ch.animate([{ opacity: 0, scale: '.2', rotate: '-30deg' }, { opacity: 1, scale: '1.1', rotate: '15deg', offset: .45 }, { opacity: 0, scale: '.4', rotate: '60deg' }], { duration: 760, easing: 'cubic-bezier(.3,.6,.4,1)' }).finished.then(() => ch.remove(), () => ch.remove());
        sonido('estrella', 2);
      };
      anim.addEventListener('enterFrame', ofrece);
      anim.addEventListener('complete', function sigue() { anim.removeEventListener('complete', sigue); enBucle(); });
      setTimeout(() => anim.playSegments([0, TEO_CARTA.bucle[0]], true), 520); // cuando ya subió
    });
    // tocar la pantalla durante la entrada: Teodoro ya con el sobre en la mano
    root.addEventListener('pointerdown', () => { if (anim && !anim.loop && !reduced()) enBucle(); }, { once: true });
    const b = boton(root, 'Leer la carta', t.firmarBtn);
    // el ícono del botón: una pluma, no un sobre (aquí se firma, no se lee)
    const svg = b?.querySelector('svg'); if (svg) svg.innerHTML = '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>';
    estiloMVP(b, 'prim', 727);
    if (b && p.compromiso) { b.querySelector('span') ? b.querySelector('span').textContent = t.firmarCompromiso : (b.lastChild.textContent = t.firmarCompromiso); b.setAttribute('aria-label', t.firmarCompromiso); }
    else if (b && c.firma) { b.querySelector('span') ? b.querySelector('span').textContent = t.verCarta : (b.lastChild.textContent = t.verCarta); b.setAttribute('aria-label', t.verCarta); }
    if (b) on(root, b, () => p.compromiso ? go('cartaFirma', { compromiso: true }, 'push') : c.firma ? abrirCarta('push') : go('cartaFirma', {}, 'push'));
    cerrarX(root);
    // la ambiental de la trivia suena desde que entra (no se retiene): las campanas y la voz van encima, y la voz la aparta sola mientras habla
    if (primera && p.nochebuena && fase() !== 'recuerdo') teoDice('nochebuena', { tras: motivo('nochebuena', 1.2) + 0.2 });
    entradaSecreta({ root, layer, titulo, teo: null, boton: b, primera }); // el título, la lluvia dorada y el latido del botón (Teodoro va aparte)
  },
});

// ---------- 1 · La firma (B2.5) ----------
register('cartaFirma', {
  file: () => dark() ? 'CARTA-3-oscuro' : 'CARTA-3',
  noScroll: true,
  async mount(root, p, layer) {
    const c = C(), t = tx(); cielo(root);
    const titulo = textEl(root, /^¡Ahora firma tú/); if (titulo) { titulo.textContent = p.compromiso ? t.compromisoT(S.nombre) : p.rehacer ? t.firmaOtra(S.nombre) : t.firmaT(S.nombre); caber(titulo); }
    const sub = textEl(root, /^Con tu dedo/); if (sub) sub.textContent = p.compromiso ? t.compromisoSub : t.firmaSub;
    const cariño = textEl(root, /^Con cariño,$/); if (cariño && ingles()) cariño.textContent = 'With love,';
    // el rótulo de la caja punteada (no el título: «Firma de nuevo…» también empieza por «Firma de»)
    const etiqueta = [...root.querySelectorAll('div')].find(d => /^Firma de /.test(d.textContent.trim()) && /dashed/.test(d.parentElement?.getAttribute('style') || ''));
    if (etiqueta) etiqueta.textContent = t.firmaCaja(S.nombre);
    const caja = etiqueta?.parentElement;
    const listo = boton(root, '¡Listo, firmé!', t.listo), no = boton(root, 'Ahora no', p.rehacer ? t.ahoraNo : t.firmarDespues); // la primera firma puede quedar para después; al firmar de nuevo, «Ahora no» vuelve sin cambiar nada
    estiloMVP(listo, 'prim', 689); estiloMVP(no, 'sec', 755);
    cerrarX(root);
    const habilitar = si => { if (listo) botonListo(listo, si); }; // apagado → encendido con un pop corto (carta-motion.js)
    habilitar(false);
    let f = null;
    try {
      const m = await import('./firma.js');
      // la muestra pintada del lienzo (el nombre escrito, el corazón y el punto) sale: ahí firma el niño
      // fuera la muestra del lienzo: el nombre escrito, el corazón y el punto (quedan la línea base y el rótulo)
      [...(caja?.children || [])].forEach(el => { if (el === etiqueta) return; const st = el.getAttribute('style') || ''; if (/Gloria Hallelujah/.test(st) || el.querySelector?.('svg') || el.tagName.toLowerCase() === 'svg' || /border-radius: 50%/.test(st)) el.remove(); });
      const controles = find(root, 'Borrar')?.parentElement;
      const enIngles = ingles();
      // 3 tintas del reto que contrastan sobre el papel: azul noche (los textos), verde (las rayas del sobre) y rojo lacre (el sello)
      const colores = (enIngles ? [['blue', '#06325A'], ['green', '#0A7A3F'], ['red', '#B83A33']] : [['azul', '#06325A'], ['verde', '#0A7A3F'], ['rojo', '#B83A33']]).map(([nombre, valor]) => ({ nombre, valor }));
      // recolorear: false → cada trazo guarda su color: cambiar de tinta no toca lo ya escrito
      f = m.crearFirma(caja, { colores, color: Math.min(c.color ?? 0, 2), recolorear: false, oscuro: dark(), nombre: S.nombre, onCambio: vacia => habilitar(!vacia),
        etiqueta: v => enIngles ? `${S.nombre}’s signature: ${v ? 'empty' : 'signed'}` : `Firma de ${S.nombre}: ${v ? 'vacía' : 'firmada'}` });
      f.escuchar?.(st => { if (st && c.color !== st.color) { c.color = st.color; save(); } }); // recuerda el color elegido
      if (controles && m.pintarControles) {
        controles.innerHTML = ''; controles.style.justifyContent = 'stretch';
        m.pintarControles(controles, f, colores, { goma: false, simple: true, textos: enIngles ? { colores: 'Ink color', color: n => `${n} ink`, deshacer: 'Undo', borrar: 'Clear all' } : { colores: 'Color de la tinta', color: n => `Tinta ${n}`, deshacer: 'Deshacer', borrar: 'Borrar todo' } });
      }
    } catch (e) { console.warn('firma', e); nota('Firma', 'El lienzo de firma no cargó'); habilitar(true); }
    const volver = () => go(p.rehacer, { recien: false }, 'fade', { replace: true }); // firmar de nuevo: vuelve a la carta o a «¡Carta firmada!»
    if (p.rehacer) { const x = find(root, 'Cerrar'); if (x) { const x2 = x.cloneNode(true); x.replaceWith(x2); x2.setAttribute('aria-label', t.ahoraNo); on(root, x2, volver); } }
    if (listo) on(root, listo, () => {
      if (f && f.vacia()) return;
      c.firma = f ? f.png({ recorte: true }) : null; c.pospuesta = false; if (!p.rehacer && !p.compromiso) c.firmadaDia = Math.min(S.hoy, 39); if (p.compromiso) c.compromiso = true; save();
      sonido('acierto'); try { navigator.vibrate?.(20); } catch { /* */ }
      if (p.compromiso) return trato(root, layer, t, () => go('mapa', {}, 'fade', { replace: true })); // Teodoro: «¡Trato hecho!» y al mapa (la carta queda junto al pesebre)
      if (p.rehacer) return go(p.rehacer, { firmaNueva: true }, 'fade', { replace: true });
      seAbre() ? go('cartaSorpresa', {}, 'fade', { replace: true }) : go('cartaGuardada', { recien: true }, 'fade', { replace: true });
    });
    if (no && p.compromiso) on(root, no, () => { alMapa(); const [x, y] = t.toastPospuesta; setTimeout(() => toast(x, y), 500); }); // firma después: la carta queda en el mapa con su punto
    else if (no && p.rehacer) on(root, no, volver);
    else if (no) on(root, no, () => {
      if (seAbre()) { c.saltoFirma = true; save(); go('cartaSorpresa', {}, 'fade', { replace: true }); return; }
      c.pospuesta = true; save(); alMapa(); const [a, b] = t.toastPospuesta; setTimeout(() => toast(a, b), 500);
    });
    if (layer) layer.addEventListener('transitionend', () => {}, { once: true });
    root.__firma = f;
  },
  dismiss: () => cur?.params?.compromiso ? alMapa() : cur?.params?.rehacer ? go(cur.params.rehacer, {}, 'fade', { replace: true }) : alMapa(),
});
/** «¡Trato hecho!»: Teodoro le dice al niño que firmó su compromiso (el día 7); se va solo o al tocar. */
function trato(root, layer, t, luego) {
  const pu = document.createElement('div'); pu.className = 'carta-puente'; pu.setAttribute('role', 'status');
  pu.innerHTML = `<img class="carta-trato-teo" src="${A('345591e97560d37b84ead12837ff9c75')}" alt=""><div class="carta-puente-t">${esc(t.tratoT(S.nombre))}</div><div class="carta-puente-s">${esc(t.tratoS)}</div>`;
  root.append(pu); goldRain(layer); teoDice('sello', { tras: .3 });
  if (!reduced()) { pu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); [...pu.children].forEach((el, i) => el.animate([{ opacity: 0, translate: '0 14px', scale: '.94' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 520, delay: 100 + i * 140, easing: 'cubic-bezier(.2,.75,.35,1)', fill: 'backwards' })); }
  let ido = false; const irse = () => { if (ido) return; ido = true; luego(); };
  pu.addEventListener('pointerdown', irse, { once: true }); setTimeout(irse, 3200);
}

// ---------- 1 · Carta guardada: faltan días del reto (pantalla nueva, con el sistema de la firma) ----------
register('cartaGuardada', {
  file: () => dark() ? 'CARTA-3-oscuro' : 'CARTA-3',
  noScroll: true,
  mount(root, p, layer) {
    const c = C(), t = tx(), pend = diasPendientes(), k = pend.length, sig = pend[0], d = dark(); cielo(root);
    const revisar = seAbre(); // terminó: vuelve a ver su carta antes de entregarla; si no, está bloqueada
    if (revisar && (!c.firma || c.abierta)) { setTimeout(() => abrirCarta('fade', { replace: true }), 0); return; }
    const titulo = textEl(root, /^¡Ahora firma tú/), sub = textEl(root, /^Con tu dedo/);
    if (titulo) titulo.textContent = revisar ? t.revisarT : t.guardadaT;
    if (sub) { sub.textContent = revisar ? t.revisarSub : t.guardadaSub(k, sig); Object.assign(sub.style, { left: '30px', right: '30px', fontSize: '18px', lineHeight: '25px', fontWeight: '500' }); }
    const cariño = textEl(root, /^Con cariño,$/); if (cariño) cariño.textContent = t.cariño;
    const etiqueta = [...root.querySelectorAll('div')].find(x => /^Firma de /.test(x.textContent.trim()) && /dashed/.test(x.parentElement?.getAttribute('style') || '')), caja = etiqueta?.parentElement, tarjeta = caja?.closest('div[style*="box-shadow"]');
    // su firma, centrada en la carta (ya firmada: sin la caja punteada)
    if (caja) {
      caja.setAttribute('style', 'position: absolute; left: 20px; right: 20px; top: 92px; bottom: 20px; display: grid; place-items: center');
      caja.innerHTML = c.firma ? `<img alt="${esc(t.firmaCaja(S.nombre))}" src="${c.firma}" style="max-width: 92%; max-height: min(100%, 110px); object-fit: contain">`
        : `<span style="font-family: 'Gloria Hallelujah', cursive; font-size: 44px; line-height: 1; color: #1E8DA5; transform: rotate(-5deg)">${nombre()}</span>`;
    }
    // ¿no le gustó cómo firmó? al final (revisión) tocar la firma o «Firmar de nuevo» vuelve a la firma; bloqueada, la carta no se toca
    if (caja && tarjeta && revisar) {
      caja.classList.add('carta-firma-tocable'); caja.setAttribute('role', 'button'); caja.setAttribute('aria-label', t.cambiarFirma); caja.tabIndex = 0;
      const otra = document.createElement('button'); otra.type = 'button'; otra.className = 'carta-otra-firma carta-toque'; otra.innerHTML = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg><span>${esc(t.cambiarFirma)}</span>`;
      tarjeta.appendChild(otra);
      const rehacer = () => go('cartaFirma', { rehacer: 'cartaGuardada' }, 'fade', { replace: true });
      on(root, caja, rehacer); on(root, otra, rehacer);
    }
    // el sello: la huella del casco de Teodoro (es un burro), derecha, cierra la carta hasta que la abra
    if (tarjeta) {
      const sello = document.createElement('div'); sello.className = 'carta-sello'; sello.setAttribute('aria-hidden', 'true');
      sello.innerHTML = '<svg width="40" height="40" viewBox="0 0 24 24" fill="#FFF6DD" style="transform: rotate(14deg)"><path d="M12 2.6C17.1 2.6 20.6 6.6 20.6 11.9C20.6 15.7 19.5 18.8 18 20.7C17.3 21.6 15.9 21.6 15.3 20.6L15 20C16.2 18.4 17.3 15.6 17.3 12C17.3 8.6 15.1 6 12 6S6.7 8.6 6.7 12C6.7 15.6 7.8 18.4 9 20L8.7 20.6C8.1 21.6 6.7 21.6 6 20.7C4.5 18.8 3.4 15.7 3.4 11.9C3.4 6.6 6.9 2.6 12 2.6Z"/><path d="M12 10.2C12.6 10.2 13 10.6 13.2 11.1L14.8 16.3C15 17 14.5 17.5 13.9 17.3L12 16.7L10.1 17.3C9.5 17.5 9 17 9.2 16.3L10.8 11.1C11 10.6 11.4 10.2 12 10.2Z"/></svg>';
      // bloqueada: un candado sobre el sello hasta completar los días (Rodrigo, 24-nov)
      tarjeta.appendChild(sello);
    }
    // bloqueada: la carta tapada con un velo y el mismo candado de los días bloqueados del mapa; no se ve ni se toca hasta terminar
    if (tarjeta && !revisar) {
      const bl = document.createElement('div'); bl.className = 'carta-bloqueo'; bl.setAttribute('role', 'img'); bl.setAttribute('aria-label', t.candado);
      bl.innerHTML = `<img src="assets/candado.webp" alt=""><span>${esc(t.candado)}</span>`;
      tarjeta.appendChild(bl);
    }
    // los días que faltan, con su ícono del mapa y un rótulo como el «✦ TIEMPO DE NAVIDAD ✦» de Adviento
    const fila = find(root, 'Borrar')?.parentElement;
    let kicker = null;
    if (fila) {
      const muestra = k > 5 ? pend.slice(0, 4) : pend; // una sola fila: hasta 5 días, o 4 y «+N» al final (no baja a otra fila bajo el botón)
      fila.className = 'carta-pendientes'; fila.setAttribute('role', 'list'); fila.setAttribute('aria-label', t.icono.faltan(k, sig));
      // cada día se toca y lleva a ese día en el mapa (tocar = hacer)
      fila.innerHTML = muestra.map(n => `<button type="button" role="listitem" class="carta-dia carta-toque" data-dia="${n}" aria-label="Día ${n}"><img alt="" src="${iconOf(n, d) ? 'assets/' + iconOf(n, d) : A(IMG.estrella)}"><b>${n}</b></button>`).join('') + (k > muestra.length ? `<span role="listitem" class="carta-dia carta-mas" aria-label="${k - muestra.length} días más"><b>${t.mas(k - muestra.length)}</b></span>` : '');
      fila.removeAttribute('style');
      kicker = document.createElement('div'); kicker.className = 'carta-kicker'; kicker.setAttribute('aria-hidden', 'true'); kicker.textContent = t.faltanKicker(k);
      // el rótulo y los días van juntos en un panel de vidrio: se leen sobre cualquier nube del cielo
      const panel = document.createElement('div'); panel.className = 'carta-panel'; fila.replaceWith(panel); panel.append(kicker, fila);
      fila.querySelectorAll('[data-dia]').forEach(b => on(root, b, () => go('mapa', { dia: +b.dataset.dia }, 'down', { replace: true })));
    }
    if (revisar) root.querySelector('.carta-panel')?.remove();
    const listo = boton(root, '¡Listo, firmé!', revisar ? t.siguiente : sig ? t.seguir(sig) : t.cerrar);
    if (listo) { listo.querySelector('svg')?.remove(); on(root, listo, () => revisar ? (c.revisada = true, save(), go('cartaSorpresa', {}, 'fade', { replace: true })) : go('mapa', sig ? { dia: sig } : {}, 'down', { replace: true })); }
    if (revisar && (p.fin || p.recien === undefined) && layer) setTimeout(() => layer.isConnected && goldRain(layer), 300); // terminó el camino: lluvia dorada
    const no = boton(root, 'Ahora no', t.volverMapa); if (no) on(root, no, alMapa);
    estiloMVP(listo, 'prim', 689); estiloMVP(no, 'sec', 755);
    cerrarX(root);
    // reparto vertical: el título, el texto (2 o 3 líneas), la carta, el rótulo y los días, sin hueco antes de los botones
    const ordenar = () => {
      if (!sub || !tarjeta) return;
      // la fila de días termina ~36 px sobre el botón: la carta crece lo que haga falta (entre 220 y 300)
      const y0 = sub.offsetTop + sub.offsetHeight + 22, alto = Math.max(220, Math.min(290, 689 - 24 - 118 - 24 - y0));
      tarjeta.style.top = y0 + 'px'; tarjeta.style.height = alto + 'px';
      const y1 = y0 + alto + 32;
      const panel = root.querySelector('.carta-panel'); if (panel) panel.style.top = (y1 - 8) + 'px';
    };
    ordenar(); document.fonts?.ready.then(() => root.isConnected && ordenar());
    // la firma se escribe sola, el sello cae y golpea (sonido y vibración en el impacto), y entran el panel y los días (carta-motion.js)
    const nueva = !!(p.recien || p.firmaNueva);
    selloCarta({ root, layer, tarjeta, sello: root.querySelector('.carta-sello'), firma: caja?.querySelector('img'), kicker, dias: [...root.querySelectorAll('.carta-dia')], recien: nueva });
    if (nueva) teoDice('sello', { tras: 1.7 }); // «¡Qué buen trabajo!» justo después del golpe del sello
    root.querySelectorAll('.carta-dia, .carta-otra-firma').forEach(el => presionable(el));
  },
  dismiss: () => alMapa(),
});

// ---------- 2 · La sorpresa (B1): Teodoro entrega la carta al Niño Jesús ----------
// La entrega (23-nov): la animación trae el pesebre y a Teodoro caminando hasta él para ofrecerle la carta al Niño; se para sobre el claro
// del fondo. Si no carga, vuelven las imágenes del lienzo (Teodoro de espaldas y el pesebre) y la revelación sigue sin el caminar.
register('cartaSorpresa', {
  file: () => dark() ? 'CARTA-1-oscuro' : 'CARTA-1',
  noScroll: true,
  mount(root, p, layer) {
    const t = tx();
    const fondo = cielo(root, { src: FONDO_CIERRE[dark() ? 'oscuro' : 'claro'], bruma: 'carta-bruma carta-bruma-fondo' });
    limpiarLienzo(fondo.img?.parentElement, { pesebre: false });
    const titulo = textEl(root, /^¡Mira, Lucía!$/), sub = textEl(root, /^Jesús ya nació en Belén$/);
    const todo = completa();
    if (titulo) { titulo.textContent = todo ? t.logro(S.nombre) : t.momento(S.nombre); caber(titulo); }
    if (sub) sub.textContent = todo ? t.logroSub(vistos()) : t.momentoSub(vistos());
    titulo?.classList.add('carta-titulo-fondo'); sub?.classList.add('carta-sub-fondo'); // se leen sobre el dibujo
    // las imágenes del lienzo quedan escondidas: solo vuelven si la animación no carga
    const quietos = [imgAlt(root, /^Teodoro de espaldas/), imgAlt(root, /^El pesebre/)].filter(Boolean);
    quietos.forEach(el => { el.style.visibility = 'hidden'; });
    // el pesebre de la animación se para sobre el claro del fondo: la estrella justo bajo el subtítulo y la base de paja en el claro
    const arriba = sub ? sub.offsetTop + sub.offsetHeight + 16 : 208;
    const { kk, izq } = encuadrarCierre(root, fondo.img, arriba);
    const enEscena = ([x, y]) => ({ x: izq + x * kk, y: arriba + y * kk });
    const capa = document.createElement('div'); capa.className = 'carta-teo-capa'; capa.setAttribute('role', 'img'); capa.setAttribute('aria-label', t.altCamina);
    fondo.bruma.after(capa);
    const teoP = teoAnimado(capa, TEO_CIERRE, { cx: izq, pies: arriba, alto: TEO_CIERRE.h * kk, loop: false, autoplay: false, clase: 'carta-teo' }).then(r => {
      if (!r || !root.isConnected) { quietos.forEach(el => { el.style.visibility = ''; }); return null; }
      r.caja.style.opacity = '1';
      r.anim.goToAndStop(reduced() ? TEO_CIERRE.ultimo : 0, true); // con menos movimiento: ya junto al Niño
      return r;
    });
    const b = boton(root, '¡Vamos a verlo!', t.leer);
    const svg = b?.querySelector('svg'); if (svg) svg.innerHTML = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>';
    estiloMVP(b, 'prim', 727);
    if (b) on(root, b, () => go('carta', { nueva: true }, 'fade', { replace: true }));
    cerrarX(root);
    if (b) b.querySelector('svg') && b.querySelector('svg').setAttribute('stroke', '#0B748A');
    // la entrega: Teodoro camina por el camino hasta el pesebre y le ofrece la carta al Niño (una vez, queda en el último cuadro);
    // al terminar se encienden la luz del pesebre y la estrella y se revela «¡La carta era para Jesús!»
    // Teodoro arranca a caminar en cuanto empieza la escena (no espera); la revelación sale cuando ya llegó al Niño con la carta
    // («llega», ~3 s), sin esperar el final de la animación, que sigue debajo y queda en su último cuadro
    let anim = null, llego = null;
    const llegada = new Promise(ok => { llego = ok; });
    const caminar = () => teoP.then(r => {
      if (!r || !root.isConnected) return llego();
      anim = r.anim; anim.loop = false;
      const vigila = () => { if (anim.currentFrame >= TEO_CIERRE.llega) { anim.removeEventListener('enterFrame', vigila); llego(); } };
      anim.addEventListener('enterFrame', vigila); anim.addEventListener('complete', () => llego());
      anim.goToAndPlay(0, true);
      [0, .7, 1.4, 2.1, 2.8].forEach(s => setTimeout(() => root.isConnected && sonido('paso'), s * 1000)); // sus pasos por el camino
    });
    const entrega = () => ({ finished: llegada, saltar: () => { anim?.goToAndStop(TEO_CIERRE.ultimo, true); llego(); } });
    const arrancar = () => { caminar(); return coreografiaSorpresa({ root, layer, teo: capa, pesebre: null, titulo, sub, boton: b,
      textos: { era: t.era, eraSub: t.eraSub },
      puntos: { nino: enEscena(TEO_CIERRE.nino), estrella: enEscena(TEO_CIERRE.estrella), halo: { r: Math.round(120 * kk), antes: capa } },
      onRevelar: () => { caber(titulo); capa.setAttribute('aria-label', t.altEntrega); teoDice('premioGrande', { tras: .35 }); }, // «¡Increíble!»: la carta era para Jesús
      animacionEntrega: entrega, esperaEntrega: 0 }); };
    // el puente: venía de terminar el último día que faltaba. Un instante de logro antes de la sorpresa (se salta al tocar)
    if (!p.puente || reduced()) return arrancar();
    const [pt, ps] = t.puente, pu = document.createElement('div'); pu.className = 'carta-puente'; pu.setAttribute('role', 'status');
    pu.innerHTML = `<div class="carta-puente-t">${esc(pt)}</div><div class="carta-puente-s">${esc(ps)}</div>`;
    root.append(pu); goldRain(layer); sonido('llena'); try { navigator.vibrate?.([18, 50, 28]); } catch { /* */ }
    pu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    [...pu.children].forEach((el, i) => el.animate([{ opacity: 0, translate: '0 14px', scale: '.94' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 520, delay: 120 + i * 140, easing: 'cubic-bezier(.2,.75,.35,1)', fill: 'backwards' }));
    let ido = false;
    const irse = () => { if (ido) return; ido = true; pu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-in' }).finished.then(() => pu.remove(), () => pu.remove()); arrancar(); };
    pu.addEventListener('pointerdown', irse, { once: true }); setTimeout(irse, 1800);
  },
  dismiss: () => alMapa(),
});

// ---------- 2 · La carta (B3) ----------
register('carta', {
  file: () => dark() ? 'CARTA-4-oscuro' : 'CARTA-4',
  noScroll: true,
  mount(root, p, layer) {
    const c = C(), t = tx(); cielo(root);
    if (!c.abierta) { c.abierta = true; save(); }
    vestirCarta(root, { px: 28, fs: 15.5, num: 19, gap: 4, firmaAlto: 38 });
    const papel = [...root.children].find(el => /rotate\(-1deg\)/.test(el.style.transform || ''));
    // Imprimir y Compartir lado a lado (el principal a la derecha) y debajo «Volver al camino» para salir sin hacer nada; actúan de una vez
    const imp = boton(root, 'Imprimir', t.imprimir), com = boton(root, 'Compartir', t.compartir), no = boton(root, 'Ahora no', t.salirCarta); // salir: se entiende que vuelve al mapa
    estiloMVP(imp, 'par', 689, { right: 201 }); estiloMVP(com, 'prim', 689, { left: 201 });
    if (no) { no.classList.add('carta-toque'); Object.assign(no.style, { top: '755px', height: '44px', left: '19px', right: '19px' }); no.querySelector('span').style.color = dark() ? '#FFFFFF' : '#0B748A'; on(root, no, alMapa); }
    // firmar de nuevo, también después: tocar su firma en la carta
    const firmaImg = root.querySelector('img[alt^="Firma de"]'), lugar = firmaImg?.parentElement;
    if (firmaImg && lugar) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'carta-firma-boton carta-toque'; b.setAttribute('aria-label', t.cambiarFirma);
      firmaImg.replaceWith(b); b.append(firmaImg); b.insertAdjacentHTML('beforeend', `<i class="carta-lapiz" aria-hidden="true"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></i>`);
      on(root, b, () => go('cartaFirma', { rehacer: 'carta' }, 'fade', { replace: true }));
    }
    if (com) on(root, com, () => ocupado(com, t, compartirYa));
    if (imp) on(root, imp, () => ocupado(imp, t, imprimirYa));
    cerrarX(root);
    root.querySelectorAll('.carta-firma-boton').forEach(el => presionable(el));
    abrirCartaAnim({ root, layer, papel, filas: [...root.querySelectorAll('.carta-fila')], firma: root.querySelector('img[alt^="Firma de"]'), nueva: !!p.nueva });
    if (p.nueva) teoDice('finSemana', { tras: 4.4 }); // «¡Gran aventura!» al terminar de abrirse: cierra el recorrido entero
  },
  dismiss: () => alMapa(),
});

// ---------- Compartir (historia 9:16) e imprimir (A4) ----------
let h2i = null;
const libreria = () => h2i ??= new Promise((ok, mal) => {
  if (window.htmlToImage) return ok(window.htmlToImage);
  const s = document.createElement('script'); s.src = 'vendor/html-to-image.min.js'; s.onload = () => ok(window.htmlToImage); s.onerror = mal; document.head.append(s);
});
export async function pieza(file) {
  const html = await (await fetch(`screens/${file}.html`)).text();
  const box = document.createElement('div'); box.innerHTML = html;
  const el = box.firstElementChild; vestirCarta(el, { px: 22, fs: 12.5, num: 15, gap: 3, firmaAlto: 26 });
  return el;
}
// la letra de la carta (Caveat, Allura y Gloria Hallelujah) se carga antes de fotografiar la pieza, y se incrusta la que se dibuja
const LETRAS = ['700 38px Caveat', '54px Allura', '28px "Gloria Hallelujah"', '700 16px "Neue Montreal"', '500 16px "Neue Montreal"', '400 16px "Neue Montreal"'];
/** Pone la pieza en la página (fuera de la vista), espera su letra y devuelve lo que necesita html-to-image. */
async function preparar(el) {
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none'; host.append(el); document.body.append(host);
  try { await Promise.all(LETRAS.map(f => document.fonts.load(f, 'Querido Jesús Teodoro Lucía 0123456789'))); } catch { /* sin red: la de respaldo */ }
  await Promise.all([...el.querySelectorAll('img')].map(i => i.decode?.().catch(() => {})));
  let fontEmbedCSS; try { fontEmbedCSS = await (await import('./dev-motor.js')).fuentesDe(el); } catch { /* sin fuentes incrustadas */ }
  return { host, fontEmbedCSS, lib: await libreria() };
}
export async function aPng(el) {
  const { host, fontEmbedCSS, lib } = await preparar(el);
  try { return await lib.toPng(el, { pixelRatio: 3, fontEmbedCSS, cacheBust: false, style: { transform: 'none', boxShadow: 'none', borderRadius: '0' } }); } finally { host.remove(); }
}
const bajar = (url, nombreArchivo) => { const a = document.createElement('a'); a.href = url; a.download = nombreArchivo; document.body.append(a); a.click(); a.remove(); };
/** Mientras se arma la imagen o el PDF (1–2 s): el botón dice «Preparando…» y no se puede volver a tocar. */
async function ocupado(btn, t, fn) {
  if (btn.getAttribute('aria-busy') === 'true') return;
  const lab = [...btn.querySelectorAll('span')].pop(), antes = lab?.textContent;
  btn.setAttribute('aria-busy', 'true'); btn.style.pointerEvents = 'none'; btn.style.opacity = '.7'; if (lab) lab.textContent = t.preparando;
  try { await fn(); } finally { btn.removeAttribute('aria-busy'); btn.style.pointerEvents = ''; btn.style.opacity = ''; if (lab) lab.textContent = antes; }
}
const nombreArchivo = () => tx().archivo(S.nombre || 'Teodoro');
/** Compartir: la historia 9:16 se descarga de una como imagen, lista para compartir (pedido de César). */
async function compartirYa() {
  const t = tx();
  try { bajar(await aPng(await pieza(dark() ? 'CARTA-HIST-oscuro' : 'CARTA-HIST')), nombreArchivo() + '.png'); toast(...t.guardada); }
  catch (e) { console.warn('imagen', e); nota('Compartir', 'No se pudo armar la imagen'); }
}
/** Imprimir: la hoja A4 (blanca en los dos temas, ahorra tinta) se descarga como PDF de una vez. */
async function imprimirYa() {
  try { const pdf = await pdfA4(await pieza('CARTA-A4')); const url = URL.createObjectURL(pdf); bajar(url, nombreArchivo() + '.pdf'); setTimeout(() => URL.revokeObjectURL(url), 4000); }
  catch (e) { console.warn('pdf', e); nota('Imprimir', 'No se pudo armar el PDF'); }
}
/** PDF A4 de una página con la hoja como imagen (JPEG a ~200 ppp). Sin librerías: el PDF se escribe a mano. */
async function pdfA4(el) {
  const { host, fontEmbedCSS, lib } = await preparar(el);
  let cv; try { cv = await lib.toCanvas(el, { pixelRatio: 4, fontEmbedCSS, cacheBust: false, backgroundColor: '#FFFFFF', style: { boxShadow: 'none' } }); } finally { host.remove(); }
  const jpg = Uint8Array.from(atob(cv.toDataURL('image/jpeg', .9).split(',')[1]), ch => ch.charCodeAt(0));
  const W = 595.28, H = 841.89, enc = new TextEncoder(), partes = [], offs = []; let largo = 0;
  const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); largo += b.length; };
  const obj = (n, cuerpo) => { offs[n] = largo; add(`${n} 0 obj\n`); cuerpo(); add('\nendobj\n'); };
  add('%PDF-1.4\n%âãÏÓ\n');
  obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => add('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => { add(`<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); add(jpg); add('\nendstream'); });
  const dibujo = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  obj(5, () => add(`<< /Length ${dibujo.length} >>\nstream\n${dibujo}\nendstream`));
  const xref = largo;
  add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R /Info << /Title (Carta para Jesus) /Creator (Theo) >> >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(partes, { type: 'application/pdf' });
}

// ---------- Panel: estados de prueba ----------
/** Deja la carta en un estado (recorridos del panel); si ya firmó y no hay trazo, una firma de muestra con su nombre. */
export function cartaDemo(estado = {}) {
  S.carta = { ...C(), ...estado };
  if (estado.vista && estado.firma === undefined && !S.carta.firma && estado.sinFirma !== true) S.carta.firma = firmaMuestra();
  save();
}
function firmaMuestra() {
  const cv = document.createElement('canvas'); cv.width = 540; cv.height = 200;
  const x = cv.getContext('2d'); x.strokeStyle = '#1E8DA5'; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(30, 40); x.bezierCurveTo(28, 90, 26, 140, 34, 160); x.bezierCurveTo(70, 150, 100, 140, 120, 132); // L
  x.moveTo(140, 110); x.bezierCurveTo(130, 150, 170, 160, 182, 110); x.bezierCurveTo(180, 140, 190, 160, 205, 150); // u
  x.moveTo(262, 112); x.bezierCurveTo(230, 100, 222, 158, 258, 156); x.bezierCurveTo(268, 155, 276, 150, 282, 144); // c
  x.moveTo(305, 110); x.lineTo(300, 155); x.moveTo(300, 92); x.lineTo(318, 76); // í
  x.moveTo(380, 118); x.bezierCurveTo(340, 102, 330, 160, 365, 156); x.bezierCurveTo(380, 154, 386, 130, 384, 116); x.bezierCurveTo(382, 140, 392, 160, 420, 150); // a
  x.moveTo(40, 178); x.bezierCurveTo(160, 170, 330, 186, 500, 168); // rúbrica
  x.stroke();
  return cv.toDataURL('image/png');
}

// ---------- El ícono de la carta, arriba en el mapa (junto a la batería) ----------
/** En el mapa, la carta sobre el arbusto de la derecha del pesebre de Belén, brillando; lleva sus avisos (punto: falta firmarla; número:
 *  días por completar; globo «¡Tu carta está lista!») y tocarla la abre. Es el único acceso a la carta en el mapa. */
export function decorarCarta(root) {
  root.querySelectorAll(':scope > .carta-belen, :scope > .carta-globo').forEach(e => e.remove());
  const est = estadoCarta(); if (est === 'oculto') return;
  const n = root.querySelector('[aria-label^="Día 26"]'); if (!n) return;
  const t = tx(), pend = diasPendientes(), k = pend.length;
  const b = document.createElement('button'); b.type = 'button'; b.className = `carta-belen carta-${est}`;
  b.setAttribute('aria-label', est === 'faltan' ? t.icono.faltan(k, pend[0]) : t.icono[est]);
  b.innerHTML = '<span class="carta-belen-luz" aria-hidden="true"></span><img alt="" src="assets/dia-icono/carta.webp"><span class="carta-belen-chispa a" aria-hidden="true">✦</span><span class="carta-belen-chispa b" aria-hidden="true">✦</span>'
    + (est === 'faltan' ? `<span class="carta-badge" aria-hidden="true">${k}</span><img class="carta-candado carta-candado-mapa" alt="" src="assets/candado.webp">` : est === 'firmar' ? '<span class="carta-punto" aria-hidden="true"></span>' : '');
  // sobre el arbusto de la derecha del pesebre
  const x = parseFloat(n.style.left) + 187, y = parseFloat(n.style.top) - 22;
  b.style.left = `${x}px`; b.style.top = `${y}px`;
  root.appendChild(b);
  if (est === 'lista') { // el globo, a la izquierda, con la cola apuntando a la carta
    const g = document.createElement('div'); g.className = 'carta-globo'; g.setAttribute('role', 'status'); g.textContent = t.globo;
    g.style.top = `${y - 46}px`; g.style.right = `${(root.clientWidth || 390) - x + 36}px`; // sobre la pared de piedra (no tapa la cuna): la cola toca la esquina de la carta
    root.appendChild(g); on(root, g, () => abrirCarta('fade'));
  }
  on(root, b, () => { b.animate?.([{ scale: '.9' }, { scale: '1' }], { duration: 220, easing: 'cubic-bezier(.34,1.56,.64,1)' }); abrirCarta('fade'); });
}
