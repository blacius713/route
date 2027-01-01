// El río de «Hojas en el río»: las ondas y las hojas que se lleva el agua.
/** La hoja de la planta, en trazos: entera, la mitad en sombra, el nervio y las venas. */
const HOJA = {
  toda: 'M0 0C.8-12.500 19.500-11 34-1.500C20.500 8 1.600 11 0 0Z', baja: 'M0 0C1.600 11 20.500 8 34-1.500Q16-2.500 0 0Z', nervio: 'M-2.500.4Q15-2.600 31.500-1.600',
  venas: 'M5.500-.9Q8-4.600 11.500-7.300M11-1.600Q14-5 18.500-7.200M16.500-2Q19.500-4.700 24-5.900M22-2Q24.500-3.500 28-4.100M5.500-.9Q8.500 2.300 12.500 4.800M11-1.600Q14.500 1.300 19.500 3.400M16.500-2Q20 .3 24.500 1.700',
};
/** Una hoja que se lleva el agua. `x`, `y`: dónde se suelta, en píxeles del río. */
export function alAgua(rio, x, y) {
  if (!rio || rio.querySelectorAll('.rio-h').length > 14) return; const e = document.createElement('i'), v = Math.random(); e.className = 'rio-h'; e.style.cssText = `--x:${Math.round(x)}px;--y:${Math.round(y)}px;--lejos:${Math.round(rio.clientWidth - x + 60)}px;--g:${Math.round(v * 60 - 30)}deg;--t:${(9 + v * 5).toFixed(1)}s`;
  e.innerHTML = `<svg viewBox="-8 -11 44 20" width="54" height="25"><path class="t" d="M-7 2.500Q-3 .8 1 0"/><path d="${HOJA.toda}"/><path class="s" d="${HOJA.baja}"/><path class="n" d="${HOJA.venas}"/><path class="v" d="${HOJA.nervio}"/></svg>`; rio.append(e); setTimeout(() => e.remove(), (9 + v * 5) * 1000 + 200);
}
export const rio = () => `<svg class="rio-o" viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true">${[40, 78, 112, 142, 168, 190].map((y, i) => `<path style="--i:${i}" d="M-200 ${y}q25 -${9 - i} 50 0${'t50 0'.repeat(14)}"/>`).join('')}</svg>`;
