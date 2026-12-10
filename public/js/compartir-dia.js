// ================= COMPARTIR (punto 3 de «Reto de Adviento 2026 · Mejoras», Rodrigo, 10-dic) =================
// Una vez empezado el reto casi no había momentos para invitar a otras familias. Feedback de César (10-dic): el acceso va en la pantalla
// final de lo que se terminó, como ícono arriba a la derecha (fácil de encontrar): «¡Terminaste…!» (video, canción, reto; donde se
// califica), «¡Ganaron todos!» (juegos en familia) y el imprimible. Lleva a «Invita a otra familia»: la tarjeta para historias
// (1080 × 1920) ya armada, Compartir (hoja de compartir del teléfono con la imagen, el texto y el enlace) y Guardar imagen.
// La tarjeta piensa en marketing: logo de Adviento arriba, el contenido (escena del día o la hoja del imprimible) con su tarjeta blanca
// de tipo (video, canción, reto, juego, imprimible), la frase del día y el cierre de la app: ícono de Theo, logo de Theo,
// «Vive el Adviento con nosotros» y «Descargar Adviento». Siempre de noche (el mundo de Adviento: la in-app de registro), con las
// tarjetas blancas flotantes de Theo (onboarding de la TheoBox). Sin el nombre del niño. Lo importante va en la zona segura de las
// historias de Instagram (lección de Cuaresma 2026: el texto tapaba la cara de Teodoro). Teodoro celebrando con estrellas ya no se usa.
// En la app: el enlace es el deeplink al registro del reto (THEO-3597 / 3596) y se mide con eng_quest_share_click
// (entry_point = day_completed, game_completed o printable).
import { A, on, back, go, register, toast, nota, reduced, contentDone, cur, DE_PASO } from './core.js';
import { DAYS, TYPES, IMG, iconOf } from './data.js';
import { aPng } from './carta.js';

const LINK = 'https://camino-a-belen-mvp.vercel.app'; // en la app: deeplink al registro del reto
const LOGO_ADVIENTO = A('3ce248aa665a1c01adeab9e01253dd6d'); // «El Adviento más grande del mundo · Para niños»
const THEO_ICONO = 'assets/compartir/theo-icono.webp', THEO_LOGO = 'assets/compartir/theo-logo.webp';
export const TXT = {
  boton: 'Compartir',
  kicker: n => `DÍA ${n} DE 26`,
  cta: ['Vive el Adviento con nosotros', 'Descargar Adviento'],
  mensaje: n => `Hoy vivimos el día ${n} del Adviento con Teodoro. ¡Vívelo con nosotros en Theo!`,
  guardada: ['Imagen guardada', 'Súbela a tus historias'],
  error: ['Compartir', 'No se pudo armar la imagen'],
};
const esc = s => String(s ?? '').replace(/[<&>]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]));

// íconos de la tarjeta de tipo (trazo 2.2, estilo Lucide)
const ICO = {
  video: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  cancion: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  reto: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  juego: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor"/>',
  imprimible: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
};
/** Qué se comparte según el tipo: la imagen, el ícono, el título de la tarjeta blanca, su línea y la frase. */
function contenido(n, tipo, img) {
  const d = DAYS[n] || {}, T = TYPES[d.type] || {};
  // sin escena (días 1 y 2): los domingos, la vela de la corona; si no, el ícono del día
  const escena = d.scene ? A(d.scene) : d.vela ? 'assets/dia-icono/vela.webp' : iconOf(n) ? A(iconOf(n)) : A(IMG.teodoro);
  const foto = !!d.scene;
  if (tipo === 'imprimible') {
    const propio = d.descarga && d.descarga.t !== 'Imprimible del día';
    return { ico: 'imprimible', img: d.imprimible ? A(d.imprimible) : img || escena, hoja: true, titulo: propio ? d.descarga.t : d.title, linea: 'Imprimible para colorear', frase: (propio && d.descarga.s) || d.sub };
  }
  if (tipo === 'juego' || d.type === 'juego') return { ico: 'juego', img: escena, foto, titulo: d.title, linea: `Juego en familia · ${T.min || 5} min`, frase: d.sub };
  if (d.type === 'reto') return { ico: 'reto', img: escena, foto, titulo: d.reto || d.title, linea: `Reto en familia · ${T.min || 10} min`, frase: d.sub };
  if (d.type === 'cancion') return { ico: 'cancion', img: escena, foto, titulo: d.title, linea: `Canción · ${T.min || 3} min`, frase: d.sub };
  const etiqueta = d.type === 'domingo' ? 'Evangelio del domingo' : d.type === 'nochebuena' ? 'Actividad final' : T.label || 'Video';
  return { ico: 'video', img: escena, foto, titulo: d.title, linea: `${etiqueta} · ${T.min || 5} min`, frase: d.sub, play: foto };
}

