// Qué se avisa y cuándo.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../../js/nucleo/util.js';
import * as A from '../../js/logica/avisos.js';
import { ocurrencias } from '../../js/logica/agenda.js';
import { AVISOS, FOCO } from '../../js/nucleo/config.js';
import * as F from '../../js/logica/foco.js';

const HOY = '2027-01-07', d = (n) => U.sumarDias(HOY, n), en = (k, h) => U.aMs(k, h), AHORA = en(HOY, '08:00'); // jueves
const todo = Object.fromEntries(Object.entries(AVISOS).map(([k, v]) => [k, typeof v === 'boolean' ? true : v])), nada = Object.fromEntries(Object.entries(AVISOS).map(([k, v]) => [k, typeof v === 'boolean' ? false : v]));
const base = (o = {}) => ({ cfg: AVISOS, eventos: [], tareas: [], nombreRama: (r) => (r ? 'Tesis' : ''), batidos: new Map(), batidoHora: '16:00', tipo: 'push', entrena: () => false, hora: 18 * 60, practica: null, medita: [], cierre: '', repaso: '', foco: null, cfgFoco: FOCO, luegos: [], puedeLuego: true, descanso: null, ...o });
const ev = (o) => ocurrencias([['x', { tipo: 'otro', titulo: 'Algo', fecha: HOY, ...o }]], HOY, d(8)), ver = (l) => l.map((a) => [U.clave(a.t) + ' ' + U.hhmm(a.t), a.titulo]);

test('avisos: la lectura, solo los días que aún te faltan esa semana', () => {
  const cfg = { ...nada, lectura: true }, va = (o = {}) => (k) => ({ que: 'dias', hechos: 1, de: 4, hoy: false, cumplido: false, ...o, ...(k === d(1) ? { hoy: true } : {}) }), l = A.avisos(base({ cfg, lectura: va(), libro: 'Cuaderno de mareas' }), AHORA);
  assert.deepEqual(ver(l)[0], [HOY + ' 21:30', 'Un rato de lectura']); assert.equal(l[0].cuerpo, 'Cuaderno de mareas. Esta semana llevas 1 de 4 días.'); assert.deepEqual(l[0].botones[0], ['leido', 'Ya he leído']); assert.equal(l[0].ruta, 'leer'); assert.ok(!l.some((a) => U.clave(a.t) === d(1)), 'el día que ya has leído, no');
  assert.deepEqual(A.avisos(base({ cfg, lectura: va({ cumplido: true }) }), AHORA), []); assert.deepEqual(A.avisos(base({ cfg }), AHORA), [], 'sin objetivo'); assert.deepEqual(A.avisos(base({ cfg: nada, lectura: va() }), AHORA), []); assert.equal(AVISOS.lectura, false, 'de serie, apagado');
  const id = 'l:' + HOY; assert.deepEqual([A.vale(id, base({ lectura: va() })), A.vale(id, base({ lectura: va({ hoy: true }) })), A.vale(id, base({ lectura: va({ cumplido: true }) })), A.vale(id, base())], [true, false, false, false], 'si ya has leído o has quitado el objetivo, el aviso sobra');
});

