// Los objetos pintados, en su sitio: la corona de Avance, el corte de tronco de Cuerpo y la piedra y el libro de Mente.
// Cada uno son dos lienzos, apagado y encendido. De lo encendido se enseña lo que toque, con CSS, sin volver a pintar nada.
import { pide, deja, finura } from './hilo.js';
import { estiloDe, pinturas, colorDe } from '../nucleo/tema.js';

const HOLGURA = { corona: 1.2 }, hechos = new Map(); // los últimos siguen en memoria: al cambiar de pantalla aparecen al momento
/** El hueco. `data-fijo` hace que al repintar no se toque: lo lleva este archivo. */
export const objeto = (que, clase = '') => `<span class="objeto ${que} ${clase}" data-objeto="${que}" data-fijo="o-${que}" aria-hidden="true"></span>`;

function pinta(pedido, firma) {
  let h = hechos.get(firma); if (!h) { h = { listo: false }; h.va = pide(pedido).then((r) => { h.listo = true; return r; }); h.va.catch(() => hechos.delete(firma)); }
  hechos.delete(firma); hechos.set(firma, h); for (const k of hechos.keys()) if (hechos.size > 7) hechos.delete(k); return h;
}
/** Qué hay que pintar para llenar ese hueco. */
function pedidoDe(e, datos, st) {
  const que = e.dataset.objeto, f = HOLGURA[que] || 1, W = Math.round(e.clientWidth * f), H = Math.round(e.clientHeight * f); if (!W || !H) return null;
  return { que, W, H, d: finura(), estilo: estiloDe(st), colores: que === 'corona' && e.closest('.p-cielo') ? [colorDe('cielo', st), ...pinturas(st).slice(1)] : pinturas(st), ...datos(que, e.classList.contains('viva')) };
}
const rato = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 5000 }) : setTimeout(r, 200)));
/** Lo que hace falta para saber cuánto mide cada objeto de una pantalla: él y los elementos que lo contienen, vacíos. Colocar la pantalla entera pararía el móvil. */
function huecos(html) {
  const t = document.createElement('template'), q = document.createElement('div'); t.innerHTML = html; q.inert = true; q.style.cssText = 'position:absolute;left:0;right:0;top:0;height:0;overflow:hidden;visibility:hidden';
  for (const o of t.content.querySelectorAll('.objeto')) { let n = o.cloneNode(false); for (let p = o.parentElement; p; p = p.parentElement) { const c = p.cloneNode(false); c.append(n); n = c; } q.append(n); } return q;
}
/** Deja pintados los objetos de unas pantallas a las que aún no has ido: la primera vez que entres, ya están. `lista`: funciones que dan lo que pintarían. Una cada vez y en los ratos libres. */
export async function prepara(lista, st, datos) {
  for (const html of lista) {
    await rato(); const q = huecos(html()); document.getElementById('app').append(q); const l = [...q.querySelectorAll('.objeto')].map((e) => pedidoDe(e, datos, st)).filter(Boolean); q.remove();
    for (const p of l) { while (document.visibilityState !== 'visible') await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true })); await deja(p); }
  }
}
function pon(e, datos, st) {
  const pedido = pedidoDe(e, datos, st); if (!pedido) return; const { W, H } = pedido, firma = JSON.stringify(pedido); if (e.firma === firma) return; e.firma = firma; const h = pinta(pedido, firma), fundido = !h.listo;
  h.va.then((r) => {
    if (e.firma !== firma || !e.isConnected) return; const antes = [...e.children], i = document.createElement('i'); i.style.cssText = `width:${W}px;height:${H}px`; if (fundido) i.className = 'relevo';
    for (const q of r.capas) { const c = document.createElement('canvas'), copia = () => c.getContext('2d').drawImage(q.c, 0, 0); c.width = q.c.width; c.height = q.c.height; c.className = q.clase; copia(); c.addEventListener('contextrestored', copia); i.append(c); }
    e.append(i); const fin = () => { i.className = ''; antes.forEach((n) => n.remove()); }; if (fundido) setTimeout(fin, 650); else fin();
  });
}
/** Pone al día los de la pantalla. `datos(que, viva)` dice qué tiene que contar cada uno. En los descansos, la corona es del color del cielo. */
export function ponObjetos(raiz, st, datos) { for (const e of raiz.querySelectorAll('.objeto')) if (!e.closest('.sale')) pon(e, datos, st); }
