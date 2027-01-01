// Lo que las pantallas saben de los datos: lecturas ya preparadas y cambios con nombre.
// Nadie más toca el almacén. Lo que devuelven las lecturas es de solo lectura; para cambiar algo se usa una función de aquí.
import { clonar, clave, diasEntre, diaSemana, sumarDias, uid, plano, hhmm, num, aNum, mayus, minDe, horaDe } from './nucleo/util.js';
import { AJUSTES, PLANTILLAS, FOCO, MEDITA, AVISOS, TIPOS } from './nucleo/config.js';
import { soloHoy } from './nucleo/memoria.js';
import * as E from './logica/entreno.js';
import * as F from './logica/foco.js';
import { juntar, examenes } from './logica/agenda.js';
import { descanso, pistaExamen } from './logica/dia.js';
import { repartir } from './logica/tareas.js';
import { vida } from './logica/planta.js';
import * as P from './logica/pausa.js';
import { estadoDe } from './logica/dudas.js';
import { interpretar } from './logica/captura.js';
import { LEER, ratos, vaLectura } from './logica/lectura.js';

let almacen = null, alFallar = () => {};
export function usarAlmacen(a, fallo = () => {}) { almacen = a; alFallar = fallo; memo.clear(); }
export const elAlmacen = () => almacen;
/** ¿Ya hay algo que enseñar? En un móvil nuevo, hasta la primera lectura de la hoja no se sabe qué existe y qué no. */
export const hayDatos = () => almacen.estado.leido > 0 || almacen.rutas().length > 0;

const memo = new Map();
/** Guarda el resultado mientras no cambie ningún dato. */
function de(k, f) { const m = memo.get(k); if (m && m.v === almacen.version) return m.r; const r = f(); memo.set(k, { v: almacen.version, r }); return r; }
function guardar(ruta, data, op) { const bien = almacen.poner(ruta, data, op); if (!bien) alFallar(); return bien; }
function quitar(ruta, op) { const bien = almacen.borrar(ruta, op); if (!bien) alFallar(); return bien; }
const conId = (prefijo) => almacen.lista(prefijo).filter(([, d]) => d).map(([id, d]) => ({ ...d, id }));
const sinId = ({ id, ...d }) => d;

// ---------- ajustes ----------
export const perfil = () => almacen.leer('context/perfil') || null;
export const ajustes = () => de('ajustes', () => ({ ...AJUSTES, ...(almacen.leer('settings/main') || {}) }));
export const ajustar = (k, v) => guardar('settings/main', { ...(almacen.leer('settings/main') || {}), [k]: v });
export const cfgFoco = () => de('cfgFoco', () => ({ ...FOCO, ...(almacen.leer('settings/foco') || {}) }));
export const ajustarFoco = (k, v) => guardar('settings/foco', { ...(almacen.leer('settings/foco') || {}), [k]: v });
export const cfgMedita = () => de('cfgMedita', () => ({ ...MEDITA, ...(almacen.leer('settings/medita') || {}) }));
export const cfgAvisos = () => de('cfgAvisos', () => ({ ...AVISOS, ...(almacen.leer('settings/avisos') || {}) }));
export const ajustarAvisos = (k, v) => guardar('settings/avisos', { ...(almacen.leer('settings/avisos') || {}), [k]: v });
export const ajustarMedita = (k, v) => guardar('settings/medita', { ...(almacen.leer('settings/medita') || {}), [k]: v });

