// Trivia y juegos sorpresa, armados sobre las pantallas del lienzo.
import { S, save, A, $, $$, on, find, go, back, register, toast, nota, frag, seen, wait, reduced, animate, replaceText, setText, textEl,
  floaty, confetti, addPanes, dark, stars, _stack, cur, fase, conTodo } from './core.js';
import { DAYS, TRIVIA, RULES, IMG, MEMORAMA, ADIVINANZA, DESAFIOS, JUEGOS, hasTrivia, TYPES } from './data.js';
import { finishTrivia, finishContent, openSorpresa, panesContenido, abrirDescargable } from './flow.js';
import { abrirCompartir, TXT_BOTON_COMPARTIR, SVG_SUBIR, cieloCompleto, botonesLigeros } from './compartir-dia.js';
import { bindMute, teoDice, sonido, motivo, agacha, levanta, restoVoz } from './musica.js';
import { celebrar, pensar, quieto, pasarA, animadoCon, precargar, pausar, CELEBRA, MAPA_PIENSA, MAPA_A_FAROL, FAROL, FAROL_A_MAPA, FESTEJA, MAPA_A_FESTEJA, FAROL_A_FESTEJA, FESTEJA_A_MAPA } from './teo-anim.js';
// botón de música de la cabecera (trivia y su resultado)
const muteBtn = root => bindMute(root.querySelector('button[aria-label^="Música de fondo"]'));

const F = (c, o) => dark() ? o : c;
const speak = (text, onEnd) => {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'es-MX'; u.rate = .95;
    // mientras lee, la música se aparta; si Teodoro está hablando, espera a que termine
    u.onstart = () => agacha('tts', -10);
    const fin = () => { levanta('tts'); onEnd?.(); };
    u.onend = fin; u.onerror = fin;
    const espera = restoVoz();
    if (espera) setTimeout(() => speechSynthesis.speak(u), espera + 150); else speechSynthesis.speak(u);
    return true;
  } catch { nota('Escuchar', 'Este navegador no lee en voz alta'); return false; }
};
let conVoz = false; // la familia pidió escuchar: la pista y el acierto también se leen
const callar = () => { try { speechSynthesis.cancel(); } catch { /* sin voz */ } levanta('tts'); };
// botón «Escuchar» que, mientras lee, pasa a «Parar» para cortar la lectura
const ICO_ESCUCHAR = '<path d="M4 9v6h4l5 4V5L8 9z"></path><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"></path>';
const ICO_PARAR = '<rect x="6.5" y="6.5" width="11" height="11" rx="2.2" fill="currentColor" stroke="none"></rect>';
function listenButton(root, layer, text) {
  const btn = find(root, 'Escuchar'); if (!btn) return;
  const svg = btn.querySelector('svg'), label = [...btn.childNodes].find(c => c.nodeType === 3 && c.nodeValue.trim());
  let leyendo = false;
  const pintar = v => {
    leyendo = v;
    if (svg) { svg.innerHTML = v ? ICO_PARAR : ICO_ESCUCHAR; svg.style.color = svg.getAttribute('stroke'); }
    if (label) label.nodeValue = v ? 'Parar' : 'Escuchar';
    btn.setAttribute('aria-label', v ? 'Parar la lectura' : 'Escuchar la pregunta');
    btn.setAttribute('aria-pressed', String(v));
  };
  btn.style.minHeight = '44px'; // toque mínimo
  on(root, btn, () => { if (leyendo) { callar(); pintar(false); return; } conVoz = true; if (speak(text, () => layer.isConnected && pintar(false))) pintar(true); });
  // al salir de la pantalla, deja de leer
  const mo = new MutationObserver(() => { if (!layer.isConnected) { if (leyendo) callar(); mo.disconnect(); } });
  mo.observe(document.getElementById('viewport') || document.body, { childList: true });
}
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// al mapa; «Mañana seguimos» solo si ya no queda nada del día (ni la sorpresa)
const toMapAfterGame = (n) => go('mapa', { thenCerrado: !(n != null && RULES.sorpresa[n] && S.sorpresas[n] !== 'hecha') }, 'down', { replace: true });

// ================= TRIVIA =================
const isMulti = q => Array.isArray(q.a);
const isPic = q => typeof q.o[0] === 'object';
let triviaTpl = null;
async function tTemplates() {
  const k = dark() ? 'o' : 'c';
  if (triviaTpl?.k === k) return triviaTpl;
  const ok = await frag(F('V2-07-Correcto-claro', 'V2-07-Correcto'));
  const bad = await frag(F('V2-08-Pista-claro', 'V2-08-Pista'));
  const multi = await frag(F('V2-06c-Trivia-varias-claro', 'V2-06c-Trivia-varias'));
  const g = ok.querySelector('[role=group]').children;
  const gb = bad.querySelector('[role=group]').children;
  const mc = multi.querySelector('[role=group]').children;
  triviaTpl = {
    k,
    picOk: g[0].outerHTML, picDim: g[1].getAttribute('style'),
    picBad: gb[1].outerHTML,
    status: ok.querySelector('[role=status]').outerHTML,
    note: bad.querySelector('[role=note]').outerHTML,
    next: [...ok.children].find(el => el.tagName === 'A' && /Siguiente/.test(el.textContent)).outerHTML,
    sparkles: [...ok.children].filter(el => el.tagName === 'svg' && el.style.position === 'absolute').map(s => s.outerHTML).join(''),
    txtOn: mc[0].outerHTML, txtOff: mc[2].outerHTML,
    imgCelebra: IMG.tCelebra, imgFarol: IMG.tFarol, imgPregunta: IMG.tPregunta,
  };
  return triviaTpl;
}

// si cerraron la trivia a medias, se retoma en la pregunta donde iban (con lo ya respondido)
const resume = p => (p.replay || p.i != null || !S.triviaProgreso?.[p.day]) ? p : { ...p, ...S.triviaProgreso[p.day] };
const keep = (n, prog) => { (S.triviaProgreso ||= {})[n] = prog; save(); };
// las ilustraciones de cabecera se funden con el fondo, sin línea donde terminan
// la trivia de día usa el fondo con la diagramación del de noche (pueblo y colina arriba: Teodoro pisa la colina, no flota; 1-dic)
// los demás juegos siguen con el fondo de día de siempre
const FONDO_DIA = 'bb73cb2ea409f507dd68ea3132809231';
const PISO = 548; // y del piso del pueblo en fondo-trivia-dia.webp (852 × 1846), justo bajo las casas del centro
export function fondoTrivia(root) {
  if (dark()) return;
  root.querySelectorAll(`img[src*="${FONDO_DIA}"]`).forEach(i => {
    i.src = 'assets/fondo-trivia-dia.webp';
    // el piso del pueblo queda exactamente donde pisa Teodoro (borde de arriba de la burbuja): se escala sin deformar,
    // desde abajo al centro si hay que subir el piso y desde arriba al centro si hay que bajarlo (así nunca quedan bordes vacíos)
    const ajustar = (intento = 0) => {
      const bub = root.querySelector('.a-rise'); // la burbuja de la pregunta: se marca después del fondo
      if (!i.isConnected || !bub) { if (intento < 30) requestAnimationFrame(() => ajustar(intento + 1)); return; }
      const top = parseFloat(i.style.top) || 0, w = parseFloat(i.style.width) || 390, h = parseFloat(i.style.height) || 400;
      // offsetTop: sin la animación de entrada de la burbuja ni la escala de la app en escritorio (fondo y burbuja son hermanos)
      const piso = top + PISO * Math.max(w / 852, h / 1846), pies = bub.offsetTop + 1, abajo = top + h;
      if (!(pies > top) || Math.abs(pies - piso) < 0.5) return;
      const sube = pies < piso, s = sube ? (abajo - pies) / (abajo - piso) : (pies - top) / (piso - top);
      Object.assign(i.style, { transformOrigin: sube ? '50% 100%' : '50% 0%', transform: `scale(${s.toFixed(4)})` });
    };
    requestAnimationFrame(() => ajustar());
  });
}
export function softHead(root) {
  [...root.children].slice(0, 6).filter(el => el.style.top === '0px' && parseFloat(el.style.height) >= 280 && (el.tagName === 'IMG' || /linear-gradient/.test(el.style.background))).forEach(el => el.classList.add('soft-head'));
}

// solo los días del cronograma tienen trivia; en los demás no se abre (enlace viejo, repetir un día pasado…)
const sinTrivia = n => { if (hasTrivia(n)) return false; go('mapa', {}, 'down', { replace: true }); return true; };

