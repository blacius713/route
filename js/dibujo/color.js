// Mezclas de color para el ojo, no para el ordenador (OKLCH). Entre dos colores se pasa por los tonos de en medio
// (violeta, rosa, naranja, oro, lima, verde) en vez de por un gris o un marrón, así que ningún cambio se ve como un corte.
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** '#RRGGBB' -> [claridad 0-1, croma, tono en grados] */
export function aOklch(hex) {
  const n = String(hex).replace('#', ''), [r, g, b] = [0, 2, 4].map((i) => lin((parseInt(n.slice(i, i + 2), 16) || 0) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}
function lineal(L, C, H) {
  const h = (H * Math.PI) / 180, a = C * Math.cos(h), b = C * Math.sin(h), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const cabe = (v) => v.every((x) => x > -0.0006 && x < 1.0006);
/** La viveza más alta que la pantalla puede enseñar con esa claridad y ese tono. Se busca al detalle: a saltos, un degradado saldría a rayas. */
export function tope(L, H, C = 0.4) { if (cabe(lineal(L, C, H))) return C; let a = 0, b = C; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (cabe(lineal(L, m, H))) a = m; else b = m; } return a; }
/** Al revés, en 0-255. Lo que no cabe en la pantalla pierde viveza, pero no cambia de tono. Si el tope ya se sabe, se puede dar. */
export const aRgb = ([L, C, H], t = tope(L, H, C)) => lineal(L, Math.min(C, t), H).map((x) => Math.round(255 * gam(Math.min(1, Math.max(0, x)))));
/** Lo mismo sin pasar a la pantalla: luz de verdad, para hacer cuentas con ella. */
export const aLineal = ([L, C, H]) => lineal(L, Math.min(C, tope(L, H, C)), H).map((x) => Math.max(0, x));
/** Mezcla por el camino corto del círculo de color. Un gris no tiene tono: toma el del otro. */
export function mezcla(a, b, t) {
  const ha = a[1] < 0.03 ? b[2] : a[2], hb = b[1] < 0.03 ? a[2] : b[2], d = ((hb - ha + 540) % 360) - 180;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ha + d * t];
}
export const suave = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** De paradas [[posición 0-1, color], …] a n colores seguidos, sin esquinas en los cambios. */
export function rampa(paradas, n = 128) {
  return Array.from({ length: n }, (_, i) => { const g = i / (n - 1); let k = 0; while (k < paradas.length - 2 && g > paradas[k + 1][0]) k++; const [a, ca] = paradas[k], [b, cb] = paradas[k + 1]; return mezcla(ca, cb, suave((g - a) / (b - a || 1))); });
}
