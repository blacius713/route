// Todo lo que se mueve pasa por aquí: pulsar, cambiar de pantalla, las hojas que suben, las listas que se recolocan y los números.
// Cinco reglas:
//  1. Entrar en algo es acercarse a lo que has tocado; volver es alejarse. Lo que está al lado se desliza de lado.
//  2. Nada desaparece de golpe: lo que se va, se va por donde vino.
//  3. Solo se animan el sitio, el tamaño y la opacidad: lo hace la tarjeta gráfica, aunque la app esté ocupada.
//  4. Se responde al instante y casi todo acaba antes de tres décimas. Se puede interrumpir siempre: lo que se va ya no cuenta para la app.
//  5. Con «reducir movimiento» no se mueve nada: queda un fundido corto.
import { TOQUE, PIEZA, PANTALLA } from '../logica/muelle.js';

const quieto = matchMedia('(prefers-reduced-motion:reduce)'), muelles = CSS.supports('transition-timing-function', 'linear(0, 1)');
const ENTRA = 'cubic-bezier(.05,.7,.1,1)', SALE = 'cubic-bezier(.3,0,.8,.15)', HOJA = 'cubic-bezier(.32,.72,0,1)';
const con = (m, mas) => ({ duration: m.duration, easing: muelles ? m.easing : 'cubic-bezier(.2,1,.3,1)', ...mas });
const entre = (a, v, b) => Math.min(b, Math.max(a, v)), escala = (n) => +getComputedStyle(n).scale || 1;
const para = (n, id) => { for (const a of n.getAnimations()) if (a.id === id) a.cancel(); };
export const sinMover = () => quieto.matches || document.visibilityState !== 'visible';
/** A qué velocidad iba el dedo al soltar, en píxeles por milisegundo. */
const ritmo = (pasos) => { const t = performance.now(), l = pasos.filter(([a]) => t - a < 90); return l.length > 1 ? (l[l.length - 1][1] - l[0][1]) / Math.max(8, l[l.length - 1][0] - l[0][0]) : 0; };
if (muelles) for (const [n, m] of [['toque', TOQUE], ['pieza', PIEZA]]) { document.documentElement.style.setProperty('--' + n, m.easing); document.documentElement.style.setProperty('--t-' + n, m.duration + 'ms'); }

/** Avisa cuando una animación acaba, aunque el móvil esté con la pantalla apagada y no llegue el aviso. */
function alAcabar(an, f) { let hecho = false; const g = () => { if (!hecho) { hecho = true; f(); } }; an.onfinish = an.oncancel = g; setTimeout(g, (an.effect.getComputedTiming().endTime || 300) + 400); return an; }
/** Donde acaban su viaje las cosas que ya no están: no se pueden tocar ni leer. */
function salida() { let o = document.getElementById('salen'); if (!o) { o = document.createElement('div'); o.id = 'salen'; o.inert = true; o.setAttribute('aria-hidden', 'true'); document.body.append(o); } return o; }
/** Cambia algo de sitio en la página sin que se reinicie lo que lleva dentro (las animaciones y por dónde ibas). */
function lleva(n, a) { if (a.moveBefore && n.isConnected) try { a.moveBefore(n, null); return; } catch (e) {} a.append(n); }

