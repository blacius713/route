// Los descansos: qué se propone, cuándo llevas demasiado, el paseo fijo, el día libre y el bloqueo que sigue en el corto.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../../js/nucleo/util.js';
import * as P from '../../js/logica/pausa.js';
import * as B from '../../js/logica/bloqueo.js';
import * as F from '../../js/logica/foco.js';
import { toca } from '../../js/logica/dia.js';
import { vida } from '../../js/logica/planta.js';
import { pasosMedios } from '../../js/logica/semana.js';

const HOY = '2027-01-07', M = 60000, ms = (k, h) => U.aMs(k, h); // jueves
/** Pide `n` ideas seguidas y las recuerda como hace la app. */
const seguidas = (n, op = {}) => { let antes = op.antes || []; const l = []; for (let i = 0; i < n; i++) { const k = P.elegir({ ...op, antes }); l.push(k); antes = [k, ...antes.filter((x) => x !== k)]; } return l; };

test('descansos: caminar sale uno de cada dos, y lo demás va rotando', () => {
  assert.deepEqual(seguidas(9), ['anda', 'agua', 'anda', 'estira', 'anda', 'ventana', 'anda', 'respira', 'anda']);
  assert.deepEqual(seguidas(4, { min: 15 }), ['fuera', 'agua', 'fuera', 'estira'], 'con diez minutos o más da tiempo a salir'); assert.equal(P.elegir({ min: 15, antes: ['anda'] }), 'fuera', 'el largo es para salir aunque acabes de andar por casa'); assert.equal(P.elegir({ min: 5, antes: ['fuera'] }), 'agua');
  assert.ok(!seguidas(9, { hora: 23, min: 15 }).some((k) => ['anda', 'fuera', 'ventana'].includes(k)), 'de noche, las tranquilas'); assert.deepEqual([...new Set(seguidas(9, { movido: true, min: 15 }))].sort(), ['agua', 'respira', 'ventana'], 'recién entrenado, también');
});
test('descansos: «otra» no repite, y se puede quitar lo que no quieras', () => {
  let no = 'anda', antes = ['anda']; const l = []; for (let i = 0; i < 4; i++) { no = P.elegir({ antes, no }); l.push(no); antes = [no, ...antes.filter((x) => x !== no)]; } assert.deepEqual(l, ['agua', 'estira', 'ventana', 'respira']); assert.equal(P.elegir({ antes, no }), 'anda', 'al acabar la vuelta, la más antigua');
  assert.equal(P.elegir({ sin: ['anda'] }), 'agua'); assert.equal(P.elegir({ sin: Object.keys(P.IDEAS) }), '', 'si las quitas todas, no propone nada'); assert.equal(P.elegir({ sin: ['agua', 'estira', 'ventana', 'respira'], no: 'anda' }), 'anda', 'si solo queda una, es esa');
  for (const x of Object.values(P.IDEAS)) assert.ok(x.t && x.corto && x.como && x.icono);
});
test('descansos: cuánto llevas sin parar', () => {
  const x = (h, min) => ({ ini: ms(HOY, h), min }), en = (h) => ms(HOY, h), l = [x('16:00', 25), x('16:26', 50), x('17:18', 25)];
  assert.equal(P.sinParar(l, en('17:44')), 100, 'un minuto entre foco y foco no es un descanso'); assert.equal(P.sinParar(l, en('17:50')), 0, 'siete minutos después ya has parado'); assert.equal(P.sinParar([x('16:00', 25), x('16:30', 25)], en('16:56')), 25, 'con el descanso de cinco minutos hecho, cuenta desde ahí');
  assert.equal(P.sinParar([x('16:00', 25), x('16:28', 25)], en('16:53'), 3), 25, 'si tu descanso es de tres minutos, vale con tres'); assert.equal(P.sinParar(undefined, en('17:00')), 0);
});
test('descansos: el paseo fijo del calendario', () => {
  const e = (titulo, x = {}) => ({ titulo, tipo: 'otro', fecha: HOY, hora: '15:30', rep: { dias: [1, 2, 3, 4, 5], cada: 1 }, ...x });
  assert.equal(P.paseo([['a', e('Clase')], ['b', e('Caminar 15 minutos')]], HOY)[0], 'b'); assert.equal(P.paseo([['a', e('Paseo con Luna')]], HOY)[0], 'a'); assert.equal(P.paseo([['a', e('Caminar', { rep: null })], ['b', e('Caminar', { rep: { dias: [1], hasta: '2027-01-01' } })], ['c', e('Reparar el candado')]], HOY), null, 'ni lo de un solo día, ni lo que ya acabó, ni lo que solo se parece');
  assert.deepEqual([[1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6], [5, 1, 3], [0], [1, 2, 3, 4, 6]].map(P.diasTxt), ['De lunes a viernes', 'Todos los días', 'Lunes, miércoles y viernes', 'Domingo', 'Lunes, martes, miércoles, jueves y sábado']);
});
test('descansos: el bloqueo que sigue en el corto se le cuenta al móvil de una vez', () => {
  const cfg = { trabajo: 25, corto: 5, largo: 15, ciclos: 4, auto: false, sinMovil: true }, t = F.empezar(cfg, {}, 0); assert.deepEqual(B.bloques(t, cfg), [[0, 25 * M], [25 * M, 30 * M]], 'el descanso empieza solo; el foco siguiente, no');
  const d = F.empezar(cfg, { fase: 'corto', ciclo: 1 }, 0); assert.deepEqual(B.bloques(d, cfg), [[0, 5 * M]]); assert.deepEqual(B.bloques({ ...d, abierto: true }, cfg), [], 'si lo abres, se abre'); assert.deepEqual(B.bloques(F.empezar(cfg, { ciclo: 3 }, 0), cfg), [[0, 25 * M]], 'en el largo se abre todo');
  const l = B.bloques(t, { ...cfg, auto: true }); assert.deepEqual(l.slice(6, 9), [[90 * M, 115 * M], [130 * M, 155 * M], [155 * M, 160 * M]]); assert.ok(l.length <= 12); assert.deepEqual(B.bloques(F.empezar(cfg, { libre: true }, 0), cfg), [[0, 180 * M]], 'el libre no tiene descanso previsto');
});
test('día libre: la portada no empuja y la planta brilla suave, sin contarlo como hecho', () => {
  const t = (h, x) => toca({ ahora: ms(HOY, h), hora: 18 * 60, libre: true, ...x }); assert.equal(t('11:00'), ''); assert.equal(t('18:00'), 'tronco', 'entrenar no es trabajar'); assert.equal(t('23:00'), 'raices'); assert.equal(t('11:00', { foco: true }), 'hojas'); assert.equal(t('11:00', { eventos: [{ tipo: 'examen', ini: ms(HOY, '10:00'), fin: ms(HOY, '12:00') }] }), 'hojas', 'lo del calendario manda');
  const v = vida({ foco: [[HOY, { items: [{ min: 30 }] }]], tareas: [], entrenos: [], medita: [], dudas: [], libres: [4, 0] }, HOY); assert.deepEqual(v.hojas, [2, 0, 0, 0, 1, 0, 0], 'el jueves con foco brilla por el foco; el domingo, por ser libre'); assert.equal(v.productivos, 1);
});
test('pasos: la media de los siete días completos, si hay bastantes', () => {
  const p = { '2027-01-07': 900, '2027-01-06': 8000, '2027-01-05': 6000, '2027-01-04': 7000, '2027-01-03': 7100 }; assert.equal(pasosMedios((k) => p[k], HOY), 7000, 'el de hoy va a medias y no cuenta'); assert.equal(pasosMedios((k) => p[k], '2027-01-06'), null, 'con tres días no se dice nada'); assert.equal(pasosMedios((k) => p[k], '2027-01-14', 7), 7000);
});
