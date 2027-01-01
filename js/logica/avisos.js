// Los avisos de los próximos días: qué se dice, cuándo y con qué botones. Aquí no se enseña nada: solo se hace la lista.
// Regla de la casa: pocos y con algo que hacer. Lo que tú has puesto a una hora avisa de serie; lo demás se enciende en Ajustes.
import { clave, sumarDias, aMs, minDe, horaDe, hhmm, mayus, plural, diaSemana, DIAS } from '../nucleo/util.js';
import { siguiente, minTxt } from './foco.js';
import { PRACTICAS } from './practicas.js';
import { vaPractica } from './rumbo.js';
import { tocaRepasar } from './semana.js';
import { vaTxt } from './lectura.js';
import { TIPOS } from '../nucleo/config.js';

const MIN = 60000, DIAS_VISTA = 7, TOPE = 60; // una semana; los exámenes, todos los que haya: son los que no se pueden escapar
/** Cuánto antes avisa algo del calendario. Un número son minutos; «v», la víspera a las ocho de la tarde; «m», ese día a las nueve. */
export const ANTES = [['0', 'A la hora'], ['10', '10 minutos antes'], ['30', 'Media hora antes'], ['60', 'Una hora antes'], ['120', 'Dos horas antes'], ['v', 'La víspera']];
export const ANTES_DIA = [['m', 'Esa mañana'], ['v', 'La víspera']];
const dura = (e) => { const a = minDe(e.hora), b = minDe(e.horaFin || e.fin); return a == null || b == null ? 60 : (b - a + 1440) % 1440 || 60; };
/** Lo que avisa si no eliges nada. Algo corto, como un paseo, a su hora: antes no sirve de nada. */
export const deSerie = (e) => (!e.hora ? (e.tipo === 'examen' ? ['v'] : []) : e.tipo === 'examen' ? ['v', '120'] : e.tipo === 'otro' && dura(e) <= 20 ? ['0'] : ['reunion', 'entreno'].includes(e.tipo) ? ['30'] : ['10']);
export const avisosDe = (e) => (Array.isArray(e.av) ? e.av.map(String) : deSerie(e));
const cuando = (o, c) => (c === 'v' ? aMs(sumarDias(o.dia, -1), '20:00') : c === 'm' ? aMs(o.dia, '09:00') : o.ini - +c * MIN);

const LUEGO = { 10: 'En 10 min', 30: 'En 30 min', 60: 'En 1 hora' };
/** Para dejarlo para luego hace falta que alguien despierte a la app: sin la parte de Google, ese botón no sale. */
const luego = (m, c) => (c.puedeLuego ? [['luego+' + m, LUEGO[m]]] : []);

function deEvento(o, c, t, x) {
  const min = Math.round((o.ini - t) / MIN), lugar = o.lugar ? ' · ' + o.lugar : ''; let titulo = o.titulo, cuerpo;
  if (c === 'v') { titulo = 'Mañana: ' + o.titulo; cuerpo = (o.todoDia ? 'Todo el día' : 'A las ' + o.hora) + lugar + (o.tipo === 'examen' ? '. Hoy rinde más dormir bien.' : ''); }
  else if (o.todoDia) cuerpo = 'Hoy' + lugar; else cuerpo = (min <= 0 ? 'Empieza ahora' : min < 60 ? `En ${min} minutos, a las ${o.hora}` : min === 60 ? 'En una hora, a las ' + o.hora : `En ${Math.round(min / 60)} horas, a las ${o.hora}`) + lugar;
  const pronto = !o.todoDia && c !== 'v' && min <= 30, b = pronto && o.tipo === 'estudio' ? [['foco', 'Empezar foco']] : pronto && o.tipo === 'entreno' ? [['entreno', 'Empezar']] : [];
  if (c !== 'v' && !o.todoDia && x.puedeLuego) b.push(...(min > 5 ? [['luego@' + o.ini, 'A la hora']] : luego(10, x)));
  return { id: `e:${o.clave}:${c}`, examen: o.tipo === 'examen', t, hasta: c === 'v' ? aMs(o.dia, '00:00') : o.todoDia ? aMs(o.dia, '23:00') : o.ini + 15 * MIN, titulo, cuerpo, ruta: pronto && o.tipo === 'entreno' ? 'tronco' : 'calendario', dia: o.dia, rama: o.rama || null, plan: o.plan || null, botones: b };
}

/** Lo que hay ese día, en una línea. Si no hay nada, no se dice nada. */
function resumenDia(k, hoy, x) {
  const ev = x.eventos.filter((e) => e.dia === k && !e.hecho), t = x.tareas.filter((y) => !y.hecha && y.para === k).length, p = ev.slice(0, 2).map((e) => e.titulo + (e.todoDia ? '' : ' a las ' + e.hora)); if (ev.length > 2) p.push(`${ev.length - 2} más`);
  if (t) p.push(plural(t, 'tarea', 'tareas')); const ent = k === hoy && x.entrena(k) && !ev.some((e) => e.tipo === 'entreno') ? 'toca ' + TIPOS[x.tipo] : ''; if (ent) p.push(ent);
  return p.length ? mayus(p.length > 1 ? p.slice(0, -1).join(', ') + ' y ' + p.at(-1) : p[0]) + '.' : '';
}

