// El bloqueo durante el foco: enlaces, salidas y lo que se le dice al móvil.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../../js/logica/bloqueo.js';
import * as F from '../../js/logica/foco.js';
import { cuantas } from '../../js/dibujo/corona.js';
import { aMs } from '../../js/nucleo/util.js';

test('bloqueo: en Android el botón abre la app, y si no está, su web', () => {
  const [m, c, t, o] = B.abiertas(['musica', 'claude', 'telefono', { n: 'Campus', u: 'https://campus.example/' }, 'inventada'], { chat: 'https://claude.ai/chat/abc?x=1', android: true });
  assert.equal(m.href, 'intent://music.youtube.com/#Intent;scheme=https;package=com.google.android.apps.youtube.music;S.browser_fallback_url=https%3A%2F%2Fmusic.youtube.com%2F;end'); assert.ok(!m.pestana);
  assert.match(c.href, /^intent:\/\/claude\.ai\/chat\/abc\?x=1#Intent;scheme=https;package=com\.anthropic\.claude;/, 'Claude lleva al chat del frente'); assert.deepEqual([t.href, t.pestana], ['tel:', false]); assert.deepEqual([o.href, o.pestana, o.corto], ['https://campus.example/', true, 'Campus']);
  assert.equal(B.abiertas(['musica'])[0].href, 'https://music.youtube.com/'); assert.equal(B.abiertas(['nada', null]).length, 0); assert.deepEqual(B.abiertas(undefined), []);
});

test('bloqueo: qué cuenta como despiste', () => {
  const s = 1000; let b = B.limpio('f1'); b = B.alVolver(B.alIrse(b, null, 0), 6 * s); assert.equal(b.duda, null, 'mirar un aviso no es irse');
  b = B.alVolver(B.alIrse(b, 'claude', 0), 300 * s); assert.equal(b.duda, null, 'por un botón permitido no se pregunta');
  b = B.alVolver(B.alIrse(b, null, 1000 * s), 1090 * s); assert.deepEqual(b.duda, { ini: 1000 * s, seg: 90 }); b = B.alVolver(B.alIrse(b, null, 1100 * s), 1130 * s); assert.equal(b.duda.seg, 120, 'si no contestas, se suma');
  assert.deepEqual(B.cuenta(B.aclarar(b, false)), { despistes: 0, fuera: 0 }); assert.deepEqual(B.cuenta(B.aclarar(b, true)), { despistes: 1, fuera: 2 }); assert.equal(B.alIrse(B.alIrse(b, null, 5), 'x', 9).fuera.ini, 5, 'dos avisos seguidos de Android no reinician la cuenta');
  assert.equal(B.salidasQueQuedan([aMs('2027-01-03'), aMs('2026-12-30')], '2027-01-07'), 2); assert.equal(B.salidasQueQuedan([1, 2, 3, 4].map((n) => aMs('2027-01-0' + n)), '2027-01-07'), 0);
});

test('bloqueo: el plan que se le cuenta al móvil', () => {
  const cfg = { trabajo: 25, corto: 5, largo: 15, ciclos: 4, auto: false }, m = 60000, t = F.empezar(cfg, {}, 0);
  assert.deepEqual(B.bloques(t, cfg), [[0, 25 * m]]); assert.deepEqual(B.bloques(F.pausar(t, m), cfg), []); assert.deepEqual(B.bloques(F.empezar(cfg, { fase: 'corto' }, 0), cfg), []);
  const l = B.bloques(t, { ...cfg, auto: true }); assert.deepEqual(l.slice(0, 5), [[0, 25 * m], [30 * m, 55 * m], [60 * m, 85 * m], [90 * m, 115 * m], [130 * m, 155 * m]], 'tras el cuarto, el descanso largo'); assert.ok(l.length <= 8);
  assert.equal(B.bloques(F.empezar(cfg, { libre: true }, 0), cfg)[0][1], 180 * m, 'el libre se cierra tres horas como mucho');
  assert.equal(B.enlaceNativo(l.slice(0, 2), 'https://x.y/#/hojas'), 'intent://foco?b=0-1500000_1800000-3300000#Intent;scheme=routebloqueo;package=app.route.bloqueo;S.browser_fallback_url=https%3A%2F%2Fx.y%2F%23%2Fhojas;end'); assert.match(B.enlaceNativo([], 'x', ['a.b']), /^intent:\/\/fin#Intent;/); assert.match(B.enlaceNativo(l.slice(0, 1), 'x', B.paquetes(['musica', 'claude', 'telefono', { n: 'Mía', u: 'https://x.y' }])), /^intent:\/\/foco\?b=0-1500000&a=com\.google\.android\.apps\.youtube\.music,com\.anthropic\.claude#Intent;/);
});

test('corona: cada hoja vale un rato redondo', () => { assert.deepEqual([5, 10, 15, 25, 30, 45, 50, 60, 90, 120].map(cuantas), [20, 20, 30, 25, 30, 23, 25, 30, 30, 30]); });
