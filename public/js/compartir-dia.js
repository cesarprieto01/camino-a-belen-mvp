// ================= COMPARTIR (punto 3 de «Reto de Adviento 2026 · Mejoras», Rodrigo, 10-dic) =================
// Una vez empezado el reto casi no había momentos para invitar a otras familias. Feedback de César (10-dic): el acceso va en la pantalla
// final de lo que se terminó, como ícono arriba a la derecha (fácil de encontrar): «¡Terminaste…!» (video, canción, reto; donde se
// califica), «¡Ganaron todos!» (juegos en familia) y el imprimible. Lleva a «Invita a otra familia»: la tarjeta para historias
// (1080 × 1920) ya armada, Compartir (hoja de compartir del teléfono con la imagen, el texto y el enlace) y Guardar imagen.
// La tarjeta: desde el 11-dic es la opción B de «Compartir · v2 · datos del reto» (34:2403). Antes (Figma «Compartir · logros del niño», opción A, 10-dic): el mundo del handoff de Adviento (cielo de noche, logo, Teodoro entre
// cuentos y tesoros), «Así preparamos la Navidad en familia» y tres logros reales del camino (los mismos números de la carta de Teodoro),
// y el cierre de Theo: ícono, logo dorado, qué es la app y «¡Descarga Theo ahora!» (botón como lo dejó César en Figma). No depende del día
// ni del tipo de contenido: es una sola plantilla. El titular cuenta lo que vivió la familia sin presumir: le da a otro papá creyente una
// idea para su casa y la curiosidad de cómo lo hicieron. Sin el nombre del niño. Lo importante va en la zona segura de las historias
// (y 83–557 a escala 360), y se exporta a 1080 × 1920 para historias de Instagram y estados de WhatsApp. Solo colores del handoff.
// En la app: el enlace es el deeplink al registro del reto (THEO-3597 / 3596) y se mide con eng_quest_share_click
// (entry_point = day_completed, game_completed o printable).
import { S, contentDone, on, back, go, register, toast, nota, reduced, cur, DE_PASO } from './core.js';
import { aPng, numerosCarta } from './carta.js';
import { DAYS, TYPES, hasTrivia } from './data.js';

const LINK = 'https://camino-a-belen-mvp.vercel.app'; // en la app: deeplink al registro del reto
const C = 'assets/compartir/';
const FONDO = C + 'handoff-fondo-noche.webp', LOGO_ADVIENTO = C + 'handoff-logo-adviento-es.webp', TEODORO = C + 'handoff-teodoro-tesoros.webp';
const THEO_ICONO = C + 'theo-icono.webp', THEO_LOGO = C + 'theo-logo-oro.webp'; // el logo dorado oficial (el turquesa se pierde sobre la noche)
export const TXT = {
  boton: 'Compartir',
  kicker: n => `DÍA ${n} DE 26`,
  titular: 'Únete junto a mí este Adviento', // opción B del Figma (César, 11-dic): invita quien comparte
  dia: n => `Día ${n} de 26`,
  reto: [{ n: 26, txt: 'días' }, { n: 16, txt: 'historias<br>de la Biblia' }, { n: 9, txt: 'trivias<br>bíblicas' }], // datos fijos del reto, no de la familia
  theo: 'La app para acercar a los niños a la Biblia',
  cta: 'Descarga Theo gratis',
  mensaje: () => 'Únete junto a mí este Adviento: 26 días con historias de la Biblia, canciones y trivias con Teodoro camino a Belén. Descarga Theo gratis:',
  guardada: ['Imagen guardada', 'Súbela a tus historias'],
  error: ['Compartir', 'No se pudo armar la imagen'],
};
const esc = s => String(s ?? '').replace(/[<&>]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]));

// ---------- Los logros ----------
// Para alguien que no conoce la app: nada de panes ni estrellas (no se entienden fuera del juego), solo lo que suma de verdad:
// historias de la Biblia (solo los videos: cuento, meditación, Evangelio…; César, 10-dic, opción A), trivias bíblicas (o juegos en familia
// si aún no jugó trivias) y el tiempo juntos (ahí sí suman canciones, retos y juegos). Lo que está en 0 no sale.
const pl = (v, uno, varios) => v === 1 ? uno : varios;
const horas = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
export function logros() {
  const v = numerosCarta();
  let trivias = 0, historias = 0;
  for (let n = 1; n <= 26; n++) if (contentDone(n) && TYPES[DAYS[n]?.type]?.content === 'Video') historias++;
  for (let n = 0; n <= 26; n++) if (hasTrivia(n) && S.completos[n]?.trivia) trivias++;
  const segundo = trivias
    ? { n: trivias, txt: pl(trivias, 'trivia<br>bíblica', 'trivias<br>bíblicas') }
    : { n: v.juegos, txt: pl(v.juegos, 'juego<br>en familia', 'juegos<br>en familia') };
  return [
    { n: historias, txt: pl(historias, 'historia<br>de la Biblia', 'historias<br>de la Biblia') },
    segundo,
    { n: v.minutos, ver: horas(v.minutos), txt: 'juntos<br>en familia' },
  ].filter(l => l.n > 0);
}

