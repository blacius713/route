// Qué se enciende en la planta. Cada hilo es uno de los últimos siete días; el primero es hoy.
// Lo que no se enciende se queda en reposo: aquí nada se marchita ni se pierde una racha.
import { clave, sumarDias, diaSemana, suma } from '../nucleo/util.js';

/** Intensidad de 0 a 3 por día. `dias` va de hoy (0) a hace seis días (6); `entrenos` trae uno más, para saber qué hubo justo antes. */
export function vida({ foco, tareas, entrenos, medita, dudas, leido = new Set(), libres = [] }, hoy = clave()) {
  const f = new Map(foco), m = new Map(medita), dias = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, -i));
  const hechas = {}, tocadas = {};
  for (const t of tareas) if (t.hecha) { const k = clave(t.hecha); hechas[k] = (hechas[k] || 0) + 1; }
  for (const d of dudas) for (const t of new Set([d.creada, d.tratada].filter(Boolean).map((x) => clave(x)))) tocadas[t] = (tocadas[t] || 0) + 1;
  const min = (mapa, k) => suma(((mapa.get(k) || {}).items || []), (x) => x.min);
  // terminar cuenta tanto como sentarse: dos tareas hechas valen lo mismo que un foco de 25 minutos
  const hojas = dias.map((k) => { const v = min(f, k) / 25 + (hechas[k] || 0) / 2; return v >= 3 ? 3 : v >= 1 ? 2 : v > 0 ? 1 : 0; });
  return {
    hojas: hojas.map((v, i) => v || ((libres || []).includes(diaSemana(dias[i])) ? 1 : 0)), // tu día libre también brilla suave
    /** Días con foco o tareas de verdad, sin contar los libres. */
    productivos: hojas.filter((v) => v > 0).length,
    // descansar el día después de entrenar es parte del plan: brilla suave
    tronco: dias.map((_, i) => (entrenos[i] > 0 ? 3 : entrenos[i + 1] > 0 ? 1 : 0)),
    raices: dias.map((k) => { const v = min(m, k); return Math.min(3, (v >= 5 ? 2 : v > 0 ? 1 : 0) + (tocadas[k] ? 1 : 0) + (leido.has(k) ? 1 : 0)); }),
  };
}
export const activos = (a) => a.filter((v) => v > 0).length;
/** Del tronco, los días de entreno (los de descanso van aparte). */
export const entrenados = (a) => a.filter((v) => v === 3).length;
