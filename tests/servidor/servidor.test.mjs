// El servidor (Code.gs) ejecutado de verdad contra una nube de mentira. Ninguna prueba sale de este ordenador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nube, cargar, deBase } from './nube.mjs';
import { firma, sumarDias, clave } from '../../js/nucleo/util.js';
import { crearAlmacen } from '../../js/nucleo/almacen.js';

const codigo = readFileSync(new URL('../../servidor/Code.gs', import.meta.url), 'utf8');
const HOY = clave(), dia = (n) => sumarDias(HOY, n), T = Date.now();
const monta = (o = {}) => { const n = nube(o); return { ...cargar(codigo, n), n }; };
const base = (docs, filas = 1000, columnas = 26) => ({ RouteDB: { filas, columnas, datos: deBase(docs) } });
const pon = (path, data, at = T) => ({ op: 'set', path, data, at }), quita = (path, at = T) => ({ op: 'del', path, at });
const sesion = (id, extra = {}) => ({ type: 'push', startedAt: T - 5400000, endedAt: T - 600000, notes: '', status: 'pending', checkin: { caf: 'Sí', cafHora: '16:30', energy: 4, pains: ['Ninguna'] }, exercises: [{ name: 'Press banca', sets: [{ kg: 80, reps: 6, at: T - 5000000, tags: { rir: 1 } }, { kg: 80, reps: 5, at: T - 4800000, tags: { fallo: true } }] }], ...extra });

test('servidor: sin clave no contesta, y la clave no se acepta en la dirección', () => {
  const s = monta({ hojas: base({}) }); assert.deepEqual(s.pedir({ action: 'all', token: 'otra' }), { ok: false, error: 'token' }); assert.equal(s.pedir({ action: 'constructor' }).error, 'action'); assert.equal(s.pedir({ action: 'lo que sea' }).error, 'action');
  assert.equal(JSON.parse(s.llamar('doGet', { parameter: { token: 'clavedeprueba', action: 'all' } }).texto).error, 'post'); const p = s.pedir({ action: 'ping' }); assert.equal(p.ok, true); assert.equal(p.v, 2);
});

test('servidor: guarda, cambia y borra; lo antiguo no pisa a lo nuevo', () => {
  const s = monta({ hojas: base({ 'batido/2026-12-01': { at: 10, data: { at: 5 } }, 'settings/main': { at: 900, data: { rest: 120 } } }) });
  const r = s.pedir({ action: 'batch', ops: [pon('tareas/a', { t: '=2+2' }, 1000), pon('settings/main', { rest: 90 }, 800), quita('batido/2026-12-01', 1000), pon('tareas/b', { t: 'Ñandú 🌱' }, 1000), pon('settings/main', { rest: 180 }, 1001)] });
  assert.deepEqual(r.res, [{ ok: true }, { ok: true, stale: true }, { ok: true }, { ok: true }, { ok: true }]); const d = s.pedir({ action: 'all' }).docs;
  assert.deepEqual(Object.keys(d).sort(), ['settings/main', 'tareas/a', 'tareas/b']); assert.equal(d['tareas/a'].data.t, '=2+2'); assert.equal(d['tareas/b'].data.t, 'Ñandú 🌱'); assert.equal(d['settings/main'].data.rest, 180); assert.equal(d['settings/main'].at, 1001);
  assert.equal(s.pedir({ action: 'batch', ops: [quita('tareas/a', 500)] }).res[0].stale, true, 'borrar algo que luego cambió'); assert.equal(s.n.cerrojo, 0);
});

test('servidor: un cambio hecho sobre una versión que ya no es la última se devuelve para mezclarlo', () => {
  const s = monta({ hojas: base({ 'tareas/a': { at: 10, data: { t: 'Uno' } } }) }), b = (path, data, at, base) => s.pedir({ action: 'batch', ops: [{ op: 'set', path, data, at, base }] }).res[0];
  assert.deepEqual(b('tareas/a', { t: 'Dos' }, 20, 10), { ok: true }); assert.deepEqual(b('tareas/a', { t: 'Tres' }, 30, 10), { ok: true, stale: true }); assert.deepEqual(b('tareas/a', { t: 'Tres' }, 30, 20), { ok: true }); assert.deepEqual(b('tareas/nueva', { t: 'x' }, 30, 0), { ok: true }); assert.deepEqual(b('tareas/nueva', { t: 'y' }, 40, 0), { ok: true, stale: true }, 'la crearon los dos');
  assert.deepEqual(b('tareas/a', { t: 'La app de siempre' }, 50, undefined), { ok: true }); assert.equal(s.pedir({ action: 'all' }).docs['tareas/a'].data.t, 'La app de siempre');
});

