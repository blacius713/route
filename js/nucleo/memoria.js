// Cosas pequeñas que se quedan en este móvil y no van a la hoja: borradores a medio escribir,
// el temporizador en marcha, los avisos ya vistos y dónde estabas.
import { clave as diaDe } from './util.js';

let clave = 'route.ui.v2', m = {}, pendiente = 0;

export function abrirMemoria(prefijo = 'route') {
  clave = prefijo + '.ui.v2';
  try { m = JSON.parse(localStorage.getItem(clave) || '{}') || {}; } catch (e) { m = {}; }
}
export const recuerda = (k, d = null) => (m[k] === undefined ? d : m[k]);
/** Guarda (o borra, con null). `luego` agrupa las escrituras seguidas, para lo que cambia con cada tecla. */
export function recordar(k, v, { luego = false } = {}) {
  if (v === null || v === undefined || v === '') delete m[k]; else m[k] = v;
  if (!luego) { guardarYa(); return; }
  if (!pendiente) pendiente = setTimeout(guardarYa, 300);
}
export function guardarYa() {
  clearTimeout(pendiente); pendiente = 0;
  try { localStorage.setItem(clave, JSON.stringify(m)); return true; } catch (e) { return false; }
}
/** Otra pestaña ha cambiado algo: volvemos a leer. */
export function releer() { try { m = JSON.parse(localStorage.getItem(clave) || '{}') || {}; } catch (e) {} }
export const claveMemoria = () => clave;

/** Borradores: lo que se está escribiendo sobrevive a un cierre, a una llamada o a un «atrás» sin querer. */
export const borrador = (k) => recuerda('b.' + k, '');
export const guardarBorrador = (k, v) => recordar('b.' + k, v, { luego: true });

/** Lo que solo vale hoy: el día elegido en el calendario, el entreno que has escogido… Mañana se olvida solo. */
export const soloHoy = (k) => { const v = recuerda('h.' + k); return v && v.en === diaDe() ? v.v : null; };
export const ponerHoy = (k, v) => recordar('h.' + k, v == null ? null : { v, en: diaDe() });
