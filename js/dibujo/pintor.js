// Pinta la planta. Siete hilos, uno por día: cada uno sube desde su raíz, da una vuelta al tronco y acaba en su rama,
// así que un día en el que meditas, entrenas y te concentras enciende el hilo entero.
// Aquí no se toca la página: trabaja en otro hilo (obrero.js) para que la app siga respondiendo mientras se dibuja.
import { crecer, SITIO, ALTO, azar } from './arbol.js';
import { aOklch, aRgb, tope, rampa, suave } from './color.js';
import { follaje, lienzo, TONOS } from './follaje.js';

const BAJO = 34; // margen por abajo, para que la luz se apague dentro del dibujo
const COPA0 = 0.56, RAIZ0 = 0.43; // en qué punto del degradado empiezan las ramas y las raíces; entre los dos, el tronco
const mix = (a, b, t) => a + (b - a) * t;

// ---------- color ----------
/** Un solo degradado para toda la planta: 0 es la punta de las raíces, la mitad el tronco y 1 la punta de las hojas. */
function paleta(colores) {
  const [h, t, r] = colores.map(aOklch), N = 360;
  const R = rampa([[0, [r[0] + 0.03, r[1] * 0.95, r[2] - 8]], [0.2, r], [0.45, t], [0.55, t], [0.82, h], [1, [Math.min(0.9, h[0] + 0.05), h[1], h[2] + 3]]], N), hechos = new Map(), topes = new Float32Array(N * 65).fill(-1);
  // los topes de viveza se calculan una vez por tono y claridad: el tronco los pide miles de veces
  const techo = (i, L) => { const z = Math.min(63.99, Math.max(0, L * 64)), j = Math.floor(z), v = (k) => { const p = i * 65 + k; if (topes[p] < 0) topes[p] = tope(k / 64, R[i][2]); return topes[p]; }; return mix(v(j), v(j + 1), z - j); };
  const punto = (g) => Math.min(N - 1, Math.max(0, Math.round(g * (N - 1))));
  /** Color en el punto g, con la claridad L y la viveza kC que se pidan. */
  const tinta = (g, L, kC = 1, alfa = 1) => {
    const i = punto(g), k = i * 1e6 + Math.round(L * 100) * 1000 + Math.round(kC * 50); let c = hechos.get(k);
    if (!c) { c = aRgb([L, R[i][1] * kC, R[i][2]], techo(i, L)).join(','); hechos.set(k, c); } return alfa >= 1 ? `rgb(${c})` : `rgba(${c},${Math.round(alfa * 1000) / 1000})`;
  };
  /** Los colores de una hoja, de oscuro a claro: la sombra tira a azul y la luz a amarillo, como en una hoja de verdad. */
  const tablas = new Map(); tinta.tabla = (g, i) => { const p = punto(Math.round(g * 60) / 60), q = Math.round(i * 5) / 5, k = p * 10 + q * 5; let t = tablas.get(k); if (!t) { t = new Float32Array(3 * (TONOS + 2)); for (let j = 0; j <= TONOS + 1; j++) { const L = Math.min(1, j / TONOS), v = (0.47 - L) * 56, verde = suave((p / (N - 1) - 0.73) / 0.07); t.set(aRgb([L, R[p][1] * mix(0.7, 1.18, q), R[p][2] + Math.min(18, Math.max(-24 * verde, v))]), j * 3); } tablas.set(k, t); } return t; };
  tinta.rgb = (g, L, kC) => { const i = punto(g), c = R[i]; return aRgb([L, c[1] * kC, c[2]], techo(i, L)); }; return tinta;
}

