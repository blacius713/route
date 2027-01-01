/**
 * Route API, versión 2. Guarda y lee los datos de Route en tu hoja «Route Salud».
 *
 * Cómo se instala: docs/SERVIDOR.md. En corto: pegar este archivo con el ID de tu hoja y appsscript.json, ejecutar configurar()
 * y publicar una versión nueva de la MISMA implementación, para que la dirección no cambie.
 * La app funciona también con la versión 1. Esta añade: solo se baja lo que ha cambiado, tu Google Calendar dentro de Route,
 * lo que apuntas en Route copiado a Google (que es quien puede avisarte) y la pestaña Bandeja para tus chats.
 *
 * Propiedad del script ROUTE_TOKEN: la clave que usa la app. La crea configurar() y no se escribe en ningún otro sitio.
 */
const SHEET_ID = '__SHEET_ID__';
const TZ = 'Europe/Madrid';
const V = 2;
const CHUNK = 45000; // una celda admite 50.000 caracteres

const DB = 'RouteDB', DB_CAB = ['path', 'updatedAt', 'json']; // un documento por fila; el json se trocea en C, D, E…
const AN = 'Analisis', AN_CAB = ['sesion_id', 'escrito_en', 'analisis', 'plan_tipo', 'plan_motivo', 'plan_objetivo']; // lo escribe Claude
const PET = 'Peticion'; // A1: id · A2: creado · A3…: contexto troceado, lo que lee Claude
const BAN = 'Bandeja', BAN_CAB = ['fecha', 'origen', 'tipo', 'texto', 'para', 'hora', 'enlace']; // lo que mandan tus otros chats
const COP = 'CopiaCalendario', COP_CAB = ['agenda_id', 'firma', 'evento', 'serie']; // qué hay copiado en Google Calendar
const COM = 'Comidas', COM_CAB = ['fecha', 'hora', 'tipo', 'descripcion', 'gramos', 'kcal', 'prot_g', 'carb_g', 'grasa_g', 'fuente', 'confianza', 'sin_gluten', 'notas'];
const HAB = 'Habitos', HAB_CAB = ['fecha', 'habito', 'valor', 'notas'];
const IMP = 'Impactos', IMP_CAB = ['actualizado', 'conducta', 'resultado', 'n_si', 'n_no', 'media_si', 'media_no', 'diferencia', 'ic95_bajo', 'ic95_alto', 'lectura'];

/** Se ejecuta a mano desde el editor, una vez por instalación. Repetirlo no rompe nada: solo crea lo que falte. */
function configurar() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('ROUTE_TOKEN')) {
    p.setProperty('ROUTE_TOKEN', Utilities.getUuid().replace(/-/g, ''));
    Logger.log('Clave nueva. Tu enlace personal es la dirección de la app seguida de #k=' + p.getProperty('ROUTE_TOKEN'));
  } else Logger.log('La clave sigue siendo la misma.');
  hoja_(AN, AN_CAB); hoja_(PET, ['id']); hoja_(COM, COM_CAB); hoja_(HAB, HAB_CAB); hoja_(BAN, BAN_CAB);
  hueco_(hoja_(DB, DB_CAB), 3000);
  try { Logger.log('Google Calendar: ' + conCerrojo_(function () { calRoute_(false); return copiarAgenda_(leerDb_()); }) + ' cosas copiadas al calendario «' + CAL + '».'); }
  catch (e) { Logger.log('Google Calendar, sin conectar: ' + e.message); }
  Logger.log('Listo. Falta publicar una versión nueva de la implementación.');
}

// ---------- peticiones de la app ----------
function doGet() { return out_({ ok: false, error: 'post' }); } // la clave no viaja nunca en una dirección
function doPost(e) {
  let p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {}; } catch (x) { return out_({ ok: false, error: 'json' }); }
  return handle_(p);
}

