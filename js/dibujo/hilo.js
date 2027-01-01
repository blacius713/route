// Pedir un dibujo. Lo hace otro hilo (obrero.js) para que la pantalla no se pare mientras.
let obrero = null, sinObrero = false, cuenta = 0, descanso = 0; const esperan = new Map();
/** Si el otro hilo no arranca, falla o se atasca, se acabó: desde ahí se pinta aquí, que tarda lo mismo pero deja la pantalla quieta mientras. */
function sinEl() { sinObrero = true; if (obrero) obrero.terminate(); obrero = null; for (const f of esperan.values()) f(null); esperan.clear(); }
function llama() {
  const w = new Worker(new URL('./obrero.js', import.meta.url), { type: 'module' });
  w.onerror = w.onmessageerror = (e) => { if (e.preventDefault) e.preventDefault(); sinEl(); };
  w.onmessage = ({ data }) => {
    const f = esperan.get(data.n); esperan.delete(data.n); if (data.error) { console.warn('El dibujo, en su hilo:', data.error); return sinEl(), f && f(null); } if (f) f(data.r);
    clearTimeout(descanso); descanso = setTimeout(() => { if (!esperan.size && obrero) { obrero.terminate(); obrero = null; } }, 20000); // no se queda ocupando memoria
  }; return w;
}
/** Promete las capas de lo que se pida: {que: 'planta' | 'corona' | 'rodaja' | 'piedra', …}. */
export function pide(datos) {
  const aqui = () => import('./pintores.js').then((m) => m.haz(datos)); if (sinObrero || typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') return aqui();
  return new Promise((bien) => {
    const n = ++cuenta; esperan.set(n, bien); setTimeout(() => { if (esperan.has(n)) sinEl(); }, 15000);
    try { obrero = obrero || llama(); obrero.postMessage({ n, datos }); } catch (e) { sinEl(); }
  }).then((r) => r || aqui());
}
/** Lo deja pintado y guardado en el móvil, sin traerlo: para cuando haga falta. Si no hay otro hilo, no se hace: pararía la pantalla. */
export function deja(datos) {
  if (sinObrero || typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') return Promise.resolve();
  return new Promise((bien) => { const n = ++cuenta; esperan.set(n, bien); try { obrero = obrero || llama(); obrero.postMessage({ n, datos, callado: true }); } catch (e) { sinEl(); } });
}
/** Cuántos puntos por píxel: por encima de 2,6 no se nota y cuesta el doble. */
export const finura = () => Math.min(2.6, Math.max(1.5, window.devicePixelRatio || 1));