test('servidor: cuando se acaban las filas o las columnas, amplía la hoja', () => {
  const s = monta({ hojas: base({ 'a/1': { at: 1, data: 1 }, 'a/2': { at: 1, data: 2 } }, 3, 3) }), largo = 'x'.repeat(200000);
  const r = s.pedir({ action: 'batch', ops: [pon('a/3', { t: largo }, 2), pon('a/4', { t: 'corto' }, 2), pon('a/1', { t: 'ahora un objeto' }, 2)] }); assert.equal(r.ok, true, r.error); assert.ok(s.n.hojas.get('RouteDB').filas >= 5);
  let d = s.pedir({ action: 'all' }).docs; assert.equal(d['a/3'].data.t.length, 200000); assert.deepEqual(d['a/1'].data, { t: 'ahora un objeto' }); assert.equal(d['a/2'].data, 2);
  s.pedir({ action: 'batch', ops: [pon('a/3', { t: 'ya no es largo' }, 3)] }); d = s.pedir({ action: 'all' }).docs; assert.deepEqual(d['a/3'].data, { t: 'ya no es largo' }, 'no quedan restos de los trozos de antes');
});

test('servidor: si un documento está dos veces, vale el más reciente y se limpia', () => {
  const datos = [['path', 'updatedAt', 'json'], ['x/1', 5, '"viejo"'], ['x/2', 1, '1'], ['x/1', 9, '"nuevo"'], ['', '', ''], ['x/3', 1, 'esto no es json']], s = monta({ hojas: { RouteDB: { datos } } });
  const d = s.pedir({ action: 'all' }).docs; assert.equal(d['x/1'].data, 'nuevo'); assert.equal(d['x/3'], undefined, 'una fila estropeada no tira lo demás');
  s.pedir({ action: 'batch', ops: [pon('x/2', 2, 20)] }); assert.equal(s.n.hojas.get('RouteDB').v.filter((r) => r[0] === 'x/1').length, 1); assert.equal(s.pedir({ action: 'all' }).docs['x/1'].data, 'nuevo');
});

test('servidor: «cambios» solo manda lo distinto, y la firma es la misma que la de la app', () => {
  const docs = { 'tareas/a': { at: 1, data: { t: 'Uno', n: 1.5, l: [1, 'ñ', null] } }, 'tareas/b': { at: 1, data: { t: 'Dos' } } }, s = monta({ hojas: base(docs) });
  assert.equal(s.llamar('firma_', 'ñandú 🌱 «hola»'), firma('ñandú 🌱 «hola»')); const f = (d) => firma(JSON.stringify(d));
  let r = s.pedir({ action: 'cambios', firmas: { 'tareas/a': f(docs['tareas/a'].data), 'tareas/b': f(docs['tareas/b'].data) } }); assert.deepEqual([r.docs, r.quitados, r.sheet], [{}, [], 'HOJA_DE_PRUEBA']);
  r = s.pedir({ action: 'cambios', firmas: { 'tareas/a': f(docs['tareas/a'].data), 'tareas/b': 'otra', 'tareas/z': 'x' } }); assert.deepEqual(Object.keys(r.docs), ['tareas/b']); assert.deepEqual(r.quitados, ['tareas/z']);
});

