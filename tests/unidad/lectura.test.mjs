// Leer: el objetivo de la semana, los libros y lo que apuntas.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../../js/logica/lectura.js';
import * as D from '../../js/datos.js';
import { vida } from '../../js/logica/planta.js';
import { previsto, instruccionesCharla } from '../../js/logica/rumbo.js';
import { COLUMNAS, PESTANA } from '../../js/logica/bandeja.js';
import { fusionar, fusionable } from '../../js/nucleo/fusion.js';
import { clave, sumarDias, aMs, diaTxt } from '../../js/nucleo/util.js';

const HOY = '2027-01-07', d = (n) => sumarDias(HOY, n), en = (k, h = '21:00') => aMs(k, h); // jueves; la semana empieza el 4
function hoja(docs = {}) {
  const m = new Map(Object.entries(docs)); let v = 0; D.usarAlmacen({ m, estado: { leido: 1 }, get version() { return v; }, leer: (k) => m.get(k), rutas: () => [...m.keys()], lista: (p) => [...m].filter(([k]) => k.startsWith(p)).map(([k, x]) => [k.slice(p.length), x]), poner: (k, x) => { m.set(k, x); v++; return true; }, borrar: (k) => { m.delete(k); v++; return true; } }); return m;
}

test('leer: la semana va de lunes a domingo y un rato cualquiera ya cuenta como día', () => {
  const l = [{ ini: en('2027-01-03'), min: 30, pag: 10 }, { ini: en('2027-01-04'), min: 65, pag: 12 }, { ini: en('2027-01-04', '23:00'), min: 10 }, { ini: en('2027-01-06') }, { ini: en('2027-01-08'), min: 99, pag: 99 }], va = (o) => L.vaLectura(o, l, HOY), v = va({ que: 'dias', n: 4 });
  assert.deepEqual([v.dias, v.min, v.pag, v.hechos, v.de, v.cumplido, v.hoy], [2, 75, 12, 2, 4, false, false]); assert.deepEqual(v.semana.map((x) => +x.si), [1, 0, 1, 0, 0, 0, 0]); assert.deepEqual(v.semana.filter((x) => x.hoy).map((x) => x.k), [HOY]);
  assert.deepEqual([{ que: 'dias', n: 4 }, { que: 'min', n: 120 }, { que: 'pag', n: 70 }, null].map((o) => L.vaTxt(va(o))), ['2 de 4 días', '1 h 15 min de 2 h', '12 de 70 páginas', '2 días esta semana']); assert.equal(L.vaTxt(L.vaLectura(null, [], HOY)), 'Nada esta semana');
  assert.ok(va({ que: 'dias', n: 2 }).cumplido && va({ que: 'pag', n: 12 }).cumplido && !va({ que: 'min', n: 76 }).cumplido && !va(null).cumplido); assert.equal(L.objetivoTxt({ que: 'min', n: 150 }), '2 h 30 min por semana'); assert.equal(L.objetivoTxt({ que: 'dias', n: 1 }), '1 día por semana');
});

test('leer: un foco puesto en «Lectura» cuenta igual que apuntarlo a mano; los demás, no', () => {
  const l = L.ratos([['2027-01', { items: [{ id: 'a', ini: en(d(-1)) }] }], ['2026-12', {}]], [[HOY, { items: [{ ini: en(HOY), min: 25, rama: L.LEER }, { ini: en(HOY), min: 25, rama: 'tesis' }] }]]); assert.equal(l.length, 2); assert.deepEqual([L.vaLectura(null, l, HOY).dias, L.vaLectura(null, l, HOY).min], [2, 25]);
});

test('leer: el título y el autor, escritos de cualquier manera', () => {
  const i = (t) => { const b = L.leerLibro(t); return [b.t, b.autor]; };
  assert.deepEqual(i('Cuaderno de mareas / Inés Olmo'), ['Cuaderno de mareas', 'Inés Olmo']); assert.deepEqual(i('«Cuaderno de mareas» — Inés Olmo.'), ['Cuaderno de mareas', 'Inés Olmo']); assert.deepEqual(i(' Cuaderno de mareas/ Inés Olmo'), ['Cuaderno de mareas', 'Inés Olmo']); assert.deepEqual(i('24/7'), ['24/7', undefined], 'una barra dentro del título no lo parte'); assert.deepEqual(i('  '), ['', undefined]);
});

test('leer: cuándo lo acabarías, solo si hay de dónde sacarlo', () => {
  const b = { id: 'x', pag: 100, de: 200 }, r = (n, pag, libro = 'x') => ({ ini: en(d(n)), pag, libro }), l = [r(-9, 10), r(-5, 10), r(-1, 10), r(-40, 500), r(-2, 90, 'otro')];
  assert.equal(L.acabaras(b, l, HOY), diaTxt(d(34), HOY)); assert.equal(L.acabaras(b, l.slice(1), HOY), '', 'dos ratos no bastan'); assert.equal(L.acabaras(b, [r(-2, 9), r(-1, 9), r(0, 9)], HOY), '', 'ni tres días'); assert.equal(L.acabaras({ ...b, de: 0 }, l, HOY), ''); assert.equal(L.acabaras({ ...b, pag: 200 }, l, HOY), ''); assert.equal(L.acabaras({ ...b, de: 9000 }, l, HOY), '', 'dentro de años no dice nada');
});

