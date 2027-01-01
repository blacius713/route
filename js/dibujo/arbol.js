// El esqueleto de la planta: cómo crece, sin colores ni pantalla.
// Las siete ramas y raíces principales (una por día) están colocadas a mano; las finas crecen solas buscando sitio libre
// («space colonization», Runions 2007) y cada una adelgaza al dividirse como en un árbol de verdad: el grosor al cuadrado
// de una rama es la suma de los de sus hijas. Eso, más que el detalle, es lo que hace que un dibujo parezca un árbol.
const TAU = Math.PI * 2, rad = (g) => (g * Math.PI) / 180, tope01 = (v) => Math.min(1, Math.max(0, v));
export const ALTO = 60; // margen por arriba, para que la luz se apague dentro del dibujo
export const SITIO = [0, -1, 1, -2, 2, -3, 3]; // del día (0 = hoy) a su rama: hoy en el centro y los demás hacia fuera
const GIRO = { '-2': -146, '-3': -95, '-1': -43, 0: 8, 2: 60, 3: 111, 1: 163 }; // por dónde sale cada hilo del tronco, repartidos por igual

/** Azar repetible: la planta es siempre la misma. */
export function azar(n) { let a = n >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const bez = (a, b, c, d, t) => { const u = 1 - t; return a * u * u * u + 3 * b * u * u * t + 3 * c * u * t * t + d * t * t * t; };

/**
 * Rama gruesa: una curva partida en trocitos de unos `paso` píxeles, con temblor para que no parezca de compás. Si nace de otra, `de` es el
 * nodo del que sale. `previo` son puntos de dentro del tronco, para que arranque ya por el camino del hilo; ahí la distancia es negativa.
 */
function brazo(nodos, [A, B, C, E], d, paso, tiembla, r, de = -1, previo = []) {
  const largo = Math.hypot(E[0] - A[0], E[1] - A[1]) * 1.12, n = Math.max(5, Math.round(largo / paso)), f1 = r() * TAU, f2 = r() * TAU, i0 = de < 0 ? 0 : 1; let p = de, l = de < 0 ? 0 : nodos[de].l; previo.forEach(([x, y, lp, rr]) => { p = nodos.push({ x, y, p, d, l: lp, r0: rr, brazo: true, i: 1 }) - 1; }); const desde = nodos.length;
  for (let i = i0; i <= n; i++) {
    const t = i / n, x = bez(A[0], B[0], C[0], E[0], t), y = bez(A[1], B[1], C[1], E[1], t), w = tiembla * Math.sin(Math.PI * t) ** 0.8 * ((Math.sin(f1 + t * 8) - Math.sin(f1)) * 0.6 + (Math.sin(f2 + t * 19) - Math.sin(f2)) * 0.3);
    const q = { x: x + w, y: y + w * 0.55, p, d, l: 0, brazo: true, i }; if (p >= 0 && i) l += Math.hypot(q.x - nodos[p].x, q.y - nodos[p].y); q.l = l; p = nodos.push(q) - 1;
  }
  return [desde, nodos.length - 1];
}
/** Dos ramas medianas por cada principal, una a cada lado: sin ellas se vería un tubo con pelos. */
function reparto(nodos, [a, b], cortes, largo, d, tiembla, r, sube) {
  let z = d % 2 ? 1 : -1; for (const c of cortes) {
    const i = Math.round(a + (b - a) * c), q = nodos[i], p = nodos[i - 3], dir = Math.atan2(q.y - p.y, q.x - p.x), g = dir + z * (0.62 + r() * 0.25), L = largo * (0.85 + r() * 0.35) * (1.15 - c * 0.45), g2 = g + z * 0.1 + sube * Math.cos(g) * (Math.cos(g) > 0 ? -0.25 : -0.25);
    brazo(nodos, [[q.x, q.y], [q.x + Math.cos(dir + z * 0.3) * L * 0.35, q.y + Math.sin(dir + z * 0.3) * L * 0.35], [q.x + Math.cos(g) * L * 0.7, q.y + Math.sin(g) * L * 0.7], [q.x + Math.cos((g + g2) / 2) * L, q.y + Math.sin((g + g2) / 2) * L]], d, 5, tiembla, r, i); z = -z;
  }
}
/** Puntos repartidos por una zona, sin amontonarse. */
function reparte(n, dentro, [x0, y0, x1, y1], r) {
  const l = []; for (let i = 0; i < n; i++) { let mejor = null, dm = -1; for (let j = 0; j < 7; j++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (!dentro(x, y)) continue; let m = 1e9; for (const q of l) m = Math.min(m, (q.x - x) ** 2 + (q.y - y) ** 2); if (m > dm) { dm = m; mejor = { x, y }; } } if (mejor) l.push(mejor); }
  return l;
}
/** Cada punto libre tira de la rama más cercana, que crece hacia él hasta alcanzarlo. De las gruesas solo brota algo cada `cada` trozos: si no, saldría un peine. */
function coloniza(nodos, focos, { paso, mata, alcance, desde = 0, cada = 4, lejos = 13, sube = 0 }) {
  const hijos = nodos.map(() => 0); nodos.forEach((q) => { if (q.p >= 0) hijos[q.p]++; }); const fin = hijos.map((n) => !n), vale = (q, i) => !q.brazo || fin[i] || (q.l > desde && q.i % cada === q.d % cada);
  let vivos = focos.filter((f) => !nodos.some((q) => (q.x - f.x) ** 2 + (q.y - f.y) ** 2 < lejos * lejos)).map((f) => ({ ...f, i: -1, m: alcance * alcance })), nuevo = 0;
  for (let v = 0; v < 90 && vivos.length; v++) {
    const tira = new Map(); for (const f of vivos) { for (let i = nuevo; i < nodos.length; i++) { const q = nodos[i]; if (!vale(q, i)) continue; const m = (q.x - f.x) ** 2 + (q.y - f.y) ** 2; if (m < f.m) { f.m = m; f.i = i; } } if (f.i < 0) continue; const q = nodos[f.i], L = Math.hypot(f.x - q.x, f.y - q.y) || 1, t = tira.get(f.i) || [0, 0]; t[0] += (f.x - q.x) / L; t[1] += (f.y - q.y) / L; tira.set(f.i, t); }
    nuevo = nodos.length; for (const [i, [tx, ty]] of tira) { const q = nodos[i], L = Math.hypot(tx, ty); if (L < 0.05 || hijos[i] > 2) continue; hijos[i]++; hijos.push(0); nodos.push({ x: q.x + (tx / L) * paso, y: q.y + (ty / L) * paso + sube, p: i, d: q.d, l: q.l + paso }); }
    if (nodos.length === nuevo) break; vivos = vivos.filter((f) => { for (let i = nuevo; i < nodos.length; i++) if ((nodos[i].x - f.x) ** 2 + (nodos[i].y - f.y) ** 2 < mata * mata) return false; return true; });
  }
}
/** Alisa las ramas finas y calcula los grosores: la regla de da Vinci, pero adelgazando poco a poco y no a escalones. */
function termina(nodos, grueso, minimo, afila = 0.062) {
  for (let v = 0; v < 2; v++) { const s = nodos.map(() => [0, 0, 0]); for (const q of nodos) if (q.p >= 0) { const t = s[q.p]; t[0] += q.x; t[1] += q.y; t[2]++; } nodos.forEach((q, i) => { if (q.brazo || q.p < 0 || !s[i][2]) return; const p = nodos[q.p]; q.x = q.x * 0.5 + p.x * 0.25 + (s[i][0] / s[i][2]) * 0.25; q.y = q.y * 0.5 + p.y * 0.25 + (s[i][1] / s[i][2]) * 0.25; }); }
  for (const q of nodos) { q.n = 0; q.h = 0; q.guia = -1; q.fin = 0; } for (let i = nodos.length - 1; i >= 0; i--) { const q = nodos[i]; if (!q.h) q.n = 1; if (q.p >= 0) { const p = nodos[q.p]; p.n += q.n; p.h++; p.fin = Math.max(p.fin, q.fin + Math.hypot(q.x - p.x, q.y - p.y)); if (p.guia < 0 || q.n > nodos[p.guia].n) p.guia = i; } }
  const base = {}; for (const q of nodos) if (q.p < 0) base[q.d] = q.n;
  nodos.forEach((q, i) => { if (q.p < 0 || q.l <= 0) { q.r = q.r0 || grueso; return; } const p = nodos[q.p], sigue = p.guia === i, tope = p.r * (sigue ? 0.985 : 0.74), suyo = grueso * Math.sqrt(q.n / base[q.d]); q.r = Math.max(minimo, Math.min(tope, suyo + (tope - suyo) * (sigue ? 0.82 : 0.3), minimo + q.fin * afila)); }); // y toda punta acaba fina
}

/**
 * Hace crecer la planta en píxeles. `copa`, `filas` y `raiz` son las alturas de cada zona y `suelo` dónde está la tierra
 * (contado desde arriba). Devuelve nodos con padre, grosor y distancia al tronco: con eso se pinta todo.
 */
export function crecer({ W, copa, filas, raiz, suelo }) {
  const r = azar(20261), cx = W / 2, s = Math.min(1.12, W / 412), yT = copa, yR = copa + filas, H = yR + raiz, yG = suelo, y0 = yT + 16 * s, y1 = yG - 8 * s, an = W / 2 - 13, ancho = W / 412;
  const por = (y) => tope01((y - y0) / (y1 - y0)), eje = (y) => cx + 3 * s * Math.sin((por(y) - 0.04) * 3.3);
  /** Radio del tronco (a los centros de los hilos) y grosor de cada hilo: se abre un poco arriba y bastante al llegar a la tierra. */
  const medio = (y) => { const t = por(y); return s * (14 + 1.8 * Math.exp(-((t / 0.2) ** 2)) + 5.4 * Math.max(0, (t - 0.55) / 0.45) ** 2); }, grueso = (y) => { const t = por(y); return s * (5.3 + 1.1 * Math.max(0, (t - 0.55) / 0.45) ** 1.6); };
  /** Un hilo dando la vuelta al tronco: arranca y termina recto, para enlazar con su rama y su raíz sin hacer un codo. z > 0 es la cara que se ve. */
  const hilo = (k, y) => { const t = por(y), e = 0.28, v = 1 / (1 - e), g = t < e ? (v * t * t) / (2 * e) : t > 1 - e ? 1 - (v * (1 - t) ** 2) / (2 * e) : v * (t - e / 2), a = rad(GIRO[k] + 360 * g); return { x: eje(y) + medio(y) * Math.sin(a), y, z: Math.cos(a) }; };

  /** Los últimos puntos de cada hilo dentro del tronco, a `v` píxeles de donde sale su rama (hacia abajo) o su raíz (hacia arriba). */
  const dentro = (k, y, z) => [21, 18, 15, 12, 9, 6, 3].map((v) => { const h = hilo(k, y + v * z); return [h.x, h.y, -v, grueso(h.y)]; });

  // ramas: [lo que se abre, altura de la punta, ángulo de la punta]
  const RAMA = [[4, 0.34, -84], [44, 0.36, -68], [88, 0.48, -48], [116, 0.7, -24]], copaN = [];
  for (let k = -3; k <= 3; k++) {
    const a = Math.abs(k), z = Math.sign(k) || 1, d = SITIO.indexOf(k), [dx, hy, g] = RAMA[a], A = hilo(k, y0), E = [cx + z * Math.min(an - 8, dx * ancho) + (r() - 0.5) * 12, copa * hy + (r() - 0.5) * 16], ang = rad(z < 0 ? 180 - g : g), b = (24 + a * 11) * s;
    const t = brazo(copaN, [[A.x, A.y], [A.x + z * a * 1.2 * s, yT - copa * (0.31 - a * 0.052)], [E[0] - Math.cos(ang) * b, E[1] - Math.sin(ang) * b], E], d, 5, 3.6 * s, r, -1, dentro(k, y0, 1)); reparto(copaN, t, a === 3 ? [0.5, 0.74] : [0.56, 0.78], copa * 0.23, d, 2 * s, r, 1);
  }
  const enCopa = (x, y, m = 0.97) => { const X = (x - cx) / an, Y = (yT - y) / (copa - 10); if (Y < 0.08 || Y > 1) return false; if (Y < 0.34 && Math.abs(X) < 0.28 - Y * 0.45) return false; const o = Math.atan2(Y - 0.42, X), lob = 1 + 0.06 * Math.sin(o * 7 + 0.8) + 0.04 * Math.sin(o * 11 + 2); return Math.abs(X) < Math.sqrt(Math.max(0, 1 - ((Y - 0.42) / (Y < 0.42 ? 0.45 : 0.58)) ** 2)) * m * lob; };
  const area = (an * copa) / (193 * 217); coloniza(copaN, reparte(Math.round(290 * area), (x, y) => y > 24 * s && enCopa(x, y, 0.86), [cx - an, 6, cx + an, yT], r), { paso: 4.8, mata: 9, alcance: 56, desde: 60 * s, cada: 5, lejos: 11, sube: -0.2 });
  termina(copaN, grueso(y0), 0.5, 0.047);

  // raíces: igual, hacia abajo; mientras cruzan la fila de texto no salen del pasillo central
  const RAIZ = [[6, 0.5, 80], [40, 0.47, 60], [82, 0.39, 36], [114, 0.24, 14]], raizN = [], q = azar(20261 + (84 + 14 * Math.round(330 * area)) * 0x6d2b79f5); // con su propio azar: así no cambian cuando se toca la copa
  for (let k = -3; k <= 3; k++) {
    const a = Math.abs(k), z = Math.sign(k) || 1, d = SITIO.indexOf(k), [dx, hy, g] = RAIZ[a], A = hilo(k, y1), E = [cx + z * Math.min(an - 4, dx * ancho) + (q() - 0.5) * 14, yR + raiz * hy + (q() - 0.5) * 12], ang = rad(z < 0 ? 180 - g : g), b = (22 + a * 13) * s;
    const t = brazo(raizN, [[A.x, A.y], [cx + k * 8.6 * s, yR + 6 - a * 2], [E[0] - Math.cos(ang) * b, Math.max(yR + 11, E[1] - Math.sin(ang) * b)], E], d, 5, 4.4 * s, q, -1, dentro(k, y1, -1)); reparto(raizN, t, [0.62, 0.82], raiz * 0.3, d, 2.6 * s, q, 0);
  }
  const enTierra = (x, y) => { const X = Math.abs(x - cx), Y = (y - yR) / (raiz - 6); if (Y > 1) return false; if (Y < 0.02) return y > yG + 18 && X < 27 * s; return X < an * (1.02 - 0.55 * Y ** 1.7); };
  coloniza(raizN, reparte(Math.round((430 * an * raiz) / (193 * 163)), enTierra, [cx - an, yG, cx + an, H], q), { paso: 4.2, mata: 6.6, alcance: 44, desde: 60 * s, cada: 4, lejos: 9, sube: 0.15 });
  termina(raizN, grueso(y1), 0.38);

  return { W, H, cx, s, yT, yR, yG, y0, y1, por, eje, medio, grueso, hilo, copa: copaN, raices: raizN, hojas: brotar(copaN, reparte(Math.round(150 * area), (x, y) => y > 26 * s && enCopa(x, y, 0.88), [cx - an, 6, cx + an, yT], r), { W, cx, s, copa, yT, an }, r) };
}

/**
 * Las hojas, en tres planos: 0 el fondo (tapan los huecos y dan espesor), 1 detrás de las ramas y 2 delante. Nacen en las puntas y, alternas, por las
 * ramas finas; miran hacia fuera, se vencen un poco por su peso y ninguna se pone encima de otra de su plano: por eso se distinguen una a una.
 */
function brotar(nodos, huecos, { W, cx, s, copa, yT, an }, r) {
  const cy = yT - copa * 0.24, out = [], cerca = (x, y) => { let m = 1e9, q = nodos[0]; for (const n of nodos) { const v = (n.x - x) ** 2 + (n.y - y) ** 2; if (v < m) { m = v; q = n; } } return q; };
  const cabe = (x, y, plano, hueco) => out.every((h) => h.plano !== plano || (h.mx - x) ** 2 + (h.my - y) ** 2 > ((hueco * (h.L + 24 * s)) / 2) ** 2);
  const pon = (x, y, a, L, plano, d, l, hueco, tallo) => {
    const T = L * 1.1 + tallo, fuera = () => x + Math.cos(a) * T < 8 || x + Math.cos(a) * T > W - 8 || y + Math.sin(a) * T < 4; for (let n = 0; n < 6 && fuera(); n++) a += (Math.cos(a) > 0 ? 0.3 : -0.3); if (fuera()) return false; // ninguna se sale: la que no cabe se deja caer
    const bx = x + Math.cos(a) * tallo, by = y + Math.sin(a) * tallo, mx = bx + Math.cos(a) * L * 0.45, my = by + Math.sin(a) * L * 0.45; if (hueco && !cabe(mx, my, plano, hueco)) return false;
    const X = (mx - cx) / an, Y = (my - (yT - copa * 0.5)) / (copa * 0.56), bulto = Math.sqrt(Math.max(0, 1 - X * X * 0.8 - Y * Y * 0.8)); // la copa entera es una bola: su lado de arriba a la izquierda recibe más luz
    out.push({ x: bx, y: by, tx: x, ty: y, mx, my, a, L, w: 0.23 + r() * 0.05, curva: (r() - 0.5) * 0.2, dobla: 0.3 + r() * 0.2, giro: (r() - 0.5) * 1.5, cae: (r() - 0.35) * 0.7, d, l, plano, z: r(), v: r(), sol: 0.86 + 0.3 * (bulto * 0.5 - 0.3 * X - 0.42 * Y) }); return true;
  };
  const lado = {}, fino = nodos.map((q, i) => ({ q, i })).filter(({ q }) => q.p >= 0 && q.l > 52 * s && (!q.h || q.r < 2.6)).sort((a, b) => (a.q.h ? 1 : 0) - (b.q.h ? 1 : 0) || b.q.l - a.q.l);
  for (const { q, i } of fino) {
    const p = nodos[q.p], punta = !q.h, dir = Math.atan2(q.y - p.y, q.x - p.x), sale = Math.atan2(q.y - cy, q.x - cx), z = punta ? 0 : -(lado[i] || (r() < 0.5 ? 1 : -1)); let a = dir + (punta ? (r() - 0.5) * 0.4 : z * (0.7 + r() * 0.35)); const dif = ((sale - a + Math.PI * 5) % TAU) - Math.PI; a += dif * 0.24; a += Math.cos(a) * 0.16;
    const L = s * (punta ? 22 + r() * 9 : 17 + r() * 10), plano = punta ? (r() < 0.7 ? 2 : 1) : r() < 0.5 ? 2 : 1; if (punta && r() < 0.45) { const m = r() < 0.5 ? 1 : -1; pon(q.x, q.y, dir + m * (0.75 + r() * 0.4), s * (9 + r() * 5), 2, q.d, q.l + 20, 0.3, 1.5); }
    const nace = (pl, k, hueco) => pon(q.x, q.y, a, L * k, pl, q.d, q.l, hueco, L * k * 0.13); if (nace(plano, 1, plano === 2 ? 0.46 : 0.42) || (punta && (nace(3 - plano, 1, 0.42) || nace(1, 0.72, 0.2)))) { let k = i; for (let n = 0; n < 5 && k >= 0; n++) { lado[k] = z || 1; k = nodos[k].p; } }
  }
  for (const f of huecos) { const q = cerca(f.x, f.y), a = Math.atan2(f.y - cy, f.x - cx) + (r() - 0.5) * 1.2; pon(f.x - Math.cos(a) * 12 * s, f.y - Math.sin(a) * 12 * s, a, s * (24 + r() * 10), 0, q.d, Math.max(30, q.l), 0, 0); }
  return out;
}
