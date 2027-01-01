// Los objetos de cada parte, hechos en el mismo taller que la planta: la corona de hojas de Avance, el corte de tronco de Cuerpo y la piedra y el libro de Mente.
// Cada uno sale dos veces, apagado y encendido; la página enseña del encendido solo lo que toque.
import { azar } from './arbol.js';
import { suave } from './color.js';
import { taller, ruido } from './taller.js';
import { materia } from './materia.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Hace el mismo dibujo con cada luz que se pida. `pinta(T, K, luz)` lo pone en el taller. */
function copias(W, H, d, estilo, colores, luces, pinta) {
  const capas = luces.map((luz) => { const mat = materia(estilo, colores, d), T = taller({ W, alto: H, d, mat }); pinta(T, null, luz); T.boceto(); const K = T.capa('', 0, H); pinta(T, K, luz); return T.revela(K).c; }); return { capas, W, H };
}

/** La corona: dos ramas finas trenzadas en círculo y las hojas que salen de ellas, siempre hacia donde corre el reloj. */
export function corona({ W, d, estilo, colores, hoy = 3 }) {
  const r = azar(77), c = W / 2, R = W * 0.37, s = W / 320, ramas = [], hojas = [], P = 96, radio = (a, k) => R + s * (2.6 * Math.sin(a * 5 + k * Math.PI) + 1.3 * Math.sin(a * 3 + 1 + k)), xy = (a, q) => [c + q * Math.sin(a), c - q * Math.cos(a)];
  for (const k of [0, 1]) for (let i = 0; i < P; i++) { const a = (i / P) * TAU, b = ((i + 1) / P) * TAU, [ax, ay] = xy(a, radio(a, k)), [bx, by] = xy(b, radio(b, k)), z = (t) => 3 * Math.cos(t * 5 + k * Math.PI); ramas.push({ ax, ay, az: z(a), bx, by, bz: z(b), ra: 1.5 * s, rb: 1.5 * s, la: a * R, lb: b * R, k, g: 0.72, i: 0 }); }
  const n = 52; for (let i = 0; i < n; i++) for (const lado of i % 3 ? [i % 2 ? 1 : -1] : [1, -1]) {
    const a = ((i + r() * 0.6) / n) * TAU, q = radio(a, i % 2), [x, y] = xy(a, q), dir = a + lado * (0.5 + r() * 0.5), L = s * (21 + r() * 11) * (lado > 0 ? 1 : 0.86), g = dir + (lado > 0 ? -0.06 : 0.1); // el ángulo de la tangente, en el sentido del reloj
    hojas.push({ x: x + Math.cos(g) * 2.4 * s, y: y + Math.sin(g) * 2.4 * s, tx: x, ty: y, a: g, L, w: 0.235 + r() * 0.05, curva: (r() - 0.5) * 0.22, dobla: 0.3 + r() * 0.2, giro: (r() - 0.5) * 1.3, cae: (r() - 0.35) * 0.7, v: r(), z: r(), g: 0.96, alt: 2 + r() * 8 - (i % 2) * 5 });
  }
  for (let i = 0; i < 44; i++) { const a = ((i + r()) / 44) * TAU, lado = r() < 0.5 ? 1 : -1, [x, y] = xy(a, R + lado * 3 * s), g = a + lado * (0.8 + r() * 0.5); hojas.push({ x, y, tx: x, ty: y, a: g, L: s * (18 + r() * 9), w: 0.25, curva: (r() - 0.5) * 0.2, dobla: 0.34, giro: (r() - 0.5), cae: 0.1, v: r(), z: 0, g: 0.93, alt: -9 - r() * 4, tras: true }); }
  hojas.sort((a, b) => b.alt - a.alt); const del = hojas.filter((h) => !h.tras), tras = hojas.filter((h) => h.tras);
  return copias(W, W, d, estilo, colores, [0, 1], (T, K, luz) => { const pon = (l) => T.hojas(K, l.map((h) => ({ ...h, i: luz * (h.tras ? 0.8 : 1) }))); pon(del); T.tubos(K, ramas.map((t) => ({ ...t, i: luz * 0.55 }))); pon(tras); });
}