// ---------- Cuerpo: entrenos ----------
export const plantillas = () => de('plantillas', () => ({ ...PLANTILLAS, ...(almacen.leer('templates/all') || {}) }));
export const plan = () => almacen.leer('plan/next') || null;
const fuera = () => de('fuera', () => new Set((almacen.leer('state/deleted') || {}).ids || []));
export const sesiones = () => de('sesiones', () => { const f = fuera(); return conId('sessions/').filter((s) => s.startedAt && !f.has(s.id)).sort((a, b) => b.startedAt - a.startedAt); });
export const sesion = (id) => sesiones().find((s) => s.id === id) || null;
export function cambiarSesion(id, f) { const s = clonar(almacen.leer('sessions/' + id)); if (!s) return; f(s); guardar('sessions/' + id, s); }
/** Comidas del día que hayas ido contando a Claude: {kcal, prot, carb, grasa} o null. */
export const pesos = () => de('pesos', () => { const f = fuera(); return conId('weights/').filter((w) => w.kg && !f.has('weights/' + w.id)).sort((a, b) => a.at - b.at); });
export const batidos = () => de('batidos', () => new Map(almacen.lista('batido/')));
let fitbit = {};
export const ponerFitbit = (m) => { fitbit = m || {}; };
/** Exámenes de las próximas dos semanas que aún no han terminado, el más cercano primero. */
export const examenesCerca = () => { const hoy = clave(); return examenes(eventos(hoy, sumarDias(hoy, 14)), hoy).filter((e) => e.fin > Date.now()); };
/**
 * Qué entreno toca: lo que has elegido hoy, lo que tengas en el calendario, el plan de Claude o el que más tiempo lleva.
 * Y si hoy conviene descansar, por qué (`descanso`, vacío si no). Lo que dice qué toca y lo que dice cuándo van por separado.
 */
export function sugerencia() {
  const base = E.sugerencia(sesiones(), plan(), plantillas()), hoy = clave(), mio = soloHoy('entreno'), cal = eventos(hoy, hoy).find((e) => e.tipo === 'entreno' && !e.hecho), t = mio || (cal && cal.plan), ex = examenesCerca();
  base.descanso = descanso({ sesiones: sesiones(), examenes: ex, recuperacion: aNum((fitbit[hoy] || {}).recuperacion), elegido: !!(mio || cal), hoy }); base.pista = pistaExamen(ex);
  if (!t) return { ...base, de: base.deClaude ? 'claude' : 'tiempo' }; const de = mio ? 'ti' : 'calendario'; if (t === base.type) return { ...base, de };
  const p = (plantillas()[t] || [])[0], h = p && E.anteriores(sesiones(), p)[0], b = h && E.mejorSerie(h.ex), d = diasSin(t);
  return { ...base, type: t, de, deClaude: false, reason: d == null ? '' : d === 0 ? 'Ya lo has hecho hoy.' : 'La última vez fue hace ' + d + (d === 1 ? ' día.' : ' días.'), objective: b ? p + ': la última vez, ' + num(b.kg, 2) + ' × ' + b.reps : '' };
}
/** Entrenos terminados y sin análisis de los últimos 45 días, del más viejo al más nuevo. */
export const sinAnalizar = () => sesiones().filter((s) => !s.analysis && s.endedAt && Date.now() - s.startedAt < 45 * 86400000).reverse();
export const nombresEjercicios = () => de('ejercicios', () => { const v = new Map(); for (const n of [...sesiones().flatMap((s) => (s.exercises || []).map((e) => e.name)), ...Object.values(plantillas()).flat()]) if (n && !v.has(plano(n))) v.set(plano(n), n); return [...v.values()].sort((a, b) => a.localeCompare(b, 'es')); });

function marcarBorrado(id, si) { const ids = (almacen.leer('state/deleted') || {}).ids || []; guardar('state/deleted', { ids: si ? [...ids.filter((x) => x !== id), id].slice(-800) : ids.filter((x) => x !== id) }); }
/** Devuelve cómo deshacerlo. */
export function borrarSesion(id) { const s = clonar(almacen.leer('sessions/' + id)); quitar('sessions/' + id); marcarBorrado(id, true); return () => { marcarBorrado(id, false); guardar('sessions/' + id, s); }; }
export function guardarPeso(kg, { at = Date.now(), source = 'manual' } = {}) { const id = uid('w'); guardar('weights/' + id, { kg, at, source }); return id; }
export function borrarPeso(id) { // los pesajes con foto los vuelve a crear la hoja: hay que recordar que están borrados
  const w = clonar(almacen.leer('weights/' + id)), foto = /^f\d{8}/.test(id);
  if (foto) marcarBorrado('weights/' + id, true); else quitar('weights/' + id);
  return () => { if (foto) marcarBorrado('weights/' + id, false); else guardar('weights/' + id, w); };
}
export function ponerBatido(k, si) { if (si) guardar('batido/' + k, { at: Date.now() }, { espera: 300 }); else quitar('batido/' + k, { espera: 300 }); }

