// El texto que se le deja a Claude en la pestaña Peticion. Mantiene los mismos títulos y el mismo formato
// que la versión anterior, porque la pestaña Instrucciones de la hoja cuenta con ellos.
import { num, clave, hhmm, fechaCorta, fechaLarga } from '../nucleo/util.js';
import { TIPOS, ESPERA_PULSO } from '../nucleo/config.js';
import { mejorSerie, anteriores } from './entreno.js';

const segDia = (t) => { const d = new Date(t); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); };
export const hms = (v) => [Math.floor(v / 3600), Math.floor((v % 3600) / 60), v % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':');
export const aSeg = (s) => { const p = String(s || '').split(':').map(Number); return p.length >= 2 && !p.some(Number.isNaN) ? p[0] * 3600 + p[1] * 60 + (p[2] || 0) : NaN; };
const seriesTxt = (ex) => (ex.sets || []).map((s) => num(+s.kg) + '×' + s.reps).join(', ');
const nombre = (t) => TIPOS[t] || t;

export function etiquetasTxt(t) {
  t = t || {}; const o = []; if (t.fallo) o.push('fallo'); if (t.ftec) o.push('fallo técnico'); if (t.rir != null && t.rir !== false) o.push('RIR ' + t.rir);
  if (t.parcial) o.push('+' + t.parcial + ' parciales'); if (t.asistida) o.push('+' + t.asistida + ' asistidas'); if (t.drop) o.push('drop ' + num(+t.drop.kg) + '×' + (t.drop.reps || '?'));
  return o.length ? ' [' + o.join(', ') + ']' : '';
}
export const lineaEj = (e, horas) => e.name + ': ' + (e.sets || []).map((st) => num(+st.kg) + '×' + st.reps + etiquetasTxt(st.tags) + (horas && st.at ? ' (' + hhmm(st.at) + ')' : '')).join(', ');
export function checkinTxt(c) {
  c = c || {}; const o = ['cafeína: ' + (c.caf === 'Sí' ? (c.cafMg ? c.cafMg + ' mg' : 'sí') + (c.cafTipo ? ' (' + c.cafTipo + ')' : '') + (c.cafHora ? ' a las ' + c.cafHora : '') : c.caf === 'No' ? 'no' : 'sin apuntar')];
  if (c.energy) o.push('energía ' + c.energy + '/5'); if (c.pains && c.pains.length) o.push('molestias: ' + c.pains.join(', ')); if (c.weight) o.push('peso ' + num(c.weight) + ' kg'); return o.join(' · ');
}

/** Primera fila de cada hora en una pestaña FC_… */
const indice = (filas) => { const m = {}; filas.slice(1).forEach((r) => { if (r[0] !== '' && r[1] !== '') m[+r[0]] = +r[1]; }); return m; };

/** Hasta qué segundo del día hay pulso en la hoja; -1 si no hay. */
export async function pulsoHasta(s, rango) {
  const h = 'FC_' + clave(s.startedAt), ix = indice(await rango(h + '!E1:F30')); const fila = Math.max(2, ...Object.values(ix).filter((v) => v > 0));
  const col = await rango(h + '!A' + fila + ':A'); const v = col.length ? aSeg(col[col.length - 1][0]) : NaN; return Number.isNaN(v) ? -1 : v;
}
export const pulsoNecesario = (s) => segDia(s.endedAt || s.startedAt) + ESPERA_PULSO * 60;

