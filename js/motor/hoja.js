// Lo que se lee de la hoja aparte de los documentos: la Fitbit, la bandeja de los chats y Google Calendar.
// Son copias para mirar: si no llegan, se enseña la última y se dice de cuándo es.
import { api, rango, token } from '../nucleo/api.js';
import * as D from '../datos.js';
import { leerBandeja, sinVer, deRaices, PESTANA } from '../logica/bandeja.js';
import { pintarPronto } from '../nucleo/pintar.js';
import { clave, sumarDias, aMs } from '../nucleo/util.js';
import { recuerda, recordar } from '../nucleo/memoria.js';

let pre = 'route', fit = {}, fitEn = 0, cargando = false, control = {}; let bandeja = [], bandejaEn = 0, hayBandeja = null; let googleEn = 0;
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(pre + k) || 'null') ?? d; } catch (e) { return d; } };
const deja = (k, v) => { try { localStorage.setItem(pre + k, JSON.stringify(v)); } catch (e) { try { localStorage.removeItem(pre + k); } catch (x) {} } };

export function abrirCopias(prefijo) {
  pre = prefijo; fit = lee('.fit.v1', {}); control = lee('.control.v1', {}); D.ponerFitbit(fit); const b = lee('.bandeja.v1', null); if (b) { bandeja = b; hayBandeja = true; }
  const g = lee('.google.v1', null); if (g) D.ponerGoogle(g);
}

// ---------- Fitbit ----------
export const diaFitbit = (k) => fit[k] || null;
export const cargandoFitbit = () => cargando;
export async function traerFitbit(yaMismo = false) {
  if (cargando || !token() || (!yaMismo && Date.now() - fitEn < 10 * 60000)) return; cargando = true;
  const [d, c] = await Promise.allSettled([rango('Diario!A1:AT800'), rango('Control!A1:B12')]);
  if (d.status === 'fulfilled' && d.value.length) {
    const h = d.value[0], m = {}; for (const r of d.value.slice(1)) { if (!r[0]) continue; const o = {}; h.forEach((k, i) => { if (r[i] !== '' && r[i] != null) o[k] = r[i]; }); m[r[0]] = o; }
    fit = m; fitEn = Date.now(); D.ponerFitbit(m); deja('.fit.v1', m);
  }
  if (c.status === 'fulfilled') { control = Object.fromEntries(c.value.filter((r) => r[0]).map((r) => [r[0], r[1]])); deja('.control.v1', control); }
  cargando = false; pintarPronto();
}
/** Cuándo llegó por última vez algo de la pulsera, en ms; 0 si no se sabe. */
export function ultimaSync() { const m = String(control.ultima_sync || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/); return m ? aMs(m[1] + '-' + m[2] + '-' + m[3], m[4] + ':' + m[5]) : 0; }
/** ¿La sincronización está parada? Normalmente llega cada 15 minutos; más de un día es que algo se ha roto. */
export const fitbitParada = (ahora = Date.now()) => { const u = ultimaSync(); return u > 0 && ahora - u > 26 * 3600000 ? u : 0; };

// ---------- bandeja de los chats ----------
export async function traerBandeja(yaMismo = false) {
  if (!token() || (!yaMismo && Date.now() - bandejaEn < 5 * 60000)) return; bandejaEn = Date.now();
  try { const filas = await rango(PESTANA + '!A1:G600'); hayBandeja = true; bandeja = leerBandeja(filas, D.ramas()); deja('.bandeja.v1', bandeja); } catch (e) { if (e && !['offline', 'timeout', 'token', 'servidor'].includes(e.code)) hayBandeja = false; } // la pestaña aún no existe
  pintarPronto();
}
export const todosLosAvisos = () => sinVer(bandeja, D.vistosBandeja());
/** Lo que se acepta en Mente: lo suyo por lo que es, y todo lo que mande uno de los chats que tienes puestos ahí. */
const enMente = (a) => deRaices(a) || (D.rama(a.rama) || {}).parte === 'raices';
export const avisosBandeja = () => todosLosAvisos().filter((a) => !enMente(a));
export const avisosRaices = () => todosLosAvisos().filter(enMente);
export const existeBandeja = () => hayBandeja;

// ---------- Google Calendar (solo con el servidor nuevo) ----------
export async function traerGoogle(yaMismo = false) {
  if (!token() || recuerda('sinGoogle') > Date.now() - 86400000 || (!yaMismo && Date.now() - googleEn < 15 * 60000)) return; googleEn = Date.now();
  try { const hoy = clave(), r = await api({ action: 'agenda', desde: sumarDias(hoy, -31), hasta: sumarDias(hoy, 120) }, 40000); D.ponerGoogle(r.eventos || []); deja('.google.v1', r.eventos || []); recordar('sinGoogle', null); recordar('conGoogle', 1); pintarPronto(); } catch (e) { if (e && ['action', 'calendario'].includes(e.code)) { recordar('sinGoogle', Date.now()); recordar('conGoogle', null); } } // servidor de siempre, o sin permiso: se vuelve a probar mañana
}
export const hayGoogle = () => !!recuerda('conGoogle');