// ---------- lienzos y luz ----------
/** Una capa del dibujo. La luz (g) es una sola para todas y va aparte, a un cuarto de tamaño: con una por capa, el tono saltaría donde se cruzan. */
function capa(clase, W, y0, y1, d, g) {
  const c = lienzo(W * d, (y1 - y0) * d), x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, -y0 * d); x.lineCap = x.lineJoin = 'round'; return { c, x, g, y0, clase, alto: y1 - y0 };
}
/**
 * El resplandor: la luz se encoge varias veces y se vuelve a ampliar sumándose. Sale una sola mancha suave, sin escalones, que va detrás de todo.
 * Devuelve con qué bañar cada capa: un poco de esa luz se suma a lo dibujado, y solo a eso.
 */
function florece(e, d, k) {
  const n = [e]; for (let i = 0; i < 4; i++) { const a = n[i], b = lienzo(a.width / 2, a.height / 2), q = b.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, b.width, b.height); n.push(b); }
  for (let i = n.length - 1; i > 0; i--) { const q = n[i - 1].getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'lighter'; q.globalAlpha = 0.72; q.imageSmoothingQuality = 'high'; q.drawImage(n[i], 0, 0, n[i - 1].width, n[i - 1].height); }
  return (c, y0) => {
    const t = lienzo(c.width / 2, c.height / 2), q = t.getContext('2d'), x = c.getContext('2d'); q.drawImage(e, 0, (-(y0 + ALTO) * d) / 2, c.width / 2, e.height * 2); q.globalCompositeOperation = 'destination-in'; q.drawImage(c, 0, 0, t.width, t.height);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, 0.12 * k); x.drawImage(t, 0, 0, c.width, c.height); x.restore();
  };
}
/** Grano casi invisible: en una pantalla de 8 bits, un degradado tan oscuro haría franjas. */
function grano(x, c) {
  const t = lienzo(128, 128), q = t.getContext('2d'), m = q.createImageData(128, 128), r = azar(7); for (let i = 0; i < m.data.length; i += 4) { m.data[i] = m.data[i + 1] = m.data[i + 2] = r() < 0.5 ? 255 : 0; m.data[i + 3] = r() * 22; }
  q.putImageData(m, 0, 0); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(0, 0, c.width, c.height); x.restore();
}
/** Borra poco a poco una franja: del todo en `ya` y nada en `yb`. Así una capa se funde con la de debajo y no se ve la junta. */
function funde(q, A, ya, yb) { q.save(); q.globalCompositeOperation = 'destination-out'; const l = q.createLinearGradient(0, ya, 0, yb); for (let i = 0; i <= 6; i++) l.addColorStop(i / 6, `rgba(0,0,0,${(1 - suave(i / 6)).toFixed(3)})`); q.fillStyle = l; const h = 60 * Math.sign(ya - yb); q.fillRect(A.cx - 60, Math.min(yb, ya + h), 120, Math.abs(ya + h - yb)); q.restore(); }

