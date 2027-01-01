// Los colores de la planta: ida y vuelta, y degradados sin saltos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aOklch, aRgb, tope, rampa } from '../../js/dibujo/color.js';

test('color: ida y vuelta sin perder nada', () => {
  for (const c of ['#3DD68C', '#FF6A1A', '#9B8CFF', '#0A0A0A', '#FFFFFF', '#5AB8FF']) assert.equal('#' + aRgb(aOklch(c)).map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase(), c);
});
test('color: entre dos partes de la planta no hay ningún salto que se vea', () => {
  for (const [a, b] of [['#FF6A1A', '#3DD68C'], ['#9B8CFF', '#FF6A1A'], ['#FF4D7D', '#3DD68C'], ['#FFD23F', '#9B8CFF']]) for (const L of [0.35, 0.6, 0.85]) {
    // la distancia se mide en OKLab, que es como lo nota el ojo: por debajo de 0,02 no se distingue un paso del siguiente
    const lab = (c) => { const [l, k, h] = aOklch('#' + aRgb([L, c[1], c[2]]).map((v) => v.toString(16).padStart(2, '0')).join('')), r = (h * Math.PI) / 180; return [l, k * Math.cos(r), k * Math.sin(r)]; };
    const v = rampa([[0, aOklch(a)], [1, aOklch(b)]], 200).map(lab); let peor = 0; for (let i = 1; i < v.length; i++) peor = Math.max(peor, Math.hypot(...v[i].map((x, k) => x - v[i - 1][k])));
    assert.ok(peor < 0.02, `${a} → ${b} con claridad ${L}: salto de ${peor.toFixed(3)}`);
  }
});
test('color: el tope de viveza es justo el borde de lo que la pantalla enseña', () => { const t = tope(0.6, 43); assert.ok(t > 0.12 && t < 0.2, String(t)); assert.equal(tope(0.6, 43, 0.05), 0.05); });
