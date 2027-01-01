# Route: contexto para quien la toque

App web instalable (PWA) sin compilación, para un móvil Android con Chrome. Este repositorio es **público**.

## Lo que no se negocia

- **Gratis.** Sin suscripciones ni servicios de pago.
- **Nada personal ni secreto aquí:** ni nombres, ni salud, ni estudios, ni la clave, ni el ID de la hoja, ni secretos de OAuth. Los accesos y el contexto personal viven en `ACCESOS.md` y `CONTEXTO_PRIVADO.md`, fuera del repo. Los datos de ejemplo de `js/demo.js` y de las pruebas son inventados y deben seguir siéndolo. Tampoco van aquí los nombres ni los enlaces de los chats de su dueño: los pone en la app y se quedan en su hoja.
- **No perder datos.** Entrenos, pesajes, análisis y Fitbit ya existen y la app se usa a diario.
- **No escribir pruebas en la hoja real.** Para eso está el servidor de `tests/servidor`.
- Español de España, de tú, frases cortas. Cada texto dice qué pasa o qué hacer; nada de ánimos vacíos.
- Se prueba en un móvil emulado antes de dar algo por hecho.

## Los nombres

En pantalla, las tres partes se llaman **Avance**, **Cuerpo** y **Mente**. Salen de `NOMBRE`, en `js/nucleo/config.js`; si cambian, mira también `privacidad.html` y `js/demo.js`. Por dentro siguen siendo `hojas`, `tronco` y `raices` (rutas, clases, archivos y claves guardadas), que es lo que son en el dibujo: no las enseñes nunca con esos nombres.

## Cómo se hace un cambio

1. Cambia lo que toque.
2. `npm test` (lógica y servidor, un par de segundos).
3. `python tests/movil/pruebas.py` (la app entera en un móvil emulado, uno o dos minutos). Con una palabra, solo esas: `… pruebas.py foco`.
4. `node herramientas/sellar.mjs`. Escribe en `sw.js` la lista de archivos y una versión nueva. Sin esto, el móvil no se entera del cambio, y la prueba «sello» falla.
5. Publicar: `docs/PUBLICAR.md`.

## Mapa

| Carpeta | Qué hay |
|---|---|
| `js/nucleo/` | Lo que no sabe de Route: pintar, navegar, almacén, fusión, iconos, sonido, permisos |
| `js/logica/` | Cuentas y reglas. Funciones puras, sin pantalla ni red: aquí se prueba casi todo |
| `js/motor/` | Lo que está en marcha: foco, bloqueo, descanso, práctica, avisos, lectura de la hoja, puente con Claude |
| `js/dibujo/` | Lo pintado. `taller.js` es el relieve con una sola luz y `materia.js`, los materiales de cada estilo. Con eso `botanica.js` hace la planta (`arbol.js` dice cómo crece) y `piezas.js`, la corona, el corte de tronco, la piedra y el libro; la planta de Neón va aparte, en `pintor.js` y `follaje.js`. Se pide en `hilo.js`, lo ejecuta `obrero.js` en otro hilo y lo ponen `planta.js` y `objeto.js`. Aparte, el cielo, las gráficas y el color |
| `js/pantallas/` | Una pantalla por archivo, y las hojas que suben desde abajo |
| `js/datos.js` | **La única puerta a los datos.** Las pantallas leen y cambian por aquí, nunca con el almacén |
| `estilos/` | CSS por partes. Los colores salen de variables: `p-hojas`, `p-tronco`, `p-raices` y `p-cielo` cambian el acento |
| `servidor/` | El Apps Script (versión 2). La app funciona también con la 1 |
| `movil/` | «Route Bloqueo», la app nativa que cierra las demás durante el foco |
| `tests/` | `unidad`, `servidor` (un Apps Script de mentira) y `movil` (Playwright) |

### Cómo se pinta
`pantallas[ruta] = { parte, padre, html(p), tic(), alEntrar(p), alSalir() }`. `html` devuelve texto y `pintar.js` aplica solo lo que ha cambiado. Los toques van por atributos: `data-a="accion"` → `acciones[accion](el)`, `data-e` al escribir, `data-c` al cambiar, `data-f` al enviar un formulario. Las listas llevan `data-clave` para no confundir filas. Todo texto que venga de fuera pasa por `esc()`.

### Cómo se guardan los datos
Cada cosa es un documento con una ruta. Copia en IndexedDB, cola de cambios en `localStorage` (`route.outbox.v1`) y la hoja como sitio común. Si dos aparatos cambian lo mismo, `fusion.js` compara con la última versión común y junta las dos.