test('leer: lo que se le cuenta a un chat de Mente', () => {
  const t = L.lecturaTxt({ libro: { t: 'Cuaderno de mareas', autor: 'Inés Olmo', pag: 30, de: 248 }, objetivo: { que: 'dias', n: 4 }, va: L.vaLectura({ que: 'dias', n: 4 }, [{ ini: en(HOY) }], HOY), luego: [{ t: 'Los nombres del norte' }] });
  assert.equal(t, 'Leyendo «Cuaderno de mareas», de Inés Olmo. Página 30 de 248.\nMi objetivo de lectura: 4 días por semana. Esta semana llevo 1 de 4 días.\nPor leer: «Los nombres del norte».'); assert.equal(L.lecturaTxt({}), '');
});

test('leer: la página por la que vas suma a lo de hoy, corregir resta y deshacer lo deja como estaba', () => {
  const hoy = clave(), mes = 'lectura/' + hoy.slice(0, 7), m = hoja(), pag = () => ((m.get(mes) || {}).items || []).map((x) => x.pag); assert.equal(D.lee(), false);
  const { id, ya } = D.crearLibro({ t: 'Cuaderno de mareas' }); assert.equal(ya, false); assert.deepEqual(D.crearLibro({ t: 'cuaderno de  Mareas' }).ya, D.crearLibro({ t: 'CUADERNO DE MAREAS' }).ya); assert.ok(D.lee()); assert.equal(D.leyendo(), null, 'apuntarlo no es empezarlo');
  assert.equal(D.ponerPagina(id, 30).van, 30); assert.deepEqual([pag(), D.leyendo().pag], [[30], 30]); const b = D.ponerPagina(id, 50); assert.deepEqual([b.van, pag()], [20, [50]]); assert.deepEqual([D.ponerPagina(id, 45).van, pag()], [-5, [45]], 'hacia atrás, se corrige'); D.ponerPagina(id, 50); b.deshaz(); assert.deepEqual([pag(), D.libro(id).pag], [[30], 30]);
  const c = D.ponerPagina(id, 200, { cuenta: false }); assert.deepEqual([c.van, pag(), D.libro(id).pag], [0, [30], 200], 'solo era por dónde ibas'); c.deshaz(); assert.equal(D.libro(id).pag, 30); assert.equal(D.ponerPagina('no está', 3).van, 0);
  const sin = D.apuntarLectura({ min: 20 }); assert.equal(D.ratosLeer().length, 2); assert.equal(D.ratosLeer()[1].libro, id, 'va con el libro que llevas'); sin(); assert.equal(D.ratosLeer().length, 1); assert.deepEqual([D.lectura().dias, D.lectura().que], [1, '']);
});

test('leer: empezar, acabar, borrar y el objetivo se pueden deshacer', () => {
  const m = hoja({ 'libros/all': { lista: [{ id: 'a', t: 'Uno', empezado: 5 }, { id: 'b', t: 'Dos', empezado: 9 }, { id: 'c', t: 'Tres' }], objetivo: { que: 'dias', n: 4 } } }); assert.equal(D.leyendo().id, 'b', 'el último que empezaste');
  const v = D.cambiarLibro('b', (x) => { x.acabado = 10; }); assert.equal(D.leyendo().id, 'a'); v(); assert.deepEqual([D.leyendo().id, 'acabado' in D.libro('b')], ['b', false]); const w = D.borrarLibro('c'); assert.equal(D.libro('c'), null); w(); assert.equal(D.libro('c').t, 'Tres');
  const o = D.ponerObjetivoLectura(null); assert.equal(D.objetivoLectura(), null); o(); assert.deepEqual(m.get('libros/all').objetivo, { que: 'dias', n: 4 }); assert.equal(D.nombreRama(L.LEER), 'Lectura'); assert.equal(D.rama(L.LEER), null, 'no es un frente');
});

test('leer: dos aparatos no se pisan los libros ni los ratos', () => {
  assert.ok(fusionable('libros/all') && fusionable('lectura/2027-01')); const b = { lista: [{ id: 'a', t: 'Uno', pag: 10 }], objetivo: { que: 'dias', n: 4 } };
  assert.deepEqual(fusionar('libros/all', b, { ...b, lista: [{ id: 'a', t: 'Uno', pag: 30 }] }, { lista: [{ id: 'a', t: 'Uno', pag: 10, autor: 'Ana' }, { id: 'b', t: 'Dos' }], objetivo: { que: 'dias', n: 5 } }), { lista: [{ id: 'a', t: 'Uno', pag: 30, autor: 'Ana' }, { id: 'b', t: 'Dos' }], objetivo: { que: 'dias', n: 5 } });
  assert.deepEqual(fusionar('lectura/2027-01', { items: [{ id: 'a' }] }, { items: [{ id: 'a' }, { id: 'b' }] }, { items: [{ id: 'a' }, { id: 'c' }] }).items.map((x) => x.id), ['a', 'b', 'c']);
});

test('leer: se ve en la planta y en la charla de la semana', () => {
  const nada = { foco: [], tareas: [], entrenos: new Set(), medita: [], dudas: [] }, v = vida({ ...nada, leido: new Set([HOY]) }, HOY).raices, w = vida(nada, HOY).raices; assert.ok(v.some((x) => x > 0) && !w.some((x) => x > 0));
  const obj = { que: 'pag', n: 70 }, l = previsto({ lectura: { obj, items: [{ ini: en(d(-1)), pag: 50 }, { ini: en(d(-2)), pag: 90 }] } }, HOY, en(HOY)).find((x) => /Páginas/.test(x.txt)); assert.deepEqual([l.hecho, l.de], [70, 70], 'de más no cuenta'); assert.ok(!previsto({ lectura: { obj: null, items: [] } }, HOY, en(HOY)).length);
  assert.ok(instruccionesCharla('ID', COLUMNAS, PESTANA).includes('lectura:'));
});
