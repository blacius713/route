// Guardar, subir y fusionar datos. Aquí están reproducidos los fallos que tenía la versión anterior.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAlmacen } from '../../js/nucleo/almacen.js';
import { rescatar } from '../../js/nucleo/migracion.js';
import { firma, clonar } from '../../js/nucleo/util.js';

/** Hoja falsa con las mismas reglas que Route API: un cambio más viejo que lo que hay no se aplica. */
function hoja({ nueva = false } = {}) {
  const h = { docs: {}, log: [], caida: null, antes: null };
  h.api = async (b) => {
    h.log.push(b.action); if (h.antes) await h.antes(b); if (h.caida) throw { code: h.caida };
    if (b.action === 'all') return { ok: true, docs: clonar(h.docs), sheet: 'HOJA', ...(nueva ? { v: 2 } : {}) };
    if (b.action === 'cambios') { if (!nueva) throw { code: 'action' }; const docs = {}, quitados = [];
      for (const [p, d] of Object.entries(h.docs)) if (b.firmas[p] !== firma(JSON.stringify(d.data))) docs[p] = clonar(d);
      for (const p of Object.keys(b.firmas)) if (!h.docs[p]) quitados.push(p); return { ok: true, docs, quitados, v: 2 }; }
    if (b.action === 'batch') return { ok: true, res: b.ops.map((o) => {
      if (o.op === 'del') { delete h.docs[o.path]; return { ok: true }; }
      const d = h.docs[o.path]; if (d && (d.at > o.at || (nueva && o.base !== undefined && d.at !== o.base))) return { ok: true, stale: true };
      h.docs[o.path] = { data: clonar(o.data), at: o.at }; return { ok: true }; }) };
    throw { code: 'action' };
  };
  return h;
}
/** Móvil falso: lo que queda en `caja` es lo que sobrevive a cerrar la app. */
function movil(h, { caja = { docs: {}, cola: '[]' }, lleno = false, reloj = { t: 1000 }, esperar = () => 0 } = {}) {
  const disco = {
    cargar: async () => ({ docs: new Map(Object.entries(clonar(caja.docs))), cola: JSON.parse(caja.cola) }),
    guardarDocs: async (t, q) => { t.forEach((d, p) => { caja.docs[p] = clonar(d); }); q.forEach((p) => delete caja.docs[p]); },
    guardarCola: (c) => { if (lleno) return false; caja.cola = JSON.stringify(c.map(({ id, op, path, data, at }) => ({ id, op, path, data, at }))); return true; },
  };
  const a = crearAlmacen({ api: h.api, disco, ahora: () => ++reloj.t, esperar, cancelar: () => {} });
  return { a, caja, reloj };
}
const serie = (at, kg = 100, reps = 5) => ({ at, kg, reps, tags: {} });
const entreno = (sets, extra = {}) => ({ savedAt: 10, workout: { id: 's1', type: 'push', startedAt: 1, notes: '', idx: 0, exercises: [{ name: 'Press banca', sets }], ...extra } });

test('lo que se guarda sin conexión sobrevive a cerrar la app y se sube al volver', async () => {
  const h = hoja(); const { a, caja } = movil(h); await a.abrir(); h.caida = 'offline';
  a.poner('weights/w1', { kg: 74 }); await a.subir();
  assert.equal(a.estado.red, 'sinred'); assert.equal(a.pendientes(), 1);
  const otra = movil(h, { caja, reloj: { t: 5000 } }).a; await otra.abrir();
  assert.deepEqual(otra.leer('weights/w1'), { kg: 74 });
  h.caida = null; await otra.subir();
  assert.deepEqual(h.docs['weights/w1'].data, { kg: 74 }); assert.equal(otra.pendientes(), 0); assert.equal(caja.cola, '[]');
});

test('si al abrir la app no hay hoja y quedó algo sin subir, se reintenta solo hasta que la haya', async () => {
  const h = hoja(), citas = [], esperar = (f, ms) => { citas.push([f, ms]); return citas.length; }, toca = async () => { citas.at(-1)[0](); await new Promise((r) => setImmediate(r)); };
  const { a, caja } = movil(h); await a.abrir(); h.caida = 'offline'; a.poner('weights/w1', { kg: 74 });
  const otra = movil(h, { caja, reloj: { t: 5000 }, esperar }).a; await otra.abrir(); assert.equal(await otra.refrescar(), false); assert.equal(citas.length, 1, 'nadie avisa de que ha vuelto la red: hay que volver a probar');
  for (let i = 2; i < 9; i++) { await toca(); assert.equal(citas.length, i, 'y otra vez si sigue sin haber'); } assert.ok(citas.every(([, ms], i) => ms <= 60000 && (!i || ms >= citas[i - 1][1])), 'cada vez con más calma, pero nunca más de un minuto');
  h.caida = null; await toca(); assert.deepEqual(h.docs['weights/w1'].data, { kg: 74 }); assert.equal(otra.pendientes(), 0);
  citas.length = 0; h.caida = 'offline'; await otra.refrescar(); assert.equal(citas.length, 0, 'sin nada pendiente no hace falta insistir');
});

