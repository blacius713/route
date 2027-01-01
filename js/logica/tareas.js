// Las tareas y su cuándo. Una tarea puede ser para un día (`para`), para una semana (`sem`, el lunes de esa semana) o para algún día.
import { sumarDias, lunesDe, diaSemana, diaTxt, mayus } from '../nucleo/util.js';

const orden = (a, b) => { const x = a.para || a.sem || '9999', y = b.para || b.sem || '9999'; return x < y ? -1 : x > y ? 1 : (a.hora || '99') < (b.hora || '99') ? -1 : (a.hora || '99') > (b.hora || '99') ? 1 : (a.creada || 0) - (b.creada || 0); };
/** Lo atrasado va aparte: mezclado con lo de hoy, la lista de hoy deja de decir nada. */
export function repartir(tareas, hoy) {
  const lunes = lunesDe(hoy), p = tareas.filter((t) => !t.hecha).sort(orden), pasada = (t) => (t.para ? t.para < hoy : !!t.sem && t.sem < lunes);
  return { atrasadas: p.filter(pasada), hoy: p.filter((t) => t.para === hoy), semana: p.filter((t) => !t.para && t.sem === lunes), luego: p.filter((t) => (t.para ? t.para > hoy : t.sem > lunes)), libres: p.filter((t) => !t.para && !t.sem), hechas: tareas.filter((t) => t.hecha).sort((a, b) => b.hecha - a.hecha) };
}
/** Todo lo pendiente, lo más urgente primero. */
export const pendientes = (g) => [...g.hoy, ...g.atrasadas, ...g.semana, ...g.luego, ...g.libres];
/** «Esta semana»; en sábado y domingo ya es la que viene. */
export const semanaQueToca = (hoy) => { const finde = [0, 6].includes(diaSemana(hoy)); return { sem: sumarDias(lunesDe(hoy), finde ? 7 : 0), nombre: finde ? 'La semana que viene' : 'Esta semana', corto: finde ? 'Próxima semana' : 'Esta semana' }; };
export function cuandoTxt(t, hoy) {
  if (t.para) return t.para === hoy ? 'Hoy' : t.para < hoy ? 'Era para ' + diaTxt(t.para, hoy) : mayus(diaTxt(t.para, hoy)); if (!t.sem) return ''; const l = lunesDe(hoy);
  const s = t.sem === l ? 'esta semana' : t.sem === sumarDias(l, 7) ? 'la semana que viene' : t.sem === sumarDias(l, -7) ? 'la semana pasada' : 'la semana ' + diaTxt(t.sem, hoy).replace(/^el /, 'del '); return t.sem < l ? 'Era para ' + s : mayus(s);
}