// ---------- pulsar ----------
const TOCABLE = 'button,a[class],summary,label.fila-sw,label.chip,label.fila-b', VIVO = '.btn-acc,.btn-parte.on,.toca .btn-parte,.cal-d.sel';
let gesto = { x: innerWidth / 2, y: innerHeight * 0.42, at: -1e9 }, dedo = null;
/** ¿Acabas de tocar algo? Lo que cambia solo (la hoja, el reloj) no se anima. */
export const reciente = (ms = 900) => performance.now() - gesto.at < ms;
/** Se hunde unos tres píxeles por lado, mida lo que mida, y se enciende una luz bajo el dedo. */
function hunde(q) {
  const { el } = q, r = el.getBoundingClientRect(); q.t0 = performance.now(); if (!r.width || !el.isConnected) return; const c = getComputedStyle(el), lado = Math.max(r.width, r.height);
  if (!quieto.matches && c.getPropertyValue('--hunde').trim() !== '0') { q.s = 1 - Math.min(0.085, 6.5 / lado); q.an = el.animate({ scale: [q.s] }, { duration: 90, easing: 'cubic-bezier(.2,0,0,1)', fill: 'forwards' }); }
  const x = entre(0, q.x - r.left, r.width), y = entre(0, q.y - r.top, r.height), R = entre(56, Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)), 150), luz = (q.luz = document.createElement('i')), b = document.createElement('b'), forma = c.getPropertyValue('corner-shape');
  luz.className = 'dedo'; luz.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${c.borderRadius};${forma ? 'corner-shape:' + forma + ';' : ''}--luz:${el.matches(VIVO) ? 'currentColor' : c.getPropertyValue('--core')};color:${c.color}`;
  b.style.cssText = `left:${x - R}px;top:${y - R}px;width:${R * 2}px;height:${R * 2}px`; luz.append(b); document.body.append(luz);
  b.animate({ opacity: [0, 1] }, { duration: 90, fill: 'backwards' }); if (q.s) { b.animate({ scale: [0.45, 1] }, { duration: 340, easing: ENTRA }); luz.animate({ scale: [q.s] }, { duration: 90, easing: 'cubic-bezier(.2,0,0,1)', fill: 'forwards' }); }
}
function suelta(q) {
  if (q.an) { q.an.cancel(); if (q.el.isConnected) q.el.animate({ scale: [q.s, 1] }, con(TOQUE)); }
  if (q.luz) alAcabar(q.luz.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease-out', fill: 'forwards' }), () => q.luz.remove());
}
/** Levantas el dedo, o resulta que ibas a deslizar: entonces, como si nada. */
function acaba(anulado) { if (!dedo) return; const q = dedo; dedo = null; clearTimeout(q.reloj); if (!q.t0) { if (anulado) return; hunde(q); } setTimeout(() => suelta(q), anulado ? 0 : Math.max(0, 105 - (performance.now() - q.t0))); }
export function escucharDedo() {
  const op = { passive: true, capture: true };
  addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return; acaba(true); gesto = { x: e.clientX, y: e.clientY, at: performance.now() };
    const el = e.target.closest && e.target.closest(TOCABLE); if (!el || el.disabled || el.matches('.asa,.bl-salir')) return;
    const q = (dedo = { el, x: e.clientX, y: e.clientY, t0: 0 }); q.reloj = setTimeout(() => hunde(q), e.pointerType === 'mouse' ? 0 : 45); // un instante, por si en realidad vas a deslizar
  }, op);
  addEventListener('pointermove', (e) => { if (dedo && Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) > 14) acaba(true); }, op);
  addEventListener('pointerup', () => { gesto.at = performance.now(); acaba(); }, op); addEventListener('pointercancel', () => acaba(true), op); addEventListener('blur', () => acaba(true));
  for (const t of ['click', 'submit', 'popstate', 'change']) addEventListener(t, () => { gesto.at = performance.now(); }, op);
}

// ---------- cambiar de pantalla ----------
const origen = new Map(); // por dónde se entró en cada pantalla, para salir por el mismo sitio
/** Pone la pantalla nueva y despide a la anterior. `modo`: 'inicio', 'adelante', 'atras' o 'ya' (el móvil ya ha enseñado su propia animación de volver). */
export function entrar(raiz, nueva, modo, id, y) {
  raiz.querySelectorAll(':scope>.sale').forEach((n) => n.remove()); const vieja = raiz.firstElementChild, s0 = escala(raiz); para(raiz, 'lejos'); const r = vieja && vieja.getBoundingClientRect(), atras = modo === 'atras';
  if (!vieja || modo === 'ya' || modo === 'inicio' || document.visibilityState !== 'visible') { raiz.replaceChildren(nueva); scrollTo(0, y); if (modo === 'inicio' && !sinMover()) nueva.animate({ opacity: [0, 1] }, 220); return; }
  const o = (atras && origen.get(vieja.dataset.clave)) || gesto; if (!atras) origen.set(id, { x: gesto.x, y: gesto.y });
  vieja.classList.add('sale'); vieja.inert = true; vieja.style.left = r.left + 'px'; vieja.style.width = r.width + 'px'; raiz.prepend(nueva); vieja.scrollTop = -r.top; scrollTo(0, y);
  const fin = () => vieja.remove();
  if (quieto.matches) { alAcabar(vieja.animate({ opacity: [1, 0] }, { duration: 90, fill: 'forwards' }), fin); nueva.animate({ opacity: [0, 1] }, 150); return; }
  vieja.style.transformOrigin = `${o.x - r.left}px ${o.y}px`; nueva.style.transformOrigin = `${o.x - r.left}px ${o.y + scrollY}px`;
  vieja.animate({ scale: [s0, atras ? 0.94 : 1.06] }, { duration: 150, easing: 'cubic-bezier(.3,0,1,1)', fill: 'forwards' }); alAcabar(vieja.animate({ opacity: [1, 0] }, { duration: 100, easing: 'ease-in', fill: 'forwards' }), fin);
  nueva.animate({ opacity: [0, 1] }, { duration: 160, delay: 50, fill: 'backwards' });
  alAcabar(nueva.animate({ scale: [atras ? 1.05 : 0.94, 1] }, con(PANTALLA)), () => { nueva.style.transformOrigin = ''; });
}

/** El foco se cierra: la corona llega de fuera, girando, y se ajusta alrededor del tiempo. Lo demás espera a que esté. */
export function cierra(p) {
  if (sinMover()) return; const o = p.querySelector('.objeto'), lento = 'cubic-bezier(.16,1,.3,1)';
  if (o) { o.animate({ scale: [2.3, 1], rotate: ['-42deg', '0deg'] }, { duration: 1150, easing: lento }); o.animate({ opacity: [0, 1] }, { duration: 480, easing: 'ease-out' }); }
  ['.fo-t', '.bl-que', '.bl-cab', '.bl-abre', '.captura', '.bl-salir'].forEach((s, i) => { const n = p.querySelector(s); if (!n) return; const q = { delay: 430 + i * 65, fill: 'backwards' }; n.animate({ opacity: [0, 1] }, { duration: 380, ...q }); n.animate(i ? { translate: ['0 14px', '0 0'] } : { scale: [0.9, 1] }, { duration: 620, easing: lento, ...q }); });
}

// ---------- hojas que suben desde abajo ----------
/** Mientras hay una hoja abierta, lo de detrás se aleja un poco. */
function aleja(si) {
  const app = document.getElementById('app'), s = escala(app); para(app, 'lejos'); if (sinMover() || (!si && s === 1)) return; app.style.transformOrigin = `50% ${scrollY + innerHeight * 0.4}px`;
  const an = app.animate({ scale: [s, si ? 0.965 : 1] }, { duration: si ? 380 : 260, easing: HOJA, fill: si ? 'forwards' : 'none', id: 'lejos' }); if (!si) alAcabar(an, () => { if (!document.body.classList.contains('con-hoja')) app.style.transformOrigin = ''; });
}
export function subirHoja(velo) {
  const h = velo.querySelector('.hoja'); if (sinMover()) { velo.animate({ opacity: [0, 1] }, 140); return; }
  velo.animate({ opacity: [0, 1] }, { duration: 200, pseudoElement: '::before' }); h.animate({ translate: ['0 100%', '0 0'] }, { duration: 400, easing: HOJA }); aleja(true);
}
/** `ya`: el gesto de volver del móvil ya la ha escondido. */
export function bajarHoja(velo, ya = false) {
  if (!velo) return; const h = velo.querySelector('.hoja'), { dy = 0, v = 0 } = h.suelta || {}, alto = h.offsetHeight, sombra = +getComputedStyle(velo, '::before').opacity, app = document.getElementById('app'); if (ya || document.visibilityState !== 'visible') { para(app, 'lejos'); velo.remove(); return; }
  const y = h.scrollTop; lleva(velo, salida()); if (y && !h.scrollTop) h.scrollTop = y; const fin = () => velo.remove(); if (quieto.matches) { alAcabar(velo.animate({ opacity: [1, 0] }, { duration: 120, fill: 'forwards' }), fin); return; }
  for (const a of h.getAnimations()) a.cancel(); const ms = entre(130, (alto - dy) / Math.max(v, 1.9), 230); // si la has lanzado, sale a la velocidad del dedo
  velo.animate({ opacity: [sombra, 0] }, { duration: ms, pseudoElement: '::before', fill: 'forwards' }); alAcabar(h.animate({ translate: [`0 ${dy}px`, `0 ${alto + 44}px`] }, { duration: ms, easing: v > 0.45 ? 'cubic-bezier(.2,.5,.6,1)' : 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' }), fin); aleja(false);
}
/** La hoja cambia de contenido y de alto: en vez de dar un salto, crece desde donde estaba. `arriba`: dónde tenía el borde. Si es otra hoja, lo de dentro aparece. */
export function estiraHoja(h, arriba, otra = false) {
  para(h, 'alto'); const d = arriba - h.getBoundingClientRect().top; if (sinMover()) return;
  if (Math.abs(d) > 1.5) h.animate({ translate: [`0 ${Math.max(-90, d)}px`, '0 0'] }, con(PIEZA, { id: 'alto' })); if (otra) for (const n of h.children) if (!n.classList.contains('asa')) n.animate({ opacity: [0, 1] }, { duration: 170, easing: 'ease-out' });
}
/** Se baja con el dedo, desde el asa o desde cualquier parte si está arriba del todo. Se cierra al pasar de un cuarto o de un tirón. */
export function arrastrable(h, cerrar) {
  const velo = h.parentElement; let y0 = 0, x0 = 0, dy = 0, va = false, pasos = [];
  const empieza = (y) => { y0 = y; dy = 0; va = true; pasos = []; for (const a of h.getAnimations()) a.cancel(); };
  const mueve = (y) => { dy = y > y0 ? y - y0 : -5 * Math.log1p((y0 - y) / 12); pasos.push([performance.now(), y]); if (pasos.length > 8) pasos.shift(); h.style.translate = `0 ${dy}px`; velo.style.setProperty('--sombra', 1 - Math.max(0, dy / h.offsetHeight) * 0.85); };
  const fin = () => {
    if (!va) return; va = false; const v = ritmo(pasos); h.style.translate = '';
    if (dy > h.offsetHeight * 0.25 || (v > 0.4 && dy > 12)) { h.suelta = { dy, v }; cerrar(); } else { velo.style.removeProperty('--sombra'); if (!quieto.matches) h.animate({ translate: [`0 ${dy}px`, '0 0'] }, con(PIEZA)); }
  };
  const asa = h.querySelector('.asa');
  asa.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; asa.setPointerCapture(e.pointerId); empieza(e.clientY); }); asa.addEventListener('pointermove', (e) => { if (va && e.pointerType !== 'touch') mueve(e.clientY); });
  for (const t of ['pointerup', 'pointercancel']) asa.addEventListener(t, (e) => { if (e.pointerType !== 'touch') fin(); });
  let duda = false; // aún no se sabe si vas a bajar la hoja o a otra cosa
  const arriba = (n) => { for (; n && n !== velo; n = n.parentElement) if (n.scrollTop > 0) return false; return true; }; // si algo de dentro se puede desplazar, primero se desplaza eso
  h.addEventListener('touchstart', (e) => { const t = e.touches[0]; duda = e.touches.length === 1 && !e.target.closest('input[type=range],.tira,.graf'); y0 = t.clientY; x0 = t.clientX; }, { passive: true });
  h.addEventListener('touchmove', (e) => {
    const t = e.touches[0]; if (duda) { const a = t.clientY - y0, b = t.clientX - x0; if (Math.hypot(a, b) < 5) return; duda = false; if (a > Math.abs(b) && (e.target.closest('.asa') || arriba(e.target))) empieza(t.clientY); }
    if (va) { if (e.cancelable) e.preventDefault(); mueve(t.clientY); }
  }, { passive: false });
  h.addEventListener('touchend', fin); h.addEventListener('touchcancel', fin);
}

// ---------- algo que llega o que se va ----------
/** Despide una pieza suelta (un aviso, la barrita de abajo) desde donde está. */
export function despide(n, { x = 0, y = 0, s = 0.96, ms = 170 } = {}) {
  if (!n || !n.isConnected) return; const r = n.getBoundingClientRect(), op = +getComputedStyle(n).opacity; if (document.visibilityState !== 'visible' || !r.height) { n.remove(); return; }
  for (const a of n.getAnimations()) a.cancel(); n.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;translate:none;opacity:1`; lleva(n, salida());
  alAcabar(n.animate(quieto.matches ? { opacity: [op, 0] } : { opacity: [op, 0], translate: ['0 0', `${x}px ${y}px`], scale: [1, s] }, { duration: ms, easing: SALE, fill: 'forwards' }), () => n.remove());
}
export function llega(n, { y = 20, ms } = {}) { if (!n) return; if (sinMover()) { n.animate({ opacity: [0, 1] }, 150); return; } n.animate({ opacity: [0, 1] }, { duration: 130 }); n.animate({ translate: [`0 ${y}px`, '0 0'] }, con(PIEZA, ms ? { duration: ms } : {})); }
/** Se aparta con el dedo, hacia donde sea. */
export function deslizable(n, quitar) {
  let x0 = 0, y0 = 0, x = 0, y = 0, va = false, t0 = 0; const pon = () => { n.style.translate = `${x}px ${y}px`; n.style.opacity = 1 - Math.min(0.75, Math.hypot(x, y) / 210); };
  n.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button')) return; va = true; x0 = e.clientX; y0 = e.clientY; x = y = 0; t0 = performance.now(); n.setPointerCapture(e.pointerId); });
  n.addEventListener('pointermove', (e) => { if (!va) return; x = e.clientX - x0; y = e.clientY - y0; if (Math.abs(x) > Math.abs(y)) y = 0; else x = 0; pon(); });
  const fin = () => {
    if (!va) return; va = false; const d = Math.hypot(x, y); if (d > 64 || (d > 14 && d / Math.max(1, performance.now() - t0) > 0.32)) { quitar({ x: Math.sign(x) * 150, y: Math.sign(y) * 70 }); return; }
    n.style.translate = n.style.opacity = ''; if (d && !quieto.matches) n.animate({ translate: [`${x}px ${y}px`, '0 0'] }, con(PIEZA));
  }; n.addEventListener('pointerup', fin); n.addEventListener('pointercancel', fin);
}

