// Una nube de mentira: lo justo de Google Sheets, Calendar y compañía para ejecutar servidor/Code.gs en este ordenador.
// Es estricta a propósito: escribir fuera de la cuadrícula o con un tamaño que no cuadra da error, como puede darlo la de verdad.
import vm from 'node:vm';
import { randomUUID, createHash, createHmac } from 'node:crypto';

process.env.TZ = 'Europe/Madrid'; // la zona horaria del proyecto de Apps Script

const letras = (t) => [...t].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);

class Hoja {
  constructor(nombre, { filas = 1000, columnas = 26, datos = [] } = {}) { this.nombre = nombre; this.filas = Math.max(filas, datos.length); this.columnas = columnas; this.v = datos.map((r) => [...r]); this.f = new Map(); }
  getLastRow() { for (let i = this.v.length; i > 0; i--) if ((this.v[i - 1] || []).some((c) => c !== '' && c != null)) return i; return 0; }
  getLastColumn() { return this.v.reduce((m, r) => { for (let j = (r || []).length; j > m; j--) if (r[j - 1] !== '' && r[j - 1] != null) return j; return m; }, 0); }
  getMaxRows() { return this.filas; }
  getMaxColumns() { return this.columnas; }
  setFrozenRows() {}
  insertRowsAfter(d, n) { this.v.splice(d, 0, ...Array.from({ length: this.v.length > d ? n : 0 }, () => [])); this.filas += n; }
  insertColumnsAfter(d, n) { this.columnas += n; }
  deleteRow(i) { this.deleteRows(i, 1); }
  deleteRows(i, n) { if (i < 1 || i + n - 1 > this.filas) throw new Error('Esas filas están fuera de los límites.'); this.v.splice(i - 1, n); this.filas -= n; }
  clearContents() { this.v = []; }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  getRange(a, b = 1, c = 1, d = 1) {
    if (typeof a === 'string') return rango(this, a);
    if (a < 1 || b < 1 || c < 1 || d < 1 || a + c - 1 > this.filas || b + d - 1 > this.columnas) throw new Error('Las coordenadas del intervalo están fuera de las dimensiones de la hoja.');
    return new Rango(this, a, b, c, d);
  }
}
function rango(h, t) {
  const m = t.match(/^([A-Z]+)(\d+):([A-Z]+)(\d*)$/); if (!m) throw new Error('No se ha encontrado el intervalo');
  const a = +m[2], b = letras(m[1]), hasta = Math.min(h.filas, m[4] ? +m[4] : h.filas); return new Rango(h, a, b, Math.max(1, hasta - a + 1), Math.min(h.columnas, letras(m[3])) - b + 1);
}
class Rango {
  constructor(h, a, b, c, d) { Object.assign(this, { h, a, b, c, d }); }
  getValues() { return Array.from({ length: this.c }, (_, i) => Array.from({ length: this.d }, (_, j) => (this.h.v[this.a - 1 + i] || [])[this.b - 1 + j] ?? '')); }
  getDisplayValues() { return this.getValues().map((r) => r.map(String)); }
  #formato(i, j, f) { this.h.f.set(this.a + i + ',' + (this.b + j), f); }
  setNumberFormat(f) { for (let i = 0; i < this.c; i++) for (let j = 0; j < this.d; j++) this.#formato(i, j, f); return this; }
  setNumberFormats(l) { this.#cuadra(l); l.forEach((r, i) => r.forEach((f, j) => this.#formato(i, j, f))); return this; }
  #cuadra(l) { if (l.length !== this.c || l.some((r) => r.length !== this.d)) throw new Error(`Los datos son de ${l.length}×${(l[0] || []).length} y el intervalo, de ${this.c}×${this.d}.`); }
  setValues(l) {
    this.#cuadra(l); l.forEach((r, i) => {
      const y = this.a - 1 + i; while (this.h.v.length <= y) this.h.v.push([]); const fila = this.h.v[y]; while (fila.length < this.b - 1) fila.push('');
      r.forEach((x, j) => { // sin formato de texto, la hoja interpreta: «=…» es una fórmula y «12», un número
        const texto = this.h.f.get(this.a + i + ',' + (this.b + j)) === '@'; if (typeof x === 'string' && x.length > 50000) throw new Error('La celda supera los 50.000 caracteres.'); if (x instanceof Object) throw new Error('Valor no admitido');
        fila[this.b - 1 + j] = !texto && typeof x === 'string' && x.startsWith('=') ? '#ERROR!' : !texto && typeof x === 'string' && /^-?\d+(\.\d+)?$/.test(x) ? +x : texto ? String(x) : x;
      });
    }); return this;
  }
  setValue(x) { return this.setValues([[x]]); }
  clearContent() { return this.setValues(Array.from({ length: this.c }, () => Array(this.d).fill(''))); }
}

