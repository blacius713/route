// Tus chats de Claude: los enlaces, los de Mente y lo que mandan a la hoja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { enlaceClaude, enlaceCodigo } from '../../js/logica/chats.js';
import * as B from '../../js/logica/bandeja.js';
import * as D from '../../js/datos.js';

test('chats: solo valen direcciones de claude.ai, sin lo que venga pegado detrás', () => {
  assert.equal(enlaceClaude('Mira esto: https://claude.ai/chat/abc-123).'), 'https://claude.ai/chat/abc-123'); assert.equal(enlaceClaude('https://claude.ai/project/p1'), 'https://claude.ai/project/p1'); for (const x of ['https://claude.ai/share/abc', 'https://ejemplo.es/claude.ai/chat/abc', 'http://claude.ai/chat/abc', 'https://claude.ai/code/s1', 'javascript:alert(1)', '', null]) assert.equal(enlaceClaude(x), '', String(x));
  assert.equal(enlaceCodigo('https://claude.ai/code/session_1?x=2'), 'https://claude.ai/code/session_1?x=2'); assert.equal(enlaceCodigo('https://claude.ai/chat/abc'), 'https://claude.ai/chat/abc'); assert.equal(enlaceCodigo('https://claude.ai/code'), '', 'la lista no es una conversación');
});

test('chats: los de Mente no salen entre los frentes, y repetir un nombre no crea otro', () => {
  const m = new Map([['ramas/all', { lista: [{ id: 'f', nombre: 'Tesis', creada: 1 }] }]]); let v = 0; D.usarAlmacen({ estado: { leido: 1 }, get version() { return v; }, leer: (k) => m.get(k), rutas: () => [...m.keys()], lista: (p) => [...m].filter(([k]) => k.startsWith(p)).map(([k, x]) => [k.slice(p.length), x]), poner: (k, x) => { m.set(k, x); v++; return true; }, borrar: (k) => { m.delete(k); v++; return true; } });
  const id = D.crearChat({ nombre: 'Observación', parte: 'raices', chat: 'https://claude.ai/chat/a' }); assert.deepEqual([D.chatsMente().map((r) => r.id), D.frentes().map((r) => r.id)], [[id], ['f']]); assert.equal(D.rama(id).chat, 'https://claude.ai/chat/a');
  assert.equal(D.crearChat({ nombre: 'observacion', parte: 'raices', chat: 'https://claude.ai/chat/b' }), id); assert.deepEqual([D.chatsMente().length, D.rama(id).chat], [1, 'https://claude.ai/chat/b']);
});

test('chats: un reto es una tarea con su nombre, y una lectura va a Mente', () => {
  const l = B.leerBandeja([B.COLUMNAS, ['2027-01-07', 'Observación', 'Reto', 'Fijarme en las manos', '2027-01-08', '', ''], ['2027-01-07', 'Observación', 'libro', 'Manual / Ana', '', '', '']], [{ id: 'o', nombre: 'Observación' }]);
  assert.deepEqual(l.map((a) => [a.tipo, a.clase, a.rama, a.para]), [['tarea', 'reto', 'o', '2027-01-08'], ['lectura', 'libro', 'o', null]]); assert.deepEqual(l.map(B.deRaices), [false, true], 'el reto va a Mente porque su chat es de Mente, y eso lo sabe quien conoce los chats');
  const de = (o) => B.mensajeParaChat('Observación', 'ID', o); assert.ok(de({ mente: true }).includes('reto, tarea, lectura') && !de().includes('reto') && de().includes('(ID)') && de().includes('dudas/… no las abras')); assert.ok(B.resumenParaChat({ nombre: 'Observación', lectura: 'Leyendo «Uno».' }).includes('Leyendo «Uno».'));
});
