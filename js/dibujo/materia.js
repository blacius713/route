// De qué está hecha la planta. La forma es siempre la misma (taller.js); aquí se decide cómo responde a la luz. Tres materiales:
//   noche: viva y a oscuras; lo encendido alumbra desde dentro, como una hoja al trasluz o la brasa por las grietas de la corteza.
//   dia:   grabado botánico a tinta; lo encendido es lo que tu día ha ido coloreando.
//   acero: fundida en metal y con luz de estudio; lo encendido va anodizado.
// Se trabaja con luz de verdad (colores lineales) y solo al final se pasa a los de la pantalla.
import { aOklch, aLineal, rampa, suave } from './color.js';

export const LUZ = [-0.46, -0.42, 0.78]; // de dónde viene: de arriba a la izquierda
export const C = new Float64Array(3), L = new Float64Array(6); // el color que sale de un punto y la luz que le llega
const N = 256, BX = -0.244, BY = -0.223, BZ = 0.944, sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, t) => a + (b - a) * t;

/** Un solo degradado para toda la planta: 0 es la punta de las raíces, la mitad el tronco y 1 la punta de las hojas. */
export const degradado = (colores, n) => { const [h, t, r] = colores.map(aOklch); return rampa([[0, [0, r[1], r[2] - 8]], [0.2, r], [0.45, t], [0.55, t], [0.8, h], [1, [0, h[1], h[2] + 3]]], n); };
/** El mismo, con la claridad y la viveza que se pidan. `oliva` apaga el paso del tronco a las hojas: sin luz propia, ese amarillo parecería pintura. */
function tonos(colores, claro, viveza, oliva = 0) {
  const T = new Float32Array(N * 3); degradado(colores, N).forEach(([, c, H], i) => { const o = oliva * Math.exp(-(((i / (N - 1) - 0.665) / 0.085) ** 2)); T.set(aLineal([claro * (1 - 0.2 * o), c * viveza * (1 - 0.5 * o), H]), i * 3); }); return T;
}
const punto = (g) => Math.round(sat(g) * (N - 1)) * 3;
/** Tabla de la luz a la pantalla (0-255). `curva` la comprime: con ella lo muy encendido no se quema de golpe. */
const revelado = (curva) => { const T = new Float32Array(4097); for (let i = 0; i <= 4096; i++) { const v = Math.min(1, curva(i / 1024)); T[i] = 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); } return (v) => T[v <= 0 ? 0 : v >= 4 ? 4096 : (v * 1024) | 0] + 0.5; };
const pulido = (nx, ny, nz) => { let b = nx * BX + ny * BY + nz * BZ; if (b <= 0) return 0; b *= b; b *= b; b *= b; return b * b; }; // un brillo ancho, de hoja encerada