/** Un evento o una serie. Apunta todo lo que se le hace, para poder comprobarlo. */
class Evento {
  constructor(cal, o) { this.cal = cal; this.o = { avisos: ['por defecto'], ...o, id: 'ev' + randomUUID().slice(0, 8) + '@google.com' }; cal.eventos.push(this); }
  getId() { return this.o.id; } getTitle() { return this.o.titulo; } isAllDayEvent() { return !!this.o.dia; }
  getStartTime() { return this.o.ini; } getEndTime() { return this.o.fin; } getAllDayStartDate() { return this.o.ini; } getAllDayEndDate() { return this.o.fin; }
  getLocation() { return (this.o.op || {}).location || this.o.lugar || ''; } getMyStatus() { return this.o.estado || 'OWNER'; }
  setColor(c) { this.o.color = c; return this; } removeAllReminders() { this.o.avisos = []; return this; }
  addPopupReminder(m) { if (m < 5 || m > 40320) throw new Error('Aviso fuera de rango'); this.o.avisos.push(m); return this; }
  #quitar() { const i = this.cal.eventos.indexOf(this); if (i < 0) throw new Error('El evento no existe o ya se ha eliminado.'); this.cal.eventos.splice(i, 1); }
  deleteEvent() { this.#quitar(); } deleteEventSeries() { this.#quitar(); }
}
class Regla { // una repetición: los nombres de los métodos son los de Google
  constructor() { this.r = { sin: [] }; }
  addWeeklyRule() { this.r.cada = 'semana'; return this; } onlyOnWeekdays(d) { if (!d.length || d.some((x) => !x)) throw new Error('Día no válido'); this.r.dias = d; return this; } weekStartsOn(d) { this.r.empieza = d; return this; } interval(n) { this.r.salto = n; return this; } until(d) { this.r.hasta = d; return this; } addDateExclusion(d) { this.r.sin.push(d); return this; }
}
class Calendario {
  constructor({ nombre, id = 'cal' + randomUUID().slice(0, 8), mio = true, oculto = false, marcado = true, eventos = [] }) { Object.assign(this, { nombre, id, mio, oculto, marcado, eventos: [] }); eventos.forEach((e) => new Evento(this, e)); }
  getId() { return this.id; } getName() { return this.nombre; } isHidden() { return this.oculto; } isSelected() { return this.marcado; } isOwnedByMe() { return this.mio; }
  getEvents(a, b) { return this.eventos.filter((e) => e.o.ini < b && e.o.fin > a); }
  getEventById(id) { return this.eventos.find((e) => e.o.id === id) || null; } getEventSeriesById(id) { return this.getEventById(id); }
  createEvent(titulo, ini, fin, op) { if (!(fin > ini)) throw new Error('El evento acaba antes de empezar.'); return new Evento(this, { titulo, ini, fin, op }); }
  createAllDayEvent(titulo, ini, x, y) { const fin = x && x.getTime ? x : new Date(ini.getTime() + 86400000), op = x && x.getTime ? y : x; return new Evento(this, { titulo, ini, fin, dia: true, op }); }
  createEventSeries(titulo, ini, fin, regla, op) { return new Evento(this, { titulo, ini, fin, regla: regla.r, op }); }
  createAllDayEventSeries(titulo, ini, regla, op) { return new Evento(this, { titulo, ini, fin: new Date(ini.getTime() + 86400000), dia: true, regla: regla.r, op }); }
}

const partes = (d, tz) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((p) => [p.type, p.value]));

