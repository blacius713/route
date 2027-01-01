// La bandeja: una pestaña de tu hoja donde cualquier chat de Claude puede dejar tareas, fechas y novedades.
// Route la lee y tú decides qué entra. Es el puente con tus chats, porque la app no puede leerlos.
import { firma, plano, esClave } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { fechaHora } from './captura.js';

export const PESTANA = 'Bandeja';
export const COLUMNAS = ['fecha', 'origen', 'tipo', 'texto', 'para', 'hora', 'enlace'];
const TIPOS = { tarea: 'tarea', reto: 'tarea', lectura: 'lectura', libro: 'lectura', fecha: 'fecha', evento: 'fecha', examen: 'fecha', reunion: 'fecha', novedad: 'novedad', nota: 'novedad', rumbo: 'rumbo', objetivo: 'rumbo', expectativa: 'rumbo', practica: 'practica', meditacion: 'practica', duda: 'duda', preocupacion: 'duda' };
/** Lo que sale de la charla de la semana se acepta en Mente; lo demás, en Avance. «Raíces» es como se llamaba antes. */
export const deRaices = (a) => ['rumbo', 'practica', 'duda', 'lectura'].includes(a.tipo) || ['raices', plano(NOMBRE.raices)].includes(plano(a.origen));

/** Filas de la pestaña -> avisos con identificador estable. Tolera columnas cambiadas de orden y filas a medias. */
export function leerBandeja(filas, ramas = []) {
  if (!filas || filas.length < 2) return []; const cab = filas[0].map(plano), ix = (n) => cab.indexOf(n); const out = [], vistos = new Set();
  for (const f of filas.slice(1)) {
    const v = (n) => { const i = ix(n); return i < 0 ? '' : String(f[i] ?? '').trim(); }; const texto = v('texto'); if (!texto) continue;
    const id = firma([v('fecha'), v('origen'), v('tipo'), texto, v('para')].map(plano).join('|')); if (vistos.has(id)) continue; vistos.add(id);
    let para = v('para'); if (para && !esClave(para)) para = fechaHora(para).fecha || '';
    const origen = v('origen'), o = plano(origen), rama = ramas.find((r) => { const n = plano(r.nombre); return n && o && (n === o || o.includes(n) || n.includes(o)); });
    const enlace = /^https:\/\//.test(v('enlace')) ? v('enlace') : '';
    out.push({ id, fecha: v('fecha'), origen, tipo: TIPOS[plano(v('tipo'))] || 'novedad', clase: plano(v('tipo')), texto, para: para || null, hora: /^\d{1,2}:\d{2}$/.test(v('hora')) ? v('hora').padStart(5, '0') : null, enlace, rama: rama ? rama.id : null });
  }
  return out;
}
export const sinVer = (avisos, vistos) => avisos.filter((a) => !((vistos || {}).ids || {})[a.id]);

/** Cómo está un frente, en texto corto, para empezar a hablar en su chat sin tener que explicarlo. */
export function resumenParaChat({ nombre, nota, tareas = [], fechas = [], minutos = '', lectura = '', hoy = '' }) {
  return ['Route · ' + nombre + (hoy ? ', ' + hoy : ''), nota && nota.trim() ? 'Dónde lo dejé: ' + nota.trim() : '', tareas.length ? 'Tareas pendientes:\n' + tareas.map((t) => '- ' + t).join('\n') : '', fechas.length ? 'Próximas fechas:\n' + fechas.map((f) => '- ' + f).join('\n') : '', lectura, minutos ? 'Últimos siete días: ' + minutos + ' de foco.' : ''].filter(Boolean).join('\n\n');
}

/** Mensaje para pegar una vez en cada chat: le explica cómo dejar cosas en Route. `mente`: es uno de los de Mente, con retos y lecturas. */
export function mensajeParaChat(nombre, idHoja, { mente = false } = {}) {
  return `Cuando te diga «manda esto a Route», guarda lo que hayamos decidido en mi hoja de Google «Route Salud»${idHoja ? ' (' + idHoja + ')' : ''}, pestaña «${PESTANA}», con el conector de Google Sheets.
Añade una fila por cosa, al final y sin tocar lo que ya haya, con estas columnas y en este orden:
${COLUMNAS.join(' | ')}
- fecha: la de hoy, AAAA-MM-DD.
- origen: ${nombre}
- tipo: ${mente ? 'reto, tarea, lectura, duda, evento o novedad' : 'tarea, examen, reunion, evento, lectura o novedad'}.
- texto: una sola idea, corta y que se entienda sin leer este chat. Si es una lectura, «título / autor».
- para: AAAA-MM-DD si tiene fecha${mente ? ' (un reto, el día que toque hacerlo)' : ''}; si no, vacío.
- hora: HH:MM si la tiene; si no, vacío.
- enlace: el de la página que toque (una oferta, un formulario); si no, vacío.
Si la pestaña no existe, créala con esa cabecera. No inventes fechas: si no las sabes, déjalas vacías y dímelo. Al acabar, dime cuántas filas has añadido.

Y si te pregunto qué tengo pendiente o cómo voy, míralo tú en la misma hoja, pestaña «RouteDB»: lee primero solo la columna A, que dice qué es cada fila, y después solo las que hagan falta (tareas/…, agenda/…, ramas/all, libros/all y lectura/…; desde la columna C está el contenido, en JSON). Las de dudas/… no las abras: son privadas. Ahí no escribas nunca.`;
}