// ---------- noche ----------
function noche(colores) {
  const dentro = tonos(colores, 0.88, 0.95), fuera = tonos(colores, 0.6, 1.25), brasa = tonos(colores, 0.7, 1.05), verde = Array.from({ length: 24 }, (_, k) => aLineal([0.35 + (0.11 * k) / 23, 0.042 + (0.04 * k) / 23, 162 - (34 * k) / 23]));
  const LUNA = [1.5, 1.62, 1.72], CIELO = [0.2, 0.27, 0.33], SUELO = [0.07, 0.07, 0.062], MADERA = [0.125, 0.103, 0.086], PIZARRA = [0.098, 0.104, 0.116], DURAMEN = [0.155, 0.112, 0.08], HOJAS = [0.13, 0.119, 0.1], TELA = [0.066, 0.06, 0.094];
  return {
    rugoso: 2.1, nervudo: 0.13, tono: revelado((v) => 1 - Math.exp(-1.28 * v)),
    prepara(h) { h.alb = verde[(h.v * 23) | 0]; h.q = punto(h.g); },
    brilla(h) { const q = punto(h.g), k = h.i * h.i * 0.34; for (let c = 0; c < 3; c++) C[c] = fuera[q + c] * k; },
    arde(g, i, r) { const q = punto(g), k = i * (r > 1.7 ? 0.3 : 0.5); for (let c = 0; c < 3; c++) C[c] = brasa[q + c] * k; },
    hoja(h, nx, ny, nz, u, t, borde, vena, ay) {
      const { alb, q, i } = h, k = L[0] * L[1], ci = (0.55 - 0.45 * ny) * L[2], su = (0.45 + 0.45 * ny) * L[2], br = pulido(nx, ny, nz) * 0.1 * L[1], nervio = ay < 0.55 ? (1 - ay / 0.55) * (1 - u * u) : 0, filo = borde < 0.7 ? (1 - borde / 0.7) * 0.5 : 0;
      const real = 1 + vena * 0.55 + nervio * 1.3 + filo, ray = sat(Math.exp(-t * t * 2.6) * (1 - 0.6 * u) * 0.72 + vena * 0.5 + nervio), fuerza = (0.24 + 0.72 * L[0] * L[0] + 0.08 * nz) * (0.45 + 0.55 * L[2]) * (0.55 + 0.45 * L[1]) * (0.86 + 0.3 * h.v);
      for (let c = 0; c < 3; c++) { let v = alb[c] * real * (k * LUNA[c] + ci * CIELO[c] + su * SUELO[c] + L[3 + c] * 1.7) + br * LUNA[c]; if (i > 0) { const e = (fuera[q + c] + (dentro[q + c] - fuera[q + c]) * ray) * fuerza * 1.3 + br * 0.5; v += (e - v) * i; } C[c] = v; }
    },
    madera(nx, ny, nz, g, i, h, r, hueco) {
      const q = punto(g), k = L[0] * L[1], ci = (0.55 - 0.45 * ny) * L[2], su = (0.45 + 0.45 * ny) * L[2], alb = (0.4 + 0.98 * h) * (0.22 + 0.78 * hueco), w = 1 - nz, filo = w * w * w * L[2] * (nx > 0 ? 0.5 : 0.25) * hueco;
      const gr = sat((0.56 - h) / 0.42), e = i * (r > 1.7 ? gr * gr * 1.5 + 0.045 + (1 - hueco) * (1 - hueco) * 0.9 : 0.16 + 0.62 * nz * nz);
      for (let c = 0; c < 3; c++) C[c] = MADERA[c] * alb * (k * LUNA[c] + ci * CIELO[c] + su * SUELO[c] + L[3 + c] * 2.6) + filo * CIELO[c] + e * brasa[q + c];
    },
    /** El corte del tronco: la madera de cada año se oscurece hacia su final, y el anillo encendido arde por su orilla. */
    disco(nx, ny, nz, previo, t, i, s) {
      const q = punto(0.5), orilla = t.corteza ? 0 : t.i ** 5; if (previo) { for (let c = 0; c < 3; c++) C[c] = brasa[q + c] * i * (0.06 + orilla * 0.3) * (1 - t.corteza); return; }
      const k = L[0] * L[1], ci = (0.55 - 0.45 * ny) * L[2], su = (0.45 + 0.45 * ny) * L[2], tono = t.corteza > 0.5 ? 0.3 + 0.75 * t.placa : (1.75 - 1.0 * t.i * t.i - 0.55 * Math.abs(t.q - 0.3)) * (1 - 0.82 * t.grieta), M = t.corteza > 0.5 ? MADERA : DURAMEN, calor = i * (1 - t.corteza) * (0.1 + 1.15 * orilla + 0.22 * t.i) * (1 - t.grieta * 0.5);
      for (let c = 0; c < 3; c++) C[c] = M[c] * tono * (k * LUNA[c] + ci * CIELO[c] + su * SUELO[c] + L[3 + c] * 2.4) + calor * brasa[q + c] * (0.6 + 0.4 * nz);
    },
    /** La piedra: pizarra de río, mate, con motas y vetas. */
    canto(nx, ny, nz, previo, t, i, s) {
      const q = punto(0.14), e = i * t.veta; if (previo) { for (let c = 0; c < 3; c++) C[c] = brasa[q + c] * e * 0.5; return; }
      const k = L[0] * L[1], ci = (0.55 - 0.45 * ny) * L[2], su = (0.45 + 0.45 * ny) * L[2], alb = (0.8 + 0.42 * (t.mota - 0.5)) * (1 - 0.72 * t.veta * (1 - i)), br = pulido(nx, ny, nz) * 0.06 * L[1], w = 1 - nz;
      for (let c = 0; c < 3; c++) C[c] = PIZARRA[c] * alb * (k * LUNA[c] + ci * CIELO[c] + su * SUELO[c] + L[3 + c] * 2.6) + br * LUNA[c] + w * w * w * CIELO[c] * 0.35 * L[2] + e * brasa[q + c] * 1.5;
    },
    /** El libro: papel a la luz de la luna y tapa de tela. Los renglones de los días leídos alumbran lo que tienen cerca. */
    papel(nx, ny, nz, previo, t, i) {
      const q = punto(0.14), e = i * (t.cinta ? 0.6 : t.tinta); if (previo) { for (let c = 0; c < 3; c++) C[c] = brasa[q + c] * e * 0.9; return; }
      const k = L[0] * L[1], ci = (0.55 - 0.45 * ny) * L[2], su = (0.45 + 0.45 * ny) * L[2], M = t.tapa || t.cinta ? TELA : HOJAS, alb = (t.tapa ? 0.7 + 0.6 * t.trama : t.cinta ? 1.7 : (1 - 0.72 * t.tinta) * (t.canto === 1 ? 1.5 - 1.1 * (1 - t.raya) : 1 - 0.4 * t.canto * (1 - t.raya))) * (1 - 0.72 * t.hueco);
      for (let c = 0; c < 3; c++) C[c] = M[c] * alb * (k * LUNA[c] + ci * CIELO[c] + su * SUELO[c] + L[3 + c] * 2.6) + e * brasa[q + c] * 1.5;
    },
  };
}