const ACCIONES = {
  ping: function () { return {}; },
  all: function () { return { docs: todo_(), sheet: SHEET_ID }; },
  cambios: function (p) { return cambios_(p.firmas || {}); },
  batch: function (p) { return conCerrojo_(function () { return { res: aplicar_(p.ops || []) }; }); },
  values: function (p) { return { values: valores_(p.range) }; },
  peticion: function (p) { return conCerrojo_(function () { peticion_(String(p.id || ''), String(p.texto || '')); return {}; }); },
  agenda: function (p) { try { return agenda_(p.desde, p.hasta); } catch (e) { console.warn('calendario', e); throw new Error('calendario'); } },
  impactos: function () { return { filas: impactos_() }; }
};
function handle_(p) {
  const tok = PropertiesService.getScriptProperties().getProperty('ROUTE_TOKEN');
  if (!tok || p.token !== tok) return out_({ ok: false, error: 'token' });
  if (!Object.prototype.hasOwnProperty.call(ACCIONES, p.action)) return out_({ ok: false, error: 'action' });
  try { return out_(Object.assign({ ok: true, v: V, now: Date.now() }, ACCIONES[p.action](p))); }
  catch (err) { return out_({ ok: false, error: String((err && err.message) || err) }); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/** De uno en uno: dos escrituras a la vez en la misma hoja se pisan. */
function conCerrojo_(f) { const c = LockService.getScriptLock(); c.waitLock(25000); try { const r = f(); SpreadsheetApp.flush(); return r; } finally { c.releaseLock(); } }

// ---------- la hoja ----------
let libro_ = null;
function ss_() { return libro_ || (libro_ = SpreadsheetApp.openById(SHEET_ID)); }
function hoja_(nombre, cab) {
  let h = ss_().getSheetByName(nombre);
  if (!h) { h = ss_().insertSheet(nombre); h.getRange(1, 1, 1, cab.length).setValues([cab]); h.setFrozenRows(1); }
  return h;
}
/** Que haya sitio hasta la fila (y la columna) que se va a escribir, con margen para no ampliar cada vez. */
function hueco_(h, filas, columnas) {
  const f = h.getMaxRows(), c = h.getMaxColumns();
  if (filas > f) h.insertRowsAfter(f, Math.max(filas - f, 500));
  if (columnas > c) h.insertColumnsAfter(c, columnas - c);
}

// ---------- documentos ----------
/** Lee RouteDB una sola vez. Si un documento está repetido, vale el más reciente y el otro se quita al escribir. */
function leerDb_() {
  const h = hoja_(DB, DB_CAB), n = h.getLastRow(), m = Math.max(3, h.getLastColumn());
  const db = { h: h, ancho: m, ultima: Math.max(1, n), mapa: {}, sobran: [] };
  (n > 1 ? h.getRange(2, 1, n - 1, m).getValues() : []).forEach(function (r, i) {
    const p = String(r[0]); if (!p) return;
    const f = { fila: i + 2, at: +r[1] || 0, json: r.slice(2).join('') }, antes = db.mapa[p];
    if (antes && antes.at > f.at) { db.sobran.push(f.fila); return; }
    if (antes) db.sobran.push(antes.fila);
    db.mapa[p] = f;
  });
  return db;
}
function dato_(f) { try { return f ? JSON.parse(f.json) : undefined; } catch (e) { return undefined; } }

function todo_() {
  const db = leerDb_(), docs = {};
  Object.keys(db.mapa).forEach(function (p) { const d = dato_(db.mapa[p]); if (d !== undefined) docs[p] = { data: d, at: db.mapa[p].at }; });
  mergeAnalisis_(docs);
  try { pesosFoto_(docs); } catch (e) { console.warn('pesos', e); }
  try { const cd = comidasPorDia_(); Object.keys(cd).forEach(function (d) { docs['comidas/' + d] = { data: cd[d], at: 0 }; }); } catch (e) { console.warn('comidas', e); }
  return docs;
}
/** La app manda una firma corta de cada documento que tiene; se le contesta solo con lo que no coincida. */
function cambios_(firmas) {
  const docs = todo_(), out = {};
  Object.keys(docs).forEach(function (p) { if (firmas[p] !== firma_(JSON.stringify(docs[p].data))) out[p] = docs[p]; });
  return { docs: out, quitados: Object.keys(firmas).filter(function (p) { return !docs[p]; }), sheet: SHEET_ID };
}
/** Igual, letra a letra, que firma() en js/nucleo/util.js. */
function firma_(txt) {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b + c, 0x85ebca6b) >>> 0; b ^= b >>> 13; }
  return txt.length.toString(36) + '.' + a.toString(36) + '.' + (b >>> 0).toString(36);
}

/**
 * Aplica los cambios de la app. Si la hoja tiene una versión posterior, se contesta «stale» y la app decide. También si el cambio
 * se hizo sobre otra versión (op.base): entre medias escribió otro aparato, y la app tiene que juntar los dos antes de guardar.
 */
