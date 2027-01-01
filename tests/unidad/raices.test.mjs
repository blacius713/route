// Mente: qué práctica se propone, el texto para Claude y las listas escritas a mano.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sugerida, PRACTICAS, ORDEN } from '../../js/logica/practicas.js';
import { paraClaude, paraRevisar, balance } from '../../js/logica/dudas.js';
import { lineas, interpretar } from '../../js/logica/captura.js';

test('prácticas: la que se propone depende del momento', () => {
  const s = (o) => sugerida({ hora: 17, ...o })[0]; assert.equal(s({}), 'atencion'); assert.equal(s({ ultima: 'silencio' }), 'silencio'); assert.equal(s({ hora: 23, examen: 1, dudas: 9 }), 'lenta', 'de noche, a dormir'); assert.equal(s({ hora: 2 }), 'lenta');
  assert.equal(s({ examen: 0 }), 'suspiro'); assert.equal(s({ examen: 4 }), 'atencion'); assert.equal(s({ entrenado: true, dudas: 5 }), 'cuerpo'); assert.equal(s({ dudas: 3 }), 'rio'); assert.equal(s({ ultima: 'una que ya no existe' }), 'atencion');
  for (const k of ORDEN) assert.ok(PRACTICAS[k].nombre && PRACTICAS[k].que && PRACTICAS[k].porque, k);
});
test('dudas: la probabilidad llega a Claude venga de donde venga', () => { const d = { texto: 'x', via: 'desmontar', prob: 0, notas: { temor: 'y' } }; assert.match(paraClaude(d), /probabilidad le das\?\n0 %/); assert.doesNotMatch(paraClaude({ ...d, prob: undefined }), /probabilidad le das/); });
test('dudas: lo que toca mirar hoy', () => {
  const l = [{ id: 'a', estado: 'aparcada', revisar: '2027-01-05' }, { id: 'b', estado: 'tratada', via: 'desmontar', revisar: '2027-01-04' }, { id: 'c', estado: 'tratada', via: 'desmontar', revisar: '2027-01-04', paso: 'no' }, { id: 'd', estado: 'aparcada', revisar: '2027-01-09' }];
  assert.deepEqual(paraRevisar(l, '2027-01-05').map((d) => d.id), ['b', 'a']); assert.equal(balance(l), null);
});
test('listas escritas a mano: se quitan las viñetas, no los números que cuentan', () => {
  assert.deepEqual(lineas('- llamar a la uni\n\n 2) comprar arroz\n3 ejercicios del tema 4\n• 1. leer\n'), ['llamar a la uni', 'comprar arroz', '3 ejercicios del tema 4', '1. leer']); assert.equal(lineas('a\n'.repeat(40)).length, 12); assert.deepEqual(lineas(''), []);
  assert.equal(interpretar('repasar mañana', { hoy: '2027-01-04' }).fecha, '2027-01-05');
});