test('servidor: el análisis de Claude, los pesajes con foto y las comidas llegan a la app', () => {
  const s = monta({ hojas: { ...base({ 'sessions/s1': { at: 100, data: sesion('s1') }, 'plan/next': { at: 50, data: { type: 'pull', at: 50 } } }),
    Analisis: { datos: [['sesion_id', 'escrito_en', 'analisis', 'plan_tipo', 'plan_motivo', 'plan_objetivo'], ['s1', HOY + ' 21:05', 'Muy bien.', 'pierna', 'Toca', 'Sentadilla 100×6'], ['no existe', HOY + ' 21:06', 'x', '', '', '']] },
    PesosFoto: { datos: [['fecha', 'hora', 'momento', 'kg', 'grasa_pct', 'musculo_kg', 'agua_pct', 'otros', 'notas'], [HOY, '09:15', 'ayunas', '72,4', '15,1', '', '', '', '']] }, Comidas: { datos: [['fecha', 'hora', 'tipo', 'descripcion', 'gramos', 'kcal', 'prot_g'], [HOY, '14:00', 'comida', 'x', '', '800', '40'], [HOY, '21:00', 'cena', 'y', '', '600,5', '30']] } } });
  const d = s.pedir({ action: 'all' }).docs, x = d['sessions/s1'].data; assert.equal(x.analysis, 'Muy bien.'); assert.equal(x.status, 'done'); assert.equal(new Date(x.analyzedAt).getHours(), 21); assert.deepEqual([d['plan/next'].data.type, d['plan/next'].data.objective], ['pierna', 'Sentadilla 100×6']);
  const w = d['weights/f' + HOY.replace(/-/g, '') + '0915'].data; assert.deepEqual([w.kg, w.grasa, w.source], [72.4, 15.1, 'foto']); assert.equal(d['comidas/' + HOY].data.kcal, 1400.5);
});

test('servidor: la copia legible de los entrenos se actualiza y se borra con ellos', () => {
  const s = monta({ hojas: { ...base({}), Sesiones: { filas: 2, datos: [['id'], ['h01']] }, Series: { filas: 3, datos: [['id'], ['h01'], ['h01']] } } }), filas = (n) => s.n.hojas.get(n).v.filter((r) => r[0] && r[0] !== 'id').map((r) => r[0]);
  let r = s.pedir({ action: 'batch', ops: [pon('sessions/s1', sesion('s1')), pon('sessions/a-medias', sesion('x', { endedAt: null }))] }); assert.equal(r.ok, true, r.error); assert.deepEqual([filas('Sesiones'), filas('Series')], [['h01', 's1'], ['h01', 'h01', 's1', 's1']]); assert.deepEqual(s.n.registro, []);
  const ser = s.n.hojas.get('Series').v[3]; assert.deepEqual([ser[3], ser[6], ser[7], ser[8], ser[15]], ['Press banca', 80, 6, 1, 96]);
  s.pedir({ action: 'batch', ops: [pon('sessions/s1', sesion('s1', { exercises: [{ name: 'Press banca', sets: [{ kg: 85, reps: 3 }] }] }), T + 1)] }); assert.deepEqual([filas('Sesiones'), filas('Series')], [['h01', 's1'], ['h01', 'h01', 's1']]);
  s.pedir({ action: 'batch', ops: [quita('sessions/s1', T + 2)] }); assert.deepEqual([filas('Sesiones'), filas('Series')], [['h01'], ['h01', 'h01']]);
});

test('servidor: la petición para Claude se escribe entera aunque sea larga', () => {
  const s = monta({ hojas: base({}) }), t = 'á'.repeat(100000) + '=fin'; assert.equal(s.pedir({ action: 'peticion', id: 's1', texto: t }).ok, true); const v = s.pedir({ action: 'values', range: 'Peticion!A1:A40' }).values.map((r) => r[0]); assert.equal(v[0], 's1'); assert.match(v[1], /^\d{4}-\d\d-\d\d \d\d:\d\d$/); assert.equal(v.slice(2).join(''), t);
  s.pedir({ action: 'peticion', id: 's2', texto: 'corta' }); assert.deepEqual(s.pedir({ action: 'values', range: 'Peticion!A1:A40' }).values.map((r) => r[0]).filter((x, i) => i !== 1), ['s2', 'corta']); assert.equal(s.pedir({ action: 'values', range: 'NoExiste!A1:B2' }).ok, false);
});

