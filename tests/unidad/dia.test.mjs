// Cómo viene el día, las tareas según su cuándo, el repaso de la semana y lo que enciende la planta.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../../js/nucleo/util.js';
import * as Dia from '../../js/logica/dia.js';
import * as T from '../../js/logica/tareas.js';
import * as S from '../../js/logica/semana.js';
import { vida, entrenados } from '../../js/logica/planta.js';
import { interpretar } from '../../js/logica/captura.js';

const HOY = '2027-01-07'; // jueves
const d = (n) => U.sumarDias(HOY, n), ms = (k, h = '18:00') => U.aMs(k, h);
/** Entrenos en días respecto a hoy (-1 = ayer), el más reciente primero. */
const ses = (...n) => n.map((x) => ({ id: 's' + x, type: 'push', startedAt: ms(d(x)) }));
const des = (sesiones, x = {}) => Dia.descanso({ sesiones, hoy: HOY, ...x });

test('descanso: según tu costumbre, no según una regla fija', () => {
  assert.equal(des([]), '', 'sin entrenos no hay de qué descansar');
  assert.equal(des(ses(-1)), '', 'un día suelto, con pocos datos, no pide parar'); assert.match(des(ses(-1, -2)), /^Llevas 2 días seguidos\.$/, 'con pocos datos, dos seguidos sí');
  const alterno = ses(-1, -3, -5, -7, -9, -11); assert.deepEqual(Dia.seguidos(alterno, HOY), { n: 1, propio: true }); assert.match(des(alterno), /sueles dejar un día en medio/);
  assert.equal(des(ses(-2, -4, -6, -8, -10)), '', 'ayer no entrenaste: hoy se puede');
  const tres = [-4, -5, -6, -8, -9, -10, -12, -13, -14, -16, -17, -18]; assert.equal(des(ses(-1, -2, ...tres)), '', 'a mitad de una racha normal, sigue'); assert.match(des(ses(-1, -2, -3, ...tres.map((x) => x - 1))), /^Llevas 3 días seguidos, y sueles parar aquí\.$/);
  assert.equal(Dia.racha(ses(0, -1, -2), HOY), 2, 'la racha acaba ayer: hoy aún no cuenta');
});

test('descanso: exámenes, recuperación y lo que ya has decidido tú', () => {
  const l = ses(-3), ex = (n) => ({ examenes: [{ titulo: 'Parcial', faltan: n }] });
  assert.match(des(l, ex(0)), /Hoy tienes examen/); assert.match(des(l, ex(1)), /Mañana tienes examen/); assert.equal(des(l, ex(2)), '');
  assert.equal(Dia.pistaExamen(ex(2).examenes), 'Parcial, en 2 días. Si entrenas, que sea corto.'); assert.equal(Dia.pistaExamen(ex(4).examenes), ''); assert.equal(Dia.pistaExamen([]), '');
  assert.match(des(l, { recuperacion: 21.4 }), /baja \(21 de 100\)/); assert.equal(des(l, { recuperacion: 40 }), ''); assert.equal(des(l, { recuperacion: null }), '');
  assert.equal(des(ses(-1, -2, -3), { elegido: true, ...ex(1) }), '', 'si ya lo has elegido o está en el calendario, no se discute'); assert.equal(des(ses(0, -1, -2)), '', 'si ya has entrenado hoy, no hay nada que aconsejar');
});

test('qué toca ahora: lo que está en marcha, el calendario y tu hora de siempre', () => {
  const t = (h, x = {}) => Dia.toca({ ahora: ms(HOY, h), hora: 18 * 60, ...x }), ev = (tipo, a, b, y = {}) => ({ tipo, ini: ms(HOY, a), fin: ms(HOY, b), ...y });
  assert.equal(t('18:00', { foco: true }), 'hojas'); assert.equal(t('10:00', { entreno: true }), 'tronco');
  assert.deepEqual(['09:00', '16:30', '17:00', '20:30', '21:00', '22:30', '03:00'].map((h) => t(h)), ['hojas', 'hojas', 'tronco', 'tronco', 'hojas', 'raices', 'raices']);
  assert.equal(t('18:00', { hecho: true }), 'hojas'); assert.equal(t('18:00', { descansa: true }), 'hojas', 'un día de descanso no te manda al gimnasio');
  assert.equal(t('10:00', { eventos: [ev('entreno', '10:20', '11:30')] }), 'tronco'); assert.equal(t('18:00', { eventos: [ev('estudio', '17:00', '19:00')] }), 'hojas'); assert.equal(t('18:00', { eventos: [ev('estudio', '00:00', '23:59', { todoDia: true })] }), 'tronco');
  assert.equal(Dia.horaHabitual([]), 1080); assert.equal(Dia.horaHabitual(['10:00', '10:30', '11:00', '20:00', '10:15'].map((h, i) => ({ startedAt: ms(d(-i), h) }))), 630);
});

