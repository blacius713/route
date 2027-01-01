// Una línea en el tiempo con su banda de «lo normal». Sirve para la fuerza de un ejercicio y para el peso.
import { esc, entre } from '../nucleo/util.js';

const r1 = (n) => Math.round(n * 10) / 10;
const anchoTarjeta = () => entre(innerWidth, 320, 480) - 66; // lo que mide de verdad, para que la letra no se encoja

/**
 * puntos: [{v, et}] del más viejo al más nuevo; linea: la tendencia, con el mismo largo; banda: cuánto varía un día normal (en las mismas unidades).
 * sel: el punto elegido. Al tocar una columna se llama a `accion` con data-i.
 */
export function grafica({ puntos, linea, banda, sel, accion, formato, titulo, W = anchoTarjeta(), H = 180 }) {
  const n = puntos.length, ml = 8, mr = 44, mt = 30, mb = 24, todos = [...puntos.map((p) => p.v), ...linea.map((v) => v + banda), ...linea.map((v) => v - banda)]; let lo = Math.min(...todos), hi = Math.max(...todos); const aire = (hi - lo) * 0.08 || 1; lo -= aire; hi += aire;
  const x = (i) => ml + ((W - ml - mr) * i) / Math.max(1, n - 1), y = (v) => mt + (H - mt - mb) * (1 - (v - lo) / (hi - lo)), camino = (l) => l.map((v, i) => (i ? 'L' : 'M') + r1(x(i)) + ' ' + r1(y(v))).join('');
  const paso = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find((p) => (hi - lo) / p <= 4) || 1000, marcas = []; for (let v = Math.ceil(lo / paso) * paso; v < hi; v += paso) marcas.push(v);
  const s = Math.min(Math.max(sel ?? n - 1, 0), n - 1), p = puntos[s], tx = Math.min(Math.max(x(s), 62), W - 62), cada = Math.ceil(n / 5);
  return `<div class="graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}: ${puntos.map((q) => q.et + ', ' + formato(q.v)).join('; ')}">
    ${marcas.map((v) => `<path class="rejilla" d="M${ml} ${r1(y(v))}H${W - mr}"/><text x="${W - mr + 8}" y="${r1(y(v) + 4)}">${formato(v, true)}</text>`).join('')}
    <path class="banda" d="${camino(linea.map((v) => v + banda))}${linea.map((v, i) => [v - banda, i]).reverse().map(([v, i]) => 'L' + r1(x(i)) + ' ' + r1(y(v))).join('')}Z"/><path class="linea" d="${camino(linea)}"/>
    <path class="guia" d="M${r1(x(s))} ${mt - 6}V${H - mb}"/>${puntos.map((q, i) => `<circle class="punto-g ${i === s ? 'on' : ''}" cx="${r1(x(i))}" cy="${r1(y(q.v))}" r="${i === s ? 5.5 : 4}"/>`).join('')}
    <text class="val" x="${r1(tx)}" y="15" text-anchor="middle">${esc(p.et)}: ${formato(p.v)}</text>${puntos.map((q, i) => ((n - 1 - i) % cada === 0 ? `<text x="${r1(x(i))}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : 'middle'}">${esc(q.et)}</text>` : '')).join('')}
    ${puntos.map((q, i) => { const a = i ? (x(i - 1) + x(i)) / 2 : 0, b = i < n - 1 ? (x(i) + x(i + 1)) / 2 : W; return `<rect data-a="${accion}" data-i="${i}" x="${r1(a)}" y="0" width="${r1(b - a)}" height="${H}" fill="transparent"/>`; }).join('')}</svg></div>`;
}
