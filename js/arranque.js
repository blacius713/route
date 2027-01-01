// Pone todo en marcha: datos, tema, navegación, sincronización y relojes.
import { abrirDisco } from './nucleo/disco.js';
import { crearAlmacen } from './nucleo/almacen.js';
import { rescatar } from './nucleo/migracion.js';
import { api, cogerClave, token, esDemo } from './nucleo/api.js';
import { abrirMemoria, recuerda, recordar, guardarYa, releer, claveMemoria } from './nucleo/memoria.js';
import * as nav from './nucleo/nav.js';
import { pantallas, acciones, escuchar, pintar, pintarPronto, alPintar, tic, rutaActual } from './nucleo/pintar.js';
import { aplicarTema } from './nucleo/tema.js';
import { objeto, ponObjetos, prepara } from './dibujo/objeto.js';
import { aviso } from './nucleo/ui.js';
import { escucharDedo } from './nucleo/movimiento.js';
import { datosFijos } from './nucleo/movil.js';
import * as D from './datos.js';
import * as Foco from './motor/foco.js';
import * as Descanso from './motor/descanso.js';
import * as Hoja from './motor/hoja.js';
import * as Bloqueo from './motor/bloqueo.js';
import * as Avisos from './motor/avisos.js';
import { mini } from './pantallas/mini.js';
import { apuntar } from './pantallas/apuntar.js';
import './pantallas/todas.js';

const PRE = esDemo ? 'route-demo' : 'route'; const CLAVE_HOJA = 'route.sheet';
let almacen = null;

acciones.volver = () => { const p = pantallas[nav.ahora().ruta]; nav.volver((p && p.padre) || 'inicio'); };
acciones.ir = (el) => nav.ir(el.dataset.ruta, el.dataset.id ? { id: el.dataset.id } : {}, { reemplazar: el.dataset.reemplaza !== undefined });
acciones.recargar = () => location.reload();

/** Dónde abrir. La planta, salvo que acabaras de salir o tengas algo en marcha. */
function dondeAbrir() {
  if (Bloqueo.cerrado()) return { ruta: 'bloqueo' }; const u = recuerda('sitio'), w = D.actual(), hace = u ? Date.now() - u.at : Infinity;
  if (u && pantallas[u.ruta]) {
    if (hace < 10 * 60000) return u;
    if (w && ['entreno', 'terminar'].includes(u.ruta) && Date.now() - Math.max(w.startedAt, (D.elAlmacen().leer('state/current') || {}).savedAt || 0) < 4 * 3600000) return u;
    if (Foco.enMarcha() && u.ruta === 'hojas') return u;
  }
  return { ruta: 'inicio' };
}
/** Entradas directas: accesos del icono, lo que se comparte desde otra app y los avisos. */
const ENCARGOS = { apuntar: () => apuntar(), compartido: () => recogerCompartido() };
function encargo() { const u = nav.deUrl(), f = u && ENCARGOS[u.ruta]; if (f) history.replaceState(null, '', location.pathname + location.search); return f || null; }
/** Lo mismo, con la app ya abierta. */
const alEnlace = (u) => { if (ENCARGOS[u.ruta]) ENCARGOS[u.ruta](); else if (pantallas[u.ruta] && u.ruta !== rutaActual()) nav.ir(u.ruta, u.p); };
async function recogerCompartido() { try { const c = await caches.open('route-compartido'), r = await c.match('compartido'); if (!r) return; const t = await r.text(); await c.delete('compartido'); if (t.trim()) apuntar({ texto: t.trim() }); } catch (e) {} }

const sinSitio = () => aviso('El móvil no tiene sitio y este cambio podría perderse. Libera espacio y vuelve a intentarlo.', { ms: 9000 });

async function arrancar() {
  const nueva = cogerClave(); const trabajo = encargo(); abrirMemoria(PRE);
  const disco = await abrirDisco(PRE);
  almacen = crearAlmacen({ api, disco, hayClave: () => !!token(), avisar: () => pintarPronto(), cambios: recuerda('sinCambios', 0) < Date.now() - 86400000, alSaberServidor: (si) => recordar('sinCambios', si ? null : Date.now()) });
  await almacen.abrir(); D.usarAlmacen(almacen, sinSitio); if (!esDemo) try { almacen.estado.hoja = localStorage.getItem(CLAVE_HOJA) || ''; } catch (e) {}
  Hoja.abrirCopias(PRE); aplicarTema(D.ajustes()); escuchar(); escucharDedo();
  const app = document.getElementById('app'); alPintar((ruta, cambia) => { mini(ruta); ponObjetos(app, D.ajustes(), D.datosObjeto); if (cambia) apuntarSitio(); });
  nav.iniciar(pintar, dondeAbrir(), alEnlace); window.routeListo = true;
  almacen.alCambiar((rutas) => { if (rutas.some((r) => r.startsWith('settings/'))) aplicarTema(D.ajustes()); pintarPronto(); Avisos.prepararPronto(); });
  Foco.efectos(); Foco.alMover(Avisos.prepararPronto); latir(); if (trabajo) trabajo(); Avisos.recoger().then(() => Avisos.prepararPronto()); if (nueva) aviso('Conectada. Traigo tus datos…');
  if (await almacen.refrescar()) { if (!esDemo && almacen.estado.hoja) try { localStorage.setItem(CLAVE_HOJA, almacen.estado.hoja); } catch (e) {} await tras(disco); }
  extras(true); sondear(); if (!esDemo) datosFijos(); setTimeout(() => (window.requestIdleCallback || setTimeout)(pintarDeAntemano), 3500);
}
/** Con la portada ya puesta y el móvil tranquilo, la corona, el corte de tronco, la piedra y el libro se quedan pintados para cuando entres. */
function pintarDeAntemano() {
  const de = (r, clase = '') => () => { try { const h = pantallas[r].html({}); return typeof h === 'string' ? `<div class="pantalla p-${pantallas[r].parte} ${clase}">${h}</div>` : ''; } catch (e) { return ''; } }, aro = (c) => () => `<div class="pantalla ${c}"><div class="fo-aro">${objeto('corona')}</div></div>`;
  prepara([aro('p-hojas'), aro('p-hojas bloqueo'), de('tronco'), de('raices'), ...(D.leyendo() || D.objetivoLectura() ? [de('leer')] : [])], D.ajustes(), D.datosObjeto).catch(() => {});
}
/** Después de la primera lectura buena: rescatar lo que solo estuviera en la versión anterior y ordenar. */
async function tras(disco) {
  const falta = rescatar(disco.antiguo(), almacen); let bien = true;
  for (const [ruta, d] of falta) bien = almacen.poner(ruta, d) && bien;
  if (bien) { try { await disco.jubilarAntiguo(); } catch (e) {} }
  if (falta.length) aviso('He recuperado ' + (falta.length === 1 ? 'un dato que estaba' : falta.length + ' datos que estaban') + ' solo en este móvil.');
  if (recuerda('archivado', 0) < Date.now() - 86400000) { recordar('archivado', Date.now()); D.archivar(); }
}
const extras = (yaMismo) => { Hoja.traerFitbit(yaMismo); Hoja.traerBandeja(yaMismo); Hoja.traerGoogle(yaMismo); };

