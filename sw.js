// Route sin conexión: la app entera se guarda en el móvil y se abre desde ahí. Los datos van aparte (almacen.js) y nunca pasan por aquí.
// Las dos líneas de abajo las escribe herramientas/sellar.mjs; no se tocan a mano.
const V = 'route-v5-92ce4e9dc6';
const ARCHIVOS = [
  './',
  'js/arranque.js',
  'js/datos.js',
  'js/dibujo/arbol.js',
  'js/dibujo/botanica.js',
  'js/dibujo/cielo.js',
  'js/dibujo/color.js',
  'js/dibujo/follaje.js',
  'js/dibujo/grafica.js',
  'js/dibujo/hilo.js',
  'js/dibujo/materia.js',
  'js/dibujo/objeto.js',
  'js/dibujo/obrero.js',
  'js/dibujo/piezas.js',
  'js/dibujo/pintor.js',
  'js/dibujo/pintores.js',
  'js/dibujo/planta.js',
  'js/dibujo/rio.js',
  'js/dibujo/taller.js',
  'js/guardia.js',
  'js/logica/agenda.js',
  'js/logica/avisos.js',
  'js/logica/bandeja.js',
  'js/logica/bloqueo.js',
  'js/logica/captura.js',
  'js/logica/chats.js',
  'js/logica/contexto.js',
  'js/logica/dia.js',
  'js/logica/dudas.js',
  'js/logica/entreno.js',
  'js/logica/foco.js',
  'js/logica/lectura.js',
  'js/logica/muelle.js',
  'js/logica/pausa.js',
  'js/logica/planta.js',
  'js/logica/practicas.js',
  'js/logica/rumbo.js',
  'js/logica/semana.js',
  'js/logica/tareas.js',
  'js/logica/texto.js',
  'js/motor/analisis.js',
  'js/motor/avisos.js',
  'js/motor/bloqueo.js',
  'js/motor/descanso.js',
  'js/motor/foco.js',
  'js/motor/hoja.js',
  'js/motor/practica.js',
  'js/nucleo/almacen.js',
  'js/nucleo/api.js',
  'js/nucleo/config.js',
  'js/nucleo/disco.js',
  'js/nucleo/fusion.js',
  'js/nucleo/iconos.js',
  'js/nucleo/llave.js',
  'js/nucleo/memoria.js',
  'js/nucleo/migracion.js',
  'js/nucleo/movil.js',
  'js/nucleo/movimiento.js',
  'js/nucleo/nav.js',
  'js/nucleo/pintar.js',
  'js/nucleo/sonido.js',
  'js/nucleo/tema.js',
  'js/nucleo/ui.js',
  'js/nucleo/util.js',
  'js/pantallas/ajustes.js',
  'js/pantallas/analizar.js',
  'js/pantallas/apuntar.js',
  'js/pantallas/avisos.js',
  'js/pantallas/bandeja.js',
  'js/pantallas/bloqueo.js',
  'js/pantallas/calendario.js',
  'js/pantallas/chat.js',
  'js/pantallas/chats.js',
  'js/pantallas/cierre.js',
  'js/pantallas/duda.js',
  'js/pantallas/entreno.js',
  'js/pantallas/estado.js',
  'js/pantallas/evento.js',
  'js/pantallas/foco.js',
  'js/pantallas/frente.js',
  'js/pantallas/hojas.js',
  'js/pantallas/inicio.js',
  'js/pantallas/leer.js',
  'js/pantallas/mini.js',
  'js/pantallas/pausa.js',
  'js/pantallas/peso.js',
  'js/pantallas/practica.js',
  'js/pantallas/raices.js',
  'js/pantallas/resumen.js',
  'js/pantallas/rumbo.js',
  'js/pantallas/semana.js',
  'js/pantallas/serie.js',
  'js/pantallas/tareas.js',
  'js/pantallas/terminar.js',
  'js/pantallas/todas.js',
  'js/pantallas/tronco.js',
  'atajos/apuntar.png',
  'atajos/entrenar.png',
  'atajos/foco.png',
  'atajos/respirar.png',
  'badge-96.png',
  'estilos/ajustes.css',
  'estilos/base.css',
  'estilos/bloqueo.css',
  'estilos/calendario.css',
  'estilos/grano.png',
  'estilos/hojas.css',
  'estilos/m-acero.webp',
  'estilos/m-dia.webp',
  'estilos/m-neon.webp',
  'estilos/m-noche.webp',
  'estilos/partes.css',
  'estilos/raices.css',
  'estilos/tronco.css',
  'icon-192-maskable.png',
  'icon-192.png',
  'icon-512-maskable.png',
  'icon-512.png',
  'manifest.webmanifest',
  'privacidad.html',
];
const LETRAS = 'route-letras';

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(V); await c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }))); // todo o nada: si falla uno, sigue la versión de antes
  if ((await caches.keys()).some((k) => /^route-v[1-4]$/.test(k))) self.skipWaiting(); // al venir de la versión antigua, la página que se ve ya es la nueva
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('route-v') && k !== V) await caches.delete(k); await caches.delete('route-dibujos'); await self.clients.claim(); })()));
self.addEventListener('message', (e) => { if (e.data === 'activar') self.skipWaiting(); else if (e.data === 'avisos') e.waitUntil(porTurno(sacar)); });

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url), mia = u.origin === self.location.origin;
  if (mia && r.method === 'POST' && u.pathname.endsWith('/compartir')) { e.respondWith(compartido(r)); return; }
  if (r.method !== 'GET') return;
  if (mia) e.respondWith(deCasa(r)); else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(letra(e, r));
});
async function deCasa(r) {
  const c = await caches.open(V), op = { ignoreSearch: true }; let x = await c.match(r, op); if (!x && r.mode === 'navigate') x = await c.match('./', op);
  return x || fetch(r);
}
/** Las letras: la copia, y de paso se mira si hay una más nueva. Los archivos de fuente no cambian nunca. */
async function letra(e, r) {
  const c = await caches.open(LETRAS), x = await c.match(r), trae = () => fetch(r).then((n) => { if (n.ok) c.put(r, n.clone()); return n; }); if (!x) return trae();
  if (r.url.includes('googleapis')) e.waitUntil(trae().catch(() => {})); return x;
}
/** Lo que se comparte desde otra app viaja en el cuerpo de la petición y se queda aquí: no pasa por ninguna dirección ni sale del móvil. */
async function compartido(r) {
  try { const f = await r.formData(), t = ['titulo', 'texto', 'enlace'].map((k) => String(f.get(k) || '').trim()).filter((v, i, l) => v && l.indexOf(v) === i); await (await caches.open('route-compartido')).put('compartido', new Response(t.join('\n').slice(0, 4000))); } catch (x) {}
  return Response.redirect('./#/compartido', 303);
}