// ---------- listas que se recolocan ----------
// `data-pasa="grupo:orden"`: lo que está al lado pasa de lado. Con `:tira` al final, lo que se va y lo que llega van pegados, como dos hojas de un calendario.
let restos = false; const HUECO = 16, paso = (n) => { const [g, v, tira] = (n.dataset.pasa || '').split(':'); return g ? { g, v: +v, tira: !!tira } : null; };
/** Antes de repintar: dónde está cada cosa con nombre. Nada si el cambio no viene de un toque tuyo o si hay una hoja delante. */
export function foto(raiz) {
  if (restos) { restos = false; document.querySelectorAll('[data-sale]').forEach((n) => n.remove()); } if (sinMover() || !reciente() || (raiz.matches('.pantalla') && document.body.classList.contains('con-hoja'))) return null;
  const habia = new Set(raiz.querySelectorAll('[data-clave]')), donde = new Map(), fondo = innerHeight + 60;
  for (const n of new Set([...raiz.children, ...habia])) { if (n.matches('.desc,.asa')) continue; const r = n.getBoundingClientRect(); if (r.height && r.bottom > -60 && r.top < fondo) donde.set(n, r); } return { raiz, r0: raiz.getBoundingClientRect(), habia, donde, fuera: [], cifras: [] };
}
/** Lo llama quien repinta cada vez que quita algo… */
export const quitado = (o, n, de) => { const r = o && o.donde.get(n); if (r) o.fuera.push({ n, de, r }); };
/** …y cada vez que cambia un texto: si es un número suelto, rodará. */
export const cambiado = (o, e, antes, ya) => { if (o && e && e.matches && (e.matches('.num') || e.closest('.medidor')) && !e.closest('[data-tic]')) o.cifras.push([e, antes, ya]); };
/** Después: lo que se ha movido va desde donde estaba, lo nuevo aparece y lo que ya no está se despide. */
export function recoloca(o) {
  if (!o) return; const { raiz, r0, habia, donde, fuera, cifras } = o; for (const n of donde.keys()) if (n.isConnected) para(n, 'sitio');
  const r1 = raiz.getBoundingClientRect(), ahora = new Map(), corrido = new Map(); for (const n of donde.keys()) if (n.isConnected) ahora.set(n, n.getBoundingClientRect());
  const nuevos = [...raiz.querySelectorAll('[data-clave]')].filter((n) => { if (habia.has(n)) return false; const p = n.parentElement.closest('[data-clave]'); return !p || p === raiz || !raiz.contains(p) || habia.has(p); });
  const lados = new Map(), lado = (n) => { const a = paso(n); return (a && lados.get(a.g)) || null; };
  for (const { n, r } of fuera) {
    const a = paso(n), b = a && [...raiz.querySelectorAll(`[data-pasa^="${a.g}:"]`)].find((x) => !('sale' in x.dataset)), q = b && paso(b); if (!q || q.v === a.v) continue; const l = Math.sign(q.v - a.v), rb = donde.get(b), ya = ahora.get(b);
    lados.set(a.g, rb && ya ? { x: rb.left - ya.left, tira: true } : a.tira ? { x: l * (r.width + HUECO), tira: true } : { x: 30 * l });
  }
  const van = fuera.filter((q) => q.de.isConnected); for (const { n, de, r } of van) { restos = true; n.dataset.sale = ''; n.inert = true; n.style.cssText += `;position:absolute;left:0;top:0;width:${r.width}px;height:${Math.min(r.height, innerHeight - r.top + 40)}px;overflow:clip;margin:0;translate:none;pointer-events:none`; de.append(n); }
  const sitios = van.map(({ n }) => n.getBoundingClientRect()); van.forEach(({ n, r }, i) => {
    n.style.left = r.left - sitios[i].left + 'px'; n.style.top = r.top - sitios[i].top + 'px'; const l = lado(n);
    alAcabar(l && l.tira ? n.animate({ translate: ['0 0', `${-l.x}px 0`] }, con(PIEZA, { fill: 'forwards' })) : n.animate(l ? { opacity: [1, 0], translate: ['0 0', `${-l.x}px 0`] } : { opacity: [1, 0], scale: [1, 0.95] }, { duration: l ? 110 : 150, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }), () => n.remove());
  });
  for (const [n, q] of ahora) {
    const r = donde.get(n); let dx = r.left - q.left, dy = r.top - q.top; corrido.set(n, [dx, dy]); let u = n.parentElement; while (u && u !== raiz && !corrido.has(u)) u = u.parentElement; const c = u && u !== raiz ? corrido.get(u) : [r0.left - r1.left, r0.top - r1.top]; dx -= c[0]; dy -= c[1];
    if (Math.abs(dx) + Math.abs(dy) > 1.5) n.animate({ translate: [`${dx}px ${dy}px`, '0 0'] }, con(PIEZA, { id: 'sitio' }));
  }
  for (const n of nuevos) { const l = lado(n); if (l) { if (!l.tira) n.animate({ opacity: [0, 1] }, { duration: 160, delay: 40, fill: 'backwards' }); n.animate({ translate: [`${l.x}px 0`, '0 0'] }, con(PIEZA)); } else n.animate({ opacity: [0, 1], scale: [0.96, 1] }, { duration: 210, delay: van.length ? 60 : 0, easing: ENTRA, fill: 'backwards' }); }
  for (const [e, a, b] of cifras) rueda(e, a, b);
}

