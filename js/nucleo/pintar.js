// Pintar pantallas. Cada pantalla devuelve HTML y aquí se aplica solo lo que ha cambiado:
// así no se pierde lo que estás escribiendo, ni el scroll, ni se reinician las animaciones.
import * as nav from './nav.js';
import { esc } from './util.js';
import { entrar, foto, recoloca, resbala, quitado, cambiado } from './movimiento.js';

export const pantallas = {}; // ruta -> { parte, html(p), tic?(), alEntrar?(p), alSalir?() }
export const acciones = {};  // data-a="nombre" en un botón
export const entradas = {};  // data-e="nombre" en un campo
export const envios = {};    // data-f="nombre" en un formulario
/** `desvio(ruta)` puede devolver {ruta, p} para llevar a otra pantalla: lo usa el bloqueo del foco. */
export const vigia = { desvio: null };

const marca = (n) => (n.nodeType === 1 ? n.id || n.getAttribute('data-clave') || '' : '');
const pareja = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && marca(a) === marca(b);

/** Deja los hijos de `de` como los de `a`, tocando lo mínimo. `o` es la foto de antes: ahí se apunta lo que se quita y los números que cambian, para moverlos después. */
export function morf(de, a, o = null) {
  const quita = (x) => { quitado(o, x, de); de.removeChild(x); };
  const siguen = new Set(); for (let x = a.firstChild; x; x = x.nextSibling) if (marca(x)) siguen.add(x.nodeName + marca(x));
  let v = de.firstChild, n = a.firstChild;
  while (n) {
    const sig = n.nextSibling;
    // lo que tenía nombre y ya no está se quita antes de emparejar: si no, lo de detrás se cambiaría por copias nuevas
    while (v && marca(v) && !siguen.has(v.nodeName + marca(v))) { const s = v.nextSibling; quita(v); v = s; }
    if (v && pareja(v, n)) { ajustar(v, n, o); v = v.nextSibling; } else {
      let otro = null; if (marca(n)) for (let x = v; x; x = x.nextSibling) if (pareja(x, n)) { otro = x; break; }
      if (otro) { de.insertBefore(otro, v); ajustar(otro, n, o); } else de.insertBefore(n, v);
    }
    n = sig;
  }
  while (v) { const s = v.nextSibling; quita(v); v = s; }
}
function ajustar(v, n, o) {
  if (v.nodeType !== 1) { if (v.nodeValue !== n.nodeValue) { cambiado(o, v.parentNode, v.nodeValue, n.nodeValue); v.nodeValue = n.nodeValue; } return; }
  const fijo = v.getAttribute('data-fijo'); if (fijo !== null && fijo === n.getAttribute('data-fijo')) return; // lo lleva su propio código
  for (const at of [...v.attributes]) if (!n.hasAttribute(at.name) && !(v.nodeName === 'DETAILS' && at.name === 'open')) v.removeAttribute(at.name);
  for (const at of n.attributes) if (v.getAttribute(at.name) !== at.value) v.setAttribute(at.name, at.value);
  if (v.nodeName === 'TEXTAREA') { if (v !== document.activeElement && v.value !== n.textContent) v.value = n.textContent; return; }
  if (v.nodeName === 'INPUT') { if (v !== document.activeElement) { const q = n.getAttribute('value') || ''; if (v.type !== 'checkbox' && v.value !== q) { cambiado(o, v, v.value, q); v.value = q; } } return; }
  morf(v, n, o);
  if (v.nodeName === 'SELECT') { const o = n.querySelector('option[selected]'); if (o && v !== document.activeElement) v.value = o.getAttribute('value') ?? o.textContent; }
}

let ultima = null, pedido = 0; let extra = () => {};
export const alPintar = (f) => { extra = f; };