/** Sueño, recuperación y pulso de la sesión, leídos de la hoja. Lo que falle se dice, no se inventa. */
export async function fitbitDe(s, rango) {
  const L = [], dia = clave(s.startedAt), hoja = 'FC_' + dia, fallo = (e) => (e && (e.code || e.message)) || 'sin datos';
  const [ctl, diario, entrenos, ix] = await Promise.allSettled([rango('Control!A1:B12'), rango('Diario!A1:AT800'), rango('Entrenos!A1:H400'), rango(hoja + '!E1:F30')]);
  if (ctl.status === 'rejected' && diario.status === 'rejected') return 'Fitbit: no he podido leer la hoja (' + fallo(ctl.reason) + '). Analiza sin esos datos y dilo.';
  if (ctl.status === 'fulfilled') L.push('Última sincronización de la Fitbit con la hoja: ' + ((ctl.value.find((r) => r[0] === 'ultima_sync') || [])[1] || 'desconocida') + '.');
  if (diario.status === 'fulfilled') {
    const h = diario.value[0] || [], ix2 = ['fecha', 'sueno_min', 'despierto_min', 'profundo_min', 'rem_min', 'inicio_sueno', 'fin_sueno', 'siestas_min', 'fc_reposo', 'vfc_ms', 'vfc_z', 'fcr_z', 'frec_resp', 'spo2', 'temp_desv', 'pasos', 'carga_cardio', 'necesidad_sueno', 'deuda_sueno', 'rendimiento_sueno', 'recuperacion', 'semaforo', 'alerta'].map((k) => [k, h.indexOf(k)]).filter(([, i]) => i >= 0);
    const filas = diario.value.slice(1).filter((r) => r[0] && r[0] <= dia).slice(-14);
    L.push('Diario de la Fitbit (últimos ' + filas.length + ' días; el sueño de cada fila es el de la noche que acaba ese día):\n' + ix2.map(([k]) => k).join(';') + '\n' + filas.map((r) => ix2.map(([, i]) => r[i] ?? '').join(';')).join('\n'));
  } else L.push('Diario: no se ha podido leer.');
  if (entrenos.status === 'fulfilled') { const en = entrenos.value.filter((r) => String(r[0] || '').startsWith(dia)); if (en.length) L.push('Ejercicios que registró la Fitbit ese día (inicio, fin, tipo, nombre, pulso medio, kcal, min en zona activa, min activos):\n' + en.map((r) => r.join(' | ')).join('\n')); }
  try {
    if (ix.status === 'rejected') throw ix.reason; const primera = indice(ix.value), h0 = new Date(s.startedAt).getHours(), h1 = new Date(s.endedAt || s.startedAt).getHours();
    let de = 2, a = ''; for (let h = h0; h >= 0; h--) if (primera[h]) { de = primera[h]; break; } for (let h = h1 + 2; h < 24; h++) if (primera[h]) { a = primera[h] - 1; break; }
    L.push(pulsoTxt(s, dia, (await rango(hoja + '!A' + de + ':B' + a)).map((r) => [aSeg(r[0]), +r[1]]).filter((p) => !Number.isNaN(p[0]) && p[1] > 0)));
  } catch (e) { L.push('Pulso del día: no hay datos de esa sesión en la hoja (' + fallo(e) + ').'); }
  return L.join('\n\n');
}
function pulsoTxt(s, dia, pts) {
  if (!pts.length) throw new Error('sin datos');
  const tramo = (a, b) => pts.filter((p) => p[0] >= a && p[0] < b), med = (a) => (a.length ? Math.round(a.reduce((t, p) => t + p[1], 0) / a.length) : null), corta = (t) => hms(t).slice(0, 5);
  const S0 = segDia(s.startedAt), E0 = segDia(s.endedAt || s.startedAt), fin = pts[pts.length - 1][0], horas = [], series = [];
  (s.exercises || []).forEach((e) => (e.sets || []).forEach((st) => {
    if (!st.at) return; const a = segDia(st.at); horas.push(a); const pre = tramo(a - 150, a - 40), pk = tramo(a - 60, a + 90), pico = pk.reduce((x, y) => (!x || y[1] > x[1] ? y : x), null);
    series.push(hhmm(st.at) + ' ' + e.name + ' ' + num(+st.kg) + '×' + st.reps + ': pulso antes ' + (pre.length ? Math.min(...pre.map((p) => p[1])) : 'sin datos') + ', pico ' + (pico ? pico[1] : 'sin datos'));
  }));
  const una = horas.length ? Math.min(...horas) : E0, cal = tramo(S0, una - 60), todo = tramo(S0, E0 + 60), huecos = [], despues = [];
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1][0], b = pts[i][0]; if (b - a > 60 && a >= S0 - 300 && a <= E0) huecos.push(corta(a) + '-' + corta(b)); }
  for (let t = E0; t < E0 + 80 * 60 && t < fin; t += 300) { const v = med(tramo(t, t + 300)); if (v) despues.push(corta(t) + ' ' + v); }
  let bajo = null; for (let t = E0; t < fin; t += 60) { const v = med(tramo(t, t + 120)); if (v && v < 100) { bajo = corta(t); break; } }
  return 'Pulso del día ' + dia + ' (datos hasta las ' + corta(fin) + '): sesión de ' + corta(S0) + ' a ' + corta(E0) + ', pulso medio ' + (med(todo) || '–') + '.'
    + '\nCalentamiento (desde el inicio hasta un minuto antes de la primera serie): media ' + (med(cal) || '–') + ', máximo ' + (cal.length ? Math.max(...cal.map((p) => p[1])) : '–') + '.'
    + '\nHuecos sin datos de más de un minuto: ' + (huecos.join(', ') || 'ninguno') + ' (en la banca se quita la pulsera para las muñequeras).'
    + '\nPor serie (hora en que la apuntó, al acabarla; «antes» = mínimo entre 2,5 min y 40 s antes; «pico» = máximo de 1 min antes a 1,5 min después):\n' + series.join('\n')
    + '\nDespués del entreno (media cada 5 min): ' + (despues.join(' | ') || 'aún sin datos') + '. Primera vez por debajo de 100: ' + (bajo || 'todavía no') + '.';
}

