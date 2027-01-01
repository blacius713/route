// Route sin conexión: la app entera se guarda en el móvil y se abre desde ahí. Los datos van aparte (almacen.js) y nunca pasan por aquí.
// Las dos líneas de abajo las escribe herramientas/sellar.mjs; no se tocan a mano.
const V = 'route-v5-5a012ccec5';
const ARCHIVOS = [
  './',
  'js/arranque.js',
  'js/datos.js',
  'js/dibujo/anillos.js',
  'js/dibujo/arbol.js',
  'js/dibujo/cielo.js',
  'js/dibujo/color.js',
  'js/dibujo/corona.js',
  'js/dibujo/follaje.js',
  'js/dibujo/grafica.js',
  'js/dibujo/obrero.js',
  'js/dibujo/pintor.js',
  'js/dibujo/planta.js',
  'js/guardia.js',
  'js/logica/agenda.js',
  'js/logica/bandeja.js',
  'js/logica/bloqueo.js',
  'js/logica/captura.js',
  'js/logica/contexto.js',
  'js/logica/dia.js',
  'js/logica/dudas.js',
  'js/logica/entreno.js',
  'js/logica/foco.js',
  'js/logica/pausa.js',
  'js/logica/planta.js',
  'js/logica/practicas.js',
  'js/logica/rumbo.js',
  'js/logica/semana.js',
  'js/logica/tareas.js',
  'js/logica/texto.js',
  'js/motor/analisis.js',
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
  'js/nucleo/nav.js',
  'js/nucleo/pintar.js',
  'js/nucleo/sonido.js',
  'js/nucleo/tema.js',
  'js/nucleo/ui.js',
  'js/nucleo/util.js',
  'js/pantallas/ajustes.js',
  'js/pantallas/analizar.js',
  'js/pantallas/apuntar.js',
  'js/pantallas/bandeja.js',
  'js/pantallas/bloqueo.js',
  'js/pantallas/calendario.js',
  'js/pantallas/chat.js',
  'js/pantallas/cierre.js',
  'js/pantallas/duda.js',
  'js/pantallas/entreno.js',
  'js/pantallas/estado.js',
  'js/pantallas/evento.js',
  'js/pantallas/foco.js',
  'js/pantallas/frente.js',
  'js/pantallas/hojas.js',
  'js/pantallas/inicio.js',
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
  'estilos/hojas.css',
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
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('route-v') && k !== V) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', (e) => { if (e.data === 'activar') self.skipWaiting(); });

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

self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const ruta = (e.notification.data || {}).ruta || '';
  e.waitUntil((async () => { const [c] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (!c) { await self.clients.openWindow('./' + (ruta ? '#/' + ruta : '')); return; } if (ruta) c.postMessage({ ir: ruta }); await c.focus(); })());
});