export const actual = () => { const c = almacen.leer('state/current'); return (c && c.workout) || null; };
/** Cambia el entreno en curso. Se guarda en el móvil al momento y sube unos segundos después de dejar de tocar. */
export function cambiarEntreno(f, espera = 4000) { const w = clonar(actual()); if (!w) return null; f(w); guardar('state/current', { workout: w, savedAt: Date.now() }, { espera }); return w; }
const vaciarEntreno = () => guardar('state/current', { workout: null, savedAt: Date.now() }, { espera: 300 });
export function empezarEntreno(type) {
  const w = { id: uid('s'), type, startedAt: Date.now(), exercises: (plantillas()[type] || []).map((n) => ({ name: n, sets: [] })), idx: 0, notes: '', restEndsAt: 0 };
  if (!w.exercises.length) w.exercises.push({ name: 'Ejercicio', sets: [] });
  guardar('state/current', { workout: w, savedAt: Date.now() }, { espera: 300 }); return w;
}
export function descartarEntreno() { const w = clonar(actual()); vaciarEntreno(); return () => guardar('state/current', { workout: w, savedAt: Date.now() }); }
/** Los ejercicios que dejas hoy son los que saldrán la próxima vez. */
export const guardarRutina = (tipo, l) => guardar('templates/all', { ...(almacen.leer('templates/all') || {}), [tipo]: l });
export function recordarPlantilla(w = actual()) { if (!w) return; const n = w.exercises.map((e) => e.name); if (JSON.stringify(plantillas()[w.type]) !== JSON.stringify(n)) guardar('templates/all', { ...(almacen.leer('templates/all') || {}), [w.type]: n }); }
/** Lo que sale escrito para la próxima serie: lo que llevas a medias, tu última serie de hoy o la primera de la vez anterior. */
export function borradorSerie(w, ex) {
  if (ex.draft) return { tags: {}, ...ex.draft }; const prev = (ex.sets || []).at(-1), h = prev ? null : E.anteriores(sesiones(), ex.name, w.startedAt)[0]; const ref = prev || (h && h.ex.sets[0]);
  return { kg: ref ? +ref.kg : 0, reps: ref ? +ref.reps : 0, tags: {} };
}
/** Pasa el entreno en curso a sesión terminada. */
export function cerrarEntreno() {
  const w = clonar(actual()); if (!w) return null; const k = w.checkin || {}, si = k.caf === 'Sí';
  const s = { type: w.type, startedAt: w.startedAt, endedAt: w.endedAt || Date.now(), notes: w.notes || '', exercises: w.exercises.map((e) => ({ name: e.name, sets: e.sets || [] })),
    checkin: { caf: k.caf ?? null, cafTipo: si ? k.cafTipo ?? null : null, cafMg: si ? k.cafMg ?? null : null, cafHora: si ? k.cafHora || '' : '', energy: k.energy ?? null, sleep: null, pains: k.pains || [] }, status: 'pendiente', requestedAt: Date.now() };
  if (k.pesar && k.kg) { guardarPeso(k.kg, { source: 'checkin' }); s.checkin.weight = k.kg; }
  recordarPlantilla(w); guardar('sessions/' + w.id, s, { espera: 300 }); vaciarEntreno(); return w.id;
}

// ---------- Avance: foco, tareas y frentes ----------
export const diasFoco = () => de('diasFoco', () => almacen.lista('foco/'));
export const resumenFoco = () => F.resumen(diasFoco(), clave());
/** Minutos de foco seguidos, sin un descanso en medio. */
export const sinParar = (ahora = Date.now()) => P.sinParar((almacen.leer('foco/' + clave(ahora)) || {}).items, ahora, cfgFoco().corto);
export const diaLibre = (hoy = clave()) => (cfgFoco().libres || []).includes(diaSemana(hoy));
export function apuntarFoco(r) { const k = 'foco/' + clave(r.ini), d = clonar(almacen.leer(k)) || { items: [] }; d.items = [...(d.items || []).filter((x) => x.id !== r.id), r].sort((a, b) => a.ini - b.ini); guardar(k, d); }
export function cambiarFoco(k, id, f) { const d = clonar(almacen.leer('foco/' + k)); if (!d) return; const x = (d.items || []).find((i) => i.id === id); if (!x) return; if (f === null) d.items = d.items.filter((i) => i.id !== id); else f(x); guardar('foco/' + k, d); }