/** La tarjeta para historias como DOM de 360 × 640 (se fotografía a ×3 = 1080 × 1920). Es la misma para cualquier día y contenido. */
export function tarjetaDia(n = 1) {
  const el = document.createElement('div');
  el.className = 'cd-historia';
  // opción B del Figma (34:2403): los datos del reto (no los de la familia), números grandes separados por filetes finos y sin botón
  const datos = TXT.reto.map((l, i) => `${i ? '<i style="flex:none;width:1px;height:44px;background:rgba(245,219,120,.35);align-self:center"></i>' : ''}<div style="flex:none;width:92px;display:flex;flex-direction:column;align-items:center;gap:5px">
      <b style="white-space:nowrap;font-weight:700;font-size:28px;line-height:1;letter-spacing:-.02em;color:#F5DB78">${l.n}</b>
      <span style="font-size:12.5px;line-height:1.2;color:#FFFFFF;text-align:center">${l.txt}</span></div>`).join('');
  const centro = 'position:absolute;left:50%;transform:translateX(-50%)', fuente = "font-family:'Neue Montreal','Mulish',sans-serif";
  el.innerHTML = `
  <img src="${FONDO}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
  <img src="${LOGO_ADVIENTO}" alt="El Adviento más grande del mundo" style="${centro};top:74px;width:118px">
  <img src="${TEODORO}" alt="" style="${centro};top:134px;width:156px">
  <div style="position:absolute;left:20px;right:20px;top:303px;text-align:center;${fuente};font-size:12px;line-height:1.2;color:rgba(255,255,255,.72)">${esc(TXT.dia(n))}</div>
  <div style="position:absolute;left:62px;right:62px;top:320px;text-align:center;${fuente};font-weight:700;font-size:24px;line-height:1.12;letter-spacing:-.01em;color:#F5DB78;text-wrap:balance">${esc(TXT.titular)}</div>
  <div style="position:absolute;left:16px;right:16px;top:398px;display:flex;gap:6px;align-items:flex-start;justify-content:center;${fuente}">${datos}</div>
  <div style="position:absolute;left:0;right:0;top:468px;display:flex;align-items:center;justify-content:center;gap:10px">
    <img src="${THEO_ICONO}" alt="" style="width:34px;height:34px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,.35)"><img src="${THEO_LOGO}" alt="Theo" style="height:26px;width:auto">
  </div>
  <div style="position:absolute;left:20px;right:20px;top:510px;text-align:center;${fuente};font-size:13px;line-height:1.2;color:#FFFFFF">${esc(TXT.theo)}</div>
  <div style="position:absolute;left:20px;right:20px;top:532px;text-align:center;${fuente};font-weight:500;font-size:14px;line-height:1.2;color:#F5DB78">${esc(TXT.cta)}</div>`;
  return el;
}

/** La imagen como archivo PNG (se arma una vez por día y tipo y queda guardada mientras dure la sesión). */
const cache = new Map();
const archivo = (n, tipo) => `adviento-dia-${n}${tipo === 'imprimible' ? '-imprimible' : ''}.png`;
export function imagenDia(n, tipo = 'contenido') {
  const k = `${n}·${tipo}`;
  if (!cache.has(k)) {
    const p = aPng(tarjetaDia(n)).then(async url => ({ url, file: new File([await (await fetch(url)).blob()], archivo(n, tipo), { type: 'image/png' }) }));
    p.catch(() => cache.delete(k));
    cache.set(k, p);
  }
  return cache.get(k);
}
const guardar = (url, nombre) => { const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.append(a); a.click(); a.remove(); };

