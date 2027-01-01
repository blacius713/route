// Los anillos de las prácticas: como los de un tronco cortado. Se encienden de dentro afuera al coger aire y se apagan al soltarlo.
import { azar } from './arbol.js';
import { HOJA } from './corona.js';
const N = 9, P = 26; let hecho = '';

/** Un SVG que se mueve solo con la variable --aire, de 0 (vacío) a 1 (lleno). */
export function anillos() {
  if (hecho) return hecho; const r = azar(23), ondas = [[2, 0.036], [3, 0.026], [5, 0.012]].map(([k, a]) => [k, a, r() * 6.283]); let radio = 15, h = '';
  for (let i = 0; i < N; i++) {
    const punto = (j) => { const t = (j / P) * 2 * Math.PI, q = radio * (1 + ondas.reduce((s, [k, a, f]) => s + a * Math.sin(k * t + f + i * 0.17), 0)); return [150 + q * Math.cos(t), 150 + q * Math.sin(t)]; };
    const l = Array.from({ length: P }, (_, j) => punto(j)), f = (x) => x.toFixed(1); let d = 'M' + l[0].map(f).join(' ');
    for (let j = 0; j < P; j++) { const a = l[(j - 1 + P) % P], b = l[j], c = l[(j + 1) % P], e = l[(j + 2) % P]; d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }
    h += `<path d="${d}Z" style="--i:${i}"/>`; radio += 11.5 + r() * 7; // unos años crece más y otros menos
  }
  return (hecho = `<div class="an-halo"></div><svg class="anillos" viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="4.5"/>${h}</svg>`);
}

/** Una hoja que se lleva el agua. `x`, `y`: dónde se suelta, en píxeles del río. */
export function alAgua(rio, x, y) {
  if (!rio || rio.querySelectorAll('.rio-h').length > 14) return; const e = document.createElement('i'), v = Math.random(); e.className = 'rio-h'; e.style.cssText = `--x:${Math.round(x)}px;--y:${Math.round(y)}px;--lejos:${Math.round(rio.clientWidth - x + 60)}px;--g:${Math.round(v * 60 - 30)}deg;--t:${(9 + v * 5).toFixed(1)}s`;
  e.innerHTML = `<svg viewBox="-8 -11 44 20" width="54" height="25"><path class="t" d="M-7 2.500Q-3 .8 1 0"/><path d="${HOJA.toda}"/><path class="s" d="${HOJA.baja}"/><path class="n" d="${HOJA.venas}"/><path class="v" d="${HOJA.nervio}"/></svg>`; rio.append(e); setTimeout(() => e.remove(), (9 + v * 5) * 1000 + 200);
}
export const rio = () => `<svg class="rio-o" viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true">${[40, 78, 112, 142, 168, 190].map((y, i) => `<path style="--i:${i}" d="M-200 ${y}${'q25 -' + (9 - i) + ' 50 0t50 0'.repeat(1) + 't50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0'}"/>`).join('')}</svg>`;
