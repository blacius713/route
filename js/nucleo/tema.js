// El estilo de la app (Noche, Día, Acero o Neón), sus colores y la letra. Los grises de cada estilo están en estilos/base.css; aquí se ponen los colores vivos.
import { ESTILOS, FUENTES, AJUSTES } from './config.js';
import { aOklch, aRgb } from '../dibujo/color.js';

const rgb = (hex) => { const h = String(hex || AJUSTES.accent).replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); };
const aHex = (l) => '#' + l.map((v) => v.toString(16).padStart(2, '0')).join('');
const alfa = (hex, a) => `rgba(${rgb(hex).join(',')},${Math.round(a * 1000) / 1000})`;
const luz = (hex) => { const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** El mismo tono, con la claridad justa para leerse sobre el fondo de ese estilo. */
export function legible(hex, { fondo, claro }) {
  let [L, C, H] = aOklch(hex); if (!claro) { L = Math.min(0.9, L + 0.05); C *= 0.86; } let c = claro ? hex : aHex(aRgb([L, C, H]));
  for (let i = 0; i < 30 && contraste(c, fondo) < 5.2; i++) { L += claro ? -0.02 : 0.02; c = aHex(aRgb([L, C, H])); } return c;
}

/** El estilo que toca. En automático, Día con luz fuera y Noche el resto. */
export const estiloDe = (st, h = new Date().getHours()) => (st.estilo === 'auto' ? (h >= 8 && h < 20 ? 'dia' : 'noche') : ESTILOS[st.estilo] ? st.estilo : 'noche');
/** El color de una parte. El naranja de serie cambia un poco con el material; si eliges otro, va el tuyo tal cual. */
export function colorDe(parte, st) { const P = ESTILOS[estiloDe(st)].partes; if (parte !== 'tronco' && st.colores !== 'uno') return P[parte] || P.tronco; return String(st.accent || '').toUpperCase() === AJUSTES.accent ? P.tronco : st.accent; }
export const pinturas = (st) => ['hojas', 'tronco', 'raices'].map((p) => colorDe(p, st));

function variables(hex, E, k) {
  const v = { '--acc': hex, '--core': legible(hex, E), '--sobre': contraste(hex, '#0A0D0B') >= contraste(hex, '#FFFFFF') ? '#0A0D0B' : '#FFFFFF' };
  for (const [n, a] of [['00', 0], ['08', 0.08 * k], ['12', 0.12], ['18', 0.18 * Math.min(k, 1.3)], ['30', 0.3 * Math.min(k, 1.5)], ['45', 0.45], ['60', 0.6]]) v['--a' + n] = alfa(hex, a);
  return Object.entries(v).map(([n, x]) => n + ':' + x).join(';');
}
export function aplicarTema(st) {
  const e = estiloDe(st), E = ESTILOS[e], k = e === 'neon' ? [0.55, 1, 1.6][st.level] ?? 1 : 1, raiz = document.documentElement; let css = `:root{--k:${k};${variables(colorDe('tronco', st), E, k)}}`;
  for (const p of ['tronco', 'hojas', 'raices', 'cielo']) css += `.p-${p}{${variables(colorDe(p, st), E, k)}}`;
  let el = document.getElementById('tema'); if (!el) { el = document.createElement('style'); el.id = 'tema'; document.head.append(el); }
  if (el.textContent !== css) el.textContent = css; if (raiz.dataset.estilo !== e) raiz.dataset.estilo = e;
  for (const [n, v] of [['theme-color', E.fondo], ['color-scheme', E.claro ? 'light' : 'dark']]) { const m = document.querySelector(`meta[name=${n}]`); if (m && m.content !== v) m.content = v; }
  try { localStorage.setItem('route.estilo', e + E.fondo); } catch (x) {} // guardia.js lo lee antes de pintar nada: así no hay un fogonazo del estilo de serie al abrir
  const f = FUENTES[st.font] || FUENTES[0]; raiz.style.setProperty('--fd', f[1]); cargarFuente(f[2]); document.body.classList.toggle('sin-fondo', !st.bg);
}
const cargadas = new Set([FUENTES[0][2]]); // la de serie ya la pide index.html
/** Solo se baja la tipografía elegida; las demás, al abrir el selector. */
export function cargarFuente(familia) {
  if (cargadas.has(familia)) return; cargadas.add(familia);
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.crossOrigin = 'anonymous'; l.href = 'https://fonts.googleapis.com/css2?family=' + familia + '&display=swap'; document.head.append(l);
}
