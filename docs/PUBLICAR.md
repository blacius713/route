# Publicar la app

La app es esta carpeta tal cual: no hay nada que compilar. Se publica en GitHub Pages, desde la rama principal.

## Antes

1. `npm test` y `python tests/movil/pruebas.py`, todo en verde.
2. `node herramientas/sellar.mjs`. Si contesta «Ya estaba al día», perfecto.
3. Mira que no se cuele nada personal. **No se suben nunca** `ACCESOS.md`, `CONTEXTO_PRIVADO.md` ni las notas de peticiones.

## Desde el navegador, sin instalar nada

En el repositorio, *Add file* → *Upload files*, y arrastra desde el explorador. En este orden, con un *Commit* en cada paso:

1. La carpeta `js`.
2. Las demás carpetas y los archivos sueltos, menos los tres del paso 3.
3. `index.html`, `sw.js` y `manifest.webmanifest`.

El orden importa: hasta el paso 3 la gente sigue con la versión de antes, que no usa las carpetas nuevas. Al revés habría unos minutos con la app a medias.

Ojo con lo que subes: borrar después un archivo no lo quita del historial, que también es público.

## Qué pasa en el móvil

- La versión nueva puede tardar hasta diez minutos: es lo que GitHub Pages deja guardar cada archivo.
- Quien venga de la versión anterior la recibe sola al abrir. Los datos guardados en el móvil, los cambios sin subir y un entreno a medias pasan a la nueva.
- Desde la 5, cuando hay versión nueva sale un aviso con «Actualizar».

## Si algo va mal

Vuelve a subir los `index.html` y `sw.js` anteriores (están en *History*, en cada archivo). La versión antigua recupera los datos de la hoja. Lo único que no entiende son las cosas nuevas (tareas, dudas, calendario), que se quedan guardadas en la hoja hasta que vuelvas.