/** Ángulos en los que sobresale un tronco: unas pocas ondas suaves. Con ruido saldría a esquinas. */
const bulto = (t) => 0.019 * Math.sin(2 * t + 1) + 0.013 * Math.sin(3 * t + 2.3) + 0.007 * Math.sin(5 * t + 0.6) + 0.004 * Math.sin(9 * t + 4);
/**
 * El corte de un tronco: cada anillo es una semana, de dentro afuera, y el último es esta. `anchos` dice lo que creció cada una (0-1) y `luz`, cuánto se enciende.
 * Es una pieza maciza: la corteza sobresale, los anillos son surcos y las grietas van del centro a la orilla.
 */
export function rodaja({ W, d, estilo, colores, anchos, luz }) {
  const r = azar(91), c = W / 2, R = W * 0.47, n = anchos.length, s = W / 300, fino = estilo === 'acero' ? 0.1 : 1, veta = ruido(90, 90, r), radio = ruido(300, 5, r), placa = ruido(64, 3, r), placa2 = ruido(150, 9, r), total = anchos.reduce((a, b) => a + 0.45 + b, 0), bordes = [0.055], ox = -0.085 * R, oy = 0.06 * R, ondea = (t, p) => (0.0075 * Math.sin(3 * t + p * 5) + 0.005 * Math.sin(5 * t - p * 9 + 1.7) + 0.0032 * Math.sin(11 * t + p * 14) + 0.002 * Math.sin(23 * t - p * 21)) * Math.min(1, p * 2.6) * (1 - suave((p - 0.8) / 0.11)); for (const v of anchos) bordes.push(bordes[bordes.length - 1] + ((0.45 + v) / total) * 0.855);
  const grietas = [0.7, 2.1, 3.35, 4.6, 5.7].map((a) => ({ a: a + r() * 0.5, de: 0.1 + r() * 0.35, a1: 0.5 + r() * 0.42, w: 0.7 + r() * 0.9, f: r() * 9 })), dato = { borde: 0, q: 0, i: 0, h: 0, corteza: 0, grieta: 0, an: 0, placa: 0 };
  const forma = (x, y) => {
    const X = x - c, Y = y - c, t = Math.atan2(X, -Y), v = t / TAU + 0.5, hip = Math.hypot(X, Y), contorno = R * (0.965 + bulto(t)) + (placa(v, 0.3) - 0.5) * 3.4 * s, q = hip / contorno; dato.borde = contorno - hip; if (dato.borde < -0.8) return null;
    const lx = X - ox * (1 - q), ly = Y - oy * (1 - q), tl = Math.atan2(lx, -ly), p0 = Math.hypot(lx, ly) / (R * (0.965 + bulto(tl) * Math.min(1, q * 1.15))), p = p0 + ondea(tl, p0); dato.q = p; dato.an = v; dato.corteza = suave((p - 0.918) / 0.014);
    let k = 0; while (k < n - 1 && p > bordes[k + 1]) k++; dato.h = k; const ini = bordes[k], fin = bordes[k + 1], e = (dato.i = sat((p - ini) / (fin - ini))), lejos = (fin - p) * R; // el final de cada año es madera más dura y oscura: un resalte fino
    let z = (-1.15 * s * Math.exp(-((lejos / (0.85 * s)) ** 2)) + (radio(v, p) - 0.5) * 0.42 * s * fino * Math.min(1, p * 2)) * (1 - dato.corteza) + (veta(x / W, y / W) - 0.5) * 0.4 * s * fino;
    dato.grieta = 0; for (const g of grietas) { if (p < g.de - 0.05 || p > g.a1 + 0.1) continue; const m = Math.abs(((t - g.a + 0.045 * Math.sin(p * 9 + g.f) + Math.PI * 7) % TAU) - Math.PI) * hip, w = g.w * s * suave((p - g.de) / 0.12) * (1 - suave((p - g.a1) / 0.1)) * 1.3 + 0.01; if (m < w * 2.5) dato.grieta = Math.max(dato.grieta, Math.exp(-((m / w) ** 2)) * sat(w * 2)); } z -= dato.grieta * 2.4 * s;
    if (dato.corteza) { const a = Math.abs(2 * placa(v, p * 3) - 1), b = Math.abs(2 * placa2(v, p * 4) - 1); dato.placa = suave(a / 0.4) * 0.7 + suave(b / 0.5) * 0.3; z += dato.corteza * (2.6 + dato.placa * 4.4 * (fino < 1 ? 0.5 : 1)) * s - suave((p - 0.965) / 0.05) * 5 * s; } return z;
  };
  const memoria = {}; return copias(W, W, d, estilo, colores, [0, 1], (T, K, enc) => T.solido(K, [0, 0, W, W], forma, dato, (nx, ny, nz, previo) => T.mat.disco(nx, ny, nz, previo, dato, enc * (luz[dato.h] || 0), s), memoria));
}

