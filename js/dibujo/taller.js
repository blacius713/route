// El taller. Aquí todo lo que se dibuja tiene forma: cada hoja, cada rama y cada piedra dejan en cada punto su relieve (a qué altura queda y hacia dónde
// mira) y la luz hace el resto. Es una sola para todo, con sombras, rincones oscuros y lo que alumbran a su alrededor las partes encendidas.
// Se trabaja en dos pasadas: un boceto pequeño de alturas, con el que se sabe qué tapa la luz a qué, y el dibujo bueno. De qué está hecho lo dice materia.js.
import { azar } from './arbol.js';
import { suave } from './color.js';
import { lienzo } from './follaje.js';
import { C, L, LUZ } from './materia.js';

const mix = (a, b, t) => a + (b - a) * t, sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const [LX, LY, LZ] = LUZ, PL = Math.hypot(LX, LY), SX = LX / PL, SY = LY / PL, CUESTA = LZ / PL; // hacia dónde está la luz y cuánto sube por cada píxel
const FONDO = -24, PASOS = [1.6, 3.4, 6, 9.5, 15, 24], FUERZA = [0.5, 0.72, 0.8, 0.74, 0.6, 0.42];
const M = 96, PERFIL = new Float32Array(M + 2); for (let i = 0; i <= M; i++) { const u = i / M; PERFIL[i] = 3.02 * u ** 0.6 * (1 - u) ** 1.1; } // medio ancho de una hoja a lo largo del nervio

// ---------- la corteza ----------
const CA = 128, CL = 256, TEX = 3; let corteza = null;
/** Ruido que se repite sin costura: una cuadrícula de números y lo de en medio, mezclado. */
export function ruido(nx, ny, r) { const v = Float32Array.from({ length: nx * ny }, r), m = (a, n) => ((a % n) + n) % n; return (x, y) => { const X = x * nx, Y = y * ny, i = Math.floor(X), j = Math.floor(Y), f = suave(X - i), g = suave(Y - j), a = m(i, nx), b = m(i + 1, nx), c = m(j, ny) * nx, e = m(j + 1, ny) * nx; return mix(mix(v[c + a], v[c + b], f), mix(v[e + a], v[e + b], f), g); }; }
/** Un trozo de corteza: grietas largas que siguen la rama. Cada punto trae su altura (0 en el fondo de la grieta) y hacia dónde cae. */
function hacerCorteza() {
  const r = azar(41), tuerce = ruido(5, 4, r), a = ruido(15, 6, r), b = ruido(34, 17, r), c = ruido(64, 90, r), H = new Float32Array(CA * CL), dA = new Float32Array(CA * CL), dL = new Float32Array(CA * CL);
  for (let j = 0; j < CL; j++) for (let i = 0; i < CA; i++) { const x = i / CA, y = j / CL, w = (tuerce(x, y) - 0.5) * 0.16; H[j * CA + i] = 0.62 * suave(Math.abs(2 * a(x + w, y) - 1) / 0.42) + 0.26 * suave(Math.abs(2 * b(x + w, y) - 1) / 0.6) + 0.12 * c(x, y); }
  for (let j = 0; j < CL; j++) for (let i = 0; i < CA; i++) { const o = j * CA + i; dA[o] = H[j * CA + ((i + 1) % CA)] - H[j * CA + ((i + CA - 1) % CA)]; dL[o] = H[((j + 1) % CL) * CA + i] - H[((j + CL - 1) % CL) * CA + i]; } return { H, dA, dL };
}