// ---------- día ----------
function dia(colores, d) {
  const agua = tonos(colores, 0.77, 0.78, 0.7), honda = tonos(colores, 0.58, 0.92, 0.7), tinta2 = tonos(colores, 0.36, 0.62), PAPEL = [0.93, 0.94, 0.905], TINTA = [0.03, 0.036, 0.032];
  /** Una raya del grabado: `f` cuenta rayas, `sep` las separa y `w` es su grueso, que es lo que hace la sombra. */
  const raya = (f, sep, w) => (w <= 0.02 ? 0 : sat((w * 0.5 - Math.abs(f - Math.round(f)) * sep) * d + 0.5) * sat(w * d * 0.9));
  const pone = (q, i, trazo, os, hondo, gris = 1, tono = 1) => { for (let c = 0; c < 3; c++) { const p = PAPEL[c] * gris * (1 - 0.14 * os), a = mix(agua[q + c], honda[q + c], hondo) * tono * (1 - 0.34 * os); C[c] = mix(mix(p, a, i), mix(TINTA[c], tinta2[q + c], i), trazo); } };
  return {
    rugoso: 0.7, nervudo: 0.1, tono: revelado((v) => v), prepara(h) { h.q = punto(h.g - 0.12 * h.v * h.v); }, brilla() { C[0] = C[1] = C[2] = 0; }, arde() { C[0] = C[1] = C[2] = 0; },
    hoja(h, nx, ny, nz, u, t, borde, vena, ay, f) {
      const os = 1 - sat(0.1 + 0.98 * L[0] * L[1] + 0.2 * L[2]), i = suave(h.i * 1.15), canto = sat((0.34 - borde) * d + 0.62), nervio = sat((0.24 * (1 - u * 0.7) - ay) * d + 0.5), pares = h.L > 21 ? 7 : 6;
      pone(h.q, i, Math.max(canto * 0.92, nervio * 0.85, raya(f * 2, h.L / pares / 2, os * 1.25 - 0.08) * 0.8), os, sat(0.55 - borde * 0.3) + vena * 0.35 + 0.35 * (1 - u), 1, 0.84 + 0.3 * h.v);
    },
    madera(nx, ny, nz, g, i, h, r, hueco, borde, a) {
      const os = 1 - sat(0.06 + 0.98 * L[0] * L[1] + 0.18 * L[2]) * (0.35 + 0.65 * hueco), canto = sat((0.3 - borde) * d + 0.62), sep = r > 3.6 ? 1.5 : 1.25, surco = r > 1.7 ? sat((0.5 - h) * 2.6) : 0;
      pone(punto(g), suave(i), Math.max(canto * 0.95, (1 - sat(hueco * 2.6)) * 0.95, surco * 0.6, r > 1.2 ? raya((a + (h - 0.5) * 1.9) / sep, sep, os * 1.15 + 0.1) * 0.8 : os * 0.35), os, 0.2 + 0.6 * os + surco * 0.4, 0.84);
    },
    disco(nx, ny, nz, previo, t, i, s) {
      if (previo) { C[0] = C[1] = C[2] = 0; return; } const os = 1 - sat(0.02 + 1.02 * L[0] * L[1] + 0.2 * L[2]), canto = sat((0.34 - t.borde) * d + 0.62), c = t.corteza, orilla = c ? 0 : sat((t.i - 0.9) * 14);
      pone(punto(0.5), c ? 0 : i * (0.5 + 0.5 * t.i), Math.max(canto, t.grieta * 0.9, orilla * 0.55, c ? raya((t.an * 560 + os * 2) / 1.6, 1.6, os * 1.5 + 0.25) * 0.85 : raya((t.an * 900) / 1.9, 1.9 * t.q, os * 1.25 - 0.1) * 0.5), os, t.i * 0.7, c ? 0.86 : 1);
    },
    canto(nx, ny, nz, previo, t, i, s) {
      if (previo) { C[0] = C[1] = C[2] = 0; return; } const os = 1 - sat(1.1 * L[0] * L[1] + 0.1 * L[2]), x = t.curva; // las rayas siguen la redondez, como en un grabado
      pone(punto(0.14), i * sat(t.veta * 1.6), Math.max(sat((0.34 - t.borde) * d + 0.62), t.veta * (1 - i) * 0.95, raya(x / 1.75, 1.75, os * 1.7 - 0.05) * 0.8, t.mota > 0.82 ? (t.mota - 0.82) * 3 : 0) * (1 - i * t.veta), os, 0.5, 0.9);
    },
    papel(nx, ny, nz, previo, t, i, s) {
      if (previo) { C[0] = C[1] = C[2] = 0; return; } const os = 1 - sat(0.04 + 1.0 * L[0] * L[1] + 0.22 * L[2]), canto = sat((0.34 - t.borde) * d + 0.62), sep = t.tapa ? 1.5 : t.canto === 1 ? 1.5 * s : 1.7;
      pone(punto(0.14), i * (t.cinta || t.tinta), Math.max(canto, t.cinta ? 0 : t.tinta * (1 - i) * 0.78, raya(t.f / sep, sep, t.tapa ? os * 1.1 + 0.42 : t.canto === 1 ? 0.5 + os * 0.4 : t.canto > 0 || t.cinta ? 0 : os * 1.3 - 0.5 + t.hueco * 1.5) * 0.8), t.tapa ? os : os * 0.6 + t.hueco * 0.5, 0.75, t.tapa || t.cinta ? 0.84 : 1, 0.9);
    },
  };
}

