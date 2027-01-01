// El hilo aparte que pinta. Recibe qué hay que dibujar y devuelve las capas ya hechas.
// Lo que pinta lo guarda en el móvil: al volver a abrir la app, la planta ya está.
import { haz } from './pintores.js';

const CAJA = 'route-dibujos', CABEN = 18, haciendo = new Map(); // sw.js la vacía con cada versión nueva, por si ha cambiado la forma de pintar
const firma = async (datos) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(datos))))].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
async function guardado(k) {
  const r = await (await caches.open(CAJA)).match(k); if (!r) return null; const f = await r.formData(), m = JSON.parse(f.get('m'));
  m.capas = await Promise.all(m.capas.map(async (q, i) => ({ ...q, c: await createImageBitmap(f.get('c' + i)) }))); return m;
}
async function guarda(k, r) {
  const f = new FormData(); f.append('m', JSON.stringify({ ...r, capas: r.capas.map(({ c, ...q }) => q) })); (await Promise.all(r.capas.map((q) => q.c.convertToBlob({ type: 'image/webp', quality: 0.92 })))).forEach((b, i) => f.append('c' + i, b));
  const o = await caches.open(CAJA); await o.put(k, new Response(f)); const l = await o.keys(); for (const q of l.slice(0, Math.max(0, l.length - CABEN))) await o.delete(q);
}

/** `callado`: solo dejarlo guardado para luego. */
onmessage = async ({ data: { n, datos, callado } }) => {
  try {
    let k = '', r = null; try { k = self.location.origin + '/dibujo/' + (await firma(datos)); await haciendo.get(k); if (callado) { if (await (await caches.open(CAJA)).match(k)) { postMessage({ n }); return; } } else r = await guardado(k); } catch (e) { r = null; }
    if (r) { postMessage({ n, r }, r.capas.map((q) => q.c)); return; } if (callado && !k) { postMessage({ n }); return; }
    r = haz(datos); const va = k ? guarda(k, r).catch(() => {}) : null; if (va) { haciendo.set(k, va); va.then(() => haciendo.delete(k)); } if (callado) { await va; postMessage({ n }); return; }
    const capas = await Promise.all(r.capas.map(async (q) => ({ ...q, c: await createImageBitmap(q.c) }))); postMessage({ n, r: { ...r, capas } }, capas.map((q) => q.c));
  } catch (e) { postMessage({ n, error: String((e && e.stack) || e) }); }
};
