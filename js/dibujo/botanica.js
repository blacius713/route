// La planta entera en el taller: qué trozos hay, a qué altura queda cada uno y cuánta luz lleva cada día. La de neón sigue en pintor.js.
import { crecer, SITIO, ALTO, azar } from './arbol.js';
import { suave, aRgb } from './color.js';
import { lienzo } from './follaje.js';
import { taller } from './taller.js';
import { materia, degradado } from './materia.js';

const BAJO = 34, COPA0 = 0.56, RAIZ0 = 0.43, mix = (a, b, t) => a + (b - a) * t, sat = (v) => Math.min(1, Math.max(0, v));
let esqueleto = { k: '' }; const crecida = (m) => { const k = JSON.stringify(m); if (esqueleto.k !== k) { const a = crecer(m); poda(a.raices, 13 * a.s); poda(a.copa, 7 * a.s); esqueleto = { k, a: { ...a, pelos: raicillas(a) } }; } return esqueleto.a; };
/** Marca las ramitas que se quedaron en un muñón: en una planta con volumen parecerían espinas. */
function poda(nodos, minimo) { const base = []; nodos.forEach((n, i) => { if (n.brazo || n.p < 0) return; const p = nodos[n.p], b = (base[i] = p.brazo ? i : base[n.p]), q = nodos[b], r = nodos[q.p]; n.corta = q.fin + Math.hypot(q.x - r.x, q.y - r.y) < minimo; }); }
/** Raicillas finas como un pelo, que buscan hacia abajo y hacia fuera. */
function raicillas({ raices, cx, s, H, W, yG }) {
  const r = azar(3307), out = [], salen = raices.filter((n) => n.p >= 0 && n.l > 46 * s && !n.corta); let falta = 0;
  for (const n of salen) {
    falta += Math.hypot(n.x - raices[n.p].x, n.y - raices[n.p].y); if (falta < 6.5 * s) continue; falta = r() * 2; const p = raices[n.p], dir = Math.atan2(n.y - p.y, n.x - p.x) + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), N = 5 + ((r() * 9) | 0); let x = n.x, y = n.y, a = dir, g = (r() - 0.5) * 0.1, t = 0.5 * s + r() * 0.12;
    for (let i = 0; i < N; i++) { a += g + (r() - 0.5) * 0.5; const d = Math.atan2(Math.sin(1.35 - a), Math.cos(1.35 - a)); a += d * 0.07; const bx = x + Math.cos(a) * 3.4 * s, by = y + Math.sin(a) * 3.4 * s; if (by > H - 2 || bx < 5 || bx > W - 5 || by < yG + 12) break; out.push({ ax: x, ay: y, bx, by, ra: t * (1 - i / N) + 0.14, rb: t * (1 - (i + 1) / N) + 0.14, l: n.l + i * 3, d: n.d, n }); x = bx; y = by; }
  } return out;
}
/** Cuánta luz lleva el hilo de un día a una altura del tronco: de su raíz a su rama, sin saltos. */
const encendido = (vida, k, y, A) => { const t = (y - A.y0) / (A.y1 - A.y0), [h, m, r] = [vida.hojas[k], vida.tronco[k], vida.raices[k]].map((v) => v / 3); return mix(mix(h, m, suave(t / 0.34 + 0.32)), r, suave((t - 0.7) / 0.46)); };

/** El resplandor de lo encendido, detrás de todo. Va suelto y pequeño: no tiene detalle que perder. */
function halo({ EB, ZC }, { an, al }, mat, k) {
  const c = lienzo(an, al), x = c.getContext('2d'), im = x.createImageData(an, al), P = im.data; for (let o = 0; o < an * al; o++) { const m = Math.max(EB[o * 3], EB[o * 3 + 1], EB[o * 3 + 2]); if (m < 1e-5) continue; for (let n = 0; n < 3; n++) P[o * 4 + n] = (EB[o * 3 + n] / m) ** 0.5 * 255; P[o * 4 + 3] = (1 - Math.exp(-m * k)) * 255; } x.putImageData(im, 0, 0); return c;
}