// ---------- acero ----------
function acero(colores) {
  const color = tonos(colores, 0.7, 1, 1), ACERO = [0.6, 0.635, 0.68];
  /** El estudio que se refleja en el metal: una ventana grande arriba a la izquierda, una tira de luz a la derecha y el suelo en sombra. */
  const estudio = (nx, ny, nz) => {
    const x = 2 * nz * nx, arriba = -2 * nz * ny, z = 2 * nz * nz - 1;
    return 0.1 + 0.36 * suave((arriba + 0.5) / 1.5) + 1.5 * suave((-0.6 * x + 0.62 * arriba + 0.5 * z - 0.42) / 0.5) ** 1.3 + 0.5 * suave(1 - Math.abs(x - 0.8) / 0.22) * suave((arriba + 0.75) / 0.6) - 0.06 * suave(1 - Math.abs(arriba + 0.25) / 0.3);
  };
  const funde = (q, i, e) => { const k = Math.max(0.02, e) * (0.24 + 0.76 * L[2]) * (0.42 + 0.58 * L[1]); for (let c = 0; c < 3; c++) C[c] = mix(ACERO[c], color[q + c] * 1.05, i) * k; };
  return {
    rugoso: 0.7, nervudo: 0.045, tono: revelado((v) => (v * (2.2 * v + 0.35)) / (v * (2.2 * v + 0.95) + 0.1)), prepara(h) { h.q = punto(h.g - 0.08 * h.v * h.v); }, brilla() { C[0] = C[1] = C[2] = 0; }, arde() { C[0] = C[1] = C[2] = 0; },
    hoja(h, nx, ny, nz, u, t, borde, vena, ay) { const surco = ay < 0.5 ? 0.45 : 0, canto = borde < 0.5 ? 0.5 * (1 - borde / 0.5) : 0; funde(h.q, suave(h.i * 1.1), estudio(nx, ny, nz) * (1 - surco - vena * 0.16) + canto); },
    madera(nx, ny, nz, g, i, h, r, hueco) { funde(punto(g), suave(i), estudio(nx, ny, nz) * (0.3 + 0.7 * hueco) * (0.72 + 0.34 * h)); },
    /** Torneado: el brillo de una pieza girada en el torno va en aspas, del centro a la orilla. */
    disco(nx, ny, nz, previo, t, i) { if (previo) { C[0] = C[1] = C[2] = 0; return; } const a = t.an * 6.2832, aspa = 0.5 + 0.5 * Math.cos(2 * (a - 2.4)), giro = t.corteza ? 0.85 : 0.42 + 1.15 * aspa ** 4 + 0.25 * (0.5 + 0.5 * Math.cos(2 * (a - 0.6))) ** 6; funde(punto(0.5), t.corteza ? 0 : i * sat(0.35 + 0.65 * t.i), estudio(nx, ny, nz) * giro * (1 - 0.55 * t.grieta) * (t.corteza ? 0.8 : 1)); },
    canto(nx, ny, nz, previo, t, i) { if (previo) { C[0] = C[1] = C[2] = 0; return; } funde(punto(0.14), i * sat(t.veta * 1.8), estudio(nx, ny, nz) * (1 - 0.75 * t.veta * (1 - i))); },
    papel(nx, ny, nz, previo, t, i) { if (previo) { C[0] = C[1] = C[2] = 0; return; } funde(punto(0.14), i * (t.cinta || sat(t.tinta * 1.5)), estudio(nx, ny, nz) * (t.tapa ? 0.5 + 0.16 * t.trama : 1) * (1 - 0.6 * t.tinta * (1 - i)) * (1 - 0.45 * t.canto * (1 - t.raya)) * (1 - 0.5 * t.hueco)); },
  };
}

export const MATERIALES = { noche, dia, acero };
/** `colores`: el de las hojas, el tronco y las raíces. `d`: puntos por píxel, que el grabado necesita para el grueso de la tinta. */
export const materia = (estilo, colores, d) => (MATERIALES[estilo] || noche)(colores, d);