function aplicar_(ops) {
  const db = leerDb_(), poner = {}, fuera = db.sobran.slice(), quitadas = [];
  const res = ops.map(function (op) {
    const p = String(op.path || ''); if (!p) return { ok: false };
    const f = db.mapa[p], at = +op.at || Date.now();
    if (f && (f.at > at || (op.op !== 'del' && op.base !== undefined && f.at !== +op.base))) return { ok: true, stale: true };
    if (op.op === 'del') { if (f) { if (f.fila) fuera.push(f.fila); delete db.mapa[p]; } delete poner[p]; quitadas.push(p); return { ok: true }; }
    db.mapa[p] = { fila: f ? f.fila : 0, at: at, json: JSON.stringify(op.data == null ? null : op.data) }; poner[p] = true;
    return { ok: true };
  });
  escribir_(db, Object.keys(poner), fuera);
  // copias legibles: si algo falla aquí, los datos ya están guardados
  Object.keys(poner).concat(quitadas).filter(function (p) { return /^sessions\/[^/]+$/.test(p); }).forEach(function (p) {
    try { const s = dato_(db.mapa[p]); if (!db.mapa[p]) quitarEspejo_(p.slice(9)); else if (s && s.endedAt) espejoSesion_(p.slice(9), s); } catch (e) { console.warn('espejo', p, e); }
  });
  if (Object.keys(poner).concat(quitadas).some(function (p) { return /^agenda\/|^settings\/main$/.test(p); })) try { copiarAgenda_(db); } catch (e) { console.warn('calendario', e); }
  return res;
}
function escribir_(db, rutas, fuera) {
  const filas = rutas.map(function (p) { const f = db.mapa[p], v = [p, f.at]; for (let i = 0; i < f.json.length; i += CHUNK) v.push(f.json.slice(i, i + CHUNK)); return v; });
  const ancho = Math.max.apply(null, [db.ancho].concat(filas.map(function (v) { return v.length; }))), nuevas = [], h = db.h;
  const formato = ['@', '0']; while (formato.length < ancho) formato.push('@');
  filas.forEach(function (v) { while (v.length < ancho) v.push(''); });
  hueco_(h, db.ultima + rutas.length, ancho);
  filas.forEach(function (v, i) {
    const f = db.mapa[rutas[i]]; if (!f.fila) { f.fila = db.ultima + nuevas.length + 1; nuevas.push(v); return; }
    h.getRange(f.fila, 1, 1, ancho).setNumberFormats([formato]).setValues([v]);
  });
  if (nuevas.length) h.getRange(db.ultima + 1, 1, nuevas.length, ancho).setNumberFormats(nuevas.map(function () { return formato; })).setValues(nuevas);
  fuera.sort(function (a, b) { return b - a; }).forEach(function (n) { h.deleteRow(n); }); // de abajo arriba, para que los números sigan valiendo
}

// ---------- análisis que escribe Claude ----------
function aMs_(v) {
  if (v instanceof Date) return v.getTime();
  const s = String(v || '').trim(); if (!s) return 0;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime();
  const t = Date.parse(s); return isNaN(t) ? 0 : t;
}
function mergeAnalisis_(docs) {
  const h = ss_().getSheetByName(AN); if (!h || h.getLastRow() < 2) return;
  const rows = h.getRange(2, 1, h.getLastRow() - 1, 6).getValues();
  let planAt = docs['plan/next'] ? (+docs['plan/next'].data.at || docs['plan/next'].at || 0) : 0;
  rows.forEach(function (r) {
    const id = String(r[0] || '').trim(), at = aMs_(r[1]) || 1, txt = String(r[2] || '').trim();
    const d = docs['sessions/' + id];
    if (d && txt && (!d.data.analyzedAt || d.data.analyzedAt <= at || !d.data.analysis)) {
      d.data.analysis = txt; d.data.status = 'done'; d.data.analyzedAt = at; d.at = Math.max(d.at, at);
    }
    if (r[3] && at > planAt) {
      docs['plan/next'] = { data: { type: String(r[3]), reason: String(r[4] || ''), objective: String(r[5] || ''), at: at }, at: at };
      planAt = at;
    }
  });
}