// ---------- avisos ----------
// La lista de los próximos días la deja la app en la caja «route-avisos» (js/motor/avisos.js). Aquí se enseña lo que toca y se apunta lo que pulsas.
// La llamada que llega de fuera («push») viene vacía: solo despierta. El texto siempre ha estado en el móvil.
const AVISOS = 'route-avisos';
const leeAv = async (k, d) => { const r = await (await caches.open(AVISOS)).match(k); return r ? r.json() : d; }, dejaAv = async (k, v) => (await caches.open(AVISOS)).put(k, new Response(JSON.stringify(v)));
let turno = Promise.resolve(); const porTurno = (f) => (turno = turno.then(f, f)); // de uno en uno: la app y la llamada pueden coincidir, y cada aviso sale una vez
async function sacar() {
  const ya = Date.now(), vistos = await leeAv('vistos', {}), l = (await leeAv('lista', [])).filter((a) => a.t <= ya + 20000 && ya < a.hasta && !vistos[a.id + a.t]); if (!l.length) return;
  const vista = (await self.clients.matchAll({ type: 'window' })).find((c) => c.visibilityState === 'visible');
  for (const a of l) {
    vistos[a.id + a.t] = ya; if (vista) { vista.postMessage({ aviso: a }); continue; } // la estás mirando: sale dentro
    await self.registration.showNotification(a.titulo, { body: a.cuerpo, tag: a.etiqueta || a.id, renotify: true, icon: 'icon-192.png', badge: 'badge-96.png', vibrate: a.foco ? [160, 90, 160, 90, 240] : [90, 70, 90], timestamp: a.t, lang: 'es', data: a, actions: (a.botones || []).slice(0, 2).map(([action, title]) => ({ action, title })) });
  }
  for (const k of Object.keys(vistos)) if (ya - vistos[k] > 3 * 86400000) delete vistos[k]; await dejaAv('vistos', vistos);
}
self.addEventListener('push', (e) => e.waitUntil(porTurno(sacar)));
/** «En 10 minutos»: se apunta aquí y se le dice a tu servidor, que es quien volverá a llamar. */
async function paraLuego(a, accion) {
  const [, c, n] = /^luego([+@])(\d+)$/.exec(accion), ya = Date.now(), t = c === '@' ? Math.max(+n, ya + 60000) : ya + n * 60000, b = { ...a, t, hasta: Math.max(a.hasta, t + 1800000) }, otros = (await leeAv('luegos', [])).filter((x) => x.id !== a.id);
  await dejaAv('luegos', [...otros, b]); await dejaAv('lista', [...(await leeAv('lista', [])), b]); const q = await leeAv('quien', null); if (!q) return;
  const pide = fetch(q.url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'luego', d: q.id, t: Math.round(t / 1000) }) }).catch(() => {}); await Promise.race([pide, new Promise((r) => setTimeout(r, 8000))]);
}
self.addEventListener('notificationclick', (e) => {
  const a = e.notification.data || {}, accion = e.action || 'ver'; e.notification.close();
  e.waitUntil(porTurno(async () => {
    const despues = accion.startsWith('luego'), cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), c = cs.find((x) => x.visibilityState === 'visible') || cs[0];
    if (despues) { await paraLuego(a, accion); if (c) c.postMessage({ luego: 1 }); return; }
    if (a.id) await dejaAv('recados', [...(await leeAv('recados', [])), { accion, a, en: Date.now() }].slice(-30)); // lo aplica la app en cuanto está despierta (js/motor/avisos.js)
    if (c) c.postMessage(a.id ? { recado: 1 } : { ir: a.ruta }); if (/^(hecha|batido|leido)$/.test(accion)) return;
    if (c) await c.focus(); else await self.clients.openWindow('./' + (!a.id && a.ruta ? '#/' + a.ruta : ''));
  }));
});