// ---------- madera ----------
/** Una raya de un tramo. `lado` la corre hacia la luz (arriba a la izquierda) en partes de su grosor, siempre de través: a lo largo saldría a puntos. */
function raya(q, t, ancho, lado = 0, alarga = 0) {
  const X = t.bx - t.ax, Y = t.by - t.ay, L = Math.hypot(X, Y) || 1, ux = X / L, uy = Y / L, m = lado ? t.r * lado * (0.81 * uy - 0.59 * ux) : 0, dx = -uy * m, dy = ux * m, ex = ux * alarga, ey = uy * alarga;
  q.lineWidth = ancho; q.beginPath(); q.moveTo(t.ax + dx - ex, t.ay + dy - ey); q.lineTo(t.bx + dx + ex, t.by + dy + ey); q.stroke();
}
// Cada tramo lleva: ax,ay,bx,by · r grosor · l distancia al tronco · g punto del degradado · i encendido 0-1 · s luz que recibe por su sitio
const cuerpo = (t, tinta, dL, kC = 1) => tinta(t.g, Math.max(0.1, (mix(t.r > 1.2 ? 0.37 : 0.43, 0.6, t.i) + dL) * t.s), mix(0.46, 0.98, t.i) * kC);
const borde = (t, tinta) => tinta(t.g, 0.15 + 0.05 * t.i, 0.5), savia = (t, tinta) => tinta(t.g, mix(mix(0.46, 0.7, t.i), 0.9, t.i) * t.s, mix(0.8, 0.6, t.i));
/** Las pasadas de la madera, de abajo arriba: [a quién, color, ancho, hacia la luz]. Todo opaco, para que no se noten las uniones. */
const PASADAS = [
  [() => true, (t, k) => cuerpo(t, k, t.r > 1.1 ? -0.1 : 0), (t) => t.r * 2, () => 0],
  [(t) => t.r > 2.4, (t, k) => cuerpo(t, k, -0.055), (t) => t.r * 1.78, () => 0.1],
  [(t) => t.r > 1.1, (t, k) => cuerpo(t, k, 0), (t) => t.r * 1.5, () => 0.22],
  [(t) => t.r > 2.4, (t, k) => cuerpo(t, k, 0.035, 0.98), (t) => t.r * 1.16, () => 0.34],
  [(t) => t.r > 1.4, (t, k) => cuerpo(t, k, 0.07, 0.95), (t) => t.r * 0.8, () => 0.44],
  [(t) => t.r > 2.4, (t, k) => cuerpo(t, k, 0.095, 0.92), (t) => t.r * 0.42, () => 0.52],
  [(t) => t.i > 0.05 && t.r > 2.4, (t, k) => savia({ ...t, i: t.i * 0.82 }, k), (t) => t.r * 0.62 * Math.min(1, 0.4 + t.i), () => 0.12],
  [(t) => t.i > 0.05, savia, (t) => Math.max(0.6, t.r * (t.r > 2.4 ? 0.34 : 0.42)) * Math.min(1, 0.4 + t.i), (t) => (t.r > 1.4 ? 0.12 : 0)],
];
/** Ramas y raíces con volumen. Las que salen del tronco empiezan sin redondear: el redondel se vería como un tapón. */
function madera({ x, g }, tramos, tinta, conLuz = true, filo = 1) {
  x.lineCap = 'butt'; for (const t of tramos) { x.strokeStyle = borde(t, tinta); raya(x, t, t.r * 2 + Math.min(1.9, 0.7 + t.r * 0.4) * filo * suave((t.l + 13) / 13), 0, 0.4); }
  for (const [vale, color, ancho, lado] of PASADAS) for (const t of tramos) { if (!vale(t)) continue; const recto = t.b && t.l < 118; x.lineCap = recto ? 'butt' : 'round'; x.strokeStyle = color(t, tinta); raya(x, t, ancho(t), lado(t), recto ? 1 : 0); }
  if (conLuz) for (const t of tramos) if (t.i > 0.05 && t.l >= 0) luce(g, t, tinta);
}
function luce(g, t, tinta) { g.strokeStyle = tinta(t.g, 0.68, 1.05, t.i * Math.min(0.85, 0.35 + t.r * 0.13) * t.s); g.lineCap = 'round'; raya(g, t, t.r * 1.8 + 1); }

/** Cuánta luz lleva el hilo de un día a una altura del tronco: de su raíz a su rama, sin saltos. */
const encendido = (vida, d, y, A) => { const t = (y - A.y0) / (A.y1 - A.y0), [h, m, r] = [vida.hojas[d], vida.tronco[d], vida.raices[d]].map((v) => v / 3); return mix(mix(h, m, suave(t / 0.34 + 0.32)), r, suave((t - 0.7) / 0.46)); };
/** Luz que da en cada cara del tronco: llega de arriba a la izquierda. */
const cara = (A, p) => { const n = (p.x - A.eje(p.y)) / (A.medio(p.y) || 1); return 0.64 + 0.42 * Math.min(1, Math.max(0, 0.82 * p.z - 0.5 * n)); };

/**
 * El tronco, punto a punto: siete tubos que giran alrededor de un eje, como en un ficus trenzado. En cada punto se ve el que queda más cerca,
 * y la luz, la sombra entre hilos y la savia salen de esa forma: por eso no hay juntas ni escalones.
 */