const tarea = (id, x = {}) => ({ id, t: id, creada: ms(d(-3)), ...x });
test('tareas: lo atrasado no se mezcla con lo de hoy', () => {
  const lunes = U.lunesDe(HOY), g = T.repartir([tarea('hoy', { para: HOY }), tarea('ayer', { para: d(-1) }), tarea('pasada', { sem: U.sumarDias(lunes, -7) }), tarea('semana', { sem: lunes }), tarea('sabado', { para: '2027-01-09' }), tarea('proxima', { sem: U.sumarDias(lunes, 7) }), tarea('libre'), tarea('hecha', { para: d(-2), hecha: ms(HOY) })], HOY), n = (l) => l.map((t) => t.id);
  assert.deepEqual([n(g.hoy), n(g.atrasadas), n(g.semana), n(g.luego), n(g.libres), n(g.hechas)], [['hoy'], ['pasada', 'ayer'], ['semana'], ['sabado', 'proxima'], ['libre'], ['hecha']]);
  assert.deepEqual(n(T.pendientes(g)), ['hoy', 'pasada', 'ayer', 'semana', 'sabado', 'proxima', 'libre']);
  assert.deepEqual([{ para: HOY }, { para: d(-1) }, { para: d(1) }, { sem: lunes }, { sem: U.sumarDias(lunes, -7) }, { sem: U.sumarDias(lunes, 7) }, {}].map((t) => T.cuandoTxt(t, HOY)), ['Hoy', 'Era para ayer', 'Mañana', 'Esta semana', 'Era para la semana pasada', 'La semana que viene', '']);
  assert.deepEqual([T.semanaQueToca(HOY).sem, T.semanaQueToca(HOY).nombre], [lunes, 'Esta semana']); assert.deepEqual([T.semanaQueToca('2027-01-09').sem, T.semanaQueToca('2027-01-09').nombre], ['2027-01-11', 'La semana que viene']);
});

test('captura: «esta semana» y «la semana que viene»', () => {
  const i = (t, hoy = HOY) => { const r = interpretar(t, { hoy }); return [r.destino, r.texto, r.fecha, r.sem]; };
  assert.deepEqual(i('mandar el CV esta semana'), ['tarea', 'mandar el CV', null, '2027-01-04']); assert.deepEqual(i('Comparar destinos la semana que viene'), ['tarea', 'Comparar destinos', null, '2027-01-11']);
  assert.deepEqual(i('entregar el trabajo el martes de la semana que viene', '2027-01-04'), ['tarea', 'entregar el trabajo', '2027-01-12', null], 'en lunes, el martes de la semana que viene no es mañana');
  assert.deepEqual(i('repasar el viernes'), ['tarea', 'repasar', '2027-01-08', null]); assert.deepEqual(i('comprar arroz'), ['tarea', 'comprar arroz', null, null]);
});

test('repaso de la semana: cuándo sale y qué cuenta', () => {
  const D = '2027-01-10', L = '2027-01-11', c = (k, h, u = null) => S.tocaRepasar(u, ms(k, h));
  assert.deepEqual([c(D, '16:59'), c(D, '17:00'), c(L, '09:00'), c(L, '14:00'), c('2027-01-12', '09:00')], [null, '2027-01-04', '2027-01-04', null, null]); assert.equal(c(D, '18:00', '2027-01-04'), null, 'si ya la has cerrado, no insiste');
  const x = { sesiones: ses(0, -2, -7), foco: [[HOY, { items: [{ min: 25 }] }], [d(-6), { items: [{ min: 50 }] }], [d(-8), { items: [{ min: 30 }] }]], tareas: [tarea('a', { hecha: ms(d(-1)) }), tarea('b')], medita: [[d(-1), { items: [{ min: 5 }] }]], dudas: [{ tratada: ms(d(-2)) }, {}], lectura: [{ ini: ms(d(-1)) }, { ini: ms(d(-1)) + 5 }, { ini: ms(d(-3)) }, { ini: ms(d(-8)) }] };
  assert.deepEqual(S.hecho(x, HOY), { cerrados: 0, limpios: 0, entrenos: 2, foco: 75, tareas: 1, calma: 5, lectura: 2, dudas: 1 }); assert.deepEqual(S.hecho(x, HOY, 7), { cerrados: 0, limpios: 0, entrenos: 1, foco: 30, tareas: 0, calma: 0, lectura: 1, dudas: 0 });
  const r = [{ id: 'a', nombre: 'A', creada: ms(d(-40)) }, { id: 'b', nombre: 'B', creada: ms(d(-40)), notaEn: ms(d(-3)) }, { id: 'c', nombre: 'C', creada: ms(d(-40)), visto: ms(d(-2)) }, { id: 'n', nombre: 'N', creada: ms(d(-1)) }];
  assert.deepEqual(S.parados({ ramas: r, foco: [[d(-20), { items: [{ rama: 'a', ini: ms(d(-20)) }] }]] }, HOY).map((p) => [p.r.id, p.dias]), [['a', 20]]);
  assert.deepEqual(S.olvidadas([tarea('v', { creada: ms(d(-20)) }), tarea('w', { creada: ms(d(-20)), visto: ms(d(-2)) }), tarea('n')], HOY).map((t) => t.id), ['v']);
});

test('la planta: terminar cuenta, y descansar después de entrenar también', () => {
  const v = (x) => vida({ foco: [], tareas: [], entrenos: Array(8).fill(0), medita: [], dudas: [], ...x }, HOY), hechas = (n) => ({ tareas: Array.from({ length: n }, (_, i) => tarea('t' + i, { hecha: ms(HOY) })) }), foco = (min) => ({ foco: [[HOY, { items: [{ min }] }]] });
  assert.deepEqual([1, 2, 5, 6].map((n) => v(hechas(n)).hojas[0]), [1, 2, 2, 3]); assert.deepEqual([10, 25, 74, 75].map((n) => v(foco(n)).hojas[0]), [1, 2, 2, 3]); assert.equal(v({ ...foco(50), ...hechas(2) }).hojas[0], 3, 'suman entre sí');
  const e = v({ entrenos: [0, 4, 0, 0, 0, 0, 0, 5] }).tronco; assert.deepEqual(e, [1, 3, 0, 0, 0, 0, 1], 'el séptimo día mira también el octavo'); assert.equal(entrenados(e), 1);
});
