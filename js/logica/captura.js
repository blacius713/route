// «Apunta algo»: entiende lo que escribes y propone dónde va (tarea, duda o calendario) y para cuándo.
// Solo propone: siempre se puede cambiar antes de guardar.
import { clave, sumarDias, diaSemana, lunesDe, horaDe, minDe, plano, diasEntre } from '../nucleo/util.js';

const SEM = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
const MES = { enero: 1, ene: 1, febrero: 2, feb: 2, marzo: 3, mar: 3, abril: 4, abr: 4, mayo: 5, may: 5, junio: 6, jun: 6, julio: 7, jul: 7, agosto: 8, ago: 8, septiembre: 9, sep: 9, sept: 9, octubre: 10, oct: 10, noviembre: 11, nov: 11, diciembre: 12, dic: 12 };
const p2 = (n) => String(n).padStart(2, '0');
const valida = (a, m, d) => { const f = new Date(a, m - 1, d); return f.getMonth() === m - 1 && f.getDate() === d ? a + '-' + p2(m) + '-' + p2(d) : null; };
/** Un día suelto (15/1, 15 de enero): este año, o el que viene si ya pasó hace más de un mes. */
function conAno(hoy, m, d, a) { if (a) return valida(a < 100 ? 2000 + a : a, m, d); const y = +hoy.slice(0, 4), k = valida(y, m, d); return k && diasEntre(k, hoy) > 31 ? valida(y + 1, m, d) : k; }

