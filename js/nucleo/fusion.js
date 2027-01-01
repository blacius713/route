// Qué hacer cuando el móvil y la hoja han cambiado lo mismo.
// Se compara con la última versión que los dos tenían en común («base»): lo que solo ha cambiado un lado, se respeta.
import { igual, plano } from './util.js';

const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);

/** Campo a campo: si aquí no lo has tocado, vale lo de la hoja; si lo has tocado, vale lo tuyo. */
export function tresVias(base, local, remoto) {
  if (!obj(local) || !obj(remoto)) return igual(local, base) ? remoto : local;
  const b = obj(base) ? base : {}; const out = {};
  for (const k of new Set([...Object.keys(remoto), ...Object.keys(local)])) {
    const v = igual(local[k], b[k]) ? remoto[k] : local[k];
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/** Listas de cosas con identificador: une lo nuevo de los dos lados y respeta lo que borró cualquiera. */
export function fusionarLista(base = [], local = [], remoto = [], id = (x) => x.id, unir = tresVias) {
  const B = new Map(base.map((x) => [id(x), x])), L = new Map(local.map((x) => [id(x), x])), R = new Map(remoto.map((x) => [id(x), x]));
  const out = [];
  for (const [k, l] of L) {
    if (R.has(k)) out.push(unir(B.get(k), l, R.get(k)));
    else if (!B.has(k) || !igual(B.get(k), l)) out.push(l); // nuevo aquí, o borrado allí pero cambiado aquí
  }
  for (const [k, r] of R) if (!L.has(k) && (!B.has(k) || !igual(B.get(k), r))) out.push(r);
  return out;
}

/** Las series se reconocen por la hora a la que se guardaron. */
const series = (b, l, r) => fusionarLista(b, l, r, (s) => s.at ?? JSON.stringify(s)).sort((x, y) => (x.at || 0) - (y.at || 0));

/** Entreno en curso ({workout, savedAt}). */
export function fusionarEntreno(base, local, remoto) {
  const b = base && base.workout, l = local && local.workout, r = remoto && remoto.workout;
  if (!l || !r || l.id !== r.id) return (remoto && remoto.savedAt || 0) > (local && local.savedAt || 0) ? remoto : local;
  const mismo = b && b.id === l.id ? b : {};
  const w = tresVias(mismo, l, r);
  w.exercises = fusionarLista(mismo.exercises, l.exercises, r.exercises, (e) => plano(e.name), (eb, el, er) => {
    const e = tresVias(eb, el, er); e.sets = series((eb || {}).sets || [], el.sets || [], er.sets || []); return e;
  });
  const nombre = l.exercises[l.idx] && plano(l.exercises[l.idx].name);
  w.idx = Math.max(0, w.exercises.findIndex((e) => plano(e.name) === nombre));
  return { workout: w, savedAt: Math.max(local.savedAt || 0, remoto.savedAt || 0) };
}

/** ¿Este documento se puede fusionar, o gana el último que escribe? */
export const fusionable = (ruta) => /^(state\/(current|deleted)|foco\/|medita\/|lectura\/|libros\/|archivo\/|ramas\/|rumbo\/|repaso\/|settings\/|templates\/|dudas\/|tareas\/|agenda\/|bandeja\/|sessions\/)/.test(ruta);

export function fusionar(ruta, base, local, remoto) {
  if (remoto === undefined || igual(base, remoto)) return local;
  if (ruta === 'state/current') return fusionarEntreno(base, local, remoto);
  if (ruta === 'state/deleted') return { ids: [...new Set([...(remoto.ids || []), ...(local.ids || [])])].slice(-800) };
  if (/^(foco|medita|lectura|archivo)\//.test(ruta)) return { ...tresVias(base, local, remoto), items: fusionarLista((base || {}).items, local.items, remoto.items) };
  if (ruta === 'ramas/all' || ruta === 'rumbo/all' || ruta === 'libros/all') return { ...tresVias(base, local, remoto), lista: fusionarLista((base || {}).lista, local.lista, remoto.lista) };
  if (ruta === 'bandeja/vistos') return { ids: { ...(remoto.ids || {}), ...(local.ids || {}) } };
  return fusionable(ruta) ? tresVias(base, local, remoto) : local;
}
