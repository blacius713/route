// La corona del foco: el tiempo son hojas alrededor de un tallo. Cada una vale un rato redondo (en un foco de 25, un minuto) y brota cuando le toca.
/** La misma hoja que en la planta: base redonda, punta alargada y doblada por el nervio. Las dos mitades van aparte, para que una reciba la luz y la otra quede a la sombra. */
export const HOJA = {
  toda: 'M0 0C.8-12.500 19.500-11 34-1.500C20.500 8 1.600 11 0 0Z', alta: 'M0 0C.8-12.500 19.500-11 34-1.500Q16-2.500 0 0Z', baja: 'M0 0C1.600 11 20.500 8 34-1.500Q16-2.500 0 0Z', nervio: 'M-2.500.4Q15-2.600 31.500-1.600',
  venas: 'M5.500-.9Q8-4.600 11.500-7.300M11-1.600Q14-5 18.500-7.200M16.500-2Q19.500-4.700 24-5.900M22-2Q24.500-3.500 28-4.100M5.500-.9Q8.500 2.300 12.500 4.800M11-1.600Q14.500 1.300 19.500 3.400M16.500-2Q20 .3 24.500 1.700',
};
const C = 150, R = 116;
/** Cuántas hojas: entre 12 y 36, para que cada una valga 15 s, 30 s, 1 min, 2 min… */
export function cuantas(min) { for (const s of [15, 30, 60, 120, 180, 240, 300, 600]) { const n = Math.round((min * 60) / s); if (n <= 36) return Math.max(12, n); } return 36; }
const punta = (v) => Math.min(1, Math.max(0, v)).toFixed(2);

/** `p`: parte del tiempo que ha pasado, de 0 a 1. */
export function corona(n, p = 0) {
  let h = '', b = ''; for (let i = 0; i < n; i++) {
    const g = -90 + ((i + 0.5) * 360) / n, a = (g * Math.PI) / 180, lado = i % 2 ? 1 : -1, giro = g + 90 + lado * 37 + ((i * 7) % 5 - 2) * 2.4, t = (giro * Math.PI) / 180, k = 0.94 + ((i * 5) % 7) * 0.02; // una hacia fuera y otra hacia dentro, todas mirando adelante, como en un laurel
    const luz = (0.42 * Math.cos(t) - 0.46 * Math.sin(t)) * -lado > 0 ? ['x', 'y'] : ['y', 'x']; // la mitad que mira arriba a la izquierda, de donde viene la luz, es la clara
    const pon = (d) => `<g transform="translate(${(C + R * Math.cos(a)).toFixed(1)} ${(C + R * Math.sin(a)).toFixed(1)}) rotate(${giro.toFixed(1)}) scale(${k.toFixed(2)} ${(k * -lado).toFixed(2)})"><g class="co-h" style="--f:${punta(p * n - i)}">${d}</g></g>`; // primero todas apagadas y encima las encendidas: así solo dan luz estas
    h += pon(`<path class="co-a" d="${HOJA.toda}"/>`); b += pon(`<g class="co-b"><path class="co-${luz[0]}" d="${HOJA.alta}"/><path class="co-${luz[1]}" d="${HOJA.baja}"/><path class="co-n" d="${HOJA.venas}"/><path class="co-v" d="${HOJA.nervio}"/></g>`);
  }
  return `<svg class="corona" viewBox="0 0 300 300" data-tic="corona" data-n="${n}" data-fijo="co${n}" aria-hidden="true"><defs><linearGradient id="co-g"><stop class="co-1"/><stop class="co-2" offset=".5"/><stop class="co-3" offset="1"/></linearGradient><linearGradient id="co-d"><stop class="co-4"/><stop class="co-5" offset=".5"/><stop class="co-6" offset="1"/></linearGradient></defs>
    <circle class="co-t" cx="${C}" cy="${C}" r="${R}"/><circle class="co-l" cx="${C}" cy="${C}" r="${R}" pathLength="100" stroke-dasharray="${Math.max(0.01, p * 100).toFixed(2)} 100" transform="rotate(-90 ${C} ${C})"/><g>${h}</g><g class="co-hs">${b}</g></svg>`;
}
/** La pone al día sin volver a dibujarla: solo toca las hojas que cambian. */
export function ponCorona(svg, p) {
  if (!svg) return; const n = +svg.dataset.n, l = svg.querySelectorAll('.co-h'), linea = svg.querySelector('.co-l');
  svg.classList.toggle('salto', Math.abs(p * 100 - parseFloat(linea.getAttribute('stroke-dasharray'))) > 1); // solo se anima cuando pega un salto: animar cada segundo tendría al móvil repintando el foco entero
  for (let i = 0; i < l.length; i++) { const f = punta(p * n - (i % n)); if (l[i].style.getPropertyValue('--f') !== f) l[i].style.setProperty('--f', f); }
  linea.setAttribute('stroke-dasharray', Math.max(0.01, p * 100).toFixed(2) + ' 100');
}
