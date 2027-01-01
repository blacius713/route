// Piezas comunes: cabecera, aro de neón, hojas inferiores, avisos y controles.
import { esc, num } from './util.js';
import { ic, emblema } from './iconos.js';
import * as nav from './nav.js';
import { acciones, morf } from './pintar.js';

const $ = (s) => document.querySelector(s);
export function vibrar(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

export const cabecera = (titulo, sub = '', { atras = true, derecha = '' } = {}) => `<header class="cab">
  ${atras ? `<button class="btn-ic" data-a="volver" aria-label="Volver">${ic('atras')}</button>` : ''}
  <div class="cab-t"><h1 class="t1">${esc(titulo)}</h1>${sub ? `<span class="nota">${sub}</span>` : ''}</div>${derecha}</header>`;

/** Borde de neón con la luz dando vueltas. */
export const aro = (dentro, { radio = 26, borde = 2, clase = '', estilo = '' } = {}) => `<div class="aro ${clase}" style="border-radius:${radio}px;padding:${borde}px;${estilo}">
  <div class="aro-halo" aria-hidden="true"><i></i></div><div class="aro-luz" aria-hidden="true"><i></i></div>${dentro}</div>`;

/** Interruptor con su texto. `datos` son atributos data-* para la acción. */
export const interruptor = (accion, puesto, texto, pista = '', datos = '') => `<label class="fila-sw"><span class="col grow g2"><span class="f15">${texto}</span>${pista ? `<span class="pista">${pista}</span>` : ''}</span>
  <button class="sw ${puesto ? 'on' : ''}" role="switch" aria-checked="${!!puesto}" aria-label="${texto.replace(/<[^>]*>/g, '')}" data-a="${accion}" ${datos}><span></span></button></label>`;

export const segmentos = (accion, opciones, valor, { datos = '', cols = opciones.length, etiqueta = '' } = {}) => `<div class="segs" style="grid-template-columns:repeat(${cols},1fr)" role="radiogroup" ${etiqueta ? `aria-label="${esc(etiqueta)}"` : ''}>${opciones.map(([v, t, extra]) => `<button class="seg ${v === valor ? 'on' : ''}" role="radio" aria-checked="${v === valor}" data-a="${accion}" data-v="${esc(v)}" ${datos}>${t}${extra ? `<small>${extra}</small>` : ''}</button>`).join('')}</div>`;

export const contador = (accion, valor, { menos = -1, mas = 1, nombre = '', datos = '', ancho = '' } = {}) => `<div class="contador" ${ancho ? `style="max-width:${ancho}"` : ''}>
  <button class="paso" data-a="${accion}" data-d="${menos}" ${datos} data-repite aria-label="Menos ${esc(nombre)}">−</button><span class="disp num grow centro">${valor}</span>
  <button class="paso" data-a="${accion}" data-d="${mas}" ${datos} data-repite aria-label="Más ${esc(nombre)}">+</button></div>`;

/** Número grande con − y + que también se puede escribir. Avisa a la acción `x-mas` (data-k, data-d) y a la entrada `x-num` (data-k). */
export const medidor = (x, k, v, paso, nombre, { dec = 2 } = {}) => `<div class="medidor" data-clave="${x}-${k}"><button type="button" class="paso" data-a="${x}-mas" data-k="${k}" data-d="${-paso}" data-repite aria-label="Menos ${nombre}">−</button>
  <div><input class="campo" id="${x}-${k}" inputmode="${Number.isInteger(paso) ? 'numeric' : 'decimal'}" enterkeyhint="done" autocomplete="off" data-e="${x}-num" data-k="${k}" data-todo value="${v || !Number.isInteger(paso) ? num(v || 0, dec) : ''}" placeholder="0" aria-label="${nombre}"><span>${nombre}</span></div>
  <button type="button" class="paso" data-a="${x}-mas" data-k="${k}" data-d="${paso}" data-repite aria-label="Más ${nombre}">+</button></div>`;

export const vacio = (icono, titulo, texto, boton = '') => `<div class="vacio">${ic(icono, 26)}<b>${titulo}</b><span class="nota">${texto}</span>${boton}</div>`;
export const cargando = (titulo, texto) => `<div class="cargando"><div class="cargando-dib"><i aria-hidden="true"></i>${aro(`<div class="aro-dentro redondo">${emblema(120)}</div>`, { radio: 999, borde: 3, clase: 'rapido' })}</div>
  <div role="status" class="col centro g6"><span class="disp f22">${titulo}</span><span class="nota" style="max-width:300px">${texto}</span></div></div>`;

// ---------- hojas que suben desde abajo ----------
let antes = null, alCerrar = null;
export function hoja(html, { alAbrir = null, cerrar = null, parte = '' } = {}) {
  const o = $('#hojas'); if (!nav.hayHoja()) antes = document.activeElement; const habia = !!o.firstElementChild;
  o.innerHTML = `<div class="velo ${habia ? 'ya' : ''} ${parte ? 'p-' + parte : ''}" data-a="hoja-fondo"><div class="hoja" role="dialog" aria-modal="true" tabindex="-1"><button class="asa" data-a="hoja-cerrar" aria-label="Cerrar"><i></i></button>${html}</div></div>`;
  document.body.classList.add('con-hoja'); alCerrar = cerrar; arrastrable(o.querySelector('.hoja'));
  nav.conHoja(() => { o.replaceChildren(); document.body.classList.remove('con-hoja'); const f = alCerrar; alCerrar = null; if (f) f(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); antes = null; });
  const h = o.querySelector('.hoja'); const t = h.querySelector('h2'); if (t) h.setAttribute('aria-label', t.textContent);
  const foco = h.querySelector('[autofocus]'); if (foco) setTimeout(() => foco.focus(), 60); else h.focus({ preventScroll: true });
  if (alAbrir) alAbrir(h);
}
/** Cambia lo de dentro sin volver a abrir (y sin perder lo escrito). */
export function rehoja(html) {
  const h = $('#hojas .hoja'); if (!h) return; const t = document.createElement('template'); t.innerHTML = html;
  const d = document.createElement('div'); d.append(h.querySelector('.asa').cloneNode(true), t.content); morf(h, d);
}
export const cerrarHoja = () => nav.sinHoja();
acciones['hoja-fondo'] = (el, ev) => { if (ev.target === el) cerrarHoja(); };
acciones['hoja-cerrar'] = () => cerrarHoja();

function arrastrable(h) { // bajar la hoja con el dedo la cierra
  const asa = h.querySelector('.asa'); let y0 = null, dy = 0;
  asa.addEventListener('pointerdown', (e) => { y0 = e.clientY; dy = 0; asa.setPointerCapture(e.pointerId); h.style.transition = 'none'; });
  asa.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); h.style.transform = `translateY(${dy}px)`; });
  const fin = () => { if (y0 === null) return; y0 = null; h.style.transition = ''; if (dy > 90) cerrarHoja(); else h.style.transform = ''; };
  asa.addEventListener('pointerup', fin); asa.addEventListener('pointercancel', fin);
}

