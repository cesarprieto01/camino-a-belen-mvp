// ================= COMPARTIR EL DÍA (punto 3 de «Reto de Adviento 2026 · Mejoras», Rodrigo, 10-dic) =================
// Una vez empezado el reto casi no había momentos para invitar a otras familias. Al terminar el día, la hoja «Mañana seguimos» trae
// «Compartir el día» como botón principal (es el momento de logro, y la misma hoja se abre al tocar en el mapa un día ya hecho: un solo
// lugar cubre las dos opciones del doc). Lleva a «Invita a otra familia»: la tarjeta del día para historias (1080 × 1920) ya armada,
// Compartir (hoja de compartir del teléfono con la imagen y el enlace) y Guardar imagen.
// La tarjeta: «Día N de 26 · camino a Belén», la escena del día, Teodoro, el título y la frase del día, el avance en 26 puntos y
// «Descarga Theo». Sin el nombre del niño (sale del teléfono). Todo lo que importa va en la zona segura de las historias de Instagram
// (ni arriba ni abajo, donde Instagram pone su barra): en Cuaresma 2026 el texto tapaba la cara de Teodoro (Catalina, 10/2).
// En la app: el enlace es el deeplink al registro del reto (THEO-3597 / 3596) y se mide con eng_quest_share_click, entry_point = day_completed.
import { S, A, on, go, back, register, toast, nota, dark, reduced, contentDone } from './core.js';
import { DAYS, IMG, iconOf } from './data.js';
import { aPng } from './carta.js';

const LINK = 'https://camino-a-belen-mvp.vercel.app'; // en la app: deeplink al registro del reto
export const TXT = {
  boton: 'Compartir el día',
  kicker: n => `DÍA ${n} DE 26`,
  mensaje: n => `Hoy vivimos el día ${n} de 26 del Adviento con Teodoro. Prepara el corazón para Jesús con nosotros en Theo.`,
  guardada: ['Imagen guardada', 'Súbela a tus historias'],
  error: ['Compartir', 'No se pudo armar la imagen'],
};
const archivo = n => `adviento-dia-${n}.png`;
const esc = s => String(s).replace(/[<&>]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]));

/** ¿Hay un día para compartir? Desde el día 1 hecho (el intro no cuenta). */
export const puedeCompartir = n => n >= 1 && n <= 26 && contentDone(n);

/** La tarjeta para historias como DOM de 360 × 640 (se fotografía a ×3 = 1080 × 1920). Siempre de noche: es la misma en los dos temas. */
export function tarjetaDia(n) {
  const d = DAYS[n] || {};
  // sin escena (días 1 y 2): los domingos, la vela de la corona; si no, el ícono del día
  const img = d.scene ? A(d.scene) : d.vela ? 'assets/dia-icono/vela.webp' : iconOf(n) ? A(iconOf(n)) : A(IMG.teodoro);
  const escena = !!d.scene;
  const puntos = Array.from({ length: 26 }, (_, i) => {
    const k = i + 1, hecho = contentDone(k), hoy = k === n;
    return `<i style="width:${hoy ? 9 : 7}px;height:${hoy ? 9 : 7}px;border-radius:50%;background:${hecho ? '#F5DB78' : 'rgba(255,255,255,.22)'};${hoy ? 'box-shadow:0 0 0 2px rgba(245,219,120,.35);' : ''}"></i>`;
  }).join('');
  const el = document.createElement('div');
  el.className = 'cd-historia';
  el.innerHTML = `
  <div aria-hidden="true" style="position:absolute;inset:0;background:radial-gradient(80% 42% at 50% 46%, #7C5A1E 0%, #33406E 42%, #0B2A5E 68%, #020D33 100%)"></div>
  <div aria-hidden="true" class="cd-estrellas"></div>
  <div style="position:absolute;left:0;right:0;top:94px;text-align:center">
    <div style="font-weight:800;font-size:10.5px;letter-spacing:.24em;color:#F5DB78">ADVIENTO EN FAMILIA</div>
    <div style="margin-top:8px;font-family:'Neue Montreal','Mulish',sans-serif;font-size:42px;line-height:1;letter-spacing:-.02em"><b style="font-weight:700">Día ${n}</b> <span style="font-weight:400;opacity:.85">de 26</span></div>
    <div style="margin-top:6px;font-weight:600;font-size:14px;color:rgba(255,255,255,.82)">${n === 26 ? '¡Feliz Nochebuena!' : 'camino a Belén'}</div>
    <div style="margin:12px auto 0;display:flex;gap:4px;justify-content:center;align-items:center;flex-wrap:nowrap">${puntos}</div>
  </div>
  <div aria-hidden="true" style="position:absolute;left:50px;top:206px;width:260px;height:230px;border-radius:50%;background:radial-gradient(closest-side, rgba(255,214,90,.5), rgba(247,201,72,0))"></div>
  <div style="position:absolute;left:52px;top:214px;width:256px;height:190px;border-radius:26px;border:3px solid #FFFFFF;overflow:hidden;box-shadow:0 18px 40px rgba(0,8,43,.55);background:${escena ? '#0B2A5E' : 'linear-gradient(160deg,#1E8DA5,#0B4A7A)'}">
    <img src="${img}" alt="" style="display:block;width:100%;height:100%;object-fit:${escena ? 'cover' : 'contain'};${escena ? '' : 'padding:26px;box-sizing:border-box'}">
  </div>
  <img src="${A(IMG.tCelebra)}" alt="" style="position:absolute;left:226px;top:330px;width:92px;height:121px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,8,43,.5))">
  <div style="position:absolute;left:30px;right:30px;top:448px;text-align:center">
    <div style="font-weight:800;font-size:13px;line-height:1.3;color:#F5DB78">${esc(d.title || '')}</div>
    <div style="margin-top:6px;font-family:'Neue Montreal','Mulish',sans-serif;font-weight:700;font-size:21px;line-height:1.2;letter-spacing:-.01em;text-wrap:balance">${esc(d.sub || '')}</div>
  </div>
  <div style="position:absolute;left:44px;right:44px;top:548px;height:50px;box-sizing:border-box;border-radius:16px;background:#FFFFFF;color:#06325A;display:flex;align-items:center;gap:10px;padding:0 12px;box-shadow:0 10px 24px rgba(0,8,43,.4)">
    <img src="${A(IMG.teodoro)}" alt="" style="width:32px;height:32px;object-fit:contain;flex:none">
    <div style="line-height:1.15"><b style="display:block;font-family:'Neue Montreal','Mulish',sans-serif;font-size:14px">Descarga Theo</b><span style="font-size:11px;font-weight:600;color:#3E5F6B">y vive el Adviento con nosotros</span></div>
  </div>`;
  return el;
}

