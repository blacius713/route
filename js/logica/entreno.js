// Cuentas de los entrenos. Funciones puras: reciben la lista de sesiones (de la más nueva a la más vieja).
import { num, clave, diasEntre, media, plano, diaSemana, lunesDe, plural } from '../nucleo/util.js';
import { TIPOS } from '../nucleo/config.js';

/** Fuerza estimada: kg × (1 + repeticiones / 30). */
export const fuerza = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + reps / 30) : 0);
export const seriesDe = (ej) => (ej.sets || []).filter((s) => +s.reps > 0);
export const contarSeries = (s) => (s.exercises || []).reduce((t, e) => t + (e.sets || []).length, 0);
export function mejorSerie(ej) {
  let mejor = null;
  for (const s of ej.sets || []) { const v = fuerza(+s.kg, +s.reps); if (!mejor || v > mejor.v) mejor = { v, kg: +s.kg, reps: +s.reps }; }
  return mejor;
}
export function medida(ej, m) {
  const s = seriesDe(ej); if (!s.length) return null;
  if (m === 'e1rm') return mejorSerie(ej).v;
  if (m === 'vol') return s.reduce((t, x) => t + (+x.kg || 0) * +x.reps, 0);
  return s.reduce((t, x) => t + +x.reps, 0);
}
/** Veces anteriores de un ejercicio: [{s: sesión, ex: ejercicio}], la más nueva primero. */
export function anteriores(sesiones, nombre, antesDe = Infinity) {
  const n = plano(nombre), out = [];
  for (const s of sesiones) { if (s.startedAt >= antesDe) continue; const ex = (s.exercises || []).find((e) => plano(e.name) === n && (e.sets || []).length); if (ex) out.push({ s, ex }); }
  return out;
}
export const seriesTxt = (ej) => (ej.sets || []).map((s) => num(+s.kg, 2) + '×' + s.reps).join(', ');
export const ultimaDe = (sesiones, tipo) => sesiones.find((s) => s.type === tipo);

export function etiquetas(t) {
  if (!t) return ''; const p = [];
  if (t.parcial != null && t.parcial !== false) p.push('parc ×' + t.parcial);
  if (t.asistida != null && t.asistida !== false) p.push('asist ×' + t.asistida);
  if (t.fallo) p.push('fallo'); if (t.ftec) p.push('fallo técnico');
  if (t.drop) p.push('drop ' + (t.drop.kg || '?') + '×' + (t.drop.reps || '?'));
  if (t.rir != null && t.rir !== false) p.push('RIR ' + t.rir);
  return p.join(' · ');
}

/** Qué toca: el plan que dejó Claude si es posterior al último entreno; si no, el tipo que más tiempo lleva. */
export function sugerencia(sesiones, plan, plantillas, ahora = Date.now()) {
  const fin = sesiones[0] ? sesiones[0].endedAt || sesiones[0].startedAt : 0;
  if (plan && plan.type && plan.at && plan.at > fin) return { type: plan.type, reason: plan.reason || '', objective: plan.objective || '', deClaude: true };
  let elegido = null;
  for (const t of ['pierna', 'push', 'pull']) { const l = ultimaDe(sesiones, t); const d = l ? diasEntre(clave(l.startedAt), clave(ahora)) : 999; if (!elegido || d > elegido.d) elegido = { type: t, d }; }
  const reason = elegido.d >= 999 ? 'Aún no hay ningún entreno de este tipo.' : elegido.d === 0 ? 'Ya lo has hecho hoy.' : 'Lleva ' + plural(elegido.d, 'día', 'días') + ' sin entrenarse.';
  let objective = ''; const primero = (plantillas[elegido.type] || [])[0];
  if (primero) { const h = anteriores(sesiones, primero)[0]; if (h) { const b = mejorSerie(h.ex); objective = primero + ': la última vez, ' + num(b.kg, 2) + ' × ' + b.reps; } }
  return { type: elegido.type, reason, objective, deClaude: false };
}

/** Lo que varía un día normal, en %. Con pocos datos se usan valores de partida: 4 % en fuerza y 8 % en volumen. */
export function variacion(sesiones, m) {
  const base = m === 'e1rm' ? 4 : 8, desv = [], nombres = new Set();
  sesiones.forEach((s) => (s.exercises || []).forEach((e) => nombres.add(plano(e.name))));
  nombres.forEach((n) => {
    const h = anteriores(sesiones, n).map((x) => medida(x.ex, m)).filter((v) => v).reverse(); if (h.length < 5) return;
    for (let i = 2; i < h.length; i++) { const mu = (h[i - 2] + h[i - 1] + h[i]) / 3; desv.push((h[i] - mu) / mu * 100); }
  });
  if (desv.length < 12) return { cv: base, propia: false };
  const sd = Math.sqrt(desv.reduce((t, d) => t + d * d, 0) / desv.length) * 1.22; // la media de 3 incluye el propio dato y encoge la desviación
  return { cv: Math.min(15, Math.max(2, sd)), propia: true };
}