export async function notasTxt(rango, quien) {
  try { const v = (await rango('Notas!A2:B300')).filter((r) => r[1]); return v.length ? 'NOTAS QUE HAS IDO GUARDANDO SOBRE ' + quien + ' (de la más antigua a la más nueva; si dos chocan, manda la más nueva):\n' + v.map((r) => '- ' + r[0] + ': ' + r[1]).join('\n') : ''; } catch (e) { return ''; }
}
const quienEs = (perfil) => String((perfil && (perfil.nombre || perfil.name)) || 'el usuario').split(' ')[0].toUpperCase();
const pesosTxt = (pesos, fuente) => pesos.slice(-8).map((w) => clave(w.at) + ' ' + num(w.kg) + ' kg' + (fuente && w.source ? ' (' + w.source + ')' : '')).join('; ') || 'ninguno';

/** Todo lo que hace falta para analizar una sesión. */
export async function contextoSesion(s, d, rango) {
  const Q = quienEs(d.perfil), prev = d.sesiones.filter((x) => x.id !== s.id && x.startedAt < s.startedAt).slice(0, 14), con = (s.exercises || []).filter((e) => (e.sets || []).length);
  const hist = con.map((e) => { const h = anteriores(d.sesiones, e.name, s.startedAt).slice(0, 5);
    return '- ' + e.name + ': hoy ' + seriesTxt(e) + ' (~' + num(mejorSerie(e).v, 0) + ' kg est.) | antes: ' + (h.map((x) => fechaCorta(x.s.startedAt) + ' ' + seriesTxt(x.ex) + ' (~' + num(mejorSerie(x.ex).v, 0) + ')').join('; ') || 'primera vez'); });
  const mismo = prev.find((x) => x.type === s.type && x.analysis), ultimo = prev.find((x) => x.analysis);
  const [fit, notas] = await Promise.all([fitbitDe(s, rango), notasTxt(rango, Q)]);
  return [
    'PERFIL Y CONTEXTO DE ' + Q + ' (JSON):\n' + JSON.stringify(d.perfil || {}), notas,
    'SESIÓN DE HOY: ' + nombre(s.type) + ', ' + fechaLarga(s.startedAt) + ' ' + clave(s.startedAt).slice(0, 4) + ', de ' + hhmm(s.startedAt) + ' a ' + hhmm(s.endedAt || s.startedAt) + '.\nCheck-in: ' + checkinTxt(s.checkin) + '\nNotas suyas: ' + (s.notes || '(ninguna)') + '\nSeries (hora en que apuntó cada una):\n' + con.map((e) => lineaEj(e, true)).join('\n'),
    'CADA EJERCICIO DE HOY FRENTE A SUS SESIONES ANTERIORES (de la más reciente a la más antigua):\n' + hist.join('\n'),
    'PLAN QUE SE LE HABÍA DADO PARA HOY: ' + (d.plan ? d.plan.type + ' · ' + (d.plan.objective || '') + ' · ' + (d.plan.reason || '') : '(ninguno)'),
    'SESIONES ANTERIORES (de la más reciente a la más antigua):\n' + prev.map((x) => '· ' + clave(x.startedAt) + ' ' + nombre(x.type) + ' (' + hhmm(x.startedAt) + (x.endedAt ? '-' + hhmm(x.endedAt) : '') + '); ' + checkinTxt(x.checkin) + '\n  ' + (x.exercises || []).filter((e) => (e.sets || []).length).map((e) => lineaEj(e)).join(' | ') + (x.notes ? '\n  Notas: ' + String(x.notes).slice(0, 300) : '')).join('\n'),
    mismo ? 'TU ANÁLISIS DE SU ÚLTIMO ' + nombre(s.type).toUpperCase() + ' (' + clave(mismo.startedAt) + '):\n' + String(mismo.analysis).slice(0, 5000) : '',
    ultimo && ultimo !== mismo ? 'TU ÚLTIMO ANÁLISIS (' + clave(ultimo.startedAt) + ', ' + ultimo.type + '):\n' + String(ultimo.analysis).slice(0, 4000) : '',
    'PESAJES (báscula del gimnasio): ' + pesosTxt(d.pesos, true), 'BATIDOS TOMADOS (días): ' + (d.batidos.slice().sort().slice(-14).join(', ') || 'ninguno'), 'DATOS DE LA FITBIT:\n' + fit,
  ].filter(Boolean).join('\n\n');
}

