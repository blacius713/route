// Lo que esperas, el objetivo de práctica y la charla de la semana.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../js/logica/rumbo.js';
import * as B from '../../js/logica/bandeja.js';
import { fusionar } from '../../js/nucleo/fusion.js';
import { aMs } from '../../js/nucleo/util.js';

const HOY = '2026-12-30', ms = (k, h = '12:00') => aMs(k, h); // miércoles

test('rumbo: pregunta cómo va una vez por semana', () => {
  assert.equal(R.tocaMirar({ creada: ms('2026-12-24') }, HOY), false); assert.equal(R.tocaMirar({ creada: ms('2026-12-23') }, HOY), true); assert.equal(R.tocaMirar({ creada: 1, vaEn: ms('2026-12-28') }, HOY), false); assert.equal(R.tocaMirar({ creada: 1, cerrada: 5 }, HOY), false);
  assert.equal(R.vaAhora({ va: 'atasco', vaEn: ms('2026-12-26') }, HOY), 'atasco'); assert.equal(R.vaAhora({ va: 'atasco', vaEn: ms('2026-12-20') }, HOY), '', 'lo de hace diez días ya no dice nada');
});

test('práctica: cuenta días de lunes a domingo, da igual cuántas veces', () => {
  const m = [['2026-12-27', { items: [{ min: 5 }] }], ['2026-12-28', { items: [{ min: 3 }, { min: 3 }] }], ['2026-12-29', { items: [] }], ['2026-12-30', { items: [{ min: 5 }] }]], v = R.vaPractica({ tipo: 'lenta', min: 5, dias: 3 }, m, HOY);
  assert.deepEqual([v.hechos, v.de, v.hoy, v.cumplido, v.dias.map((d) => +d.si).join('')], [2, 3, true, false, '1010000']); assert.equal(R.vaPractica(null, m, HOY), null); assert.equal(R.vaPractica({ dias: 2 }, m, HOY).cumplido, true);
});

test('previsto: solo compara lo que tú habías puesto, y lo que aún no ha llegado no cuenta', () => {
  const e = (tipo, dia, extra = {}) => ({ tipo, dia, origen: 'route', fin: ms(dia, '20:00'), ...extra }), eventos = [e('entreno', '2026-12-26', { hecho: true }), e('entreno', '2026-12-28'), e('entreno', HOY), e('entreno', '2026-12-27', { origen: 'sesion', hecho: true }), e('estudio', '2026-12-29'), e('estudio', '2026-12-29'), e('estudio', '2026-12-26'), e('estudio', '2026-12-10')];
  const l = R.previsto({ eventos, foco: [['2026-12-29', { items: [{ min: 25 }] }]], tareas: [{ para: '2026-12-29', hecha: 5 }, { para: '2026-12-28' }, { para: HOY }, { t: 'sin fecha' }], medita: [['2026-12-28', { items: [{ min: 5 }] }]], practica: { dias: 4 } }, HOY, ms(HOY, '12:00'));
  assert.deepEqual(l.map((x) => [x.txt, x.hecho, x.de]), [['Entrenos del calendario', 1, 2], ['Días de estudio con foco', 1, 2], ['Tareas con fecha', 1, 2], ['Días de práctica', 1, 4]]); assert.deepEqual(R.previsto({}, HOY), []);
});