const H = (k, h) => new Date(k + 'T' + h + ':00');
test('Google Calendar: enseña lo que tienes marcado y nada más', () => {
  const ev = (titulo, extra = {}) => ({ titulo, ini: H(dia(1), '10:00'), fin: H(dia(1), '11:00'), ...extra }), s = monta({ hojas: base({}), calendarios: [
    { nombre: 'Personal', eventos: [ev('Dentista', { lugar: 'Centro' }), ev('Fiesta que rechacé', { estado: 'NO' }), { titulo: 'Festivo', dia: true, ini: H(dia(2), '00:00'), fin: H(dia(3), '00:00') }, ev('Lejano', { ini: H(dia(300), '10:00'), fin: H(dia(300), '11:00') })] },
    { nombre: 'Oculto', oculto: true, eventos: [ev('no 1')] }, { nombre: 'Sin marcar', marcado: false, eventos: [ev('no 2')] }, { nombre: 'Route', eventos: [ev('copia de Route')] }] });
  const r = s.pedir({ action: 'agenda', desde: dia(-31), hasta: dia(120) }); assert.equal(r.ok, true, r.error); assert.deepEqual(r.eventos.map((e) => e.titulo), ['Dentista', 'Festivo']); assert.deepEqual([r.eventos[0].lugar, r.eventos[0].cal, r.eventos[1].dia, r.copia], ['Centro', 'Personal', true, true]); assert.equal(r.eventos[0].ini, +H(dia(1), '10:00'));
});

test('Google Calendar: sin permiso, lo demás sigue funcionando', () => {
  const s = monta({ hojas: base({}) }); assert.equal(s.pedir({ action: 'agenda', desde: dia(0), hasta: dia(1) }).error, 'calendario'); assert.equal(s.pedir({ action: 'batch', ops: [pon('agenda/e1', { titulo: 'x', fecha: dia(1), tipo: 'otro' })] }).res[0].ok, true); assert.ok(s.pedir({ action: 'all' }).docs['agenda/e1']); assert.equal(s.n.cerrojo, 0);
});

test('Google Calendar: lo que apuntas en Route se copia con sus avisos, y cambia o desaparece con él', () => {
  const s = monta({ hojas: base({}), calendarios: [{ nombre: 'Personal' }] }), cal = () => s.n.cal.find((c) => c.nombre === 'Route'), ver = (t) => cal().eventos.find((e) => e.o.titulo === t).o;
  assert.equal(cal(), undefined, 'no crea el calendario hasta que hace falta');
  const exa = { titulo: 'Parcial de Biología', tipo: 'examen', fecha: dia(9), hora: '09:00', fin: '11:00', lugar: 'Aula 3', nota: 'Llevar calculadora' }, noche = { titulo: 'Turno', tipo: 'otro', fecha: dia(3), hora: '23:00', fin: '01:00' };
  s.pedir({ action: 'batch', ops: [pon('agenda/a', exa), pon('agenda/b', noche), pon('agenda/viejo', { titulo: 'Pasado', tipo: 'otro', fecha: dia(-9), hora: '10:00' }), pon('agenda/c', { titulo: 'Vacaciones', tipo: 'otro', fecha: dia(5), hasta: dia(7) })] });
  assert.deepEqual(cal().eventos.map((e) => e.o.titulo).sort(), ['Parcial de Biología', 'Turno', 'Vacaciones']); assert.deepEqual(ver('Parcial de Biología').avisos, [780, 120], 'la víspera a las ocho de la tarde y dos horas antes'); assert.equal(ver('Parcial de Biología').color, '11'); assert.match(ver('Parcial de Biología').op.description, /^Llevar calculadora\n\nApuntado en Route/); assert.equal(+ver('Turno').fin, +H(dia(4), '01:00')); assert.equal(+ver('Vacaciones').fin, +H(dia(8), '00:00')); assert.deepEqual(ver('Vacaciones').avisos, []);
  s.pedir({ action: 'batch', ops: [pon('agenda/paseo', { titulo: 'Caminar 15 minutos', tipo: 'otro', fecha: dia(2), hora: '15:30', fin: '15:45', rep: { dias: [1, 2, 3, 4, 5], cada: 1 } }), pon('agenda/recado', { titulo: 'Recado', tipo: 'otro', fecha: dia(2), hora: '15:30', fin: '16:30' })] }); assert.deepEqual([ver('Caminar 15 minutos').avisos, ver('Recado').avisos], [[5], [10]], 'lo corto avisa justo antes'); s.pedir({ action: 'batch', ops: [quita('agenda/paseo', T + 1), quita('agenda/recado', T + 1)] });
  const ids = cal().eventos.map((e) => e.o.id); s.pedir({ action: 'batch', ops: [pon('tareas/x', { t: 'nada que ver' }), pon('settings/main', { rest: 90 }, T + 1)] }); assert.deepEqual(cal().eventos.map((e) => e.o.id), ids, 'sin cambios en la agenda no toca nada');
  s.pedir({ action: 'batch', ops: [pon('agenda/a', { ...exa, hora: '10:00', fin: '12:00' }, T + 2), quita('agenda/b', T + 2)] }); assert.deepEqual(cal().eventos.map((e) => e.o.titulo).sort(), ['Parcial de Biología', 'Vacaciones']); assert.equal(+ver('Parcial de Biología').ini, +H(dia(9), '10:00')); assert.ok(cal().eventos.some((e) => ids.includes(e.o.id)), 'lo que no cambia conserva su evento');
  cal().eventos.length = 0; assert.equal(s.pedir({ action: 'batch', ops: [quita('agenda/c', T + 3)] }).ok, true, 'borrado a mano en Google: no pasa nada'); s.pedir({ action: 'batch', ops: [pon('agenda/d', { titulo: 'Otra', tipo: 'reunion', fecha: dia(2), hora: '12:00' }, T + 4)] }); assert.equal(cal().eventos.length, 1); s.pedir({ action: 'batch', ops: [pon('settings/main', { copiaGoogle: false }, T + 5)] }); assert.equal(cal().eventos.length, 0, 'con la copia quitada, no deja rastro');
});