export const tareas = () => de('tareas', () => conId('tareas/').filter((t) => t.t));
export function guardarTarea(t) { const id = t.id || uid('t'); guardar('tareas/' + id, { creada: Date.now(), ...sinId(t) }); return id; }
export function cambiarTarea(id, f) { const t = clonar(almacen.leer('tareas/' + id)); if (!t) return; f(t); guardar('tareas/' + id, t); }
export function borrarTarea(id) { const t = clonar(almacen.leer('tareas/' + id)); quitar('tareas/' + id); return () => guardar('tareas/' + id, t); }
export const gruposTareas = (rama = null) => { const hoy = clave(); return de('grupos' + rama + hoy, () => repartir(tareas().filter((t) => !rama || t.rama === rama), hoy)); };
/** Una vez al día: las tareas hechas hace más de un mes pasan a un solo documento por mes, para que la hoja no engorde. */
export function archivar(ahora = Date.now()) {
  const viejas = tareas().filter((t) => t.hecha && ahora - t.hecha > 35 * 86400000), meses = {}; for (const t of viejas) (meses[clave(t.hecha).slice(0, 7)] = meses[clave(t.hecha).slice(0, 7)] || []).push(t);
  for (const [m, l] of Object.entries(meses)) { const d = clonar(almacen.leer('archivo/' + m)) || { items: [] }, ids = new Set(d.items.map((x) => x.id)); d.items.push(...l.filter((t) => !ids.has(t.id)).map((t) => ({ id: t.id, t: t.t, rama: t.rama || null, hecha: t.hecha }))); if (guardar('archivo/' + m, d)) l.forEach((t) => quitar('tareas/' + t.id)); }
  return viejas.length;
}

const todasRamas = () => (almacen.leer('ramas/all') || {}).lista || [];
/** Los frentes abiertos. Los cerrados se guardan aparte: su tiempo y sus tareas siguen teniendo nombre. */
export const ramas = () => de('ramas', () => todasRamas().filter((r) => !r.cerrada));
/** Los de Mente son chats con los que piensas o aprendes, no frentes: se guardan igual, con `parte`, y salen en otro sitio. */
export const frentes = () => de('frentes', () => ramas().filter((r) => r.parte !== 'raices'));
export const chatsMente = () => de('chatsMente', () => ramas().filter((r) => r.parte === 'raices'));
export const ramasCerradas = () => de('cerradas', () => todasRamas().filter((r) => r.cerrada).sort((a, b) => b.cerrada - a.cerrada));
export const rama = (id) => (id ? todasRamas().find((r) => r.id === id) || null : null);
export const nombreRama = (id) => (id === LEER ? 'Lectura' : (rama(id) || {}).nombre || '');
export function cambiarRamas(f) { const l = clonar(todasRamas()); const r = f(l); guardar('ramas/all', { ...(almacen.leer('ramas/all') || {}), lista: r || l }); }
/** Crea varios frentes de una vez: «Estadística, Club, Prácticas». */
export function crearRamas(txt) {
  const nombres = String(txt).split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean), igual = (n) => (r) => plano(r.nombre) === plano(n), out = [];
  for (const n of nombres) { if (ramas().some(igual(n)) || out.some(igual(n))) continue; const vieja = ramasCerradas().find(igual(n)); out.push(vieja ? { ...clonar(vieja), cerrada: 0 } : { id: uid('r'), nombre: n, creada: Date.now() }); }
  if (out.length) cambiarRamas((l) => [...l.filter((r) => !out.some((o) => o.id === r.id)), ...out.map((o) => { if (!o.cerrada) delete o.cerrada; return o; })]); return out;
}
/** Un chat suelto, en Mente o como un frente más. Si ya había uno con ese nombre, es el mismo: se le pone el enlace y, si estaba cerrado, se reabre. */
export function crearChat({ nombre, parte = 'hojas', chat = '' }) {
  const ya = todasRamas().find((r) => plano(r.nombre) === plano(nombre)), id = ya ? ya.id : uid('r');
  cambiarRamas((l) => { let r = l.find((x) => x.id === id); if (!r) l.push((r = { id, nombre, creada: Date.now() })); delete r.cerrada; if (chat) r.chat = chat; if (parte === 'raices') r.parte = parte; else delete r.parte; }); return id;
}
export function cambiarRama(id, f) { cambiarRamas((l) => { const r = l.find((x) => x.id === id); if (r) f(r); }); }
export function cerrarRama(id) { cambiarRama(id, (r) => { r.cerrada = Date.now(); }); return () => abrirRama(id); }
export function abrirRama(id) { cambiarRama(id, (r) => { delete r.cerrada; r.visto = Date.now(); }); }
export function borrarRama(id) { const r0 = clonar(rama(id)); cambiarRamas((l) => l.filter((r) => r.id !== id)); return () => cambiarRamas((l) => [...l, r0]); }