/** hojas: {nombre: {filas, columnas, datos: [[…]]}} */
export function nube({ hojas = {}, propiedades = { ROUTE_TOKEN: 'clavedeprueba' }, calendarios = null } = {}) {
  const n = { hojas: new Map(Object.entries(hojas).map(([k, o]) => [k, new Hoja(k, o)])), prop: { ...propiedades }, cal: calendarios && calendarios.map((c) => new Calendario(c)), registro: [], cerrojo: 0, llamadas: [], contesta: () => 201, disparadores: [], adelanto: 0, alDormir: null };
  /** El reloj de la nube: dormir no espera de verdad, lo adelanta. */
  class Fecha extends Date { constructor(...a) { super(...(a.length ? a : [Fecha.now()])); } static now() { return Date.now() + n.adelanto; } }
  const bytes = (b) => { if (!Array.isArray(b) && Object.prototype.toString.call(b) !== '[object Array]') throw new Error('No es una lista de bytes'); return Buffer.from(b.map((x) => { if (!Number.isInteger(x) || x < -128 || x > 127) throw new Error('Byte fuera de rango: ' + x); return x & 255; })); }, conSigno = (b) => [...b].map((x) => (x > 127 ? x - 256 : x));
  const sinPermiso = () => { throw new Error('No tienes permiso para llamar a CalendarApp.'); };
  const libro = { getSheetByName: (k) => n.hojas.get(k) || null, insertSheet: (k) => { const h = new Hoja(k); n.hojas.set(k, h); return h; }, getRange: (t) => { const i = t.lastIndexOf('!'), h = n.hojas.get(t.slice(0, i).replace(/^'|'$/g, '')); if (!h) throw new Error('No se ha encontrado el intervalo'); return rango(h, t.slice(i + 1)); } };
  n.contexto = {
    SpreadsheetApp: { openById: () => libro, flush() {} },
    Date: Fecha,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => n.prop[k] ?? null, setProperty: (k, v) => { if (String(v).length > 9000) throw new Error('La propiedad pasa de 9 kB.'); n.prop[k] = String(v); }, deleteProperty: (k) => { delete n.prop[k]; } }) },
    UrlFetchApp: { fetch: (url, o) => { const r = { url, ...o, en: Fecha.now() }; n.llamadas.push(r); const c = n.contesta(r); if (c instanceof Error) throw c; return { getResponseCode: () => c }; } },
    ScriptApp: { getProjectTriggers: () => [...n.disparadores], deleteTrigger: (t) => { n.disparadores = n.disparadores.filter((x) => x !== t); }, newTrigger: (f) => ({ timeBased: () => ({ everyMinutes: (m) => ({ create: () => { if (![1, 5, 10, 15, 30].includes(m)) throw new Error('Minutos no válidos'); const t = { getHandlerFunction: () => f, m }; n.disparadores.push(t); return t; } }) }) }) },
    LockService: { getScriptLock: () => ({ waitLock() { if (n.cerrojo) throw new Error('cerrojo ocupado'); n.cerrojo = 1; }, releaseLock() { n.cerrojo = 0; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ texto: t, setMimeType() { return this; } }) },
    Utilities: { getUuid: () => randomUUID(), DigestAlgorithm: { SHA_256: 'sha256' }, computeDigest: (a, b) => conSigno(createHash(a).update(bytes(b)).digest()), computeHmacSha256Signature: (v, k) => conSigno(createHmac('sha256', bytes(k)).update(bytes(v)).digest()), base64EncodeWebSafe: (b) => bytes(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      sleep: (ms) => { if (ms > 300000) throw new Error('Como mucho, cinco minutos.'); if (n.cerrojo) throw new Error('Dormido con el cerrojo echado'); n.adelanto += ms; if (n.alDormir) n.alDormir(ms); },
       formatDate: (d, tz, f) => { const p = partes(d, tz); return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute); } },
    Logger: { log: (t) => n.registro.push(String(t)) },
    console: { log() {}, warn: (...a) => n.registro.push('aviso: ' + a.map((x) => (x && x.message) || x).join(' ')), error: (...a) => n.registro.push('error: ' + a.map(String).join(' ')) },
    CalendarApp: n.cal ? {
      Weekday: Object.fromEntries(['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'].map((d) => [d, d])), EventColor: Object.fromEntries(['PALE_BLUE', 'PALE_GREEN', 'MAUVE', 'PALE_RED', 'YELLOW', 'ORANGE', 'CYAN', 'GRAY', 'BLUE', 'GREEN', 'RED'].map((c, i) => [c, String(i + 1)])), GuestStatus: { NO: 'NO', YES: 'YES', MAYBE: 'MAYBE', INVITED: 'INVITED', OWNER: 'OWNER' },
      getAllCalendars: () => n.cal, getCalendarById: (id) => n.cal.find((c) => c.id === id) || null, getOwnedCalendarsByName: (t) => n.cal.filter((c) => c.mio && c.nombre.toLowerCase() === t.toLowerCase()), createCalendar: (nombre) => { const c = new Calendario({ nombre }); n.cal.push(c); return c; }, newRecurrence: () => new Regla(),
    } : new Proxy({}, { get: () => sinPermiso }),
  };
  return n;
}

/** Carga un Code.gs en esa nube. `pedir` hace lo mismo que una petición de la app. Cada petición arranca el programa de cero, como en Google. */
export function cargar(codigo, n) {
  const guion = new vm.Script(codigo.replace("'__SHEET_ID__'", "'HOJA_DE_PRUEBA'"), { filename: 'Code.gs' }), arranca = () => { const c = vm.createContext({ ...n.contexto }); guion.runInContext(c); return c; };
  return { pedir: (cuerpo) => JSON.parse(arranca().doPost({ postData: { contents: JSON.stringify({ token: n.prop.ROUTE_TOKEN, ...cuerpo }) } }).texto), llamar: (f, ...a) => arranca()[f](...a), n };
}
export const deBase = (docs) => [['path', 'updatedAt', 'json'], ...Object.entries(docs).map(([p, d]) => [p, d.at, JSON.stringify(d.data)])];