test('avisos: el calendario avisa según lo que sea, o como tú elijas', () => {
  const l = (o, mas) => A.avisos(base({ eventos: ev(o), ...mas }), AHORA);
  assert.deepEqual(ver(l({ tipo: 'estudio', hora: '16:00', fin: '18:00' })), [[HOY + ' 15:50', 'Algo']]); assert.deepEqual(ver(l({ tipo: 'reunion', hora: '16:00' })), [[HOY + ' 15:30', 'Algo']]); assert.deepEqual(ver(l({ hora: '15:30', fin: '15:45' })), [[HOY + ' 15:30', 'Algo']], 'un paseo, a su hora');
  assert.deepEqual(ver(l({ tipo: 'examen', titulo: 'Parcial', fecha: d(2), hora: '09:00' })), [[d(1) + ' 20:00', 'Mañana: Parcial'], [d(2) + ' 07:00', 'Parcial']]); assert.deepEqual(ver(l({ tipo: 'examen', titulo: 'Parcial', fecha: d(2) })), [[d(1) + ' 20:00', 'Mañana: Parcial']]); assert.deepEqual(l({ fecha: d(1) }), [], 'algo de todo el día no avisa si no lo pides');
  assert.deepEqual(ver(l({ hora: '16:00', av: ['60', '0', 'v'] })), [[HOY + ' 15:00', 'Algo'], [HOY + ' 16:00', 'Algo']], 'lo que ya ha pasado no sale'); assert.deepEqual(l({ hora: '16:00', av: [] }), []); assert.deepEqual(ver(l({ fecha: d(1), av: ['m'] })), [[d(1) + ' 09:00', 'Algo']]); assert.deepEqual(A.avisos(base({ eventos: ev({ hora: '16:00' }), cfg: nada }), AHORA), []);
  assert.equal(l({ tipo: 'estudio', hora: '16:00', rep: { dias: [1, 2, 3, 4, 5], cada: 1 } }).length, 5, 'solo los siete días que vienen'); assert.equal(A.avisos(base({ eventos: ocurrencias([['x', { tipo: 'examen', titulo: 'Final', fecha: d(25), hora: '09:00' }]], HOY, d(45)) }), AHORA).length, 2, 'un examen, aunque falte un mes'); assert.deepEqual(A.avisos(base({ eventos: ev({ hora: '16:00' }).map((o) => ({ ...o, hecho: true })) }), AHORA), []);
});

test('avisos: lo que dicen y lo que se puede hacer sin abrir la app', () => {
  const uno = (o, mas) => A.avisos(base({ eventos: ev(o), ...mas }), AHORA)[0];
  let a = uno({ tipo: 'estudio', titulo: 'Repasar', hora: '16:00', lugar: 'Biblioteca', rama: 'r' }); assert.equal(a.cuerpo, 'En 10 minutos, a las 16:00 · Biblioteca'); assert.deepEqual(a.botones, [['foco', 'Empezar foco'], ['luego@' + en(HOY, '16:00'), 'A la hora']]); assert.equal(a.hasta, en(HOY, '16:15'));
  a = uno({ tipo: 'entreno', hora: '18:00', plan: 'pull' }); assert.deepEqual([a.botones[0], a.plan, a.ruta], [['entreno', 'Empezar'], 'pull', 'tronco']); a = uno({ hora: '16:00', av: ['60'] }); assert.equal(a.cuerpo, 'En una hora, a las 16:00'); a = uno({ hora: '16:00', av: ['120'] }); assert.equal(a.cuerpo, 'En 2 horas, a las 16:00'); a = uno({ hora: '16:00', av: ['0'] }); assert.equal(a.cuerpo, 'Empieza ahora'); assert.deepEqual(a.botones, [['luego+10', 'En 10 min']]);
  assert.deepEqual(uno({ hora: '16:00', av: ['0'] }, { puedeLuego: false }).botones, [], 'sin quien la despierte, no se promete'); a = uno({ tipo: 'examen', titulo: 'Parcial', fecha: d(1), hora: '09:00' }); assert.match(a.cuerpo, /^A las 09:00\. Hoy rinde más dormir bien\.$/); assert.equal(a.hasta, en(d(1), '00:00'));
  for (const x of A.avisos(base({ cfg: todo, eventos: ev({ tipo: 'estudio', hora: '16:00' }), tareas: [{ id: 't', t: 'Una', para: HOY, hora: '12:00' }], entrena: () => true, practica: { tipo: 'lenta', min: 5, dias: 4 } }), AHORA)) { assert.ok(x.botones.length <= 2, 'Android enseña dos'); assert.ok(x.titulo && x.cuerpo && x.hasta > x.t, x.id); }
});