export const vistosBandeja = () => almacen.leer('bandeja/vistos') || { ids: {} };
export function verEnBandeja(ids, si = true) { const v = clonar(vistosBandeja()); v.ids = v.ids || {}; ids.forEach((i) => { if (si) v.ids[i] = Date.now(); else delete v.ids[i]; }); const l = Object.entries(v.ids).sort((a, b) => b[1] - a[1]).slice(0, 1500); guardar('bandeja/vistos', { ids: Object.fromEntries(l) }); }

// ---------- calendario ----------
let google = [], versionGoogle = 0;
export function ponerGoogle(l) { google = l || []; versionGoogle++; }
export const agenda = () => almacen.lista('agenda/');
export const evento = (id) => almacen.leer('agenda/' + id) || null;
export const eventos = (desde, hasta) => de(`ev${desde}${hasta}${versionGoogle}`, () => juntar({ agenda: agenda(), google, sesiones: sesiones() }, desde, hasta));
export function guardarEvento(id, e) { const k = id || uid('e'); guardar('agenda/' + k, e); return k; }
export function borrarEvento(id) { const e = clonar(evento(id)); quitar('agenda/' + id); return () => guardar('agenda/' + id, e); }
/** Quita un solo día de algo que se repite. */
export function saltarDia(id, dia) { const e = clonar(evento(id)); if (!e) return () => {}; const antes = clonar(e); e.menos = [...(e.menos || []), dia]; guardar('agenda/' + id, e); return () => guardar('agenda/' + id, antes); }

// ---------- Mente ----------
export const dudas = () => de('dudas', () => conId('dudas/').filter((d) => d.texto));
export const duda = (id) => dudas().find((d) => d.id === id) || null;
export function guardarDuda(texto) { const id = uid('d'); guardar('dudas/' + id, { texto, creada: Date.now(), estado: 'nueva' }); return id; }
export function cambiarDuda(id, f) { const d = clonar(almacen.leer('dudas/' + id)); if (!d) return; f(d); guardar('dudas/' + id, d); }
export function borrarDuda(id) { const d = clonar(almacen.leer('dudas/' + id)); quitar('dudas/' + id); return () => guardar('dudas/' + id, d); }
export const dudasAbiertas = () => dudas().filter((d) => ['nueva', 'aparcada'].includes(estadoDe(d)));
export const diasMedita = () => de('diasMedita', () => almacen.lista('medita/'));
export function apuntarMedita(r) { const k = 'medita/' + clave(r.ini), d = clonar(almacen.leer(k)) || { items: [] }; d.items = [...(d.items || []).filter((x) => x.id !== r.id), r]; guardar(k, d); }