/** Cuándo acaba lo que está en marcha y lo que le sigue solo: el descanso viene detrás del foco; el foco siguiente, solo si los encadenas. */
function delFoco(t, c, ahora) {
  if (!t || t.estado !== 'corriendo') return []; const l = [], pon = (fin, titulo, cuerpo) => l.push({ id: 'f:' + Math.round(fin / 1000), t: fin, hasta: fin + 15 * MIN, titulo, cuerpo, ruta: 'hojas', etiqueta: 'foco', foco: true, botones: [] });
  if (t.libre) { const lleva = t.hecho + ahora - t.tramo; for (let n = Math.floor(lleva / (50 * MIN)) + 1, i = 0; i < 2; n++, i++) pon(ahora + n * 50 * MIN - lleva, 'Llevas ' + minTxt(n * 50), 'Cuando acabes lo que tienes entre manos, para un poco.'); return l; }
  const mins = { foco: c.trabajo, corto: c.corto, largo: c.largo };
  for (let x = t, fin = t.fin, de = Math.round(t.dur / MIN); l.length < 8; ) {
    const s = siguiente(x, c), sigue = s.fase !== 'foco' || c.auto; pon(fin, x.fase === 'foco' ? `Foco terminado: ${de} min` : 'Se acabó el descanso', x.fase === 'foco' ? `Descansa ${mins[s.fase]} minutos.` : sigue ? 'Empieza el siguiente.' : '¿Otro foco?');
    if (!sigue) break; x = s; de = mins[s.fase]; fin += de * MIN;
  }
  return l;
}

/**
 * La lista entera, por orden. Lo que recibe: `cfg` (ajustes de avisos), `eventos` (los de Route, ya repartidos por días), `tareas`, `batidos` (Map por día),
 * `batidoHora`, `tipo` (qué entreno toca), `entrena(día)`, `hora` (minuto del día al que sueles entrenar), `practica`, `medita`, `lectura` (día → cómo va esa semana) y `libro`, `cierre` (último día cerrado),
 * `repaso`, `foco` y `cfgFoco`, `descanso` (fin del descanso entre series) y `luegos` (los que has dejado para después).
 */
