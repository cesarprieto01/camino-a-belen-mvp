// Recorrido automático: node tools/e2e.mjs <escenario> <out-dir> [mobile]
import { chromium } from 'playwright';
import fs from 'fs';
const [scen = '0', dir = 'tmp/e2e', mobile] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
// sin --hide-scrollbars: las barras de scroll se ven como en un Mac con mouse (para detectarlas)
// Chrome for Testing si está; si no (caché de Playwright borrado), el Google Chrome del Mac. CHROME=<ruta> manda sobre los dos.
const CFT = '/Users/ces/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const executablePath = process.env.CHROME || (fs.existsSync(CFT) ? CFT : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
const b = await chromium.launch({ executablePath, ignoreDefaultArgs: ['--hide-scrollbars'] });
const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => { if (!/Failed to fetch/.test(e.message)) errs.push('PAGEERROR ' + e.message); });
p.on('console', m => { if (m.type() === 'error' && !/Failed to fetch|Failed to load resource/.test(m.text())) errs.push(m.text()); });
await p.goto('http://localhost:5190/app.html');
await p.evaluate(() => localStorage.clear());
// en frío (primer Chrome de la sesión) la app tarda más: se espera a que monte su primera pantalla, no un tiempo fijo
await p.reload(); await p.waitForSelector('#viewport .layer', { timeout: 20000 }); await p.waitForTimeout(600);
// la app arranca desde cero; los recorridos (salvo «inicio») parten del día 9 con 8 días hechos
// cada recorrido (salvo «inicio» y «completo») arranca del mismo estado, aunque se corran varios seguidos
// los juegos sorpresa están apagados en Adviento (RULES.sorpresa = {}, 11-dic); sus recorridos los prenden solo en la página de prueba
const prenderSorpresas = () => p.evaluate(async () => { const { RULES } = await import('/js/data.js'); Object.assign(RULES.sorpresa, { 3: 'memorama', 6: 'adivinanza', 9: 'desafio', 12: 'memorama', 15: 'adivinanza', 18: 'desafio', 21: 'memorama', 24: 'adivinanza' }); });
const base = async () => {
  await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: 9, inscrito: true, teaserVisto: true, panes: 120, theoboxAdviento: false }); for (let d = 0; d <= 8; d++) c.S.completos[d] = { contenido: true, trivia: d > 0, estrellas: d ? 2 : 0 }; [3, 6].forEach(d => c.S.sorpresas[d] = 'hecha'); c.S.ruletas[4] = 'adviento'; c.S.carta = { vista: false, firma: null, color: 1, firmadaDia: null, pospuesta: false, saltoFirma: false, abierta: false, compromisoVisto: true }; c.S.prendas = ['adviento']; c.S.traje = 'adviento'; c.S.prendasVistas = 1; c.save(); c.clearHistory(); c.go('hoy', {}, 'none', { tab: true }); }); // la ruleta 1 ya dio la bienvenida (traje de Adviento)
  await p.waitForTimeout(900);
};
let k = 0;
// detector de textos rotos: frases repetidas seguidas («ya se unieron ya se unieron…»), «undefined», «NaN»
const textCheck = async (name) => {
  const bad = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll('#viewport .layer *').forEach(el => {
      if (el.children.length > 2 || getComputedStyle(el).display === 'none') return;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (/(\b[\wáéíóúñ]+(?: [\wáéíóúñ]+){1,3} )\1{2,}/i.test(t + ' ')) out.push('repetido: ' + t.slice(0, 80));
      if (/\bundefined\b|\bNaN\b|\[object Object\]/.test(t)) out.push('valor roto: ' + t.slice(0, 80));
    });
    return [...new Set(out)];
  });
  bad.forEach(b => errs.push(`TEXTO en ${name}: ${b}`));
};
// INVENTARIO=<archivo.jsonl>: en cada captura anota las imágenes, fondos e íconos vectoriales de la pantalla (para entregar los assets sueltos)
const inventario = async (name) => {
  if (!process.env.INVENTARIO) return;
  const r = await p.evaluate(() => {
    const vis = el => { const b = el.getBoundingClientRect(); return b.width > 1 && b.height > 1 && getComputedStyle(el).visibility !== 'hidden'; };
    const rel = u => u.replace(location.origin + '/', '');
    // qué es: la etiqueta o el texto más cercano
    const ctx = el => { for (let e = el; e && !e.classList?.contains('layer'); e = e.parentElement) { const a = e.getAttribute?.('aria-label') || e.getAttribute?.('alt'); if (a) return a.slice(0, 60); if (/^(A|BUTTON)$/.test(e.tagName) && e.textContent.trim()) return e.textContent.trim().replace(/\s+/g, ' ').slice(0, 60); } return ''; };
    // ¿la ve el usuario? la lleva a la vista y mira 9 puntos: «tapada» si en todos hay algo opaco encima (imagen, canvas o fondo sólido)
    const pe = document.createElement('style'); pe.textContent = '*{pointer-events:auto !important}'; document.head.appendChild(pe);
    const visto = el => {
      const sc = []; for (let e = el.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) sc.push([e, e.scrollTop, e.scrollLeft]);
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const opac = x => { let o = 1; for (let e = x; e && e !== document.body; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity || 1); return o; };
      const op = opac(el);
      let res = 'fuera';
      if (op < 0.05) res = 'invisible';
      else {
        const b = el.getBoundingClientRect(); let pts = 0, libres = 0;
        for (const fx of [.2, .5, .8]) for (const fy of [.2, .5, .8]) {
          const x = b.left + b.width * fx, y = b.top + b.height * fy;
          if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
          pts++;
          const st = document.elementsFromPoint(x, y), k = st.indexOf(el);
          if (k < 0) continue;
          const tapa = st.slice(0, k).filter(e => !e.contains(el) && !e.closest('#panel, #panelBtn') && opac(e) >= 0.5).some(e => { if (/^(IMG|CANVAS|VIDEO)$/.test(e.tagName)) return true; const cs = getComputedStyle(e); const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/); const a = m ? (m[1].split(',')[3] === undefined ? 1 : parseFloat(m[1].split(',')[3])) : 0; return a >= 0.9 || /url\(/.test(cs.backgroundImage); });
          if (!tapa) libres++;
        }
        res = pts === 0 ? 'fuera' : libres > 0 ? 'si' : 'tapada';
      }
      sc.forEach(([e, t, l]) => e.scrollTo({ top: t, left: l, behavior: 'instant' }));
      return res;
    };
    const out = { screen: document.querySelector('#viewport .layer:last-child')?.dataset.screen, tema: document.documentElement.dataset.theme || 'claro', imgs: [], bgs: [], svgs: [] };
    document.querySelectorAll('#viewport .layer').forEach(L => {
      L.querySelectorAll('img').forEach(i => { if (vis(i) && i.currentSrc) out.imgs.push({ visto: visto(i), src: rel(i.currentSrc), nw: i.naturalWidth, nh: i.naturalHeight, w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height), ctx: ctx(i), capa: L.dataset.screen }); });
      L.querySelectorAll('*').forEach(e => { const cs = getComputedStyle(e); for (const v of [cs.backgroundImage, cs.maskImage, cs.webkitMaskImage]) (v || '').replace(/url\("?([^")]+)"?\)/g, (_, u) => { if (!u.startsWith('data:') && vis(e)) out.bgs.push({ visto: visto(e), src: rel(u), ctx: ctx(e), capa: L.dataset.screen }); }); });
      L.querySelectorAll('svg').forEach(v => { if (v.parentElement.closest('svg') || !vis(v)) return; const c = v.cloneNode(true); const col = getComputedStyle(v).color; c.querySelectorAll('*').forEach(x => { ['fill', 'stroke'].forEach(a => { if (x.getAttribute(a) === 'currentColor') x.setAttribute(a, col); }); }); ['fill', 'stroke'].forEach(a => { if (c.getAttribute(a) === 'currentColor') c.setAttribute(a, col); }); const b = v.getBoundingClientRect(); out.svgs.push({ visto: visto(v), html: c.outerHTML, w: Math.round(b.width), h: Math.round(b.height), ctx: ctx(v), capa: L.dataset.screen }); });
    });
    pe.remove();
    return out;
  });
  fs.appendFileSync(process.env.INVENTARIO, JSON.stringify({ flujo: scenActual, foto: name, ...r }) + '\n');
};
let scenActual = '';
// ninguna zona con scroll de la pantalla del teléfono muestra barra (en un celular no se ven)
const barras = async (name) => {
  const v = await p.evaluate(() => [...document.querySelectorAll('#viewport .layer, #viewport .layer *')].filter(el => { const cs = getComputedStyle(el); return (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth && el.offsetHeight - el.clientHeight > 2) || (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight && el.offsetWidth - el.clientWidth > 2); }).map(el => (el.getAttribute('aria-label') || el.className || el.tagName).toString().slice(0, 50)));
  v.forEach(x => errs.push(`BARRA DE SCROLL visible en ${name}: ${x}`));
};
const shot = async (name) => { await p.waitForTimeout(700); await textCheck(name); await barras(name); await inventario(name); await p.locator('#viewport').screenshot({ path: `${dir}/${String(++k).padStart(2, '0')}-${name}.png` }); };
const waitScreen = async (want, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await screen()) === want) return true; await p.waitForTimeout(150); } return false; };
const screen = () => p.evaluate(() => document.querySelector('#viewport .layer:last-child')?.dataset.screen);
// clic por texto o aria-label dentro de la capa visible
const tap = async (q) => {
  // al terminar el día 7 sin firma, Teodoro lo invita a firmar su compromiso: si la prueba busca otra cosa, se cierra (lo firma después)
  if ((await screen()) === 'cartaSecreta' && !/carta|letter|compromiso|commitment/i.test(q)) { await p.evaluate(() => document.querySelector('#viewport .layer:last-child [aria-label="Cerrar"]')?.click()); await p.waitForTimeout(1000); }
  const ok = await p.evaluate((q) => {
    const L = document.querySelector('#viewport .layer:last-child');
    const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const els = [...L.querySelectorAll('a,button,[role=button],[role=checkbox],[aria-label],[data-bound]')];
    const btns = els.filter(e => e.matches('a,button,[role=button],[role=checkbox]'));
    // el nombre exacto de una pestaña es la pestaña (el inicio de Theo trae cuentos que también empiezan por «Teodoro…»)
    const tab = [...L.querySelectorAll('nav.theo-tabbar a')].find(e => norm(e.getAttribute('aria-label')) === norm(q));
    const el = tab || els.find(e => norm(e.getAttribute('aria-label')).startsWith(norm(q))) || btns.find(e => norm(e.textContent) === norm(q)) || els.find(e => norm(e.textContent) === norm(q)) || btns.find(e => norm(e.textContent).startsWith(norm(q))) || els.find(e => norm(e.textContent).startsWith(norm(q)));
    if (!el) return false;
    el.scrollIntoView({ block: 'center' });
    el.click(); return true;
  }, q);
  if (!ok) errs.push(`NO ENCONTRADO «${q}» en ${await screen()}`);
  await p.waitForTimeout(600);
  if (process.env.DEBUG) console.log('tap', q, '→', await p.evaluate(() => [...document.querySelectorAll('#viewport .layer')].map(l => l.dataset.screen).join('>')));
  return ok;
};
// al terminar cada video o canción: calificar con 4 estrellas en «¡Terminaste!» (el siguiente paso lo toca quien llama)
const rate = async (tag = '') => { if ((await screen()) !== 'completado' || !(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .rate-row')))) { errs.push(`${tag}: «¡Terminaste!» sin la fila de calificar (${await screen()})`); return; } await tap('4 de 5 estrellas'); const k = await p.evaluate(async () => (await import('/js/core.js')).S.calificaciones); if (!k || !Object.values(k).includes(4)) errs.push(`${tag}: no se guardó la calificación`); };
// al unirse salen los 4 slides del reto: «Siguiente» tres veces y «¡Vamos!» lleva a «¡Ya estás dentro!»
const pasarSlides = async (tag) => {
  if (!(await waitScreen('retoSlides', 4000)) && !(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .rs-cta')))) { errs.push(`${tag}: al unirse no salen los slides (${await screen()})`); return; }
  for (let i = 0; i < 3; i++) { await tap('Siguiente'); await p.waitForTimeout(250); }
  await tap('¡Vamos!'); await p.waitForTimeout(1200);
};
const scenario = async (i) => { if (!(await p.evaluate(() => document.getElementById('panel')?.classList.contains('open')))) { /* pintado pero cerrado también cuenta como cerrado */ await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(500); } await p.evaluate(() => document.querySelector(`[data-tab="rec"]`)?.click()); await p.waitForTimeout(150); await p.evaluate(t => [...document.querySelectorAll('[data-scen]')].find(b => b.querySelector('b')?.textContent.trim() === t)?.click(), i); await p.waitForTimeout(900); };
const answerTrivia = async () => {
  for (let q = 0; q < 5; q++) {
    // contesta bien leyendo los datos del juego
    await p.evaluate(async () => {
      const { TRIVIA } = await import('/js/data.js');
      const L = document.querySelector('#viewport .layer:last-child');
      const label = L.querySelector('[role=progressbar]')?.getAttribute('aria-label') || '';
      window.__q = label;
    });
    const info = await p.evaluate(async () => {
      const { TRIVIA } = await import('/js/data.js');
      const { cur } = await import('/js/core.js');
      const q = TRIVIA[cur.params.day][cur.params.i || 0];
      return { a: q.a, o: q.o.map(o => o.t || o) };
    });
    if (q === 1 && !Array.isArray(info.a)) { const wrong = info.o.find((_, i) => i !== info.a); await tap(wrong); await shot('trivia-pista'); }
    if (Array.isArray(info.a)) { for (const i of info.a) await tap(info.o[i]); await shot('trivia-varias'); await tap('Comprobar'); }
    else await tap(info.o[info.a]);
    await shot('trivia-q' + (q + 1));
    await tap(q < 4 ? 'Siguiente' : 'Ver resultado');
  }
};
const flows = {
  async dia() {
    await shot('hoy');
    await tap('Continuar la aventura'); await shot('mapa');
    await tap('Ver video'); await shot('reproductor');
    await p.waitForTimeout(9500); await shot('completado'); await rate('dia'); await shot('calificado');
    await tap('¡A jugar!'); await shot('trivia');
    await answerTrivia(); await shot('trivia-fin');
    await tap('Volver al camino'); await p.waitForTimeout(1500); await shot('mapa-avanza'); // abre «Mañana seguimos» sobre el mapa
  },
  // la ruleta solo se juega tocándola en el mapa: día 11 → tocar la ruleta → girar → premio → vuelve al mapa
  async ruleta() {
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: 11, inscrito: true, teaserVisto: true, forzarPremio: 'panes' }); for (let d = 0; d <= 11; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; c.save(); c.clearHistory(); c.go('mapa', {}, 'none', { tab: true }); });
    await p.waitForTimeout(1500); await shot('mapa');
    const hoja = await p.evaluate(() => document.querySelector('#viewport .layer:last-child [data-sheet]')?.textContent || '');
    if (/Ruleta/.test(hoja)) errs.push('la hoja del día todavía habla de la ruleta: ' + hoja.replace(/\s+/g, ' ').slice(0, 140));
    const lbl = () => p.evaluate(() => document.querySelector('#viewport .layer:last-child [aria-label^="Ruleta de la semana 2"]')?.textContent.replace(/\s+/g, ' ').trim());
    if (!/¡Gírala!/.test(await lbl() || '')) errs.push('la ruleta del día 11 no dice «¡Gírala!»: ' + await lbl());
    await tap('Ruleta de la semana 2'); await p.waitForTimeout(900);
    if ((await screen()) !== 'ruletaPop') errs.push('tocar la ruleta del mapa no abre la ruleta: ' + await screen());
    await shot('ruleta'); await tap('¡Girar!'); await p.waitForTimeout(5200); await shot('premio');
    if (!['ruletaPremio', 'premioCuarto'].includes(await screen())) errs.push('girar no lleva al premio: ' + await screen());
    await tap('Volver al camino'); await p.waitForTimeout(1500);
    if ((await screen()) !== 'mapa') errs.push('el premio no vuelve al mapa: ' + await screen());
    if (!/ya la giraste/.test(await p.evaluate(() => document.querySelector('#viewport .layer:last-child [aria-label^="Ruleta de la semana 2"]')?.getAttribute('aria-label') || ''))) errs.push('la ruleta girada no queda como «ya la giraste»');
    // ya girada: un aviso con el premio, no otra ruleta
    await tap('Ruleta de la semana 2'); await p.waitForTimeout(600);
    if ((await screen()) !== 'mapa') errs.push('tocar una ruleta girada no se queda en el mapa: ' + await screen());
    // la de un día que aún no llega: aviso con la fecha
    await tap('Ruleta de la semana 3'); await p.waitForTimeout(600);
    if ((await screen()) !== 'mapa') errs.push('tocar una ruleta futura no se queda en el mapa: ' + await screen());
    // TheoBox (gran premio): forzada el día 11 no sale; el día 24 sí, una vez; con dueño no sale
    // modelo anterior (una sola TheoBox, día 24): «TheoBox en juego» apagada; extra = { tbJuego, mercado, salta } para el modelo nuevo
    const girarTB = (hoy, theobox, extra = {}) => p.evaluate(async ([hoy, theobox, { salta = [], ...extra }]) => {
      const c = await import('/js/core.js'); c.reset({ hoy, inscrito: true, teaserVisto: true, plan: 'premium', forzarPremio: 'theobox', theobox, tbJuego: false, theoboxAdviento: true, ...extra }); // la TheoBox en Adviento viene apagada: estas pruebas la prenden
      for (let d = 0; d < hoy; d++) if (!salta.includes(d)) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; c.S.completos[hoy] = { contenido: true }; c.save(); c.clearHistory();
      c.go('mapa', {}, 'none', { tab: true }); c.go('ruletaPop', { day: hoy }, 'modal');
    }, [hoy, theobox, extra]);
    const tb = () => p.evaluate(async () => { const c = await import('/js/core.js'); return [c.S.theobox, Object.values(c.S.ruletas).includes('theobox')]; });
    await girarTB(11, 'libre'); await p.waitForTimeout(900); await tap('¡Girar!'); await p.waitForTimeout(5400);
    if ((await tb())[1]) errs.push('la TheoBox salió antes del día 24');
    await girarTB(24, 'otra'); await p.waitForTimeout(900); await tap('¡Girar!'); await p.waitForTimeout(5400);
    if ((await tb())[1]) errs.push('la TheoBox salió aunque ya tenía dueño');
    // TheoBox en juego (USA): la ruleta de la semana la da solo con la semana completa; en LATAM nunca sale en la ruleta
    const gris = () => p.evaluate(() => /grayscale/.test(document.querySelector('#viewport .layer:last-child img[src*="theobox-casilla"]')?.style.filter || ''));
    await girarTB(11, 'libre', { tbJuego: true, mercado: 'usa', salta: [9] }); await p.waitForTimeout(900);
    if (!(await gris())) errs.push('TheoBox en juego: con un día sin hacer la casilla de la TheoBox no sale apagada');
    await tap('¡Girar!'); await p.waitForTimeout(5400);
    if ((await tb())[1]) errs.push('TheoBox en juego: salió con la semana incompleta');
    await girarTB(11, 'libre', { tbJuego: true, mercado: 'latam' }); await p.waitForTimeout(900); await tap('¡Girar!'); await p.waitForTimeout(5400);
    if ((await tb())[1]) errs.push('TheoBox en juego: en LATAM salió en la ruleta');
    await girarTB(11, 'libre', { tbJuego: true, mercado: 'usa' }); await p.waitForTimeout(900);
    if (await gris()) errs.push('TheoBox en juego: semana completa y la casilla de la TheoBox sale apagada');
    await tap('¡Girar!'); await p.waitForTimeout(7400);
    if (!(await tb())[1]) errs.push(`TheoBox en juego: semana completa en la ruleta 11 y la TheoBox no salió (${await screen()})`);
    await girarTB(24, 'libre'); await p.waitForTimeout(900); await shot('ruleta-24'); await tap('¡Girar!'); await p.waitForTimeout(7400); await shot('theobox');
    const [estadoTB, salio] = await tb();
    if (!salio || estadoTB !== 'mia' || (await screen()) !== 'tbGano') errs.push('el día 24 con la TheoBox libre no lleva a «¡Ganaste la TheoBox!»: ' + estadoTB + ' · ' + await screen());
  },
  // TheoBox ganada: reclamarla (datos en dos pasos) → «Va en camino» → «Comparte tu premio»; con «Ahora no», espera en el mapa.
  // Ya reclamada, el mapa, el inicio y Ajustes llevan a «Mi TheoBox». En el tema claro van las pantallas claras
  // modelo anterior de la TheoBox (una sola, día 24): con «TheoBox en juego» apagada
  async theobox() {
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ tbJuego: false, theoboxAdviento: true, hoy: 24, inscrito: true, teaserVisto: true, plan: 'premium', theobox: 'mia', theoboxReclamada: false }); for (let d = 0; d <= 24; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; c.S.ruletas[24] = 'theobox'; c.save(); c.clearHistory(); c.go('tbGano', { day: 24 }, 'none'); });
    await p.waitForTimeout(1500); await shot('gano');
    if (!(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .tb-claro')))) errs.push('en el tema claro «¡Ganaste!» no sale clara');
    await tap('Ahora no'); await p.waitForTimeout(1500);
    if ((await screen()) !== 'mapa' || !(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .tb-espera')))) errs.push('«Ahora no» no deja la TheoBox esperando en el mapa: ' + await screen());
    await shot('mapa-espera');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child .tb-espera-cta')?.click()); await p.waitForTimeout(1000);
    if ((await screen()) !== 'tbDatos') errs.push('«Reclamar» del mapa no abre los datos: ' + await screen());
    await p.evaluate(() => { document.querySelector('#viewport .layer:last-child #tb-correo').value = ''; });
    await tap('Continuar'); await p.waitForTimeout(400);
    if ((await screen()) !== 'tbDatos' || (await p.evaluate(() => document.querySelectorAll('#viewport .layer:last-child .tb-error:not([hidden])').length)) < 3) errs.push('los datos vacíos no muestran sus errores');
    const L = '#viewport .layer:last-child';
    await p.fill(L + ' #tb-nombre', 'Ana Martínez'); await p.fill(L + ' #tb-correo', 'ana@correo.com'); await p.fill(L + ' #tb-telefono', '305 555 1234');
    await tap('Continuar'); await p.waitForTimeout(800);
    if ((await screen()) !== 'tbDireccion') errs.push('«Continuar» no lleva a la dirección: ' + await screen());
    await p.selectOption(L + ' #tb-pais', 'Colombia');
    if ((await p.evaluate(() => document.querySelector('#viewport .layer:last-child label[for=tb-region]').textContent)) !== 'Departamento') errs.push('con Colombia no pide el departamento');
    await p.selectOption(L + ' #tb-region', 'Antioquia'); await p.selectOption(L + ' #tb-ciudad', 'Medellín');
    await p.fill(L + ' #tb-direccion', 'Calle 10 # 43-12');
    await tap('Reclamar mi TheoBox'); await p.waitForTimeout(400);
    if ((await screen()) !== 'tbDireccion') errs.push('se pudo reclamar sin aceptar las bases');
    await p.check(L + ' #tb-bases'); await tap('Reclamar mi TheoBox'); await p.waitForTimeout(1500); await shot('en-camino');
    const st = await p.evaluate(async () => { const c = await import('/js/core.js'); return [c.S.theoboxReclamada, c.S.theoboxEnvio?.ciudad]; });
    if ((await screen()) !== 'tbEnCamino' || !st[0] || st[1] !== 'Medellín') errs.push('reclamar no guarda el envío ni muestra «Va en camino»: ' + JSON.stringify(st));
    await tap('Compartir'); await p.waitForTimeout(1200); await shot('compartir');
    if ((await screen()) !== 'tbCompartir') errs.push('«Compartir» no abre «Comparte tu premio»: ' + await screen());
    await tap('Cerrar'); await p.waitForTimeout(900); await tap('Volver al camino'); await p.waitForTimeout(1500);
    const aviso = await p.evaluate(() => document.querySelector('#viewport .layer:last-child .tb-espera')?.textContent || '');
    if ((await screen()) !== 'mapa' || !/va en camino/.test(aviso)) errs.push('ya reclamada, el mapa no avisa que va en camino: ' + await screen() + ' · ' + aviso);
    await shot('mapa-en-camino');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child .tb-espera-cta')?.click()); await p.waitForTimeout(1200); await shot('mi-theobox');
    const mi = await p.evaluate(() => document.querySelector('#viewport .layer:last-child')?.textContent || '');
    if ((await screen()) !== 'tbMiTheobox' || !/Medellín, Antioquia, Colombia/.test(mi) || !/La preparamos para ti/.test(mi)) errs.push('«Ver envío» no abre Mi TheoBox con el envío: ' + await screen());
    if (/\[Paquetería\]/.test(mi)) errs.push('Mi TheoBox muestra la guía antes de que salga');
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.theoboxPaso = 3; c.save(); c.go('hoy', {}, 'none', { tab: true }); }); await p.waitForTimeout(1800); await shot('inicio-en-camino');
    if (!(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .tb-inicio')))) errs.push('el inicio no muestra la card de la TheoBox en camino');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child .tb-inicio .tb-espera-cta')?.click()); await p.waitForTimeout(1200);
    if ((await screen()) !== 'tbMiTheobox' || !(await p.evaluate(() => /\[Paquetería\]/.test(document.querySelector('#viewport .layer:last-child').textContent)))) errs.push('la card del inicio no abre Mi TheoBox con la guía (ya salió): ' + await screen());
    await tap('Atrás'); await p.waitForTimeout(1000); await tap('Ajustes'); await p.waitForTimeout(1200); await shot('ajustes');
    if ((await screen()) !== 'ajustes') errs.push('el engrane del inicio no abre Ajustes: ' + await screen());
    await tap('Mi TheoBox'); await p.waitForTimeout(1200);
    if ((await screen()) !== 'tbMiTheobox') errs.push('Ajustes › Mis premios no abre Mi TheoBox: ' + await screen());
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.theoboxPaso = 4; c.save(); c.go('hoy', {}, 'none', { tab: true }); }); await p.waitForTimeout(1500);
    if (await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .tb-inicio'))) errs.push('ya entregada, el inicio sigue mostrando la card');
  },
  async memorama() {
    await prenderSorpresas();
    await scenario('Memorama'); await shot('mapa');
    // el fin de la trivia ya no ofrece el juego sorpresa (apagado en Adviento): se entra directo a sus reglas
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.completos[3] = { contenido: true, trivia: true, estrellas: 2 }; c.save(); c.go('memoramaReglas', { day: 3 }); });
    await p.waitForTimeout(800); await shot('memorama-reglas');
    await tap('¡A jugar!'); await shot('memorama');
    // resolver: voltear por parejas
    const n = await p.evaluate(() => document.querySelectorAll('.mm-card').length);
    await p.evaluate(async () => {
      const cards = [...document.querySelectorAll('.mm-card')];
      const key = c => c.querySelector('.mm-back img').src;
      const seen = new Set();
      for (const c of cards) { if (seen.has(c)) continue; const m = cards.find(x => x !== c && !seen.has(x) && key(x) === key(c)); seen.add(c); seen.add(m); c.click(); await new Promise(r => setTimeout(r, 120)); m.click(); await new Promise(r => setTimeout(r, 200)); }
    });
    await shot('memorama-hecho'); await p.waitForTimeout(1500); await shot('memorama-fin');
  },
  async adivinanza() {
    await prenderSorpresas();
    await scenario('Adivinanza');
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.completos[7] = { contenido: true, trivia: true, estrellas: 2 }; c.save(); c.go('adivinanzaIntro', { day: 7 }); });
    await shot('intro'); await tap('¡A jugar!'); await shot('listos'); await tap('¿Listos?'); await shot('juego');
    await tap('¡La adivinaron!'); await shot('w2'); for (const a of ['Pasar a otra palabra', '¡La adivinaron!', '¡La adivinaron!', '¡La adivinaron!']) { await tap('¿Listos?'); await tap(a); }
    await shot('fin');
  },
  async desafio() {
    await prenderSorpresas();
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('desafioIntro', { day: 9 }); });
    await shot('intro'); await tap('¡Vamos!'); await shot('carta'); await tap('Sacar otra carta'); await shot('otra'); await p.evaluate(() => [...document.querySelectorAll('#viewport .layer:last-child a')].find(a => a.textContent.trim().startsWith('¡Lo hicimos'))?.click()); await p.waitForTimeout(200);
    if ((await screen()) !== 'desafio') errs.push('«¡Lo hicimos!» no celebra en la carta: pasó directo a ' + await screen());
    await shot('sello');
    if (!(await waitScreen('desafioFin', 4000))) errs.push('tras la celebración no llega «¡Desafío cumplido!»'); await p.waitForTimeout(700); await shot('fin');
    // en oscuro (día 18): el sello lleva el borde azul noche
    if (!(await p.evaluate(() => document.querySelectorAll('[data-tema]').length))) { await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(500); }
    await p.evaluate(() => document.querySelector('[data-tema="oscuro"]')?.click()); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(500);
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('desafioIntro', { day: 18 }); }); await p.waitForTimeout(900); await tap('¡Vamos!');
    await p.evaluate(() => [...document.querySelectorAll('#viewport .layer:last-child a')].find(a => a.textContent.trim().startsWith('¡Lo hicimos'))?.click()); await p.waitForTimeout(200); await shot('sello-oscuro');
    if (!(await waitScreen('desafioFin', 4000))) errs.push('en oscuro no llega «¡Desafío cumplido!»'); await p.waitForTimeout(700); await shot('fin-oscuro');
  },
  async antes() {
    await scenario('Sin inscribirse'); await p.waitForTimeout(2200); await shot('hoy-sin-unirse');
    if ((await screen()) !== 'hoy') errs.push('al entrar de cero se abrió algo solo: ' + await screen());
    await tap('Únete al reto'); await p.waitForTimeout(1600); await shot('slides'); await pasarSlides('antes'); await shot('listo');
    if ((await screen()) !== 'listo') errs.push('«Únete al reto» → slides → «¡Vamos!» no abre «¡Ya estás dentro!»: ' + await screen());
    // el preregistro termina en Mundos: Adviento resaltada con «Ya estás dentro» y el botón amarillo de invitar
    await tap('Ver mi mundo'); await p.waitForTimeout(1500); await shot('mundos');
    if ((await screen()) !== 'mundos') errs.push('«Ver mi mundo» no lleva a Mundos: ' + await screen());
    const m = await p.evaluate(() => { const L = document.querySelector('#viewport .layer:last-child'); return { dentro: !!L.querySelector('.mundos-dentro'), invitar: !!L.querySelector('.mundos-accion') }; });
    if (!m.dentro || !m.invitar) errs.push('Mundos recién unida sin «Ya estás dentro» o sin «Invitar amigos»: ' + JSON.stringify(m));
    // Enero bloqueado: globo sobre la isla, sin salir de Mundos
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child [aria-label^="Mundo Enero"]')?.click()); await p.waitForTimeout(500); await shot('enero');
    if (!(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .mundos-globo')))) errs.push('tocar Enero no muestra su globo');
    // Adviento ya dentro: se ilumina y sale «Ya estás dentro» por 5 s, sin salir de Mundos
    const pill = () => p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .mundos-dentro:not(.saliendo)'));
    await p.waitForTimeout(5600);
    if (await pill()) errs.push('al llegar recién unida, «Ya estás dentro» no se va a los 5 s');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child a[aria-label^="Adviento:"]')?.click()); await p.waitForTimeout(800); await shot('mundos-toque');
    if ((await screen()) !== 'mundos') errs.push('ya dentro, tocar Adviento sale de Mundos: ' + await screen());
    if (!(await pill())) errs.push('ya dentro, tocar Adviento no muestra «Ya estás dentro»');
    await p.waitForTimeout(5000);
    if (await pill()) errs.push('«Ya estás dentro» no se va a los 5 s del toque');
    await tap('Invitar amigos'); await p.waitForTimeout(900); await shot('invitacion');
    if ((await screen()) !== 'invitacion') errs.push('«Invitar amigos» de Mundos no abre la invitación: ' + await screen());
  },
  async reto() {
    await scenario('Reto en familia'); await tap('Ver el reto'); await shot('hub'); await tap('¡Lo hicimos!'); await p.waitForTimeout(1200); await shot('completado');
    // los retos y el juego en familia muestran sus pasos (del cronograma) y el descargable del día
    const hubDe = async (n) => { await p.evaluate(async (n) => { const c = await import('/js/core.js'); c.go('hub', { day: n }, 'none'); }, n); await p.waitForTimeout(900); return p.evaluate(() => { const L = document.querySelector('#viewport .layer:last-child'); return { pasos: [...L.querySelectorAll('.hub-pasos li')].map(li => li.textContent), txt: L.textContent }; }); };
    for (const [n, re] of [[6, /perdonar/], [13, /colores/], [19, /linterna/], [14, /oído/]]) { const h = await hubDe(n); if (h.pasos.length < 2 || !re.test(h.pasos.join(' '))) errs.push(`hub del día ${n} sin sus pasos: ` + JSON.stringify(h.pasos)); }
    const h13 = await hubDe(13); if (!/Pesebre para colorear/.test(h13.txt)) errs.push('el hub del día 13 no ofrece el pesebre para colorear');
    await shot('hub-pasos');
  },
  async regreso() { await scenario('Regreso tras una semana'); await shot('regreso'); await tap('Empezar por hoy'); await shot('mapa'); },
  async atrasado() { await scenario('Va atrasado'); await shot('hoy-atrasado'); await tap('Continuar la aventura'); await shot('mapa'); },
  async nochebuena() { await scenario('Nochebuena · firma (le faltan días)'); await shot('carta-secreta'); if (!(await tap('Sign the letter'))) { errs.pop(); await tap('Firmar la carta'); } await p.waitForTimeout(900); await shot('carta-firma'); await scenario('La carta de Teodoro'); await shot('carta'); }, // la carta de Teodoro (carta.js)
  async oscuro() {
    await p.evaluate(() => document.querySelector('[data-tema="oscuro"]')?.click()); await p.waitForTimeout(900); await shot('hoy');
    await tap('Continuar la aventura'); await shot('mapa'); await tap('Ver video'); await shot('repro');
    await p.waitForTimeout(9500); await tap('¡A jugar!'); await shot('trivia'); await answerTrivia(); await shot('fin');
  },
  async post() { await scenario('Terminó incompleto'); await shot('hoy-incompleto'); await scenario('Terminó completo'); await shot('hoy-completo'); },
  // regresos al origen: cada «Ahora no», «Cerrar» o «Volver» deja donde estabas
  async nav() {
    const expect = async (want, why) => { await p.waitForTimeout(700); const s = await screen(); if (s !== want) errs.push(`${why}: esperaba ${want}, quedó ${s}`); };
    await scenario('Sin inscribirse'); await p.waitForTimeout(1500);
    await p.waitForTimeout(700); await expect('hoy', 'al entrar de cero no se abre nada solo');
    await tap('Teodoro'); await expect('teodoro', 'tab Teodoro'); await shot('teodoro-sin');
    // la card del tab Teodoro es la misma del inicio: vidrio empañado y «Únete al reto»
    if (!(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child :is(img[src*="ffc14384"], canvas.vidrio-dedo)')))) errs.push('la card del tab Teodoro no es la del inicio (vidrio empañado)');
    await tap('Únete al reto'); await p.waitForTimeout(1600); await pasarSlides('nav'); await expect('listo', 'inscribirme desde Teodoro'); await shot('listo');
    await tap('Invitar amigos'); await expect('invitacion', 'invitar'); await shot('invitacion');
    await tap('Vista previa del enlace'); await expect('teaser', 'vista previa'); await tap('Únete al reto'); await expect('invitacion', 'vista previa vuelve');
    await tap('Volver'); await expect('listo', 'volver de invitación');
    await tap('Ver mi mundo'); await expect('mundos', 'unido desde el cuarto, «¡Ya estás dentro!» lleva a Mundos');
    await tap('Volver al cuarto de Teodoro'); await p.waitForTimeout(1500); await expect('teodoro', 'de Mundos al cuarto'); await shot('teodoro-dentro');
    if (!(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child img[alt*="de espaldas"]')))) errs.push('ya dentro, la card del tab Teodoro no es la del inicio (Teodoro de espaldas)');
    await tap('Saber más'); await expect('mundos', '«Saber más» abre los mundos antes del 29'); await shot('mundos-antes');
    await tap('Volver al cuarto de Teodoro'); await expect('teodoro', 'de los mundos a Teodoro');
    await tap('Mundos de Teodoro'); await expect('mundos', 'la isla abre los mundos antes del 29'); await tap('Volver al cuarto de Teodoro'); await expect('teodoro', 'isla: vuelve a Teodoro');
    await tap('Hoy'); await expect('hoy', 'tab Hoy'); await shot('hoy-dentro');
    await tap('Saber más'); await expect('mundos', '«Saber más» del inicio abre los mundos');
    await p.goBack(); await expect('hoy', 'de los mundos vuelve a Hoy');
    // ya empezó y no está inscrito: «Unirme al camino» entra directo
    await scenario('Hoy, tab Teodoro y Mundos'); await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.inscrito = false; c.save(); c.go('hoy', {}, 'none', { tab: true }); }); await p.waitForTimeout(900);
    await tap('Unirme gratis'); await expect('mapa', 'unirse tarde'); await tap('Atrás'); await expect('hoy', 'unirse vuelve a Hoy');
    await tap('Teodoro'); await tap('Mundos de Teodoro'); await expect('mundos', 'la isla abre los mundos'); await tap('Adviento'); await expect('mapa', 'mapa desde mundos');
    await tap('Atrás'); await expect('mundos', 'volver del mapa'); await tap('Volver'); await expect('teodoro', 'mundos vuelve a Teodoro');
    // atrás del sistema
    await tap('Continuar la aventura'); await expect('mapa', 'mapa otra vez'); await p.goBack(); await expect('teodoro', 'atrás del sistema en el mapa'); await tap('Ver mis mundos'); await p.goBack(); await expect('teodoro', 'atrás del sistema en mundos'); await p.goBack(); await expect('teodoro', 'atrás en una pestaña no sale');
  },
  // un día sin sorpresa: el mapa avanza y sale «Mañana seguimos» como hoja sobre el mapa
  async cerrado() {
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: 10, inscrito: true }); for (let d = 0; d < 10; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; c.S.completos[10] = { contenido: true, trivia: true, estrellas: 3 }; c.S.pasoAnimado = 10; c.save(); c.go('mapa', { thenCerrado: true }, 'none'); });
    await p.waitForTimeout(3200); await shot('cerrado');
    const ov = await p.evaluate(() => [...document.querySelectorAll('#viewport .layer')].map(l => l.dataset.screen).join('>'));
    if (ov !== 'mapa>cerrado') errs.push('cerrado no es hoja sobre el mapa: ' + ov);
    // ya no se califica el día al cerrarlo (se califica cada video al terminarlo)
    if (await p.evaluate(() => /¿Les gustó hoy\?/.test(document.querySelector('#viewport .layer:last-child').textContent))) errs.push('el cierre del día todavía pide «¿Les gustó hoy?»');
    await tap('Hasta mañana'); await p.waitForTimeout(900); await shot('hoy-fin');
  },
  // entrar por primera vez: desde cero hasta el día 1
  async inicio() {
    await p.waitForTimeout(800);
    const s0 = await p.evaluate(async () => { const c = await import('/js/core.js'); return { hoy: c.S.hoy, inscrito: c.S.inscrito }; });
    if (s0.hoy !== -1 || s0.inscrito) errs.push('no arranca desde cero: ' + JSON.stringify(s0));
    await waitScreen('hoy'); await p.waitForTimeout(1800);
    if ((await screen()) !== 'hoy') errs.push('al entrar de cero se abrió algo solo: ' + await screen());
    await shot('hoy-de-cero'); await tap('Únete al reto'); await p.waitForTimeout(1600); await shot('slides'); await pasarSlides('inicio'); await shot('listo');
    if ((await screen()) !== 'listo') errs.push('«Únete al reto» → slides → «¡Vamos!» no abre «¡Ya estás dentro!»: ' + await screen());
    await tap('Ver mi mundo'); await p.waitForTimeout(1500); await shot('mundos-recien-unida');
    if ((await screen()) !== 'mundos') errs.push('«Ver mi mundo» no lleva a Mundos: ' + await screen());
    await tap('Volver al inicio'); await p.waitForTimeout(3200); await shot('hoy-dentro');
    if ((await screen()) !== 'hoy') errs.push('«Volver al inicio» de Mundos no vuelve a Hoy: ' + await screen());
    if (await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child img[src*="ffc14384"]'))) errs.push('el vidrio no se limpió al volver');
    await tap('Saber más'); await p.waitForTimeout(800);
    if ((await screen()) !== 'mundos') errs.push('antes del 29, «Saber más» no abre los mundos: ' + await screen());
    await shot('mundos-antes');
    await tap('Adviento'); await p.waitForTimeout(900);
    if ((await screen()) !== 'mundos' || !(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .mundos-dentro')))) errs.push('antes del 29, tocar Adviento ya unido no muestra «Ya estás dentro» en Mundos: ' + await screen());
    await tap('Volver al cuarto de Teodoro'); await p.waitForTimeout(800);
    if ((await screen()) !== 'hoy') errs.push('volver de los mundos no regresa a Hoy: ' + await screen());
    // pasan dos medianoches: al 28 (un día antes, se abre el intro) y del 28 al 29 (empieza el camino)
    if (!(await p.evaluate(() => !!document.querySelector('[data-act="dayPlus"]')))) { await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(500); }
    await p.evaluate(() => document.querySelector('[data-act="dayPlus"]')?.click()); await p.waitForTimeout(1200); await shot('dia0-intro');
    await p.evaluate(() => document.querySelector('[data-act="dayPlus"]')?.click()); await p.waitForTimeout(1200); await shot('dia1');
    const s1 = await p.evaluate(async () => { const c = await import('/js/core.js'); return { hoy: c.S.hoy, bat: c.S.bateria }; });
    if (s1.hoy !== 1 || s1.bat !== 4) errs.push('día 1 mal: ' + JSON.stringify(s1)); // cada noche baja una rayita: el día 1 amanece en 4
    if (!(await p.evaluate(() => /Iniciar la aventura/.test(document.querySelector('#viewport .layer:last-child').textContent)))) errs.push('el día 1 no dice «Iniciar la aventura»');
  },
  // hojas de página: free sobre el reto, calificación sobre el mapa
  async paginas() {
    const layers = () => p.evaluate(() => [...document.querySelectorAll('#viewport .layer')].map(l => l.dataset.screen + (l.classList.contains('ov-page') ? '(hoja)' : '')).join('>'));
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.plan = 'free'; c.S.hoy = 13; for (let d = 9; d < 13; d++) c.S.completos[d] = { contenido: true, trivia: true }; c.save(); c.go('hub', { day: 13 }, 'none'); });
    await p.waitForTimeout(900); await tap('Pesebre para colorear'); await p.waitForTimeout(500); await shot('free');
    if (await layers() !== 'hub>free(hoja)') errs.push('free no es hoja sobre el reto: ' + await layers());
    await tap('Ahora no'); await p.waitForTimeout(500);
    if (await layers() !== 'hub') errs.push('al cerrar free no queda el reto: ' + await layers());
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: -1, inscrito: true, teaserVisto: true }); c.save(); c.clearHistory(); c.go('hoy', {}, 'none', { tab: true }); });
    await p.waitForTimeout(900); await tap('Saber más'); await p.waitForTimeout(600); await shot('mundos-antes');
    if ((await screen()) !== 'mundos') errs.push('«Saber más» no abre los mundos: ' + await screen());
    await p.goBack(); await p.waitForTimeout(600);
    if (await layers() !== 'hoy') errs.push('atrás del sistema no vuelve a Hoy: ' + await layers());
  },
  // EL FLUJO ENTERO como una familia: inscripción con los slides → día 0 → los 26 días → Nochebuena → Navidad
  async completo() {
    const cur = () => p.evaluate(async () => { const c = await import('/js/core.js'); return { s: c.cur.name, p: c.cur.params, hoy: c.S.hoy, bat: c.S.bateria, panes: c.S.panes }; });
    const clickYellow = () => p.evaluate(() => { const L = document.querySelector('#viewport .layer:last-child'); const a = [...L.querySelectorAll('a,button,[role=button]')].find(e => /F5DB78|245, 219, 120/i.test(e.getAttribute('style') || '') && e.offsetParent !== null && !/Premium/.test(e.textContent)); if (!a) return false; a.click(); return a.textContent.trim().slice(0, 30); });
    const sheetCta = () => p.evaluate(() => { const L = document.querySelector('#viewport .layer:last-child'); const a = L.querySelector('[data-sheet] a'); if (!a) return false; a.click(); return a.textContent.trim().slice(0, 30); });
    const nextDay = async () => { if (!(await p.evaluate(() => !!document.querySelector('[data-act="dayPlus"]')))) { await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(400); } await p.evaluate(() => document.querySelector('[data-act="dayPlus"]').click()); await p.waitForTimeout(1300); await p.evaluate(() => { if (innerWidth <= 1100) document.getElementById('panelBtn')?.click(); }); await p.waitForTimeout(300); };
    const finishPlayer = () => p.evaluate(() => { const sl = document.querySelector('#viewport .layer:last-child [role=slider]'); if (!sl) return false; const r = sl.getBoundingClientRect(); sl.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.right - 1, clientY: r.top + r.height / 2 })); return true; });
    const playMemorama = async () => {
      const groups = await p.evaluate(() => { const m = {}; [...document.querySelectorAll('#viewport .layer:last-child .mm-card')].forEach((b, i) => { const s = b.querySelector('.mm-back img').getAttribute('src'); (m[s] ||= []).push(i); }); return Object.values(m); });
      for (const [a, b] of groups) { for (const i of [a, b]) { await p.evaluate(i => document.querySelectorAll('#viewport .layer:last-child .mm-card')[i].click(), i); await p.waitForTimeout(120); } await p.waitForTimeout(250); }
    };
    // 1) antes del 29
    await p.waitForTimeout(800);
    await waitScreen('hoy'); await p.waitForTimeout(1800); if ((await screen()) !== 'hoy') errs.push('al entrar de cero se abrió algo solo: ' + await screen());
    await tap('Únete al reto'); await p.waitForTimeout(1600); await pasarSlides('completo'); await shot('c-listo');
    await tap('Ver mi mundo'); await p.waitForTimeout(1200); await tap('Volver al inicio'); await p.waitForTimeout(1200); await shot('c-dentro');
    // 2) los 26 días
    const visto = new Set();
    await nextDay(); await p.waitForTimeout(600); // el 28 de noviembre (día 0) se abre el intro; el camino empieza al día siguiente
    for (let d = 1; d <= 26; d++) {
      await nextDay();
      if (await screen() !== 'hoy') errs.push(`día ${d}: no abre en Hoy`);
      await textCheck('hoy-' + d);
      await tap(d === 1 ? 'Iniciar la aventura' : 'Continuar la aventura');
      // días de ruleta: se gana viendo el cuento del día; después se gira tocándola en el mapa (no sale sola)
      const rw = [4, 11, 18, 24].indexOf(d);
      let girada = false;
      const toca = () => p.evaluate(async d => { const c = await import('/js/core.js'); return !!c.S.completos[d]?.contenido && !c.S.ruletas[d]; }, d);
      let steps = 0, done = false;
      while (!done && steps++ < 45) {
        await p.waitForTimeout(650);
        const c = await cur(); visto.add(c.s);
        await textCheck(`d${d}-${c.s}`);
        switch (c.s) {
          case 'mapa': {
            if (rw >= 0 && !girada && await toca()) { girada = true; await p.waitForTimeout(2600); if (await screen() === 'cerrado') { await p.goBack(); await p.waitForTimeout(900); } await tap('Ruleta de la semana ' + (rw + 1)); break; } // tras la recarga de la batería puede salir «Mañana seguimos»
            const t = await sheetCta();
            if (t && /Hasta mañana/.test(t)) done = true;
            if (!t) errs.push(`día ${d}: mapa sin botón`);
            if (d === 26 && t && /Ver mi logro|Abrir la carta|Leer la carta/.test(t)) done = true;
            break; }
          case 'ruletaPop': await tap('¡Girar!'); await p.waitForTimeout(5200); break;
          case 'ruletaPremio': case 'premioCuarto': if (!(await clickYellow())) errs.push(`día ${d}: premio sin botón`); break;
          case 'reproductor': await finishPlayer(); await p.waitForTimeout(900); break;
          case 'hub': await tap('¡Lo hicimos!'); await p.waitForTimeout(600); break;
          case 'juegoIntro': await tap('¡A jugar!'); break;
          case 'juegoPasos': if (!(await tap('¡Listos, a jugar!'))) { errs.pop(); await tap('Siguiente'); } break;
          case 'juegoCarta': await tap('Terminamos'); break;
          case 'juegoFin': await p.evaluate(() => document.querySelector('#viewport .layer:last-child [data-back]')?.click()); await p.waitForTimeout(1200); break;
          case 'completado': { if (await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child .rate-row'))) await rate(`día ${d}`); const t = await p.evaluate(() => [...document.querySelectorAll('#viewport .layer:last-child a')].map(a => a.textContent.trim()).find(x => /^(¡A jugar!|Ir al juego sorpresa|Volver al camino|Compartir desafío)$/.test(x))); await tap(t || '¡A jugar!'); break; }
          case 'trivia': await answerTrivia(); break;
          case 'triviaFin': if (!(await tap('Ir al juego sorpresa'))) { errs.pop(); await tap('Volver al camino'); } break;
          case 'memoramaReglas': await clickYellow(); break;
          case 'memorama': await playMemorama(); await p.waitForTimeout(1200); break;
          case 'adivinanzaIntro': await clickYellow(); break;
          case 'adivinanza': await tap('¿Listos?'); await tap('¡La adivinaron!'); await p.waitForTimeout(400); break;
          case 'desafioIntro': await tap('¡Vamos!'); break;
          case 'desafio': await tap('¡Lo hicimos!'); await p.waitForTimeout(1900); break;
          case 'adivinanzaFin': case 'memoramaFin': case 'desafioFin': await tap('Volver al camino'); break;
          case 'cerrado': if (rw >= 0 && !girada && await toca()) { await p.goBack(); await p.waitForTimeout(900); break; } await tap('Hasta mañana'); done = true; break;
          case 'final': case 'cartaSecreta': case 'cartaFirma': case 'cartaSorpresa': case 'carta': await shot('c-belen'); done = true; break;
          case 'hoy': await tap('Continuar la aventura'); break;
          default: errs.push(`día ${d}: pantalla inesperada ${c.s}`); done = true;
        }
      }
      if (!done) errs.push(`día ${d}: no se pudo terminar (atascado en ${(await cur()).s})`);
      console.log(`día ${d} listo · ${steps} pasos · ${new Date().toLocaleTimeString()}`);
      if ([3, 4, 9, 13, 24].includes(d)) await shot('c-dia' + d);
    }
    const st = await p.evaluate(async () => { const c = await import('/js/core.js'); return { hechos: Object.values(c.S.completos).filter(x => x.trivia).length, contenidos: Object.values(c.S.completos).filter(x => x.contenido).length, panes: c.S.panes, prendas: c.S.prendas.length, ruletas: Object.keys(c.S.ruletas).length, sorpresas: Object.values(c.S.sorpresas).filter(x => x === 'hecha').length }; });
    console.log('recorrido completo:', JSON.stringify(st), 'pantallas:', [...visto].join(','));
    if (st.contenidos < 26) errs.push('no se completaron todos los contenidos: ' + JSON.stringify(st));
    // 3) Navidad
    await nextDay(); await p.waitForTimeout(600); await shot('c-navidad');
    const nav = await p.evaluate(() => document.querySelector('#viewport .layer:last-child').textContent.includes('Feliz Navidad'));
    if (!nav) errs.push('el 25 de diciembre no dice «¡Feliz Navidad!»');
  },
  // hoja del día: minimizar a barra compacta, su botón ▶, abrir, arrastrar, y el botón de trivias pendientes
  async hoja() {
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: 6, inscrito: true, teaserVisto: true }); c.S.completos[0] = { contenido: true }; for (const d of [1, 2, 3]) c.S.completos[d] = { contenido: true }; c.save(); c.go('mapa', {}, 'none'); });
    await p.waitForTimeout(1600);
    const st = () => p.evaluate(() => { const L = document.querySelector('#viewport .layer:last-child'); const s = L.querySelector('[data-sheet]'); const bar = L.querySelector('.mini-bar'); return { scr: L.dataset.screen, mini: !!s?.classList.contains('mini'), barVisible: !!bar && getComputedStyle(bar).display !== 'none', h: s?.offsetHeight, alt: L.querySelector('.sheet-alt')?.textContent.replace(/\s+/g, ' ').trim(), dot: L.querySelector('.mb-dot')?.textContent }; });
    let s = await st();
    if (!/3 trivias pendientes/.test(s.alt || '') || !/Día 1/.test(s.alt || '')) errs.push('botón de trivias pendientes: ' + s.alt);
    const altOneLine = await p.evaluate(() => { const a = document.querySelector('#viewport .layer:last-child .sheet-alt span'); return a && a.scrollWidth <= a.clientWidth + 1; });
    if (!altOneLine) errs.push('el botón de trivias pendientes no cabe en una línea');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child .sheet-min').click()); await p.waitForTimeout(600); await shot('mini');
    s = await st(); if (!s.mini || !s.barVisible || s.h > 124) errs.push('minimizar no deja la barra compacta: ' + JSON.stringify(s));
    if (!/3 trivias pendientes/.test(await p.evaluate(() => document.querySelector('#viewport .layer:last-child .mini-bar')?.getAttribute('aria-label') || ''))) errs.push('la barra no avisa las 3 trivias pendientes');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child .mini-bar .mb-txt').click()); await p.waitForTimeout(600);
    s = await st(); if (s.mini) errs.push('tocar la barra no abre la hoja');
    // arrastrar hacia abajo desde la rayita
    const g = await p.evaluate(() => { const r = document.querySelector('#viewport .layer:last-child [data-sheet]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 12 }; });
    await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(g.x, g.y + 60, { steps: 6 }); await p.mouse.move(g.x, g.y + 160, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(600);
    s = await st(); if (!s.mini) errs.push('arrastrar hacia abajo no minimiza');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child .mb-cta').click()); await p.waitForTimeout(900);
    if (!['reproductor', 'ruletaPop', 'hub'].includes(await screen())) errs.push('el ▶ de la barra no abre el día (historia, reto o su ruleta): ' + await screen());
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('mapa', {}, 'none'); }); await p.waitForTimeout(1300);
    await tap('3 trivias pendientes'); await p.waitForTimeout(700);
    const c = await p.evaluate(async () => { const c = await import('/js/core.js'); return c.cur.name + ' ' + c.cur.params.day; });
    if (c !== 'trivia 1') errs.push('el botón de trivias pendientes no abre la del día 1: ' + c);
  },
  // «volver» nunca regresa a celebraciones, premios ni juegos ya terminados
  async volver() {
    const PASO = ['completado', 'triviaFin', 'trivia', 'ruletaPop', 'ruletaPremio', 'premioCuarto', 'memoramaReglas', 'memorama', 'memoramaFin', 'adivinanzaIntro', 'adivinanza', 'adivinanzaTiempo', 'adivinanzaFin', 'desafioIntro', 'desafio', 'desafioFin', 'juegoPasos', 'juegoCarta', 'juegoFin', 'cerrado', 'calificacion', 'compartir'];
    const backs = async (tag, n = 5) => {
      const ruta = [await screen()];
      for (let i = 0; i < n; i++) {
        await p.goBack(); await p.waitForTimeout(650);
        const s = await screen(); ruta.push(s);
        if (PASO.includes(s) || (s === 'teaser' && i > 0)) errs.push(`${tag}: «volver» cayó en ${s} (${ruta.join(' → ')})`);
      }
      const fin = ruta[ruta.length - 1];
      if (!['hoy', 'teodoro', 'mundos'].includes(fin)) errs.push(`${tag}: después de volver quedó en ${fin} (${ruta.join(' → ')})`);
      console.log(tag + ':', ruta.join(' → '));
    };
    const st = (o) => p.evaluate(async (o) => { const c = await import('/js/core.js'); c.reset({ inscrito: true, teaserVisto: true, ...o.s }); for (let d = 0; d <= o.upto; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; c.save(); c.clearHistory(); c.go('hoy', {}, 'none', { tab: true }); }, o);
    const finishPlayer = () => p.evaluate(() => { const sl = document.querySelector('#viewport .layer:last-child [role=slider]'); if (!sl) return; const r = sl.getBoundingClientRect(); sl.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.right - 1, clientY: r.top + 5 })); });
    // 1) inscripción → «¡Ya estás dentro!»
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({}); c.save(); c.clearHistory(); c.go('hoy', {}, 'none', { tab: true }); }); await p.waitForTimeout(1600);
    await tap('Únete al reto'); await p.waitForTimeout(1600); await backs('inscripción', 3);
    // 2) un día completo con trivia (17): historia → ¡Terminaste! → trivia → final de trivia → mapa
    await st({ s: { hoy: 17 }, upto: 16 }); await p.waitForTimeout(900);
    await tap('Continuar la aventura'); await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child [data-sheet] a').click()); await p.waitForTimeout(900);
    await finishPlayer(); await p.waitForTimeout(1300); await rate('volver'); await tap('¡A jugar!'); await answerTrivia(); await p.waitForTimeout(500);
    await tap('Volver al camino'); await p.waitForTimeout(3500);
    await backs('día completo', 4);
    // 3) día de ruleta: el video (la ruleta se gana con el cuento del día) → ruleta en el mapa → premio → atrás al mapa
    await st({ s: { hoy: 11, forzarPremio: 'panes' }, upto: 10 }); await p.waitForTimeout(900);
    await tap('Continuar la aventura'); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child [data-sheet] a').click()); await p.waitForTimeout(900);
    if ((await screen()) !== 'reproductor') errs.push('«Ver video» en día de ruleta no abre el video: ' + await screen());
    await finishPlayer(); await p.waitForTimeout(1300); await rate('volver'); await tap('Ahora no'); await p.waitForTimeout(1500);
    await tap('Ruleta de la semana 2'); await p.waitForTimeout(900);
    await tap('¡Girar!'); await p.waitForTimeout(5300);
    // en el premio, el «atrás» del sistema hace lo mismo que «Volver al camino» (al mapa)
    await p.goBack(); await p.waitForTimeout(1000);
    if ((await screen()) !== 'mapa') errs.push('atrás en el premio de la ruleta no vuelve al mapa: ' + await screen());
    await backs('ruleta', 4);
    // 4) sorpresa (desafío) → final → mapa
    await st({ s: { hoy: 9 }, upto: 9 }); await p.waitForTimeout(900);
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('mapa', {}, 'none'); }); await p.waitForTimeout(900);
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('desafioIntro', { day: 9 }, 'fade'); }); await p.waitForTimeout(800);
    await tap('¡Vamos!'); await tap('¡Lo hicimos!'); await p.waitForTimeout(2000); await tap('Volver al camino'); await p.waitForTimeout(1500);
    await backs('sorpresa', 4);
    // 5) reto en familia → ¡Lo hicimos! → ¡Terminaste! → mapa
    await st({ s: { hoy: 13 }, upto: 12 }); await p.waitForTimeout(900);
    await tap('Continuar la aventura'); await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child [data-sheet] a').click()); await p.waitForTimeout(900);
    await tap('¡Lo hicimos!'); await p.waitForTimeout(1200); await tap('Volver al camino'); await p.waitForTimeout(1000);
    await backs('reto', 4);
  },
  // días libres: tocar un día desbloqueado o con trivia pendiente abre su hoja; la ruleta aplazada vuelve
  async libre() {
    const st = () => p.evaluate(async () => { const c = await import('/js/core.js'); const L = document.querySelector('#viewport .layer:last-child'); return { s: c.cur.name, dia: c.cur.params.dia, titulo: L.querySelector('.sheet-head')?.children[1]?.textContent, cta: L.querySelector('[data-sheet] a')?.textContent.trim() }; });
    const tapNodo = n => p.evaluate(n => document.querySelector(`#viewport .layer:last-child :is(a, button)[aria-label^="Día ${n},"], #viewport .layer:last-child :is(a, button)[aria-label^="Día ${n}:"]`)?.click(), n);
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: 10, inscrito: true, teaserVisto: true }); c.S.completos[0] = { contenido: true }; for (const d of [1, 2, 3]) c.S.completos[d] = { contenido: true }; c.save(); c.clearHistory(); c.go('mapa', {}, 'none'); });
    await p.waitForTimeout(1500);
    // día 7 atrasado (Teodoro está en el 10, el día del calendario): su hoja, no un bloqueo
    await tapNodo(7); await p.waitForTimeout(1200); let s = await st(); await shot('dia7');
    if (s.dia !== 7 || !/Ver|Escuchar|Jugar|Comenzar/.test(s.cta || '')) errs.push('tocar el día 7 no abre su hoja: ' + JSON.stringify(s));
    await tap('Volver con Teodoro'); await p.waitForTimeout(1000); s = await st();
    if (s.dia != null) errs.push('«Volver a tu día» no vuelve: ' + JSON.stringify(s));
    // día 2 (historia vista, trivia pendiente): hoja con «Jugar la trivia», sin saltar directo
    await tapNodo(2); await p.waitForTimeout(1200); s = await st(); await shot('dia2');
    if (s.s !== 'mapa' || s.dia !== 2 || !/Jugar la trivia/.test(s.cta || '')) errs.push('tocar el día 2 no muestra su hoja con la trivia: ' + JSON.stringify(s));
    // ruleta del día 4 (se gana viendo el cuento del día 4): X cierra y queda pendiente; luego se gira tocándola en el mapa
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.completos[4] = { contenido: true, trivia: true, estrellas: 2 }; c.save(); c.clearHistory(); await c.go('mapa', {}, 'none'); }); await p.waitForTimeout(1300);
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('ruletaPop', { day: 4, from: 'mapa' }, 'modal'); }); await p.waitForTimeout(900); await shot('ruleta-x');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child .pop-x')?.click()); await p.waitForTimeout(1200);
    s = await st(); if (s.s !== 'mapa') errs.push('la X de la ruleta no cierra: ' + s.s);
    // la ruleta se gira tocándola en el mapa
    await tap('Ruleta de la semana 1'); await p.waitForTimeout(900);
    if ((await screen()) !== 'ruletaPop') errs.push('la ruleta aplazada no se puede girar después: ' + await screen());
  },
  // día sin trivia (10): la historia completa el día y vuelve al mapa; día sin trivia con sorpresa (12): la abre
  async sintrivia() {
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: 10, inscrito: true, teaserVisto: true }); for (let d = 0; d <= 9; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; c.save(); c.clearHistory(); c.go('reproductor', { day: 10 }, 'none'); });
    await p.waitForTimeout(800);
    await p.evaluate(() => { const sl = document.querySelector('#viewport .layer:last-child [role=slider]'); const r = sl.getBoundingClientRect(); sl.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.right - 1, clientY: r.top + 5 })); });
    await p.waitForTimeout(1400); await rate('sintrivia'); await shot('completado-sin-trivia');
    const txt = await p.evaluate(() => document.querySelector('#viewport .layer:last-child').textContent);
    if (/¡A jugar!|trivia/i.test(txt)) errs.push('día sin trivia todavía ofrece la trivia');
    const st = await p.evaluate(async () => { const c = await import('/js/core.js'); return { done: c.isDone(10), st: c.stars(10), act: c.activeDay() }; });
    if (!st.done || st.st || st.act != null) errs.push('el día 10 sin trivia no queda completo: ' + JSON.stringify(st));
    await tap('Volver al camino'); await p.waitForTimeout(3500);
    if (!['mapa', 'cerrado', 'cartaSecreta'].includes(await screen())) errs.push('tras un día sin trivia no vuelve al mapa: ' + await screen()); // cartaSecreta: el compromiso del día 7
    await prenderSorpresas(); // lo que sigue prueba el juego sorpresa del día 12 (apagado en Adviento)
    await shot('mapa-sin-trivia');
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: 12, inscrito: true, teaserVisto: true }); for (let d = 0; d <= 11; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; c.save(); c.clearHistory(); c.go('completado', { day: 12 }, 'none'); c.S.completos[12] = { contenido: true }; c.save(); });
    await p.waitForTimeout(1200); await shot('completado-sorpresa');
    await tap('Ir al juego sorpresa'); await p.waitForTimeout(900);
    if (await screen() !== 'memoramaReglas') errs.push('día 12 sin trivia no abre la sorpresa: ' + await screen());
  },
  // títulos y subtítulos de los 26 días: nada encima de otra cosa ni cortado (reproductor, hoja del mapa, hub)
  async titulos() {
    const cruza = (a, b) => a && b && a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left + 1 && a.left < b.right - 1;
    for (let n = 1; n <= 26; n++) {
      // reproductor
      await p.evaluate(async (n) => { const c = await import('/js/core.js'); c.reset({ hoy: n, inscrito: true, teaserVisto: true }); for (let d = 0; d < n; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; c.save(); c.clearHistory(); c.go('reproductor', { day: n }, 'none'); }, n);
      await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const L = document.querySelector('#viewport .layer:last-child'); const sl = L.querySelector('[role=slider]');
        const t = L.querySelector('.rep-sub')?.parentElement; const R = el => el && el.getBoundingClientRect().toJSON();
        const x = L.querySelector('[aria-label="Cerrar"]');
        return { scr: L.dataset.screen, t: R(t), sl: R(sl), x: R(x), corta: t ? t.scrollWidth > t.clientWidth + 1 : false, txt: t?.textContent };
      });
      if (process.env.DEBUG) console.log(n, JSON.stringify({ t: r.t && [r.t.top|0, r.t.bottom|0], sl: r.sl && r.sl.top|0, txt: r.txt }));
      if (r.scr === 'reproductor') {
        if (!r.t) errs.push(`reproductor día ${n}: sin la línea bajo el título`);
        else if (r.t.bottom > r.sl.top - 4) errs.push(`reproductor día ${n}: el título se monta sobre la barra («${r.txt}»)`);
        if (cruza(r.t, r.x)) errs.push(`reproductor día ${n}: el título choca con la X`);
        if (r.corta) errs.push(`reproductor día ${n}: título cortado («${r.txt}»)`);
      }
      // hoja del mapa
      await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('mapa', {}, 'none', { replace: true }); });
      await p.waitForTimeout(1300);
      const h = await p.evaluate(() => {
        const L = document.querySelector('#viewport .layer:last-child'); const sh = L.querySelector('[data-sheet]'); if (!sh) return null;
        const head = sh.querySelector('.sheet-head'); const rows = [...sh.querySelectorAll('.sheet-row, :scope > a')].filter(e => e.offsetParent);
        const R = el => el.getBoundingClientRect().toJSON();
        const cortado = [head, ...rows].filter(Boolean).flatMap(e => [...e.querySelectorAll('div, span')]).filter(e => e.childElementCount === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis').map(e => e.textContent.trim());
        return { head: head && R(head), rows: rows.map(R), cortado, txt: head?.textContent };
      });
      if (h) {
        const all = [h.head, ...h.rows].filter(Boolean);
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (cruza(all[i], all[j])) errs.push(`hoja día ${n}: se montan dos filas («${h.txt}»)`);
        if (h.cortado.length) errs.push(`hoja día ${n}: texto cortado sin «…»: ${h.cortado.join(' | ')}`);
      }
      // «¡Terminaste!» (con la fila de calificar) e imprimible del día
      await p.evaluate(async (n) => { const c = await import('/js/core.js'); c.S.completos[n] = { contenido: true }; c.save(); c.go('completado', { day: n }, 'none'); }, n); await p.waitForTimeout(700);
      const k = await p.evaluate(() => {
        const L = document.querySelector('#viewport .layer:last-child'); const vis = el => el && el.offsetParent && getComputedStyle(el).display !== 'none';
        const R = el => vis(el) ? el.getBoundingClientRect().toJSON() : null; const kids = [...L.querySelector('.root').firstElementChild.children];
        const tit = kids.find(el => /¿Jugamos|Hoy toca|Un paso más/.test(el.textContent) && el.tagName === 'DIV');
        const btn = kids.find(el => el.tagName === 'A' && /^(¡A jugar!|Ir al juego sorpresa|Volver al camino)$/.test(el.textContent.trim()));
        const sub = kids.find(el => el.tagName === 'DIV' && /sobre el (video|reto)|juego sorpresa/.test(el.textContent));
        return { tit: R(tit), rate: R(L.querySelector('.rate-row')), sub: R(sub), btn: R(btn), teo: R([...L.querySelectorAll('img')].find(i => /Teodoro/.test(i.alt || ''))) };
      });
      const kk = [['título', k.tit], ['calificar', k.rate], ['subtítulo', k.sub], ['botón', k.btn]].filter(x => x[1]);
      for (let i = 0; i < kk.length; i++) for (let j = i + 1; j < kk.length; j++) if (cruza(kk[i][1], kk[j][1])) errs.push(`¡Terminaste! día ${n}: se montan ${kk[i][0]} y ${kk[j][0]}`);
      if (cruza(k.rate, k.teo) && k.teo.bottom > k.rate.top + 24) errs.push(`¡Terminaste! día ${n}: la fila de calificar tapa a Teodoro`);
      await p.evaluate(async (n) => { const c = await import('/js/core.js'); c.go('imprimible', { day: n }, 'none'); }, n); await p.waitForTimeout(500);
      const im = await p.evaluate(() => { const L = document.querySelector('#viewport .layer:last-child'); const h = [...L.querySelectorAll('div')].find(d => d.childElementCount === 0 && /^(Para colorear en familia|Ármenla en familia|Para tenerlo en casa)$/.test(d.textContent.trim()))?.parentElement; const sheet = [...L.querySelectorAll('img')].find(i => /Vista previa/.test(i.alt || '')); const R = el => el?.getBoundingClientRect().toJSON(); return { h: R(h), s: R(sheet) }; });
      if ([6, 19].includes(n)) { /* retos de acción: su descargable son los pasos del hub */ } else if (!im.h) errs.push(`imprimible día ${n}: sin título`); else if (cruza(im.h, im.s)) errs.push(`imprimible día ${n}: el título se monta sobre la hoja`);
      // hub (retos y juego en familia)
      if ([6, 13, 14, 19].includes(n)) {
        await p.evaluate(async (n) => { const c = await import('/js/core.js'); c.go('hub', { day: n }, 'none'); }, n); await p.waitForTimeout(600);
        const u = await p.evaluate(() => { const L = document.querySelector('#viewport .layer:last-child'); const tit = [...L.querySelectorAll('div')].find(d => d.style.fontSize === '24px'); const card = L.querySelector('.hub-pasos'); const R = el => el && el.getBoundingClientRect().toJSON(); return { tit: R(tit?.parentElement), card: R(card), over: card ? card.scrollHeight > card.clientHeight + 1 : false }; });
        if (cruza(u.tit, u.card)) errs.push(`hub día ${n}: el título se monta sobre los pasos`);
        if (u.over) errs.push(`hub día ${n}: los pasos no caben en la tarjeta`);
      }
    }
  },
  // antes de unirse: limpiar el vidrio con el dedo deja ver a Teodoro, une a la familia y abre «¡Ya estás dentro!» (inicio y tab Teodoro)
  async vidrio() {
    const inscrito = () => p.evaluate(async () => (await import('/js/core.js')).S.inscrito);
    const caja = () => p.evaluate(() => { const cv = document.querySelector('#viewport .layer:last-child canvas.vidrio-dedo'); if (!cv) return null; cv.scrollIntoView({ block: 'center' }); const r = cv.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    for (const tab of ['hoy', 'teodoro']) {
      await p.evaluate(async t => { const c = await import('/js/core.js'); c.reset({ hoy: -1, inscrito: false, teaserVisto: true }); c.S.completos = {}; c.save(); c.clearHistory(); c.go(t, {}, 'none', { tab: true }); }, tab);
      await p.waitForTimeout(1500);
      let r = await caja(); await p.waitForTimeout(400); r = await caja();
      if (!r) { errs.push(`${tab}: la card antes de unirse no tiene el vidrio para limpiar con el dedo`); continue; }
      // un toque sin arrastrar sigue abriendo el teaser
      if (tab === 'hoy') {
        await p.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await p.waitForTimeout(900);
        if ((await screen()) !== 'teaser') errs.push('tocar el vidrio sin arrastrar no abre el teaser: ' + await screen());
        await p.evaluate(async () => (await import('/js/core.js')).back('hoy', 'none')); await p.waitForTimeout(1500); r = await caja();
      }
      const pasada = async fila => { await p.mouse.move(r.x + 14, r.y + r.h * fila); await p.mouse.down(); await p.mouse.move(r.x + r.w - 14, r.y + r.h * fila, { steps: 14 }); await p.mouse.up(); };
      // libre: con el dedo, de derecha a izquierda, arrancando en el borde de la pantalla y sobre el degradado de abajo
      const cdp = await ctx.newCDPSession(p), borde = await p.evaluate(() => document.querySelector('#viewport .layer:last-child').getBoundingClientRect().right - 1), y = r.y + r.h * .9;
      const dedo = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await dedo('touchStart', borde); for (let i = 1; i <= 16; i++) { await dedo('touchMove', borde + (r.x + 14 - borde) * i / 16); await p.waitForTimeout(12); } await dedo('touchEnd');
      await p.waitForTimeout(300); await shot(tab + '-vidrio-a-medias');
      const alfa = await p.evaluate(() => { const cv = document.querySelector('#viewport .layer:last-child canvas.vidrio-dedo'); return cv ? cv.getContext('2d').getImageData(cv.width * .5, cv.height * .9, 1, 1).data[3] : -1; });
      if (!(alfa >= 0 && alfa < 100)) errs.push(`${tab}: el dedo de derecha a izquierda desde el borde no limpia el vidrio (alfa ${alfa})`);
      if (await inscrito()) errs.push(`${tab}: una sola pasada ya une al reto (debería pedir más)`);
      if ((await screen()) !== tab) errs.push(`${tab}: arrastrar sobre el vidrio abrió otra pantalla: ${await screen()}`);
      for (const fila of [.2, .45, .7]) if (!(await inscrito())) await pasada(fila);
      await p.waitForTimeout(1600); await shot(tab + '-vidrio-listo');
      if (!(await inscrito())) errs.push(`${tab}: limpiar el vidrio no une al reto`);
      // revelado todo: la misma pantalla que «Únete al reto»
      if ((await screen()) !== 'listo') errs.push(`${tab}: al revelar todo no abre «¡Ya estás dentro!»: ${await screen()}`);
      await tap('Ver mi mundo'); await p.waitForTimeout(1200);
      if ((await screen()) !== 'mundos') errs.push(`${tab}: «Ver mi mundo» no lleva a Mundos: ${await screen()}`);
      await tap(tab === 'teodoro' ? 'Volver al cuarto de Teodoro' : 'Volver al inicio'); await p.waitForTimeout(1200); await shot(tab + '-vidrio-limpio');
      if ((await screen()) !== tab) errs.push(`${tab}: «¡Ya estás dentro!» no vuelve a donde se limpió el vidrio: ${await screen()}`);
      if (await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child [aria-label^="Adviento: ya estás dentro"] img[src*="ffc14384"]'))) errs.push(`${tab}: al volver el vidrio se empaña otra vez (ya lo limpiaron con el dedo)`);
      if (!(await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child img[alt*="de espaldas"]')))) errs.push(`${tab}: tras limpiar no queda Teodoro de espaldas en la card`);
      if (!(await p.evaluate(() => [...document.querySelectorAll('#viewport .layer:last-child a')].some(a => /Saber más/.test(a.textContent))))) errs.push(`${tab}: tras unirse con el dedo la card no dice «Saber más»`);
    }
  },
  // el póster del evento («El Adviento más grande del mundo», con su logo) es la publicidad del reto: se queda hasta que la familia lo empieza
  async poster() {
    const hecho = { contenido: true, trivia: true, estrellas: 2 };
    const casos = [['antes sin unirse', { hoy: -1, inscrito: false }, {}, true], ['antes ya dentro', { hoy: -1, inscrito: true }, {}, true], ['dia 1 sin unirse', { hoy: 1, inscrito: false, tardeVisto: true }, {}, true],
      ['dia 1 unida sin ver nada', { hoy: 1, inscrito: true }, {}, true], ['dia 3 ya empezo', { hoy: 3, inscrito: true }, { 1: hecho }, false], ['gracia sin unirse', { hoy: 30, inscrito: false, tardeVisto: true }, {}, true]];
    for (const [n, st, comp, evento] of casos) {
      await p.evaluate(async ([st, comp]) => { const c = await import('/js/core.js'); c.reset({ teaserVisto: true, ...st }); c.S.completos = comp; c.save(); c.clearHistory(); c.go('hoy', {}, 'none', { tab: true }); }, [st, comp]);
      await p.waitForTimeout(1500);
      const logo = await p.evaluate(() => [...document.querySelectorAll('#viewport .layer:last-child img[src*="3ce248aa"]')].some(i => i.getBoundingClientRect().width > 0));
      if (logo !== evento) errs.push(`${n}: ${evento ? 'falta' : 'sobra'} el póster del evento en el destacado`);
      await shot('poster-' + n.replace(/ /g, '-'));
    }
  },
  async juegos() {
    const cara = () => p.evaluate(() => { const c = [...document.querySelectorAll('#viewport .layer:last-child [aria-label]')].find(e => /^(Palabra de la Biblia|Escóndela)/.test(e.getAttribute('aria-label'))); return c ? c.getAttribute('aria-label') : null; });
    const centro = () => p.evaluate(() => { const c = document.querySelector('#viewport .layer:last-child [aria-label^="Mantén presionado"]'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    for (const tema of ['claro', 'oscuro']) for (const [n, nombre] of [[7, 'Teodoro dice'], [14, 'Teléfono roto'], [21, 'Busquen la estrella']]) {
      const t = `${n}${tema === 'oscuro' ? '-oscuro' : ''}`;
      await scenario(nombre);
      if (tema === 'oscuro') {
        // el tema se elige en el panel; después el panel se cierra para que no tape la pantalla
        const abierto = () => p.evaluate(() => document.getElementById('panel')?.classList.contains('open'));
        if (!(await abierto())) { await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(500); }
        await p.evaluate(() => document.querySelector('[data-tema="oscuro"]')?.click()); await p.waitForTimeout(500);
        if (await abierto()) { await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(400); }
      }
      const panes0 = await p.evaluate(async () => (await import('/js/core.js')).S.panes);
      await p.evaluate(async (n) => { (await import('/js/flow.js')).startDay(n); }, n); await p.waitForTimeout(1000);
      if ((await screen()) !== 'juegoIntro') { errs.push(`día ${n}: no abre la portada del juego (${await screen()})`); continue; }
      await shot(`${t}-intro`); await tap('¡A jugar!'); await shot(`${t}-paso1`);
      await tap('Siguiente'); await tap('Atrás'); if ((await p.evaluate(() => document.querySelector('#viewport .layer:last-child').textContent)).indexOf('PASO 1 DE 3') < 0) errs.push(`día ${n}: «Atrás» no vuelve al paso 1`);
      await tap('Siguiente'); await shot(`${t}-paso2`); await tap('Siguiente'); await shot(`${t}-paso3`); await tap('¡Listos, a jugar!'); await shot(`${t}-carta`);
      if ((await screen()) !== 'juegoCarta') errs.push(`día ${n}: no llega al mazo (${await screen()})`);
      if (n === 7) {
        const ordenes = [];
        for (let i = 0; i < 4; i++) { ordenes.push(await p.evaluate(() => document.querySelector('#viewport .layer:last-child [aria-label^="Teodoro dice:"], #viewport .layer:last-child [aria-label^="Carta con truco"]')?.getAttribute('aria-label'))); await tap('Otra orden'); }
        await shot(`${t}-orden`);
        if (new Set(ordenes).size < 4 || ordenes.some(o => !o)) errs.push('Teodoro dice: las órdenes no cambian ' + JSON.stringify(ordenes));
        if (!ordenes.slice(0, 3).some(o => /truco/.test(o))) errs.push('Teodoro dice: no sale una con truco en las 3 primeras ' + JSON.stringify(ordenes));
      } else {
        const c = await centro(); if (!c) { errs.push(`día ${n}: sin carta tapada`); continue; }
        if (await cara()) errs.push(`día ${n}: la carta se ve sin mantenerla`);
        await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.waitForTimeout(350);
        const vista = await cara(); await shot(`${t}-ver`);
        if (!vista) errs.push(`día ${n}: al mantener no se ve la carta`);
        await p.mouse.up(); await p.waitForTimeout(350);
        if (await cara()) errs.push(`día ${n}: al soltar no se tapa`);
        if (n === 21) { await tap('¡La encontraron!'); await p.waitForTimeout(400); await shot(`${t}-encontrada`); await tap('Otro escondite'); await p.waitForTimeout(400); if (!(await centro())) errs.push('estrella: «Otro escondite» no vuelve a la carta tapada'); }
        else { await tap('Otra palabra'); await p.waitForTimeout(300); const c2 = await centro(); await p.mouse.move(c2.x, c2.y); await p.mouse.down(); await p.waitForTimeout(350); const v2 = await cara(); await p.mouse.up(); if (v2 === vista) errs.push('teléfono: «Otra palabra» repite la palabra'); }
      }
      await tap('Terminamos'); await p.waitForTimeout(500); await shot(`${t}-fin`);
      const st = await p.evaluate(async (n) => { const c = await import('/js/core.js'); return { hecho: !!c.S.completos[n]?.contenido, panes: c.S.panes }; }, n);
      if (!st.hecho) errs.push(`día ${n}: «Terminamos» no completa el día`);
      if (st.panes <= panes0) errs.push(`día ${n}: no sumó panes (${panes0} → ${st.panes})`);
      await tap(n === 7 ? '¡Nos abrazamos!' : '¡Lo hicimos!'); await p.waitForTimeout(1400);
      const fin = await screen(); if (!['mapa', 'cerrado', 'cartaSecreta'].includes(fin)) errs.push(`día ${n}: tras «¡Ganaron todos!» va a ${fin}`); // cartaSecreta: el compromiso del día 7 si aún no firmó
    }
  },
  async premios() {
    // premios de la ruleta (12-nov): calendario, ruleta saltada, Teodoro vestido y TheoBox en Adviento apagada por defecto
    const girar = async (hoy, extra = {}, salta = []) => {
      await p.evaluate(async ([hoy, extra, salta]) => { const c = await import('/js/core.js'); c.reset({ hoy, inscrito: true, teaserVisto: true, plan: 'premium', theoboxAdviento: false, forzarPremio: '', ...extra }); for (let d = 0; d <= hoy; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; salta.forEach(d => { c.S.ruletas[d] = undefined; delete c.S.ruletas[d]; }); c.save(); c.clearHistory(); c.go('mapa', {}, 'none', { tab: true }); c.go('ruletaPop', { day: hoy }, 'modal'); }, [hoy, extra, salta]);
      await p.waitForTimeout(1200); await tap('¡Girar!'); await p.waitForTimeout(8500);
      return p.evaluate(async hoy => { const c = await import('/js/core.js'); return { r: c.S.ruletas[hoy], cuarto: c.S.cuartoNuevo, prendas: c.S.prendas, traje: c.S.traje, pantalla: document.querySelector('#viewport .layer:last-child')?.dataset.screen }; }, hoy);
    };
    const aria = () => p.evaluate(() => document.querySelector('#viewport .layer:last-child [role=img][aria-label^="Ruleta"]')?.getAttribute('aria-label') || '');
    // bienvenida: el primer giro da el traje de Adviento (también si se unió tarde y su primera ruleta es otra)
    let r = await girar(4);
    if (r.r !== 'adviento' || r.traje !== 'adviento' || r.pantalla !== 'ruletaPremio') errs.push('premios: la primera ruleta debería dar el traje de Adviento ' + JSON.stringify(r));
    await shot('premio-adviento');
    r = await girar(18, {});
    if (r.r !== 'adviento') errs.push('premios: la primera ruleta de alguien que se unió tarde debería dar el traje de Adviento ' + JSON.stringify(r));
    // forzado desde el panel: el cuarto dorado lleva a su pantalla
    r = await girar(11, { forzarPremio: 'fondo', prendas: ['adviento'], traje: 'adviento', ruletas: { 4: 'adviento' } });
    if (r.r !== 'fondo' || !r.cuarto || r.pantalla !== 'premioCuarto') errs.push('premios: forzar el cuarto no lleva a su premio ' + JSON.stringify(r));
    await shot('premio-cuarto');
    // el sorteo (data.js) con azar controlado y con 20 000 niños simulados
    const prueba = await p.evaluate(async () => {
      const d = await import('/js/data.js'), out = [];
      const st = (o = {}) => ({ ruletas: { 4: 'adviento' }, prendas: ['adviento'], cuartoNuevo: false, sinPremio: 0, ...o });
      if (d.sortearPremio(st(), 11, { azar: () => 0 }) !== 'fondo') out.push('azar 0 en la ruleta 2 debería dar el cuarto');
      if (d.sortearPremio(st(), 11, { azar: () => 0.999 }) !== 'panes') out.push('azar casi 1 debería dar panes');
      for (let k = 0; k < 400; k++) { const x = d.sortearPremio(st({ cuartoNuevo: true, prendas: ['adviento', 'natividad'] }), 24); if (!['panes', 'otra'].includes(x)) { out.push('con todo, salió ' + x); break; } }
      for (let k = 0; k < 400; k++) { const x = d.sortearPremio(st({ sinPremio: 2 }), 18); if (!['fondo', 'natividad'].includes(x)) { out.push('con mala racha no aseguró premio: ' + x); break; } }
      for (let k = 0; k < 400; k++) { if (d.sortearPremio(st(), 11, { giro: 1 }) === 'otra') { out.push('en la segunda vuelta salió otra oportunidad'); break; } }
      // 20 000 niños que giran las 4 ruletas (con «otra oportunidad» y la mala racha), como la rueda
      let f = 0, n = 0, todo = 0, solo = 0; const N = 20000;
      for (let k = 0; k < N; k++) {
        const S = { ruletas: {}, prendas: [], cuartoNuevo: false, sinPremio: 0 };
        for (const dia of [4, 11, 18, 24]) {
          let giro = 0, x; do { x = d.sortearPremio(S, dia, { giro }); giro++; } while (x === 'otra');
          S.ruletas[dia] = x; if (x === 'fondo') S.cuartoNuevo = true; else if (x !== 'panes') S.prendas.push(x);
          S.sinPremio = x === 'panes' ? S.sinPremio + 1 : 0;
        }
        f += S.cuartoNuevo; n += S.prendas.includes('natividad'); todo += S.cuartoNuevo && S.prendas.includes('natividad'); solo += !S.cuartoNuevo && !S.prendas.includes('natividad');
      }
      const pct = v => Math.round(v / N * 1000) / 10;
      const res = { cuarto: pct(f), natividad: pct(n), todo: pct(todo), soloBienvenida: pct(solo) };
      if (res.cuarto < 45 || res.cuarto > 53) out.push('el cuarto debería salir al ~49 %: ' + res.cuarto);
      if (res.natividad < 73 || res.natividad > 80) out.push('Natividad debería salir al ~77 %: ' + res.natividad);
      if (res.soloBienvenida > 0) out.push('nadie debería quedarse solo con la bienvenida: ' + res.soloBienvenida);
      return { out, res };
    });
    prueba.out.forEach(e => errs.push('premios: ' + e));
    console.log('simulación', JSON.stringify(prueba.res));
    // la rueda: dorada = cuarto, sin TheoBox (apagada); prendida, vuelve la TheoBox
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('ruletaPop', { day: 24 }, 'modal'); }); await p.waitForTimeout(1200);
    if (!/^Ruleta sorpresa con 8 casillas: cuarto de Adviento/.test(await aria()) || /TheoBox/.test(await aria())) errs.push('premios: con la TheoBox apagada, la dorada debería ser el cuarto y no haber TheoBox: ' + await aria());
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.theoboxAdviento = true; c.save(); c.go('ruletaPop', { day: 24 }, 'modal', { replace: true }); }); await p.waitForTimeout(1200);
    if (!/^Ruleta sorpresa con 8 casillas: TheoBox/.test(await aria())) errs.push('premios: con la TheoBox prendida, la dorada debería ser la TheoBox: ' + await aria());
    // el cuarto de Adviento con Teodoro vestido
    for (const traje of ['adviento', 'natividad']) {
      await p.evaluate(async traje => { const c = await import('/js/core.js'); c.reset({ hoy: 19, inscrito: true, teaserVisto: true, theoboxAdviento: false, cuartoNuevo: true, prendas: ['adviento', 'natividad'], traje, prendasVistas: 2, bateria: 5 }); c.save(); c.clearHistory(); c.go('teodoro', {}, 'none', { tab: true }); }, traje);
      await p.waitForTimeout(1500);
      const ok = await p.evaluate(t => [...document.querySelectorAll('#viewport .layer:last-child img')].some(i => i.src.includes(`premios/teodoro-${t}`)) && [...document.querySelectorAll('#viewport .layer:last-child img')].some(i => i.src.includes('premios/fondo-adviento')), traje);
      if (!ok) errs.push(`premios: el cuarto de Adviento no muestra a Teodoro con el traje de ${traje}`);
      await shot('cuarto-' + traje);
    }
    // apagada: ni insignia ni TheoBox en el mapa, ni lámina en el inicio
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.reset({ hoy: 9, inscrito: true, teaserVisto: true, theoboxAdviento: false }); for (let d = 0; d <= 8; d++) c.S.completos[d] = { contenido: true }; c.save(); c.go('mapa', {}, 'none', { tab: true }); }); await p.waitForTimeout(1500);
    if (await p.evaluate(() => !!document.querySelector('#viewport .layer:last-child :is(.tbj-ins, .tbj-caja, .tb-espera)'))) errs.push('premios: con la TheoBox apagada el mapa muestra TheoBox');
  },
  async tbjuego() {
    // TheoBox en juego: Hoy → lámina del carrusel → mapa con el panel abierto → web → panel; tab Teodoro; premio; interruptor y mercado
    const hay = sel => p.evaluate(s => !!document.querySelector(`#viewport .layer:last-child ${s}`), sel);
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.S.theoboxAdviento = true; c.S.tbJuego = true; c.S.mercado = 'usa'; c.save(); c.go('hoy', {}, 'none', { tab: true }); }); await p.waitForTimeout(900); // viene apagada (y el recorrido anterior puede dejar TheoBox en juego apagada)
    const chip = async attr => { const abierto = () => p.evaluate(() => document.getElementById('panel')?.classList.contains('open')); if (!(await abierto())) { await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(500); } await p.evaluate(() => document.querySelector('[data-tab="aj"]')?.click()); await p.waitForTimeout(300); if (!(await p.evaluate(a => { const c = document.querySelector(`[${a}]`); c?.click(); return !!c; }, attr))) errs.push(`tbjuego: no está el chip [${attr}] en Ajustes`); await p.waitForTimeout(900); if (await abierto()) { await p.evaluate(() => document.getElementById('panelBtn')?.click()); await p.waitForTimeout(400); } };
    if (await hay('.theo-heroe .tbj-slider, .theo-heroe .tbj-l2')) errs.push('tbjuego: el carrusel de arriba no lleva TheoBox');
    if (!(await hay('.tbj-slider .tbj-l2'))) { errs.push('tbjuego: la card grande del inicio no se desliza a la TheoBox'); return; }
    await p.evaluate(() => { const s = document.querySelector('#viewport .layer:last-child .tbj-slider'); s.scrollIntoView({ block: 'center' }); s.scrollLeft = s.clientWidth; });
    await p.waitForTimeout(700); await shot('tbj-hoy');
    await p.evaluate(() => document.querySelector('#viewport .layer:last-child .tbj-l2').click());
    if (!(await waitScreen('mapa'))) { errs.push(`tbjuego: «Ir al camino» no lleva al mapa (${await screen()})`); return; }
    await p.waitForTimeout(1200);
    if (!(await hay('.tbj-panel:not([hidden])'))) errs.push('tbjuego: al llegar desde la lámina el panel no se abre');
    const cab = await p.evaluate(() => document.querySelector('#viewport .layer:last-child .tbj-dias-cab b')?.textContent || '');
    if (!/^4 de 7/.test(cab)) errs.push(`tbjuego: la barra debería decir «4 de 7…» y dice «${cab}»`);
    if (!(await hay('.dz-ruleta .tbj-caja'))) errs.push('tbjuego: las ruletas que vienen no llevan la TheoBox');
    await shot('tbj-panel');
    await tap('Conócela'); await p.waitForTimeout(500);
    if (!(await hay('.tbj-web:not([hidden])'))) errs.push('tbjuego: «Conócela» no abre la web');
    await shot('tbj-web');
    await tap('Listo'); await p.waitForTimeout(500);
    if (await hay('.tbj-web:not([hidden])')) errs.push('tbjuego: «Listo» no cierra la web');
    if (!(await hay('.tbj-panel:not([hidden])'))) errs.push('tbjuego: al cerrar la web se cerró también el panel');
    await tap('Recoger'); await p.waitForTimeout(400);
    if (await hay('.tbj-panel:not([hidden])')) errs.push('tbjuego: «Recoger» no cierra el panel');
    await tap('TheoBox:'); await p.waitForTimeout(700);
    if (!(await hay('.tbj-panel:not([hidden])'))) errs.push('tbjuego: la insignia no abre el panel');
    await p.keyboard.press('Escape'); await p.waitForTimeout(600);
    if (await hay('.tbj-panel:not([hidden])')) errs.push('tbjuego: Escape (atrás del sistema) no cierra el panel');
    if ((await screen()) !== 'mapa') errs.push(`tbjuego: Escape con el panel abierto salió del mapa (${await screen()})`);
    // la TheoBox de la ruleta: sin candado solo con la semana completa y la ruleta abierta
    const mapaCon = async faltan => { await p.evaluate(async f => { const c = await import('/js/core.js'); c.S.hoy = 11; for (let d = 9; d <= 11; d++) c.S.completos[d] = { contenido: true, trivia: true, estrellas: 2 }; f.forEach(d => delete c.S.completos[d]); c.save(); c.go('mapa', {}, 'none', { tab: true }); }, faltan); await p.waitForTimeout(1200); };
    await mapaCon([]);
    if (!(await hay('.dz-ruleta .tbj-caja:not(.bloq)'))) errs.push('tbjuego: semana completa y ruleta abierta, pero la TheoBox sigue con candado');
    await shot('tbj-ruleta-lista');
    await mapaCon([9]);
    if (await hay('.dz-ruleta .tbj-caja:not(.bloq)')) errs.push('tbjuego: falta el día 9 y la ruleta promete la TheoBox sin candado');
    // premio de la ruleta (no la TheoBox): «Para papás · Conócela» debajo
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('ruletaPremio', { day: 11, premio: 'panes', from: 'mapa' }, 'modal'); });
    await p.waitForTimeout(1800);
    if (!(await hay('.tbj-papas'))) errs.push('tbjuego: falta «Para papás» bajo el premio de la ruleta');
    await shot('tbj-premio');
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('hoy', {}, 'none', { tab: true }); }); await p.waitForTimeout(900);
    await tap('Teodoro'); await p.waitForTimeout(900);
    const lam = await p.evaluate(() => document.querySelectorAll('#viewport .layer:last-child .tbj-slider > *').length);
    if (lam !== 2) errs.push(`tbjuego: el tab Teodoro debería tener 2 láminas y tiene ${lam}`);
    await shot('tbj-teodoro');
    // apagada: nada de la TheoBox en juego
    await chip('data-tbjuego="0"');
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('mapa', {}, 'none', { tab: true }); }); await p.waitForTimeout(1200);
    if (await hay('.tbj-ins, .tbj-caja')) errs.push('tbjuego: apagada, el mapa sigue mostrando la TheoBox en juego');
    await shot('tbj-apagada');
    // LATAM: una sola TheoBox, en Belén
    await chip('data-tbjuego="1"'); await chip('data-mercado="latam"');
    await p.evaluate(async () => { const c = await import('/js/core.js'); c.go('mapa', {}, 'none', { tab: true }); }); await p.waitForTimeout(1200);
    if (!(await hay('.tbj-belen'))) errs.push('tbjuego: LATAM sin la TheoBox junto a Belén');
    if (await hay('.dz-ruleta .tbj-caja')) errs.push('tbjuego: LATAM no debería poner la TheoBox en las ruletas');
    await tap('TheoBox:'); await p.waitForTimeout(700); await shot('tbj-latam');
    await chip('data-mercado="usa"');
  },
  async teodoro() { await tap('Teodoro'); await shot('tab'); await tap('Ver mis mundos'); await shot('mundos'); await tap('Adviento'); await shot('mapa'); },
};
// TEMA=oscuro: todos los recorridos en modo oscuro
const tema = async () => { if (!process.env.TEMA) return; await p.evaluate(t => { const k = 'cab-mvp-v2'; let s = {}; try { s = JSON.parse(localStorage.getItem(k) || '{}'); } catch {} s.tema = t; localStorage.setItem(k, JSON.stringify(s)); }, process.env.TEMA); await p.reload(); await p.waitForTimeout(1200); };
await tema();
for (const name of scen.split(',')) {
  scenActual = name;
  // el panel de controles del prototipo no debe quedar abierto de un recorrido a otro
  await p.evaluate(() => { const b = document.getElementById('panelBtn'); if (b?.getAttribute('aria-expanded') === 'true') b.click(); });
  try { if (name === 'inicio' || name === 'completo') { await p.evaluate(t => { localStorage.clear(); if (t) localStorage.setItem('cab-mvp-v2', JSON.stringify({ tema: t })); }, process.env.TEMA || ''); await p.reload(); await p.waitForTimeout(1200); } else await base(); await flows[name](); } catch (e) { errs.push(name + ': ' + e.message); }
}
console.log(errs.length ? errs.join('\n') : 'OK sin errores');
await b.close();