register('trivia', {
  file: p => { p = resume(p); const q = TRIVIA[p.day]?.[p.i || 0]; if (!q) return F('V2-06c-Trivia-varias-claro', 'V2-06c-Trivia-varias'); return isPic(q) ? F('V2-06a-Trivia-sin-elegir-claro', 'V2-06a-Trivia-sin-elegir') : F('V2-06c-Trivia-varias-claro', 'V2-06c-Trivia-varias'); },
  async mount(root, p, layer) {
    if (sinTrivia(p.day)) return;
    p = resume(p);
    // ya había acertado la última y cerró antes de ver el resultado
    if (p.fin != null) { go('triviaFin', { day: p.day, ok: p.fin }, 'fade', { replace: true }); return; }
    const T = await tTemplates();
    const n = p.day, i = p.i || 0, ok = p.ok || 0;
    const q = TRIVIA[n][i];
    let fallos = p.f || 0, answered = false;
    softHead(root); fondoTrivia(root);
    muteBtn(root);
    const list = !isPic(q); // texto (una o varias): lista vertical
    root.classList.add(isPic(q) ? (q.o.length === 4 ? 'tv-pic4' : 'tv-pic') : isMulti(q) ? 'tv-multi' : 'tv-txt');
    if (list) root.classList.add('tv-list');

    if (!isPic(q)) seen(isMulti(q) ? 'V2-06c-Trivia-varias-claro' : 'V2-06b-Trivia-4-opciones-claro');
    if (isPic(q) && i > 0) seen('V2-06-Trivia-claro');
    // progreso (5 puntitos)
    const bar = root.querySelector('[role=progressbar]');
    if (bar) {
      bar.setAttribute('aria-label', `Pregunta ${i + 1} de 5`);
      const dots = [...bar.children];
      const cur = dots[0].getAttribute('style'), pend = dots[1].getAttribute('style');
      dots.forEach((d, k) => {
        d.setAttribute('style', k === i ? cur : pend);
        // hechas: color lleno si salió a la primera, ámbar si fue al reintento
        // actual: azul y ancho · hecha a la primera: azul · al reintento: ámbar oscuro · pendiente: aro gris
        const azul = dark() ? '#FFF6DD' : '#0B748A';
        if (k === i) d.style.background = azul;
        else if (k < i) d.style.background = (p.h || '')[k] === '0' ? '#B8731A' : azul;
        else { d.style.background = 'transparent'; d.style.boxShadow = `inset 0 0 0 2px ${dark() ? 'rgba(255,255,255,.55)' : '#7A8A94'}`; }
        d.style.transition = 'width .3s, background .3s';
      });
    }
    // pregunta
    const card = [...root.children].find(el => el.style.top === '262px');
    const qEl = card?.querySelector('div');
    if (qEl) qEl.textContent = q.q;
    card?.classList.add('a-rise');
    listenButton(root, layer, q.q + '. ' + q.o.map(o => o.t || o).join(', '));
    const teo = $$(root, 'img').find(im => im.src.includes(IMG.tPregunta));
    // al fallar, Teodoro animado con su mapa lo guarda y saca el farol (la pista); tras dos vueltas del farol (~5,6 s) vuelve a pensar
    // con el mapa. Si ya tiene el farol, sigue igual. Al acertar, suelta el mapa o el farol y salta de alegría en bucle.
    // Sin animación sale el dibujo quieto que toca
    const alFarol = async () => {
      teo.src = A(IMG.tFarol);
      [FAROL_A_FESTEJA, FAROL_A_MAPA].forEach(precargar);
      const farol = await pasarA(teo, MAPA_A_FAROL, FAROL);
      let vueltas = 0;
      farol?.anim.addEventListener('loopComplete', () => { if (++vueltas < 2 || !animadoCon(teo, FAROL)) return; teo.src = A(IMG.tPregunta); pasarA(teo, FAROL_A_MAPA, MAPA_PIENSA); });
    };
    const alFestejo = () => {
      const desde = animadoCon(teo, FAROL) ? FAROL_A_FESTEJA : MAPA_A_FESTEJA;
      teo.src = A(IMG.tCelebra);
      precargar(FESTEJA_A_MAPA); // la pregunta siguiente entra con él
      pasarA(teo, desde, FESTEJA);
    };
    const setTeo = (id, cls) => {
      if (!teo) return;
      if (id === IMG.tFarol && animadoCon(teo, MAPA_PIENSA)) { alFarol(); return; }
      if (id === IMG.tFarol && animadoCon(teo, FAROL)) return;
      if (id === IMG.tCelebra && (animadoCon(teo, MAPA_PIENSA) || animadoCon(teo, FAROL))) { alFestejo(); return; }
      if (id !== IMG.tPregunta) quieto(teo);
      teo.src = A(id); teo.classList.remove('a-hop', 'a-bob', 'a-shake'); void teo.offsetWidth; cls && teo.classList.add(cls);
    };
    setTeo(IMG.tPregunta, 'a-bob');
    // viene de acertar la anterior: Teodoro llega celebrando y vuelve al mapa mientras entra la pregunta (sin asomar el dibujo quieto)
    const festeja = p.teo === 'festeja' && !reduced();
    if (festeja && teo) teo.style.visibility = 'hidden';
    // en lista (o con pregunta de 3 líneas), Teodoro un poco más chico y la pregunta más arriba: caben las opciones y el aviso
    if (card && (list || card.offsetHeight > 160)) { card.style.top = '222px'; teo?.classList.add('tv-teo-sm'); }
    requestAnimationFrame(() => pensar(root, MAPA_PIENSA, festeja ? FESTEJA_A_MAPA : null)); // Teodoro con su mapa se mueve en bucle (Lottie), con reposo para reaccionar sin corte
    [MAPA_A_FAROL, MAPA_A_FESTEJA, FAROL, FESTEJA, CELEBRA].forEach(precargar); // al responder, las transiciones salen sin esperar la descarga

    const group = root.querySelector('[role=group]');
    const tplOpt = group.children[0].outerHTML;
    const tplPicNeutral = isPic(q) ? tplOpt : null;
    group.innerHTML = '';
    const opts = q.o.map((o, k) => {
      const t = document.createElement('template');
      if (isPic(q)) {
        t.innerHTML = tplPicNeutral; const el = t.content.firstElementChild;
        el.removeAttribute('href'); el.setAttribute('role', 'button');
        el.querySelector('img').src = A(o.img); el.querySelector('span').textContent = o.t;
        el.setAttribute('aria-label', o.t);
        return el;
      }
      t.innerHTML = T.txtOff; const el = t.content.firstElementChild;
      el.querySelector('div').textContent = o;
      el.setAttribute('role', isMulti(q) ? 'checkbox' : 'button');
      el.setAttribute('aria-label', o);
      return el;
    });
    // texto: lista, una debajo de la otra; 4 imágenes: 2×2 compacto
    if (list) group.style.gridTemplateColumns = '1fr';
    else if (q.o.length === 4) { group.style.display = 'grid'; group.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))'; group.style.gap = '12px'; group.classList.add('pic4'); root.classList.add('trivia-pic4'); }
    opts.forEach((el, k) => { group.appendChild(el); el.style.animation = `rise .4s ${.08 * k}s cubic-bezier(.2,.8,.2,1) both`; });
    // preguntas de 3 líneas: las opciones empiezan debajo de la pregunta
    if (card) group.style.setProperty('top', (list ? card.offsetTop + card.offsetHeight + 12 : Math.max(group.offsetTop, card.offsetTop + card.offsetHeight + 12)) + 'px', 'important');

    // pie: pista de interacción y «Comprobar»
    const hint = [...root.children].find(el => el.style.top === '700px' || el.style.top === '702px');
    const check = [...root.children].find(el => el.tagName === 'A' && /Comprobar/.test(el.textContent));
    if (!isMulti(q)) check?.remove();
    else if (check) { check.style.top = 'auto'; check.style.bottom = '24px'; }
    if (hint) hint.innerHTML = `<span class="tv-pill">${isMulti(q) ? 'Elige todas las correctas' : 'Toca la respuesta'}</span>`;
    // avisos, pista y «Toca la respuesta» van en su propio espacio, debajo de las opciones (nunca encima)
    const place = el => el?.style.setProperty('top', (group.offsetTop + group.offsetHeight + 14) + 'px', 'important');
    place(hint);
    // si el aviso no cabe sobre el botón de abajo: la lista ya respondida se compacta y el botón baja un poco
    const fit = (fb, btn, tight) => {
      if (!fb || !btn) return;
      const over = () => fb.offsetTop + fb.offsetHeight + 12 - btn.offsetTop;
      if (over() > 0 && tight) { group.classList.add('tv-tight'); place(fb); }
      if (over() > 0) btn.style.bottom = Math.max(14, parseFloat(getComputedStyle(btn).bottom) - over()) + 'px';
    };
    fit(hint, check);

    const clearFeedback = () => $$(root, '[role=status], [role=note], [data-next], [data-spark]').forEach(e => e.remove());
    const showNext = () => {
      const t = document.createElement('template'); t.innerHTML = T.next;
      const a = t.content.firstElementChild; a.dataset.next = '1'; a.removeAttribute('href');
      if (i === 4) a.textContent = 'Ver resultado';
      root.appendChild(a); a.classList.add('a-rise');
      on(root, a, () => {
        if (!p.replay && i < 4) { (S.triviaProgreso ||= {})[n] = { i: i + 1, ok: ok + (fallos === 0 ? 1 : 0), h: (p.h || '') + (fallos === 0 ? '1' : '0') }; save(); }
        if (i < 4) go('trivia', { day: n, i: i + 1, ok: ok + (fallos === 0 ? 1 : 0), h: (p.h || '') + (fallos === 0 ? '1' : '0'), replay: p.replay, teo: teo && animadoCon(teo, FESTEJA) ? 'festeja' : undefined }, 'push', { replace: true });
        else go('triviaFin', { day: n, ok: ok + (fallos === 0 ? 1 : 0), replay: p.replay }, 'fade', { replace: true });
      });
    };
    const correct = (picked) => {
      answered = true;
      seen(fallos ? 'V2-08b-Reintento-claro' : 'V2-07-Correcto-claro');
      clearFeedback(); hint && (hint.style.display = 'none'); check && (check.style.display = 'none');
      opts.forEach((el, k) => {
        const right = isMulti(q) ? q.a.includes(k) : k === q.a;
        if (right) {
          if (isPic(q)) {
            const t = document.createElement('template'); t.innerHTML = T.picOk; const c = t.content.firstElementChild;
            c.querySelector('img').src = el.querySelector('img').src; c.querySelector(':scope > span:last-child').textContent = el.querySelector('span').textContent;
            c.setAttribute('aria-label', el.getAttribute('aria-label') + ': correcta');
            el.replaceWith(c); opts[k] = c; c.classList.add('a-pop');
          } else {
            const t = document.createElement('template'); t.innerHTML = T.txtOn; const c = t.content.firstElementChild;
            c.querySelector('div').textContent = el.querySelector('div').textContent; c.style.transform = '';
            el.replaceWith(c); opts[k] = c; c.classList.add('a-pop');
          }
        } else if (!el.dataset.bad) { el.style.opacity = '.45'; el.style.filter = 'grayscale(.4)'; }
      });
      const t = document.createElement('template'); t.innerHTML = T.status; const st = t.content.firstElementChild;
      const spans = st.querySelectorAll(':scope > span'); spans[spans.length - 1].textContent = q.ok;
      st.classList.add('tv-status'); root.appendChild(st); place(st); st.classList.add('a-pop');
      // 4 imágenes con pregunta larga: la grilla se encoge lo justo para que el aviso quepa sobre «Siguiente»
      if (group.classList.contains('pic4')) {
        const h = Math.min(124, Math.floor((752 - 12 - st.offsetHeight - 14 - group.offsetTop - 10) / 2));
        if (h < 124) { group.style.setProperty('--tile', Math.max(h, 84) + 'px'); group.classList.add('pic4-fit'); place(st); }
      }
      // si cierran ahora, al volver siguen en la próxima pregunta (o ven el resultado)
      const okN = ok + (fallos === 0 ? 1 : 0);
      if (!p.replay) keep(n, i < 4 ? { i: i + 1, ok: okN, h: (p.h || '') + (fallos === 0 ? '1' : '0') } : { i, fin: okN });
      const sp = document.createElement('div'); sp.dataset.spark = '1'; sp.innerHTML = T.sparkles; [...sp.children].forEach((s, k) => { s.classList.add('a-twinkle'); s.style.animationDelay = k * .2 + 's'; });
      root.append(...sp.children);
      setTeo(IMG.tCelebra, 'a-hop');
      sonido('acierto');
      teoDice(fallos ? 'aciertoTrasFallo' : i === 0 ? 'aciertoPrimero' : '');
      if (conVoz) speak('¡Correcto! ' + q.ok);
      if (fallos === 0) floaty(layer, '¡Bien!', 160, 230, null);
      showNext();
      fit(st, root.querySelector('[data-next]'), list);
    };
    const wrong = (k, el) => {
      fallos++;
      seen('V2-08-Pista-claro');
      clearFeedback();
      if (isPic(q) && el) {
        const t = document.createElement('template'); t.innerHTML = T.picBad; const c = t.content.firstElementChild;
        c.querySelector('img').src = el.querySelector('img').src; c.querySelector(':scope > span:last-child').textContent = el.querySelector('span').textContent;
        c.dataset.bad = '1'; el.replaceWith(c); opts[k] = c; animate(c, 'a-shake');
      } else if (el) { marcarMala(el); animate(el, 'a-shake'); }
      const t = document.createElement('template'); t.innerHTML = T.note; const nt = t.content.firstElementChild;
      const b = nt.querySelector('b'); if (b) b.nextSibling.nodeValue = ' ' + q.pista;
      nt.setAttribute('aria-label', 'Casi. Pista: ' + q.pista);
      nt.classList.add('tv-note');
      if (hint) hint.style.display = 'none';
      // varias correctas: solo la pista, para no chocar con «Comprobar»
      if (isMulti(q)) nt.querySelector(':scope > span:last-child')?.remove();
      root.appendChild(nt); place(nt); nt.classList.add('a-rise');
      fit(nt, check);
      // el fallo cuenta aunque cierren y vuelvan
      if (!p.replay) keep(n, { i, ok, h: p.h || '', f: fallos });
      setTeo(IMG.tFarol, 'a-bob');
      sonido('casi');
      teoDice('fallo', { tras: 0.15 }); // en cada error: «¡Inténtalo de nuevo!» / «¡Tú puedes!», con el farol y la pista
      if (conVoz) speak('Pista: ' + q.pista);
    };
    // la equivocada: borde rojo, ✕ en el círculo y sin apagarla (se tiene que leer)
    function marcarMala(el) {
      el.dataset.bad = '1'; el.setAttribute('aria-disabled', 'true');
      el.setAttribute('aria-label', (el.textContent.trim() || 'Respuesta') + ', no es');
      Object.assign(el.style, { opacity: '1', filter: 'none', boxShadow: 'inset 0 0 0 2px #C8463F', background: dark() ? 'rgba(200,70,63,.18)' : '#FFF1EF' });
      const circ = $$(el, 'span, div').find(x => x.style.borderRadius === '50%' && x.offsetWidth >= 18 && x.offsetWidth <= 34);
      if (circ) { Object.assign(circ.style, { background: '#C8463F', border: '0', display: 'grid', placeItems: 'center', color: '#FFFFFF', font: '900 15px/1 Mulish, sans-serif' }); circ.innerHTML = '✕'; }
    }

    if (isMulti(q)) {
      const sel = new Set();
      // delegación: las opciones se reemplazan al marcarlas
      group.addEventListener('click', ev => {
        const c = ev.target.closest('[role=checkbox]'); if (!c || answered || c.dataset.bad) { if (c?.dataset.bad) animate(c, 'a-shake'); return; }
        const k = opts.indexOf(c); if (k < 0) return;
        sel.has(k) ? sel.delete(k) : sel.add(k);
        const t = document.createElement('template'); t.innerHTML = sel.has(k) ? T.txtOn : T.txtOff;
        const nc = t.content.firstElementChild; nc.querySelector('div').textContent = c.querySelector('div').textContent;
        nc.setAttribute('role', 'checkbox'); nc.setAttribute('aria-checked', sel.has(k)); nc.dataset.bound = '1';
        c.replaceWith(nc); opts[k] = nc; animate(nc, 'a-pop');
      });
      opts.forEach(el => { el.dataset.bound = '1'; el.style.cursor = 'pointer'; el.tabIndex = 0; });
      if (check) on(root, check, () => {
        if (answered) return;
        const want = new Set(q.a);
        if (!sel.size) { animate(check, 'a-shake'); return; } // sin marcar nada no es un fallo
        const good = sel.size === want.size && [...sel].every(k => want.has(k));
        if (good) correct();
        else if ([...sel].every(k => want.has(k))) { toast('¡Casi! Falta una'); animate(check, 'a-shake'); }
        else {
          // las equivocadas se desmarcan y quedan marcadas como «no es»
          [...sel].filter(k => !want.has(k)).forEach(k => {
            sel.delete(k);
            const t = document.createElement('template'); t.innerHTML = T.txtOff; const nc = t.content.firstElementChild;
            nc.querySelector('div').textContent = opts[k].querySelector('div').textContent; nc.setAttribute('role', 'checkbox'); nc.setAttribute('aria-checked', 'false'); nc.dataset.bound = '1';
            opts[k].replaceWith(nc); opts[k] = nc; marcarMala(nc); animate(nc, 'a-shake');
          });
          wrong(-1, null);
        }
      });
    } else {
      opts.forEach((el, k) => on(root, el, () => {
        if (answered) return;
        if (opts[k].dataset.bad) { animate(opts[k], 'a-shake'); return; } // ya la descartó: no cuenta otro fallo
        k === q.a ? correct(k) : wrong(k, opts[k]);
      }));
    }
    on(root, 'Salir de la trivia', () => go('mapa', {}, 'down', { replace: true }));
  },
});

