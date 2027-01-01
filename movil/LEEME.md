# Route Bloqueo

La app pequeña que hace lo que una web no puede: mientras dura un foco de Route, tapa todo lo que no esté permitido.

**Estado: escrita, sin compilar y sin probar en un móvil.** El ordenador donde se escribió no tiene Java ni el SDK de Android. Antes de fiarte de ella, constrúyela y usa su botón «Probar un minuto».

## Cómo funciona

1. Al empezar un foco, Route abre `routebloqueo://foco?b=inicio-fin&a=paquetes`. `Entrada` lo apunta y se cierra al momento.
2. `Vigia`, un servicio de accesibilidad, sabe qué pantalla tienes delante. Si no está permitida, pone un telón y manda la app al fondo.
3. El telón tiene «Volver a Route», las apps permitidas y una salida: mantener pulsado diez segundos.
4. Al acabar el tramo, o si terminas o pausas el foco en Route, se abre todo. Con «Sin móvil en el descanso corto», ese descanso también va en el plan.

Sigue abierto siempre: teléfono, reloj y alarmas, ajustes, teclado, inicio, Route y los enlaces que abras desde ella. Además, lo que marques en la app y lo que dejes abierto en Route. Durante una llamada no se tapa nada.

Chrome entero se cierra. Si necesitas navegar mientras estudias, márcalo en la lista.

## Qué puede ver

El nombre de la app y de la pantalla que tienes delante, nada más: `canRetrieveWindowContent` está en falso y no pide permiso de internet. El enlace lo podría lanzar cualquier web, así que cada tramo se corta a las tres horas y el total a las cinco.

## Construirla

**En GitHub, sin instalar nada:** pestaña *Actions* → *Route Bloqueo* → *Run workflow*. Al acabar, baja el APK de *Artifacts* y ábrelo en el móvil. Sin una clave de firma guardada, cada versión nueva obliga a desinstalar la anterior.

**En el ordenador:** con un JDK 17 y el SDK de Android, `node movil/construir.mjs https://tu-usuario.github.io/tu-repositorio/`. Crea la clave en tu carpeta de usuario la primera vez: guárdala y no la subas.

## Ponerla en marcha en un Xiaomi

La app va diciendo qué falta. Por orden: permiso de accesibilidad (si sale en gris: intenta activarlo una vez para que Android enseñe la opción y después, en la información de la app, tres puntos, «Permitir ajustes restringidos»), batería «Sin restricciones» e inicio automático. Después, en Route: Avance → Bloqueo → Cerrar las demás apps → «Tengo Route Bloqueo instalada».

## Lo que no hace

- No impide desactivar el permiso en los ajustes. Es una ayuda para cumplir lo que has decidido, no una cárcel.
- Android solo deja que Route la avise justo después de un toque. Con los focos encadenados se le manda la serie entera de una vez.
- Una ventana flotante (un vídeo en miniatura, por ejemplo) no cuenta como cambiar de app.
