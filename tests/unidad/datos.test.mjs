// Lo que las pantallas hacen con los datos: archivar, apuntar una línea, juntar dos aparatos y resumir para un chat.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../js/datos.js';
import * as F from '../../js/logica/foco.js';
import { resumenParaChat } from '../../js/logica/bandeja.js';
import { fusionar, fusionable } from '../../js/nucleo/fusion.js';
import { clave, sumarDias, aMs } from '../../js/nucleo/util.js';

const DIA = 86400000, AHORA = Date.now(), HOY = clave(AHORA);
function hoja(docs = {}, cabe = () => true) {
  const m = new Map(Object.entries(docs)); let v = 0; const a = { m, estado: { leido: 1 }, get version() { return v; }, leer: (k) => m.get(k), rutas: () => [...m.keys()], lista: (p) => [...m].filter(([k]) => k.startsWith(p)).map(([k, d]) => [k.slice(p.length), d]), poner: (k, d) => { if (!cabe(k)) return false; m.set(k, d); v++; return true; }, borrar: (k) => { m.delete(k); v++; return true; } };
  D.usarAlmacen(a); return m;
}

test('archivar: lo hecho hace más de 35 días sale de las tareas sin perderse ni repetirse', () => {
  const vieja = AHORA - 40 * DIA, mes = clave(vieja).slice(0, 7), m = hoja({ 'tareas/a': { t: 'A', hecha: vieja, rama: 'r' }, 'tareas/b': { t: 'B', hecha: AHORA - DIA }, 'tareas/c': { t: 'C' }, ['archivo/' + mes]: { items: [{ id: 'z', t: 'Z', rama: null, hecha: 1 }] } });
  assert.equal(D.archivar(AHORA), 1); assert.deepEqual(m.get('archivo/' + mes).items.map((x) => x.id), ['z', 'a']); assert.deepEqual([...m.keys()].filter((k) => k.startsWith('tareas/')), ['tareas/b', 'tareas/c']); assert.equal(D.archivar(AHORA), 0);
  const lleno = hoja({ 'tareas/a': { t: 'A', hecha: vieja } }, (k) => !k.startsWith('archivo/')); D.archivar(AHORA); assert.ok(lleno.has('tareas/a'), 'si no se puede guardar el archivo, la tarea se queda donde estaba');
});

test('apuntar una línea: con hora va al calendario; sin hora, a las tareas; el día por defecto es el que se pide', () => {
  const m = hoja({ 'ramas/all': { lista: [{ id: 'r1', nombre: 'Coro' }] } }), man = sumarDias(HOY, 1), lunes = '2027-01-04', uno = (txt, por) => { const antes = new Set(m.keys()); D.apuntarLinea(txt, por, HOY); const k = [...m.keys()].find((x) => !antes.has(x)); return [k.split('/')[0], m.get(k)]; };
  let [d, x] = uno('ensayo del coro a las 18:30', { para: man }); assert.deepEqual([d, x.fecha, x.hora, x.fin, x.rama], ['agenda', man, '18:30', '19:30', 'r1']);
  [d, x] = uno('comprar cuerdas', { para: man }); assert.deepEqual([d, x.t, x.para], ['tareas', 'Comprar cuerdas', man]);
  [d, x] = uno('mirar cursos', { sem: lunes }); assert.deepEqual([d, x.para, x.sem], ['tareas', null, lunes]);
  [d, x] = uno('dentista a las 9:00', { sem: lunes }); assert.deepEqual([d, x.sem], ['tareas', lunes], 'sin día no se inventa uno'); assert.match(x.t, /09:00|9:00/);
  [d, x] = uno('pagar mañana', { sem: lunes }); assert.deepEqual([d, x.para, x.sem], ['tareas', man, undefined], 'lo escrito manda sobre lo propuesto');
});

test('dos aparatos: el archivo, las series y los repasos se juntan', () => {
  assert.deepEqual(fusionar('archivo/2026-12', { items: [{ id: 'a' }] }, { items: [{ id: 'a' }, { id: 'b' }] }, { items: [{ id: 'a' }, { id: 'c' }] }).items.map((x) => x.id), ['a', 'b', 'c']);
  const w = (sets, extra = {}) => ({ savedAt: 5, workout: { id: 'w', idx: 0, notes: '', exercises: [{ name: 'Remo', sets }], ...extra } }), s1 = { kg: 50, reps: 8, at: 1 }, s2 = { kg: 50, reps: 7, at: 2 }, s3 = { kg: 50, reps: 6, at: 3 };
  const j = fusionar('state/current', w([s1]), w([s1, s3], { notes: 'bien' }), w([{ ...s1, reps: 9 }, s2])).workout; assert.deepEqual(j.exercises[0].sets.map((s) => [s.at, s.reps]), [[1, 9], [2, 7], [3, 6]]); assert.equal(j.notes, 'bien');
  assert.ok(fusionable('repaso/all')); assert.deepEqual(fusionar('repaso/all', { ultimo: 'A', cierre: '1' }, { ultimo: 'B', cierre: '1', nota: 'x' }, { ultimo: 'A', cierre: '2' }), { ultimo: 'B', cierre: '2', nota: 'x' });
});

test('foco: con minutos propios manda lo pedido y el descanso sigue siendo el de los ajustes', () => {
  const cfg = { trabajo: 25, corto: 5, largo: 15, ciclos: 4 }, t = F.empezar(cfg, { dura: 40 }, 0); assert.deepEqual([t.dur, t.fin], [2400000, 2400000]); const f = F.terminar(t, cfg, 2400000); assert.deepEqual([f.registro.min, f.completo, f.sigue.fase], [40, true, 'corto']); assert.equal(F.empezar(cfg, { dura: 40, libre: true }, 0).fin, null);
});

test('resumen para un chat: solo cuenta lo que hay', () => {
  assert.equal(resumenParaChat({ nombre: 'Coro' }), 'Route · Coro'); const t = resumenParaChat({ nombre: 'Coro', nota: ' La segunda voz ', tareas: ['Ensayar'], fechas: ['Concierto, el 3'], minutos: '2 h', hoy: 'lunes 4' });
  assert.equal(t, 'Route · Coro, lunes 4\n\nDónde lo dejé: La segunda voz\n\nTareas pendientes:\n- Ensayar\n\nPróximas fechas:\n- Concierto, el 3\n\nÚltimos siete días: 2 h de foco.');
});

test('rumbo: crear, cambiar, borrar y deshacer; la práctica recuerda sus minutos y la charla cuenta las dudas', () => {
  const m = hoja({ 'dudas/a': { texto: 'x', creada: 1, estado: 'nueva' } }), id = D.crearExpectativa({ t: 'Uno' }); D.cambiarExpectativa(id, (x) => { x.plan = 'p'; }); assert.equal(D.expectativa(id).plan, 'p');
  const vuelve = D.borrarExpectativa(id); assert.equal(D.rumbo().length, 0); vuelve(); assert.equal(D.expectativa(id).plan, 'p');
  const antes = D.ponerPractica({ tipo: 'lenta', min: 10, dias: 3 }); assert.deepEqual(m.get('settings/medita').min, { lenta: 10 }); assert.equal(D.practicaPuesta().dias, 3); antes(); assert.equal(D.practicaPuesta(), null);
  D.apuntarCharla(['a']); D.apuntarCharla(['a']); assert.equal(D.duda('a').charlas, 2); assert.ok(AHORA <= D.charla().en); assert.equal(D.rumbo().length, 1, 'apuntar la charla no toca lo demás');
});
