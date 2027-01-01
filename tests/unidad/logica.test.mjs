// Fechas, captura rápida, calendario, foco, dudas, bandeja, prácticas y cuentas de los entrenos.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../../js/nucleo/util.js';
import { fechaHora, interpretar } from '../../js/logica/captura.js';
import * as A from '../../js/logica/agenda.js';
import * as F from '../../js/logica/foco.js';
import * as D from '../../js/logica/dudas.js';
import * as B from '../../js/logica/bandeja.js';
import * as P from '../../js/logica/practicas.js';
import * as E from '../../js/logica/entreno.js';
import { vida } from '../../js/logica/planta.js';
import { contextoSesion, contextoPregunta, mensajes, pulsoHasta } from '../../js/logica/contexto.js';

const HOY = '2027-01-07'; // jueves
const ms = (k, h) => U.aMs(k, h);

test('fechas y números en español', () => {
  assert.equal(U.num(102.5), '102,5'); assert.equal(U.num(6000, 0), '6000'); assert.equal(U.num(12345, 0), '12.345'); assert.equal(U.num(null), '–'); assert.equal(U.num(-0.4), '−0,4');
  assert.equal(U.sumarDias('2026-12-31', 1), '2027-01-01'); assert.equal(U.diasEntre('2026-12-31', '2027-01-07'), 7); assert.equal(U.lunesDe(HOY), '2027-01-04');
  assert.equal(U.sumarDias('2027-03-27', 1), '2027-03-28'); assert.equal(U.sumarDias('2027-03-28', 1), '2027-03-29'); // cambio de hora
  assert.equal(U.diaTxt('2027-01-08', HOY), 'mañana'); assert.equal(U.diaTxt('2027-01-11', HOY), 'el lunes 11'); assert.equal(U.diaTxt('2027-02-15', HOY), 'el 15 feb');
  assert.equal(U.reloj(1499001), '25:00'); assert.equal(U.reloj(3900000), '1:05:00'); assert.equal(U.durTxt(83 * 60000), '1 h 23 min'); assert.equal(U.durTxt(120 * 60000), '2 h');
  assert.equal(U.plano('  Estadística  Aplicada '), 'estadistica aplicada'); assert.equal(U.aNum('102,5'), 102.5); assert.equal(U.aNum(''), null);
});

test('captura: fechas y horas como se escriben de verdad', () => {
  const c = [
    ['repasar tema 3 mañana', '2027-01-08', null, null, 'repasar tema 3'],
    ['Examen de estadística el 15 de enero a las 9', '2027-01-15', '09:00', null, 'Examen de estadística'],
    ['reunión el martes a las 5', '2027-01-12', '17:00', null, 'reunión'],
    ['biblioteca hoy de 16 a 18:30', HOY, '16:00', '18:30', 'biblioteca'],
    ['clase viernes 9:00-11:00', '2027-01-08', '09:00', '11:00', 'clase'],
    ['llamar pasado mañana a las 11 y media', '2027-01-09', '11:30', null, 'llamar'],
    ['entregar trabajo 3/2', '2027-02-03', null, null, 'entregar trabajo'],
    ['cumple 20 de diciembre', '2027-12-20', null, null, 'cumple'],
    ['cena el sábado a las 9 de la noche', '2027-01-09', '21:00', null, 'cena'],
    ['quedar el jueves', '2027-01-14', null, null, 'quedar'],
    ['comprar 2 a 3 kilos de arroz', null, null, null, 'comprar 2 a 3 kilos de arroz'],
    ['leer capítulo 12', null, null, null, 'leer capítulo 12'],
    ['mañana por la mañana gimnasio', '2027-01-08', null, null, null],
    ['31/2 no existe', null, null, null, null],
  ];
  for (const [t, f, h, fin, limpio] of c) { const r = fechaHora(t, HOY); assert.equal(r.fecha, f, t + ' → fecha'); assert.equal(r.hora, h, t + ' → hora'); assert.equal(r.fin, fin, t + ' → fin'); if (limpio !== null) assert.equal(r.limpio, limpio, t); }
});

test('captura: una hora sin día es hoy, o mañana si ya ha pasado', () => {
  const i = (t, min) => { const r = interpretar(t, { hoy: HOY, min }); return [r.destino, r.fecha, r.hora, r.supuesta]; }; assert.deepEqual(i('gimnasio a las 18:00', 600), ['agenda', HOY, '18:00', true]); assert.deepEqual(i('llamar al banco a las 10', 22 * 60), ['agenda', U.sumarDias(HOY, 1), '10:00', true]); assert.deepEqual(i('reunión a las 17:00', 17 * 60 + 10), ['agenda', HOY, '17:00', true]); assert.equal(i('gimnasio el viernes a las 18:00', 600)[3], false);
});