// Fin de la trivia (11-dic, César + feedback de Rodri): pantalla completa hermana de «Un paso más hacia Belén» (S-06-Completado),
// con el mismo cielo, título, píldora de panes, botón amarillo y fila de dos botones. Una sola acción principal: compartir;
// «Jugar otra vez» y «Volver al camino» quedan debajo, del mismo peso (Apple: un primario, los demás subordinados)
const PUNTA = '<path d="M12 1.9l3.06 6.5 7.04.86-5.2 4.87 1.37 7.03L12 17.67l-6.27 3.49 1.37-7.03-5.2-4.87 7.04-.86z"';
const estrellaFin = (w, rot, llena, extra = '') => `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" style="flex:none;position:relative;--r:${rot}deg;transform:rotate(${rot}deg);${extra}${llena ? 'filter:drop-shadow(0 6px 10px rgba(184,134,42,.4))' : ''}">`
  + (llena ? `${PUNTA} fill="#F7C948" stroke="#E0A63A" stroke-width="1" stroke-linejoin="round"/><path d="M12 4.6l1.9 4.1 2.6.3-3.3 1.1z" fill="#FFF3C4" opacity=".85"/>`
    : `${PUNTA} fill="${dark() ? 'rgba(255,255,255,.16)' : 'rgba(6,50,90,.14)'}" stroke="${dark() ? 'rgba(255,255,255,.4)' : 'rgba(6,50,90,.42)'}" stroke-width="1" stroke-linejoin="round"/>`) + '</svg>';