/** La tarjeta para historias como DOM de 360 × 640 (se fotografía a ×3 = 1080 × 1920). Es la misma en los dos temas. */
export function tarjetaDia(n, tipo = 'contenido', img) {
  const c = contenido(n, tipo, img);
  const fondoImg = c.hoja ? '#FFFFFF' : c.foto ? '#0B2A5E' : 'linear-gradient(160deg,#1E8DA5,#0B4A7A)';
  const ajuste = c.hoja ? 'object-fit:contain;padding:12px;box-sizing:border-box' : c.foto ? 'object-fit:cover' : 'object-fit:contain;padding:26px;box-sizing:border-box';
  const el = document.createElement('div');
  el.className = 'cd-historia';
  el.innerHTML = `
  <div aria-hidden="true" style="position:absolute;inset:0;background:radial-gradient(90% 46% at 50% 44%, #2D4C8C 0%, #14306A 46%, #0B1F4D 74%, #061436 100%)"></div>
  <div aria-hidden="true" class="cd-estrellas"></div>
  <img src="${LOGO_ADVIENTO}" alt="" style="position:absolute;left:116px;top:87px;width:128px;height:88px;object-fit:contain">
  <div style="position:absolute;left:0;right:0;top:178px;text-align:center">
    <div style="font-weight:800;font-size:11px;letter-spacing:.22em;color:#F5DB78">${TXT.kicker(n)}</div>
    <div style="margin:8px auto 0;display:flex;gap:3.5px;justify-content:center;align-items:center">${puntos(n)}</div>
  </div>
  <div aria-hidden="true" style="position:absolute;left:40px;top:206px;width:280px;height:170px;border-radius:50%;background:radial-gradient(closest-side, rgba(255,214,90,.32), rgba(247,201,72,0))"></div>
  <div style="position:absolute;left:48px;top:212px;width:264px;height:150px;box-sizing:border-box;border-radius:24px;border:3px solid #FFFFFF;overflow:hidden;box-shadow:0 16px 36px rgba(0,8,43,.5);background:${fondoImg}">
    <img src="${c.img}" alt="" style="display:block;width:100%;height:100%;${ajuste}">
    ${c.play ? `<span aria-hidden="true" style="position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.92);color:#0B748A;display:grid;place-items:center;box-shadow:0 6px 16px rgba(0,8,43,.35)"><svg width="20" height="20" viewBox="0 0 24 24" style="margin-left:3px">${ICO.video}</svg></span>` : ''}
  </div>
  <div style="position:absolute;left:60px;right:60px;top:340px;height:46px;box-sizing:border-box;border-radius:14px;background:#FFFFFF;display:flex;align-items:center;gap:10px;padding:0 12px;box-shadow:0 10px 22px rgba(0,8,43,.35)">
    <span style="flex:none;width:30px;height:30px;border-radius:9px;background:#E3F3F7;color:#0B748A;display:grid;place-items:center"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICO[c.ico]}</svg></span>
    <div style="min-width:0;line-height:1.2"><b style="display:block;font-family:'Neue Montreal','Mulish',sans-serif;font-size:13.5px;color:#06325A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.titulo)}</b><span style="font-size:11px;font-weight:600;color:#3E5F6B">${esc(c.linea)}</span></div>
  </div>
  <div style="position:absolute;left:30px;right:30px;top:398px;text-align:center;font-family:'Neue Montreal','Mulish',sans-serif;font-weight:700;font-size:19px;line-height:1.18;letter-spacing:-.01em;color:#FFFFFF;text-wrap:balance">${esc(c.frase)}</div>
  <div style="position:absolute;left:32px;right:32px;top:458px;box-sizing:border-box;border-radius:18px;background:#FFFFFF;padding:10px 11px 10px;box-shadow:0 12px 28px rgba(0,8,43,.45)">
    <div style="display:flex;align-items:center;gap:10px">
      <img src="${THEO_ICONO}" alt="" style="flex:none;width:36px;height:36px;border-radius:9px;box-shadow:0 2px 6px rgba(0,8,43,.18)">
      <div style="min-width:0"><img src="${THEO_LOGO}" alt="Theo" style="display:block;height:19px;width:auto"><div style="margin-top:3px;font-weight:700;font-size:12.5px;color:#06325A">${TXT.cta[0]}</div></div>
    </div>
    <div style="margin-top:8px;height:32px;border-radius:10px;background:#F5DB78;color:#06325A;display:flex;align-items:center;justify-content:center;gap:7px;font-family:'Neue Montreal','Mulish',sans-serif;font-weight:700;font-size:14.5px">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 19h14"/></svg>${TXT.cta[1]}
    </div>
  </div>`;
  return el;
}
// el avance: 26 puntos, dorados los días hechos, el que se comparte un poco más grande
function puntos(n) {
  return Array.from({ length: 26 }, (_, i) => {
    const k = i + 1, hoy = k === n, s = hoy ? 8 : 6, hecho = hoy || contentDone(k);
    return `<i style="flex:none;width:${s}px;height:${s}px;border-radius:50%;background:${hecho ? '#F5DB78' : 'rgba(255,255,255,.24)'};${hoy ? 'box-shadow:0 0 0 2px rgba(245,219,120,.35);' : ''}"></i>`;
  }).join('');
}