export function avisos(x, ahora = Date.now()) {
  const c = x.cfg, hoy = clave(ahora), dias = Array.from({ length: DIAS_VISTA }, (_, i) => sumarDias(hoy, i)), l = [], pon = (a) => l.push({ botones: [], ruta: '', ...a });
  if (c.agenda) for (const o of x.eventos) if (!o.hecho) for (const k of avisosDe(o)) pon(deEvento(o, k, cuando(o, k), x));
  if (c.tareas) for (const t of x.tareas) if (!t.hecha && t.para && t.hora) pon({ id: 't:' + t.id, t: aMs(t.para, t.hora), hasta: aMs(t.para, '23:59'), titulo: t.t, cuerpo: (x.nombreRama(t.rama) ? x.nombreRama(t.rama) + '. ' : '') + 'La tienes para hoy.', ruta: 'hojas', p: 'tareas', rama: t.rama || null, blando: true, botones: [['hecha', 'Hecha'], ...luego(60, x)] });
  for (const k of dias) {
    const de = (hora) => aMs(k, hora), noche = de('23:59');
    if (c.manana) { const txt = resumenDia(k, hoy, x); if (txt) pon({ id: 'm:' + k, t: de(c.mananaHora), hasta: de('14:00'), titulo: 'Hoy, ' + DIAS[diaSemana(k)], cuerpo: txt, ruta: 'calendario', dia: k, blando: true }); }
    if (c.entreno && x.tipo && x.entrena(k) && !x.eventos.some((e) => e.dia === k && e.tipo === 'entreno')) pon({ id: 'n:' + k, t: de(horaDe(Math.max(0, x.hora - 30))), hasta: noche, titulo: 'Hoy toca ' + TIPOS[x.tipo], cuerpo: `Sueles empezar sobre las ${horaDe(x.hora)}.`, ruta: 'tronco', plan: x.tipo, blando: true, botones: [['entreno', 'Empezar'], ...luego(60, x)] });
    if (c.practica && x.practica && PRACTICAS[x.practica.tipo]) { const v = vaPractica(x.practica, x.medita, k); if (v && !v.hoy && !v.cumplido) { const o = x.practica, n = PRACTICAS[o.tipo].nombre + ', ' + o.min + ' min'; pon({ id: 'p:' + k, t: de(c.practicaHora), hasta: noche, titulo: o.cuando ? mayus(o.cuando) : n, cuerpo: (o.cuando ? n + '. ' : '') + `Esta semana llevas ${v.hechos} de ${v.de} días.`, ruta: 'practica', p: o.tipo, blando: true, botones: [['practica', 'Empezar'], ...luego(30, x)] }); } }
    if (c.lectura && x.lectura) { const v = x.lectura(k); if (v.que && !v.hoy && !v.cumplido) pon({ id: 'l:' + k, t: de(c.lecturaHora), hasta: noche, titulo: 'Un rato de lectura', cuerpo: (x.libro ? x.libro + '. ' : '') + `Esta semana llevas ${vaTxt(v)}.`, ruta: 'leer', blando: true, botones: [['leido', 'Ya he leído'], ...luego(30, x)] }); }
    if (c.batido && x.batidoHora && !x.batidos.has(k)) pon({ id: 'b:' + k, t: de(x.batidoHora), hasta: noche, titulo: 'El batido', cuerpo: 'Te toca a las ' + x.batidoHora + '.', ruta: 'tronco', blando: true, botones: [['batido', 'Tomado'], ...luego(30, x)] });
    if (c.cierre && x.cierre !== k) { const t = de(c.cierreHora), sem = tocaRepasar(x.repaso, t) && diaSemana(k) === 0; pon({ id: 'c:' + k, t, hasta: t + 4 * 3600000, titulo: sem ? 'Repasar la semana' : 'Cerrar el día', cuerpo: sem ? 'Cinco minutos: qué ha salido, qué se ha parado y qué viene.' : 'Dos minutos: lo que ha salido y lo que dejas para mañana.', ruta: sem ? 'semana' : 'cierre', blando: true, botones: luego(30, x) }); }
  }
  for (const a of x.luegos || []) if (vale(a.id, x, ahora)) pon({ ...a, blando: true });
  // Mientras dura un foco no se interrumpe por nada que pueda esperar: lo que caiga dentro sale al terminar. Lo del calendario sí pasa.
  const f = x.foco, fin = f && f.estado === 'corriendo' && f.fase === 'foco' && f.fin; if (fin) for (const a of l) if (a.blando && a.t >= ahora - MIN && a.t < fin) { a.t = fin + 30000; a.hasta = Math.max(a.hasta, a.t + 30 * MIN); }
  if (c.foco) { delFoco(f, x.cfgFoco, ahora).forEach(pon); if (x.descanso && x.descanso.fin > ahora) pon({ id: 'd:' + x.descanso.fin, t: x.descanso.fin, hasta: x.descanso.fin + 2 * MIN, titulo: 'A por la serie', cuerpo: x.descanso.que || '', ruta: 'entreno', etiqueta: 'descanso', foco: true }); }
  const vistos = new Set(), lejos = aMs(sumarDias(hoy, DIAS_VISTA), '00:00'), orden = (q) => q.sort((a, b) => a.t - b.t), bien = orden(l.filter((a) => a.t > ahora - MIN && (a.examen || a.t < lejos) && !vistos.has(a.id + a.t) && vistos.add(a.id + a.t)));
  const ex = bien.filter((a) => a.examen).slice(0, 12); return orden([...ex, ...bien.filter((a) => !a.examen).slice(0, TOPE - ex.length)]);
}

/** ¿Sigue teniendo sentido? Lo ya hecho no se recuerda, y su notificación se quita de la pantalla. */
export function vale(id, x, ahora = Date.now()) {
  const [que, k] = [id[0], id.slice(2)];
  if (que === 't') return x.tareas.some((t) => t.id === k && !t.hecha); if (que === 'b') return !x.batidos.has(k); if (que === 'p') return !x.medita.some(([d, m]) => d === k && m && (m.items || []).length);
  if (que === 'l') { const v = x.lectura && x.lectura(k); return !!v && !v.hoy && !v.cumplido; } if (que === 'n') return x.entrena(k); if (que === 'c') return x.cierre !== k; if (que === 'e') { const o = x.eventos.find((e) => id.startsWith('e:' + e.clave + ':')); return !!o && !o.hecho && o.fin > ahora; } return true;
}

/** «Hoy a las 16:00», para la lista de lo próximo. */
export const cuandoAviso = (t, hoy = clave()) => { const k = clave(t); return (k === hoy ? 'Hoy' : k === sumarDias(hoy, 1) ? 'Mañana' : mayus(DIAS[diaSemana(k)])) + ', ' + hhmm(t); };
/** Las horas que se mandan al servidor, en segundos. Con la app a la vista, el final del foco no hace falta: ya lo ves. */
export const horas = (l, { oculta = false } = {}) => [...new Set(l.filter((a) => oculta || !a.foco).map((a) => Math.round(a.t / 1000)))].slice(0, 60);
