// Colores y tipografía. Cada parte de la planta tiene su color; el tronco usa el que hayas elegido en Ajustes.
import { FUENTES, PARTES } from './config.js';

const rgb = (hex) => { const h = String(hex || '#FF6A1A').replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); };
export const alfa = (hex, a) => `rgba(${rgb(hex).join(',')},${Math.round(a * 1000) / 1000})`;
export const aclara = (hex, w) => `rgb(${rgb(hex).map((v) => Math.round(v + (255 - v) * w)).join(',')})`;
/** Luminancia relativa, para decidir si encima va texto oscuro o claro. */
export const luz = (hex) => { const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

function variables(hex, k) {
  const v = { '--acc': hex, '--acc2': aclara(hex, 0.3), '--core': aclara(hex, 0.6), '--sobre': luz(hex) > 0.18 ? '#0A0A0A' : '#FFFFFF', '--a00': alfa(hex, 0), '--a08': alfa(hex, 0.08 * k), '--a12': alfa(hex, 0.12), '--a18': alfa(hex, 0.18 * Math.min(k, 1.3)), '--a30': alfa(hex, 0.3 * Math.min(k, 1.5)), '--a45': alfa(hex, 0.45), '--a60': alfa(hex, 0.6) };
  return Object.entries(v).map(([n, x]) => n + ':' + x).join(';');
}
export const colorDe = (parte, st) => (parte === 'tronco' || st.colores === 'uno' ? st.accent : PARTES[parte] || st.accent);

export function aplicarTema(st) {
  const k = [0.55, 1, 1.6][st.level] ?? 1; let css = `:root{--k:${k};${variables(st.accent, k)}}`;
  for (const p of ['tronco', 'hojas', 'raices', 'cielo']) css += `.p-${p}{${variables(colorDe(p, st), k)}}`;
  let el = document.getElementById('tema'); if (!el) { el = document.createElement('style'); el.id = 'tema'; document.head.append(el); }
  if (el.textContent !== css) el.textContent = css;
  const f = FUENTES[st.font] || FUENTES[0]; document.documentElement.style.setProperty('--fd', f[1]); cargarFuente(f[2]);
  document.body.classList.toggle('sin-neon', !st.neon); document.body.classList.toggle('sin-fondo', !st.bg);
}
const cargadas = new Set();
/** Solo se baja la tipografía elegida; las demás, al abrir el selector. */
export function cargarFuente(familia) {
  if (cargadas.has(familia)) return; cargadas.add(familia);
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.crossOrigin = 'anonymous'; l.href = 'https://fonts.googleapis.com/css2?family=' + familia + '&display=swap'; document.head.append(l);
}