/** La imagen del día como archivo PNG (se arma una vez por día y queda guardada mientras dure la sesión). */
const cache = new Map();
export function imagenDia(n) {
  if (!cache.has(n)) {
    const p = aPng(tarjetaDia(n)).then(async url => ({ url, file: new File([await (await fetch(url)).blob()], archivo(n), { type: 'image/png' }) }));
    p.catch(() => cache.delete(n));
    cache.set(n, p);
  }
  return cache.get(n);
}
const guardar = (url, n) => { const a = document.createElement('a'); a.href = url; a.download = archivo(n); document.body.append(a); a.click(); a.remove(); };

register('compartirDia', {
  files: ['CD-Compartir-claro', 'CD-Compartir'],
  mount(root, p) {
    const n = p.day;
    const kick = root.querySelector('.cd-kicker'); if (kick) kick.textContent = TXT.kicker(n);
    const marco = root.querySelector('.cd-marco'), prev = root.querySelector('.cd-preview');
    marco?.classList.add('cd-cargando');
    if (reduced()) marco?.classList.remove('tb-flota-giro');
    // la imagen se arma al entrar: así «Compartir» abre la hoja del teléfono al toque (si se armara al tocar, el teléfono la bloquea)
    // (empieza cuando ya terminó la transición: armarla congela la pantalla un momento)
    const lista = new Promise(r => setTimeout(r, 420)).then(() => imagenDia(n));
    lista.then(({ url }) => { if (prev) { prev.src = url; prev.decode?.().catch(() => {}).finally(() => marco?.classList.remove('cd-cargando')); } })
      .catch(e => { console.warn('imagen del día', e); marco?.classList.remove('cd-cargando'); nota(...TXT.error); });
    on(root, 'Cerrar', () => back('mapa'));
    on(root, 'Compartir', async () => {
      let img; try { img = await lista; } catch { nota(...TXT.error); return; }
      try {
        if (navigator.canShare?.({ files: [img.file] })) { await navigator.share({ files: [img.file], text: TXT.mensaje(n), url: LINK }); return; }
      } catch (err) { if (err?.name === 'AbortError') return; }
      guardar(img.url, n); toast(...TXT.guardada);
    });
    on(root, 'Guardar imagen', async () => {
      try { const { url } = await lista; guardar(url, n); toast(...TXT.guardada); } catch { nota(...TXT.error); }
    });
  },
});

/** En la hoja «Mañana seguimos»: «Compartir el día» pasa a ser el botón principal y «Hasta mañana» queda debajo, como enlace. */
export function botonCompartir(root, n, hastaManana) {
  if (!puedeCompartir(n) || !hastaManana || root.querySelector('.cd-boton')) return;
  const b = hastaManana.cloneNode(false);
  b.removeAttribute('href'); b.setAttribute('role', 'button'); b.classList.add('cd-boton'); b.tabIndex = 0;
  b.innerHTML = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"></path><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"></path></svg><span>' + TXT.boton + '</span>';
  b.style.gap = '10px';
  hastaManana.before(b);
  hastaManana.classList.add('cd-secundario');
  b.addEventListener('click', e => { e.preventDefault(); go('compartirDia', { day: n }, 'push'); });
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } });
}
