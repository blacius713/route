// Pone los avisos en marcha. La lista se queda en este móvil, donde la lee el service worker (sw.js), que es quien los enseña.
// Para que salgan con la app cerrada hace falta que alguien la despierte a su hora: eso lo hace tu propio servidor de Google,
// que solo sabe a qué horas llamar. El texto de los avisos no sale de aquí.
import * as D from '../datos.js';
import * as Foco from './foco.js';
import * as nav from '../nucleo/nav.js';
import { api, esDemo, token } from '../nucleo/api.js';
import { API_URL } from '../nucleo/config.js';
import { recuerda, recordar } from '../nucleo/memoria.js';
import { permisoAvisos, pedirAvisos } from '../nucleo/movil.js';
import { pantallas, acciones, pintarPronto } from '../nucleo/pintar.js';
import { aviso, vibrar } from '../nucleo/ui.js';
import { clave, sumarDias, diasEntre, diaSemana, aMs } from '../nucleo/util.js';
import { avisos, horas, vale } from '../logica/avisos.js';
import { descanso, horaHabitual } from '../logica/dia.js';

const CAJA = 'route-avisos', CERCA = 330000; // hasta cinco minutos y medio: eso puede esperar despierta una petición a Google
const escribe = async (k, v) => (await caches.open(CAJA)).put(k, new Response(JSON.stringify(v)));
const lee = async (k, d) => { const r = await (await caches.open(CAJA)).match(k); return r ? r.json() : d; };
const puede = () => !esDemo && 'caches' in globalThis && permisoAvisos() === 'granted';
const registro = async () => { try { return (await navigator.serviceWorker.getRegistration()) || null; } catch (e) { return null; } };

/** 'no': este navegador no puede · 'pide': falta tu permiso · 'negado' · 'abierta': solo con Route abierta o recién cerrada · 'total': aunque esté cerrada */
export const situacion = () => { const p = permisoAvisos(); return p === 'no' ? 'no' : p === 'default' ? 'pide' : p === 'denied' ? 'negado' : recuerda('avisaGoogle') ? 'total' : 'abierta'; };
export const proximos = () => lista;
let lista = [], luegos = [], reloj = 0, pendiente = 0, enMarcha = null;

/** Todo lo que hace falta para saber de qué hay que avisar. */
function datos(ahora) {
  const hoy = clave(ahora), ses = D.sesiones(), sug = D.sugerencia(), st = D.ajustes(), ex = D.examenesCerca(), w = D.actual(), e = w && w.exercises[w.idx], practica = D.practicaPuesta(), rep = D.repaso();
  const entrena = (k) => (k === hoy ? !w && !sug.descanso && !(ses[0] && clave(ses[0].startedAt) === hoy) : k <= sumarDias(hoy, 3) && !(D.cfgFoco().libres || []).includes(diaSemana(k)) && !descanso({ sesiones: ses, examenes: ex.map((y) => ({ ...y, faltan: y.faltan - diasEntre(hoy, k) })).filter((y) => y.faltan >= 0), hoy: k }));
  return { cfg: D.cfgAvisos(), eventos: D.eventos(hoy, sumarDias(hoy, 45)).filter((o) => o.origen === 'route'), tareas: D.tareas(), nombreRama: D.nombreRama, batidos: D.batidos(), batidoHora: st.batido ? st.batidoHora : '', tipo: sug.type, entrena, hora: horaHabitual(ses), practica, medita: D.diasMedita(), lectura: D.objetivoLectura() ? D.lectura : null, libro: (D.leyendo() || {}).t || '', cierre: rep.cierre, repaso: rep.ultimo, foco: Foco.foco(), cfgFoco: D.cfgFoco(), luegos, puedeLuego: situacion() === 'total',
    descanso: w && w.restEndsAt ? { fin: w.restEndsAt, que: e ? e.name + ' · serie ' + ((e.sets || []).length + 1) : '' } : null };
}