// ---------- Mente: la lectura ----------
const librosDoc = () => almacen.leer('libros/all') || {}, guardarLibros = (parche) => guardar('libros/all', { ...librosDoc(), ...parche });
export const libros = () => librosDoc().lista || [];
export const libro = (id) => libros().find((b) => b.id === id) || null;
/** El que llevas entre manos: el último que has empezado y no has acabado. */
export const leyendo = () => libros().filter((b) => b.empezado && !b.acabado).sort((a, b) => b.empezado - a.empezado)[0] || null;
export function crearLibro(b) { const y = libros().find((x) => plano(x.t) === plano(b.t)); if (y) return { id: y.id, ya: true }; const id = uid('l'); guardarLibros({ lista: [...clonar(libros()), { id, creada: Date.now(), ...b }] }); return { id, ya: false }; }
/** Devuelve cómo dejarlo como estaba. */
export function cambiarLibro(id, f) { const l = clonar(libros()), b = l.find((x) => x.id === id); if (!b) return () => {}; const antes = clonar(b); f(b); guardarLibros({ lista: l }); return () => cambiarLibro(id, (x) => { for (const k of Object.keys(x)) delete x[k]; Object.assign(x, antes); }); }
export function borrarLibro(id) { const b = clonar(libro(id)); guardarLibros({ lista: libros().filter((x) => x.id !== id) }); return () => guardarLibros({ lista: [...clonar(libros()), b] }); }
export const objetivoLectura = () => librosDoc().objetivo || null;
export function ponerObjetivoLectura(o) { const antes = objetivoLectura(); guardarLibros({ objetivo: o }); return () => guardarLibros({ objetivo: antes }); }
/** ¿Usas esto? Hasta que pones un objetivo o un libro, Mente solo enseña una línea. */
export const lee = () => !!objetivoLectura() || libros().length > 0;
export const ratosLeer = () => de('ratosLeer', () => ratos(almacen.lista('lectura/'), diasFoco()));
export const lectura = (hoy = clave()) => de('lectura' + hoy, () => vaLectura(objetivoLectura(), ratosLeer(), hoy));
const cambiarMes = (mes, f) => { const d = clonar(almacen.leer('lectura/' + mes)) || {}; d.items = d.items || []; f(d); guardar('lectura/' + mes, d); };
export function apuntarLectura({ ini = Date.now(), min = 0, pag = 0, libro: cual = (leyendo() || {}).id } = {}) { const mes = clave(ini).slice(0, 7), r = { id: uid('l'), ini, min, pag, ...(cual ? { libro: cual } : {}) }; cambiarMes(mes, (d) => { d.items.push(r); }); return () => cambiarMes(mes, (d) => { d.items = d.items.filter((x) => x.id !== r.id); }); }
/** Por qué página vas. Lo que avanzas se suma a lo de ese día y, si corriges hacia atrás, se resta. Con `cuenta: false` solo se apunta por dónde ibas. */
export function ponerPagina(id, n, { ini = Date.now(), cuenta = true } = {}) {
  const b = libro(id); if (!b) return { van: 0, deshaz() {} }; const mes = clave(ini).slice(0, 7), dia = clave(ini), antes = clonar(almacen.leer('lectura/' + mes)), van = cuenta ? n - (b.pag || 0) : 0, vuelve = cambiarLibro(id, (x) => { x.pag = n; if (!x.empezado) x.empezado = ini; });
  if (van) cambiarMes(mes, (d) => { const ya = d.items.find((x) => x.libro === id && clave(x.ini) === dia); if (ya) ya.pag = Math.max(0, (ya.pag || 0) + van); else if (van > 0) d.items.push({ id: uid('l'), ini, min: 0, pag: van, libro: id }); });
  return { van, deshaz() { vuelve(); if (van) guardar('lectura/' + mes, antes || { items: [] }); } };
}

// ---------- Mente: el rumbo ----------
const rumboDoc = () => almacen.leer('rumbo/all') || {};
const guardarRumbo = (parche) => guardar('rumbo/all', { ...rumboDoc(), ...parche });
/** Lo que esperas: {id, t, para, nota (en qué lo notarías), freno, plan (qué harás si pasa), va, vaEn, porque, cerrada, lograda}. */
export const rumbo = () => rumboDoc().lista || [];
export const expectativa = (id) => rumbo().find((r) => r.id === id) || null;
export function crearExpectativa(e) { const id = uid('x'); guardarRumbo({ lista: [...clonar(rumbo()), { id, creada: Date.now(), ...e }] }); return id; }
export function cambiarExpectativa(id, f) { const l = clonar(rumbo()), r = l.find((x) => x.id === id); if (r) { f(r); guardarRumbo({ lista: l }); } }
export function borrarExpectativa(id) { const r = clonar(expectativa(id)); guardarRumbo({ lista: rumbo().filter((x) => x.id !== id) }); return () => guardarRumbo({ lista: [...clonar(rumbo()), r] }); }
/** Objetivo de práctica: {tipo, min, dias, cuando}. Devuelve cómo volver al de antes. */
export const practicaPuesta = () => rumboDoc().practica || null;
export function ponerPractica(p) { const antes = practicaPuesta(); guardarRumbo({ practica: p }); if (p) ajustarMedita('min', { ...(cfgMedita().min || {}), [p.tipo]: p.min }); return () => guardarRumbo({ practica: antes }); }
export const charla = () => ({ en: rumboDoc().charlaEn || 0 });
export function apuntarCharla(ids) { guardarRumbo({ charlaEn: Date.now() }); ids.forEach((id) => cambiarDuda(id, (d) => { d.charlas = (d.charlas || 0) + 1; })); }