test('un cambio hecho en la hoja en el entreno en curso NO se pisa al reabrir (fallo conocido de la v4)', async () => {
  const h = hoja(); const { a, caja } = movil(h); await a.abrir();
  a.poner('state/current', entreno([serie(1)])); await a.subir();
  h.docs['state/current'].data.workout.type = 'torso'; // alguien lo cambia a mano en la hoja, sin tocar la hora
  const b = movil(h, { caja, reloj: { t: 9000 } }).a; await b.abrir(); await b.refrescar(); await b.subir();
  assert.equal(b.leer('state/current').workout.type, 'torso'); assert.equal(h.docs['state/current'].data.workout.type, 'torso');
});

test('si el móvil y la hoja cambian el entreno a la vez, se quedan los dos cambios', async () => {
  const h = hoja(); const { a } = movil(h); await a.abrir();
  a.poner('state/current', entreno([serie(1)])); await a.subir();
  const r = h.docs['state/current'].data; r.workout.type = 'torso'; r.workout.exercises.push({ name: 'Remo apoyado', sets: [] });
  a.poner('state/current', entreno([serie(1), serie(2, 105)])); // serie apuntada en el móvil sin haber leído aún la hoja
  await a.refrescar(); await a.subir();
  const w = h.docs['state/current'].data.workout;
  assert.equal(w.type, 'torso'); assert.deepEqual(w.exercises.map((e) => [e.name, e.sets.length]), [['Press banca', 2], ['Remo apoyado', 0]]);
});

test('series apuntadas en los dos sitios se juntan, y una borrada no vuelve', async () => {
  const h = hoja(); const { a } = movil(h); await a.abrir();
  a.poner('state/current', entreno([serie(1), serie(2)])); await a.subir();
  h.docs['state/current'].data.workout.exercises[0].sets.push(serie(4, 90));
  a.poner('state/current', entreno([serie(1), serie(3, 110)])); // aquí se borra la 2 y se apunta la 3
  await a.refrescar();
  assert.deepEqual(a.leer('state/current').workout.exercises[0].sets.map((s) => s.at), [1, 3, 4]);
});

test('con la memoria del móvil llena se avisa, en vez de perder el cambio en silencio', async () => {
  const h = hoja(); const { a } = movil(h, { lleno: true }); await a.abrir(); h.caida = 'offline';
  assert.equal(a.poner('weights/w1', { kg: 70 }), false); assert.equal(a.estado.disco, false);
  h.caida = null; await a.subir(); assert.deepEqual(h.docs['weights/w1'].data, { kg: 70 });
});

test('una lectura que salió antes de guardar no deshace lo guardado', async () => {
  const h = hoja(); const { a } = movil(h); await a.abrir();
  a.poner('batido/2026-12-31', { at: 1 }); const foto = clonar(h.docs);
  await a.subir(); h.docs = foto; // la lectura devuelve la foto de antes
  await a.refrescar(); assert.ok(a.leer('batido/2026-12-31'));
});

test('si se cambia algo mientras se está subiendo, se sube también lo último', async () => {
  const h = hoja(); const { a } = movil(h); await a.abrir();
  a.poner('settings/main', { rest: 90 }); let una = true;
  h.antes = async (b) => { if (b.action === 'batch' && una) { una = false; a.poner('settings/main', { rest: 180 }); } };
  await a.subir(); assert.equal(a.leer('settings/main').rest, 180); assert.equal(a.pendientes(), 1);
  await a.subir(); assert.equal(h.docs['settings/main'].data.rest, 180); assert.equal(a.pendientes(), 0);
});

test('si la hoja tiene algo más nuevo, no se machaca', async () => {
  const h = hoja(); const { a } = movil(h); await a.abrir();
  h.docs['batido/2026-12-30'] = { data: { at: 7 }, at: 99999999 };
  a.poner('batido/2026-12-30', { at: 1 }); await a.subir(); await a.refrescar(); await a.subir();
  assert.equal(h.docs['batido/2026-12-30'].data.at, 7); assert.equal(a.pendientes(), 0); assert.equal(a.leer('batido/2026-12-30').at, 7);
});

test('lo borrado en la hoja desaparece del móvil, y lo borrado en el móvil de la hoja', async () => {
  const h = hoja(); const { a } = movil(h); await a.abrir();
  a.poner('tareas/a', { t: 'x' }); a.poner('tareas/b', { t: 'y' }); await a.subir();
  delete h.docs['tareas/a'];
  const c = movil(h, { caja: { docs: { 'tareas/a': { data: { t: 'x' }, at: 1 }, 'tareas/b': { data: { t: 'y' }, at: 1 } }, cola: '[]' }, reloj: { t: 90000 } }).a; await c.abrir();
  await c.refrescar(); assert.equal(c.leer('tareas/a'), undefined);
  c.borrar('tareas/b'); assert.equal(c.leer('tareas/b'), undefined); await c.subir(); assert.equal(h.docs['tareas/b'], undefined);
  assert.deepEqual(c.lista('tareas/'), []);
});

