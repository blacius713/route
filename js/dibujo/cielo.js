// El cielo del día: un arco de las 7:00 a medianoche con lo que hay en el calendario y el sol en su sitio. Los colores los pone estilos/partes.css.
import { TIPOS_AGENDA } from '../nucleo/config.js';

const DESDE = 7 * 60, HASTA = 24 * 60; const r1 = (n) => Math.round(n * 10) / 10;
const ESTRELLAS = [[0.07, 0.42], [0.16, 0.16], [0.24, 0.5], [0.31, 0.08], [0.42, 0.3], [0.55, 0.04], [0.63, 0.34], [0.7, 0.12], [0.79, 0.46], [0.86, 0.2], [0.94, 0.5], [0.12, 0.7], [0.89, 0.72]];

export function cielo({ W, alto, eventos, ahora }) {
  const x0 = 22, x1 = W - 22, yb = alto - 12, yt = 13, h = yb - yt, c = (x1 - x0) / 2, R = (c * c + h * h) / (2 * h), cy = yt + R, T = Math.asin(c / R);
  const punto = (min, mas = 0) => { const f = Math.min(1, Math.max(0, (min - DESDE) / (HASTA - DESDE))), a = -T + 2 * T * f; return [r1(W / 2 + (R + mas) * Math.sin(a)), r1(cy - (R + mas) * Math.cos(a))]; };
  const arco = (a, b) => { const [ax, ay] = punto(a), [bx, by] = punto(b); return `M${ax} ${ay}A${r1(R)} ${r1(R)} 0 0 1 ${bx} ${by}`; };
  const d = new Date(ahora), min = d.getHours() * 60 + d.getMinutes(), noche = min < 7.5 * 60 || min >= 20.5 * 60, [sx, sy] = punto(min);
  const libre = (x) => Math.hypot(sx - x, sy - yb - 8) > 26; // la hora no se escribe debajo del sol ni de la luna
  const delDia = (t) => { const e = new Date(t); return e.getHours() * 60 + e.getMinutes(); };
  const tramos = eventos.filter((e) => !e.todoDia).map((e) => { let a = delDia(e.ini), b = delDia(e.fin); if (b <= a) b = HASTA; a = Math.max(DESDE, a); b = Math.max(a + 14, Math.min(HASTA, b)); return `<path class="tr ${b < min || e.hecho ? 'fue' : ''}" d="${arco(a, b)}" style="--c:${TIPOS_AGENDA[e.tipo].color}"/>`; }).join('');
  const marcas = Array.from({ length: 16 }, (_, i) => 8 + i).map((x) => { const largo = x % 6 === 0 ? 7 : 3.5, [ax, ay] = punto(x * 60, -7), [bx, by] = punto(x * 60, -7 - largo); return `<path class="mk ${x * 60 < min ? 'ya' : ''}" d="M${ax} ${ay}L${bx} ${by}"/>`; }).join(''); // una rayita por hora, como en la esfera de un reloj
  const astro = noche
    ? `<g transform="translate(${sx} ${sy})"><circle class="hueco" r="11"/><path class="lu" d="M4.500 3.400A6.800 6.800 0 1 1-1.900-6.500 5.300 5.300 0 0 0 4.500 3.400z"/></g>`
    : `<g transform="translate(${sx} ${sy})"><circle class="lz" r="17" opacity=".14"/><circle class="lz" r="11" opacity=".2"/><circle class="sol" r="6"/></g>`;
  return `<svg class="cielo-d" width="${W}" height="${alto}" viewBox="0 0 ${W} ${alto}" fill="none" stroke-linecap="round" aria-hidden="true">
    ${noche ? ESTRELLAS.map(([x, y], i) => `<circle class="es" cx="${r1(x * W)}" cy="${r1(y * alto)}" r="${i % 3 ? 0.7 : 1.1}" opacity="${0.2 + (i % 4) * 0.1}"/>`).join('') : ''}
    <path class="ar" d="${arco(DESDE, HASTA)}"/>${min > DESDE ? `<path class="ar ya" d="${arco(DESDE, min)}"/>` : ''}${marcas}${tramos}${astro}
    <g class="hm" text-anchor="middle">${libre(x0 + 2) ? `<text x="${x0 - 2}" y="${yb + 13}">7</text>` : ''}${libre(x1 - 4) ? `<text x="${x1 - 1}" y="${yb + 13}">24</text>` : ''}</g></svg>`;
}