test('charla: solo va lo que se elige, y se entiende sin explicarlo', () => {
  const t = R.mensajeCharla({ rumbo: [{ t: 'Aprobar', para: '2027-01-20', freno: 'Me bloqueo', plan: 'Sigo con otro', va: 'atasco', vaEn: ms('2026-12-29'), porque: 'cruzo' }], lineas: [{ txt: 'Entrenos del calendario', hecho: 2, de: 3 }], practica: { tipo: 'lenta', min: 5, dias: 4, cuando: 'antes de dormir' }, dudas: [{ texto: 'No llego', creada: Date.now(), charlas: 1, notas: { cierre: 'Quito una' } }], nota: ' Ojo ' }, HOY);
  for (const x of ['1. Aprobar (para el 20 ene)', 'Me puede frenar: Me bloqueo', 'Si pasa, haré esto: Sigo con otro', 'se ha atascado (se cruzó algo)', '- Entrenos del calendario: 2 de 3', 'Respiración lenta, 5 min, 4 días por semana, antes de dormir', 'ya la he traído 1 vez', 'La última vez quedó así: Quito una', 'Además: Ojo']) assert.ok(t.includes(x), x + '\n' + t);
  const v = R.mensajeCharla({}, HOY); assert.ok(!/Lo que espero|preocupa|Además|undefined|null/.test(v), v);
  assert.equal(R.prontoTxt(ms('2026-12-28'), HOY), 'La última fue hace 2 días.'); assert.equal(R.prontoTxt(ms('2026-12-24'), HOY), ''); assert.equal(R.prontoTxt(0, HOY), ''); assert.equal(R.muyHablada({ charlas: 2 }), true);
});

test('charla: las instrucciones llevan los frenos y las columnas de la hoja', () => {
  const t = R.instruccionesCharla('ID', B.COLUMNAS, B.PESTANA); for (const x of ['fecha | origen | tipo', '(ID)', '«Bandeja»', '024', '112', 'no cambies de idea para agradarme', 'No me diagnostiques', 'respiración lenta', 'rumbo:', 'practica:']) assert.ok(t.includes(x), x); assert.ok(!R.instruccionesCharla('', B.COLUMNAS, B.PESTANA).includes('()'));
});

test('bandeja: lo de la charla se lee bien aunque venga escrito de otra manera', () => {
  assert.deepEqual(R.leerRumbo('Aprobar / Me bloqueo / Si pasa: sigo con otro'), { t: 'Aprobar', freno: 'Me bloqueo', plan: 'sigo con otro' }); assert.deepEqual(R.leerRumbo('Estudiar inglés y/o alemán 24/7'), { t: 'Estudiar inglés y/o alemán 24/7' }); assert.deepEqual(R.leerRumbo('A | B'), { t: 'A', freno: 'B' });
  assert.deepEqual(R.leerPractica('Respiración lenta / 5 min / 4 días / antes de dormir'), { tipo: 'lenta', min: 5, dias: 4, cuando: 'antes de dormir' }); assert.deepEqual(R.leerPractica('Recorrido por el cuerpo · 12 minutos · 9 veces'), { tipo: 'cuerpo', min: 10, dias: 7, cuando: '' }); assert.deepEqual(R.leerPractica('Hojas en el río'), { tipo: 'rio', min: 5, dias: 3, cuando: '' }); assert.equal(R.leerPractica('Atención a la respiración / 4 min').tipo, 'atencion');
  const l = B.leerBandeja([B.COLUMNAS, ['2026-12-30', 'Mente', 'Práctica', 'x', '', '', ''], ['2026-12-30', 'Mente', 'tarea', 'y', '', '', ''], ['2026-12-30', 'Raíces', 'tarea', 'v', '', '', ''], ['2026-12-30', 'Biología', 'tarea', 'z', '', '', ''], ['2026-12-30', 'Biología', 'duda', 'w', '', '', '']]); assert.deepEqual(l.map((a) => [a.tipo, B.deRaices(a)]), [['practica', true], ['tarea', true], ['tarea', true], ['tarea', false], ['duda', true]]);
});

test('rumbo: lo cambiado en dos aparatos se junta', () => {
  const b = { lista: [{ id: 'a', t: 'Uno' }, { id: 'b', t: 'Dos' }], practica: { dias: 3 } }, l = { ...b, lista: [{ id: 'a', t: 'Uno', plan: 'x' }, { id: 'b', t: 'Dos' }, { id: 'c', t: 'Tres' }] }, r = { ...b, lista: [{ id: 'a', t: 'Uno', freno: 'y' }], practica: { dias: 5 } };
  assert.deepEqual(fusionar('rumbo/all', b, l, r), { lista: [{ id: 'a', t: 'Uno', freno: 'y', plan: 'x' }, { id: 'c', t: 'Tres' }], practica: { dias: 5 } });
});
