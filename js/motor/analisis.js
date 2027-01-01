// El puente con Claude: deja los datos en la pestaña Peticion de tu hoja y prepara el enlace que abre el chat ya escrito.
// La hoja solo guarda una petición a la vez, así que se recuerda cuál fue la última para no abrir un chat con los datos de otra.
import { api, rango, explica } from '../nucleo/api.js';
import { recuerda, recordar } from '../nucleo/memoria.js';
import { pintarPronto } from '../nucleo/pintar.js';
import { clave, firma } from '../nucleo/util.js';
import { CLAUDE_NUEVO, ESPERA_PULSO } from '../nucleo/config.js';
import { contextoSesion, contextoPregunta, pulsoHasta, pulsoNecesario, hms, mensajes } from '../logica/contexto.js';
import * as D from '../datos.js';
import * as Hoja from './hoja.js';

const DURA = 6 * 3600000; let t = null; // {clave, estado: preparando | listo | error, url, error, abierto}

/** Cómo va una petición: null si no se ha empezado (o si ya la ha pisado otra). */
export function trabajo(k) {
  if (t && t.clave === k) return t; const p = recuerda('peticion'); if (p && p.clave === k && Date.now() - p.en < DURA) { t = { ...p, estado: 'listo' }; return t; } return null;
}
async function preparar(k, id, componer, mensaje) {
  if (t && t.clave === k && t.estado === 'preparando') return; const mio = (t = { clave: k, estado: 'preparando' }); pintarPronto();
  try {
    await D.elAlmacen().subir(); await api({ action: 'peticion', id, texto: await componer() }, 60000);
    mio.estado = 'listo'; mio.url = CLAUDE_NUEVO + encodeURIComponent(mensaje); mio.en = Date.now(); recordar('peticion', { clave: k, url: mio.url, en: mio.en });
  } catch (e) { mio.estado = 'error'; mio.error = explica(e); }
  pintarPronto();
}
const hoja = () => D.elAlmacen().estado.hoja;

export const claveSesion = (s) => 's' + s.id;
export const analizar = (s) => preparar(claveSesion(s), s.id, async () => 'ANÁLISIS DE LA SESIÓN ' + s.id + '\n\n' + await contextoSesion(s, D.datosContexto(), rango), mensajes.analiza(s, hoja()));

export const claveVarias = (l) => 'v' + l.map((s) => s.id).join(',');
export const analizarVarias = (l) => preparar(claveVarias(l), 'varias:' + l.map((s) => s.id).join(','), async () => {
  const c = []; for (const s of l) c.push('===== SESIÓN ' + s.id + ' =====\n' + await contextoSesion(s, D.datosContexto(), rango));
  return 'ANÁLISIS DE ' + l.length + ' SESIONES SEGUIDAS (de la más antigua a la más reciente)\n\n' + c.join('\n\n');
}, mensajes.varias(l, hoja()));

export const clavePregunta = (q) => 'p' + firma(q);
export const preguntar = (q) => preparar(clavePregunta(q), 'pregunta', async () => 'PREGUNTA SUELTA\n\n' + await contextoPregunta(D.datosContexto(), rango), mensajes.pregunta(q, hoja()));

/** Se ha pulsado «Abrir Claude»: a partir de aquí, la pantalla espera la respuesta. */
export function abierto() { if (t) { t.abierto = Date.now(); recordar('peticion', { clave: t.clave, url: t.url, en: t.en, abierto: t.abierto }); setTimeout(pintarPronto, 400); } }

// ---------- el pulso de después ----------
const mirado = new Map(); // id -> {en, hasta, mirando}
/**
 * ¿Falta pulso para ver cómo baja tras el entreno? {falta, desde, hasta, parada}
 * Solo se espera por los entrenos de hoy: en los de otros días ya está todo lo que iba a llegar.
 */
export function pulso(s, ahora = Date.now()) {
  if (!s.endedAt || clave(s.startedAt) !== clave(ahora)) return { falta: false }; const parada = Hoja.fitbitParada(ahora); if (parada) return { falta: false, parada };
  const m = mirado.get(s.id) || {}, listo = s.endedAt + ESPERA_PULSO * 60000, hay = m.hasta >= pulsoNecesario(s); if (hay || ahora - s.endedAt > 5 * 3600000) return { falta: false };
  return { falta: true, listo, hasta: m.hasta > 0 ? hms(m.hasta).slice(0, 5) : '', mirando: !!m.mirando, pronto: ahora < listo };
}
export async function mirarPulso(s, yaMismo = false) {
  const m = mirado.get(s.id) || {}; if (m.mirando || (!yaMismo && Date.now() - (m.en || 0) < 115000)) return; mirado.set(s.id, { ...m, mirando: true }); if (yaMismo) pintarPronto();
  let hasta = m.hasta ?? -1; try { hasta = await pulsoHasta(s, rango); } catch (e) {} mirado.set(s.id, { en: Date.now(), hasta, mirando: false }); pintarPronto();
}