register('triviaFin', {
  files: ['S-06-Completado', 'S-06-Completado-oscuro'],
  // de «¿Jugamos?» solo se queda el cielo, la X, los panes, el título y los botones
  limpiar(r) {
    r.querySelectorAll(`img[src*="${IMG.tPregunta}"], [style*="rotate(-12deg)"], [style*="rotate(12deg)"], [aria-hidden][style*="rotate(10deg)"]`).forEach(e => e.remove());
    [...r.children].filter(e => /top: 616px/.test(e.getAttribute('style') || '')).forEach(e => e.remove());
  },
  async mount(root, p, layer) {
    const n = p.day;
    if (sinTrivia(n)) return;
    const { est, mejor, gana, mejoro } = finishTrivia(n, p.ok, p.replay);
    if (S.triviaProgreso) delete S.triviaProgreso[n];
    const fiesta = !p.vuelta; // al volver de compartir, la pantalla está igual pero sin repetir el festejo
    // al repetir y sacar menos, se queda con su mejor marca: se ven esas estrellas (sin festejo); «X de 5» es de esta partida
    const peor = mejor > est, vis = mejor;
    const comparte = n >= 1 && n <= 26;
    cieloCompleto(root, dark());
    // título: arriba el resultado («4 de 5 a la primera») y grande cómo le fue; sin repetir «trivia» en las dos líneas
    const cab = textEl(root, '¡Terminaste el cuento!')?.parentElement;
    if (cab) {
      cab.children[0].innerHTML = `<b style="font-weight:500">${p.ok} de 5</b> a la primera`;
      cab.children[1].textContent = peor ? `¡Sigues con ${vis} estrellas!` : est === 3 ? '¡Trivia perfecta!' : est === 2 ? '¡Gran trivia!' : '¡Buen intento!';
      if (fiesta) cab.classList.add('a-rise');
    }
    // Teodoro festeja en el centro. El dibujo quieto no se ve: su pose no es la del primer cuadro y se notaba el cambio
    // (la animación ya viene precargada desde la trivia). Solo aparece si no hay animación (menos movimiento o falló la carga)
    const teo = document.createElement('img');
    teo.src = A(IMG.tCelebra); teo.alt = 'Teodoro celebra';
    teo.style.cssText = 'position:absolute;left:111px;top:372px;width:168px;height:221px;object-fit:contain;z-index:2;filter:drop-shadow(0 14px 18px rgba(0,8,43,.28))';
    if (!reduced()) teo.style.visibility = 'hidden';
    root.appendChild(teo);
    // las estrellas: las ganadas doradas con su resplandor detrás; entran una tras otra con su nota
    const tam = [78, 104, 78], giro = [-10, 0, 10], centros = [98, 195, 292];
    const box = document.createElement('div');
    box.setAttribute('role', 'img'); box.setAttribute('aria-label', peor ? `Sigues con ${vis} de 3 estrellas` : `Ganaste ${est} de 3 estrellas`);
    box.style.cssText = 'position:absolute;left:0;right:0;top:192px;height:124px;display:flex;justify-content:center;align-items:flex-end;gap:6px;z-index:3';
    const ganadas = centros.slice(0, Math.max(1, vis)), ancho = vis <= 1 ? 150 : vis === 2 ? 210 : 280;
    const halo = vis ? `<span aria-hidden="true" style="position:absolute;left:${(ganadas[0] + ganadas[ganadas.length - 1]) / 2 - ancho / 2}px;top:-6px;width:${ancho}px;height:150px;border-radius:50%;background:radial-gradient(closest-side, rgba(245,219,120,.38), rgba(245,219,120,0))"></span>` : '';
    box.innerHTML = halo + tam.map((w, k) => estrellaFin(w, giro[k], k < vis, k === 1 ? 'margin-bottom:18px;' : '')).join('');
    root.appendChild(box);
    const svgs = $$(box, 'svg');
    if (fiesta) svgs.forEach((sv, k) => { sv.style.animation = `popRot .5s ${.35 + k * .22}s cubic-bezier(.2,.9,.3,1.4) both`; });
    // «Volver al camino»: botón suave (vidrio) bajo el amarillo; «Jugar otra vez» queda abajo como texto (César, 11-dic)
    const otra = document.createElement('button');
    otra.type = 'button';
    otra.textContent = 'Volver al camino'; otra.dataset.back = '1';
    otra.style.cssText = `position:absolute;left:20px;right:20px;top:706px;height:50px;padding:0 16px;border:0;border-radius:18px;background:${dark() ? 'rgba(255,255,255,.14)' : 'rgba(6,50,90,.08)'};-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);display:flex;align-items:center;justify-content:center;gap:8px;font-family:inherit;font-size:17px;font-weight:500;color:${dark() ? '#FFFFFF' : '#0B748A'};cursor:pointer;z-index:3`;
    if (fiesta) otra.style.animation = 'rise .42s .24s var(--ease-out) both';
    root.appendChild(otra);
    if (comparte) on(root, otra, () => alCamino()); else otra.remove(); // sin compartir (día 0), el amarillo ya es «Volver al camino»
    // cada estrella ganada suena al aparecer (sol, si, re: la trivia perfecta completa el acorde); con menos movimiento, una sola nota
    if (fiesta) { if (reduced()) { if (vis) sonido('estrella', vis - 1, 0.35); } else for (let k = 0; k < vis; k++) sonido('estrella', k, 0.35 + k * 0.22); }
    if (fiesta && est && (!p.replay || mejoro)) teoDice(est === 3 ? 'triviaPerfecta' : est === 2 ? 'triviaBien' : 'triviaIntento', { tras: 0.35 + (est - 1) * 0.22 + 0.35 });
    // los panes, arriba a la derecha como en «Un paso más hacia Belén» (el intro no da panes)
    const chip = root.querySelector('[aria-label^="Ganaste 20 panes"]');
    if (chip) {
      chip.style.pointerEvents = 'none'; chip.removeAttribute('role'); chip.removeAttribute('href');
      if (!gana || n === 0) chip.style.display = 'none';
      else {
        replaceText(chip, /\+20/, `+${RULES.panes.trivia}`); chip.setAttribute('aria-label', `Ganaste ${RULES.panes.trivia} panes`);
        if (fiesta) { chip.classList.add('a-pop'); floaty(layer, `+${RULES.panes.trivia}`, 290, 110); }
      }
    }
    if (fiesta && mejoro) setTimeout(() => toast('¡Mejoraste tus estrellas!', n === 0 ? '' : `+${RULES.panes.trivia} panes`), 600);
    requestAnimationFrame(() => celebrar(root)); // Teodoro salta en bucle (Lottie); al montarse esconde el dibujo
    // si la animación no llegó (sin red, error), vuelve el dibujo quieto
    if (!reduced()) setTimeout(() => { if (teo.isConnected && !root.querySelector('[role=img][aria-label="Teodoro celebra"]:not(img)')) teo.style.visibility = ''; }, 2500);
    if (fiesta && est >= 2 && !peor) confetti(layer, 195, 300, est === 3 ? 60 : 30);
    // botones: un solo botón lleno (compartir); la salida, «Volver al camino», como texto debajo
    const alCamino = () => p.replay ? go('mapa', {}, 'down', { replace: true }) : toMapAfterGame(n);
    const prin = find(root, '¡A jugar!');
    const cal = find(root, 'Califícanos'), no = find(root, 'Ahora no');
    [prin, cal, no].forEach(el => el?.removeAttribute('href'));
    if (cal) cal.style.display = 'none';
    if (prin) {
      prin.innerHTML = comparte ? `${SVG_SUBIR}${TXT_BOTON_COMPARTIR}` : 'Volver al camino';
      on(root, prin, () => comparte ? abrirCompartir(n, 'contenido') : alCamino());
      if (!comparte) prin.dataset.back = '1';
      if (fiesta) prin.style.animation = 'rise .42s .2s var(--ease-out) both';
    }
    if (no) {
      no.textContent = 'Jugar otra vez'; on(root, no, () => go('trivia', { day: n, i: 0, ok: 0, replay: true }, 'fade'));
    }
    botonesLigeros(prin, no);
    if (prin) prin.style.top = '644px';
    if (no?.parentElement) no.parentElement.style.top = '762px';
    const fila = no?.parentElement; if (fila && fiesta) fila.style.animation = 'rise .42s .3s var(--ease-out) both';
    on(root, 'Cerrar', alCamino);
  },
});

// Final común de los juegos sorpresa: +15 panes, una sola vez
function sorpresaHecha(n, layer) {
  const first = S.sorpresas[n] !== 'hecha' && fase() !== 'recuerdo'; // en el recuerdo se juega, pero nada suma
  if (first) { S.sorpresas[n] = 'hecha'; addPanes(RULES.panes.sorpresa); save(); }
  return first;
}
function paintFin(root, layer, n, first, bind = true, voz = true) {
  // los juegos sorpresa no puntúan: las estrellas de la trivia aquí se leían como nota del juego
  root.querySelector('[role=img][aria-label^="Tus "]')?.remove();
  textEl(root, /estrellas|guardadas en el día/)?.closest('div, span')?.remove();
  const s = stars(n);
  const box = textEl(root, /estrellas del día/)?.parentElement;
  if (box) $$(box, 'svg').forEach((sv, k) => sv.querySelectorAll('path').forEach(pt => pt.setAttribute('fill', k < s ? '#F7C948' : '#D3DDE5')));
  const bread = $$(root, 'img').find(i => i.src.includes(IMG.pan) && parseFloat(i.style.width) > 60);
  bread?.parentElement?.classList.add('a-pop');
  // el «+15» sale del pan y no tapa el marcador
  const br = bread?.parentElement;
  if (first) floaty(layer, `+${RULES.panes.sorpresa}`, br ? br.offsetLeft + br.offsetWidth - 20 : 230, br ? br.offsetTop + 10 : 380); else setText(root, /Ganaste \d+ panes/, 'Ya ganaste estos panes');
  $$(root, 'img').filter(i => i.src.includes(IMG.tCelebra)).forEach(i => i.classList.add('a-hop'));
  requestAnimationFrame(() => celebrar(root)); // Teodoro salta en bucle (Lottie) donde estaba el dibujo quieto
  confetti(layer, 195, 260, 44);
  if (first && voz) teoDice('finJuego', { tras: 0.5 });
  if (bind) { on(root, 'Volver al camino', toMapAfterGame); on(root, 'Cerrar', toMapAfterGame); }
}
const later = n => () => { S.sorpresas[n] = 'luego'; save(); toMapAfterGame(n); };

// ================= MEMORAMA =================
register('memoramaReglas', {
  file: () => F('V2-Memorama-reglas-claro', 'V2-Memorama-reglas'),
  mount(root, p) {
    on(root, '¡A jugar!', () => { teoDice('empezar'); go('memorama', { day: p.day }, 'fade'); });
    on(root, 'Ahora no', later(p.day)); on(root, 'Cerrar', later(p.day));
    $$(root, 'img').forEach((i, k) => { if (/Teodoro/.test(i.alt || '') || k === 2) i.classList.add('a-bob'); });
  },
});
register('memorama', {
  file: () => F('V2-Memorama-claro', 'V2-Memorama'),
  mount(root, p, layer) {
    const n = p.day;
    const grid = [...root.children].find(el => el.style.top === '172px');
    const faceTpl = grid.querySelector('div[aria-label]');
    const faceStyle = faceTpl.getAttribute('style');
    const deck = shuffle([...MEMORAMA, ...MEMORAMA]);
    const NAMES = { maria: 'María', jose: 'José', teodoro: 'Teodoro', oveja: 'Oveja', estrella: 'Estrella', gabriel: 'Gabriel' };
    grid.innerHTML = '';
    const counters = $$(root, 'div').filter(el => el.style.height === '36px');
    // solo el nodo de texto, para no borrar los íconos de los contadores
    const textNode = (el, re) => { if (!el) return null; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (re.test(t.nodeValue.trim())) return t; return null; };
    const pairsEl = textNode(counters[0], /de 6/);
    const movesEl = textNode(counters[1], /^\d+$/);
    const hintEl = textEl(root, /¿Dónde está/);
    let open = [], found = 0, moves = 0, lock = false;
    if (counters[1]) counters[1].style.display = 'none'; // los movimientos no le dicen nada a un niño: solo «N de 6»
    const paint = () => { if (pairsEl) pairsEl.nodeValue = `${found} de 6`; };
    paint();
    deck.forEach((k, idx) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'mm-card'; b.dataset.bound = '1';
      b.setAttribute('aria-label', `Carta ${idx + 1}, boca abajo`); b.dataset.n = idx + 1;
      b.innerHTML = `<span class="mm-in"><span class="mm-face"><img src="${A(IMG.dorso)}" alt="" style="width:100%;height:100%;object-fit:cover"></span><span class="mm-face mm-back" style="${faceStyle};position:absolute;inset:0;width:auto;height:auto;display:grid;place-items:center;transform:rotateY(180deg)"><img src="${A(IMG[k])}" alt="" style="width:84px;height:${k === 'teodoro' ? 108 : 100}px;object-fit:contain"></span></span>`;
      b.style.animation = `pop .4s ${idx * .035}s cubic-bezier(.2,.9,.3,1.3) both`;
      b.addEventListener('click', async () => {
        if (lock || b.classList.contains('up')) return;
        b.classList.add('up'); b.setAttribute('aria-label', NAMES[k]);
        open.push({ b, k });
        if (open.length === 1) { if (hintEl) hintEl.textContent = `¿Dónde está ${k === 'oveja' || k === 'estrella' ? 'la otra' : 'el otro'} ${NAMES[k]}?`; return; }
        moves++; paint(); lock = true;
        const [a, c] = open; open = [];
        if (a.k === c.k) {
          found++; paint(); [a, c].forEach(x => { x.b.classList.add('done'); x.b.setAttribute('aria-label', `${NAMES[k]}, pareja encontrada`); x.b.setAttribute('aria-disabled', 'true'); }); navigator.vibrate?.(20); sonido('acierto');
          if (hintEl) hintEl.textContent = found === 6 ? '¡Encontraste todas!' : `¡Pareja! ${NAMES[k]}`;
          lock = false;
          if (found === 6) { await wait(700); go('memoramaFin', { day: n, moves }, 'fade'); }
        } else {
          await wait(1300); // a los 5 años hace falta tiempo para recordar los dos dibujos
          a.b.classList.remove('up'); c.b.classList.remove('up');
          [a, c].forEach(x => x.b.setAttribute('aria-label', `Carta ${x.b.dataset.n}, boca abajo`)); navigator.vibrate?.(8);
          if (hintEl) hintEl.textContent = 'Casi… ¡otra vez!';
          lock = false;
        }
      });
      grid.appendChild(b);
    });
    grid.style.display = 'grid'; grid.style.gridTemplateColumns = 'repeat(3, 96px)'; grid.style.gap = '12px';
    on(root, 'Salir', later(n));
    on(root, 'Escuchar instrucciones', () => speak('Voltea dos cartas y encuentra las seis parejas'));
  },
});
register('memoramaFin', {
  file: () => F('V2-Memorama-fin-claro', 'V2-Memorama-fin'),
  mount(root, p, layer) {
    replaceText(root, /Lo lograste en/, 'Encontraste');
    setText(root, /^\d+ movimientos$/, 'las 6 parejas');
    replaceText(root, /\b14\b/, String(p.moves));
    const first = sorpresaHecha(p.day, layer);
    paintFin(root, layer, p.day, first);
  },
});

