// Demostración (?demo): un servidor de mentira con datos inventados. Sirve para enseñar la app o probarla sin tocar nada tuyo.
import { clave, sumarDias, aMs, diasEntre } from './nucleo/util.js';
import { PLANTILLAS } from './nucleo/config.js';

const HOY = clave(), dia = (n) => sumarDias(HOY, n), en = (n, h) => aMs(dia(n), h); let azar = 7; const rnd = () => { azar = (azar * 16807) % 2147483647; return azar / 2147483647; };
const docs = {}, pon = (p, data, at) => { docs[p] = { data, at: at || Date.now() - 3600000 }; };

const BASE = { 'Press banca': [80, 6], 'Press inclinado': [60, 8], 'Elevaciones laterales': [10, 14], 'Tríceps polea unilateral': [15, 12], Katana: [25, 11], 'Remo con barra': [70, 8], Jalón: [60, 10], 'Remo abierto': [50, 10], 'Dorsal unilateral': [30, 12], 'Aperturas inversas': [35, 14], 'Curl bíceps alterno': [14, 20], Sentadilla: [100, 6], 'Hack squat': [90, 8], 'Curl femoral': [45, 12], Extensiones: [60, 12], Gemelo: [80, 14], Aductores: [55, 14] };
const ANALISIS = 'Buena sesión. El primer ejercicio sube y lo demás se mantiene dentro de lo que varía un día normal.\n\nComprobado: en el ejercicio principal has movido más peso con las mismas repeticiones que la última vez. Supuesto: parte puede venir de haber dormido mejor, porque el pulso en reposo estaba algo más bajo.\n\nPara la próxima, repite los mismos pesos y busca una repetición más en la segunda serie.';
[['pierna', -1], ['pull', -3], ['push', -4], ['pierna', -7], ['pull', -9], ['push', -11], ['pierna', -14], ['pull', -16], ['push', -18], ['pierna', -21], ['accesorios', -22], ['push', -25], ['pull', -27], ['pierna', -29]].forEach(([type, n], i) => {
  const t0 = en(n, '18:05'); let t = t0 + 600000; const sube = 1 - i * 0.006;
  const exercises = PLANTILLAS[type].map((name) => { const [kg, reps] = BASE[name] || [20, 12]; return { name, sets: [0, 1].map((k) => { t += 190000 + rnd() * 60000; return { kg: Math.round((kg * sube) / 2.5) * 2.5, reps: Math.max(4, reps - k + Math.round(rnd() * 2 - 1)), at: Math.round(t), tags: k ? { rir: 1 } : {} }; }) }; });
  pon('sessions/demo' + i, { type, startedAt: t0, endedAt: Math.round(t + 240000), notes: i === 1 ? 'La espalda, un poco cargada al empezar.' : '', exercises, checkin: { caf: i % 2 ? 'No' : 'Sí', cafTipo: i % 2 ? null : 'Café', cafHora: i % 2 ? '' : '16:30', energy: 3 + (i % 3), pains: ['Ninguna'] }, status: i ? 'done' : 'pendiente', ...(i ? { analysis: ANALISIS, analyzedAt: t0 + 7200000 } : {}) });
});
for (let i = 0; i < 9; i++) pon('weights/w' + i, { kg: Math.round((70.4 + i * 0.12 + rnd() * 0.7 - 0.35) * 10) / 10, at: en(-58 + i * 7, '19:20'), source: 'manual' });
for (const n of [-1, -2, -3, -5, -6, -8, -9]) pon('batido/' + dia(n), { at: en(n, '16:10') });
pon('plan/next', { type: 'push', reason: 'Dos días de margen desde la última vez y buena recuperación.', objective: 'Press banca: 82,5 kg × 6, dos series', at: en(-1, '21:00') });
pon('context/perfil', { nombre: 'Demo' }); pon('state/current', { workout: null, savedAt: en(-1, '20:00') });
pon('ramas/all', { lista: [{ id: 'r1', nombre: 'Estadística', chat: 'https://claude.ai/chat/demo', nota: 'Tema 4: me falta entender el contraste de hipótesis.', notaEn: en(-1, '12:30'), creada: 1 }, { id: 'r2', nombre: 'Voluntariado', nota: '', creada: 2 }, { id: 'r3', nombre: 'Coro', nota: 'Pedir sala para el jueves.', notaEn: en(-2, '10:00'), creada: 3 }, { id: 'r4', nombre: 'Viaje de verano', nota: 'Comparar las dos rutas finalistas.', notaEn: en(-16, '10:00'), creada: 4 }] });
[['Terminar el problema 4', 'r1', 0], ['Enviar la solicitud', 'r2', 0], ['Confirmar la sala', 'r3', 1], ['Leer el artículo de regresión', 'r1', 3], ['Mirar los turnos de mayo', 'r2', null]].forEach(([t, rama, n], i) => pon('tareas/t' + i, { t, rama, creada: en(-2, '10:0' + i), para: n === null ? null : dia(n) }));
pon('tareas/t5', { t: 'Devolver los libros de la biblioteca', rama: 'r1', creada: en(-9, '10:00'), para: dia(-2) }); pon('tareas/t6', { t: 'Ordenar la carpeta de apuntes', rama: null, creada: en(-31, '10:00'), para: null });
pon('tareas/t8', { t: 'Pedir el certificado', rama: 'r2', creada: en(-4, '10:00'), hecha: en(0, '09:20') }); pon('tareas/t9', { t: 'Repasar apuntes del tema 3', rama: 'r1', creada: en(-4, '10:00'), hecha: en(-2, '19:20') });
[[0, [[25, 'r1'], [25, 'r1']]], [-1, [[25, 'r1'], [25, 'r2'], [40, 'r1']]], [-2, [[25, 'r3']]], [-4, [[50, 'r1']]], [-5, [[25, 'r2'], [25, 'r1'], [25, 'r1'], [15, 'r3']]]].forEach(([n, l]) => pon('foco/' + dia(n), { items: l.map(([min, rama], i) => ({ id: 'f' + n + i, ini: en(n, '09:00') + i * 2100000, min, rama, tarea: null, modo: 'pomodoro', completo: true })) }));
for (const [n, min, tipo] of [[-1, 5, 'suspiro'], [-3, 5, 'atencion'], [-5, 3, 'rio']]) pon('medita/' + dia(n), { items: [{ id: 'm' + n, ini: en(n, '22:30'), min, tipo }] });
pon('dudas/d1', { texto: '¿Y si me he equivocado de optativa?', creada: en(-1, '23:10'), estado: 'nueva' }); pon('dudas/d2', { texto: 'Creo que en la entrevista quedé fatal', creada: en(-6, '20:00'), estado: 'tratada', via: 'desmontar', tratada: en(-6, '20:12'), notas: { temor: 'Que no me llamen', comprobado: 'Me quedé en blanco en una pregunta', supuesto: 'Que eso decide todo', contra: 'Estuvieron 20 minutos más hablando conmigo', cierre: 'Una pregunta floja no es una entrevista floja' }, prob: 60, revisar: dia(0) });
pon('dudas/d3', { texto: '¿Estoy estudiando de la forma correcta?', creada: en(-9, '18:00'), estado: 'tratada', via: 'resolver', tratada: en(-9, '18:05'), notas: { accion: 'Preguntar en tutoría', cuando: 'El martes al salir de clase' } }); pon('dudas/d4', { texto: '¿Sigo en el coro el año que viene?', creada: en(-12, '19:00'), estado: 'aparcada', revisar: dia(9) });
pon('rumbo/all', { practica: { tipo: 'atencion', min: 5, dias: 4, cuando: 'después de desayunar', desde: dia(-10) }, charlaEn: en(-7, '19:30'), lista: [{ id: 'x1', t: 'Aprobar Estadística a la primera', para: dia(12), nota: 'Salgo del examen sabiendo que lo he dado todo', freno: 'Me quedo en blanco', plan: 'Paso al siguiente y vuelvo en diez minutos', creada: en(-20, '19:00'), va: 'bien', vaEn: en(-3, '19:00') }, { id: 'x2', t: 'Llevar la voz del coro sin mirar la partitura', freno: '', plan: '', creada: en(-9, '19:00') }] });
const lun = sumarDias(HOY, -((new Date().getDay() + 6) % 7));
pon('agenda/a1', { titulo: 'Clase de Estadística', tipo: 'estudio', fecha: sumarDias(lun, -28), hora: '09:00', fin: '11:00', rep: { dias: [1, 3], hasta: sumarDias(lun, 90) }, rama: 'r1' }); pon('agenda/a2', { titulo: 'Parcial de Estadística', tipo: 'examen', fecha: dia(12), hora: '10:00', fin: '12:00', rama: 'r1' });
pon('agenda/a3', { titulo: 'Repasar el tema 4', tipo: 'estudio', fecha: HOY, hora: '16:00', fin: '18:00', rama: 'r1' }); pon('agenda/a4', { titulo: 'Entreno de push', tipo: 'entreno', fecha: HOY, hora: '19:00', fin: '20:15' });
pon('agenda/a5', { titulo: 'Ensayo del coro', tipo: 'reunion', fecha: dia(1), hora: '18:30', fin: '19:30', rama: 'r3', lugar: 'Aula 2' }); pon('agenda/a6', { titulo: 'Entrevista', tipo: 'reunion', fecha: dia(5), hora: '12:00', fin: '12:45', rama: 'r2' });