/** Contexto para una pregunta suelta. */
export async function contextoPregunta(d, rango, ahora = Date.now()) {
  const Q = quienEs(d.perfil); let diario = '';
  const [notas, v] = await Promise.all([notasTxt(rango, Q), rango('Diario!A1:AT800').catch(() => null)]);
  if (v && v.length) { const h = v[0], k = ['fecha', 'sueno_min', 'inicio_sueno', 'fin_sueno', 'fc_reposo', 'vfc_ms', 'recuperacion', 'semaforo', 'deuda_sueno', 'carga_cardio', 'alerta'].map((x) => [x, h.indexOf(x)]).filter(([, i]) => i >= 0); diario = k.map(([x]) => x).join(';') + '\n' + v.slice(1).slice(-7).map((r) => k.map(([, i]) => r[i] ?? '').join(';')).join('\n'); }
  const l = d.sesiones.slice(0, 12), u = l.find((x) => x.analysis);
  return 'PERFIL Y CONTEXTO DE ' + Q + ' (JSON):\n' + JSON.stringify(d.perfil || {}) + (notas ? '\n\n' + notas : '')
    + (d.enCurso ? '\n\nENTRENO EN CURSO AHORA MISMO:\n' + d.enCurso : '')
    + '\n\nÚLTIMAS SESIONES:\n' + l.map((x) => '· ' + clave(x.startedAt) + ' ' + nombre(x.type) + ': ' + (x.exercises || []).filter((e) => (e.sets || []).length).map((e) => lineaEj(e)).join(' | ') + (x.notes ? ' — notas: ' + String(x.notes).slice(0, 200) : '')).join('\n')
    + (u ? '\n\nTU ÚLTIMO ANÁLISIS (' + clave(u.startedAt) + '):\n' + String(u.analysis).slice(0, 4000) : '')
    + '\n\nPLAN DE LA PRÓXIMA SESIÓN: ' + (d.plan ? d.plan.type + ' · ' + (d.plan.objective || '') : '(ninguno)')
    + '\n\nPESAJES: ' + pesosTxt(d.pesos, false) + (diario ? '\n\nFITBIT, ÚLTIMOS DÍAS:\n' + diario : '') + '\n\nAhora: ' + fechaLarga(ahora) + ', ' + hhmm(ahora) + '.';
}

// ---------- mensajes que abren Claude (la pestaña Instrucciones reconoce cómo empiezan) ----------
const hojaTxt = (id) => 'mi hoja Route Salud' + (id ? ' (' + id + ')' : '');
export const mensajes = {
  analiza: (s, hoja) => 'Route · Analiza mi sesión de ' + nombre(s.type).toLowerCase() + ' del ' + fechaCorta(s.startedAt) + ' (id ' + s.id + '). Sigue las instrucciones de la pestaña Instrucciones de ' + hojaTxt(hoja) + '; los datos de la sesión están en la pestaña Peticion.',
  varias: (l, hoja) => 'Route · Analiza mis ' + l.length + ' entrenos sin analizar (' + l.map((x) => nombre(x.type).toLowerCase() + ' ' + fechaCorta(x.startedAt)).join(', ') + '). Sigue la pestaña Instrucciones de ' + hojaTxt(hoja) + ', apartado «VARIAS SESIONES»; los datos están en la pestaña Peticion.',
  pregunta: (q, hoja) => 'Route · Pregunta: ' + q + '\n\nResponde con las instrucciones de la pestaña Instrucciones de ' + hojaTxt(hoja) + ', apartado «Preguntas sueltas»; mi contexto está en la pestaña Peticion.',
  peso: (momento, hoja, ahora = Date.now()) => 'Route · Peso: te adjunto la foto del análisis de la báscula del gimnasio, de hoy ' + clave(ahora) + ' a las ' + hhmm(ahora) + ', ' + momento + '. Léela y guárdala siguiendo el apartado «PESO CON FOTO» de la pestaña Instrucciones de ' + hojaTxt(hoja) + '.',
};
