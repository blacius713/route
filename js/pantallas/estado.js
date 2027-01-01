// Cómo va la conexión con la hoja: la luz de arriba y la pantalla que la explica.
import { pantallas, acciones, pintarPronto } from '../nucleo/pintar.js';
import { esc, plural, haceTxt } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, aviso, interruptor } from '../nucleo/ui.js';
import { recordar } from '../nucleo/memoria.js';
import { explica, esDemo } from '../nucleo/api.js';
import { VERSION } from '../nucleo/config.js';
import * as D from '../datos.js';
import * as Hoja from '../motor/hoja.js';

function situacion() {
  const e = D.elAlmacen().estado, n = e.pendientes, sube = n ? plural(n, 'cambio por subir', 'cambios por subir') : '';
  if (!e.disco) return { c: 'mal', t: 'El móvil no tiene sitio', d: 'No puedo guardar los últimos cambios. Libera espacio y no cierres la app hasta que esta luz vuelva a estar en verde.' };
  if (e.red === 'clave') return { c: 'mal', t: 'Sin conectar', d: 'Route no tiene la clave de tu hoja en este móvil. Ábrela una vez con tu enlace personal, el que acaba en #k=…, y quedará guardada. Mientras tanto, todo lo que apuntes se queda aquí.' };
  if (e.red === 'sinred') return { c: 'med', t: 'Sin conexión' + (sube ? ' · ' + sube : ''), d: 'Puedes seguir usando la app: lo que cambies se guarda en el móvil y sube solo cuando vuelva internet.' };
  if (e.red === 'error') return { c: 'med', t: 'La hoja no contesta', d: 'Motivo: ' + explica({ code: e.error }) + '. Tus cambios están guardados en el móvil y se reintenta solo.' };
  if (n) return { c: 'med', t: sube.charAt(0).toUpperCase() + sube.slice(1), d: 'Están guardados en el móvil. Suben en unos segundos.' };
  if (e.red === 'inicio') return { c: 'med', t: 'Conectando', d: 'Leyendo tu hoja por primera vez desde que has abierto la app.' };
  return { c: 'bien', t: 'Todo guardado', d: 'El móvil y tu hoja tienen lo mismo.' };
}
/** La luz de la cabecera. Solo lleva texto cuando hay algo que contar. */
export function luzEstado() { const s = situacion(); return `<button class="luz-e ${s.c}" data-a="ir" data-ruta="estado" aria-label="Estado: ${esc(s.t)}"><i></i>${s.c === 'mal' ? `<span>${esc(s.t)}</span>` : ''}</button>`; }

pantallas.estado = {
  parte: 'tronco', padre: 'ajustes',
  html() {
    const s = situacion(), e = D.elAlmacen().estado, u = Hoja.ultimaSync(), parada = Hoja.fitbitParada(), renovar = D.ajustes().fitbitRenovar;
    return `${cabecera('Conexión')}
    <section class="tarjeta"><div class="fila"><span class="luz-e ${s.c}"><i></i></span><b class="f16">${esc(s.t)}</b></div><p class="nota">${esc(s.d)}</p>${e.leido ? `<span class="pista">Última lectura de la hoja: ${haceTxt(e.leido)}</span>` : ''}<button class="btn btn-peq" data-a="sincronizar">${ic('refrescar', 18)}Sincronizar ahora</button></section>
    <section class="tarjeta"><div class="fila">${ic('pulso', 20, 'style="color:var(--core)"')}<b class="f16">Fitbit</b></div>
      <p class="nota">${u ? (parada ? 'No llega nada desde ' + haceTxt(u) + '. Lo normal es cada 15 minutos.' : 'Último dato: ' + haceTxt(u) + '.') : 'Todavía no sé cuándo llegó el último dato.'}</p>
      ${parada ? `<p class="nota">Casi siempre es que ha caducado el permiso de Google. Se renueva abriendo el enlace de renovación en una ventana de incógnito, con la cuenta dueña de la hoja.</p>${renovar ? `<a class="btn btn-neon btn-peq" href="${esc(renovar)}" target="_blank" rel="noopener">Abrir el enlace de renovación</a>` : '<button class="btn btn-peq" data-a="ir" data-ruta="ajustes" data-id="tronco">Guardar ese enlace en Ajustes</button>'}` : ''}</section>
    ${Hoja.hayGoogle() ? `<section class="tarjeta" style="gap:4px"><div class="fila">${ic('calendario', 20, 'style="color:var(--core)"')}<b class="f16">Google Calendar</b></div><p class="nota">En el calendario de Route ves también los que tienes marcados en Google.</p>${interruptor('aj-sw', D.ajustes().copiaGoogle, 'Copiar lo de Route a Google', 'En un calendario aparte, «Route». Así el móvil te avisa aunque la app esté cerrada', 'data-k="copiaGoogle"')}</section>` : ''}
    <span class="pista centro">Route ${VERSION}${esDemo ? ' · demostración con datos inventados' : ''}</span>`;
  },
};
acciones.sincronizar = async () => {
  aviso('Sincronizando…'); recordar('sinGoogle', null); const a = D.elAlmacen(); await a.subir(); const bien = await a.refrescar(); Hoja.traerFitbit(true); Hoja.traerBandeja(true); Hoja.traerGoogle(true); pintarPronto();
  aviso(bien ? 'Sincronizado.' : 'No he podido: ' + explica({ code: a.estado.red === 'sinred' ? 'offline' : a.estado.red === 'clave' ? 'token' : a.estado.error }) + '.');
};