/** Las grietas de la piedra: siete, una por día, que salen de un golpe. Devuelve, en una cuadrícula, lo cerca que queda cada punto de alguna y de cuál. */
function grietas(W, H, e, [gx, gy], r, s) {
  const an = Math.ceil(W * e), al = Math.ceil(H * e), D = new Float32Array(an * al).fill(99), Q = new Uint8Array(an * al), lineas = [];
  const corre = (x, y, a, largo, w, k, hijas) => { const n = Math.round(largo / (6 * s)); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.85; const bx = x + Math.cos(a) * 6 * s, by = y + Math.sin(a) * 6 * s, wa = w * (1 - (i / n) * 0.75); lineas.push([x, y, bx, by, wa, k]); if (hijas && i > 2 && r() < 0.16) corre(x, y, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.5), largo * 0.32, wa * 0.62, k, 0); x = bx; y = by; } };
  for (let k = 0; k < 7; k++) { const a = -1.3 + (k * TAU) / 7 + (r() - 0.5) * 0.4; corre(gx + Math.cos(a) * 3 * s, gy + Math.sin(a) * 3 * s, a, W * (0.3 + r() * 0.2), (1.15 + r() * 0.5) * s, k, 1); }
  for (const [ax, ay, bx, by, w, k] of lineas) { const X = bx - ax, Y = by - ay, L2 = X * X + Y * Y, m = w * 5; for (let j = Math.max(0, Math.floor((Math.min(ay, by) - m) * e)); j < Math.min(al, (Math.max(ay, by) + m) * e); j++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - m) * e)); i < Math.min(an, (Math.max(ax, bx) + m) * e); i++) { const px = (i + 0.5) / e - ax, py = (j + 0.5) / e - ay, t = sat((px * X + py * Y) / L2), q = Math.hypot(px - X * t, py - Y * t) / w; if (q < D[j * an + i]) { D[j * an + i] = q; Q[j * an + i] = k; } } }
  return (x, y) => { const i = (x * e) | 0, j = (y * e) | 0; return i < 0 || j < 0 || i >= an || j >= al ? null : [D[j * an + i], Q[j * an + i]]; };
}
/**
 * La piedra de llevar en el bolsillo, con la huella del pulgar. Está rota y arreglada, como la cerámica que se pega con oro: cada grieta es un día de los últimos siete
 * y se llena de luz si ese día hubo calma. `luz` va de hoy hacia atrás.
 */
