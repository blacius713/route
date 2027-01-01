// Los avisos con la app cerrada: a qué hora llama el servidor, a quién, y que la firma sea buena de verdad.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { nube, cargar, deBase } from './nube.mjs';
import { clave, sumarDias } from '../../js/nucleo/util.js';

const codigo = readFileSync(new URL('../../servidor/Code.gs', import.meta.url), 'utf8'), dia = (n) => sumarDias(clave(), n);
const monta = (o = {}) => { const n = nube({ hojas: { RouteDB: { datos: deBase({}) } }, ...o }); return { ...cargar(codigo, n), n }; };
const ID = 'a'.repeat(32), E = 'https://fcm.googleapis.com/fcm/send/abc:123', WEB = 'https://ejemplo.github.io/route/';
const s = () => Math.round(Date.now() / 1000), apunta = (x, h, mas = {}) => x.pedir({ action: 'avisos', d: { id: ID, e: E, w: WEB, ...mas.d }, h, ...mas }), lista = (x) => JSON.parse(x.n.prop.AVISOS || '[]');
const b64 = (t) => Buffer.from(t, 'base64url');
/** La clave pública, en el formato que entiende Node: así la firma la comprueba alguien que no es quien la hizo. */
const publica = (k) => { const b = b64(k); assert.equal(b.length, 65); assert.equal(b[0], 4); return createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b.subarray(1, 33).toString('base64url'), y: b.subarray(33).toString('base64url') } }); };

test('firma: da lo mismo que los ejemplos de la norma (RFC 6979, P-256 con SHA-256)', () => {
  const x = monta(), d = BigInt('0xC9AFA9D845BA75166B5C215767B1D6934E50C3DB36E89B127B8A622B120F6721'), f = (t) => b64(x.llamar('firmar_', t, d)).toString('hex').toUpperCase();
  assert.equal(f('sample'), 'EFD48B2AACB6A8FD1140DD9CD45E81D69D2C877B56AAF991C34D0EA84EAF3716F7CB1C942D657C41D436C7A1B6E29F65F3E900DBB9AFF4064DC4AB2F843ACDA8');
  assert.equal(f('test'), 'F1ABB023518351CD71D881567B1EA663ED3EFCF6C5132B354F28D3B0B7D38367019F4113742A2B14BD25926B49C649155F267E60D3814B4C0CC84250E46F0083');
  const p = [...x.llamar('curva_').por(d)]; assert.deepEqual(p.map((v) => v.toString(16).toUpperCase()), ['60FED4BA255A9D31C961EB74C6356D68C049B8923B61FA6CE669622E60F29FB6', '7903FE1008B8BC99A41AE9E95628BC64F2F1B20C2D7E9F5177A3C294D4462299']);
});

test('firma: la clave se crea una vez, y lo que firma lo da por bueno otro', () => {
  const x = monta(), k = x.pedir({ action: 'avisos' }).clave; assert.equal(x.pedir({ action: 'avisos' }).clave, k); const pub = publica(k); assert.equal(Object.keys(x.pedir({ action: 'avisos' })).includes('d'), false);
  for (let i = 0; i < 4; i++) { const t = 'mensaje ' + i, d = BigInt('0x' + x.n.prop.AV_CLAVE.split(' ')[0]); assert.ok(verify('sha256', Buffer.from(t), { key: pub, dsaEncoding: 'ieee-p1363' }, b64(x.llamar('firmar_', t, d)))); }
  const otra = monta().pedir({ action: 'avisos' }).clave; assert.notEqual(otra, k);
});

