// Calendario. Las horas se guardan como texto local (fecha + HH:MM), no como milisegundos:
// así «clase los martes a las 9» sigue siendo a las 9 tras el cambio de hora o en otro país.
import { clave, sumarDias, diasEntre, diaSemana, minDe, horaDe, aMs } from '../nucleo/util.js';
import { TIPOS, TIPOS_AGENDA } from '../nucleo/config.js';

const ocurre = (e, k) => {
  if (!e.rep) return e.fecha === k || (e.hasta && e.fecha <= k && k <= e.hasta);
  if (k < e.fecha || (e.rep.hasta && k > e.rep.hasta) || (e.menos || []).includes(k)) return false;
  return (e.rep.dias || []).includes(diaSemana(k)) && (!(e.rep.cada > 1) || Math.floor(diasEntre(lunes(e.fecha), lunes(k)) / 7) % e.rep.cada === 0);
};
const lunes = (k) => sumarDias(k, -((diaSemana(k) + 6) % 7));

/** Convierte la agenda ([[id, evento]]) en cosas concretas entre dos días, ambos incluidos. */
export function ocurrencias(agenda, desde, hasta) {
  const out = [];
  for (const [id, e] of agenda) {
    if (!e || !e.fecha) continue;
    for (let k = e.fecha > desde ? e.fecha : desde; k <= hasta; k = sumarDias(k, 1)) {
      if (!ocurre(e, k)) { if (!e.rep && k > (e.hasta || e.fecha)) break; continue; }
      const a = minDe(e.hora), b = minDe(e.fin);
      const ini = aMs(k, e.hora || '00:00'); let fin = a == null ? aMs(k, '23:59') : b == null ? ini + 3600000 : aMs(k, e.fin); if (a != null && b != null && b <= a) fin = aMs(sumarDias(k, 1), e.fin);
      out.push({ id, clave: id + '@' + k, dia: k, ini, fin, todoDia: a == null, hora: e.hora || '', horaFin: a == null ? '' : e.fin || horaDe(a + 60), titulo: e.titulo, tipo: TIPOS_AGENDA[e.tipo] ? e.tipo : 'otro', rama: e.rama || null, lugar: e.lugar || '', nota: e.nota || '', rep: !!e.rep, plan: e.plan || null, av: e.av, origen: 'route' });
    }
  }
  return out;
}

/** Lo que viene de Google Calendar (servidor nuevo), en el mismo formato. Las copias que Route deja allí no se repiten. */
export function deGoogle(eventos, desde, hasta) {
  const out = [];
  for (const g of eventos || []) {
    if (g.route) continue; const k = clave(g.ini), ultimo = clave(Math.max(g.ini, g.fin - 1));
    for (let d = k < desde ? desde : k; d <= ultimo && d <= hasta; d = sumarDias(d, 1)) {
      out.push({ id: g.id, clave: 'g' + g.id + '@' + d, dia: d, ini: g.ini, fin: g.fin, todoDia: !!g.dia, hora: g.dia ? '' : hora(g.ini), horaFin: g.dia ? '' : hora(g.fin), titulo: g.titulo || '(sin título)', tipo: adivinaTipo(g.titulo), rama: null, lugar: g.lugar || '', nota: '', cal: g.cal || 'Google', origen: 'google' });
      if (!g.dia) break;
    }
  }
  return out;
}
const hora = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
export function adivinaTipo(t) {
  const s = String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\b(examen|parcial|final|midterm|test|recuperacion|convocatoria)\b/.test(s)) return 'examen';
  if (/\b(estudi|repas|biblioteca|apuntes|clase|tema \d|practica de)/.test(s)) return 'estudio';
  if (/\b(gym|gimnasio|entren|push|pull|pierna|torso|brazo)/.test(s)) return 'entreno';
  if (/\b(reunion|meeting|call|entrevista|junta|quedada|coffee|evento|networking)\b/.test(s)) return 'reunion';
  return 'otro';
}

/** Entrenos ya hechos, para verlos en el calendario. */
export const deSesiones = (sesiones, desde, hasta) => sesiones.filter((s) => { const k = clave(s.startedAt); return k >= desde && k <= hasta; })
  .map((s) => ({ id: s.id, clave: 's' + s.id, dia: clave(s.startedAt), ini: s.startedAt, fin: s.endedAt || s.startedAt + 3600000, todoDia: false, hora: hora(s.startedAt), horaFin: s.endedAt ? hora(s.endedAt) : '', titulo: TIPOS[s.type] || s.type, tipo: 'entreno', rama: null, lugar: '', nota: '', hecho: true, origen: 'sesion' }));

/** Une todo. Un entreno planificado que ya se ha hecho ese día se marca y no sale dos veces. */
export function juntar({ agenda = [], google = [], sesiones = [] }, desde, hasta) {
  const hechos = deSesiones(sesiones, desde, hasta), usados = new Set();
  const mias = ocurrencias(agenda, desde, hasta).map((o) => {
    if (o.tipo !== 'entreno') return o;
    const h = hechos.find((x) => x.dia === o.dia && !usados.has(x.clave)); if (!h) return o; usados.add(h.clave);
    return { ...o, hecho: true, titulo: o.titulo, ini: h.ini, fin: h.fin, hora: h.hora, horaFin: h.horaFin, todoDia: false, sesion: h.id };
  });
  return [...mias, ...deGoogle(google, desde, hasta), ...hechos.filter((h) => !usados.has(h.clave))].sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : (b.todoDia ? 1 : 0) - (a.todoDia ? 1 : 0) || a.ini - b.ini));
}

export const enCurso = (l, ahora = Date.now()) => l.find((o) => !o.todoDia && !o.hecho && o.ini <= ahora && ahora < o.fin) || null;
export const proximo = (l, ahora = Date.now()) => l.filter((o) => !o.todoDia && !o.hecho && o.ini > ahora).sort((a, b) => a.ini - b.ini)[0] || null;
/** Exámenes que vienen, con los días que faltan. */
export const examenes = (l, hoy = clave()) => l.filter((o) => o.tipo === 'examen' && o.dia >= hoy).map((o) => ({ ...o, faltan: diasEntre(hoy, o.dia) }));

/** Enlace que abre Google Calendar con el evento ya escrito (así el móvil avisa a la hora). */
export function enlaceGoogle(e, detalles = '') {
  const f = (k) => k.replace(/-/g, ''), h = (x) => x.replace(':', '') + '00'; let fechas;
  if (!e.hora) fechas = f(e.fecha) + '/' + f(sumarDias(e.hasta || e.fecha, 1));
  else { const fin = e.fin || horaDe(minDe(e.hora) + 60); fechas = f(e.fecha) + 'T' + h(e.hora) + '/' + f(minDe(fin) <= minDe(e.hora) ? sumarDias(e.fecha, 1) : e.fecha) + 'T' + h(fin); }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: e.titulo, dates: fechas });
  if (detalles) p.set('details', detalles); if (e.lugar) p.set('location', e.lugar);
  if (e.rep) { const D = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']; p.set('recur', 'RRULE:FREQ=WEEKLY' + (e.rep.cada > 1 ? ';INTERVAL=' + e.rep.cada : '') + ';BYDAY=' + e.rep.dias.map((d) => D[d]).join(',') + (e.rep.hasta ? ';UNTIL=' + f(e.rep.hasta) + 'T235959Z' : '')); }
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}