/** Algo que se pasa de lado con el dedo, con lo de al lado pegado. `pieza()`: lo que hay. `vecina(d)`: dibuja lo de al lado. `pasa(d)`: el cambio de verdad; al repintar se queda con la vecina donde esté y sigue desde ahí. */
export function deLado(zona, { pieza, vecina, pasa }) {
  let x0 = 0, y0 = 0, x = 0, va = 0, n = null, otra = null, l = 0, W = 0, pasos = [];
  const pon = (q) => {
    x = q; const k = x < 0 ? 1 : -1; if (k !== l) { if (otra) otra.remove(); l = k; otra = vecina(k); otra.inert = true; otra.style.cssText = 'position:absolute;top:0;left:0;right:0'; n.parentNode.append(otra); }
    n.style.translate = x + 'px 0'; otra.style.translate = x + l * (W + HUECO) + 'px 0';
  };
  zona.addEventListener('touchstart', (e) => { va = e.touches.length === 1 ? 1 : 0; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  zona.addEventListener('touchmove', (e) => {
    if (!va) return; const t = e.touches[0];
    if (va === 1) { const a = Math.abs(t.clientX - x0), b = Math.abs(t.clientY - y0); if (Math.hypot(a, b) < 8) return; n = a > b * 1.2 ? pieza() : null; if (!n) { va = 0; return; } va = 2; x0 = t.clientX; W = n.offsetWidth; pasos = []; l = 0; for (const q of n.getAnimations()) q.cancel(); }
    pasos.push([performance.now(), t.clientX]); if (pasos.length > 8) pasos.shift(); pon(t.clientX - x0);
  }, { passive: true });
  const fin = (e) => {
    if (va !== 2) { va = 0; return; } va = 0; const v = ritmo(pasos), o = otra, k = l; otra = null; l = 0; if (!o) return;
    if (e.type === 'touchend' && (Math.abs(x) > W * 0.28 || (Math.abs(v) > 0.3 && Math.abs(x) > 18 && v * x > 0))) { pasa(k); return; }
    n.style.translate = ''; if (sinMover()) { o.remove(); return; } n.animate({ translate: [`${x}px 0`, '0 0'] }, con(PIEZA)); alAcabar(o.animate({ translate: [`${x + k * (W + HUECO)}px 0`, `${k * (W + HUECO)}px 0`] }, con(PIEZA, { fill: 'forwards' })), () => o.remove());
  };
  zona.addEventListener('touchend', fin); zona.addEventListener('touchcancel', fin);
}

// ---------- pestañas y opciones ----------
const elegida = new WeakMap(), MARCAS = [['.segs', 'on'], ['.cal-dias', 'sel'], ['.dias', 'sel']];
/** La marca de lo elegido se desliza de una opción a otra, en vez de apagarse aquí y encenderse allí. */
export function resbala(raiz) {
  for (const [q, clase] of MARCAS) for (const c of raiz.querySelectorAll(q)) {
    const ya = [...c.children].find((b) => b.classList.contains(clase) && !('sale' in b.dataset)), antes = elegida.get(c); elegida.set(c, ya); if (!ya || !antes || antes === ya || antes.parentNode !== c || 'sale' in antes.dataset || sinMover() || !reciente()) continue;
    const a = antes.getBoundingClientRect(), b = ya.getBoundingClientRect(); if (!b.width) continue;
    ya.animate({ translate: [`${a.left - b.left}px ${a.top - b.top}px`, '0 0'], scale: [`${a.width / b.width} ${a.height / b.height}`, '1 1'] }, con(PIEZA, { pseudoElement: '::before' }));
  }
}

// ---------- números y premios ----------
/** Un número que cambia entra rodando: desde abajo si sube, desde arriba si baja. */
export function rueda(e, antes, ya) {
  if (sinMover() || !e.isConnected) return; const n = (v) => parseFloat(String(v).replace(',', '.')) || 0; if (e.getAnimations().some((a) => a.id === 'rueda')) { para(e, 'rueda'); return; } // si va muy seguido (mantienes pulsado el +), limpio
  e.animate({ translate: [`0 ${n(ya) >= n(antes) ? 0.3 : -0.3}em`, '0 0'], opacity: [0.3, 1] }, { duration: 240, easing: ENTRA, id: 'rueda' });
}
/** Unas hojitas que brotan de lo que acabas de completar. */
export function brota(el, dibujo) {
  if (sinMover()) return; const r = el.getBoundingClientRect(), acc = getComputedStyle(el).getPropertyValue('--core');
  [[-17, -30, -38], [13, -40, 24], [26, -18, 62]].forEach(([x, y, g], i) => { const h = document.createElement('i'); h.className = 'brote'; h.style.cssText = `left:${r.left + r.width / 2 - 8}px;top:${r.top + r.height / 2 - 8}px;color:${acc}`; h.innerHTML = dibujo; salida().append(h); alAcabar(h.animate({ opacity: [0, 1, 1, 0], translate: ['0 0', `${x}px ${y}px`], rotate: [`${g - 50}deg`, `${g}deg`], scale: [0.3, 1] }, { duration: 560, delay: i * 35, easing: ENTRA, fill: 'both' }), () => h.remove()); });
}