/** Una línea escrita a mano, como «gimnasio a las 18:00»: con hora va al calendario y sin hora, a las tareas. `por`: {para} o {sem}, para cuando no dice el día. */
export function entender(txt) { const h = new Date(); return interpretar(txt, { ramas: ramas(), min: h.getHours() * 60 + h.getMinutes() }); }
export function apuntarLinea(x, por = {}, hoy = clave()) {
  const r = interpretar(x, { ramas: ramas(), hoy }), t = mayus(r.texto || x), dia = (r.supuesta && (por.para || por.sem) ? null : r.fecha) || (r.sem ? null : por.para) || null, sem = dia ? null : r.sem || por.sem || null;
  if (r.hora && dia) return guardarEvento(null, { titulo: t, tipo: r.tipo || 'otro', fecha: dia, hora: r.hora, fin: r.fin || horaDe(minDe(r.hora) + 60), rama: r.rama || null });
  return guardarTarea({ t: t + (r.hora ? ' (' + r.hora + ')' : ''), rama: r.rama || null, para: dia, ...(sem ? { sem } : {}) });
}

// ---------- repasos ----------
/** {ultimo: lunes de la última semana cerrada, nota: lo que te propusiste, cierre: último día cerrado} */
export const repaso = () => almacen.leer('repaso/all') || {};
export const guardarRepaso = (parche) => guardar('repaso/all', { ...repaso(), ...parche });

// ---------- la planta ----------
/** Lo que cuentan los objetos pintados: doce semanas de entrenos en el corte del tronco y siete días de calma en la piedra (que en plena práctica se enciende entera). */
export const datosObjeto = (que, viva) => (que === 'rodaja' ? E.semanas(sesiones()) : que === 'piedra' ? { luz: vidaPlanta().raices.map((v, i) => (viva ? Math.max(i ? 0.6 : 1, v / 3) : v / 3)) } : que === 'libro' ? datosLibro() : {});
/** Los últimos siete días, hoy el primero, y cuánto llevas del libro, de cinco en cinco centésimas: así no se vuelve a pintar con cada página. */
const datosLibro = () => { const dias = new Set(ratosLeer().map((x) => clave(x.ini))), b = leyendo(); return { luz: Array.from({ length: 7 }, (_, i) => +dias.has(sumarDias(clave(), -i))), va: b && b.de ? Math.round(Math.min(1, (b.pag || 0) / b.de) * 20) / 20 : 0.4 }; };
export const vidaPlanta = (hoy = clave()) => de('vida' + hoy, () => vida({ foco: diasFoco(), tareas: tareas(), entrenos: E.diasEntrenados(sesiones(), hoy, 8), medita: diasMedita(), dudas: dudas(), leido: new Set(ratosLeer().map((x) => clave(x.ini))), libres: cfgFoco().libres }, hoy));

// ---------- varios ----------
export const datosContexto = () => ({ perfil: perfil(), sesiones: sesiones(), plan: plan(), pesos: pesos(), batidos: [...batidos().keys()], enCurso: actual() ? E.enTexto(actual()) : '' });
export const tipoTxt = (t) => TIPOS[t] || t;
export const rangoHoras = (s) => hhmm(s.startedAt) + (s.endedAt ? '–' + hhmm(s.endedAt) : '');
export const diasSin = (t) => { const l = E.ultimaDe(sesiones(), t); return l ? diasEntre(clave(l.startedAt), clave()) : null; };