/** Pregunta antes de algo que no se puede deshacer. */
let siConfirma = null;
export function confirmar(texto, boton, alSi, { peligro = true } = {}) {
  siConfirma = alSi;
  hoja(`<h2 class="t2">${esc(texto)}</h2><button class="btn ${peligro ? 'btn-mal' : 'btn-acc'}" data-a="confirma-si">${esc(boton)}</button><button class="btn" data-a="hoja-cerrar">Cancelar</button>`);
}
acciones['confirma-si'] = async () => { const f = siConfirma; siConfirma = null; await cerrarHoja(); if (f) f(); };

// ---------- avisos breves ----------
let relojAviso = null, alAccion = null;
export function aviso(texto, { boton = '', alPulsar = null, ms = 0 } = {}) {
  const o = $('#avisos'); clearTimeout(relojAviso); alAccion = alPulsar;
  o.innerHTML = `<div class="aviso"><span>${esc(texto)}</span>${boton ? `<button data-a="aviso-si">${esc(boton)}</button>` : ''}</div>`;
  relojAviso = setTimeout(() => { o.replaceChildren(); alAccion = null; }, ms || (boton ? 6500 : 3400));
}
acciones['aviso-si'] = () => { const f = alAccion; alAccion = null; $('#avisos').replaceChildren(); if (f) f(); };

export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch (e) {}
  try { const t = document.createElement('textarea'); t.value = texto; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const bien = document.execCommand('copy'); t.remove(); return bien; } catch (e) { return false; }
}