// ================= ADIVINANZA =================
register('adivinanzaIntro', {
  file: () => F('V2-Adivinanza-intro-claro', 'V2-Adivinanza-intro'),
  mount(root, p) {
    on(root, '¡A jugar!', () => { teoDice('empezar'); go('adivinanza', { day: p.day, words: shuffle(ADIVINANZA).slice(0, 5), k: 0, res: [] }, 'fade'); });
    on(root, 'Ahora no', later(p.day)); on(root, 'Cerrar', later(p.day));
    $$(root, 'img').forEach(i => /Teodoro/.test(i.alt || '') && i.classList.add('a-bob'));
  },
});
const SECS = 45;
register('adivinanza', {
  file: () => F('V2-Adivinanza-claro', 'V2-Adivinanza'),
  mount(root, p, layer) {
    const { day: n, words, k, res } = p;
    const w = words[k];
    const card = [...root.children].find(el => el.style.top === '282px');
    const prog = root.querySelector('[role=progressbar]');
    if (prog) {
      prog.setAttribute('aria-label', `Palabra ${k + 1} de 5`);
      const fill = prog.querySelector(':scope > div > div') || prog.querySelector('div > div'); if (fill) fill.style.width = (k / 5 * 100) + '%'; prog.setAttribute('aria-valuenow', String(k));
      setText(prog, /^\d\/5$/, `${k + 1}/5`);
    }
    const okCount = res.filter(r => r.ok).length;
    const okChip = root.querySelector('[aria-label$="adivinada"], [aria-label$="adivinadas"]');
    if (okChip) { setText(okChip, /^\d+$/, String(okCount)); okChip.setAttribute('aria-label', `${okCount} adivinadas`); }
    if (card) {
      const img = card.querySelector('img'); if (img) img.src = A(IMG[w.img]);
      setText(card, 'ESTRELLA', w.w);
      const chips = $$(card, 'span').filter(s => /^(luz|cielo)$/.test(s.textContent.trim()));
      chips.forEach((c, i) => c.textContent = w.no[i] || '');
      card.style.animation = k ? 'inPush .35s cubic-bezier(.2,.8,.2,1) both' : 'pop .45s cubic-bezier(.2,.9,.3,1.2) both';
    }
    $$(root, '[style*="rotate(1.6deg)"], [style*="rotate(-1.6deg)"]').forEach((c, i) => c.style.opacity = k < 4 - i ? '1' : '0');
    // temporizador
    const timer = root.querySelector('[aria-label^="Quedan"]');
    const tFill = timer?.querySelector(':scope > div > div') || timer?.querySelector('div > div'), tTxt = timer && textEl(timer, /\d+s/);
    let left = SECS, done = false, t0 = null;
    softHead(root);
    // las formas de dar pistas son ayuda, no botones: texto con ícono sobre el fondo
    textEl(root, 'Haz mímica')?.closest('[style*="grid-template-columns"]')?.classList.add('adv-tips');
    const acts = [find(root, '¡La adivinaron!'), find(root, 'Pasar a otra palabra')].filter(Boolean);
    // «¿Listos?»: la palabra se tapa hasta que quien da las pistas toma el celular; ahí arranca el reloj
    if (card) {
      const gate = document.createElement('button');
      gate.type = 'button'; gate.className = 'adv-gate';
      gate.innerHTML = `<b>¿Listos?</b><span>${k ? 'Pásale el celular a quien da las pistas' : 'Que solo mire quien da las pistas'}</span><i>Toca para ver la palabra</i>`;
      // medidas sin la animación de entrada de la carta
      gate.style.cssText = `left:${card.offsetLeft}px;top:${card.offsetTop}px;width:${card.offsetWidth}px;height:${card.offsetHeight}px`;
      if (tFill) tFill.style.width = '100%'; if (tTxt) tTxt.textContent = SECS + 's';
      root.appendChild(gate);
      // mientras está la tapa, los botones de la palabra esperan
      acts.forEach(a => { a.classList.add('adv-wait'); a.setAttribute('aria-disabled', 'true'); if (/adivinaron/i.test(a.textContent)) a.classList.add('adv-cta'); });
      on(root, gate, () => {
        acts.forEach(a => { a.classList.remove('adv-wait'); a.removeAttribute('aria-disabled'); });
        if (reduced()) gate.remove(); else { gate.classList.add('off'); setTimeout(() => gate.remove(), 260); }
        t0 = performance.now(); requestAnimationFrame(tick);
      });
    } else t0 = performance.now();
    const tick = () => {
      if (done || !layer.isConnected || t0 == null) return;
      left = Math.max(0, SECS - (performance.now() - t0) / 1000);
      if (tFill) { tFill.style.width = (left / SECS * 100) + '%'; tFill.style.background = left < 10 ? 'linear-gradient(90deg,#E0565B,#F5A35B)' : ''; }
      if (tTxt) { const sec = Math.ceil(left); if (tTxt.textContent !== sec + 's' && [10, 3, 2, 1].includes(sec)) navigator.vibrate?.(sec === 10 ? 60 : 30); tTxt.textContent = sec + 's'; }
      if (left <= 0) { done = true; go('adivinanzaTiempo', { ...p, res: [...res, { w: w.w, ok: false }] }, 'modal'); return; }
      requestAnimationFrame(tick);
    };
    if (t0 != null) requestAnimationFrame(tick);
    const next = (ok) => {
      if (done || t0 == null) return; done = true; // antes de «¿Listos?» no cuenta
      const r = [...res, { w: w.w, ok }];
      if (card) card.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${ok ? 420 : -420}px) rotate(${ok ? 12 : -12}deg)`, opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
      seen(ok ? 'V2-Adivinanza-siguiente-claro' : 'V2-Adivinanza-pasar-claro');
      if (ok) { floaty(layer, '¡Sí!', 170, 300, null); navigator.vibrate?.(20); sonido('acierto'); }
      setTimeout(() => k < 4 ? go('adivinanza', { ...p, k: k + 1, res: r }, 'none') : go('adivinanzaFin', { day: n, res: r }, 'fade'), 330);
    };
    if (timer) { timer.removeAttribute('role'); timer.style.cursor = 'default'; }
    on(root, '¡La adivinaron!', () => next(true));
    on(root, 'Pasar a otra palabra', () => next(false));
    on(root, 'Salir', () => { done = true; later(n)(); });
  },
});
register('adivinanzaTiempo', {
  file: () => F('V2-Adivinanza-tiempo-claro', 'V2-Adivinanza-tiempo'),
  mount(root, p) {
    softHead(root);
    sonido('tiempo'); // se acabó el tiempo: una campanita (quien da las pistas no mira la pantalla)
    const w = p.words[p.k];
    setText(root, 'ESTRELLA', w.w);
    const img = $$(root, 'img').find(i => i.src.includes(IMG.estrella)); if (img) img.src = A(IMG[w.img]);
    const dlg = [...root.children].reverse().find(el => el.style.background === 'rgb(255, 255, 255)' || el.getAttribute('role') === 'dialog');
    dlg?.classList.add('a-rise');
    const sg = find(root, 'Siguiente'); if (sg) sg.dataset.back = '1';
    on(root, 'Siguiente', () => p.k < 4 ? go('adivinanza', { ...p, k: p.k + 1 }, 'fade') : go('adivinanzaFin', { day: p.day, res: p.res }, 'fade'));
  },
});
register('adivinanzaFin', {
  file: () => F('V2-Adivinanza-fin-claro', 'V2-Adivinanza-fin'),
  mount(root, p, layer) {
    const okN = p.res.filter(r => r.ok).length;
    setText(root, /^\d$/, String(okN));
    setText(root, '¡Qué buen equipo!', okN >= 4 ? '¡Qué buen equipo!' : okN >= 2 ? '¡Bien jugado!' : '¡Buen intento!');
    // fichas de palabras: con ✓ las adivinadas, con → las que pasaron
    const okTpl = $$(root, 'span').find(s => s.textContent.trim() === 'ESTRELLA')?.closest('span[style*="border-radius"]');
    const skipTpl = $$(root, 'span').find(s => s.textContent.trim() === 'JOSÉ')?.closest('span[style*="border-radius"]');
    const box = okTpl?.parentElement;
    if (box && okTpl && skipTpl) {
      const a = okTpl.outerHTML, b = skipTpl.outerHTML;
      box.innerHTML = '';
      p.res.forEach((r, i) => {
        const t = document.createElement('template'); t.innerHTML = r.ok ? a : b;
        const el = t.content.firstElementChild;
        const txt = [...el.querySelectorAll('*'), el].map(e => [...e.childNodes]).flat().find(c => c.nodeType === 3 && c.nodeValue.trim());
        if (txt) txt.nodeValue = r.w;
        el.style.animation = `pop .4s ${.2 + i * .12}s cubic-bezier(.2,.9,.3,1.3) both`;
        box.appendChild(el);
      });
      box.style.flexWrap = 'wrap';
    }
    const first = sorpresaHecha(p.day, layer);
    paintFin(root, layer, p.day, first);
  },
});

// ================= DESAFÍO EN FAMILIA =================
register('desafioIntro', {
  file: () => F('V2-Desafio-intro-claro', 'V2-Desafio-intro'),
  mount(root, p) {
    const salir = p.fromHub ? () => back('hub') : later(p.day);
    on(root, '¡Vamos!', () => { teoDice('empezar'); go('desafio', { day: p.day, fromHub: p.fromHub, replay: p.replay }, 'fade'); });
    on(root, 'Ahora no', salir); on(root, 'Cerrar', salir);
    $$(root, 'img').forEach(i => /Teodoro/.test(i.alt || '') && i.classList.add('a-bob'));
    requestAnimationFrame(() => celebrar(root, i => i.src.includes(IMG.tCelebra))); // Teodoro salta en bucle (Lottie) donde estaba el dibujo quieto
  },
});
register('desafio', {
  file: () => F('V2-Desafio-claro', 'V2-Desafio'),
  mount(root, p, layer) {
    softHead(root);
    // cada día de desafío empieza en otra carta del mazo
    let c = p.c ?? (Math.floor(p.day / 3) * 2) % DESAFIOS.length;
    const scroll = [...root.children].find(el => el.style.top === '360px');
    const tx = $$(scroll, 'div, span').filter(el => el.childElementCount === 0 && el.textContent.trim());
    // el ícono pequeño de la carta (no el pergamino de fondo)
    const ico = $$(scroll, 'img').filter(i => (parseFloat(i.style.width) || i.offsetWidth) < 90).sort((a, b) => a.offsetWidth - b.offsetWidth)[0];
    const paint2 = () => { const d = DESAFIOS[c]; if (tx[0]) tx[0].textContent = d.t; if (tx[1]) tx[1].textContent = d.sub; if (ico && d.icon && IMG[d.icon]) { ico.src = A(IMG[d.icon]); ico.style.objectFit = 'contain'; } };
    paint2();
    // el ícono del lienzo no carga: se usa el corazón del reto en familia
    $$(scroll, 'img').forEach(i => { if (!i.complete || i.naturalWidth === 0) i.onerror = () => { i.src = A(IMG.corona); }; });
    scroll.style.animation = 'pop .5s cubic-bezier(.2,.9,.3,1.2) both';
    $$(root, 'img').forEach(i => /Teodoro/.test(i.alt || '') && i.classList.add('a-bob'));
    on(root, 'Sacar otra carta', async () => {
      await scroll.animate([{ transform: 'none' }, { transform: 'rotateY(90deg) scale(.9)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished;
      c = (c + 1) % DESAFIOS.length; paint2(); seen('V2-Desafio-carta2-claro');
      scroll.animate([{ transform: 'rotateY(-90deg) scale(.9)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
    });
    const otra = find(root, 'Sacar otra carta');
    let luego = null;
    if (otra) {
      // «Sacar otra carta» pegado a la carta, para que se vea que el mazo tiene más; «Más tarde» queda solo abajo
      luego = document.createElement('a'); luego.href = '#'; luego.setAttribute('style', otra.getAttribute('style'));
      Object.assign(luego.style, { left: '20px', right: '20px', top: '770px' }); luego.textContent = 'Más tarde';
      Object.assign(otra.style, { left: '0', right: '0', width: 'fit-content', margin: '0 auto', padding: '0 18px', top: '650px', height: '42px' });
      const hicimos = find(root, '¡Lo hicimos!'); if (hicimos) hicimos.style.top = '704px';
      otra.after(luego); on(root, luego, p.fromHub ? () => go('hub', { day: p.day }, 'back') : later(p.day));
    }
    // «¡Lo hicimos!» se celebra aquí mismo: el sello «HECHO EN FAMILIA» cae sobre la carta, salta confeti y Teodoro festeja.
    // Después sigue solo (o al tocar la pantalla); el final ya muestra la carta sellada.
    const celebrar = (el, seguir) => {
      if (root.dataset.hecho) return; root.dataset.hecho = '1';
      animate(el, 'a-pop'); navigator.vibrate?.(20);
      [otra, luego].forEach(b => { if (!b) return; b.style.pointerEvents = 'none'; b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); });
      const tinta = dark() ? '#02254F' : '#0B748A';
      const sello = document.createElement('span'); sello.setAttribute('aria-hidden', 'true');
      sello.style.cssText = `position:absolute;right:16px;top:-6px;width:104px;height:104px;box-sizing:border-box;border-radius:50%;background:linear-gradient(160deg,#F5D46A 0%,#F5DB78 55%,${dark() ? '#E2BE55' : '#D9A93A'} 100%);box-shadow:0 0 0 5px ${dark() ? '#02254F' : '#FFFFFF'},0 12px 24px rgba(217,169,58,.45);rotate:10deg;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${tinta};pointer-events:none;z-index:2`;
      sello.innerHTML = `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${tinta}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span style="font-family:'Neue Montreal',Mulish,sans-serif;font-size:12px;font-weight:600;letter-spacing:.08em;line-height:1.15;margin-top:3px;text-align:center">HECHO EN<br>FAMILIA</span>`;
      scroll.appendChild(sello);
      const GOLPE = 120 + 375; // cuando el sello toca la carta
      if (reduced()) sello.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'backwards' });
      else {
        sello.animate([{ scale: '2.8', opacity: 0 }, { scale: '2.8', opacity: 0, offset: .01 }, { scale: '.9', opacity: 1, offset: .72 }, { scale: '1.05', offset: .86 }, { scale: '1', opacity: 1 }],
          { duration: 520, delay: 120, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'backwards' });
        scroll.animate([{ translate: '0 0' }, { translate: '0 6px' }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 260, delay: GOLPE, easing: 'ease-out' });
        // onda de tinta alrededor del sello
        const onda = document.createElement('span'); onda.setAttribute('aria-hidden', 'true');
        onda.style.cssText = 'position:absolute;right:16px;top:-6px;width:104px;height:104px;box-sizing:border-box;border-radius:50%;border:4px solid #F5D46A;pointer-events:none;opacity:0';
        scroll.appendChild(onda);
        onda.animate([{ scale: '1', opacity: .9 }, { scale: '1.9', opacity: 0 }], { duration: 560, delay: GOLPE, easing: 'cubic-bezier(.2,.8,.3,1)' });
      }
      setTimeout(() => {
        navigator.vibrate?.(30); sonido('sello'); teoDice('sello', { tras: 0.15 });
        confetti(layer, 322, 406, 60);
        // Teodoro deja el mapa y festeja
        const teo = $$(root, 'img').find(i => /Teodoro/.test(i.alt || ''));
        if (teo) {
          const fiesta = teo.cloneNode(); fiesta.src = A(IMG.tCelebra); fiesta.alt = ''; fiesta.style.objectFit = 'contain'; fiesta.classList.remove('a-bob');
          teo.after(fiesta); teo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
          fiesta.animate([{ opacity: 0, scale: '.9' }, { opacity: 1, scale: '1' }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1.3)', fill: 'backwards' });
          fiesta.classList.add('a-hop');
        }
      }, reduced() ? 0 : GOLPE);
      let ido = false; const ir = () => { if (!ido) { ido = true; seguir(); } };
      setTimeout(ir, reduced() ? 900 : 1600);
      setTimeout(() => root.addEventListener('pointerdown', ir, { once: true }), 300); // tocar la pantalla adelanta el final
    };
    on(root, '¡Lo hicimos!', (ev, el) => celebrar(el, () => {
      if (!p.fromHub) { go('desafioFin', { day: p.day, c, sellado: true }, 'fade'); return; }
      // abierto desde el reto: este «¡Lo hicimos!» cierra el reto (sin volver a confirmarlo en el hub)
      if (_stack.at(-1)?.name === 'hub') _stack.pop();
      if (p.replay) { toast('¡Otra vez en familia!'); go('mapa', {}, 'down', { replace: true }); return; }
      finishContent(p.day);
      go('completado', { day: p.day }, 'fade', { replace: true });
    }));
    on(root, 'Salir', p.fromHub ? () => go('hub', { day: p.day }, 'back') : later(p.day));
  },
});
register('desafioFin', {
  file: () => F('V2-Desafio-fin-claro', 'V2-Desafio-fin'),
  mount(root, p, layer) {
    const d = DESAFIOS[p.c ?? 0];
    setText(root, 'Ayuda a alguien en casa hoy', d.t);
    // el mismo ícono de la carta que acaban de sellar
    const icoFin = $$(root, 'img').find(i => i.src.includes('c75692c2770a124c81efef3b4c6f3ae9'));
    if (icoFin && d.icon && IMG[d.icon]) icoFin.src = A(IMG[d.icon]);

    setText(root, /^Como María, que fue de prisa a ayudar a Isabel\.?$/, d.sub + '.');
    const stamp = $$(root, '*').find(el => /HECHO EN/.test(el.textContent) && el.childElementCount <= 3 && el.style.borderRadius === '50%');
    // ya se estampó en la carta grande: aquí solo se asienta, sin volver a caer
    if (stamp && p.sellado) stamp.animate([{ scale: '1.12', opacity: .6 }, { scale: '1', opacity: 1 }], { duration: 320, delay: 120, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' });
    else if (stamp && reduced()) stamp.style.animation = 'popRot .6s .4s cubic-bezier(.2,.9,.3,1.4) both';
    else if (stamp) {
      stamp.animate([{ scale: '2.6', opacity: 0 }, { scale: '2.6', opacity: 0, offset: .01 }, { scale: '.9', opacity: 1, offset: .72 }, { scale: '1.04', offset: .86 }, { scale: '1', opacity: 1 }],
        { duration: 560, delay: 450, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'backwards' });
      const carta = stamp.parentElement;
      carta?.animate([{ translate: '0 0' }, { translate: '0 4px' }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 240, delay: 450 + 400, easing: 'ease-out' });
      setTimeout(() => navigator.vibrate?.(30), 850);
    }
    $$(root, 'img').forEach(i => { i.addEventListener('error', () => { i.src = A(IMG.corona); }, { once: true }); if (i.complete && !i.naturalWidth) i.src = A(IMG.corona); });
    const cal = find(root, 'Califícanos'); if (cal) cal.style.display = 'none';
    const first = sorpresaHecha(p.day, layer);
    paintFin(root, layer, p.day, first, true, !p.sellado); // ya se selló en la carta grande: Teodoro ya lo dijo ahí
  },
});

// ================= CALIFICAR Y COMPARTIR (al terminar cada video o canción) =================
const TIPO = { intro: 'Video', domingo: 'Evangelio del día', meditacion: 'Meditación', cuento: 'Cuento', amigos: 'Amigos de la Biblia', cancion: 'Canción', video: 'Video', juego: 'Juego', reto: 'Reto en familia', nochebuena: 'Nochebuena' };
// miniatura, tipo y título del día (la misma escena del reproductor)
function paintCard(root, n, extra) {
  const d = DAYS[n];
  const img = root.querySelector('[data-thumb]');
  if (img && d.scene) { img.src = A(d.scene); img.alt = d.title; }
  const tipo = root.querySelector('[data-tipo]'); if (tipo) tipo.textContent = extra === 'cancion' ? 'Canción' : TIPO[d.type] || 'Video';
  const tit = root.querySelector('[data-titulo]'); if (tit) tit.textContent = extra === 'cancion' ? 'Canción para cantar en familia' : d.title;
  root.querySelector('[data-card]')?.classList.add('a-rise');
}
// Calificar dentro de «¡Terminaste!»: fila discreta entre Teodoro y el botón (pregunta + 5 estrellas + Compartir).
// Se llama al final del mount de 'completado' (flow.js), cuando el layout ya está puesto.
const QUE = { cancion: '¿Te gustó la canción?' };
const STAR = '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke-width="1.7" stroke-linejoin="round"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9Z"/></svg>';
export function rateRow(root, n, extra) {
  const d = DAYS[n]; if (!d) return;
  // la misma palabra que el antetítulo («¡Terminaste el video!» → «¿Te gustó el video?»)
  const fin = extra === 'cancion' ? 'canción' : (TYPES[d.type]?.fin || '');
  const pregunta = /canci[oó]n/i.test(fin) ? QUE.cancion : /Evangelio/.test(fin) ? '¿Te gustó el Evangelio?' : /Jugaron/.test(fin) ? '¿Te gustó el juego?' : '¿Te gustó el video?';
  const row = document.createElement('div');
  row.className = 'rate-row';
  row.innerHTML = `<div class="rr-q" aria-live="polite">${pregunta}</div>
    <div class="rr-line"><div class="rr-stars" role="radiogroup" aria-label="${pregunta.replace(/[¿?]/g, '')}">${[1, 2, 3, 4, 5].map(k => `<button type="button" role="radio" aria-checked="false" aria-label="${k} de 5 estrellas">${STAR}</button>`).join('')}</div></div>`;
  root.appendChild(row);
  const q = row.querySelector('.rr-q'), stars = $$(row, '[role=radio]');
  const paint = k => stars.forEach((b, i) => { b.setAttribute('aria-checked', String(i + 1 === k)); b.classList.toggle('on', i < k); });
  const prev = (S.calificaciones || {})[n] || 0;
  paint(prev); if (prev) q.textContent = '¡Gracias!';
  stars.forEach((b, i) => on(root, b, () => {
    (S.calificaciones ||= {})[n] = i + 1; save();
    paint(i + 1); navigator.vibrate?.(12);
    if (q.textContent !== '¡Gracias!') { q.textContent = '¡Gracias!'; animate(q, 'a-pop'); }
    stars.slice(0, i + 1).forEach((s, j) => { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = `pop .35s ${j * .04}s cubic-bezier(.2,.9,.3,1.4) both`; });
  }));
  // sitio: encima del subtítulo (si se ve) o del botón principal; Teodoro se achica/sube lo justo para no montarse
  const btn = [...root.children].find(el => el.tagName === 'A' && /^(¡A jugar!|Ir al juego sorpresa|Volver al camino|Compartir mi experiencia)$/.test(el.textContent.trim()));
  const sub = [...root.children].find(el => el.tagName === 'DIV' && /sobre el (video|reto|cuento) de hoy|juego sorpresa/.test(el.textContent) && el.style.display !== 'none');
  // sin subtítulo, el botón vuelve a su sitio de siempre (la fila llena el hueco que antes se cerraba subiéndolo)
  if (btn && !sub && btn.offsetTop < 676) btn.style.top = '676px';
  const bt = btn ? btn.offsetTop : 676;
  // el subtítulo queda pegado al botón y la fila justo encima
  if (sub) sub.style.top = (bt - 14 - sub.offsetHeight) + 'px';
  const top = (sub ? sub.offsetTop - 8 : bt - 16) - row.offsetHeight;
  row.style.top = top + 'px';
  const teo = $$(root, 'img').find(i => i.src.includes(IMG.tPregunta));
  if (teo && teo.offsetTop + teo.offsetHeight > top - 6) {
    const h0 = teo.offsetHeight, w0 = teo.offsetWidth;
    const h = Math.max(220, Math.min(h0 * .92, top - 6 - 204));
    const w = w0 * h / h0;
    teo.style.height = h + 'px'; teo.style.width = w + 'px';
    teo.style.left = (195 - w / 2) + 'px'; teo.style.top = (top - 6 - h) + 'px';
  }
  row.classList.add('a-rise');
}
register('compartir', {
  file: () => F('Compartir-claro', 'Compartir'),
  mount(root, p) {
    paintCard(root, p.day, p.extra);
    // vuelve a la pantalla de abajo tal cual (cierra la hoja)
    const volver = () => go(p.back ? 'completado' : 'mapa', p.back || {}, 'down', { replace: true });
    on(root, 'Cerrar', volver);
    const LINK = 'https://camino-a-belen-mvp.vercel.app';
    on(root, 'Copiar link', () => { navigator.clipboard?.writeText(LINK).catch(() => {}); toast('Link copiado'); });
    on(root, 'Más', async () => {
      const d = DAYS[p.day];
      if (navigator.share) { try { await navigator.share({ title: d.title, text: `${d.title} · Adviento con Teodoro`, url: LINK }); } catch { /* lo cerraron */ } }
      else nota('Compartir', 'Este navegador no tiene el menú de compartir');
    });
    ['Mensajes', 'Instagram', 'WhatsApp', 'Facebook'].forEach(k => on(root, k, () => nota('Prototipo', `Abriría ${k}`)));
  },
});

// ================= JUEGOS EN FAMILIA (días 7, 14 y 21) =================
// Portada → «Así se juega» en 3 pasos → el mazo → «¡Ganaron todos!». Pantallas del lienzo «Juegos en familia · plantilla».
const JF = (n, pant) => F(`J-${JUEGOS[n].id}-${pant}`, `J-${JUEGOS[n].id}-${pant}-oscuro`);
const alMapa = () => go('mapa', {}, 'down', { replace: true });
const explicar = () => nota('Teodoro explica el juego', 'Audio por grabar');
const barajar = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; } return b; };
// piezas fijas de las pantallas del mazo
const esCarta = el => el.style.top === '240px' && el.style.width === '342px';
const esCabeza = el => el.style.top === '132px' && el.style.left === '87px';
const esPista = el => el.style.top === '632px';