// ---------- la lista ----------
/** Rehace la lista y la deja lista para el service worker. Con `oculta`, la app acaba de irse de la vista: entonces también cuenta el final del foco. */
export function preparar(oculta = document.visibilityState === 'hidden') { clearTimeout(pendiente); pendiente = 0; enMarcha = (enMarcha || Promise.resolve()).then(() => prepara(oculta)).catch((e) => console.warn('avisos', e)); return enMarcha; }
/** Cuando cambian los datos, sin prisa y de una vez. */
export function prepararPronto() { if (!pendiente) pendiente = setTimeout(() => preparar(), 1500); }
async function prepara(oculta) {
  const ahora = Date.now(); if (!puede()) { const antes = lista.length; lista = avisos({ ...datos(ahora), foco: null, descanso: null }, ahora); if (lista.length !== antes) pintarPronto(); return; }
  const x0 = datos(ahora); luegos = (await lee('luegos', [])).filter((a) => a.t > ahora - 60000 && vale(a.id, x0, ahora)); const x = { ...x0, luegos }; lista = avisos(x, ahora);
  const texto = JSON.stringify(lista); if (texto !== dejada) { dejada = texto; await escribe('lista', lista); pintarPronto(); } // «Lo próximo», en Ajustes → Avisos, la enseña
  clearTimeout(reloj); const n = lista.find((a) => a.t > ahora && conReloj(a)); if (n) reloj = setTimeout(toca, Math.min(2 ** 31 - 1, n.t - Date.now()));
  const r = await registro(); if (r) for (const v of await r.getNotifications()) if (v.data && v.data.id && !vale(v.data.id, x, ahora)) v.close(); // ya está hecho: fuera de la pantalla
  await dilo(oculta);
}
let dejada = '';
/** La prueba tiene que llegar desde Google: si la sacara el reloj de aquí, no probaría nada. */
const conReloj = (a) => !(a.google && situacion() === 'total');
const aqui = new Set();
/** Ha llegado la hora con la app viva. Si la estás mirando, sale dentro; si no, como una notificación. */
async function toca() {
  const ahora = Date.now(), l = lista.filter((a) => a.t <= ahora + 500 && a.t > ahora - 60000 && conReloj(a)); if (document.visibilityState === 'visible') l.forEach(dentro); else { const r = await registro(); if (r && r.active) r.active.postMessage('avisos'); } preparar();
}
function dentro(a) {
  const k = a.id + a.t; if (aqui.has(k) || a.foco) return; aqui.add(k); vibrar([60, 50, 60]); const b = a.botones.find(([q]) => !q.startsWith('luego'));
  aviso(a.titulo + (/[.?!]$/.test(a.titulo) ? ' ' : '. ') + a.cuerpo, { ms: 12000, boton: b ? b[1] : a.ruta ? 'Ver' : '', alPulsar: () => hacer(b ? b[0] : 'ver', a) });
}