/** Difumina una cuadrícula de `n` valores por punto: dos pasadas de media, que ya parecen un desenfoque de verdad. */
function difumina(o, an, al, r, n = 1, veces = 2) {
  let a = o, b = new Float32Array(o.length); const k = 1 / (2 * r + 1);
  for (let v = 0; v < veces; v++) {
    for (let c = 0; c < n; c++) for (let j = 0; j < al; j++) { const f = j * an; let s = 0; for (let i = -r; i <= r; i++) s += a[(f + Math.min(an - 1, Math.max(0, i))) * n + c]; for (let i = 0; i < an; i++) { b[(f + i) * n + c] = s * k; s += a[(f + Math.min(an - 1, i + r + 1)) * n + c] - a[(f + Math.max(0, i - r)) * n + c]; } }
    const d = new Float32Array(o.length); for (let c = 0; c < n; c++) for (let i = 0; i < an; i++) { let s = 0; for (let j = -r; j <= r; j++) s += b[(Math.min(al - 1, Math.max(0, j)) * an + i) * n + c]; for (let j = 0; j < al; j++) { d[(j * an + i) * n + c] = s * k; s += b[(Math.min(al - 1, j + r + 1) * an + i) * n + c] - b[(Math.max(0, j - r) * an + i) * n + c]; } } a = d;
  } return a;
}

