// Conexión con la hoja (Apps Script). La clave llega una vez en el enlace personal (#k=…) y se queda en el móvil.
import { API_URL } from './config.js';

const LLAVE = 'route.token';
export const esDemo = new URLSearchParams(globalThis.location ? location.search : '').has('demo');

/** Coge la clave del enlace y la borra de la barra de direcciones. */
export function cogerClave() {
  try {
    const m = location.hash.match(/(?:^#|&)k=([A-Za-z0-9]+)/); if (!m) return false;
    localStorage.setItem(LLAVE, m[1]); history.replaceState(null, '', location.pathname + location.search); return true;
  } catch (e) { return false; }
}
export const token = () => { if (esDemo) return 'demo'; try { return localStorage.getItem(LLAVE) || ''; } catch (e) { return ''; } };

let demo = null;
export async function api(cuerpo, ms = 25000, { alSalir = false } = {}) {
  if (esDemo) { demo = demo || (await import('../demo.js')).responder; return demo(cuerpo); } // datos inventados, sin red
  if (globalThis.navigator && navigator.onLine === false) throw { code: 'offline' };
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms); let r;
  const body = JSON.stringify({ ...cuerpo, token: token() });
  try {
    r = await fetch(API_URL, { method: 'POST', body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal: ctl.signal, keepalive: alSalir && body.length < 60000 });
  } catch (e) { throw { code: e && e.name === 'AbortError' ? 'timeout' : 'offline' }; } finally { clearTimeout(t); }
  let j; try { j = await r.json(); } catch (e) { throw { code: 'servidor' }; } // Google devuelve una página de error en vez de datos
  if (!j.ok) throw { code: j.error || 'error' };
  return j;
}

/** Un trozo de la hoja, tal como se ve. */
export async function rango(r, ms = 25000) { return (await api({ action: 'values', range: r }, ms)).values || []; }

export function explica(e) {
  const c = e && e.code;
  if (c === 'offline') return 'no hay conexión';
  if (c === 'timeout') return 'la hoja no responde';
  if (c === 'token') return 'Route no está conectada a tu hoja';
  if (c === 'servidor') return 'Google ha dado un error';
  if (/dimensi|outside/i.test(c || '')) return 'a la pestaña RouteDB no le quedan filas libres. Ábrela en Google y añade más, abajo del todo';
  return 'error ' + (c || 'desconocido');
}