export function piedra({ W, H, d, estilo, colores, luz }) {
  const r = azar(58), cx = W / 2, cy = H / 2, A = W * 0.455, B = H * 0.44, s = W / 260, fino = estilo === 'noche' ? 1 : 0.08, grano = ruido(90, 64, r), mota = ruido(170, 120, r), onda = ruido(4, 3, r), surco = grietas(W, H, d * 1.5, [cx + A * 0.3, cy - B * 0.34], r, s), dato = { borde: 0, veta: 0, k: 0, mota: 0, hueco: 0, curva: 0 };
  const forma = (x, y) => {
    const X = x - cx, Y = y - cy + X * 0.07, a = Math.atan2(Y, X), m = 1 + 0.03 * Math.sin(a * 2 + 0.9) + 0.018 * Math.sin(a * 3 + 2), u = X / (A * m), v = Y / (B * m), q = (Math.abs(u) ** 2.2 + Math.abs(v) ** 2.2) ** (1 / 2.2); dato.borde = (1 - q) * B * 1.05; if (q >= 1) return null;
    const hueco = (dato.hueco = Math.exp(-(Math.hypot((X + A * 0.16) / (A * 0.46), (Y - B * 0.08) / (B * 0.52)) ** 2.4) * 1.2)), g = surco(x, y), w = g ? g[0] : 99; dato.veta = w < 4 ? Math.exp(-w * w) : 0; dato.k = g ? g[1] : 0; dato.mota = mota(x / W, y / H); dato.curva = Y + X * X * 0.0022 / s + hueco * 9 * s;
    return B * 0.6 * Math.sqrt(1 - q * q) - hueco * B * 0.19 + (onda(x / W, y / H) - 0.5) * 2.4 * s + (grano(x / W, y / H) - 0.5) * 0.55 * s * fino - dato.veta * 1.1 * s;
  };
  const memoria = {}; return copias(W, H, d, estilo, colores, [0, 1], (T, K, enc) => T.solido(K, [0, 0, W, H], forma, dato, (nx, ny, nz, previo) => T.mat.canto(nx, ny, nz, previo, dato, enc * (luz[dato.k] || 0), s), memoria));
}

/** Un renglón escrito, en `n` casillas: 0 donde no hay nada y, donde hay letra, cuánto sube (parte entera) y cuánto baja (decimales), para que de cerca parezca letra. */
function renglon(n, r, de, a) {
  const l = new Uint8Array(n); let x = de; while (x < a - 0.025) { const fin = Math.min(a, x + 0.03 + r() * 0.1); while (x < fin) { const letra = 0.0085 + r() * 0.0065, k = r(), v = k < 0.24 ? 2 : k < 0.36 ? 3 : 1; for (let i = Math.round(x * n); i < Math.round((x + letra * 0.8) * n) && i < n; i++) l[i] = v; x += letra; } x += 0.016 + r() * 0.008; } return l;
}
/**
 * El libro abierto de la mesilla, visto desde arriba. Cada tres renglones son un día de los últimos siete (abajo, hoy) y alumbran si ese día leíste;
 * la cinta, si has leído hoy. `va` (0-1) dice por dónde vas: las hojas pasan del montón de la derecha al de la izquierda.
 */