test('avisos: una tarea con hora avisa su día, hasta que la haces', () => {
  const t = { id: 'a', t: 'Entregar la memoria', para: HOY, hora: '12:00', rama: 'r' }, l = A.avisos(base({ tareas: [t, { id: 'b', t: 'Sin hora', para: HOY }, { id: 'c', t: 'Hecha', para: HOY, hora: '12:00', hecha: 1 }, { id: 'e', t: 'Sin día', hora: '12:00' }] }), AHORA);
  assert.deepEqual(ver(l), [[HOY + ' 12:00', 'Entregar la memoria']]); assert.equal(l[0].cuerpo, 'Tesis. La tienes para hoy.'); assert.deepEqual(l[0].botones, [['hecha', 'Hecha'], ['luego+60', 'En 1 hora']]); assert.equal(A.vale('t:a', base({ tareas: [t] })), true); assert.equal(A.vale('t:a', base({ tareas: [{ ...t, hecha: 1 }] })), false); assert.equal(A.vale('t:a', base()), false, 'borrada');
});

test('avisos: los de cada día salen solo si queda algo por hacer', () => {
  const x = { cfg: { ...nada, batido: true, practica: true, entreno: true, cierre: true }, entrena: (k) => k === HOY || k === d(2), practica: { tipo: 'lenta', min: 5, dias: 2, cuando: 'después de lavarme los dientes' }, medita: [[d(-3), { items: [{ min: 5 }] }]], batidos: new Map([[HOY, {}]]), cierre: HOY };
  const l = A.avisos(base(x), AHORA), de = (q) => l.filter((a) => a.id[0] === q).map((a) => a.id.slice(2)); assert.deepEqual(de('b'), [1, 2, 3, 4, 5, 6].map(d), 'el de hoy ya está'); assert.deepEqual(de('n'), [HOY, d(2)]); assert.deepEqual(de('c')[0], d(1)); assert.deepEqual(de('p'), [HOY, d(1), d(2), d(3), d(4), d(5), d(6)]);
  const p = l.find((a) => a.id === 'p:' + HOY); assert.equal(p.titulo, 'Después de lavarme los dientes'); assert.equal(p.cuerpo, 'Respiración lenta, 5 min. Esta semana llevas 1 de 2 días.'); const n = l.find((a) => a.id[0] === 'n'); assert.deepEqual([U.hhmm(n.t), n.titulo, n.cuerpo], ['17:30', 'Hoy toca Push', 'Sueles empezar sobre las 18:00.']);
  const ya = A.avisos(base({ ...x, medita: [[d(-3), { items: [{}] }], [d(-2), { items: [{}] }]] }), AHORA); assert.deepEqual(ya.filter((a) => a.id[0] === 'p').map((a) => a.id.slice(2)), [d(4), d(5), d(6)], 'cumplido esta semana, vuelve el lunes'); assert.ok(!A.avisos(base({ ...x, eventos: ev({ tipo: 'entreno', hora: '18:00' }) }), AHORA).some((a) => a.id === 'n:' + HOY), 'si está en el calendario, no se repite');
  const dom = l.find((a) => a.id === 'c:' + d(3)); assert.deepEqual([dom.titulo, dom.ruta], ['Repasar la semana', 'semana']); assert.equal(l.find((a) => a.id === 'c:' + d(1)).ruta, 'cierre');
});

test('avisos: el de la mañana resume el día, y si no hay nada se calla', () => {
  const x = { cfg: { ...nada, manana: true }, eventos: [...ev({ titulo: 'Clase', hora: '10:00' }), ...ev({ titulo: 'Viaje', fecha: d(2) })], tareas: [{ id: 'a', t: 'Una', para: HOY }, { id: 'b', t: 'Dos', para: HOY }], entrena: (k) => k === HOY };
  const l = A.avisos(base(x), AHORA); assert.deepEqual(l.map((a) => [U.clave(a.t) + ' ' + U.hhmm(a.t), a.titulo, a.cuerpo]), [[HOY + ' 08:30', 'Hoy, jueves', 'Clase a las 10:00, 2 tareas y toca Push.'], [d(2) + ' 08:30', 'Hoy, sábado', 'Viaje.']]);
});

