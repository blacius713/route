# El servidor: Apps Script y la hoja

Route funciona con el servidor que ya hay. La versión 2 avisa en el móvil con la app cerrada, añade Google Calendar en los dos sentidos, baja solo lo que ha cambiado, comprueba que nadie haya escrito en medio y se asegura de que la hoja tenga sitio.

## Si no vas a poner la versión 2 todavía

En la pestaña `RouteDB`, abajo del todo, añade 2.000 filas. El servidor de ahora escribe en la fila siguiente sin mirar si existe, y la app nueva crea unos cuatro documentos al día.

## Poner la versión 2 (unos diez minutos)

1. Entra en script.google.com con la cuenta dueña de la hoja y abre el proyecto **Route API**, no el de la Fitbit.
2. Sustituye todo `Código.gs` por `servidor/Code.gs` y cambia `__SHEET_ID__` por el ID de tu hoja: el trozo largo de su dirección, entre `/d/` y `/edit`.
3. En *Configuración del proyecto*, marca «Mostrar el archivo de manifiesto appsscript.json» y sustituye su contenido por `servidor/appsscript.json`.
4. Elige la función `configurar` y pulsa *Ejecutar*. Google pedirá cuatro permisos: la hoja, el calendario, conectarse a un servicio externo (el que despierta al móvil) y ejecutarse a ciertas horas. Como el script es tuyo y no está verificado, avisará: *Configuración avanzada* → *Ir a Route API*. La clave no cambia.
5. *Implementar* → *Gestionar implementaciones* → lápiz → Versión: **Nueva versión** → *Implementar*. Tiene que ser la misma implementación: con «Nueva implementación» cambia la dirección y la app deja de encontrarla.
6. En Route, toca el punto de color de arriba: debe salir la tarjeta de Google Calendar. En Ajustes → Avisos, pulsa «Ya está puesta: comprobar»: debe decir «Te avisa aunque esté cerrada».

**Para volver atrás:** en el paso 5, elige la versión anterior en vez de «Nueva versión».

## Google Calendar

- Route lee los calendarios que tengas **marcados** en Google Calendar con esa misma cuenta.
- Lo que apuntas en Route se copia a un calendario aparte llamado «Route». Sus avisos son los que elijas al apuntarlo. Si no eliges: un examen, la víspera a las ocho y dos horas antes; una reunión o un entreno, media hora; lo demás, diez minutos; algo corto, como un paseo, lo más justo que deja Google, cinco. Se puede quitar en la tarjeta de Google Calendar.
- Cuando Route ya avisa por su cuenta, las copias se callan para no avisar dos veces. Los exámenes siguen avisando por los dos lados.
- **Un calendario de otra cuenta** (el de clase o el del trabajo) hay que compartirlo: con esa cuenta, en los ajustes del calendario, «Compartir con determinadas personas», añade la cuenta dueña de la hoja con «Ver todos los detalles del evento» y acepta la invitación. Si la organización no deja compartir hacia fuera, queda apuntar en Route lo importante.

## Los avisos con la app cerrada

- Se encienden en Ajustes → Avisos. Hasta que la versión 2 no está puesta, Route solo avisa abierta o recién cerrada.
- Mientras haya un móvil apuntado, Google ejecuta `despertar()` cada cinco minutos. Si algo toca antes de la vez siguiente, espera despierto para que llegue en punto. Con 40 minutos de espera al día deja de apurar, y entonces un aviso puede llegar hasta cinco minutos tarde. Google da 90 minutos al día para todo.
- El servidor solo guarda a qué horas hay que llamar y la dirección del móvil en el servicio de avisos del navegador. Lo que dice cada aviso no sale del móvil. Está en las propiedades del script, no en la hoja.
- Las claves con las que firma las crea él la primera vez. Si se borran, hay que volver a encender los avisos en la app.
- Si el móvil ahorra mucha batería, quítale la restricción a Chrome. En un Xiaomi está en [Ahorro de batería de aplicaciones](https://dontkillmyapp.com/xiaomi), «Sin restricciones».

## La bandeja: que tus chats dejen cosas

`configurar()` crea la pestaña `Bandeja`. Cada fila es `fecha | origen | tipo | texto | para | hora | enlace`. El mensaje que hay que pegar en cada chat sale de la app: Ajustes → Tus chats, o dentro de cada frente, «Que este chat mande cosas aquí». En Route decides qué entra; nada se guarda solo.

## Si se para la Fitbit

Se nota porque `Control` → `ultima_sync` deja de avanzar aunque `estado` diga `OK`. Casi siempre es el permiso caducado. Se renueva abriendo la dirección de renovación (guardada fuera de este repo) con la cuenta dueña de la hoja. Si vuelve a pasar a los siete días justos, el proyecto de Google Cloud está en «Testing»: hay que pasarlo a «In production».