// ---------- lectura de rangos (Fitbit, notas, bandeja) ----------
function valores_(range) {
  const v = ss_().getRange(String(range)).getDisplayValues();
  while (v.length && v[v.length - 1].every(function (c) { return c === ''; })) v.pop();
  return v;
}

// ---------- petición para el chat de Claude ----------
function peticion_(id, texto) {
  const h = hoja_(PET, ['id']), partes = []; h.clearContents();
  for (let i = 0; i < texto.length; i += CHUNK) partes.push([texto.slice(i, i + CHUNK)]);
  const v = [[id], [f_(Date.now())]].concat(partes); hueco_(h, v.length);
  h.getRange(1, 1, v.length, 1).setNumberFormat('@').setValues(v);
}

// ---------- Google Calendar ----------
const CAL = 'Route';
/** Lo que hay en los calendarios que tienes marcados en Google. El de Route no: es una copia de lo que la app ya sabe. */
function agenda_(desde, hasta) {
  const a = new Date(desde + 'T00:00:00'), b = new Date(sumarDias_(hasta, 1) + 'T00:00:00'), mio = calRoute_(false), idMio = mio && mio.getId(), out = [];
  CalendarApp.getAllCalendars().forEach(function (c) {
    if (c.isHidden() || !c.isSelected() || c.getId() === idMio) return;
    c.getEvents(a, b).forEach(function (e) {
      if (e.getMyStatus() === CalendarApp.GuestStatus.NO) return; // invitaciones que has rechazado
      const dia = e.isAllDayEvent();
      out.push({ id: e.getId(), titulo: e.getTitle(), ini: (dia ? e.getAllDayStartDate() : e.getStartTime()).getTime(), fin: (dia ? e.getAllDayEndDate() : e.getEndTime()).getTime(), dia: dia, lugar: e.getLocation() || '', cal: c.getName() });
    });
  });
  return { eventos: out, copia: !!mio };
}
function calRoute_(crear) {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('CAL_ROUTE');
  let c = (id && CalendarApp.getCalendarById(id)) || CalendarApp.getOwnedCalendarsByName(CAL)[0] || null;
  if (!c && crear) c = CalendarApp.createCalendar(CAL, { description: 'Copia de lo que apuntas en Route, para que el móvil te avise. Se cambia en la app.', timeZone: TZ });
  if (c && c.getId() !== id) p.setProperty('CAL_ROUTE', c.getId());
  return c;
}
/**
 * Deja el calendario «Route» igual que la agenda de la app. Apunta en la pestaña CopiaCalendario qué ha copiado, para cambiar o quitar
 * solo lo suyo. Lo pasado no se toca. Con el ajuste «Copiar a Google» quitado, retira todas las copias.
 */