register('compartirDia', {
  files: ['CD-Compartir-claro', 'CD-Compartir'],
  mount(root, p) {
    const n = p.day, tipo = p.tipo || 'contenido';
    const kick = root.querySelector('.cd-kicker'); if (kick) kick.textContent = TXT.kicker(n);
    const marco = root.querySelector('.cd-marco'), prev = root.querySelector('.cd-preview');
    marco?.classList.add('cd-cargando');
    if (reduced()) marco?.classList.remove('tb-flota-giro');
    // la imagen se arma al entrar, cuando ya terminó la transición (armarla congela la pantalla un momento):
    // así «Compartir» abre la hoja del teléfono al toque (si se armara al tocar, el teléfono la bloquea)
    const lista = new Promise(r => setTimeout(r, 420)).then(() => imagenDia(n, tipo));
    lista.then(({ url }) => { if (prev) { prev.src = url; prev.decode?.().catch(() => {}).finally(() => marco?.classList.remove('cd-cargando')); } })
      .catch(e => { console.warn('imagen para compartir', e); marco?.classList.remove('cd-cargando'); nota(...TXT.error); });
    // las pantallas de celebración no quedan en el historial: se vuelve a ellas a mano (sin repetir el confeti ni los panes)
    on(root, 'Cerrar', () => p.volver ? go(p.volver.name, p.volver.params, 'back', { fromBack: true }) : back('mapa'));
    on(root, 'Compartir', async () => {
      let img; try { img = await lista; } catch { nota(...TXT.error); return; }
      try {
        if (navigator.canShare?.({ files: [img.file] })) { await navigator.share({ files: [img.file], text: TXT.mensaje(), url: LINK }); return; }
      } catch (err) { if (err?.name === 'AbortError') return; }
      guardar(img.url, img.file.name); toast(...TXT.guardada);
    });
    on(root, 'Guardar imagen', async () => {
      try { const { url, file } = await lista; guardar(url, file.name); toast(...TXT.guardada); } catch { nota(...TXT.error); }
    });
  },
});

/** Abre la imagen para compartir del día; al cerrarla se vuelve a la pantalla de celebración (sin repetir el festejo). */
export function abrirCompartir(n, tipo = 'contenido') {
  const volver = cur && DE_PASO.has(cur.name) ? { name: cur.name, params: { ...cur.params, vuelta: true } } : null;
  go('compartirDia', { day: n, tipo, volver }, 'push');
}
export const TXT_BOTON_COMPARTIR = 'Compartir desafío'; // César, 11-dic (antes «Compartir mi experiencia»)
/** Cierre del día (fin de la trivia y «Un paso más hacia Belén»): el cielo ocupa toda la pantalla, con un velo suave abajo
 *  para que se lean los botones (antes se cortaba a 560 pt y abajo quedaba un bloque liso). */
export function cieloCompleto(root, oscuro) {
  const bg = [...root.children].find(e => e.tagName === 'IMG' && e.alt === '' && /height: 560px/.test(e.getAttribute('style') || ''));
  if (bg) Object.assign(bg.style, { height: '844px', objectPosition: '50% 50%' });
  const velo = [...root.children].find(e => /height: 562px/.test(e.getAttribute('style') || ''));
  if (velo) Object.assign(velo.style, { height: '844px', background: oscuro
    ? 'linear-gradient(180deg, rgba(0,8,43,.2) 0%, rgba(0,8,43,0) 18%, rgba(0,8,43,0) 58%, rgba(0,8,43,.62) 100%)'
    : 'linear-gradient(180deg, rgba(11,116,138,.18) 0%, rgba(11,116,138,0) 18%, rgba(255,255,255,0) 58%, rgba(241,249,251,.78) 100%)' });
}
/** Botones del cierre, más livianos: un solo botón lleno (56 pt) y la salida como texto, sin borde (44 pt de toque). */
export function botonesLigeros(prin, sec) {
  if (prin) Object.assign(prin.style, { top: '696px', height: '56px', borderRadius: '20px', fontSize: '19px' });
  const fila = sec?.parentElement;
  if (fila) Object.assign(fila.style, { top: '758px', height: '44px' });
  if (sec) Object.assign(sec.style, { boxShadow: 'none', height: '44px', fontSize: '17px', fontWeight: '500' });
}
// la flecha de compartir del botón amarillo (del grosor del texto del botón)
export const SVG_SUBIR = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M12 3v12M7 8l5-5 5 5"></path><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"></path></svg>';
const SVG_COMPARTIR = '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"></path><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"></path></svg>';
/** El ícono de compartir arriba a la derecha de una pantalla final (44 × 44, del mismo vidrio que la X).
 *  opts.tipo: 'contenido' | 'juego' | 'imprimible'; opts.top / opts.right: la fila de la X; opts.claro: blanco, para fondos claros. */
export function iconoCompartir(root, n, opts = {}) {
  if (!(n >= 1 && n <= 26) || root.querySelector('.cd-icono')) return null;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'cd-icono' + (opts.claro ? ' cd-icono-claro' : ''); b.setAttribute('aria-label', TXT.boton); b.innerHTML = SVG_COMPARTIR; b.dataset.bound = '1';
  b.style.top = `${opts.top ?? 79}px`;
  if (opts.right != null) b.style.right = `${opts.right}px`;
  b.addEventListener('click', () => abrirCompartir(n, opts.tipo));
  root.appendChild(b);
  return b;
}