test('avisos: llama a su hora, una vez, con una firma válida y sin contar nada', () => {
  const x = monta(), h = s() + 130; assert.equal(apunta(x, [h + 7200, h], { mira: 1 }).ok, true); assert.deepEqual(lista(x)[0].h, [h, h + 7200]); assert.deepEqual(x.n.disparadores.map((t) => [t.getHandlerFunction(), t.m]), [['despertar', 5]]);
  x.llamar('despertar'); assert.equal(x.n.llamadas.length, 1); const l = x.n.llamadas[0]; assert.equal(l.url, E); assert.ok(Math.abs(l.en - h * 1000) < 2500, 'a la hora en punto'); assert.equal(l.payload, ''); assert.equal(l.headers.Urgency, 'high'); assert.equal(l.method, 'post');
  const [, t, k] = /^vapid t=([\w-]+\.[\w-]+\.[\w-]+), k=([\w-]+)$/.exec(l.headers.Authorization), [a, b, f] = t.split('.'), c = JSON.parse(b64(b)); assert.deepEqual(JSON.parse(b64(a)), { typ: 'JWT', alg: 'ES256' }); assert.deepEqual([c.aud, c.sub], ['https://fcm.googleapis.com', WEB]); assert.ok(c.exp > s() && c.exp < s() + 86400);
  assert.ok(verify('sha256', Buffer.from(a + '.' + b), { key: publica(k), dsaEncoding: 'ieee-p1363' }, b64(f))); x.llamar('despertar'); assert.equal(x.n.llamadas.length, 1, 'la otra es dentro de dos horas'); assert.equal(x.n.cerrojo, 0);
  apunta(x, [h + 7200], { mira: 1 }); assert.equal(x.n.disparadores.length, 1, 'el despertador es uno solo');
});

test('avisos: lo que falta poco lo espera la propia petición, aunque sea más de lo que Google deja dormir de una vez', () => {
  const x = monta(), h = s() + 320; apunta(x, [h]); x.pedir({ action: 'avisa' }); assert.equal(x.n.llamadas.length, 1); assert.ok(Math.abs(x.n.llamadas[0].en - h * 1000) < 2500);
  apunta(x, [s() + Math.round(x.n.adelanto / 1000) + 900]); x.pedir({ action: 'avisa' }); assert.equal(x.n.llamadas.length, 1, 'lo de dentro de un cuarto de hora, para el despertador');
});

test('avisos: si mientras espera cambias de idea, no llama', () => {
  const x = monta(), h = s() + 200; apunta(x, [h]); x.n.alDormir = () => { x.n.alDormir = null; apunta(x, []); }; x.llamar('despertar'); assert.equal(x.n.llamadas.length, 0);
  apunta(x, [h + 30]); x.n.alDormir = () => { x.n.alDormir = null; x.llamar('despertar'); }; x.llamar('despertar'); assert.equal(x.n.llamadas.length, 1, 'dos a la vez: una sola llamada');
});

test('avisos: una dirección que ya no existe se olvida; un fallo pasajero se reintenta', () => {
  const x = monta(), dos = { id: 'b'.repeat(32), e: E + 'otro', w: WEB }; apunta(x, [s() + 5], { mira: 1 }); x.pedir({ action: 'avisos', d: dos, h: [s() + 5] }); x.n.contesta = (r) => (r.url === E ? 410 : 201); x.llamar('despertar'); assert.deepEqual(lista(x).map((m) => m.id), [dos.id]);
  const y = monta(); apunta(y, [s() + 5]); let n = 0; y.n.contesta = () => (n++ ? 201 : 503); y.llamar('despertar'); assert.equal(y.n.llamadas.length, 2); assert.equal(lista(y).length, 1); const z = monta(); apunta(z, [s() + 5]); z.n.contesta = () => new Error('sin red'); z.llamar('despertar'); assert.equal(z.n.llamadas.length, 2); assert.equal(z.n.cerrojo, 0);
});

test('avisos: solo acepta direcciones de los servicios de los navegadores', () => {
  const x = monta(); for (const e of ['https://ejemplo.com/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.ejemplo.com/x', '']) assert.equal(x.pedir({ action: 'avisos', d: { id: ID, e, w: WEB }, h: [] }).error, 'direccion', e); assert.equal(x.n.prop.AVISOS, undefined);
  for (const e of ['https://fcm.googleapis.com/a', 'https://updates.push.services.mozilla.com/a', 'https://wns2-par02p.notify.windows.com/a', 'https://web.push.apple.com/a']) assert.equal(x.pedir({ action: 'avisos', d: { id: ID, e, w: WEB }, h: [] }).ok, true, e); assert.equal(lista(x).length, 1, 'el mismo móvil no se repite');
  for (let i = 0; i < 9; i++) x.pedir({ action: 'avisos', d: { id: String(i).repeat(32), e: E + i, w: WEB }, h: Array.from({ length: 90 }, (_, j) => s() + 9000 + j * 60) }); assert.equal(lista(x).length, 5); assert.equal(lista(x)[0].h.length, 60);
});

