// El cielo del día: un arco de las 7:00 a medianoche con lo que hay en el calendario y el sol en su sitio.
import { TIPOS_AGENDA } from '../nucleo/config.js';

const DESDE = 7 * 60, HASTA = 24 * 60; const r1 = (n) => Math.round(n * 10) / 10;
const ESTRELLAS = [[0.07, 0.42], [0.16, 0.16], [0.24, 0.5], [0.31, 0.08], [0.42, 0.3], [0.55, 0.04], [0.63, 0.34], [0.7, 0.12], [0.79, 0.46], [0.86, 0.2], [0.94, 0.5], [0.12, 0.7], [0.89, 0.72]];

export function cielo({ W, alto, eventos, ahora }) {
  const x0 = 20, x1 = W - 20, yb = alto - 12, yt = 13, h = yb - yt, c = (x1 - x0) / 2, R = (c * c + h * h) / (2 * h), cy = yt + R, T = Math.asin(c / R);
  const punto = (min) => { const f = Math.min(1, Math.max(0, (min - DESDE) / (HASTA - DESDE))), a = -T + 2 * T * f; return [r1(W / 2 + R * Math.sin(a)), r1(cy - R * Math.cos(a))]; };
  const arco = (a, b) => { const [ax, ay] = punto(a), [bx, by] = punto(b); return `M${ax} ${ay}A${r1(R)} ${r1(R)} 0 0 1 ${bx} ${by}`; };
  const d = new Date(ahora), min = d.getHours() * 60 + d.getMinutes(), noche = min < 7.5 * 60 || min >= 20.5 * 60, [sx, sy] = punto(min);
  const libre = (x) => Math.hypot(sx - x, sy - yb - 8) > 26; // la hora no se escribe debajo del sol ni de la luna
  const delDia = (t) => { const e = new Date(t); return e.getHours() * 60 + e.getMinutes(); };
  const tramos = eventos.filter((e) => !e.todoDia).map((e) => { let a = delDia(e.ini), b = delDia(e.fin); if (b <= a) b = HASTA; a = Math.max(DESDE, a); b = Math.max(a + 16, Math.min(HASTA, b)); return `<path d="${arco(a, b)}" stroke="${TIPOS_AGENDA[e.tipo].color}" stroke-width="7" ${b < min || e.hecho ? 'opacity=".42"' : ''}/>`; }).join('');
  const marcas = [12, 18].map((x) => { const [mx, my] = punto(x * 60); return `<circle cx="${mx}" cy="${my}" r="1.6" fill="rgba(255,255,255,.4)"/>`; }).join('');
  const astro = noche
    ? `<g transform="translate(${sx} ${sy})"><circle r="15" fill="rgba(200,215,255,.1)"/><path d="M4.500 3.400A6.800 6.800 0 1 1-1.900-6.500 5.300 5.300 0 0 0 4.500 3.400z" fill="#DCE6FF"/></g>`
    : `<g transform="translate(${sx} ${sy})"><circle r="17" fill="rgba(255,200,110,.12)"/><circle r="11" fill="rgba(255,200,110,.2)"/><circle r="6.500" fill="#FFD487"/></g>`;
  return `<svg class="cielo-d" width="${W}" height="${alto}" viewBox="0 0 ${W} ${alto}" fill="none" stroke-linecap="round" aria-hidden="true">
    ${noche ? ESTRELLAS.map(([x, y], i) => `<circle cx="${r1(x * W)}" cy="${r1(y * alto)}" r="${i % 3 ? 0.8 : 1.2}" fill="#fff" opacity="${0.22 + (i % 4) * 0.1}"/>`).join('') : ''}
    <path d="${arco(DESDE, HASTA)}" stroke="rgba(255,255,255,.13)" stroke-width="2"/>${min > DESDE ? `<path d="${arco(DESDE, min)}" stroke="rgba(255,255,255,.3)" stroke-width="2"/>` : ''}${marcas}${tramos}${astro}
    <g fill="#8A8A8A" font-size="10.500" font-family="Inter,system-ui" text-anchor="middle">${libre(x0 + 2) ? `<text x="${x0 + 2}" y="${yb + 12}">7</text>` : ''}${libre(x1 - 4) ? `<text x="${x1 - 4}" y="${yb + 12}">24</text>` : ''}</g></svg>`;
}