test('Google Calendar: lo que se repite va como una serie, con sus excepciones', () => {
  const s = monta({ hojas: base({}), calendarios: [] }); s.pedir({ action: 'batch', ops: [pon('agenda/clase', { titulo: 'Clase', tipo: 'estudio', fecha: dia(1), hora: '09:00', fin: '10:30', rep: { dias: [1, 3], cada: 2, hasta: dia(60) }, menos: [dia(8)] }), pon('agenda/acabada', { titulo: 'Ya acabó', tipo: 'estudio', fecha: dia(-90), hora: '09:00', rep: { dias: [1], hasta: dia(-3) } }), pon('agenda/cumple', { titulo: 'Todo el día', tipo: 'otro', fecha: dia(1), rep: { dias: [5], cada: 1 } })] });
  const l = s.n.cal[0].eventos.map((e) => e.o); assert.deepEqual(l.map((o) => o.titulo).sort(), ['Clase', 'Todo el día']); const r = l.find((o) => o.titulo === 'Clase').regla; assert.deepEqual([[...r.dias], r.salto, r.empieza, r.sin.length], [['MONDAY', 'WEDNESDAY'], 2, 'MONDAY', 1]); assert.equal(+r.sin[0], +H(dia(8), '09:00')); assert.equal(+r.hasta, +H(dia(60), '23:59'));
  s.pedir({ action: 'batch', ops: [quita('agenda/clase', T + 9)] }); assert.deepEqual(s.n.cal[0].eventos.map((e) => e.o.titulo), ['Todo el día']);
});

test('Google Calendar: si se corta a medias, no lo repite', () => {
  const s = monta({ hojas: base({}), calendarios: [{ nombre: 'Route' }] }), c = s.n.cal[0], crear = c.createEvent.bind(c); let n = 0; c.createEvent = (...a) => { if (++n === 2) throw new Error('Google ha dicho que ya basta'); return crear(...a); };
  const e = (t) => ({ titulo: t, tipo: 'otro', fecha: dia(2), hora: '10:00' }); assert.equal(s.pedir({ action: 'batch', ops: [pon('agenda/1', e('uno')), pon('agenda/2', e('dos')), pon('agenda/3', e('tres'))] }).ok, true); assert.equal(c.eventos.length, 1);
  s.pedir({ action: 'batch', ops: [pon('agenda/4', e('cuatro'))] }); assert.deepEqual(c.eventos.map((x) => x.o.titulo).sort(), ['cuatro', 'dos', 'tres', 'uno']);
});