register('juegoIntro', {
  file: p => JF(p.day, 'intro'),
  mount(root, p) {
    const n = p.day;
    replaceText(root, /\+\d+ panes/, `+${panesContenido()} panes`);
    $$(root, 'img').filter(i => /Teodoro/.test(i.alt || '')).forEach(i => i.classList.add('a-bob'));
    requestAnimationFrame(() => pensar(root)); // en «Teléfono roto», Teodoro con su mapa se mueve en bucle (Lottie)
    const titulo = [...root.children].find(el => el.style.transform === 'rotate(-4deg)');
    titulo?.animate([{ scale: '.6', opacity: 0 }, { scale: '1.06', opacity: 1, offset: .7 }, { scale: '1' }], { duration: 520, delay: 120, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' });
    on(root, 'Volver', alMapa);
    on(root, 'Escuchar a Teodoro', explicar);
    on(root, '¡A jugar!', () => { teoDice('empezar'); go('juegoPasos', { day: n, i: 1, replay: p.replay }, 'push', { replace: true }); });
    // «También hoy»: el imprimible y la canción del día (con free piden Premium)
    const imp = textEl(root, 'Imprimible'), can = textEl(root, 'Canción');
    if (imp) on(root, imp, () => abrirDescargable(n, 'juegoIntro'));
    if (can) on(root, can, () => conTodo() ? go('reproductor', { day: n, extra: 'cancion' }, 'up') : go('free', { back: 'juegoIntro', day: n }, 'page'));
  },
});

register('juegoPasos', {
  file: p => JF(p.day, 'paso' + p.i),
  mount(root, p) {
    const n = p.day, i = p.i;
    const jugar = () => go('juegoCarta', { day: n, replay: p.replay }, 'fade', { replace: true });
    const ir = k => k < 1 ? go('juegoIntro', { day: n, replay: p.replay }, 'back', { replace: true }) : k > 3 ? jugar() : go('juegoPasos', { ...p, i: k }, k > i ? 'push' : 'back', { replace: true });
    on(root, 'Volver', alMapa);
    on(root, 'Escuchar a Teodoro', explicar);
    on(root, 'Atrás', () => ir(i - 1));
    on(root, 'Siguiente', () => ir(i + 1));
    on(root, '¡Listos, a jugar!', jugar);
    // también se pasa deslizando la tarjeta, como un libro
    let x0 = null;
    root.addEventListener('pointerdown', e => { x0 = e.clientX; });
    root.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 60) ir(dx < 0 ? i + 1 : i - 1); });
    $$(root, 'img').filter(im => /Teodoro/.test(im.alt || '')).forEach(im => im.classList.add('a-hop'));
    requestAnimationFrame(() => { pensar(root); celebrar(root, im => im.src.includes(IMG.tCelebra)); }); // con el mapa piensa; con las estrellas salta (Lottie)
    // el letrero del paso («¡A SALTAR!», «¡BAJITO!»…) cae con un golpe
    const letrero = [...root.children].find(el => /rotate\(-?\d+deg\)/.test(el.style.transform) && el.style.zIndex === '5');
    letrero?.animate([{ scale: '1.8', opacity: 0 }, { scale: '.94', opacity: 1, offset: .7 }, { scale: '1' }], { duration: 420, delay: 260, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'backwards' });
  },
});