// ---------- relojes ----------
function latir() { // un solo reloj, alineado con el segundo, y solo mientras se ve (o suena algo de fondo)
  const t = Date.now(); Foco.latido(t); Descanso.latido(t); if (document.visibilityState === 'visible') { tic(); mini(rutaActual()); }
  setTimeout(latir, 1000 - (Date.now() % 1000) + 4);
}
let sonda = 0;
function sondear() { // cada 5 minutos a la vista; cada 25 segundos si estás esperando un análisis
  clearTimeout(sonda); if (document.visibilityState !== 'visible') return;
  sonda = setTimeout(async () => { await almacen.refrescar(); extras(false); sondear(); }, ['analizar', 'preguntar'].includes(rutaActual()) ? 25000 : 5 * 60000);
}
function apuntarSitio() { const { ruta, p } = nav.ahora(); recordar('sitio', { ruta, p, at: Date.now() }); sondear(); }

document.addEventListener('visibilitychange', () => {
  if (!almacen) return;
  if (window.routeOlvidada) return; if (document.visibilityState === 'hidden') { const { ruta, p } = nav.ahora(); recordar('sitio', { ruta, p, y: Math.round(scrollY), at: Date.now() }); guardarYa(); almacen.subir({ alSalir: true }); Avisos.preparar(true); clearTimeout(sonda); return; }
  Avisos.recoger().then(() => Avisos.prepararPronto()); aplicarTema(D.ajustes()); Foco.latido(); Descanso.latido(); pintarPronto(); if (rutaActual() === 'analizar' || Date.now() - almacen.estado.leido > 2 * 60000) almacen.refrescar(); extras(false); sondear();
});
addEventListener('pagehide', () => { if (!window.routeOlvidada) guardarYa(); });
addEventListener('online', () => { if (almacen) { almacen.subir(); almacen.refrescar(); } });
addEventListener('offline', () => { if (almacen) almacen.refrescar(); });
addEventListener('storage', (e) => { // otra pestaña de Route
  if (!almacen || !e.key) return;
  if (e.key === PRE + '.outbox.v1') { try { almacen.deOtraPestana(JSON.parse(e.newValue || '[]')); } catch (x) {} } else if (e.key === claveMemoria()) { releer(); pintarPronto(); }
});
let seFue = 0; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { seFue = Date.now(); return; } if (almacen && Date.now() - seFue > 20000) Hoja.traerBandeja(true); }); // vuelves de un chat: a ver si ha dejado algo
let ancho = innerWidth; addEventListener('resize', () => { const a = document.activeElement; if (innerWidth === ancho && a && /INPUT|TEXTAREA/.test(a.tagName)) return; ancho = innerWidth; pintarPronto(); }); // el teclado no cuenta

// ---------- versión nueva ----------
if ('serviceWorker' in navigator && !esDemo) {
  /** La versión 4 pedía la página a la red, así que quien viene de ella ya está viendo la nueva: no hay nada que ofrecerle. */
  const deLaCuatro = async () => { try { return (await caches.keys()).some((k) => /^route-v[1-4]$/.test(k)); } catch (e) { return false; } };
  const ofrecerSiToca = async (w) => { if (navigator.serviceWorker.controller && !(await deLaCuatro()) && w.state === 'installed') ofrecer(w); };
  navigator.serviceWorker.register('sw.js').then((r) => {
    const mirar = (w) => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') setTimeout(() => ofrecerSiToca(w), 600); }); };
    if (r.waiting) ofrecerSiToca(r.waiting); mirar(r.installing); r.addEventListener('updatefound', () => mirar(r.installing));
    setInterval(() => { if (document.visibilityState === 'visible') r.update().catch(() => {}); }, 3600000);
  }).catch(() => {});
  let yendo = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (yendo) location.reload(); });
  navigator.serviceWorker.addEventListener('message', (e) => { const r = e.data && e.data.ir; if (r && pantallas[r] && r !== rutaActual()) nav.ir(r); });
  const ofrecer = (w) => aviso('Hay una versión nueva de Route.', { boton: 'Actualizar', ms: 20000, alPulsar: () => { yendo = true; guardarYa(); w.postMessage('activar'); } });
}

arrancar();