test('captura: propone tarea, duda o calendario', () => {
  const ramas = [{ id: 'r1', nombre: 'Estadística' }, { id: 'r2', nombre: 'Club' }]; const i = (t) => interpretar(t, { hoy: HOY, ramas });
  assert.deepEqual([i('repasar tema 3 de estadistica mañana').destino, i('repasar tema 3 de estadistica mañana').rama], ['tarea', 'r1']);
  assert.equal(i('¿y si no me cogen en ninguna?').destino, 'duda'); assert.equal(i('me preocupa el examen del lunes').destino, 'duda'); assert.equal(i('no se que hacer con el verano').destino, 'duda');
  assert.deepEqual([i('examen estadistica 20 enero').destino, i('examen estadistica 20 enero').tipo], ['agenda', 'examen']); assert.equal(i('reunión club viernes 18:00').rama, 'r2');
  assert.equal(i('dentista a las 17:30').fecha, HOY); assert.equal(i('comprar proteína').destino, 'tarea');
});

test('calendario: repeticiones, excepciones y varios días', () => {
  const ag = [
    ['a', { titulo: 'Clase', tipo: 'estudio', fecha: '2027-01-05', hora: '09:00', fin: '11:00', rep: { dias: [2, 4], hasta: '2027-01-28' }, menos: ['2027-01-14'] }],
    ['b', { titulo: 'Examen', tipo: 'examen', fecha: '2027-01-20', hora: '09:00' }], ['c', { titulo: 'Viaje', tipo: 'otro', fecha: '2027-01-08', hasta: '2027-01-10' }],
    ['d', { titulo: 'Guardia', tipo: 'otro', fecha: '2027-01-07', hora: '23:00', fin: '01:00' }], ['e', { titulo: 'Alterna', tipo: 'reunion', fecha: '2027-01-04', hora: '10:00', rep: { dias: [1], cada: 2 } }],
  ];
  const o = A.ocurrencias(ag, '2027-01-04', '2027-01-31'), de = (id) => o.filter((x) => x.id === id).map((x) => x.dia.slice(8));
  assert.deepEqual(de('a'), ['05', '07', '12', '19', '21', '26', '28']); assert.deepEqual(de('c'), ['08', '09', '10']); assert.deepEqual(de('e'), ['04', '18']);
  const d = o.find((x) => x.id === 'd'); assert.equal(d.fin - d.ini, 2 * 3600000); assert.equal(o.find((x) => x.id === 'b').horaFin, '10:00');
  assert.deepEqual(A.examenes(A.juntar({ agenda: ag }, HOY, '2027-02-10'), HOY).map((x) => x.faltan), [13]);
  // tras el cambio de hora de marzo, las 9 siguen siendo las 9
  const m = A.ocurrencias([['x', { titulo: 'Clase', tipo: 'estudio', fecha: '2027-03-25', hora: '09:00', fin: '10:00', rep: { dias: [4] } }]], '2027-03-25', '2027-04-02'); assert.deepEqual(m.map((x) => U.hhmm(x.ini)), ['09:00', '09:00']);
});

test('calendario: el entreno planificado se marca hecho y no sale dos veces', () => {
  const ses = [{ id: 's1', type: 'push', startedAt: ms(HOY, '18:10'), endedAt: ms(HOY, '19:30') }], ag = [['p', { titulo: 'Push', tipo: 'entreno', fecha: HOY, hora: '18:00' }]];
  const l = A.juntar({ agenda: ag, sesiones: ses }, HOY, HOY); assert.equal(l.length, 1); assert.ok(l[0].hecho); assert.equal(l[0].hora, '18:10');
  assert.equal(A.juntar({ agenda: [], sesiones: ses }, HOY, HOY).length, 1);
  const g = A.juntar({ google: [{ id: 'g', titulo: 'Entrevista', ini: ms(HOY, '12:00'), fin: ms(HOY, '13:00') }, { id: 'r', route: true, titulo: 'copia', ini: ms(HOY, '12:00'), fin: ms(HOY, '13:00') }] }, HOY, HOY); assert.deepEqual(g.map((x) => [x.titulo, x.tipo, x.hora]), [['Entrevista', 'reunion', '12:00']]);
  assert.equal(A.proximo(g, ms(HOY, '10:00')).titulo, 'Entrevista'); assert.equal(A.enCurso(g, ms(HOY, '12:30')).titulo, 'Entrevista'); assert.equal(A.proximo(g, ms(HOY, '14:00')), null);
});