test('servidor: configurar() crea lo que falta, deja sitio y no cambia la clave', () => {
  const s = monta({ hojas: base({ 'agenda/e': { at: 1, data: { titulo: 'x', fecha: dia(1), tipo: 'otro' } } }, 366, 6), calendarios: [] }); s.llamar('configurar'); for (const h of ['Bandeja', 'Analisis', 'Peticion', 'Comidas', 'Habitos']) assert.ok(s.n.hojas.has(h), h); assert.ok(s.n.hojas.get('RouteDB').filas >= 3000); assert.equal(s.n.prop.ROUTE_TOKEN, 'clavedeprueba'); assert.ok(!s.n.registro.join().includes('clavedeprueba'), 'no enseña la clave que ya había'); assert.equal(s.n.cal[0].eventos.length, 1); s.llamar('configurar'); assert.equal(s.n.cal[0].eventos.length, 1);
  const t = monta({ propiedades: {} }); t.llamar('configurar'); assert.match(t.n.prop.ROUTE_TOKEN, /^[0-9a-f]{32}$/); assert.ok(t.n.registro.some((l) => l.includes('sin conectar')));
});

test('servidor: impactos encuentra una diferencia que existe y se calla cuando faltan datos', () => {
  const cab = ['fecha', 'hora', 'tipo', 'descripcion', 'gramos', 'kcal', 'prot_g'], com = [cab], dir = [['fecha', 'sueno_min', 'inicio_sueno', 'fin_sueno', 'vfc_ms', 'fc_reposo', 'recuperacion']];
  for (let i = 40; i >= 1; i--) { const tarde = i % 2 === 0; com.push([dia(-i), '14:00', 'comida', 'x', '', '800', '40'], [dia(-i), tarde ? '23:30' : '20:00', 'cena', 'x', '', '700', '35']); dir.push([dia(-i + 1), String((tarde ? 430 : 460) + (i % 3)), '01:00', '09:00', String(tarde ? 55 : 65), '60', String(tarde ? 35 : 50)]); }
  const s = monta({ hojas: { ...base({}), Comidas: { datos: com }, Diario: { datos: dir } } }), r = s.pedir({ action: 'impactos' }); assert.equal(r.ok, true, r.error); const x = r.filas.find((f) => f[1].startsWith('Última comida') && f[2] === 'Sueño (min)'); assert.deepEqual([x[3], x[4]], [20, 20]); assert.ok(x[7] < -28 && x[7] > -32, String(x[7])); assert.match(x[10], /probable/); assert.match(r.filas.find((f) => f[1] === 'Batido')[10], /faltan datos/);
});

test('app y servidor juntos: sube, baja solo lo cambiado y sobrevive a un choque', async () => {
  const s = monta({ hojas: base({ 'settings/main': { at: 5, data: { rest: 120 } }, 'tareas/a': { at: 5, data: { t: 'Uno' } } }, 4, 6) }), pedidas = [];
  const disco = () => ({ cargar: async () => ({ docs: new Map(), cola: [] }), guardarDocs: async () => true, guardarCola: () => true });
  const crea = async () => { const a = crearAlmacen({ api: async (c) => { pedidas.push(c.action); const r = s.pedir(c); if (!r.ok) throw { code: r.error }; return r; }, disco: disco(), esperar: () => 0, cancelar() {} }); await a.abrir(); await a.refrescar(); return a; };
  const movil = await crea(), pc = await crea(); assert.equal(movil.leer('settings/main').rest, 120); movil.poner('tareas/b', { t: 'Desde el móvil' }); movil.poner('settings/main', { rest: 120, level: 2 }); await movil.subir(); pc.poner('settings/main', { rest: 90 }); await pc.refrescar(); assert.equal(pc.leer('tareas/b').t, 'Desde el móvil'); assert.deepEqual(pc.leer('settings/main'), { rest: 90, level: 2 }, 'se mezclan los dos cambios'); await pc.subir(); await movil.refrescar(); assert.deepEqual(movil.leer('settings/main'), { rest: 90, level: 2 });
  pc.borrar('tareas/a'); await pc.subir(); await movil.refrescar(); assert.equal(movil.tiene('tareas/a'), false); assert.equal(pedidas.filter((x) => x === 'all').length, 2, 'todo entero, solo la primera vez de cada uno'); assert.ok(pedidas.includes('cambios'));
});