export function planta({ W, copa, filas, raiz, suelo, vida, colores, estilo, d }) {
  const A = crecida({ W, copa, filas, raiz, suelo }), mat = materia(estilo, colores, d), T = taller({ W, arriba: ALTO, alto: A.H + BAJO, d, mat }), { H, cx, s, yT, yG, y0, y1 } = A;
  const gC = (l) => (l < 0 ? mix(COPA0, RAIZ0, -l / (y1 - y0)) : COPA0 + (1 - COPA0) * Math.min(1, l / (205 * s))), gR = (l) => (l < 0 ? mix(RAIZ0, COPA0, -l / (y1 - y0)) : RAIZ0 - RAIZ0 * Math.min(1, l / (200 * s)));
  const iR = (n, l) => (l < 0 ? encendido(vida, n.d, y1 + l, A) : mix(encendido(vida, n.d, y1, A), vida.raices[n.d] / 3, suave(l / 40)) * (n.brazo ? 1 : 0.35 + 0.65 * suave(vida.raices[n.d] / 3))), iC = (n, l) => (l < 0 ? encendido(vida, n.d, y0 - l, A) : mix(encendido(vida, n.d, y0, A), vida.hojas[n.d] / 3, suave(l / 60)) * (1 - 0.5 * suave((l - 50 * s) / (120 * s))) * (n.brazo ? 1 : 0.7));
  const zC = (k) => A.hilo(SITIO[k], y0).z, zR = (k) => A.hilo(SITIO[k], y1).z, dias = [0, 1, 2, 3, 4, 5, 6];
  /** Los tramos de un día, con su altura: junto al tronco, la de su hilo; luego, las de delante se acercan y las de detrás se alejan. */
  const tramos = (nodos, k, g, i, z0, y, signo, vale = () => true) => nodos.filter((n) => n.p >= 0 && n.d === k && !n.corta && vale(n)).flatMap((n) => {
    const p = nodos[n.p], m = n.brazo && n.l < 120 ? 3 : 1, alt = (l) => mix(z0 * A.medio(y), z0 > 0 ? 7 : -9, suave(l / 90)) + (n.brazo ? 0 : -1.5); return Array.from({ length: m }, (_, e) => { const u = e / m, v = (e + 1) / m, la = mix(p.l, n.l, u), lb = mix(p.l, n.l, v); return { ax: mix(p.x, n.x, u), ay: mix(p.y, n.y, u), az: alt(la), bx: mix(p.x, n.x, v), by: mix(p.y, n.y, v), bz: alt(lb), ra: mix(p.r, n.r, u), rb: mix(p.r, n.r, v), la: la * signo, lb: lb * signo, k, g: g(lb), i: i(n, lb), punta: !n.h && e === m - 1 }; });
  });
  const delante = (l) => l.sort((a, b) => b.az + b.ra * 2 - a.az - a.ra * 2);
  const ramas = (q, vale) => delante(dias.filter(q).flatMap((k) => tramos(A.copa, k, gC, iC, zC(k), y0, 1, vale))), raices = (q) => delante(dias.filter(q).flatMap((k) => tramos(A.raices, k, gR, iR, zR(k), y1, -1)));
  const atrasC = ramas((k) => zC(k) < 0), frenteC = ramas((k) => zC(k) >= 0), inicioA = ramas((k) => zC(k) < 0 && zC(k) > -0.45, (n) => n.brazo && n.l < 24), inicioF = ramas((k) => zC(k) >= 0, (n) => n.brazo && n.l < 24), atrasR = raices((k) => zR(k) < 0), frenteR = raices((k) => zR(k) >= 0);

  const pelos = A.pelos.map((t) => ({ ...t, az: -7, bz: -8, la: t.l, lb: t.l + 3, k: t.d, g: gR(t.l), i: iR(t.n, t.l) * 0.8 }));

  // Qué hojas se encienden: las de la punta primero, y las del límite a medias. Las de atrás reciben menos luz, y eso da la profundidad.
  const hojas = dias.flatMap((k) => { const l = A.hojas.filter((h) => h.d === k).sort((a, b) => b.l - a.l), hasta = [0, 0.42, 0.74, 1.15][vida.hojas[k]]; return l.map((h, n) => { const i = (hasta ? suave((hasta - n / l.length) * 4 + 0.3) : 0) * [0.55, 0.88, 1][h.plano]; return { ...h, i, g: Math.min(1, Math.max(mix(0.79, 0.765, i), gC(h.l)) + (h.v - 0.4) * 0.04), alt: [-17, -8.5, 6][h.plano] + h.z * 5 }; }); });
  const plano = (n) => hojas.filter((h) => h.plano === n).sort((a, b) => b.z - a.z), P = [plano(0), plano(1), plano(2)];
  const rabos = (l) => l.map((h) => ({ ax: h.tx, ay: h.ty, az: h.alt - 1, bx: h.x + Math.cos(h.a) * 1.5, by: h.y + Math.sin(h.a) * 1.5, bz: h.alt - 0.5, ra: 0.62 * s, rb: 0.55 * s, la: 0, lb: 3, k: h.d, g: h.g, i: h.i * 0.8 }));

  const hilos = (y) => { const r = A.grueso(y), m = A.medio(y), g = mix(COPA0, RAIZ0, A.por(y)), l = []; for (const k of dias) { const a = A.hilo(SITIO[k], y), b = A.hilo(SITIO[k], y + 0.5), v = (b.x - a.x) * 2, cs = 1 / Math.hypot(1, v); if (a.z > -0.7) l.push({ k, x: a.x, z: a.z * m, cs, sn: v * cs, g, i: encendido(vida, k, y, A) }); } l.r = r; return l; };
  const zona = { cx, mitad: 33 * s, y0: y0 - 4, y1: y1 + 4 }, entre = (a, b, c, e) => (y) => suave((y - a) / (b - a)) * (1 - suave((y - c) / (e - c)));

  const yb = Math.ceil(yT + 96), capas = [T.capa('atras', -ALTO, yb), T.capa('base', Math.floor(y0 - 40), H + BAJO), T.capa('delante', -ALTO, yb)], [KA, KB, KD] = capas, baja = (y) => 1 - suave((y - y0 + 18) / 26); // la parte de la rama que va dentro del tronco se funde con él
  const todo = (A1, B, D) => {
    T.hojas(D, P[2]); T.tubos(D, rabos(P[2])); T.tubos(D, frenteC, baja);
    T.trenza(B, zona, hilos, entre(y0 + 6, y0 + 19, y1 - 19, y1 - 6)); T.tubos(B, frenteR); T.tubos(B, inicioF); T.trenza(B, zona, hilos, entre(y0 - 3, y0 + 6, y1 - 6, y1 + 3)); T.tubos(B, inicioA, (y) => suave((y - y0 + 20) / 18)); T.tubos(B, atrasR); T.tubos(B, pelos);
    T.hojas(A1, P[1]); T.tubos(A1, rabos(P[1])); T.tubos(A1, atrasC); T.hojas(A1, P[0]);
  };
  todo(); const B = T.boceto(); todo(KA, KB, KD); const [a, b, f] = capas.map(T.revela);

  // tierra: una línea que se pierde a los lados
  const tierra = (x) => yG + 3.5 - 6.5 * Math.exp(-(((x - cx) / (70 * s)) ** 2)), x = b.x, l = x.createLinearGradient(0, 0, W, 0), tinta = { dia: '40,46,42', acero: '214,228,240' }[estilo] || '205,214,206'; for (let i = 0; i <= 10; i++) l.addColorStop(i / 10, `rgba(${tinta},${((estilo === 'dia' ? 0.42 : 0.3) * Math.sin((Math.PI * i) / 10) ** 2.2).toFixed(3)})`);
  x.save(); x.setTransform(d, 0, 0, d, 0, -b.y0 * d); x.globalCompositeOperation = 'destination-over'; x.beginPath(); for (let v = 0; v <= W; v += 6) x.lineTo(v, tierra(v)); x.strokeStyle = l; x.lineWidth = 1; x.stroke(); x.restore();

  // por dónde sube la savia de cada día
  const caminos = dias.map((k) => { const sube = (q) => { let n = q.findIndex((v) => v.p < 0 && v.d === k); const o = []; while (n >= 0) { if (q[n].l >= 0) o.push(q[n]); n = q[n].guia; } return o; }, z = []; for (const n of sube(A.raices).reverse()) z.push([n.x, n.y, gR(n.l), 0.25 + 0.75 * iR(n, n.l)]); for (let y = y1; y > y0; y -= 4) { const h = A.hilo(SITIO[k], y); z.push([h.x, y, mix(COPA0, RAIZ0, A.por(y)), (0.25 + 0.75 * encendido(vida, k, y, A)) * suave((h.z + 0.1) / 0.4)]); } for (const n of sube(A.copa)) z.push([n.x, n.y, gC(n.l), 0.25 + 0.75 * iC(n, n.l)]); return { z, vivo: vida.hojas[k] + vida.tronco[k] + vida.raices[k] > 0 }; });
  const luces = estilo === 'noche' ? [{ c: halo(B, T, mat, 2.1), clase: 'luces', y0: -ALTO, alto: H + ALTO + BAJO, op: 1 }] : [];
  // el color de la luz que corre por dentro, según la altura; en el metal es un reflejo, casi blanco
  const bolas = degradado(colores, 24).map(([, c, h]) => [[0.97, 0.3, 1], [0.86, 0.8, 0.75], [0.7, 1, 0.2], [0.7, 1, 0]].map(([l, k, al]) => `rgba(${aRgb([l, c * k * (estilo === 'acero' ? 0.35 : 1), h]).join(',')},${al})`));
  return { capas: [...luces, a, b, f].map(({ c, clase, y0: y, alto, op = 1 }) => ({ c, clase, y0: y, alto, op })), caminos, bolas, A: { W, H, yT, y0 }, k: 1 };
}