function tronco({ g: brillo }, A, tinta, vida, d) {
  const { cx, y0, y1, medio, grueso, hilo, s } = A, y = Math.floor(y0 - 4), alto = Math.ceil(y1 + 4) - y, an = Math.ceil(33 * s), c = lienzo(an * 2 * d, alto * d), q = c.getContext('2d'), im = q.createImageData(c.width, c.height), P = im.data, N = c.width;
  const lx = -0.46, ly = -0.42, lz = 0.78, onda = (v) => Math.sin(v) * 0.6 + Math.sin(v * 2.3 + 1.7) * 0.4; // de dónde viene la luz, y lo que se ondulan las vetas
  for (let j = 0; j < c.height; j++) {
    const py = y + (j + 0.5) / d, r = grueso(py), m = medio(py), g = mix(COPA0, RAIZ0, A.por(py)), l = [];
    for (let k = 0; k < 7; k++) { const a = hilo(SITIO[k], py), b = hilo(SITIO[k], py + 0.5), v = (b.x - a.x) * 2, cs = 1 / Math.hypot(1, v); if (a.z > -0.7) l.push({ k, x: a.x, z: a.z * m, cs, sn: v * cs, i: encendido(vida, k, py, A), s: cara(A, a) }); }
    const izq = Math.min(...l.map((t) => t.x)), der = Math.max(...l.map((t) => t.x));
    for (let i = 0; i < N; i++) {
      const px = cx - an + (i + 0.5) / d; let z1 = -1e9, z2 = -1e9, u = null, n = 0; for (const t of l) { const v = ((px - t.x) * t.cs) / r; if (v <= -1 || v >= 1) continue; const z = t.z + r * Math.sqrt(1 - v * v); if (z > z1) { z2 = z1; z1 = z; u = t; n = v; } else if (z > z2) z2 = z; }
      const o = (j * N + i) * 4; if (!u) { if (px > izq && px < der) { P[o] = 13; P[o + 1] = 8; P[o + 2] = 8; P[o + 3] = 255; } continue; } const nz = Math.sqrt(1 - n * n), solo = z2 < -1e8; let hueco = (solo ? 1 : suave((z1 - z2) / (r * 0.75))) * suave((1 - Math.abs(n)) / 0.2); // la rendija entre dos hilos queda en sombra
      for (const t of l) if (t.z > u.z) { const e = Math.abs(((px - t.x) * t.cs) / r) - 1; if (e > 0 && e < 0.55) hueco *= 1 - 0.65 * (1 - suave(e / 0.55)) * suave((t.z - u.z) / (m * 0.5)); } // y el de delante da sombra al de detrás
      const luz = Math.max(0, n * (u.cs * lx - u.sn * ly) + nz * lz), veta = onda((n * 9 + onda(py * 0.05 + u.k * 2) * 1.6) + u.k * 5) * 0.014 * nz * (1 - 0.6 * u.i), nucleo = Math.exp(-(((n + 0.11) / 0.2) ** 2)) * Math.min(1, u.i * 1.25), halo = Math.exp(-((n / 0.55) ** 2)) * u.i * 0.05;
      let L = (mix(0.37, 0.6, u.i) + mix(-0.17, 0.11, luz) + veta + halo) * u.s, C = mix(0.46, 0.98, u.i); L = mix(L, mix(mix(0.46, 0.7, u.i), 0.9, u.i) * Math.min(1, u.s + 0.06), nucleo); C = mix(C, mix(0.8, 0.6, u.i), nucleo); L = Math.max(0.1, L * mix(0.3, 1, hueco));
      const v = tinta.rgb(g, L, C); P[o] = v[0]; P[o + 1] = v[1]; P[o + 2] = v[2]; P[o + 3] = solo && (px <= izq || px >= der) ? Math.min(255, (1 - Math.abs(n)) * r * d * 255) : 255;
    }
  }
  q.putImageData(im, 0, 0);
  for (let k = 0; k < 7; k++) { let u = null; for (let v = y0; v <= y1; v += 3) { const p = hilo(SITIO[k], v), i = encendido(vida, k, v, A); if (u && p.z > -0.1 && i > 0.05) luce(brillo, { ax: u.x, ay: u.y, bx: p.x, by: p.y, r: grueso(v), g: mix(COPA0, RAIZ0, A.por(v)), i, s: cara(A, p) }, tinta); u = p; } }
  /** Lo pone en su sitio, visible solo entre las alturas que se digan: [[altura, 0-1], …]. */
  return ({ x }, paradas) => { const f = lienzo(c.width, c.height), w = f.getContext('2d'), v = w.createLinearGradient(0, 0, 0, f.height); w.drawImage(c, 0, 0); for (const [h, a] of paradas) v.addColorStop(Math.min(1, Math.max(0, (h - y) / alto)), `rgba(0,0,0,${a})`); w.globalCompositeOperation = 'destination-in'; w.fillStyle = v; w.fillRect(0, 0, f.width, f.height); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(f, Math.round((cx - an) * d), Math.round((y + ALTO) * d)); x.restore(); };
}