test('calendario: enlace a Google Calendar', () => {
  const u = new URL(A.enlaceGoogle({ titulo: 'Repaso & tests', fecha: HOY, hora: '16:00', fin: '18:00', rep: { dias: [1, 4], hasta: '2027-02-01' } })); assert.equal(u.searchParams.get('text'), 'Repaso & tests'); assert.equal(u.searchParams.get('dates'), '20270107T160000/20270107T180000'); assert.equal(u.searchParams.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270201T235959Z');
  assert.equal(new URL(A.enlaceGoogle({ titulo: 'x', fecha: '2027-01-31' })).searchParams.get('dates'), '20270131/20270201');
});

const CFG = { trabajo: 25, corto: 5, largo: 15, ciclos: 4 };
test('foco: pausas, final con la app cerrada y turno de descansos', () => {
  let t = F.empezar(CFG, { rama: 'r1' }, 0); assert.equal(F.queda(t, 60000), 24 * 60000);
  t = F.pausar(t, 10 * 60000); assert.equal(F.queda(t, 99 * 60000), 15 * 60000); t = F.seguir(t, 20 * 60000); assert.equal(t.fin, 35 * 60000); assert.ok(!F.vencido(t, 34 * 60000)); assert.ok(F.vencido(t, 35 * 60000));
  const r = F.terminar(t, CFG, 500 * 60000); assert.deepEqual([r.registro.min, r.completo, r.sigue.fase, r.sigue.ciclo], [25, true, 'corto', 1], 'cuenta 25 min aunque se abra la app horas después');
  assert.equal(F.terminar({ ...F.empezar(CFG, { ciclo: 3 }, 0) }, CFG, 25 * 60000).sigue.fase, 'largo'); assert.deepEqual(F.siguiente({ fase: 'largo', ciclo: 4 }, CFG), { fase: 'foco', ciclo: 0 });
  assert.equal(F.terminar(F.empezar(CFG, {}, 0), CFG, 20000).registro, null, 'menos de un minuto no se apunta'); assert.equal(F.terminar(F.empezar(CFG, { fase: 'corto' }, 0), CFG, 5 * 60000).registro, null);
  const l = F.empezar(CFG, { libre: true }, 0); assert.ok(!F.vencido(l, 1e9)); assert.equal(F.terminar(l, CFG, 47 * 60000).registro.min, 47); assert.equal(F.descansoLibre(47), 9);
  const m = F.alargar(F.empezar(CFG, {}, 0), 5, 60000); assert.equal(m.fin, 30 * 60000);
  const s = F.resumen([[HOY, { items: [{ min: 25, rama: 'a' }, { min: 50, rama: 'b' }] }], [U.sumarDias(HOY, -6), { items: [{ min: 10, rama: 'a' }] }], [U.sumarDias(HOY, -7), { items: [{ min: 99 }] }]], HOY); assert.deepEqual([s.hoy, s.total, s.dias, s.ramas.a, s.focosHoy], [75, 85, 2, 35, 2]);
});

test('dudas: qué toca decidir, revisar y cómo salió', () => {
  const l = [{ texto: 'a', creada: 1 }, { texto: 'b', creada: 2, estado: 'aparcada', revisar: HOY }, { texto: 'c', creada: 3, estado: 'aparcada', revisar: '2027-02-01' }, { texto: 'd', creada: 4, estado: 'tratada', via: 'desmontar', revisar: '2027-01-01' }, { texto: 'e', creada: 5, estado: 'tratada', via: 'desmontar', revisar: '2027-01-01', paso: 'no' }];
  assert.deepEqual(D.porDecidir(l).map((x) => x.texto), ['a']); assert.deepEqual(D.paraRevisar(l, HOY).map((x) => x.texto), ['d', 'b']); assert.equal(D.balance(l), null);
  assert.deepEqual(D.balance([{ paso: 'no', prob: 80 }, { paso: 'no', prob: 40 }, { paso: 'si', prob: 60 }]), { n: 3, no: 2, parte: 0, si: 1, prob: 60 });
  assert.ok(D.urgente('No quiero seguir viviendo')); assert.ok(D.urgente('pienso en suicidarme')); assert.ok(!D.urgente('no quiero vivir en Madrid… bueno')); assert.ok(!D.urgente('¿me cogerán en las prácticas?'));
  assert.match(D.paraClaude({ texto: 'x', via: 'desmontar', notas: { temor: 'y', prob: 30 } }), /30 %/);
});

test('bandeja: tolera lo que escriba cada chat y no repite', () => {
  const r = [{ id: 'r1', nombre: 'Estadística' }], f = [['Fecha', 'Origen', 'Tipo', 'Texto', 'Para', 'Hora', 'Enlace'], ['2027-01-07', 'estadistica', 'tarea', 'Hacer test 3', '2027-01-09', '', 'javascript:alert(1)'], ['2027-01-07', 'Estadística', 'Examen', 'Parcial', '20 de enero', '9:00', 'https://claude.ai/chat/x'], ['', '', '', '', '', '', ''], ['2027-01-07', 'estadistica', 'tarea', 'Hacer test 3', '2027-01-09', '', ''], ['2027-01-07', 'Otro', 'cosa rara', 'Hola']];
  const l = B.leerBandeja(f, r); assert.equal(l.length, 3); assert.deepEqual([l[0].rama, l[0].enlace, l[0].para], ['r1', '', '2027-01-09']); assert.equal(l[1].hora, '09:00'); assert.match(l[1].para, /-01-20$/); assert.deepEqual([l[2].tipo, l[2].rama], ['novedad', null]);
  assert.equal(B.sinVer(l, { ids: { [l[0].id]: 1 } }).length, 2); assert.deepEqual(B.leerBandeja([]), []); assert.match(B.mensajeParaChat('X', 'ID'), /fecha \| origen \| tipo/);
});

test('prácticas: duran lo que dicen y ninguna frase pisa a otra', () => {
  for (const k of P.ORDEN) for (const min of P.PRACTICAS[k].minutos) {
    const p = P.planear(k, min); assert.equal(p.total, min * 60); assert.equal(p.eventos.at(-1).t, min * 60, k); const v = p.eventos.filter((e) => e.voz);
    for (let i = 1; i < v.length; i++) if (v[i - 1].voz.length > 14) assert.ok(v[i].t >= v[i - 1].t + P.tardaEnDecir(v[i - 1].voz) - 0.9, `${k} ${min}: «${v[i - 1].voz}» pisa «${v[i].voz}»`);
    if (v.length) { const u = v.at(-1); assert.ok(u.t + P.tardaEnDecir(u.voz) <= p.total + 0.5, `${k} ${min}: la última frase no cabe`); }
    if (p.aire) assert.ok(p.aire.ciclos >= 3, `${k} ${min}: ${p.aire.ciclos} ciclos`);
  }
  const p = P.planear('suspiro', 5), r = P.respiracion(p, p.aire.desde + 3.1); assert.equal(r.txt, 'un poco más'); assert.ok(r.aire > 0.84 && r.aire < 1); assert.equal(P.respiracion(p, 0), null); assert.ok(P.respiracion(p, p.aire.desde + 10.4).aire < 0.02);
});

const serie = (kg, reps, at = 1, tags = {}) => ({ kg, reps, at, tags });
const ses = (id, dia, type, ...ej) => ({ id, type, startedAt: ms(dia, '18:00'), endedAt: ms(dia, '19:20'), exercises: ej.map(([name, ...sets]) => ({ name, sets })) });
test('entrenos: fuerza estimada, sugerencia, comparación y tendencia', () => {
  assert.equal(E.fuerza(90, 10), 120); const l = [ses('c', '2027-01-06', 'push', ['Press banca', serie(105, 5)]), ses('b', '2027-01-03', 'pull', ['Remo', serie(80, 8)]), ses('a', '2027-01-01', 'push', ['press Banca ', serie(100, 5), serie(95, 5)])];
  assert.equal(E.anteriores(l, 'Press banca').length, 2, 'no distingue mayúsculas ni espacios'); assert.equal(E.sugerencia(l, null, { pierna: [] }, ms(HOY, '10:00')).type, 'pierna');
  assert.ok(E.sugerencia(l, { type: 'pull', at: ms(HOY, '09:00') }, {}).deClaude); assert.ok(!E.sugerencia(l, { type: 'pull', at: ms('2027-01-02', '09:00') }, { pierna: [] }).deClaude, 'un plan anterior al último entreno ya no vale');
  const c = E.comparar(l, l[0], 'e1rm', 'last'); assert.equal(Math.round(c.filas[0].pct * 10) / 10, 5); assert.ok(!c.propia); assert.equal(E.tendencia(l, 'Press banca', l[0].startedAt).v.length, 2); assert.equal(E.tendencia(l, 'Remo', l[0].startedAt), null);
  assert.deepEqual(E.diasEntrenados(l, HOY), [0, 1, 0, 0, 1, 0, 2]); assert.equal(E.etiquetas({ rir: 0, drop: { kg: 60, reps: '' } }), 'drop 60×? · RIR 0');
  const aj = { peso: true, pesoDias: [4] }; assert.ok(E.tocaPesarse(aj, [{ at: ms('2027-01-03', '10:00') }], ms(HOY, '20:00'))); assert.ok(!E.tocaPesarse(aj, [{ at: ms('2027-01-05', '10:00') }], ms(HOY, '20:00')));
  assert.match(E.enTexto({ type: 'push', startedAt: 0, exercises: [{ name: 'Press banca', sets: [serie(100, 5, 1, { rir: 1 })] }, { name: 'Katana', sets: [] }] }, 600000), /llevo 10 min[\s\S]*100×5 \(RIR 1\)[\s\S]*Me quedan: Katana/);
});

test('la planta: cada día de la semana, de hoy hacia atrás', () => {
  const v = vida({ foco: [[HOY, { items: [{ min: 80 }] }], ['2027-01-05', { items: [{ min: 10 }] }]], tareas: [{ hecha: ms('2027-01-06', '10:00') }], entrenos: [0, 4, 0, 0, 0, 0, 9], medita: [[HOY, { items: [{ min: 5 }] }]], dudas: [{ creada: ms(HOY, '09:00') }] }, HOY);
  assert.deepEqual(v.hojas, [3, 1, 1, 0, 0, 0, 0]); assert.deepEqual(v.tronco, [1, 3, 0, 0, 0, 1, 3]); assert.deepEqual(v.raices, [3, 0, 0, 0, 0, 0, 0]);
});

test('contexto para Claude: mismos títulos que espera la hoja, y sin inventar lo que falta', async () => {
  const s = { ...ses('c', '2027-01-06', 'push', ['Press banca', serie(105, 5, ms('2027-01-06', '18:20'))]), checkin: { caf: 'Sí', cafTipo: 'Café', cafHora: '17:00', energy: 4, pains: ['Ninguna'] } };
  const dia = { 'Control!A1:B12': [['ultima_sync', '2027-01-06 21:00']], 'Diario!A1:AT800': [['fecha', 'sueno_min'], ['2027-01-06', '450'], ['2027-01-09', '1']], 'Entrenos!A1:H400': [], 'Notas!A2:B300': [['2027-01-01', 'Prefiere dos series']], 'FC_2027-01-06!E1:F30': [['hora', 'fila'], ['17', '2'], ['18', '10'], ['21', '40']] };
  const rango = async (r) => { if (r in dia) return dia[r]; if (r.startsWith('FC_2027-01-06!A10:B39')) return [['18:00:10', '90'], ['18:19:00', '100'], ['18:20:00', '150'], ['19:25:00', '95']]; if (r === 'FC_2027-01-06!A40:A') return [['21:00:00'], ['21:14:30']]; throw { code: 'x' }; };
  const t = await contextoSesion(s, { sesiones: [s, ses('a', '2027-01-01', 'push', ['Press banca', serie(100, 5)])], pesos: [], batidos: ['2027-01-05'], plan: null, perfil: { nombre: 'Persona Inventada' } }, rango);
  for (const x of ['PERFIL Y CONTEXTO DE PERSONA', 'SESIÓN DE HOY: Push', 'antes: 1 ene 100×5', 'cafeína: sí (Café) a las 17:00', 'pico 150', 'Prefiere dos series', 'PESAJES (báscula del gimnasio): ninguno']) assert.ok(t.includes(x), 'falta: ' + x); assert.ok(!t.includes('2027-01-09'), 'no mete días posteriores a la sesión');
  assert.equal(await pulsoHasta(s, rango), 21 * 3600 + 14 * 60 + 30); const roto = async () => { throw { code: 'offline' }; }; assert.match(await contextoSesion(s, { sesiones: [s], pesos: [], batidos: [], perfil: null }, roto), /no he podido leer la hoja \(offline\)/);
  assert.match(await contextoPregunta({ sesiones: [s], pesos: [{ at: ms(HOY), kg: 74.25 }], perfil: {} }, roto), /ÚLTIMAS SESIONES/); assert.match(mensajes.analiza(s, 'ID'), /^Route · Analiza mi sesión de push del 6 ene \(id c\)/);
});
