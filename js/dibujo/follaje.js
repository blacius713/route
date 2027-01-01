// Las hojas, punto a punto, como el tronco. Cada una es una lámina doblada por el nervio y girada a su manera: su ancho, su luz, su brillo
// y sus nervios salen de esa forma, y por eso no hay dos iguales aunque solo haya un dibujo de hoja.
// Se pintan de delante atrás: lo que queda tapado no se calcula, y cada hoja deja su sombra a las que tiene debajo.
const N = 96, PERFIL = new Float32Array(N + 2); for (let i = 0; i <= N; i++) { const u = i / N; PERFIL[i] = 3.02 * u ** 0.6 * (1 - u) ** 1.1; } // medio ancho a lo largo del nervio: base redonda y punta alargada
const LX = -0.46, LY = -0.42, LZ = 0.78, BX = -0.244, BY = -0.223, BZ = 0.944; // de dónde viene la luz (la misma que en el tronco) y hacia dónde se ve el brillo
export const TONOS = 48; // cuántas claridades trae la tabla de color de cada hoja

/** Un lienzo que vale en cualquier hilo. */
export const lienzo = (w, h) => { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const mix = (a, b, t) => a + (b - a) * t;

/**
 * Un plano de hojas, con `d` puntos por píxel. Cada hoja: x,y dónde nace · a hacia dónde mira · L largo · w medio ancho ·
 * curva cuánto se tuerce el nervio · dobla, giro y cae los ángulos de la lámina · i encendida 0-1 · sol luz que le toca por su sitio · tabla sus colores.
 * Devuelve las hojas y, aparte y a mitad de tamaño, la sombra que dejan en lo que haya debajo; las dos empiezan a la altura y0.
 */
export function follaje(hojas, { W, d, s, fino = true }) {
  let y0 = 1e6, y1 = -1e6; for (const h of hojas) { const p = h.y + Math.sin(h.a) * h.L, m = h.w * h.L + 8 * s; y0 = Math.min(y0, h.y - m, p - m); y1 = Math.max(y1, h.y + m, p + m); } y0 = Math.round(Math.floor(y0) * d) / d; // a puntos enteros, o al ponerlas en su sitio se emborronarían
  const an = Math.round(W * d), al = Math.ceil((y1 - y0) * d), c = lienzo(an, al), im = c.getContext('2d').createImageData(an, al), P = im.data;
  const e = d / 2, an2 = Math.ceil(W * e) + 2, al2 = Math.ceil((y1 - y0) * e) + 2, S = new Float32Array(an2 * al2);
  const ancho = [0, 0], ny0 = [0, 0], ny1 = [0, 0], nz0 = [0, 0], nz1 = [0, 0], filo = [0, 0];
  for (const h of hojas) {
    const { x, y, L, i, sol, tabla: T } = h, ca = Math.cos(h.a), sa = Math.sin(h.a), curva = h.curva * L * 4, arco = 0.8, cx = curva * 0.25;
    for (const m of [0, 1]) { // las dos mitades, con su ancho y su inclinación
      const z = m ? 1 : -1, v = h.dobla + z * h.giro; ancho[m] = h.w * L * Math.max(0.2, Math.cos(v - arco / 2)); ny0[m] = -z * Math.sin(v); nz0[m] = Math.cos(v); ny1[m] = -z * Math.sin(v - arco) - ny0[m]; nz1[m] = Math.cos(v - arco) - nz0[m];
      filo[m] = Math.max(0, (-z * sa * LX + z * ca * LY) / 0.62);
    }
    const arriba = -ancho[0] + Math.min(0, cx) - 0.6, abajo = ancho[1] + Math.max(0, cx) + 0.6, ex = [0, L * ca, arriba * -sa, L * ca - arriba * sa, abajo * -sa, L * ca - abajo * sa], ey = [0, L * sa, arriba * ca, L * sa + arriba * ca, abajo * ca, L * sa + abajo * ca];
    const j0 = Math.max(0, Math.floor((y - y0 + Math.min(...ey)) * d)), j1 = Math.min(al - 1, Math.ceil((y - y0 + Math.max(...ey)) * d)), base = mix(0.37, 0.63, i) * sol, pares = L > 21 ? 7 : 6, conNervios = fino && L * d > 34, nervio = fino ? Math.min(0.75, 0.3 + L * 0.014) : 0, sombra = mix(0.7, 0.5, i);
    for (let j = j0; j <= j1; j++) {
      const dy = (j + 0.5) / d + y0 - y; let lo = -1e6, hi = 1e6; // de dónde a dónde cruza la hoja esta línea
      if (Math.abs(ca) > 1e-4) { const p = (-dy * sa) / ca, q = (L - dy * sa) / ca; lo = Math.min(p, q); hi = Math.max(p, q); } else if (dy * sa < 0 || dy * sa > L) continue;
      if (Math.abs(sa) > 1e-4) { const p = (dy * ca - abajo) / sa, q = (dy * ca - arriba) / sa; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); } else if (dy * ca < arriba || dy * ca > abajo) continue;
      const i0 = Math.max(0, Math.ceil((x + lo) * d - 0.5)), i1 = Math.min(an - 1, Math.floor((x + hi) * d - 0.5)), sj = Math.max(0, j / 2 - 0.25), s0 = (sj | 0) * an2, sf = sj - (sj | 0);
      for (let k = i0; k <= i1; k++) {
        const o = (j * an + k) * 4, ya = P[o + 3]; if (ya > 251) continue;
        const dx = (k + 0.5) / d - x, X = dx * ca + dy * sa, u = X / L; if (u <= 0 || u >= 1) continue;
        const p = u * N, q = p | 0, wp = PERFIL[q] + (PERFIL[q + 1] - PERFIL[q]) * (p - q), Y = dy * ca - dx * sa - curva * u * (1 - u), m = Y < 0 ? 0 : 1, ay = Y < 0 ? -Y : Y, w = wp * ancho[m], borde = w - ay; let A = borde * d + 0.5; if (A <= 0) continue; if (A > 1) A = 1;
        const t = ay < w ? ay / w : 1; let nx = -(h.cae + (u - 0.4) * 0.55), extra = 0;
        if (conNervios) { const f = u * pares - t * (1.5 - 0.35 * t), r = f - Math.round(f), raya = 1 - Math.abs(r) * ((L / pares) * 1.05); nx += 8 * r * (1 - 2 * Math.abs(r)) * 0.1 * (1 - t * 0.6); if (raya > 0 && u > 0.05) extra = raya * raya * (1 - t * 0.75) * mix(0.03, 0.075, i); }
        const nz = (nz0[m] + nz1[m] * t) * (1 - nx * nx * 0.45), ny = ny0[m] + ny1[m] * t, X3 = nx * ca - ny * sa, Y3 = nx * sa + ny * ca, dif = Math.max(0, X3 * LX + Y3 * LY + nz * LZ); let esp = Math.max(0, X3 * BX + Y3 * BY + nz * BZ); esp *= esp; esp *= esp; esp *= esp; esp *= esp; // a la 16: un brillo ancho, de hoja encerada
        let l = base * (0.3 + 0.88 * dif) + extra + esp * mix(0.05, 0.1, i);
        if (i > 0.02) { const n = (ay / (0.34 * w + 0.6)) ** 2; l += i * ((0.2 / (1 + n + n * n * 0.6)) * (1 - 0.5 * u) + 0.05); } // la luz entra por el nervio y se apaga hacia el borde
        if (ay < nervio) l = mix(l, mix(0.5, 0.93, i) * Math.min(1.05, sol), (1 - ay / nervio) * mix(0.55, 0.95, i) * (1 - u * u * u));
        if (borde < 0.9) l += (1 - borde / 0.9) * filo[m] * mix(0.1, 0.16, i);
        const sk = k > 0 ? k / 2 - 0.25 : 0, si = s0 + (sk | 0), sg = sk - (sk | 0), sa0 = S[si] + (S[si + 1] - S[si]) * sg, sb0 = S[si + an2] + (S[si + an2 + 1] - S[si + an2]) * sg; l *= 1 - (sa0 + (sb0 - sa0) * sf) * sombra; l = l < 0.06 ? 0.06 : l > 0.98 ? 0.98 : l;
        const z = l * TONOS, b = (z | 0) * 3, f = z - (z | 0), v = ((255 - ya) / 255) * A; P[o] += (T[b] + (T[b + 3] - T[b]) * f) * v; P[o + 1] += (T[b + 1] + (T[b + 4] - T[b + 1]) * f) * v; P[o + 2] += (T[b + 2] + (T[b + 5] - T[b + 2]) * f) * v; P[o + 3] = ya + 255 * v;
      }
    }
    // su sombra, un poco hacia abajo y a la derecha, y difuminada
    const b = 4.2 * s, sx = x + 1.7 * s, sy = y - y0 + 2.8 * s, r0 = Math.max(0, Math.floor((sy + Math.min(...ey) - b) * e)), r1 = Math.min(al2 - 1, Math.ceil((sy + Math.max(...ey) + b) * e)), q0 = Math.max(0, Math.floor((sx + Math.min(...ex) - b) * e)), q1 = Math.min(an2 - 1, Math.ceil((sx + Math.max(...ex) + b) * e)), fuerza = mix(0.62, 0.5, i);
    for (let j = r0; j <= r1; j++) for (let k = q0; k <= q1; k++) {
      const dx = (k + 0.5) / e - sx, dy = (j + 0.5) / e - sy, u = (dx * ca + dy * sa) / L; if (u < -0.15 || u > 1.1) continue; const Y = dy * ca - dx * sa - (u > 0 && u < 1 ? curva * u * (1 - u) : 0), v = (PERFIL[u <= 0 ? 0 : u >= 1 ? N : (u * N) | 0] * ancho[Y < 0 ? 0 : 1] - Math.abs(Y) + b) / (2 * b); if (v <= 0) continue;
      const g = v >= 1 ? 1 : v * v * (3 - 2 * v), o = j * an2 + k; S[o] += (1 - S[o]) * g * fuerza;
    }
  }
  for (let o = 3; o < P.length; o += 4) { const a = P[o]; if (a && a < 255) { const k = 255 / a; P[o - 3] *= k; P[o - 2] *= k; P[o - 1] *= k; } }
  c.getContext('2d').putImageData(im, 0, 0);
  const n = lienzo(an2, al2), q = n.getContext('2d'), z = q.createImageData(an2, al2); for (let k = 0; k < S.length; k++) z.data[k * 4 + 3] = S[k] * 165; q.putImageData(z, 0, 0);
  return { c, sombra: n, y0 };
}