function copiarAgenda_(db) {
  const quiero = {}, hoy = diaDe_(Date.now()), h = hoja_(COP, COP_CAB), n = h.getLastRow(), hay = {};
  if ((dato_(db.mapa['settings/main']) || {}).copiaGoogle !== false) Object.keys(db.mapa).forEach(function (p) { const e = p.indexOf('agenda/') === 0 && dato_(db.mapa[p]); if (e && e.fecha) quiero[p.slice(7)] = e; });
  (n > 1 ? h.getRange(2, 1, n - 1, 4).getDisplayValues() : []).forEach(function (r) { if (r[0]) hay[r[0]] = { firma: r[1], evento: r[2], serie: r[3] === 'sí' }; });
  const f = function (id) { return firma_(JSON.stringify(quiero[id])); }, acabado = function (e) { return e.rep ? !!e.rep.hasta && e.rep.hasta < hoy : (e.hasta || e.fecha) < hoy; };
  const sobra = Object.keys(hay).filter(function (id) { return !quiero[id] || f(id) !== hay[id].firma; }), falta = Object.keys(quiero).filter(function (id) { return (!hay[id] || sobra.indexOf(id) >= 0) && !acabado(quiero[id]); });
  if (!sobra.length && !falta.length) return 0;
  const cal = calRoute_(falta.length > 0);
  try {
    sobra.forEach(function (id) { borrarCopia_(cal, hay[id]); delete hay[id]; });
    falta.forEach(function (id) { const x = crearCopia_(cal, quiero[id]); hay[id] = { firma: f(id), evento: x.getId(), serie: !!quiero[id].rep }; vestir_(x, quiero[id]); });
  } finally { // aunque se corte a medias, queda apuntado lo que sí se ha copiado: así no sale dos veces
    const v = Object.keys(hay).map(function (id) { return [id, hay[id].firma, hay[id].evento, hay[id].serie ? 'sí' : '']; });
    if (n > 1) h.getRange(2, 1, n - 1, 4).clearContent();
    if (v.length) { hueco_(h, 1 + v.length); h.getRange(2, 1, v.length, 4).setNumberFormat('@').setValues(v); }
  }
  return falta.length;
}
function cuando_(k, hora) { return new Date(k + 'T' + (hora || '00:00') + ':00'); }
function crearCopia_(cal, e) {
  const op = { location: e.lugar || '', description: (e.nota ? e.nota + '\n\n' : '') + 'Apuntado en Route. Cámbialo en la app: esta copia se actualiza sola.' }, ini = cuando_(e.fecha, e.hora);
  let fin = e.hora ? (e.fin ? cuando_(e.fecha, e.fin) : new Date(ini.getTime() + 3600000)) : null;
  if (fin && fin <= ini) fin = cuando_(sumarDias_(e.fecha, 1), e.fin);
  if (e.rep) {
    const D = CalendarApp.Weekday, S = [D.SUNDAY, D.MONDAY, D.TUESDAY, D.WEDNESDAY, D.THURSDAY, D.FRIDAY, D.SATURDAY];
    let r = CalendarApp.newRecurrence().addWeeklyRule().onlyOnWeekdays((e.rep.dias || []).map(function (d) { return S[d]; })).weekStartsOn(D.MONDAY).interval(e.rep.cada || 1);
    if (e.rep.hasta) r = r.until(cuando_(e.rep.hasta, '23:59'));
    (e.menos || []).forEach(function (k) { r = r.addDateExclusion(cuando_(k, e.hora)); });
    return e.hora ? cal.createEventSeries(e.titulo, ini, fin, r, op) : cal.createAllDayEventSeries(e.titulo, ini, r, op);
  }
  if (e.hora) return cal.createEvent(e.titulo, ini, fin, op);
  return e.hasta && e.hasta > e.fecha ? cal.createAllDayEvent(e.titulo, ini, cuando_(sumarDias_(e.hasta, 1)), op) : cal.createAllDayEvent(e.titulo, ini, op);
}
/** Avisos (en minutos antes) y color de cada tipo. En lo de todo el día se cuenta desde las doce de la noche: 240 es a las ocho de la tarde de la víspera.
    Lo corto, como un paseo, avisa justo antes: cinco minutos es lo mínimo que deja Google. */
function vestir_(x, e) {
  const C = CalendarApp.EventColor, T = { estudio: [[10], C.GREEN], examen: [[1440, 120], C.RED], reunion: [[60, 10], C.BLUE], entreno: [[30], C.ORANGE], otro: [[30], C.MAUVE] }, t = T[e.tipo] || T.otro, dura = e.hora && e.fin ? (cuando_(e.fecha, e.fin) - cuando_(e.fecha, e.hora)) / 60000 : 0, breve = t === T.otro && dura > 0 && dura <= 20;
  try { x.setColor(t[1]); x.removeAllReminders(); (breve ? [5] : e.hora ? t[0] : e.tipo === 'examen' ? [240] : []).forEach(function (m) { x.addPopupReminder(m); }); } catch (err) { console.warn('avisos', err); }
}
function borrarCopia_(cal, x) {
  try { const v = cal && (x.serie ? cal.getEventSeriesById(x.evento) : cal.getEventById(x.evento)); if (v) { if (x.serie) v.deleteEventSeries(); else v.deleteEvent(); } }
  catch (e) { console.warn('ya no estaba', e); } // borrado a mano en Google
}

