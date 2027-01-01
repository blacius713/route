// Leer: un objetivo por semana que eliges tú (días, minutos o páginas), los libros y los ratos. Un foco puesto en «Lectura» también cuenta.
import { clave, sumarDias, lunesDe, diasEntre, diaTxt, suma, plural } from '../nucleo/util.js';
import { minTxt } from './foco.js';

/** Con este nombre se guarda un foco de lectura, en el sitio del frente. */
export const LEER = 'leer';
/** En qué se mide, entre qué topes y con qué se empieza. De serie, cuatro días de siete: un objetivo con hueco para una mala semana se cumple más que uno de todos los días. */
export const MEDIDAS = {
  dias: { nombre: 'Días', min: 1, max: 7, paso: 1, serie: 4 },
  min: { nombre: 'Minutos', min: 30, max: 900, paso: 30, serie: 120 },
  pag: { nombre: 'Páginas', min: 10, max: 600, paso: 10, serie: 70 },
};
const dePag = (n) => plural(n, 'página', 'páginas'), deDias = (n) => plural(n, 'día', 'días');
export const medidaTxt = (que, n) => (que === 'min' ? minTxt(n) : que === 'pag' ? dePag(n) : deDias(n));
export const objetivoTxt = (o) => medidaTxt(o.que, o.n) + ' por semana';

/** Todos los ratos: los apuntados a mano y los focos de lectura. Las dos listas vienen como [clave, {items}]. */
export const ratos = (lectura = [], foco = []) => [...lectura.flatMap(([, d]) => (d && d.items) || []), ...foco.flatMap(([, d]) => ((d && d.items) || []).filter((x) => x.rama === LEER))];
/** Cómo va la semana, de lunes a domingo. Leer un rato ya cuenta como día, sea lo que sea. */
export function vaLectura(obj, items = [], hoy = clave()) {
  const lunes = lunesDe(hoy), dias = new Set(), v = { dias: 0, min: 0, pag: 0 };
  for (const x of items) { const k = clave(x.ini); if (k < lunes || k > hoy) continue; dias.add(k); v.min += +x.min || 0; v.pag += +x.pag || 0; } v.dias = dias.size;
  const que = obj && MEDIDAS[obj.que] ? obj.que : '', hechos = v[que || 'dias'];
  return { ...v, semana: Array.from({ length: 7 }, (_, i) => { const k = sumarDias(lunes, i); return { k, si: dias.has(k), hoy: k === hoy }; }), hoy: dias.has(hoy), que, hechos, de: que ? obj.n : 0, cumplido: !!que && hechos >= obj.n };
}
export const vaTxt = (v) => (v.que === 'min' ? `${minTxt(v.hechos)} de ${minTxt(v.de)}` : v.que === 'pag' ? `${v.hechos} de ${dePag(v.de)}` : v.que ? `${v.hechos} de ${deDias(v.de)}` : v.dias ? deDias(v.dias) + ' esta semana' : 'Nada esta semana');

/** «Título / autor», escrito de cualquier manera. */
export function leerLibro(txt) { const [t = '', autor = ''] = String(txt || '').split(/\s*[|·]\s*|\s+[—–]\s+|\s+\/\s*|\s*\/\s+/).map((x) => x.replace(/^[\s«"“]+|[\s»"”.]+$/g, '')).filter(Boolean); return { t, ...(autor ? { autor } : {}) }; }
export const porDonde = (b) => (b && b.de ? `Página ${b.pag || 0} de ${b.de}` : b && b.pag ? 'Página ' + b.pag : '');
/** Cuándo lo acabarías al ritmo de las últimas cuatro semanas. Con menos de tres ratos o de una semana no se dice nada. */
export function acabaras(b, items = [], hoy = clave()) {
  if (!b || !b.de || !((b.pag || 0) < b.de)) return ''; const l = items.filter((x) => x.libro === b.id && x.pag > 0 && diasEntre(clave(x.ini), hoy) < 28); if (l.length < 3) return '';
  const dias = diasEntre(clave(Math.min(...l.map((x) => x.ini))), hoy) + 1; if (dias < 7) return '';
  const faltan = Math.ceil(((b.de - (b.pag || 0)) * dias) / suma(l, (x) => x.pag)); return faltan > 180 ? '' : diaTxt(sumarDias(hoy, faltan), hoy);
}
/** Lo que le cuentas a un chat de Mente: qué lees, por dónde vas y cómo llevas la semana. */
export function lecturaTxt({ libro = null, objetivo = null, va = null, luego = [] }) {
  return [libro ? `Leyendo «${libro.t}»${libro.autor ? ', de ' + libro.autor : ''}${porDonde(libro) ? '. ' + porDonde(libro) : ''}.` : '', objetivo && va ? `Mi objetivo de lectura: ${objetivoTxt(objetivo)}. Esta semana llevo ${vaTxt(va)}.` : '', luego.length ? 'Por leer: ' + luego.slice(0, 6).map((b) => '«' + b.t + '»').join(', ') + '.' : ''].filter(Boolean).join('\n');
}