export function pintar(modo = 'igual') {
  cancelAnimationFrame(pedido); pedido = 0;
  const yendo = nav.moviendose(); if (yendo) { yendo.then(pintarPronto); return; } // a medio cambiar de pantalla, la de antes ya no vale
  const { ruta, p, y } = nav.ahora(), d = vigia.desvio && vigia.desvio(ruta); if (d) { nav.ir(d.ruta, d.p || {}); return; } const pan = pantallas[ruta] || pantallas.inicio; const id = pan.unica ? ruta : ruta + '/' + (p.id || '');
  let html;
  try { html = pan.html(p); } catch (e) { console.error(e); html = averia(e); }
  if (html && html.ir) { nav.ir(html.ir, html.p || {}, html.op || { reemplazar: true }); return; }
  const cambia = !ultima || ultima.id !== id; const raiz = document.getElementById('app');
  if (cambia && ultima && ultima.pan.alSalir) ultima.pan.alSalir();
  document.body.className = document.body.className.replace(/\bp-\w+/g, '').trim() + ' p-' + (pan.parte || 'tronco'); document.body.dataset.ruta = ruta;
  const t = document.createElement('template'); t.innerHTML = `<div class="pantalla p-${pan.parte || 'tronco'} ${pan.clase || ''}" data-clave="${esc(id)}">${html}</div>`;
  const n = t.content.firstElementChild; if (cambia) entrar(raiz, n, modo, id, modo === 'adelante' ? 0 : y); else {
    const v = raiz.firstElementChild, o = foto(v); if (v.className !== n.className) v.className = n.className; morf(v, n, o); recoloca(o);
  } resbala(raiz.firstElementChild);
  ultima = { id, pan, p };
  extra(ruta, cambia); if (pan.tic) pan.tic(); if (cambia && pan.alEntrar) pan.alEntrar(p);
}
/** Repinta en el próximo fotograma, aunque se pida muchas veces. Antes de la primera pantalla no hace nada: los datos aún se están abriendo. */
export function pintarPronto() { if (!pedido && ultima) pedido = requestAnimationFrame(() => pintar()); }
export const tic = () => { if (ultima && ultima.pan.tic) ultima.pan.tic(); };
export const rutaActual = () => (ultima ? ultima.id.split('/')[0] : '');

const averia = (e) => `<header class="cab"><h1 class="t1">Algo ha fallado en esta pantalla</h1></header>
  <div class="tarjeta"><p class="nota">Tus datos están a salvo: esto es un fallo al dibujar. Vuelve a la planta y, si se repite, manda este texto a Claude.</p>
  <pre class="codigo">${esc((e && e.stack) || e).slice(0, 900)}</pre><button class="btn btn-acc" data-a="ir" data-ruta="inicio">Volver a la planta</button></div>`;

// ---------- eventos: un solo oyente para toda la app ----------
let comerClic = false, pulso = null;
const suelta = () => { if (pulso) { clearTimeout(pulso.t); clearInterval(pulso.i); if (pulso.rep) comerClic = true; pulso = null; } };
export function escuchar() {
  document.addEventListener('click', (ev) => {
    if (comerClic) { comerClic = false; ev.preventDefault(); return; }
    const el = ev.target.closest('[data-a],button,a[href],label,summary'); // lo más cercano que se pueda tocar: un «Guardar» de formulario no es cosa del fondo que tiene detrás
    if (!el || !el.dataset.a || el.disabled) return; const f = acciones[el.dataset.a]; if (!f) return;
    if (el.tagName !== 'A' || !el.getAttribute('href')) ev.preventDefault();
    f(el, ev);
  });
  // los botones + y − se repiten al mantenerlos pulsados
  document.addEventListener('pointerdown', (ev) => {
    comerClic = false; const el = ev.target.closest('[data-repite]'); if (!el) return; suelta();
    pulso = { rep: false, i: 0, t: setTimeout(() => { if (!pulso) return; pulso.rep = true; pulso.i = setInterval(() => { const f = acciones[el.dataset.a]; if (f && el.isConnected) f(el); else suelta(); }, 85); }, 420) };
  });
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, suelta, true);
  document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('[data-repite],.bl-salir')) ev.preventDefault(); });
  const campo = (ev) => { const el = ev.target; if (el.type === 'range') el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min)) * 100 + '%'); const k = el.dataset && el.dataset.e; if (k && entradas[k]) entradas[k](el, ev); };
  document.addEventListener('input', campo);
  document.addEventListener('change', (ev) => { const el = ev.target; const k = el.dataset && el.dataset.c; if (k && entradas[k]) entradas[k](el, ev); });
  document.addEventListener('submit', (ev) => { ev.preventDefault(); const f = envios[ev.target.dataset.f]; if (f) f(ev.target, ev); });
  document.addEventListener('focusin', (ev) => { if (ev.target.matches && ev.target.matches('input[data-todo]')) ev.target.select(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && nav.hayHoja()) nav.sinHoja(); else if (ev.key === 'Enter' && ev.target.tagName === 'INPUT' && !ev.target.form) ev.target.blur(); }); // «hecho» en el teclado del móvil lo cierra
}