/** La imagen como archivo PNG (se arma una vez por día y tipo y queda guardada mientras dure la sesión). */
const cache = new Map();
const archivo = (n, tipo) => `adviento-dia-${n}${tipo === 'imprimible' ? '-imprimible' : ''}.png`;
export function imagenDia(n, tipo = 'contenido', img) {
  const k = `${n}·${tipo}`;
  if (!cache.has(k)) {
    const p = aPng(tarjetaDia(n, tipo, img)).then(async url => ({ url, file: new File([await (await fetch(url)).blob()], archivo(n, tipo), { type: 'image/png' }) }));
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
    const lista = new Promise(r => setTimeout(r, 420)).then(() => imagenDia(n, tipo, p.img));
    lista.then(({ url }) => { if (prev) { prev.src = url; prev.decode?.().catch(() => {}).finally(() => marco?.classList.remove('cd-cargando')); } })
      .catch(e => { console.warn('imagen para compartir', e); marco?.classList.remove('cd-cargando'); nota(...TXT.error); });
    // las pantallas de celebración no quedan en el historial: se vuelve a ellas a mano (sin repetir el confeti ni los panes)
    on(root, 'Cerrar', () => p.volver ? go(p.volver.name, p.volver.params, 'back', { fromBack: true }) : back('mapa'));
    on(root, 'Compartir', async () => {
      let img; try { img = await lista; } catch { nota(...TXT.error); return; }
      try {
        if (navigator.canShare?.({ files: [img.file] })) { await navigator.share({ files: [img.file], text: TXT.mensaje(n), url: LINK }); return; }
      } catch (err) { if (err?.name === 'AbortError') return; }
      guardar(img.url, img.file.name); toast(...TXT.guardada);
    });
    on(root, 'Guardar imagen', async () => {
      try { const { url, file } = await lista; guardar(url, file.name); toast(...TXT.guardada); } catch { nota(...TXT.error); }
    });
  },
});

const SVG_COMPARTIR = '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"></path><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"></path></svg>';
/** El ícono de compartir arriba a la derecha de una pantalla final (44 × 44, del mismo vidrio que la X).
 *  opts.tipo: 'contenido' | 'juego' | 'imprimible'; opts.top / opts.right: la fila de la X; opts.claro: blanco, para fondos claros. */
export function iconoCompartir(root, n, opts = {}) {
  if (!(n >= 1 && n <= 26) || root.querySelector('.cd-icono')) return null;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'cd-icono' + (opts.claro ? ' cd-icono-claro' : ''); b.setAttribute('aria-label', TXT.boton); b.innerHTML = SVG_COMPARTIR; b.dataset.bound = '1';
  b.style.top = `${opts.top ?? 79}px`;
  if (opts.right != null) b.style.right = `${opts.right}px`;
  b.addEventListener('click', () => {
    const volver = cur && DE_PASO.has(cur.name) ? { name: cur.name, params: { ...cur.params, vuelta: true } } : null;
    go('compartirDia', { day: n, tipo: opts.tipo || 'contenido', volver }, 'push');
  });
  root.appendChild(b);
  return b;
}