/** Busca fecha y hora en el texto. Devuelve lo encontrado y el texto sin esas palabras. */
export function fechaHora(texto, hoy = clave()) {
  // `t` es el texto sin tildes y con la misma longitud, para poder recortar el original por las mismas posiciones
  const t = [...String(texto)].map((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()[0] || c).join(''); const orig = [...String(texto)].join('');
  const cortes = []; let fecha = null, hora = null, fin = null, m;
  const coge = (re, f) => { m = t.match(re); if (!m) return false; const v = f(m); if (!v) return false; cortes.push([m.index, m.index + m[0].length]); return v; };
  const horaOk = (h, mi, franja) => { h = +h; mi = +(mi || 0); if (h > 24 || mi > 59) return null; if (/tarde|noche/.test(franja || '') && h < 12) h += 12; else if (!franja && h >= 1 && h <= 7) h += 12; return p2(h % 24) + ':' + p2(mi); };
  fecha = coge(/\b(?:para |el )?pasado manana\b/, () => sumarDias(hoy, 2))
    || coge(/\b(?:para )?manana\b(?! por la| a la manana)/, () => sumarDias(hoy, 1)) || coge(/\b(?:para )?manana\b/, () => sumarDias(hoy, 1))
    || coge(/\b(?:para )?(?:hoy|esta (?:tarde|noche|manana))\b/, () => hoy)
    || coge(/\b(?:para )?(?:el )?(\d{1,2})\s*(?:de\s+)?(ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|mayo?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sept?(?:iembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)\b(?:\s+(?:de(?:l)?\s+)?(\d{4}))?/, (x) => conAno(hoy, MES[x[2]], +x[1], x[3] ? +x[3] : 0))
    || coge(/\b(?:para )?(?:el )?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/, (x) => conAno(hoy, +x[2], +x[1], x[3] ? +x[3] : 0))
    || coge(/\b(?:para )?(?:el |este |proximo )*(domingo|lunes|martes|miercoles|jueves|viernes|sabado)(?:(?: de)? (la semana que viene|la proxima semana|esta semana)| que viene)?\b/, (x) => { const n = (SEM[x[1]] - diaSemana(hoy) + 7) % 7; return x[2] ? sumarDias(lunesDe(hoy), (SEM[x[1]] + 6) % 7 + (x[2] === 'esta semana' ? 0 : 7)) : sumarDias(hoy, n || 7); })
    || coge(/\b(?:para )?el dia (\d{1,2})\b/, (x) => { const d = +x[1], [a, me] = hoy.split('-').map(Number); const k = valida(a, me, d); if (k && k >= hoy) return k; return me === 12 ? valida(a + 1, 1, d) : valida(a, me + 1, d); }) || null;
  // «esta semana», sin día: la tarea se queda en esa semana
  const sem = fecha ? null : coge(/\b(?:para )?(?:la semana que viene|la proxima semana)\b/, () => sumarDias(lunesDe(hoy), 7)) || coge(/\b(?:para )?esta semana\b/, () => lunesDe(hoy)) || null;
  const f = '(?:\\s*(?:de|por) la (manana|tarde|noche))?';
  const par = coge(new RegExp('\\b(?:de |desde las )?(\\d{1,2})(?::(\\d{2}))?\\s*(?:h)?\\s*(?:-|–|a|hasta las)\\s*(?:las )?(\\d{1,2})(?::(\\d{2}))?\\s*(?:h\\b)?' + f + '(?![\\d/])'), (x) => {
    if (!x[2] && !x[4] && !/\bde |desde|h\b|-|–/.test(x[0])) return null; // «2 a 3» suelto no es una hora
    let a = horaOk(x[1], x[2], x[5]), b = horaOk(x[3], x[4], x[5]); if (!a || !b) return null; if (minDe(b) <= minDe(a) && minDe(a) >= 720 && +x[3] < 12) b = horaDe(minDe(b) % 720 + 720); return { a, b }; });
  if (par) { hora = par.a; fin = par.b; } else hora = coge(new RegExp('\\ba las? (\\d{1,2})(?:[:.](\\d{2})| y (media|cuarto))?\\s*(?:h\\b)?' + f), (x) => horaOk(x[1], x[3] === 'media' ? 30 : x[3] === 'cuarto' ? 15 : x[2], x[4]))
    || coge(new RegExp('\\b(\\d{1,2}):(\\d{2})\\s*(?:h\\b)?' + f), (x) => { const h = +x[1], mi = +x[2]; if (h > 23 || mi > 59) return null; return x[3] ? horaOk(h, mi, x[3]) : p2(h) + ':' + p2(mi); })
    || coge(new RegExp('\\b(\\d{1,2})\\s*h\\b' + f), (x) => horaOk(x[1], 0, x[2] || (+x[1] > 7 ? 'x' : ''))) || null;
  let limpio = orig; cortes.sort((a, b) => b[0] - a[0]).forEach(([a, b]) => { limpio = limpio.slice(0, a) + ' ' + limpio.slice(b); });
  limpio = limpio.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/^[\s,.;:-]+|[\s,;:-]+$/g, '').replace(/\s+(?:para|el|de|a|en|por la|por)$/i, '');
  return { fecha, hora, fin, sem, limpio: limpio || orig.trim() };
}

const DUDA = /\?|¿|^(y si|no se |no entiendo|me preocupa|me da miedo|me agobia|me ronda|tengo miedo|tengo dudas|dudo|deberia|vale la pena|merece la pena|por que|como hago|que pasa si|estoy preocupad|me siento|siento que)/;
/** Una lista escrita a mano, línea a línea y sin sus viñetas. */
export const lineas = (t, n = 12) => String(t || '').split('\n').map((x) => x.replace(/^\s*(?:[-–—•*]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean).slice(0, n);

/** Propone destino. `ramas` son tus frentes: si el texto nombra uno, se asigna. `min`: qué hora es, en minutos; «a las 9», escrito por la noche, es mañana. */
export function interpretar(texto, { hoy = clave(), ramas = [], min = 0 } = {}) {
  const f = fechaHora(texto, hoy), t = plano(texto);
  const rama = ramas.map((r) => ({ r, n: plano(r.nombre) })).filter((x) => x.n.length > 1 && new RegExp('(^|[^a-z0-9])' + x.n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)').test(t)).sort((a, b) => b.n.length - a.n.length)[0];
  const tipo = /\b(examen|parcial|midterm)\b/.test(t) ? 'examen' : /\b(reunion|entrevista|quedar con|llamada|call)\b/.test(t) ? 'reunion' : /\b(estudiar|repasar|repaso|biblioteca)\b/.test(t) ? 'estudio' : /\b(entrenar|entreno|gym|gimnasio|push|pull)\b/.test(t) ? 'entreno' : 'otro';
  const destino = DUDA.test(t) ? 'duda' : f.hora || (f.fecha && ['examen', 'reunion'].includes(tipo)) ? 'agenda' : 'tarea', supuesta = !f.fecha && !!f.hora;
  return { destino, texto: destino === 'duda' ? String(texto).trim() : f.limpio, fecha: supuesta ? sumarDias(hoy, minDe(f.hora) < min - 30 ? 1 : 0) : f.fecha, supuesta, hora: f.hora, fin: f.fin, sem: f.hora ? null : f.sem, rama: rama ? rama.r.id : null, tipo };
}
