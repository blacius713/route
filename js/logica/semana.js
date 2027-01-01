// El repaso de la semana: lo que has hecho, lo que se ha quedado atrás y lo que viene.
// Sirve para que nada se quede enterrado: lo que nadie vuelve a mirar, aquí vuelve a salir.
import { clave, sumarDias, diaSemana, lunesDe, diasEntre, suma, media } from '../nucleo/util.js';

/** Del domingo a las 17:00 al lunes a las 14:00, si aún no lo has hecho. Devuelve el lunes de la semana que se cierra, o null. */
export function tocaRepasar(ultimo, ahora = Date.now()) {
  const hoy = clave(ahora), d = diaSemana(hoy), h = new Date(ahora).getHours(), l = d === 0 && h >= 17 ? lunesDe(hoy) : d === 1 && h < 14 ? sumarDias(hoy, -7) : null; return l && ultimo !== l ? l : null;
}
/** Lo hecho en los siete días que acaban hace `atras` días. */
export function hecho({ sesiones = [], foco = [], tareas = [], medita = [], dudas = [], lectura = [] }, hoy = clave(), atras = 0) {
  const fin = sumarDias(hoy, -atras), ini = sumarDias(fin, -6), en = (k) => k >= ini && k <= fin, items = (l) => [...l].filter(([k]) => en(k)).flatMap(([, d]) => (d && d.items) || []);
  const con = items(foco).filter((x) => x.despistes !== undefined); // solo los focos hechos con bloqueo dicen algo de los despistes
  return { cerrados: con.length, limpios: con.filter((x) => !x.despistes).length, entrenos: sesiones.filter((s) => en(clave(s.startedAt))).length, foco: suma(items(foco), (x) => x.min), tareas: tareas.filter((t) => t.hecha && en(clave(t.hecha))).length, calma: suma(items(medita), (x) => x.min), lectura: new Set(lectura.map((x) => clave(x.ini)).filter(en)).size, dudas: dudas.filter((d) => d.tratada && en(clave(d.tratada))).length };
}
/** Pasos al día, de media, en los siete días completos que acabaron ayer (o hace `atras` más). Con menos de cuatro no se dice nada. */
export function pasosMedios(pasosDe, hoy = clave(), atras = 0) { const l = Array.from({ length: 7 }, (_, i) => +pasosDe(sumarDias(hoy, -1 - atras - i)) || 0).filter((n) => n > 0); return l.length < 4 ? null : Math.round(media(l) / 100) * 100; }
/** Frentes en los que no ha pasado nada en diez días: ni foco, ni tareas, ni una nota. */
export function parados({ ramas, foco = [], tareas = [] }, hoy = clave(), tope = 10) {
  const u = {}, ve = (id, t) => { if (id && t > (u[id] || 0)) u[id] = t; };
  for (const [, d] of foco) for (const x of (d && d.items) || []) ve(x.rama, x.ini); for (const t of tareas) { ve(t.rama, t.creada || 0); ve(t.rama, t.hecha || 0); }
  return ramas.map((r) => ({ r, dias: diasEntre(clave(Math.max(r.creada || 0, r.notaEn || 0, r.visto || 0, u[r.id] || 0)), hoy) })).filter((x) => x.dias >= tope).sort((a, b) => b.dias - a.dias);
}
/** Tareas sin fecha que llevan dos semanas esperando, las más viejas primero. */
export const olvidadas = (libres, hoy = clave()) => libres.filter((t) => diasEntre(clave(Math.max(t.creada || 0, t.visto || 0)), hoy) >= 14).sort((a, b) => (a.creada || 0) - (b.creada || 0));
