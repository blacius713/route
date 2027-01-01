// Cómo viene el día: si conviene entrenar o descansar y qué parte de la planta toca ahora.
// Aquí se cruzan las tres partes: un examen cerca cambia el entreno, y haber entrenado ayer cambia lo que toca hoy.
import { clave, sumarDias, diasEntre } from '../nucleo/util.js';

const diasDe = (sesiones) => new Set(sesiones.map((s) => clave(s.startedAt)));
/** Días seguidos entrenando que acaban ayer. */
export function racha(sesiones, hoy = clave()) { const d = diasDe(sesiones); let n = 0; while (d.has(sumarDias(hoy, -1 - n))) n++; return n; }

/** Cuántos días seguidos sueles entrenar antes de parar, mirando las últimas diez semanas. Con pocos datos, dos. */
export function seguidos(sesiones, hoy = clave()) {
  const l = []; for (const k of [...diasDe(sesiones)].filter((x) => x < hoy && diasEntre(x, hoy) <= 70).sort()) { const u = l.at(-1); if (u && sumarDias(u.fin, 1) === k) { u.fin = k; u.n++; } else l.push({ fin: k, n: 1 }); }
  const n = l.filter((r) => r.fin < sumarDias(hoy, -1)).map((r) => r.n).sort((a, b) => a - b); // la que está abierta no cuenta: aún puede crecer
  return n.length < 4 ? { n: 2, propio: false } : { n: Math.min(4, n[Math.floor((n.length - 1) * 0.75)]), propio: true };
}

/** A qué hora sueles empezar a entrenar, en minutos desde las doce de la noche. */
export function horaHabitual(sesiones) { const l = sesiones.slice(0, 20).map((s) => { const d = new Date(s.startedAt); return d.getHours() * 60 + d.getMinutes(); }).sort((a, b) => a - b); return l.length < 4 ? 18 * 60 : l[l.length >> 1]; }

/**
 * ¿Hoy conviene descansar? Devuelve el motivo, o '' si no. Solo aconseja: entrenar se puede siempre.
 * `elegido`: ya has dicho qué entrenas hoy o lo tienes en el calendario. `examenes`: los que quedan, el más cercano primero.
 */
export function descanso({ sesiones, examenes = [], recuperacion = null, elegido = false, hoy = clave() }) {
  if (elegido || !sesiones.length || clave(sesiones[0].startedAt) === hoy) return ''; const ex = examenes[0];
  if (ex && ex.faltan === 0) return 'Hoy tienes examen. El entreno puede esperar.'; if (ex && ex.faltan === 1) return 'Mañana tienes examen: hoy rinde más dormir bien.';
  if (recuperacion !== null && recuperacion < 34) return `Tu recuperación de hoy es baja (${Math.round(recuperacion)} de 100).`;
  const n = racha(sesiones, hoy), s = seguidos(sesiones, hoy); if (n < s.n) return '';
  return n === 1 ? 'Ayer entrenaste y sueles dejar un día en medio.' : `Llevas ${n} días seguidos${s.propio ? ', y sueles parar aquí' : ''}.`;
}
/** Con un examen a dos o tres días se entrena, pero corto. */
export const pistaExamen = (examenes) => { const e = examenes[0]; return e && (e.faltan === 2 || e.faltan === 3) ? `${e.titulo}, en ${e.faltan} días. Si entrenas, que sea corto.` : ''; };

/** Qué parte toca ahora: lo que esté en marcha, lo que diga el calendario y, si no dice nada, la hora y tu costumbre. */
export function toca({ ahora = Date.now(), eventos = [], foco = false, entreno = false, hecho = false, descansa = false, libre = false, hora = 18 * 60 }) {
  if (foco) return 'hojas'; if (entreno) return 'tronco';
  const l = eventos.filter((e) => !e.todoDia && !e.hecho), e = l.find((x) => x.ini <= ahora && ahora < x.fin) || l.find((x) => x.ini > ahora && x.ini - ahora < 30 * 60000);
  if (e && e.tipo === 'entreno') return 'tronco'; if (e && (e.tipo === 'estudio' || e.tipo === 'examen')) return 'hojas';
  const d = new Date(ahora), h = d.getHours(), m = h * 60 + d.getMinutes(); if (h >= 22 || h < 6) return 'raices';
  return !hecho && !descansa && m >= hora - 60 && m <= hora + 150 ? 'tronco' : libre ? '' : 'hojas'; // en tu día libre no se empuja a trabajar
}