export function libro({ W, H, d, estilo, colores, luz, va = 0.4 }) {
  const r = azar(23), s = W / 260, cx = W / 2, cy = H * 0.485, A = W * 0.462, B = H * 0.405, rc = 6 * s, Ap = A - 5.5 * s, Bp = B - 5 * s, co = Math.cos(-0.06), se = Math.sin(-0.06), fino = estilo === 'noche' ? 1 : 0.2, tela = ruido(210, 150, r), onda = ruido(5, 3, r);
  const FIN = { 4: 0.42, 10: 0.66, 15: 0.3, 20: 0.55 }, SANGRA = { 5: 1, 11: 1, 16: 1 }, letra = [0, 1].map((m) => Array.from({ length: 21 }, (_, j) => renglon(900, r, SANGRA[(j + m * 8) % 21] ? 0.06 : 0, FIN[(j + m * 8) % 21] || 0.985 + r() * 0.015)));
  const grueso = [mix(0.5, 1, va), mix(1, 0.5, va)], dato = { borde: 0, tapa: 0, tinta: 0, k: 0, canto: 0, raya: 0, cinta: 0, trama: 0, hueco: 0, f: 0 };
  const forma = (x, y) => {
    const X = (x - cx) * co + (y - cy) * se, Y = (y - cy) * co - (x - cx) * se, m = X < 0 ? 0 : 1, ax = Math.abs(X), qx = ax - A + rc, qy = Math.abs(Y) - B + rc, tapa = rc - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0);
    const t = Math.min(1, ax / Ap), sube = t ** 0.46 * (1.3 - 0.86 * t), z0 = (3.5 + 27 * grueso[m] * sube) * s, Yp = Y + z0 * 0.34, hoja = Math.min(Ap - ax, Bp + Yp, Bp - Y); // lo alto se ve un poco corrido hacia arriba, y por delante asoma el canto de las hojas
    const cX = Math.abs(X - (7.5 + 2.4 * Math.sin(Y / (30 * s))) * s), cinta = Math.min(2.9 * s - cX, Bp + Yp, B + 12 * s - (2.9 * s - cX) - Y); dato.borde = Math.max(tapa, hoja, cinta); if (dato.borde < -0.8) return null;
    dato.tapa = dato.tinta = dato.canto = dato.raya = dato.cinta = dato.k = 0; dato.trama = tela(x / W, y / H); dato.f = X; dato.hueco = hoja > 0 ? Math.exp(-t / 0.075) : 0; const frente = Yp > Bp ? sat((Yp - Bp) / (z0 * 0.34)) : 0, z = hoja > 0 ? mix(z0, 3 * s, frente) : 2.2 * s;
    if (cinta > 0) { dato.cinta = 1; dato.hueco *= 0.5; return mix(z0, 3.4 * s, suave((Yp - Bp) / (17 * s))) + 1.4 * s + 0.7 * s * Math.sqrt(sat(cinta / (2.9 * s))); }
    if (hoja <= 0) { dato.tapa = 1; dato.f = X + Y; return z + (dato.trama - 0.5) * 0.7 * s * fino - 2 * s * (1 - suave(tapa / (2.6 * s))); }
    if (frente > 0) { dato.canto = 1; dato.f = Yp - Bp; dato.raya = 0.5 + 0.5 * Math.cos(((Yp - Bp) / (1.5 * s)) * TAU); return z + dato.raya * 0.3 * s; }
    const lado = sat((t - 0.945) / 0.055); if (lado > 0) { dato.canto = lado; dato.raya = 0.5 + 0.5 * Math.cos(((t * Ap) / (2.3 * s)) * TAU); return z - lado * lado * 9 * s; }
    const px = ((m ? t : 1 - t) - (m ? 0.16 : 0.11)) / 0.73, fila = ((Yp / Bp + 0.84) / 1.66) * 21, j = Math.floor(fila);
    if (j >= 0 && j < 21 && px >= 0 && px < 1) { dato.k = 6 - ((j / 3) | 0); const l = letra[m][j][(px * 900) | 0]; if (l) { const v = fila - j - 0.56; dato.tinta = suave((v + (l === 2 ? 0.38 : 0.2)) / 0.13 + 0.5) * suave(((l === 3 ? 0.36 : 0.19) - v) / 0.13 + 0.5); } }
    return z + (onda(x / W, y / H) - 0.5) * 1.6 * s - dato.tinta * 0.22 * s;
  };
  const memoria = {}; return copias(W, H, d, estilo, colores, [0, 1], (T, K, enc) => T.solido(K, [0, 0, W, H], forma, dato, (nx, ny, nz, previo) => T.mat.papel(nx, ny, nz, previo, dato, enc * (luz[dato.k] || 0), s), memoria));
}
