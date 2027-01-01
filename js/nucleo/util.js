// Utilidades sin estado: textos, números y fechas. Nada de aquí toca la pantalla ni los datos.
export const DIA = 86400000;
export const MIN = 60000;
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIA1 = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
export const DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const HTML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Texto listo para meter en HTML. Todo lo que venga de datos pasa por aquí. */
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => HTML[c]);
export const mayus = (s) => { const t = String(s || ''); return t.charAt(0).toUpperCase() + t.slice(1); };
/** Para comparar textos sin que importen mayúsculas, tildes ni espacios de más. */
export const plano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');

const formatos = {};
export function num(n, dec = 1) {
  if (n == null || n === '' || Number.isNaN(+n)) return '–';
  const f = formatos[dec] || (formatos[dec] = new Intl.NumberFormat('es-ES', { maximumFractionDigits: dec }));
  return f.format(+n).replace('-', '−');
}
export const pct = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1).replace('.', ',') + '\u00a0%'; // con espacio duro, para que el % no caiga solo a otra línea
export const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
/** Lee un número escrito a mano, con coma o con punto. */
export const aNum = (s) => { const v = parseFloat(String(s ?? '').replace(',', '.')); return Number.isNaN(v) ? null : v; };
export const entre = (v, a, b) => Math.min(b, Math.max(a, v));

const p2 = (n) => String(n).padStart(2, '0');
/** Día local como AAAA-MM-DD. */
export const clave = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
export const esClave = (k) => /^\d{4}-\d{2}-\d{2}$/.test(String(k || ''));
/** De AAAA-MM-DD (y HH:MM) a milisegundos, en la hora del móvil. */
export function aMs(k, hora = '12:00') {
  const [a, m, d] = String(k).split('-').map(Number); const [h, mi] = String(hora || '12:00').split(':').map(Number);
  return new Date(a, m - 1, d, h || 0, mi || 0, 0, 0).getTime();
}
export const sumarDias = (k, n) => { const [a, m, d] = k.split('-').map(Number); return clave(new Date(a, m - 1, d + n, 12).getTime()); };
/** Días de calendario de a hasta b (los dos AAAA-MM-DD). */
export const diasEntre = (a, b) => Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / DIA);
const ymd = (k) => { const [a, m, d] = k.split('-').map(Number); return [a, m - 1, d]; };
export const diaSemana = (k) => { const [a, m, d] = k.split('-').map(Number); return new Date(a, m - 1, d, 12).getDay(); };
/** Lunes de la semana de ese día. */
export const lunesDe = (k) => sumarDias(k, -((diaSemana(k) + 6) % 7));

export const hhmm = (t) => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
export const minDe = (hora) => { const m = String(hora || '').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
export const horaDe = (min) => p2(Math.floor((((min % 1440) + 1440) % 1440) / 60)) + ':' + p2((((min % 1440) + 1440) % 1440) % 60);
export const durTxt = (ms) => { const m = Math.max(0, Math.round(ms / MIN)); if (m < 60) return m + ' min'; const r = m % 60; return Math.floor(m / 60) + ' h' + (r ? ' ' + r + ' min' : ''); };
/** Cuenta atrás: 24:59, o 1:05:00 si pasa de una hora. */
export function reloj(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return (h ? h + ':' + p2(m) : String(m)) + ':' + p2(s % 60);
}
export const fechaCorta = (t) => { const d = new Date(t); return d.getDate() + ' ' + MES3[d.getMonth()]; };
export const fechaLarga = (t) => { const d = new Date(t); return mayus(DIAS[d.getDay()]) + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()]; };
/** «hoy», «mañana», «el lunes 4», «el 15 ene»… según lo lejos que esté. */
export function diaTxt(k, hoy = clave()) {
  const n = diasEntre(hoy, k);
  if (n === 0) return 'hoy'; if (n === 1) return 'mañana'; if (n === -1) return 'ayer';
  const [a, m, d] = k.split('-').map(Number);
  if (n > 1 && n < 7) return 'el ' + DIAS[diaSemana(k)] + ' ' + d;
  return 'el ' + d + ' ' + MES3[m - 1] + (a !== +hoy.slice(0, 4) && Math.abs(n) > 200 ? ' ' + a : '');
}
export function faltaTxt(ms) {
  if (ms <= 0) return 'ahora';
  const m = Math.ceil(ms / MIN); if (m < 60) return 'en ' + m + ' min';
  if (m < 600) { const r = m % 60; return 'en ' + Math.floor(m / 60) + ' h' + (r ? ' ' + r + ' min' : ''); }
  return 'en ' + Math.round(m / 60) + ' h';
}
export function haceTxt(t, ahora = Date.now()) {
  const m = Math.floor((ahora - t) / MIN); if (m < 1) return 'ahora mismo'; if (m < 60) return 'hace ' + m + ' min';
  const h = Math.floor(m / 60); if (h < 24) return 'hace ' + h + ' h';
  const d = diasEntre(clave(t), clave(ahora)); return d <= 1 ? 'ayer' : 'hace ' + d + ' días';
}

export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const clonar = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
export const igual = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
export const media = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
export const suma = (a, f = (x) => x) => a.reduce((s, x) => s + (+f(x) || 0), 0);

/** Firma corta de un texto, para saber si algo ha cambiado sin mandarlo entero. La calcula igual el servidor. */
export function firma(txt) {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b + c, 0x85ebca6b) >>> 0; b ^= b >>> 13; }
  return txt.length.toString(36) + '.' + a.toString(36) + '.' + (b >>> 0).toString(36);
}
