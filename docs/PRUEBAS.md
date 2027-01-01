# Pruebas

## Lógica y servidor

`npm test`, con Node 22 o más. Sin instalar nada.

- `tests/unidad`: fechas, calendario, tareas, foco, descansos, bloqueo, avisos, dudas, rumbo, lectura, chats, fusión de cambios, color y sellado.
- `tests/servidor`: el Apps Script de verdad (`servidor/Code.gs`) ejecutado sobre una hoja y un calendario de mentira (`nube.mjs`).

## La app entera en un móvil emulado

`python tests/movil/pruebas.py`. Hace falta Playwright: `pip install playwright` y `playwright install chromium`.

Cada prueba abre su móvil, con su clave y su hoja, y corren varios a la vez. Tocan con el dedo, dan a «atrás», se quedan sin red, adelantan el reloj y miran qué ha llegado a la hoja. Cualquier error en la consola cuenta como fallo. Si una falla, deja una captura en `tests/movil/fallos/`.

- Solo algunas: `python tests/movil/pruebas.py foco raices`.
- Con la versión anterior de la app, para probar la actualización: `--vieja CARPETA`.
- Otro puerto: `--puerto 9000`. Usa ese y los dos siguientes.
- Cuántos móviles a la vez: `--a-la-vez 2`. Si no, uno por cada tres hilos del procesador, entre dos y seis.
- Se pueden lanzar varias tandas a la vez con puertos distintos. En un ordenador de 18 hilos, cuatro tandas de dos móviles tardan unos 45 segundos. Con 24 móviles de golpe, varias esperas se quedaban cortas y fallaban pruebas que están bien.
- La de los avisos abre un Chromium completo, porque el recortado no tiene notificaciones. En el ordenador no se ve ninguna.

Ninguna sale a internet: `script.google.com` está bloqueado y la dirección de la hoja se cambia por la local.

## A mano

`node tests/servidor/local.mjs 8900` sirve la app en `http://127.0.0.1:8900`. Con `?demo` detrás, datos inventados.

## Lo que las pruebas no ven

La cámara y el NFC de verdad, los avisos con la pantalla apagada o con la app cerrada, la voz, si Android abre cada app permitida, cuánto tarda la planta en un móvil concreto y todo lo de Google real. Eso, con el teléfono en la mano.