test('avisos: «para luego» se pide sin la clave, y no sirve para nada más', () => {
  const x = monta(), h = s() + 600, sin = (c) => x.pedir({ token: undefined, ...c }); apunta(x, [h + 60]); assert.deepEqual(sin({ action: 'luego', d: ID, t: h }), { ok: true }); assert.deepEqual(lista(x)[0].h, [h, h + 60]);
  for (const c of [{ d: 'c'.repeat(32), t: h }, { t: h }, { d: ID, t: s() - 5 }, { d: ID, t: s() + 9e6 }, { d: ID }]) assert.deepEqual(sin({ action: 'luego', ...c }), { ok: false }); assert.equal(sin({ action: 'avisos' }).error, 'token'); assert.equal(sin({ action: 'avisa' }).error, 'token');
  assert.deepEqual(sin({ action: 'luego', d: ID, t: s() + 90 }), { ok: true }); assert.equal(x.n.llamadas.length, 1, 'si es para ya mismo, espera y llama');
});

test('avisos: con Route avisando, las copias de Google se callan, menos los exámenes; al quitarlos, vuelven', () => {
  const T = Date.now(), pon = (id, data, at = T) => ({ op: 'set', path: 'agenda/' + id, data, at }), x = monta({ calendarios: [] }), av = (t) => x.n.cal[0].eventos.find((e) => e.o.titulo === t).o.avisos;
  x.pedir({ action: 'batch', ops: [pon('a', { titulo: 'Parcial', tipo: 'examen', fecha: dia(5), hora: '09:00' }), pon('b', { titulo: 'Reunión', tipo: 'reunion', fecha: dia(5), hora: '12:00' }), pon('c', { titulo: 'Clase', tipo: 'estudio', fecha: dia(1), hora: '09:00', fin: '10:00', rep: { dias: [1, 3], cada: 1 } }), pon('d', { titulo: 'A mi manera', tipo: 'otro', fecha: dia(3), hora: '20:00', av: ['60', 'v', '0'] })] });
  assert.deepEqual([av('Parcial'), av('Reunión'), av('Clase'), av('A mi manera')], [[780, 120], [30], [10], [60, 1440, 5]]); apunta(x, [], { mira: 1 }); x.llamar('despertar'); assert.deepEqual([av('Parcial'), av('Reunión'), av('Clase'), av('A mi manera')], [[780, 120], [], [], []]);
  x.pedir({ action: 'batch', ops: [pon('e', { titulo: 'Nueva', tipo: 'reunion', fecha: dia(5), hora: '17:00' })] }); assert.deepEqual(av('Nueva'), []); apunta(x, [], { quita: 1 }); assert.deepEqual([av('Reunión'), av('Nueva'), av('Clase')], [[30], [30], [10]]); assert.equal(x.n.disparadores.length, 0); assert.equal(lista(x).length, 0);
});

test('avisos: esperar tiene un tope al día, para no gastar lo que Google da a los demás scripts', () => {
  const x = monta(); let t = 0; const ya = () => s() + Math.round(x.n.adelanto / 1000); for (let i = 0; i < 12; i++) { apunta(x, [ya() + 290]); x.llamar('despertar'); t = x.n.llamadas.length; if (!lista(x)[0].h.length) continue; break; }
  assert.ok(t >= 7 && t <= 9, 'ha llamado ' + t + ' veces y luego deja de esperar'); const [, g] = x.n.prop.AV_GASTO.split(' '); assert.ok(+g >= 2400 && +g < 2800); x.n.adelanto += 400000; x.llamar('despertar'); assert.equal(x.n.llamadas.length, t + 1, 'aunque no espere, lo vencido sale'); assert.ok(x.n.llamadas.every((l) => l.headers));
});
