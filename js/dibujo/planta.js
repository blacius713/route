// La planta en la pantalla. Se pinta una vez, en otro hilo, y se guarda en capas (hojas de atrás, tronco y raíces, hojas de delante): moverla no cuesta nada,
// porque el móvil solo desplaza las capas. Encima, una capa pequeña lleva la savia y las luciérnagas. Cómo se dibuja está en pintor.js.
import { ALTO, azar } from './arbol.js';
import { suave } from './color.js';
import { colorDe } from '../nucleo/tema.js';

const mix = (a, b, t) => a + (b - a) * t;

// ---------- el hilo que pinta ----------
let obrero = null, sinObrero = false, cuenta = 0, descanso = 0; const esperan = new Map();
/** Si el otro hilo no arranca, falla o se atasca, se acabó: desde ahí se pinta aquí, que tarda lo mismo pero deja la pantalla quieta mientras. */
function sinEl() { sinObrero = true; if (obrero) obrero.terminate(); obrero = null; for (const f of esperan.values()) f(null); esperan.clear(); }
function llama() {
  const w = new Worker(new URL('./obrero.js', import.meta.url), { type: 'module' });
  w.onerror = w.onmessageerror = (e) => { if (e.preventDefault) e.preventDefault(); sinEl(); };
  w.onmessage = ({ data }) => {
    const f = esperan.get(data.n); esperan.delete(data.n); if (data.error) { console.warn('La planta, en su hilo:', data.error); return sinEl(), f && f(null); } if (f) f(data.r);
    clearTimeout(descanso); descanso = setTimeout(() => { if (!esperan.size && obrero) { obrero.terminate(); obrero = null; } }, 20000); // no se queda ocupando memoria
  }; return w;
}
function pide(datos) {
  const aqui = () => import('./pintor.js').then((m) => m.pinta(datos)); if (sinObrero || typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') return aqui();
  return new Promise((bien) => {
    const n = ++cuenta; esperan.set(n, bien); setTimeout(() => { if (esperan.has(n)) sinEl(); }, 15000);
    try { obrero = obrero || llama(); obrero.postMessage({ n, datos }); } catch (e) { sinEl(); }
  }).then((r) => r || aqui());
}

// ---------- la savia y las luciérnagas ----------
let apagar = () => {};
/** Tras medio minuto sin tocar la pantalla se apaga, y al tocarla vuelve. Con algo en marcha, el hilo de hoy va más deprisa y más lleno. */
function animar(c, cont, { caminos, bolas, A, k }, { savia: conSavia, aire }) {
  apagar(); const x = c.getContext('2d'), W = A.W, d = 1.25, r = azar(5), nace = performance.now(); let toque = nace, vuelta = 0, espera = 0; c.width = W * d; c.height = (A.H + ALTO) * d;
  const bola = bolas.map((l) => { const b = document.createElement('canvas'); b.width = b.height = 32; const q = b.getContext('2d'), g = q.createRadialGradient(16, 16, 0, 16, 16, 16); [0, 0.18, 0.45, 1].forEach((p, i) => g.addColorStop(p, l[i])); q.fillStyle = g; q.fillRect(0, 0, 32, 32); return b; });
  const pon = (px, py, g, t, a) => { if (a < 0.01) return; x.globalAlpha = Math.min(1, a); x.drawImage(bola[Math.max(0, Math.min(23, Math.round(g * 23)))], px - t / 2, py - t / 2, t, t); };
  const vivos = caminos.filter((q) => q.vivo), l = conSavia ? (vivos.length ? vivos : caminos.slice(0, 1)).map((q, i) => ({ q, en: i * 1.7 + r() * 2, v: 20 + r() * 7 })) : [], deHoy = conSavia ? [0, 1, 2].map((i) => ({ q: caminos[0], en: i * 1.1, v: 38, hoy: true })) : [], bichos = aire ? Array.from({ length: 13 }, () => ({ x: r(), y: r(), f: r() * 6.3, v: 0.5 + r() })) : [];
  const mira = () => { toque = performance.now(); if (!vuelta && !espera) vuelta = requestAnimationFrame(paso); }; addEventListener('pointerdown', mira, { passive: true });
  apagar = () => { cancelAnimationFrame(vuelta); clearTimeout(espera); removeEventListener('pointerdown', mira); };
  function paso(t) {
    vuelta = 0; if (!c.isConnected) return apagar(); const apaga = 1 - suave((t - toque - 26000) / 2500); if (apaga <= 0) { x.clearRect(0, 0, c.width, c.height); return; }
    espera = setTimeout(() => { espera = 0; vuelta = requestAnimationFrame(paso); }, 22); // con treinta imágenes por segundo basta, y el móvil trabaja la mitad
    const seg = (t - nace) / 1000, entra = suave((seg - 0.9) / 1.6) * apaga * Math.min(1.2, k), marcha = !!cont.dataset.marcha;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(d, 0, 0, d, 0, ALTO * d); x.globalCompositeOperation = 'lighter';
    for (const h of marcha ? l.concat(deHoy) : l) { const n = h.q.z.length, ciclo = n + (h.hoy ? 6 : 46), i = ((seg - h.en) * h.v) % ciclo; if (seg < h.en) continue; for (let j = 0; j < 9; j++) { const u = i - j * 0.8, e = Math.floor(u); if (e < 0 || e >= n - 1) continue; const a = h.q.z[e], b = h.q.z[e + 1], w = u - e, orilla = Math.min(1, u / 5, (n - u) / 8); pon(mix(a[0], b[0], w), mix(a[1], b[1], w), a[2], 15 - j * 1.1, entra * orilla * (h.hoy ? Math.max(0.6, a[3]) : a[3]) * (1 - j / 9) ** 1.6 * 0.8); } }
    for (const b of bichos) { const y = ((b.y - seg * 0.006 * b.v) % 1 + 1) % 1, py = mix(-ALTO * 0.5, A.yT + 8, y), px = W * (0.06 + 0.88 * b.x) + Math.sin(seg * 0.35 * b.v + b.f) * 16; pon(px, py, mix(0.98, 0.66, y), 5 + b.v * 2.4, entra * (0.25 + 0.3 * Math.sin(seg * 1.3 * b.v + b.f)) * Math.sin(Math.PI * y)); }
    x.globalAlpha = 1;
  }
  vuelta = requestAnimationFrame(paso);
}

// ---------- en la pantalla ----------
let guardada = null, enCurso = null, porBrotar = false;
/** De lo que llega del otro hilo a un lienzo de la página. */
function enLienzo({ c, clase, y0, alto, op }, W) { const v = document.createElement('canvas'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0); if (c.close) c.close(); v.className = 'pl-c ' + clase; v.style.cssText = `top:${y0}px;width:${W}px;height:${alto}px;opacity:${op}`; return v; }
/**
 * Pone la planta dentro de `cont` y promete avisar cuando esté. Solo vuelve a pintar si cambia algo; al volver a la pantalla reutiliza la que ya había.
 * Si cambia un día (has terminado una tarea, un entreno…), la nueva aparece encima poco a poco.
 * `marcha` dice qué hay en marcha ('hojas', 'tronco' o nada).
 */
export function montar(cont, datos, { brota = false, marcha = '' } = {}) {
  const { st, ...resto } = datos, quieta = matchMedia('(prefers-reduced-motion:reduce)').matches, savia = st.neon !== false && !quieta, aire = st.bg !== false && !quieta;
  const pedido = { ...resto, colores: ['hojas', 'tronco', 'raices'].map((p) => colorDe(p, st)), level: st.level, d: Math.min(2.6, Math.max(1.5, window.devicePixelRatio || 1)) }, firma = JSON.stringify(pedido), puesta = firma + savia + aire;
  if (brota) porBrotar = true; if (cont.dataset.marcha !== marcha) cont.dataset.marcha = marcha; if (cont.puesta === puesta) return cont.lista; cont.puesta = puesta;
  const pon = (mismas) => {
    if (cont.puesta !== puesta || !cont.isConnected) return; const habia = [...cont.querySelectorAll('.pl')], n = document.createElement('div'), entra = habia.length && !mismas ? 'relevo' : !habia.length && porBrotar ? 'brota' : ''; porBrotar = false;
    n.className = 'pl ' + entra; n.style.setProperty('--pie', guardada.A.y0 + ALTO + 'px'); n.append(...guardada.capas); cont.append(n); const fin = () => { n.classList.remove('brota', 'relevo'); habia.forEach((q) => q.remove()); }; if (entra) setTimeout(fin, entra === 'brota' ? 1600 : 900); else fin(); // con reloj y no con «animationend», que no llega si el móvil tiene las animaciones quitadas
    if (savia || aire) { const v = document.createElement('canvas'); v.className = 'pl-c viva'; v.style.cssText = `top:${-ALTO}px;width:${datos.W}px;height:${guardada.A.H + ALTO}px`; n.append(v); animar(v, cont, guardada, { savia, aire }); } else apagar();
  };
  if (guardada && guardada.firma === firma) { pon(true); return (cont.lista = Promise.resolve()); }
  if (!enCurso || enCurso.firma !== firma) {
    const este = (enCurso = { firma }); este.lista = pide(pedido).then((r) => {
      if (enCurso !== este) return; enCurso = null; const g = (guardada = { ...r, firma, capas: r.capas.map((q) => enLienzo(q, datos.W)) });
      // si el móvil le quita la memoria gráfica a la app mientras no se ve, los lienzos vuelven en blanco: se pinta otra vez
      for (const c of g.capas) c.addEventListener('contextrestored', () => { if (guardada !== g) return; guardada = null; const q = c.isConnected && c.parentNode.parentNode; if (q) { q.puesta = ''; montar(q, datos, { marcha: q.dataset.marcha }); } });
    });
  }
  return (cont.lista = enCurso.lista.then(() => { if (guardada && guardada.firma === firma) pon(false); }));
}