/** Un taller para un dibujo de `W` de ancho y de `-arriba` a `alto`, con `d` puntos por píxel. `mat` es el material. */
export function taller({ W, arriba = 0, alto, d, mat }) {
  const an = Math.ceil(W), al = Math.ceil(arriba + alto), Z = new Float32Array(an * al).fill(FONDO), E = new Float32Array(an * al * 3); let previo = true, ZS = null, ZA = null, ZC = null, EA = null, EB = null;
  if (!corteza) corteza = hacerCorteza(); const { H: CH, dA: CX, dL: CY } = corteza;

  /** La luz que llega a un punto. Deja en L: [de frente, sin sombra, sin rincón, y lo que alumbra lo encendido en rojo, verde y azul]. */
  const llega = (x, y, z, nx, ny, nz) => {
    let px = x - 0.5, py = y + arriba - 0.5; px = px < 0 ? 0 : px > an - 1.01 ? an - 1.01 : px; py = py < 0 ? 0 : py > al - 1.01 ? al - 1.01 : py; let s = 0;
    for (let n = 0; n < 6; n++) { const l = PASOS[n], a = px + SX * l, b = py + SY * l; if (a < 0 || b < 0) break; const i = a | 0, j = b | 0, f = a - i, g = b - j, o = j * an + i, v = (ZS[o] * (1 - f) + ZS[o + 1] * f) * (1 - g) + (ZS[o + an] * (1 - f) + ZS[o + an + 1] * f) * g - z - 0.9 - l * CUESTA * 0.5; if (v > 0) { const q = Math.min(1, v / (1.1 + l * 0.28)) * FUERZA[n]; if (q > s) s = q; } }
    const i = px | 0, j = py | 0, f = px - i, g = py - j, o = j * an + i, a = (1 - f) * (1 - g), b = f * (1 - g), c = (1 - f) * g, e = f * g, p = o * 3, q = (o + an) * 3, dif = nx * LX + ny * LY + nz * LZ;
    L[0] = dif > 0 ? dif : 0; L[1] = 1 - s; L[2] = 1 - 0.5 * sat((ZA[o] * a + ZA[o + 1] * b + ZA[o + an] * c + ZA[o + an + 1] * e - z - 0.6) / 7) - 0.34 * sat((ZC[o] * a + ZC[o + 1] * b + ZC[o + an] * c + ZC[o + an + 1] * e - z - 0.6) / 12);
    for (let k = 0; k < 3; k++) L[3 + k] = (EA[p + k] * a + EA[p + 3 + k] * b + EA[q + k] * c + EA[q + 3 + k] * e) * 0.6 + (EB[p + k] * a + EB[p + 3 + k] * b + EB[q + k] * c + EB[q + 3 + k] * e);
  };
  /** Apunta en el boceto la altura de un punto y, si es lo que queda delante, la luz que da. */
  const apunta = (o, z) => { if (z > Z[o]) { Z[o] = z; E[o * 3] = C[0]; E[o * 3 + 1] = C[1]; E[o * 3 + 2] = C[2]; } };
  /** Se pinta de delante atrás: cada capa guarda lo que ya tapa cada punto, y lo que queda detrás solo asoma por lo que falte. */
  const pon = (F, o, v) => { const q = o * 4, k = v * (1 - F[q + 3]); F[q] += C[0] * k; F[q + 1] += C[1] * k; F[q + 2] += C[2] * k; F[q + 3] += k; };
  const capa = (clase, y0, y1) => { const a = Math.round(W * d), b = Math.round((y1 - y0) * d); return { clase, y0, alto: y1 - y0, an: a, al: b, F: new Float32Array(a * b * 4) }; };
  const BOCETO = { y0: -arriba, an, al, F: null }; // la primera pasada: un punto por píxel

  const ancho = [0, 0], ny0 = [0, 0], ny1 = [0, 0], nz0 = [0, 0], nz1 = [0, 0];
  /**
   * Hojas, de delante atrás. Cada una: x,y dónde nace · a hacia dónde mira · L largo · w medio ancho · curva · dobla, giro y cae los ángulos de la lámina ·
   * alt su altura · i encendida 0-1 · y lo que haya preparado el material.
   */
  const hojas = (K, lista) => {
    const Q = previo ? BOCETO : K, e = previo ? 1 : d, F = Q.F;
    for (const h of lista) {
      const { x, y, L: largo } = h, ca = Math.cos(h.a), sa = Math.sin(h.a), curva = h.curva * largo * 4, arco = 0.8, cx = curva * 0.25;
      for (const m of [0, 1]) { const z = m ? 1 : -1, v = h.dobla + z * h.giro; ancho[m] = h.w * largo * Math.max(0.2, Math.cos(v - arco / 2)); ny0[m] = -z * Math.sin(v); nz0[m] = Math.cos(v); ny1[m] = -z * Math.sin(v - arco) - ny0[m]; nz1[m] = Math.cos(v - arco) - nz0[m]; }
      const arr = -ancho[0] + Math.min(0, cx) - 0.6, aba = ancho[1] + Math.max(0, cx) + 0.6, ey = [0, largo * sa, arr * ca, largo * sa + arr * ca, aba * ca, largo * sa + aba * ca];
      const j0 = Math.max(0, Math.floor((y - Q.y0 + Math.min(...ey)) * e)), j1 = Math.min(Q.al - 1, Math.ceil((y - Q.y0 + Math.max(...ey)) * e)), pares = h.pares || (largo > 21 ? 7 : 6), fina = largo * d > 30; if (previo) mat.brilla(h); else if (mat.prepara) mat.prepara(h);
      for (let j = j0; j <= j1; j++) {
        const wy = (j + 0.5) / e + Q.y0, dy = wy - y; let lo = -1e6, hi = 1e6; // de dónde a dónde cruza la hoja esta línea
        if (Math.abs(ca) > 1e-4) { const p = (-dy * sa) / ca, q = (largo - dy * sa) / ca; lo = Math.min(p, q); hi = Math.max(p, q); } else if (dy * sa < 0 || dy * sa > largo) continue;
        if (Math.abs(sa) > 1e-4) { const p = (dy * ca - aba) / sa, q = (dy * ca - arr) / sa; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); } else if (dy * ca < arr || dy * ca > aba) continue;
        const i0 = Math.max(0, Math.ceil((x + lo) * e - 0.5)), i1 = Math.min(Q.an - 1, Math.floor((x + hi) * e - 0.5));
        for (let k = i0; k <= i1; k++) {
          const o = j * Q.an + k; if (!previo && F[o * 4 + 3] > 0.992) continue;
          const wx = (k + 0.5) / e, dx = wx - x, X = dx * ca + dy * sa, u = X / largo; if (u <= 0 || u >= 1) continue;
          const p = u * M, q = p | 0, Y = dy * ca - dx * sa - curva * u * (1 - u), m = Y < 0 ? 0 : 1, ay = Y < 0 ? -Y : Y, w = (PERFIL[q] + (PERFIL[q + 1] - PERFIL[q]) * (p - q)) * ancho[m], borde = w - ay; let v = borde * e + 0.5; if (v <= 0) continue; if (v > 1) v = 1;
          const t = ay < w ? ay / w : 1, pz = nz0[m] + nz1[m] * t, z = h.alt + (h.cae * u + 0.55 * (u * u * 0.5 - 0.4 * u)) * largo * 0.55 - ((ny0[m] + ny1[m] * t * 0.5) / Math.max(0.35, pz)) * Y * 0.55;
          if (previo) { if (v > 0.5) apunta(o, z); continue; }
          let nx = -(h.cae + (u - 0.4) * 0.55), vena = 0, f = 0; if (fina) { f = u * pares - t * (1.5 - 0.35 * t); const r = f - Math.round(f), raya = 1 - Math.abs(r) * ((largo / pares) * 1.05); nx += 8 * r * (1 - 2 * Math.abs(r)) * mat.nervudo * (1 - t * 0.6); if (raya > 0 && u > 0.05) vena = raya * raya * (1 - t * 0.75); }
          const nz = pz * (1 - nx * nx * 0.45), ny = ny0[m] + ny1[m] * t, X3 = nx * ca - ny * sa, Y3 = nx * sa + ny * ca, n = 1 / Math.hypot(X3, Y3, nz);
          llega(wx, wy, z, X3 * n, Y3 * n, nz * n); mat.hoja(h, X3 * n, Y3 * n, nz * n, u, t, borde, vena, ay, f); pon(F, o, v);
        }
      }
    }
  };

  /** Un punto de madera: le pone la corteza encima y lo ilumina. `a` y `l` son dónde cae en la corteza, `p` hacia dónde va el través y `u` el largo. */
  const madera = (wx, wy, z, n, nz, px, py, ux, uy, r, g, i, a, l, hueco, borde) => {
    let x = px * n, y = py * n, w = nz, h = 0.62; const basta = sat((r - 1.1) / 1.6);
    if (basta > 0) {
      const A = a * TEX, B = l * TEX * 0.8, ia = Math.floor(A), ib = Math.floor(B), fa = A - ia, fb = B - ib, a0 = ((ia % CA) + CA) % CA, a1 = (a0 + 1) % CA, b0 = (((ib % CL) + CL) % CL) * CA, b1 = (((ib + 1) % CL + CL) % CL) * CA, k0 = (1 - fa) * (1 - fb), k1 = fa * (1 - fb), k2 = (1 - fa) * fb, k3 = fa * fb;
      h = mix(h, CH[b0 + a0] * k0 + CH[b0 + a1] * k1 + CH[b1 + a0] * k2 + CH[b1 + a1] * k3, basta); const da = (CX[b0 + a0] * k0 + CX[b0 + a1] * k1 + CX[b1 + a0] * k2 + CX[b1 + a1] * k3) * mat.rugoso * basta, dl = (CY[b0 + a0] * k0 + CY[b0 + a1] * k1 + CY[b1 + a0] * k2 + CY[b1 + a1] * k3) * mat.rugoso * basta;
      x -= da * px * nz + dl * ux; y -= da * py * nz + dl * uy; w += da * n; const q = 1 / Math.hypot(x, y, w); x *= q; y *= q; w *= q;
    }
    llega(wx, wy, z, x, y, w); mat.madera(x, y, w, g, i, h, r, hueco, borde, a, l);
  };

  /** Ramas y raíces, de delante atrás. Cada tramo: a y b los extremos (x, y, altura, radio, distancia al tronco) · g su tono · i encendido · k el día. `deja(y)` dice cuánto se ve a cada altura. */
  const tubos = (K, lista, deja = null) => {
    const Q = previo ? BOCETO : K, e = previo ? 1 : d, F = Q.F;
    for (const t of lista) {
      const X = t.bx - t.ax, Y = t.by - t.ay, largo = Math.hypot(X, Y) || 1, ux = X / largo, uy = Y / largo, R = Math.max(t.ra, t.rb) + 1, px = -uy, py = ux; if (previo) mat.arde(t.g, t.i, t.ra);
      const j0 = Math.max(0, Math.floor((Math.min(t.ay, t.by) - R - Q.y0) * e)), j1 = Math.min(Q.al - 1, Math.ceil((Math.max(t.ay, t.by) + R - Q.y0) * e)), i0 = Math.max(0, Math.floor((Math.min(t.ax, t.bx) - R) * e)), i1 = Math.min(Q.an - 1, Math.ceil((Math.max(t.ax, t.bx) + R) * e));
      for (let j = j0; j <= j1; j++) {
        const wy = (j + 0.5) / e + Q.y0, ve = deja ? deja(wy) : 1; if (ve <= 0.004) continue;
        for (let k = i0; k <= i1; k++) {
          const o = j * Q.an + k; if (!previo && F[o * 4 + 3] > 0.992) continue;
          const wx = (k + 0.5) / e, dx = wx - t.ax, dy = wy - t.ay, s = (dx * ux + dy * uy) / largo, c = s < 0 ? 0 : s > 1 ? 1 : s, r = t.ra + (t.rb - t.ra) * c, q = dx * px + dy * py, fuera = (s - c) * largo, D = fuera ? Math.hypot(q, fuera) : Math.abs(q); let v = (r - D) * e + 0.5; if (v <= 0) continue; if (v > 1) v = 1;
          const n = q > r ? 1 : q < -r ? -1 : q / r, nz = Math.sqrt(1 - n * n), z = t.az + (t.bz - t.az) * c + r * nz; if (previo) { if (v > 0.45) apunta(o, z); continue; }
          madera(wx, wy, z, n * 0.995, Math.max(0.08, nz), px, py, ux, uy, r, t.g, t.i, Math.asin(n) * r + t.k * 31, t.la + (t.lb - t.la) * s, 1, t.punta && s > 1 ? r - D : r - Math.abs(q)); pon(F, o, v * ve);
        }
      }
    }
  };

  /** El tronco trenzado, punto a punto: de los hilos que dan la vuelta se ve el que queda más cerca. `hilos(y)` los da a cada altura: x, z, r, cs y sn su inclinación, i, g y k. */
  const trenza = (K, { cx, mitad, y0, y1 }, hilos, deja = null) => {
    const Q = previo ? BOCETO : K, e = previo ? 1 : d, F = Q.F, j0 = Math.max(0, Math.floor((y0 - Q.y0) * e)), j1 = Math.min(Q.al - 1, Math.ceil((y1 - Q.y0) * e));
    for (let j = j0; j <= j1; j++) {
      const wy = (j + 0.5) / e + Q.y0, ve = deja ? deja(wy) : 1; if (ve <= 0.004) continue; const l = hilos(wy), r = l.r, i0 = Math.max(0, Math.floor((cx - mitad) * e)), i1 = Math.min(Q.an - 1, Math.ceil((cx + mitad) * e));
      for (let k = i0; k <= i1; k++) {
        const o = j * Q.an + k; if (!previo && F[o * 4 + 3] > 0.992) continue; const wx = (k + 0.5) / e; let z1 = -1e9, z2 = -1e9, h = null, n = 0, lejos = 1e9;
        for (const t of l) { const v = ((wx - t.x) * t.cs) / r; if (v > -1.12 && v < 1.12) lejos = Math.min(lejos, Math.abs(v)); if (v <= -1 || v >= 1) continue; const z = t.z + r * Math.sqrt(1 - v * v); if (z > z1) { z2 = z1; z1 = z; h = t; n = v; } else if (z > z2) z2 = z; }
        if (!h) continue; const nz = Math.sqrt(1 - n * n), solo = z2 < -1e8, orilla = (1 - Math.abs(n)) * r; if (previo) { mat.arde(h.g, h.i, r); apunta(o, z1); continue; }
        const hueco = (solo ? 1 : suave((z1 - z2) / (r * 0.9))) * suave((1 - Math.abs(n)) / 0.26); madera(wx, wy, z1, n * 0.995, Math.max(0.1, nz), h.cs, -h.sn, h.sn, h.cs, r, h.g, h.i, Math.asin(n) * r + h.k * 31, wy / h.cs, solo ? 1 : hueco, solo ? orilla : 9); pon(F, o, ve * Math.min(1, orilla * e + 0.5)); if (!solo && F[o * 4 + 3] < ve) pon(F, o, ve);
      }
    }
  };

  /** Una pieza maciza. `forma(x, y)` dice la altura de cada punto (o null si queda fuera) y deja en `dato` lo que necesite el material; la pendiente se saca de los puntos de al lado. */
  const solido = (K, [x0, y0, x1, y1], forma, dato, pinta, memoria = {}) => {
    const Q = previo ? BOCETO : K, e = previo ? 1 : d, F = Q.F, j0 = Math.max(0, Math.floor((y0 - Q.y0) * e)), j1 = Math.min(Q.al - 1, Math.ceil((y1 - Q.y0) * e)), i0 = Math.max(0, Math.floor(x0 * e)), i1 = Math.min(Q.an - 1, Math.ceil(x1 * e)), N = i1 - i0 + 1;
    let A = memoria[e]; if (!A) { A = memoria[e] = new Float32Array(N * (j1 - j0 + 1)).fill(NaN); for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const z = forma((k + 0.5) / e, (j + 0.5) / e + Q.y0); if (z !== null) A[(j - j0) * N + k - i0] = z; } } // las alturas, una sola vez: la pieza apagada y la encendida son la misma
    const de = (j, k, z) => { const v = j < j0 || j > j1 || k < i0 || k > i1 ? NaN : A[(j - j0) * N + k - i0]; return v === v ? v : z; };
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
      const o = j * Q.an + k; if (!previo && F[o * 4 + 3] > 0.992) continue; const z = A[(j - j0) * N + k - i0]; if (z !== z) continue; const wx = (k + 0.5) / e, wy = (j + 0.5) / e + Q.y0; forma(wx, wy);
      if (previo) { pinta(0, 0, 1, true); apunta(o, z); continue; } const nx = ((de(j, k - 1, z) - de(j, k + 1, z)) * e) / 2, ny = ((de(j - 1, k, z) - de(j + 1, k, z)) * e) / 2, n = 1 / Math.hypot(nx, ny, 1); llega(wx, wy, z, nx * n, ny * n, n); pinta(nx * n, ny * n, n, false); pon(F, o, Math.min(1, dato.borde * e + 0.5));
    }
  };

  return {
    mat, capa, hojas, tubos, trenza, solido, an, al,
    /** Acaba el boceto: con las alturas difuminadas se sabe qué queda hundido, y con la luz difuminada, qué se ilumina alrededor. */
    boceto() { ZS = difumina(Z, an, al, 1, 1, 1); ZA = difumina(Z, an, al, 4); ZC = difumina(Z, an, al, 11); EA = difumina(E, an, al, 4, 3); EB = difumina(E, an, al, 15, 3); previo = false; return { ZA, ZC, EA, EB }; },
    /** Revela una capa: de luz a los colores de la pantalla. */
    revela(K) {
      const c = lienzo(K.an, K.al), x = c.getContext('2d'), im = x.createImageData(K.an, K.al), P = im.data, { F } = K;
      for (let o = 0; o < F.length; o += 4) { const a = F[o + 3]; if (a < 0.003) continue; const k = 1 / a; for (let n = 0; n < 3; n++) P[o + n] = mat.tono(F[o + n] * k); P[o + 3] = Math.min(255, a * 255 + 0.5); } x.putImageData(im, 0, 0); K.F = null; return { c, x, y0: K.y0, alto: K.alto, clase: K.clase };
    },
  };
}