register('juegoCarta', {
  file: p => JF(p.day, 'carta'),
  async mount(root, p, layer) {
    const n = p.day, j = JUEGOS[n], tapada = j.id !== 'teodoro';
    // variantes de la carta y de la cabecera, sacadas de las otras pantallas del lienzo
    const pieza = async pant => { const f = await frag(JF(n, pant)); return { carta: [...f.children].find(esCarta), cabeza: [...f.children].find(esCabeza), pista: [...f.children].find(esPista) }; };
    const base = { carta: [...root.children].find(esCarta).cloneNode(true), cabeza: [...root.children].find(esCabeza).cloneNode(true) };
    const otras = { teodoro: ['especial'], telefono: ['ver'], estrella: ['ver', 'especial'] }[j.id];
    const v = {}; for (const k of otras) v[k] = await pieza(k);
    if (!root.isConnected) return;
    let carta = [...root.children].find(esCarta), cabeza = [...root.children].find(esCabeza), pista = null;
    const poner = (nueva, nuevaCabeza) => {
      const c = nueva.cloneNode(true); carta.replaceWith(c); carta = c;
      if (nuevaCabeza) { const h = nuevaCabeza.cloneNode(true); cabeza.replaceWith(h); cabeza = h; }
      return c;
    };
    const grande = c => $$(c, 'div').find(el => el.style.top === '196px');
    // el mazo: en «Teodoro dice» empieza con una orden normal y luego sale una con truco cada tres
    let mazo;
    if (j.id === 'teodoro') {
      const normales = barajar(j.cartas.filter(c => !c.truco)), trucos = barajar(j.cartas.filter(c => c.truco));
      mazo = []; while (normales.length || trucos.length) { mazo.push(...normales.splice(0, 2)); if (trucos.length) mazo.push(trucos.shift()); }
    } else mazo = barajar(j.cartas);
    let k = 0, ronda = 0;
    const actual = () => mazo[k % mazo.length];

    // ---- Teodoro dice: la carta se ve; «Otra orden» la gira y sale la siguiente ----
    const pintarOrden = () => {
      const c = actual();
      const cc = poner(c.truco ? v.especial.carta : base.carta, c.truco ? v.especial.cabeza : base.cabeza);
      const t = grande(cc); if (t) t.textContent = c.t.toUpperCase();
      cc.setAttribute('aria-label', (c.truco ? 'Carta con truco: ' : 'Teodoro dice: ') + c.t);
    };
    // ---- Teléfono roto y Busquen la estrella: carta tapada; se mantiene presionada para verla ----
    const cara = () => {
      const c = actual();
      if (j.id === 'telefono') {
        const cc = poner(v.ver.carta);
        const t = grande(cc); if (t) t.textContent = `«${c.t}»`;
        const ic = $$(cc, 'span').find(s => s.style.top === '52px');
        if (ic) ic.innerHTML = `<img src="${A(IMG[c.icon])}" alt="" style="width:100%;height:100%;object-fit:contain">`;
        const cita = $$(cc, 'span').find(s => /^[A-ZÁÉÍÓÚ][a-záéíóú]+ \d+, \d+$/.test(s.textContent.trim())); if (cita) cita.textContent = c.cita;
        cc.setAttribute('aria-label', `Palabra de la Biblia: ${c.t}, está en ${c.cita}`);
      } else {
        const cc = poner(v.ver.carta);
        const t = grande(cc); if (t) t.textContent = `ESCÓNDELA ${c.t.toUpperCase()}`;
        cc.setAttribute('aria-label', `Escóndela ${c.t}`);
      }
      return carta;
    };
    let viendo = false;
    const ver = () => {
      if (viendo || !tapada || estado !== 'tapada') return; viendo = true;
      navigator.vibrate?.(12);
      const c = cara(); c.style.userSelect = 'none';
      const h = v.ver.cabeza.cloneNode(true); cabeza.replaceWith(h); cabeza = h; // la instrucción de esta ronda queda aunque se tape
      if (!pista && v.ver.pista) { pista = v.ver.pista.cloneNode(true); carta.after(pista); }
      if (!reduced()) c.animate([{ transform: 'rotateY(-90deg) scale(.96)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      c.tabIndex = 0; c.setAttribute('role', 'button');
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapar(); } });
    };
    const tapar = () => {
      if (!viendo) return; viendo = false;
      const d = poner(base.carta); armarDorso(d);
      pista?.remove(); pista = null;
      if (!reduced()) d.animate([{ transform: 'rotateY(90deg) scale(.96)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
    };
    const armarDorso = d => {
      Object.assign(d.style, { userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', touchAction: 'none', cursor: 'pointer' });
      d.tabIndex = 0;
      d.addEventListener('pointerdown', e => { e.preventDefault(); ver(); });
      d.addEventListener('contextmenu', e => e.preventDefault());
      d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ver(); } });
    };
    if (tapada) {
      addEventListener('pointerup', tapar); addEventListener('pointercancel', tapar);
      const quitar = () => { removeEventListener('pointerup', tapar); removeEventListener('pointercancel', tapar); };
      new MutationObserver((_, o) => { if (!layer.isConnected) { quitar(); o.disconnect(); } }).observe(layer.parentElement || document.body, { childList: true });
    }

    // ---- botones ----
    const principal = find(root, j.otra);
    const etiqueta = t => { const s = principal && $$(principal, 'span').pop(); if (s) s.textContent = t; };
    let estado = tapada ? 'tapada' : 'orden'; // estrella: 'tapada' → 'encontrada'
    const girar = async cambiar => {
      if (!reduced()) await carta.animate([{ transform: 'none' }, { transform: 'rotateY(90deg) scale(.92)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).finished;
      cambiar();
      if (!reduced()) carta.animate([{ transform: 'rotateY(-90deg) scale(.92)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
    };
    const siguiente = () => girar(() => {
      k++; ronda++; navigator.vibrate?.(15);
      if (!tapada) { pintarOrden(); return; }
      viendo = false; pista?.remove(); pista = null;
      armarDorso(poner(base.carta, base.cabeza)); estado = 'tapada';
      if (j.id === 'estrella') etiqueta('¡La encontraron!');
    });
    // Busquen la estrella: al encontrarla se celebra y se cuenta algo bonito; después, otro escondite
    const encontrada = () => girar(() => {
      viendo = false; pista?.remove(); pista = null;
      const cc = poner(v.especial.carta, v.especial.cabeza);
      const t = grande(cc); if (t) t.textContent = j.encontrada[ronda % j.encontrada.length].toUpperCase();
      const pie = $$(cc, 'span').find(s => /pesebre/.test(s.textContent)); if (pie) pie.innerHTML = 'Al terminar, la ponen junto al <b style="font-weight: 700">pesebre</b>';
      estado = 'encontrada'; etiqueta(j.otra);
      navigator.vibrate?.(30); confetti(layer, 195, 400, 40); sonido('acierto'); teoDice('encontrada');
      $$(cc, 'img').forEach(im => im.classList.add('a-hop'));
    });
    if (principal) on(root, principal, () => j.id === 'estrella' && estado === 'tapada' ? encontrada() : siguiente());
    if (j.id === 'estrella') etiqueta('¡La encontraron!');
    on(root, 'Terminamos', () => {
      const first = !p.replay && finishContent(n);
      go('juegoFin', { day: n, first, replay: p.replay }, 'fade', { replace: true });
    });
    on(root, 'Volver', alMapa);
    on(root, 'Escuchar a Teodoro', explicar);

    if (tapada) armarDorso(carta); else pintarOrden();
    carta.animate([{ transform: 'translateY(30px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' });
  },
});

register('juegoFin', {
  file: p => JF(p.day, 'fin'),
  mount(root, p, layer) {
    const n = p.day, j = JUEGOS[n];
    const panes = textEl(root, /panes para Teodoro/);
    if (panes) panes.textContent = p.first ? `+${panesContenido()} panes para Teodoro` : 'Ya ganaste estos panes';
    if (p.first && !p.vuelta) { floaty(layer, `+${panesContenido()}`, 250, 560); motivo('largo'); teoDice('finSemana', { tras: 0.9 }); } // cierra la semana
    $$(root, 'img').filter(i => /Teodoro/.test(i.alt || '')).forEach(i => i.classList.add('a-hop'));
    requestAnimationFrame(() => celebrar(root, i => /Teodoro/.test(i.alt || ''))); // salta en bucle (Lottie)
    const titulo = [...root.children].find(el => el.style.transform === 'rotate(-4deg)');
    titulo?.animate([{ scale: '.5', opacity: 0 }, { scale: '1.08', opacity: 1, offset: .7 }, { scale: '1' }], { duration: 560, delay: 150, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' });
    if (!p.vuelta) { confetti(layer, 195, 300, 60); setTimeout(() => navigator.vibrate?.([20, 60, 20]), 300); }
    // si el día trae juego sorpresa (el 21), sigue ahí; si no, al camino
    const seguir = () => !p.replay && RULES.sorpresa[n] && S.sorpresas[n] !== 'hecha' ? openSorpresa(n) : go('mapa', { thenCerrado: !p.replay }, 'down', { replace: true });
    const otra = () => go('juegoCarta', { day: n, replay: true }, 'fade', { replace: true });
    // compartir es el botón amarillo (11-dic, como al cerrar los otros días); la frase de la familia («¡Nos abrazamos!»)
    // sigue siendo la salida al camino, ahora como texto junto a «Jugar otra vez»
    const btn = find(root, j.fin);
    if (btn) {
      btn.removeAttribute('href');
      btn.innerHTML = `${SVG_SUBIR}<span>${TXT_BOTON_COMPARTIR}</span>`;
      on(root, btn, () => abrirCompartir(n, 'juego'));
      const vieja = find(root, 'Jugar otra vez'); if (vieja) vieja.style.display = 'none';
      const fila = document.createElement('div');
      fila.style.cssText = 'position:absolute;left:20px;right:20px;top:740px;height:44px;display:flex;gap:8px';
      const tb = (txt, fn, back) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; if (back) b.dataset.back = '1';
        b.style.cssText = `flex:1;min-width:0;height:44px;border:0;background:none;color:${dark() ? '#FFFFFF' : '#0B748A'};font-family:inherit;font-size:17px;font-weight:500;cursor:pointer;white-space:nowrap`;
        fila.appendChild(b); on(root, b, fn);
      };
      tb('Jugar otra vez', otra); tb(j.fin, seguir, true);
      root.appendChild(fila);
    }
  },
});