// ---------- hojas ----------
/** El contorno de una hoja, para su resplandor: ahí no se ve el detalle. */
function silueta(q, { x, y, a, L, w, curva }) { const v = w * L * 1.06, c = curva * L; q.save(); q.translate(x, y); q.rotate(a); q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(L * 0.08, -v * 1.2, L * 0.56, -v * 0.9 + c, L, 0); q.bezierCurveTo(L * 0.56, v * 0.9 + c, L * 0.08, v * 1.2, 0, 0); q.fill(); q.restore(); }
/** El rabillo que une la hoja con su rama. */
function rabillos(x, l, tinta, s) { x.lineCap = 'round'; for (const h of l) { x.strokeStyle = tinta(h.g, mix(0.36, 0.72, h.i) * h.sol, mix(0.5, 0.9, h.i)); x.lineWidth = 1.15 * s; x.beginPath(); x.moveTo(h.tx, h.ty); x.lineTo(h.x + Math.cos(h.a) * 1.5, h.y + Math.sin(h.a) * 1.5); x.stroke(); } }

// ---------- el conjunto ----------
let esqueleto = { k: '' }; // al terminar una tarea cambia la luz, no la forma: no hace falta que vuelva a crecer
const crecida = (m) => { const k = JSON.stringify(m); if (esqueleto.k !== k) esqueleto = { k, a: crecer(m) }; return esqueleto.a; };
/**
 * Toda la planta. `colores`: el de las hojas, el tronco y las raíces · `level`: cuánto brilla · `d`: puntos por píxel · `vida`: cuánto lleva encendido cada día.
 * Devuelve las capas, por dónde sube la savia y sus colores: todo lo que hace falta para ponerla en la página desde otro hilo.
 */
