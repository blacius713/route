// El temporizador de foco. Solo guarda horas de inicio y de fin, así que da igual que Android cierre la app a medias:
// al volver, el tiempo que queda (o lo que ya terminó) se calcula con el reloj.
import { uid, clave, sumarDias, suma } from '../nucleo/util.js';

export const FASES = { foco: 'Foco', corto: 'Descanso', largo: 'Descanso largo' };
export const parado = (fase = 'foco', ciclo = 0) => ({ estado: 'parado', fase, ciclo });
const largo = (cfg, fase) => (fase === 'foco' ? cfg.trabajo : fase === 'corto' ? cfg.corto : cfg.largo) * 60000;

/** `dura`: minutos, si no quieres los de los ajustes. */
export function empezar(cfg, { fase = 'foco', ciclo = 0, libre = false, rama = null, tarea = null, dura = 0 } = {}, ahora = Date.now()) {
  const dur = libre ? 0 : dura ? dura * 60000 : largo(cfg, fase);
  return { id: uid('f'), estado: 'corriendo', fase, ciclo, libre, rama, tarea, ini: ahora, tramo: ahora, hecho: 0, dur, fin: libre ? null : ahora + dur };
}
/** Tiempo ya dedicado, sin contar las pausas. */
export function dedicado(t, ahora = Date.now()) {
  if (!t || t.estado === 'parado') return 0;
  const v = t.hecho + (t.estado === 'corriendo' ? ahora - t.tramo : 0); return t.libre ? v : Math.min(v, t.dur);
}
export const queda = (t, ahora = Date.now()) => (t.libre ? 0 : Math.max(0, t.dur - dedicado(t, ahora)));
export const vencido = (t, ahora = Date.now()) => !!t && t.estado === 'corriendo' && !t.libre && ahora >= t.fin;
export const pausar = (t, ahora = Date.now()) => (t.estado !== 'corriendo' ? t : { ...t, estado: 'pausa', hecho: dedicado(t, ahora), fin: null });
export const seguir = (t, ahora = Date.now()) => (t.estado !== 'pausa' ? t : { ...t, estado: 'corriendo', tramo: ahora, fin: t.libre ? null : ahora + (t.dur - t.hecho) });
export const alargar = (t, min, ahora = Date.now()) => { if (t.libre || t.estado === 'parado') return t; const dur = Math.max(dedicado(t, ahora) + 60000, t.dur + min * 60000); return { ...t, dur, fin: t.estado === 'corriendo' ? ahora + dur - dedicado(t, ahora) : null }; };

/** Qué viene después de un foco: descanso corto, o largo cada `ciclos`. */
export function siguiente(t, cfg) {
  if (t.fase !== 'foco') return { fase: 'foco', ciclo: t.fase === 'largo' ? 0 : t.ciclo };
  const ciclo = t.ciclo + 1; return { fase: ciclo % cfg.ciclos === 0 ? 'largo' : 'corto', ciclo };
}
/**
 * Cierra el tramo. Devuelve {registro, sigue}: el registro solo si era foco y duró al menos un minuto.
 * Si terminó con la app cerrada, cuenta hasta la hora a la que sonó, no hasta que la abriste.
 */
export function terminar(t, cfg, ahora = Date.now()) {
  const ms = dedicado(t, ahora), min = Math.round(ms / 60000), completo = t.libre ? min >= 1 : ms >= t.dur - 1000;
  const registro = t.fase === 'foco' && min >= 1 ? { id: t.id, ini: t.ini, min, rama: t.rama || null, tarea: t.tarea || null, modo: t.libre ? 'libre' : 'pomodoro', completo } : null;
  return { registro, completo, sigue: siguiente(t, cfg) };
}
/** En modo libre, un descanso proporcional: la quinta parte de lo trabajado, entre 3 y 20 minutos. */
export const descansoLibre = (min) => Math.min(20, Math.max(3, Math.round(min / 5)));

// ---------- resumen ----------
/** dias: Map o lista de [AAAA-MM-DD, {items}] */
export function resumen(dias, hoy = clave()) {
  const m = new Map(dias), min = (k) => suma(((m.get(k) || {}).items || []), (x) => x.min);
  const semana = Array.from({ length: 7 }, (_, i) => min(sumarDias(hoy, -i))); // 0 = hoy
  const ramas = {}; for (let i = 0; i < 7; i++) for (const x of (m.get(sumarDias(hoy, -i)) || {}).items || []) { const r = x.rama || ''; ramas[r] = (ramas[r] || 0) + (+x.min || 0); }
  return { hoy: semana[0], focosHoy: ((m.get(hoy) || {}).items || []).length, semana, total: suma(semana), dias: semana.filter((v) => v > 0).length, ramas };
}
export const minTxt = (min) => { const h = Math.floor(min / 60), r = min % 60; return h ? h + ' h' + (r ? ' ' + r + ' min' : '') : r + ' min'; };