test('con el servidor nuevo solo se baja lo que ha cambiado; con el actual, todo', async () => {
  const h = hoja({ nueva: true }); h.docs = { 'a/1': { data: { x: 1 }, at: 1 }, 'a/2': { data: { x: 2 }, at: 1 } };
  const { a } = movil(h); await a.abrir(); await a.refrescar(); assert.deepEqual(h.log, ['all']);
  h.docs['a/2'].data.x = 5; delete h.docs['a/1']; await a.refrescar(); assert.deepEqual(h.log, ['all', 'cambios']);
  assert.deepEqual(a.lista('a/'), [['2', { x: 5 }]]);
  const v = hoja(); v.docs = clonar(h.docs); const m = movil(v).a; await m.abrir(); await m.refrescar(); await m.refrescar(); await m.refrescar();
  assert.deepEqual(v.log, ['all', 'all', 'all'], 'el servidor de siempre no sabe de cambios, y no se le pregunta');
});

test('lo que quedó sin subir otro día sube solo en cuanto hay hoja', async () => {
  const h = hoja(), pend = []; const { a, caja } = movil(h); await a.abrir(); h.caida = 'offline'; a.poner('tareas/a', { t: 'x' }); await a.subir(); h.caida = null;
  const b = movil(h, { caja, reloj: { t: 9000 }, esperar: (f) => pend.push(f) }).a; await b.abrir(); await b.refrescar(); assert.equal(pend.length, 1, 'se programa la subida sin tocar nada'); pend.pop()(); await b.refrescar(); assert.ok(h.docs['tareas/a']);
});

for (const nueva of [false, true]) test('dos aparatos que cambian lo mismo sin conexión: el segundo en volver no pisa al primero (servidor ' + (nueva ? 'nuevo' : 'de siempre') + ')', async () => {
  const h = hoja({ nueva }); h.docs['tareas/t'] = { data: { t: 'Leer', para: null }, at: 5 }; const reloj = { t: 1000 }, a = movil(h, { reloj }).a, b = movil(h, { reloj }).a; for (const x of [a, b]) { await x.abrir(); await x.refrescar(); }
  h.caida = 'offline'; a.poner('tareas/t', { t: 'Leer', para: null, hecha: 7 }); b.poner('tareas/t', { t: 'Leer el tema 5', para: null }); await a.subir(); await b.subir(); h.caida = null; await a.subir(); await b.subir();
  assert.deepEqual(h.docs['tareas/t'].data, { t: 'Leer el tema 5', para: null, hecha: 7 }); assert.equal(b.pendientes(), 0);
});

test('con el servidor nuevo, si otro aparato ha escrito entre medias se mezcla en vez de pisar', async () => {
  const h = hoja({ nueva: true }); h.docs['settings/main'] = { data: { rest: 90 }, at: 5 }; const reloj = { t: 1000 }, a = movil(h, { reloj }).a, b = movil(h, { reloj }).a; for (const x of [a, b]) { await x.abrir(); await x.refrescar(); }
  a.poner('settings/main', { rest: 120 }); await a.subir(); b.poner('settings/main', { rest: 90, level: 2 }); await b.subir(); await b.refrescar(); await b.subir(); assert.deepEqual(h.docs['settings/main'].data, { rest: 120, level: 2 }); assert.equal(b.pendientes(), 0);
});

test('dos pestañas abiertas no se borran la cola una a otra', async () => {
  const h = hoja(); const { a } = movil(h); await a.abrir(); a.poner('tareas/a', { t: 'x' });
  a.deOtraPestana([{ id: 'z', op: 'set', path: 'tareas/z', data: { t: 'z' }, at: 5 }]); await a.subir();
  assert.ok(h.docs['tareas/a'] && h.docs['tareas/z']);
});

test('al estrenar la versión nueva se rescata lo que solo estaba en la copia antigua', async () => {
  const h = hoja(); h.docs = { 'sessions/s1': { data: { startedAt: 1 }, at: 1 }, 'state/deleted': { data: { ids: ['s3'] }, at: 1 } };
  const { a } = movil(h); await a.abrir(); await a.refrescar();
  const viejo = { sessions: { s1: { startedAt: 1 }, s2: { startedAt: 2 }, s3: { startedAt: 3 } }, weights: { w9: { kg: 70, at: 1 }, f202612011000: { kg: 71, at: 1 } }, batido: { '2026-12-01': 5 }, current: { id: 's7', exercises: [] }, curSavedAt: 50 };
  assert.deepEqual(rescatar(viejo, a).map((x) => x[0]), ['sessions/s2', 'weights/w9', 'batido/2026-12-01', 'state/current']);
  assert.deepEqual(rescatar(null, a), []);
});