test('avisos: en un foco no se interrumpe por lo que puede esperar; lo del calendario sí pasa', () => {
  const ini = en(HOY, '11:50'), foco = F.empezar(FOCO, {}, ini), x = { foco, tareas: [{ id: 'a', t: 'Llamar', para: HOY, hora: '12:00' }, { id: 'b', t: 'Luego', para: HOY, hora: '13:00' }], eventos: ev({ titulo: 'Tutoría', tipo: 'reunion', hora: '12:40' }) }, l = A.avisos(base(x), ini + 1000);
  assert.deepEqual(ver(l), [[HOY + ' 12:10', 'Tutoría'], [HOY + ' 12:15', 'Foco terminado: 25 min'], [HOY + ' 12:15', 'Llamar'], [HOY + ' 12:20', 'Se acabó el descanso'], [HOY + ' 13:00', 'Luego']]); assert.ok(l[2].t > l[1].t, 'primero el final del foco');
  assert.deepEqual(ver(A.avisos(base({ ...x, foco: F.pausar(foco, ini + 60000) }), ini + 61000)).map((v) => v[1]), ['Llamar', 'Tutoría', 'Luego'], 'en pausa no hay final');
});

test('avisos: el foco encadenado, el libre y el descanso entre series', () => {
  const ini = en(HOY, '10:00'), l = (foco, c = {}) => A.avisos(base({ foco, cfgFoco: { ...FOCO, ...c } }), ini + 1000); assert.deepEqual(l(F.empezar(FOCO, {}, ini), { auto: true }).slice(0, 4).map((a) => [U.hhmm(a.t), a.titulo, a.cuerpo]), [['10:25', 'Foco terminado: 25 min', 'Descansa 5 minutos.'], ['10:30', 'Se acabó el descanso', 'Empieza el siguiente.'], ['10:55', 'Foco terminado: 25 min', 'Descansa 5 minutos.'], ['11:00', 'Se acabó el descanso', 'Empieza el siguiente.']]);
  assert.deepEqual(l(F.empezar(FOCO, { ciclo: 3 }, ini))[0].cuerpo, 'Descansa 15 minutos.'); assert.deepEqual(l(F.empezar(FOCO, { libre: true }, ini)).map((a) => [U.hhmm(a.t), a.titulo]), [['10:50', 'Llevas 50 min'], ['11:40', 'Llevas 1 h 40 min']]);
  const s = A.avisos(base({ descanso: { fin: ini + 90000, que: 'Press banca · serie 3' } }), ini); assert.deepEqual([s[0].titulo, s[0].cuerpo, s[0].etiqueta], ['A por la serie', 'Press banca · serie 3', 'descanso']); assert.deepEqual(A.horas(s), [], 'con la app a la vista no hace falta llamar'); assert.deepEqual(A.horas(s, { oculta: true }), [Math.round((ini + 90000) / 1000)]);
});

test('avisos: lo que dejas para luego vuelve, salvo que ya lo hayas hecho', () => {
  const t = { id: 'a', t: 'Llamar', para: HOY, hora: '07:00' }, a = { id: 't:a', t: en(HOY, '09:00'), hasta: en(HOY, '23:59'), titulo: 'Llamar', cuerpo: 'x', botones: [] }; assert.deepEqual(ver(A.avisos(base({ tareas: [t], luegos: [a] }), AHORA)), [[HOY + ' 09:00', 'Llamar']]); assert.deepEqual(A.avisos(base({ tareas: [{ ...t, hecha: 1 }], luegos: [a] }), AHORA), []);
  assert.equal(A.cuandoAviso(en(HOY, '09:00'), HOY), 'Hoy, 09:00'); assert.equal(A.cuandoAviso(en(d(1), '09:00'), HOY), 'Mañana, 09:00'); assert.equal(A.cuandoAviso(en(d(3), '09:00'), HOY), 'Domingo, 09:00');
});