| Ruta | Qué es |
|---|---|
| `sessions/<id>`, `weights/<id>`, `batido/<día>` | Entrenos, pesajes y batidos |
| `state/current`, `state/deleted`, `templates/all`, `plan/next`, `context/perfil`, `chat/thread`, `comidas/<día>` | Entreno en curso, borrados, rutinas, plan de Claude, perfil, preguntas y comidas |
| `settings/main`, `settings/foco`, `settings/medita`, `settings/avisos` | Ajustes. En el primero van los enlaces de los chats: `chatEntreno`, `chatRaices` y `chatRoute`, el de pedir cambios en la app. En el del foco van también el bloqueo, las ideas de descanso quitadas (`sinIdeas`), `sinMovil` y los días libres (`libres`) |
| `foco/<día>`, `medita/<día>` | `{items: […]}` con cada rato. En `foco`, `rama: 'leer'` es lectura |
| `tareas/<id>` | `{t, rama, para, hora, sem, hecha, creada}`: para un día (y con `hora`, avisa), para una semana (su lunes) o para algún día |
| `archivo/<mes>` | Tareas hechas hace más de 35 días |
| `ramas/all` | Los frentes: `{lista: [{id, nombre, chat, nota, cerrada, parte}]}`. Con `parte: 'raices'` es un chat de Mente |
| `agenda/<id>` | `{titulo, tipo, fecha, hora, fin, hasta, rep: {dias, cada, hasta}, menos, rama, lugar, nota, plan, av}`. `av` es cuándo avisa; sin él, lo de serie según el tipo |
| `dudas/<id>` | `{texto, estado, via, notas, prob, revisar, charlas, tarea, evento}` |
| `rumbo/all` | `{lista: [{id, t, para, nota, freno, plan, va, vaEn, porque, cerrada, lograda}], practica: {tipo, min, dias, cuando}, charlaEn}` |
| `libros/all` | `{lista: [{id, t, autor, pag, de, creada, empezado, acabado}], objetivo: {que, n, desde}}`. `que` es `dias`, `min` o `pag` |
| `lectura/<mes>` | `{items: [{id, ini, min, pag, libro}]}`: lo apuntado a mano |
| `repaso/all`, `bandeja/vistos` | Última semana y último día cerrados; lo ya visto de la bandeja |

Una ruta nueva que se edite por partes hay que añadirla a `fusionable` en `fusion.js`; si no, gana el último que escribe.

## Lo de fuera

- **Hoja de Google** (privada): `RouteDB` guarda los documentos (`path`, `updatedAt` y el JSON troceado desde la columna C). `Peticion` es lo que lee Claude; `Analisis`, `PesosFoto`, `Notas` y `Bandeja`, lo que escribe. `Diario`, `FC_<día>` y `Control` vienen de la Fitbit, que sincroniza otro proyecto de Apps Script que no está en este repo.
- **Claude** se usa sin API: la app deja el contexto en la hoja y abre `claude.ai/new?q=…`; Claude escribe con el conector de Google Sheets y la app lo recoge. Una app no puede leer los chats. El método para analizar entrenos está en la pestaña `Instrucciones` de la hoja, y el formato que espera, en `js/logica/contexto.js`: si cambias uno, mira el otro.
- **Google Calendar** se lee y se copia desde el servidor, versión 2. Lo de Route va a un calendario aparte llamado «Route» y nunca se toca otro.

## Cosas que cuestan tiempo si no se saben

- GitHub Pages deja guardar cada archivo diez minutos: tras publicar, el móvil puede tardar eso en ver la versión nueva.
- La página lleva una política de seguridad estricta (`script-src 'self'`): ni scripts dentro del HTML, ni `onclick=`, ni `eval`.
- Las horas del calendario se guardan como texto local, no en milisegundos: así el cambio de hora no mueve nada.
- Al acabar un foco, el descanso empieza solo. `Foco.enMarcha()` también es cierto en un descanso: para saber si se está trabajando, `Foco.enFoco()`.
- Android puede matar la app cuando quiera. El foco, el descanso y las prácticas se calculan con la hora de inicio, no contando segundos.
- Una web solo puede avisar a otra app justo después de un toque (`navigator.userActivation`). Por eso a Route Bloqueo se le manda la serie entera de focos.
- Un solo botón relleno por pantalla. En la portada, el de la parte que toca ahora.
- La planta tarda en pintarse. Lo hace otro hilo, así que `montar()` vuelve enseguida y promete avisar; si el hilo falla, se pinta en el de siempre. Se rehace solo si cambian los datos, el tamaño o el color, y con «reducir movimiento» no se mueve nada. Nada de lo que ejecuta `obrero.js` puede tocar la página. Lo pintado se guarda en la caja `route-dibujos`, y `arranque.js` deja hecho en los ratos libres lo de las pantallas a las que aún no has ido.
- Nada de transiciones que se encadenen segundo a segundo (la corona, un contador): tienen al móvil repintando sin parar durante todo el foco.
- Al actualizar, Chrome a veces no suelta el service worker anterior hasta que se cierra la app. No se pierde nada: al volver a abrir manda el nuevo.
- El aviso «online» del navegador no siempre llega (una wifi sin internet, por ejemplo): lo pendiente se reintenta solo, como mucho cada minuto.
- En las pruebas, no interceptes la red cuando haya service worker: Playwright deja la actualización a medias.

## Los avisos

`js/logica/avisos.js` hace la lista de los próximos días y `js/motor/avisos.js` la deja en la caja `route-avisos`. La enseña `sw.js`, que también atiende los botones. Con la app cerrada tiene que llamarla el servidor, versión 2: solo sabe a qué horas, nunca qué dice cada aviso.

## Pendiente

- Probar en un Android de verdad: la llave con cámara y con NFC, los avisos con la pantalla apagada y con la app cerrada, la voz y los enlaces a otras apps.
- Compilar y probar `movil/`.
- `Comidas`, `Habitos` e `Impactos` existen en el servidor pero no tienen pantalla.