const seg = (s) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':');
function pulso(k) { // pulso inventado: reposo, subida durante el entreno y bajada después
  const segs = (x) => Math.round((x - aMs(k, '00:00')) / 1000), s = Object.values(docs).find((d) => d.data && d.data.startedAt && clave(d.data.startedAt) === k), filas = [], b = diasEntre(HOY, k) === 0 ? segs(Date.now()) - 600 : 79200, a = Math.max(0, Math.min(64800, b - 7200)); // el de hoy llega con diez minutos de retraso
  for (let t = a; t < b; t += 20) { const e = s ? t - segs(s.data.startedAt) : -1, dura = s ? (s.data.endedAt - s.data.startedAt) / 1000 : 0; const v = e > 0 && e < dura ? 118 + 24 * Math.sin(e / 95) : e >= dura && e > 0 ? 78 + 50 * Math.exp(-(e - dura) / 700) : 66; filas.push([seg(t), String(Math.round(v))]); } return filas;
}
function rango(r) {
  if (r.startsWith('Diario')) return [['fecha', 'sueno_min', 'inicio_sueno', 'fin_sueno', 'fc_reposo', 'vfc_ms', 'recuperacion', 'semaforo', 'pasos'], ...Array.from({ length: 42 }, (_, i) => { const n = i - 41, m = 400 + Math.round(((i * 37) % 11) * 9); return [dia(n), String(m), '00:20', '07:' + String(10 + (i % 40)).padStart(2, '0'), String(54 + (i % 5)), String(58 + ((i * 7) % 17)), String(48 + ((i * 13) % 45)), ['verde', 'ámbar', 'verde'][i % 3], String(6200 + ((i * 911) % 5200))]; })];
  if (r.startsWith('Control')) return [['clave', 'valor'], ['ultima_sync', HOY + ' ' + new Date(Date.now() - 600000).toTimeString().slice(0, 5)], ['estado', 'OK']];
  if (r.startsWith('Bandeja')) return [['fecha', 'origen', 'tipo', 'texto', 'para', 'hora', 'enlace'], [dia(-1), 'Estadística', 'tarea', 'Hacer el test de repaso del tema 4', dia(2), '', 'https://claude.ai/chat/demo'], [dia(-1), 'Voluntariado', 'novedad', 'Se ha abierto el plazo para el campamento de julio', '', '', ''], [HOY, 'Mente', 'rumbo', 'Aprobar Estadística a la primera / Me quedo en blanco / Paso al ejercicio siguiente y vuelvo en diez minutos', dia(12), '', ''], [HOY, 'Mente', 'práctica', 'Respiración lenta / 5 min / 4 días / antes de dormir', '', '', '']];
  const f = r.match(/^FC_(\d{4}-\d{2}-\d{2})!(.+)$/); if (f) { const p = pulso(f[1]); if (f[2].startsWith('E1')) { const o = [['hora', 'fila']]; let u = ''; p.forEach((x, i) => { const h = String(+x[0].slice(0, 2)); if (h !== u) { u = h; o.push([h, String(i + 2)]); } }); return o; } const m = f[2].match(/A(\d+):([AB])(\d*)/); return p.slice(+m[1] - 2, m[3] ? +m[3] - 1 : undefined).map((x) => (m[2] === 'A' ? [x[0]] : x)); }
  return [];
}
export async function responder(c) {
  await new Promise((r) => setTimeout(r, 180));
  if (c.action === 'all') return { ok: true, docs: JSON.parse(JSON.stringify(docs)), now: Date.now(), sheet: 'DEMO' };
  if (c.action === 'batch') { const res = c.ops.map((o) => { if (o.op === 'del') delete docs[o.path]; else docs[o.path] = { data: JSON.parse(JSON.stringify(o.data)), at: o.at }; return { ok: true }; }); return { ok: true, res }; }
  if (c.action === 'values') return { ok: true, values: rango(c.range) };
  if (c.action === 'peticion') return { ok: true };
  throw { code: 'action' };
}