export function pinta({ W, copa, filas, raiz, suelo, vida, colores, level, d }) {
  const A = crecida({ W, copa, filas, raiz, suelo }), tinta = paleta(colores), k = [0.6, 1, 1.45][level] ?? 1, act = (l) => l.filter((v) => v > 0).length / 7;
  const { H, cx, s, yT, yR, yG, y0, y1 } = A, luces = lienzo((W * d) / 4, ((H + ALTO + BAJO) * d) / 4), g = luces.getContext('2d'), base = capa('base', W, -ALTO, H + BAJO, d, g), atras = capa('atras', W, -ALTO, yT + 96, d, g), delante = capa('delante', W, -ALTO, yT + 96, d, g), aH = act(vida.hojas), aT = act(vida.tronco), aR = act(vida.raices); g.setTransform(d / 4, 0, 0, d / 4, 0, (ALTO * d) / 4); g.lineCap = g.lineJoin = 'round';
  // punto del degradado según lo lejos que se esté del tronco (dentro de él, negativo)
  const gC = (l) => (l < 0 ? mix(COPA0, RAIZ0, -l / (y1 - y0)) : COPA0 + (1 - COPA0) * Math.min(1, l / (205 * s))), gR = (l) => (l < 0 ? mix(RAIZ0, COPA0, -l / (y1 - y0)) : RAIZ0 - RAIZ0 * Math.min(1, l / (200 * s)));

  // aire: el mismo degradado, muy tenue, con forma de copa, tronco y raíces
  const m = lienzo(W / 2, (H + ALTO + BAJO) / 2), q = m.getContext('2d'), f = lienzo(W / 2, (H + ALTO + BAJO) / 2), p = f.getContext('2d'); for (const c of [q, p]) c.setTransform(0.5, 0, 0, 0.5, 0, ALTO / 2);
  const mancha = (x, y, rx, ry, v) => { p.save(); p.translate(x, y); p.scale(1, ry / rx); const l = p.createRadialGradient(0, 0, 0, 0, 0, rx); for (let i = 0; i <= 8; i++) l.addColorStop(i / 8, `rgba(255,255,255,${(v * (1 - suave(i / 8))).toFixed(4)})`); p.fillStyle = l; p.fillRect(-rx, -rx, rx * 2, rx * 2); p.restore(); };
  p.globalCompositeOperation = 'lighter'; mancha(cx, copa * 0.52, W * 0.56, copa * 0.76, (0.1 + 0.16 * aH) * k); mancha(cx, (yT + yG) / 2 + 10, 74 * s, (yG - yT) * 0.95, (0.1 + 0.14 * aT) * k); mancha(cx, yR + raiz * 0.28, W * 0.54, raiz * 1.02, (0.1 + 0.15 * aR) * k);
  const v = q.createLinearGradient(0, 0, 0, H), gDeY = (y) => (y < yT ? COPA0 + (1 - COPA0) * suave((yT - y) / copa) * 0.9 : y < yG ? mix(COPA0, RAIZ0, (y - yT) / (yG - yT)) : RAIZ0 - RAIZ0 * Math.min(1, ((y - yG) / (H - yG)) * 1.1)); for (let i = 0; i <= 40; i++) v.addColorStop(i / 40, tinta(gDeY((H * i) / 40), 0.66, 1)); q.fillStyle = v; q.fillRect(0, -ALTO, W, H + ALTO + BAJO); q.globalCompositeOperation = 'destination-in'; q.drawImage(f, 0, -ALTO, W, H + ALTO + BAJO);
  base.x.drawImage(m, 0, -ALTO, W, H + ALTO + BAJO); grano(base.x, base.c);

  // tierra: una línea que se enciende junto al tronco y se pierde a los lados
  const tierra = (x) => yG + 3.5 - 6.5 * Math.exp(-(((x - cx) / (70 * s)) ** 2)), l = base.x.createLinearGradient(0, 0, W, 0); [[0, 0], [0.18, 0.1], [0.38, 0.34], [0.5, 0.8], [0.62, 0.34], [0.82, 0.1], [1, 0]].forEach(([t, a]) => l.addColorStop(t, tinta(0.4, 0.72, 0.7, a * 0.8)));
  base.x.beginPath(); for (let x = 0; x <= W; x += 6) base.x.lineTo(x, tierra(x)); base.x.strokeStyle = l; base.x.lineWidth = 1.1; base.x.stroke();

  // qué tramos y con cuánta luz
  const dias = [6, 5, 4, 3, 2, 1, 0], zC = (dd) => A.hilo(SITIO[dd], y0).z, zR = (dd) => A.hilo(SITIO[dd], y1).z, junta = (y, z) => (dd, l) => cara(A, A.hilo(SITIO[dd], y - Math.min(0, l) * z)), jC = junta(y0, 1), jR = junta(y1, -1);
  const iR = (n) => (n.l < 0 ? encendido(vida, n.d, y1 + n.l, A) : mix(encendido(vida, n.d, y1, A), vida.raices[n.d] / 3, suave(n.l / 40)) * (n.brazo ? 1 : 0.35 + 0.65 * suave(vida.raices[n.d] / 3))), iC = (n) => (n.l < 0 ? encendido(vida, n.d, y0 - n.l, A) : mix(encendido(vida, n.d, y0, A), vida.hojas[n.d] / 3, suave(n.l / 60)) * (1 - 0.42 * suave((n.l - 50 * s) / (120 * s))) * (n.brazo ? 1 : 0.8)); // hacia las puntas, la luz pasa de la rama a las hojas
  const tramos = (nodos, dd, g, i, j, vale = () => true) => nodos.filter((n) => n.p >= 0 && n.d === dd && vale(n)).flatMap((n) => {
    const p = nodos[n.p], m = n.brazo && n.l < 120 ? 3 : 1; return Array.from({ length: m }, (_, e) => { const u = e / m, v = (e + 1) / m, l = mix(p.l, n.l, v); return { ax: mix(p.x, n.x, u), ay: mix(p.y, n.y, u), bx: mix(p.x, n.x, v), by: mix(p.y, n.y, v), r: mix(p.r, n.r, m > 1 ? v : 1), l, b: n.brazo, g: g(l), i: i(m > 1 ? { ...n, l } : n), s: n.brazo && l < 46 ? mix(j(dd, l), 1, suave((l - 4) / 42)) : 1 }; }); // en lo grueso, trozos más cortos: así el color cambia sin que se note el paso
  }).sort((a, b) => a.r - b.r);
  const raices = (dd) => madera(base, tramos(A.raices, dd, gR, iR, jR), tinta), rama = (cp, dd, vale) => madera(cp, tramos(A.copa, dd, gC, iC, jC, vale), tinta, !vale, 0.62);

  dias.filter((dd) => zR(dd) < 0).forEach(raices);
  // Las ramas van en capas que se mueven y el tronco no: donde se juntan, cada una se pinta dos veces y una se funde con la otra.
  const punta = capa('', W, y0 - 26, y0 + 8, d, g); dias.filter((dd) => zC(dd) < 0 && zC(dd) > -0.45).forEach((dd) => rama(punta, dd, (n) => n.brazo && n.l < 24)); funde(punta.x, A, y0 - 20, y0 - 2); base.x.save(); base.x.setTransform(1, 0, 0, 1, 0, 0); base.x.drawImage(punta.c, 0, Math.round((y0 - 26 + ALTO) * d)); base.x.restore();
  // El tronco se pone dos veces: debajo de lo que sale por delante y encima de su arranque. Así cada rama y cada raíz nacen de su hilo sin costura.
  const pon = tronco(base, A, tinta, vida, d); pon(base, [[y0 - 3, 0], [y0 + 6, 1], [y1 - 6, 1], [y1 + 3, 0]]);
  dias.filter((dd) => zC(dd) >= 0).forEach((dd) => rama(base, dd, (n) => n.brazo && n.l < 24)); dias.filter((dd) => zR(dd) >= 0).forEach(raices); pon(base, [[y0 + 6, 0], [y0 + 19, 1], [y1 - 19, 1], [y1 - 6, 0]]);
  A.raices.forEach((n) => { if (n.h || n.brazo) return; const v = vida.raices[n.d] / 3; if (v < 0.1 || (n.l * 7.3) % 1 > 0.08 + v * 0.22) return; base.x.fillStyle = tinta(gR(n.l), 0.88, 0.8); base.x.beginPath(); base.x.arc(n.x, n.y, 0.85 * s, 0, 7); base.x.fill(); base.g.fillStyle = tinta(gR(n.l), 0.72, 1.1, 0.7); base.g.beginPath(); base.g.arc(n.x, n.y, 2.2 * s, 0, 7); base.g.fill(); });

  // Qué hojas se encienden: las de la punta primero, y las del límite a medias. Las de atrás reciben menos luz, y eso da la profundidad.
  const hojas = dias.flatMap((dd) => {
    const l = A.hojas.filter((h) => h.d === dd).sort((a, b) => b.l - a.l), hasta = [0, 0.42, 0.74, 1.15][vida.hojas[dd]];
    return l.map((h, n) => { const i = (hasta ? suave((hasta - n / l.length) * 4 + 0.3) : 0) * [0.4, 0.8, 1][h.plano], g = Math.min(1, Math.max(mix(0.79, 0.765, i), gC(h.l)) + (h.v - 0.4) * 0.04); return { ...h, i, g, sol: h.sol * [0.64, 0.86, 1][h.plano], tabla: tinta.tabla(g, i) }; });
  });
  /** Pone un plano de hojas sobre lo que ya hay: el rabillo, la sombra que dejan debajo y ellas. Las del fondo van a media resolución: así salen desenfocadas. */
  const hojea = ({ x }, n, luego) => {
    const l = hojas.filter((h) => h.plano === n).sort((a, b) => b.z - a.z), f = follaje(l, { W, d: n ? d : d / 2, s, fino: n > 0 }); if (n) rabillos(x, l, tinta, s); if (luego) luego(f.c, f.y0);
    const y = Math.round((f.y0 + ALTO) * d), K = n ? 1 : 2; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingQuality = 'high'; if (n) { x.globalCompositeOperation = 'source-atop'; x.drawImage(f.sombra, 0, y, f.sombra.width * 2, f.sombra.height * 2); x.globalCompositeOperation = 'source-over'; } x.drawImage(f.c, 0, y, f.c.width * K, f.c.height * K); x.restore();
  };
  hojea(atras, 0); dias.filter((dd) => zC(dd) < 0).forEach((dd) => rama(atras, dd)); hojea(atras, 1); dias.filter((dd) => zC(dd) >= 0).forEach((dd) => rama(delante, dd));
  for (const h of hojas) if (h.i > 0.03) { g.fillStyle = tinta(h.g, 0.68, 1.05, h.i * [0.35, 0.45, 0.6][h.plano]); silueta(g, h); }
  const bana = florece(luces, d, k); for (const { c, y0: y } of [atras, base, delante]) bana(c, y); funde(delante.x, A, y0 + 8, y0 - 18); hojea(delante, 2, bana);

  // por dónde sube la savia de cada día
  const caminos = dias.reverse().map((dd) => {
    const sube = (l) => { let n = l.findIndex((q) => q.p < 0 && q.d === dd); const o = []; while (n >= 0) { if (l[n].l >= 0) o.push(l[n]); n = l[n].guia; } return o; }, z = []; for (const n of sube(A.raices).reverse()) z.push([n.x, n.y, gR(n.l), 0.25 + 0.75 * iR(n)]);
    for (let y = y1; y > y0; y -= 4) { const h = A.hilo(SITIO[dd], y); z.push([h.x, y, mix(COPA0, RAIZ0, A.por(y)), (0.25 + 0.75 * encendido(vida, dd, y, A)) * suave((h.z + 0.1) / 0.4)]); } for (const n of sube(A.copa)) z.push([n.x, n.y, gC(n.l), 0.25 + 0.75 * iC(n)]); return { z, vivo: vida.hojas[dd] + vida.tronco[dd] + vida.raices[dd] > 0 };
  });
  const capas = [{ c: luces, clase: 'luces', y0: -ALTO, alto: H + ALTO + BAJO, op: Math.min(1, 0.7 * k) }, atras, base, delante].map(({ c, clase, y0, alto, op = 1 }) => ({ c, clase, y0, alto, op }));
  return { capas, caminos, bolas: Array.from({ length: 24 }, (_, i) => [[0.97, 0.3, 1], [0.86, 0.8, 0.75], [0.7, 1, 0.2], [0.7, 1, 0]].map((v) => tinta(i / 23, ...v))), A: { W, H, yT, y0 }, k };
}