// ---------- el servidor ----------
const mia = () => { let id = recuerda('esteMovil'); if (!id) { id = crypto.randomUUID().replace(/-/g, ''); recordar('esteMovil', id); } return id; };
const letras = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** El servidor de siempre no sabe de avisos: se vuelve a mirar mañana. Sin red, se queda como estaba. */
const falla = (e) => { const c = (e && e.code) || (e && e.name) || 'error'; if (['offline', 'timeout', 'token'].includes(c)) return; recordar('avisaGoogle', null); recordar('avisosDichos', null); recordar('sinAvisos', Date.now()); recordar('avisosFallo', c === 'action' ? null : String(c).slice(0, 160)); pintarPronto(); };
/** Por qué no avisa con la app cerrada, si es por algo más que no tener puesta la parte de Google. */
export const fallo = () => recuerda('avisosFallo', '');
/** La dirección que da Chrome para poder despertar a Route en este móvil. */
async function direccion() {
  const r = await registro(); if (!r || !r.pushManager) return ''; const { clave: k } = await api({ action: 'avisos' }); let s = await r.pushManager.getSubscription();
  if (s && letras(s.options.applicationServerKey || new ArrayBuffer(0)) !== k) { await s.unsubscribe(); s = null; } if (!s) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); return s.endpoint;
}
/** Le dice a tu servidor a qué horas despertar a Route, solo si han cambiado. */
async function dilo(oculta) {
  if (!token() || recuerda('sinAvisos', 0) > Date.now() - 86400000) return; const s = Date.now() / 1000, hs = horas(lista, { oculta }).filter((h) => h > s), delFoco = horas(lista.filter((a) => a.foco), { oculta: true }), dichas = recuerda('avisosDichos'), alDia = !!dichas && dichas.en > Date.now() - 20 * 3600000;
  if (alDia && JSON.stringify(dichas.h.filter((h) => h > s && (oculta || !dichas.f.includes(h)))) === JSON.stringify(hs)) return;
  try {
    const e = alDia ? dichas.e : await direccion(); if (!e) return; await api({ action: 'avisos', d: { id: mia(), e, w: location.origin + location.pathname }, h: hs, mira: !alDia }, 25000, { alSalir: oculta });
    recordar('avisosDichos', { e, h: hs, f: delFoco, en: alDia ? dichas.en : Date.now() }); recordar('avisosFallo', null); await escribe('quien', { id: mia(), url: API_URL }); if (!recuerda('avisaGoogle')) { recordar('avisaGoogle', 1); pintarPronto(); prepararPronto(); }
    if (hs[0] && hs[0] * 1000 - Date.now() < CERCA) api({ action: 'avisa' }, CERCA + 20000, { alSalir: true }).catch(() => {}); // falta muy poco: esta petición se queda esperando en Google y llama a la hora en punto
  } catch (e) { falla(e); }
}
/** Pide permiso y conecta. Devuelve cómo ha quedado. */
export async function encender() { const p = await pedirAvisos(); if (p === 'granted') { recordar('sinAvisos', null); recordar('avisosDichos', null); await preparar(); } pintarPronto(); return situacion(); }
/** Uno de prueba, dentro de diez segundos y por el mismo camino que los de verdad. */
export async function probar() {
  const t = Date.now() + 10000, total = situacion() === 'total', a = { id: 'x:' + t, t, hasta: t + 300000, titulo: 'Así te avisa Route', cuerpo: total ? 'Ha llegado desde tu Google: también sale con la app cerrada.' : 'De momento, solo mientras Route siga abierta.', ruta: 'avisos', google: true, botones: [] };
  await escribe('luegos', [...(await lee('luegos', [])), a]); await preparar(true);
  if (total) setTimeout(async () => { if (!(await lee('vistos', {}))[a.id + a.t]) aviso('La prueba no ha llegado. Mira abajo qué puede ser.', { ms: 8000 }); }, 35000);
}

// ---------- lo que pulsas en un aviso ----------
/** Los botones que no necesitan abrir nada se quedan apuntados por el service worker y se aplican aquí en cuanto la app está despierta. */
export async function recoger() {
  if (esDemo || !('caches' in globalThis)) return; const l = await lee('recados', []); if (!l.length) return; await (await caches.open(CAJA)).delete('recados'); for (const r of l) hacer(r.accion, r.a, r.en);
}
function hacer(accion, a, en = Date.now()) {
  const que = a.id[0], k = a.id.slice(2), vieja = Date.now() - en > 180000;
  if (accion === 'hecha' && que === 't') { D.cambiarTarea(k, (t) => { t.hecha = en; }); return; } if (accion === 'batido') { D.ponerBatido(k, true); return; }
  if (accion === 'leido') { if (!D.lectura(k).hoy) D.apuntarLectura({ ini: clave(en) === k ? en : aMs(k, '23:00') }); return; }
  if (vieja) return; // abrir algo que pulsaste hace rato sería un susto
  if (accion === 'foco' && !Foco.enFoco()) { Foco.empezar({ fase: 'foco', libre: false, rama: a.rama || null }); nav.ir('hojas'); } else if (accion === 'entreno' && !D.actual()) acciones.empezar({ dataset: { tipo: a.plan || '' } });
  else if (pantallas[a.ruta]) { if (a.dia && a.ruta === 'calendario') acciones['cal-dia']({ dataset: { k: a.dia } }); nav.ir(a.ruta, a.p ? { id: a.p } : {}); }
}
if ('serviceWorker' in navigator && !esDemo) navigator.serviceWorker.addEventListener('message', (e) => { const m = e.data || {}; if (m.recado) recoger(); if (m.luego) preparar(); if (m.aviso) dentro(m.aviso); });
/** Al quitar tus datos del móvil, también esto. */
export async function olvidar() { try { const r = await registro(), s = r && r.pushManager && (await r.pushManager.getSubscription()); if (s) { api({ action: 'avisos', d: { id: mia(), e: s.endpoint }, quita: true }).catch(() => {}); await s.unsubscribe(); } await caches.delete(CAJA); } catch (e) {} }
