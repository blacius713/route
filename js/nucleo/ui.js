// Piezas comunes: cabecera, hojas inferiores, avisos y controles.
import { esc, num } from './util.js';
import { ic, emblema } from './iconos.js';
import * as nav from './nav.js';
import { acciones, morf } from './pintar.js';
import { subirHoja, bajarHoja, estiraHoja, arrastrable, deslizable, despide, llega, foto, recoloca, resbala } from './movimiento.js';

const $ = (s) => document.querySelector(s);
export function vibrar(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

export const cabecera = (titulo, sub = '', { atras = true, derecha = '', clase = '' } = {}) => `<header class="cab ${clase}">
  ${atras ? `<button class="btn-ic" data-a="volver" aria-label="Volver">${ic('atras')}</button>` : ''}
  <div class="cab-t"><h1 class="t1">${esc(titulo)}</h1>${sub ? `<span class="nota">${sub}</span>` : ''}</div>${derecha}</header>`;

/** Interruptor con su texto. `datos` son atributos data-* para la acción. */
export const interruptor = (accion, puesto, texto, pista = '', datos = '') => `<label class="fila-sw"><span class="col grow g2"><span class="f15">${texto}</span>${pista ? `<span class="pista">${pista}</span>` : ''}</span>
  <button class="sw ${puesto ? 'on' : ''}" role="switch" aria-checked="${!!puesto}" aria-label="${texto.replace(/<[^>]*>/g, '')}" data-a="${accion}" ${datos}><span></span></button></label>`;

export const segmentos = (accion, opciones, valor, { datos = '', cols = opciones.length, etiqueta = '' } = {}) => `<div class="segs" style="grid-template-columns:repeat(${cols},1fr)" role="radiogroup" ${etiqueta ? `aria-label="${esc(etiqueta)}"` : ''}>${opciones.map(([v, t, extra]) => `<button type="button" class="seg ${v === valor ? 'on' : ''}" role="radio" aria-checked="${v === valor}" data-a="${accion}" data-v="${esc(v)}" ${datos}>${t}${extra ? `<small>${extra}</small>` : ''}</button>`).join('')}</div>`;

export const contador = (accion, valor, { menos = -1, mas = 1, nombre = '', datos = '', ancho = '' } = {}) => `<div class="contador" ${ancho ? `style="max-width:${ancho}"` : ''}>
  <button type="button" class="paso" data-a="${accion}" data-d="${menos}" ${datos} data-repite aria-label="Menos ${esc(nombre)}">−</button><span class="disp num grow centro">${valor}</span>
  <button type="button" class="paso" data-a="${accion}" data-d="${mas}" ${datos} data-repite aria-label="Más ${esc(nombre)}">+</button></div>`;

/** Número grande con − y + que también se puede escribir. Avisa a la acción `x-mas` (data-k, data-d) y a la entrada `x-num` (data-k). */
export const medidor = (x, k, v, paso, nombre, { dec = 2 } = {}) => `<div class="medidor" data-clave="${x}-${k}"><button type="button" class="paso" data-a="${x}-mas" data-k="${k}" data-d="${-paso}" data-repite aria-label="Menos ${nombre}">−</button>
  <div><input class="campo" id="${x}-${k}" inputmode="${Number.isInteger(paso) ? 'numeric' : 'decimal'}" enterkeyhint="done" autocomplete="off" data-e="${x}-num" data-k="${k}" data-todo value="${v || !Number.isInteger(paso) ? num(v || 0, dec) : ''}" placeholder="0" aria-label="${nombre}"><span>${nombre}</span></div>
  <button type="button" class="paso" data-a="${x}-mas" data-k="${k}" data-d="${paso}" data-repite aria-label="Más ${nombre}">+</button></div>`;

/** Un reloj que no baila: cada cifra en su casilla, todas igual de anchas. */
export const cifras = (txt) => [...txt].map((c) => `<i class="${/\d/.test(c) ? 'cf' : 'cs'}">${c}</i>`).join('');
/** Lo mismo en lo que ya está en pantalla: toca solo las que cambian. */
export function ponCifras(e, txt) { if (!e || e.textContent === txt) return; const l = e.children; if (l.length !== txt.length) e.innerHTML = cifras(txt); else [...txt].forEach((c, i) => { if (l[i].textContent !== c) l[i].textContent = c; }); }
export const vacio = (icono, titulo, texto, boton = '') => `<div class="vacio">${ic(icono, 26)}<b>${titulo}</b><span class="nota">${texto}</span>${boton}</div>`;
export const cargando = (titulo, texto) => `<div class="cargando">${emblema(132)}
  <div role="status" class="col centro g6"><span class="disp f22">${titulo}</span><span class="nota" style="max-width:300px">${texto}</span></div></div>`;

// ---------- hojas que suben desde abajo ----------
let antes = null, alCerrar = null;
export function hoja(html, { alAbrir = null, cerrar = null, parte = '' } = {}) {
  const o = $('#hojas'); if (!nav.hayHoja()) antes = document.activeElement; const vieja = o.querySelector('.hoja'), arriba = vieja && vieja.getBoundingClientRect().top;
  o.innerHTML = `<div class="velo ${parte ? 'p-' + parte : ''}" data-a="hoja-fondo"><div class="hoja" role="dialog" aria-modal="true" tabindex="-1"><button class="asa" data-a="hoja-cerrar" aria-label="Cerrar"><i></i></button>${html}</div></div>`;
  document.body.classList.add('con-hoja'); alCerrar = cerrar; arrastrable(o.querySelector('.hoja'), cerrarHoja);
  nav.conHoja((ya) => { bajarHoja(o.firstElementChild, ya); o.replaceChildren(); document.body.classList.remove('con-hoja'); const f = alCerrar; alCerrar = null; if (f) f(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); antes = null; });
  const h = o.querySelector('.hoja'); if (vieja) estiraHoja(h, arriba, true); else subirHoja(o.firstElementChild); resbala(h); const t = h.querySelector('h2'); if (t) h.setAttribute('aria-label', t.textContent);
  const foco = h.querySelector('[autofocus]'); if (foco) setTimeout(() => foco.focus(), 60); else h.focus({ preventScroll: true });
  if (alAbrir) alAbrir(h);
}
/** Cambia lo de dentro sin volver a abrir (y sin perder lo escrito). */
export function rehoja(html) {
  const h = $('#hojas .hoja'); if (!h) return; const t = document.createElement('template'); t.innerHTML = html;
  const d = document.createElement('div'); d.append(h.querySelector('.asa').cloneNode(true), t.content); const arriba = h.getBoundingClientRect().top, o = foto(h); morf(h, d, o); recoloca(o); resbala(h); estiraHoja(h, arriba);
}
export const cerrarHoja = () => nav.sinHoja();
acciones['hoja-fondo'] = (el, ev) => { if (ev.target === el) cerrarHoja(); };
acciones['hoja-cerrar'] = () => cerrarHoja();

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
  const o = $('#avisos'), habia = !!o.firstElementChild; clearTimeout(relojAviso); alAccion = alPulsar;
  o.innerHTML = `<div class="aviso"><span>${esc(texto)}</span>${boton ? `<button data-a="aviso-si">${esc(boton)}</button>` : ''}</div>`; const n = o.firstElementChild; llega(n, { y: habia ? 7 : 26 }); deslizable(n, sinAviso);
  relojAviso = setTimeout(sinAviso, ms || (boton ? 6500 : 3400));
}
/** Se va solo, al pulsarlo o apartándolo con el dedo. */
function sinAviso(hacia = {}) { const o = $('#avisos'); clearTimeout(relojAviso); alAccion = null; despide(o.firstElementChild, { y: 14, ...hacia }); o.replaceChildren(); }
acciones['aviso-si'] = () => { const f = alAccion; sinAviso(); if (f) f(); };

export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch (e) {}
  try { const t = document.createElement('textarea'); t.value = texto; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const bien = document.execCommand('copy'); t.remove(); return bien; } catch (e) { return false; }
}
