// Lo que depende del móvil: pantalla encendida, voz y notificaciones. Todo es opcional: si algo falta, la app sigue.

// ---------- pantalla encendida ----------
const motivos = new Set(); let candado = null, pidiendo = false;
async function sostener() {
  if (!motivos.size || candado || pidiendo || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
  pidiendo = true;
  try { const c = await navigator.wakeLock.request('screen'); c.addEventListener('release', () => { if (candado === c) candado = null; }); if (motivos.size) candado = c; else c.release(); } catch (e) {} // batería baja, por ejemplo
  pidiendo = false;
}
/** Mantiene la pantalla encendida mientras haya algún motivo («foco», «descanso», «práctica»). */
export function pantallaEncendida(motivo, si) {
  if (si) motivos.add(motivo); else motivos.delete(motivo);
  if (motivos.size) sostener(); else if (candado) { const c = candado; candado = null; c.release().catch(() => {}); }
}
export const puedeEncendida = () => 'wakeLock' in navigator;
document.addEventListener('visibilitychange', sostener); // Android lo suelta al cambiar de app

// ---------- voz ----------
let voces = [];
const cargarVoces = () => { try { voces = speechSynthesis.getVoices(); } catch (e) { voces = []; } };
if ('speechSynthesis' in window) { cargarVoces(); speechSynthesis.addEventListener?.('voiceschanged', cargarVoces); }
/** La mejor voz en español de España que tenga el móvil: primero las que no necesitan internet. */
export function mejorVoz() {
  const es = voces.filter((v) => /^es[-_]ES/i.test(v.lang)); const l = es.length ? es : voces.filter((v) => /^es/i.test(v.lang));
  const nota = (v) => (v.localService ? 4 : 0) + (/natural|neural|enhanced|premium|online/i.test(v.name) ? 3 : 0) + (v.default ? 1 : 0); return l.sort((a, b) => nota(b) - nota(a))[0] || null;
}
export const hayVoz = () => 'speechSynthesis' in window && !!mejorVoz();
export function decir(texto, { ritmo = 0.86, tono = 0.95, volumen = 1 } = {}) {
  if (!('speechSynthesis' in window)) return false;
  try { const u = new SpeechSynthesisUtterance(texto), v = mejorVoz(); u.lang = 'es-ES'; if (v) u.voice = v; u.rate = ritmo; u.pitch = tono; u.volume = volumen; speechSynthesis.speak(u); return true; } catch (e) { return false; }
}
export function callar() { try { speechSynthesis.cancel(); } catch (e) {} }

// ---------- notificaciones ----------
export const permisoAvisos = () => ('Notification' in window ? Notification.permission : 'no');
export async function pedirAvisos() { if (!('Notification' in window)) return 'no'; if (Notification.permission !== 'default') return Notification.permission; try { return await Notification.requestPermission(); } catch (e) { return 'denied'; } }
/** Solo si la app no está a la vista: si la estás mirando, ya lo ves. */
export async function notificar(titulo, { cuerpo = '', ruta = '', etiqueta = 'route', callado = false } = {}) {
  if (document.visibilityState === 'visible' || permisoAvisos() !== 'granted') return false;
  try { const r = await navigator.serviceWorker.getRegistration(); if (!r) return false; await r.showNotification(titulo, { body: cuerpo, tag: etiqueta, renotify: !callado, silent: callado, icon: 'icon-192.png', badge: 'badge-96.png', ...(callado ? {} : { vibrate: [120, 80, 120] }), data: { ruta }, lang: 'es' }); return true; } catch (e) { return false; }
}
export async function quitarAviso(etiqueta) { try { const r = await navigator.serviceWorker.getRegistration(); if (r) (await r.getNotifications({ tag: etiqueta })).forEach((n) => n.close()); } catch (e) {} }

/** Pide a Chrome que no borre los datos de la app si al móvil le falta sitio. */
export async function datosFijos() { try { return (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { return false; } }