/** Comparación de una sesión con la anterior o con la media de las tres anteriores. */
export function comparar(sesiones, s, m, con) {
  const { cv, propia } = variacion(sesiones, m); const ruido = cv * (con === 'avg3' ? Math.sqrt(4 / 3) : Math.SQRT2);
  const filas = (s.exercises || []).filter((e) => (e.sets || []).length).map((e) => {
    const hoy = medida(e, m), prev = anteriores(sesiones, e.name, s.startedAt).map((x) => medida(x.ex, m)).filter((v) => v);
    if (!prev.length || !hoy) return { nombre: e.name, hoy, primera: true };
    const ref = con === 'avg3' ? media(prev.slice(0, 3)) : prev[0];
    return { nombre: e.name, hoy, ref, pct: (hoy - ref) / ref * 100, n: Math.min(3, prev.length) };
  });
  const con2 = filas.filter((f) => !f.primera);
  return { filas, ruido, cv, propia, media: con2.length ? media(con2.map((f) => f.pct)) : null, n: con2.length };
}

/** Evolución de un ejercicio hasta una fecha: puntos, media de tres y pendiente por sesión en %. */
export function tendencia(sesiones, nombre, hasta, max = 8) {
  const h = anteriores(sesiones, nombre, hasta + 1).slice(0, max).reverse(); const v = h.map((x) => mejorSerie(x.ex).v);
  if (v.length < 2) return null;
  const suave = v.map((_, i) => media(v.slice(Math.max(0, i - 2), i + 1))), n = v.length, xm = (n - 1) / 2, ym = media(v);
  const pend = v.reduce((t, y, i) => t + (i - xm) * (y - ym), 0) / v.reduce((t, _, i) => t + (i - xm) ** 2, 0);
  return { v, suave, fechas: h.map((x) => x.s.startedAt), pct: pend / ym * 100 };
}

/** ¿Toca pesarse? Los días elegidos, si esta semana aún no hay pesaje. */
export function tocaPesarse(ajustes, pesos, ahora = Date.now()) {
  if (!ajustes.peso) return false; const hoy = clave(ahora);
  if (!(ajustes.pesoDias || []).includes(diaSemana(hoy))) return false;
  const lunes = lunesDe(hoy); return !pesos.some((w) => clave(w.at) >= lunes);
}

/** Series de cada uno de los últimos `n` días; el índice 0 es hoy. */
export function diasEntrenados(sesiones, hoy = clave(), n = 7) {
  const out = Array(n).fill(0);
  for (const s of sesiones) { const d = diasEntre(clave(s.startedAt), hoy); if (d >= n) break; if (d >= 0) out[d] += contarSeries(s) || 1; }
  return out;
}

/** Entreno en curso en texto corto, para pegarlo en un chat. */
/** Las últimas doce semanas, de la más vieja a esta, para el corte del tronco. `anchos`: las series de cada una comparadas con la mejor (0-1); `luz`: cuánto se enciende, más cuanto más cerca. */
export function semanas(sesiones, hoy = clave(), n = 12) {
  const lunes = lunesDe(hoy), l = Array(n).fill(0); for (const s of sesiones) { const k = n - 1 - Math.round(diasEntre(lunesDe(clave(s.startedAt)), lunes) / 7); if (k >= 0 && k < n) l[k] += contarSeries(s); }
  const tope = Math.max(1, ...l), r = (v) => Math.round(v * 100) / 100; return { anchos: l.map((v) => r(v / tope)), luz: l.map((v, k) => (!v ? 0 : k === n - 1 ? 1 : r((0.4 + (0.45 * v) / tope) * 0.84 ** (n - 2 - k)))) };
}
export function enTexto(w, ahora = Date.now()) {
  const l = (w.exercises || []).filter((e) => (e.sets || []).length).map((e) => '- ' + e.name + ': ' + (e.sets || []).map((s) => num(+s.kg, 2) + '×' + s.reps + (etiquetas(s.tags) ? ' (' + etiquetas(s.tags) + ')' : '')).join(', '));
  const quedan = (w.exercises || []).filter((e) => !(e.sets || []).length).map((e) => e.name);
  return (TIPOS[w.type] || w.type) + (w.endedAt ? '' : ' en curso, llevo ' + Math.round((ahora - w.startedAt) / 60000) + ' min') + ':\n' + (l.join('\n') || '(aún sin series)') + (quedan.length && !w.endedAt ? '\nMe quedan: ' + quedan.join(', ') + '.' : '') + (w.notes ? '\nNotas: ' + w.notes : '');
}