// ---------- copia legible en Sesiones y Series ----------
function f_(t) { return t ? Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd HH:mm') : ''; }
function v_(x) { return x == null ? '' : x; }
function e1_(kg, r) { return kg * (1 + r / 30); }
function ids_(h) { const n = h.getLastRow(); return n > 1 ? h.getRange(2, 1, n - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : []; }
/** Quita las filas de una sesión, de abajo arriba y por bloques. */
function quitarFilas_(h, id) {
  const ids = ids_(h); let i = ids.length - 1;
  while (i >= 0) {
    if (ids[i] !== id) { i--; continue; }
    let j = i; while (j - 1 >= 0 && ids[j - 1] === id) j--;
    h.deleteRows(j + 2, i - j + 1); i = j - 1;
  }
}
/** Un entreno borrado en la app tampoco debe contar en lo que lee Claude. */
function quitarEspejo_(id) { ['Sesiones', 'Series'].forEach(function (n) { const h = ss_().getSheetByName(n); if (h) quitarFilas_(h, id); }); }
function espejoSesion_(id, s) {
  const ss = ss_(), c = s.checkin || {}, rest = {};
  Object.keys(s).forEach(function (k) { if (['analysis', 'preguntas', 'respuestas', 'fitbit', 'backedUp'].indexOf(k) < 0) rest[k] = s[k]; });
  const qa = (s.preguntas || []).map(function (q, i) { return 'P: ' + q + '\nR: ' + ((s.respuestas || [])[i] || ''); }).join('\n');
  const ses = [id, v_(s.type), f_(s.startedAt), f_(s.endedAt), s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : '', v_(s.status), s.source || 'app',
    v_(c.caf), v_(c.cafTipo), v_(c.cafMg), v_(c.cafHora), v_(c.energy), '', (c.pains || []).join(', '), v_(s.notes), f_(s.analyzedAt),
    ((qa ? qa + '\n\n' : '') + (s.analysis || '')).slice(0, 49000), JSON.stringify(rest).slice(0, 49000)];
  const hs = ss.getSheetByName('Sesiones');
  if (hs) { const ids = ids_(hs), i = ids.indexOf(id), fila = i >= 0 ? i + 2 : hs.getLastRow() + 1; hueco_(hs, fila, ses.length); hs.getRange(fila, 1, 1, ses.length).setNumberFormat('@').setValues([ses]); }
  const hr = ss.getSheetByName('Series'); if (!hr) return;
  const day = diaDe_(s.startedAt), series = [];
  (s.exercises || []).forEach(function (e, i) {
    (e.sets || []).forEach(function (st, j) {
      const t = st.tags || {};
      series.push([id, day, i + 1, e.name, j + 1, st.at ? Utilities.formatDate(new Date(st.at), TZ, 'HH:mm') : '', +st.kg || 0, +st.reps || 0,
        t.rir != null && t.rir !== false ? t.rir : '', t.fallo ? 'sí' : '', t.ftec ? 'sí' : '', v_(t.parcial), v_(t.asistida),
        t.drop ? v_(t.drop.kg) : '', t.drop ? v_(t.drop.reps) : '', +st.reps > 0 && +st.reps <= 12 ? Math.round(e1_(+st.kg, +st.reps) * 10) / 10 : '']);
    });
  });
  quitarFilas_(hr, id);
  if (series.length) { const n = hr.getLastRow(); hueco_(hr, n + series.length, series[0].length); hr.getRange(n + 1, 1, series.length, series[0].length).setValues(series); }
}

// ---------- nutrición y hábitos (aún sin pantalla en la app) ----------
// Comidas: las escribe Claude a partir de una foto del plato o de la etiqueta.
// Habitos: diario tipo WHOOP (alcohol, pantallas, estrés…), sí/no o número.
// Impactos: asociación entre lo que haces un día y el sueño y la recuperación de esa noche.

function tabla_(nombre) {
  const h = ss_().getSheetByName(nombre); if (!h || h.getLastRow() < 2) return [];
  const v = h.getDataRange().getDisplayValues(); const cab = v[0];
  return v.slice(1).filter(function (r) { return r[0]; }).map(function (r) { const o = {}; cab.forEach(function (c, i) { o[c] = r[i]; }); return o; });
}
function hm_(s) { const m = String(s || '').match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : NaN; }
function num2_(x) { const v = parseFloat(String(x).replace(',', '.')); return isNaN(v) ? NaN : v; }
function sumarDias_(fecha, n) { const d = new Date(fecha + 'T12:00:00'); d.setDate(d.getDate() + n); return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function diaDe_(t) { return Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd'); }
function minDe_(t) { const s = Utilities.formatDate(new Date(t), TZ, 'HH:mm'); return hm_(s); }

/** Comidas agrupadas por día, para la app (docs comidas/AAAA-MM-DD). */
function comidasPorDia_() {
  const out = {};
  tabla_(COM).forEach(function (c) {
    const d = out[c.fecha] || (out[c.fecha] = { items: [], kcal: 0, prot: 0, carb: 0, grasa: 0 });
    d.items.push(c);
    ['kcal', 'prot', 'carb', 'grasa'].forEach(function (k, i) { const v = num2_(c[['kcal', 'prot_g', 'carb_g', 'grasa_g'][i]]); if (!isNaN(v)) d[k] += v; });
  });
  return out;
}

// cuantil 97,5 % de la t de Student (aproximado) para el IC del 95 %
function t975_(df) {
  const tab = { 1: 12.71, 2: 4.30, 3: 3.18, 4: 2.78, 5: 2.57, 6: 2.45, 7: 2.36, 8: 2.31, 9: 2.26, 10: 2.23, 12: 2.18, 15: 2.13, 20: 2.09, 25: 2.06, 30: 2.04, 40: 2.02, 60: 2.00, 120: 1.98 };
  const ks = Object.keys(tab).map(Number).sort(function (a, b) { return a - b; });
  for (let i = 0; i < ks.length; i++) if (df <= ks[i]) return tab[ks[i]];
  return 1.96;
}
function media_(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
function var_(a) { const m = media_(a); return a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1); }

/**
 * Para cada conducta con al menos 5 días "sí" y 5 "no" en los últimos 90 días (el mismo mínimo que usa WHOOP),
 * compara el sueño y la recuperación de esa noche entre los días sí y los días no.
 * Es una asociación con pocos datos: no demuestra causa. Escribe la pestaña Impactos.
 */
function impactos_() {
  const diario = {}; tabla_('Diario').forEach(function (r) { diario[r.fecha] = r; });
  const docs = todo_(); const dias = {};
  const f = function (d) { return dias[d] || (dias[d] = {}); };
  // comidas: lo comido antes de las 04:00 cuenta para el día anterior
  tabla_(COM).forEach(function (c) {
    let d = c.fecha, m = hm_(c.hora); if (isNaN(m)) return; if (m < 240) { d = sumarDias_(d, -1); m += 1440; }
    const x = f(d); x.ultima = Math.max(x.ultima || 0, m); x.nCom = (x.nCom || 0) + 1;
    const k = num2_(c.kcal); if (!isNaN(k)) x.kcal = (x.kcal || 0) + k;
    const p = num2_(c.prot_g); if (!isNaN(p)) x.prot = (x.prot || 0) + p;
  });
  // la noche que empieza el día D es la fila de Diario de D+1
  Object.keys(diario).forEach(function (d1) {
    const r = diario[d1]; let ini = hm_(r.inicio_sueno); if (isNaN(ini)) return; if (ini < 720) ini += 1440;
    f(sumarDias_(d1, -1)).dormir = ini;
  });
  Object.keys(docs).forEach(function (p) {
    const d = docs[p].data;
    if (/^sessions\//.test(p) && d && d.startedAt) {
      const x = f(diaDe_(d.startedAt)); x.entreno = true;
      if (d.endedAt) { let e = minDe_(d.endedAt); if (diaDe_(d.endedAt) !== diaDe_(d.startedAt)) e += 1440; x.finEntreno = e; }
      const c = d.checkin || {};
      if (c.caf === 'No') x.cafNo = true; else if (c.caf === 'Sí' && !isNaN(hm_(c.cafHora))) x.cafMin = Math.max(x.cafMin || 0, hm_(c.cafHora));
    }
    if (/^batido\//.test(p)) f(p.slice(7)).batido = true;
  });
  tabla_(HAB).forEach(function (h) {
    const v = String(h.valor || '').trim().toLowerCase(); const x = f(h.fecha); x.hab = x.hab || {};
    x.hab[h.habito] = /^(s[ií]|si|1|true|x)$/.test(v) ? true : /^(no|0|false)$/.test(v) ? false : num2_(v);
  });
  // umbrales personales (mediana) para las cantidades
  const med = function (k) { const a = Object.keys(dias).map(function (d) { return dias[d][k]; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; }); return a.length ? a[Math.floor(a.length / 2)] : NaN; };
  const mk = med('kcal'), mp = med('prot');
  const conductas = {
    'Última comida a menos de 3 h de dormir': function (x) { return x.ultima != null && x.dormir != null ? x.dormir - x.ultima < 180 : null; },
    'Entreno ese día': function (x) { return x.dormir != null ? !!x.entreno : null; },
    'Entreno que acaba a menos de 3 h de dormir': function (x) { return x.dormir != null ? (x.finEntreno != null && x.dormir - x.finEntreno < 180) : null; },
    'Café después de las 15:00': function (x) { return x.cafMin != null ? x.cafMin >= 900 : x.cafNo ? false : null; },
    'Batido': function (x) { return x.dormir != null ? !!x.batido : null; },
    'Calorías por encima de tu mediana': function (x) { return x.kcal > 0 && x.nCom >= 3 && !isNaN(mk) ? x.kcal > mk : null; },
    'Proteína por encima de tu mediana': function (x) { return x.prot > 0 && x.nCom >= 3 && !isNaN(mp) ? x.prot > mp : null; }
  };
  const habs = {}; Object.keys(dias).forEach(function (d) { Object.keys(dias[d].hab || {}).forEach(function (h) { if (typeof dias[d].hab[h] === 'boolean') habs[h] = 1; }); });
  Object.keys(habs).forEach(function (h) { conductas[h] = function (x) { return x.hab && typeof x.hab[h] === 'boolean' ? x.hab[h] : null; }; });
  const resultados = {
    'Sueño (min)': function (r) { return num2_(r.sueno_min); },
    'VFC (ms)': function (r) { return num2_(r.vfc_ms); },
    'FC en reposo': function (r) { return num2_(r.fc_reposo); },
    'Recuperación': function (r) { return num2_(r.recuperacion); }
  };
  const desde = sumarDias_(diaDe_(Date.now()), -90);
  const filas = []; const ahora = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  Object.keys(conductas).forEach(function (nom) {
    Object.keys(resultados).forEach(function (res) {
      const si = [], no = [];
      Object.keys(dias).forEach(function (d) {
        if (d < desde) return; const r = diario[sumarDias_(d, 1)]; if (!r) return;
        const b = conductas[nom](dias[d]); if (b === null || b === undefined) return;
        const y = resultados[res](r); if (isNaN(y) || y <= 0 && res !== 'Recuperación') return;
        (b ? si : no).push(y);
      });
      if (si.length < 5 || no.length < 5) { filas.push([ahora, nom, res, si.length, no.length, '', '', '', '', '', 'faltan datos (mínimo 5 sí y 5 no en 90 días)']); return; }
      const ms = media_(si), mn = media_(no), vs = var_(si) / si.length, vn = var_(no) / no.length;
      const se = Math.sqrt(vs + vn), df = Math.pow(vs + vn, 2) / (vs * vs / (si.length - 1) + vn * vn / (no.length - 1));
      const dif = ms - mn, t = t975_(Math.floor(df)), lo = dif - t * se, hi = dif + t * se;
      const r1 = function (v) { return Math.round(v * 10) / 10; };
      filas.push([ahora, nom, res, si.length, no.length, r1(ms), r1(mn), r1(dif), r1(lo), r1(hi), lo > 0 || hi < 0 ? 'diferencia probable (asociación, no causa)' : 'sin señal clara']);
    });
  });
  const h = hoja_(IMP, IMP_CAB);
  if (h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, 11).clearContent();
  if (filas.length) { hueco_(h, 1 + filas.length); h.getRange(2, 1, filas.length, 11).setValues(filas); }
  return filas;
}

/** Ejecútalo a mano desde el editor para probar el análisis de impactos. */
function calcularImpactos() { const f = impactos_(); Logger.log(f.length + ' filas en Impactos'); }

// ---------- pesajes leídos de la foto de la báscula (los escribe Claude en PesosFoto) ----------
// fecha | hora | momento | kg | grasa_pct | musculo_kg | agua_pct | otros | notas
function pesosFoto_(docs) {
  tabla_('PesosFoto').forEach(function (r) {
    const kg = num2_(r.kg); if (isNaN(kg) || !r.fecha) return;
    const at = aMs_(r.fecha + ' ' + (r.hora || '12:00'));
    const id = 'weights/f' + r.fecha.replace(/-/g, '') + String(r.hora || '').replace(':', '');
    const d = { kg: kg, at: at, source: 'foto', momento: r.momento || '' };
    ['grasa_pct', 'musculo_kg', 'agua_pct'].forEach(function (k, i) { const v = num2_(r[k]); if (!isNaN(v)) d[['grasa', 'musculo', 'agua'][i]] = v; });
    if (r.otros) d.otros = r.otros;
    docs[id] = { data: d, at: at };
  });
}
