// Ajustes → Avisos: si Route puede avisarte, de qué y a qué hora, y qué es lo próximo que va a sonar.
import { pantallas, acciones, entradas, pintarPronto } from '../nucleo/pintar.js';
import { esc } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, interruptor, hoja, aviso, vibrar } from '../nucleo/ui.js';
import * as D from '../datos.js';
import * as Avisos from '../motor/avisos.js';
import { cuandoAviso } from '../logica/avisos.js';

/** Cómo está la cosa, en una frase, y lo que se puede hacer. */
const ESTADO = {
  no: ['mudo', 'Aquí no se puede avisar', 'Abre Route desde su icono, en Chrome para Android.'],
  pide: ['campana', 'Falta tu permiso', 'Android te lo pregunta una vez. Solo sonará lo que enciendas aquí abajo.', ['av-si', 'Permitir avisos']],
  negado: ['mudo', 'Android los tiene bloqueados', 'Mantén pulsado el icono de Route, entra en Información de la aplicación, después en Notificaciones, y actívalas.'],
  abierta: ['campana', 'Te avisa mientras está abierta', 'O recién cerrada. Para que avise siempre falta la parte de Google: se pone una vez, es gratis y son diez minutos.', ['av-como', 'Cómo se pone']],
  total: ['campana', 'Te avisa aunque esté cerrada', 'A la hora en punto. Tu Google solo sabe a qué hora llamar: lo que dice cada aviso no sale de este móvil.', ['av-prueba', 'Enviar uno de prueba']],
};
/** La línea que sale en Ajustes. */
export const avisosTxt = () => ({ no: 'Este navegador no puede', pide: 'Falta tu permiso', negado: 'Bloqueados en Android', abierta: 'Solo con Route abierta', total: 'También con Route cerrada' })[Avisos.situacion()];

const fila = (k, nombre, pista, hora = '') => { const c = D.cfgAvisos(), si = c[k]; return `<div data-clave="av-${k}">${interruptor('av-sw', si, nombre, pista, `data-k="${k}"`)}${si && hora ? `<div class="fila" style="padding-bottom:12px"><label class="grow nota" for="av-${hora}">A las</label><input class="campo hora" id="av-${hora}" type="time" value="${esc(c[hora])}" data-c="av-hora" data-k="${hora}"></div>` : ''}</div>`; };

pantallas.avisos = {
  parte: 'cielo', padre: 'ajustes',
  html() {
    const [icono, t, d, b] = ESTADO[Avisos.situacion()], l = Avisos.proximos().filter((a) => !a.foco && !a.google).slice(0, 4), st = D.ajustes(), o = D.practicaPuesta(), fallo = Avisos.fallo();
    return `${cabecera('Avisos')}
    <section class="tarjeta av-est"><i>${ic(icono, 24)}</i><div class="col g6"><h2 class="f16">${t}</h2><p class="nota">${d}</p>${fallo ? `<p class="nota"><b>Google ha contestado con un error:</b> ${esc(fallo)}</p>` : ''}</div>${b ? `<button class="btn btn-acc btn-peq" data-a="${b[0]}">${b[1]}</button>` : ''}</section>
    <section class="seccion"><h2>Lo que tú pones</h2><div>${fila('agenda', 'El calendario', 'Antes de cada cosa. Cuánto antes, lo eliges en cada una')}${fila('tareas', 'Las tareas con hora', 'Se marcan como hechas desde el propio aviso')}${fila('foco', 'El foco y los descansos', 'Al terminar, si estás en otra app')}</div></section>
    <section class="seccion"><h2>Para que no se te pase</h2><div>${fila('manana', 'Tu día, por la mañana', 'Un solo aviso con lo que hay. Si no hay nada, no suena', 'mananaHora')}${fila('entreno', 'Entrenar', 'Media hora antes de cuando sueles ir, los días que toca')}${o ? fila('practica', 'Tu práctica', 'Los días que aún te falten esa semana', 'practicaHora') : ''}${D.objetivoLectura() ? fila('lectura', 'Leer', 'Los días que aún te falten esa semana', 'lecturaHora') : ''}${st.batido ? fila('batido', 'El batido, a las ' + esc(st.batidoHora), 'Si Claude ya te lo recuerda, dile que pare: sonarían los dos') : ''}${fila('cierre', 'Cerrar el día', 'Y el domingo, repasar la semana', 'cierreHora')}</div></section>
    <section class="seccion"><h2>Lo próximo</h2>${l.length ? `<ul class="av-l">${l.map((a) => `<li data-clave="${esc(a.id)}${a.t}"><span class="nota num">${cuandoAviso(a.t)}</span><b class="f15">${esc(a.titulo)}</b></li>`).join('')}</ul>` : '<p class="nota f15">Nada en los próximos días.</p>'}</section>
    <p class="pista">Durante un foco, lo que puede esperar espera a que acabe. Si con el móvil bloqueado llegan tarde, es la batería: en los ajustes del móvil, Aplicaciones, Chrome, Ahorro de batería, elige «Sin restricciones».</p>`;
  },
};
acciones['av-sw'] = async (el) => {
  const k = el.dataset.k, si = !D.cfgAvisos()[k]; D.ajustarAvisos(k, si); vibrar(8); if (si && Avisos.situacion() === 'pide') dicho(await Avisos.encender()); else { await Avisos.preparar(); pintarPronto(); }
};
entradas['av-hora'] = async (el) => { if (!el.value) return; D.ajustarAvisos(el.dataset.k, el.value); await Avisos.preparar(); pintarPronto(); };
const dicho = (s) => aviso({ total: 'Listo: te avisa aunque esté cerrada.', abierta: 'Listo. De momento, mientras Route esté abierta.', negado: 'Android los tiene bloqueados. Mira cómo activarlos en Ajustes → Avisos.' }[s] || 'Sin avisos por ahora.', { ms: 5000 });
acciones['av-si'] = async () => dicho(await Avisos.encender());
acciones['av-prueba'] = async () => { aviso('Bloquea el móvil o sal de Route: llega en diez segundos.', { ms: 9000 }); await Avisos.probar(); };
/** Dónde están los pasos: en el repositorio desde el que se sirve la app. */
const guia = () => { const [, u] = /^([\w-]+)\.github\.io$/.exec(location.hostname) || [], r = location.pathname.split('/')[1]; return u && r ? `https://github.com/${u}/${r}/blob/main/docs/SERVIDOR.md` : ''; };
acciones['av-como'] = () => hoja(`<h2 class="t2">Avisar con la app cerrada</h2><p class="nota f15">Una web no puede despertarse sola. Lo hace tu propio Google: a la hora que toque, llama a Route y Route te enseña el aviso.</p>
  <ol class="pasos"><li>En el ordenador, entra en script.google.com con la cuenta de tu hoja y abre «Route API».</li><li>Cambia el código por el nuevo, pon el identificador de tu hoja y ejecuta <b>configurar</b>.</li><li>Publica una versión nueva de la misma implementación.</li><li>Vuelve aquí: lo de arriba dirá que avisa aunque esté cerrada.</li></ol>
  ${guia() ? `<a class="btn btn-acc" href="${guia()}" target="_blank" rel="noopener">Ver los pasos, uno a uno</a>` : ''}<button class="btn" data-a="av-mira">Ya está puesta: comprobar</button><p class="pista">Con lo mismo llega también Google Calendar dentro de Route.</p>`, { parte: 'cielo' });
acciones['av-mira'] = async (el) => { el.disabled = true; el.textContent = 'Preguntando a Google…'; const s = await Avisos.encender(); el.disabled = false; el.textContent = 'Ya está puesta: comprobar'; if (s === 'total') aviso('Hecho: ya te avisa aunque esté cerrada.'); else if (s === 'abierta') aviso(Avisos.fallo() ? 'Google contesta con un error. Está escrito arriba, en Avisos.' : 'Todavía contesta el servidor de antes.'); else dicho(s); };

// ---------- «Avísame», dentro de cada cosa ----------
/** Lo que hay que saber al ponerle un aviso a algo: nada, si ya llega siempre. */
export function notaAviso(otra = '') {
  const s = Avisos.situacion(); if (s === 'total') return ''; if (s === 'pide') return `<button type="button" class="btn-llano av-nota" data-a="av-si">${ic('campana', 16)}Falta tu permiso para avisarte. Darlo ahora</button>`;
  return `<p class="pista">${s === 'abierta' ? `De momento, solo mientras Route esté abierta.${otra}` : s === 'negado' ? 'Android tiene bloqueados los avisos de Route. Se activan en Ajustes → Avisos.' : 'Este navegador no puede avisarte.' + otra}</p>`;
}
/** Después de guardar algo con aviso: si falta el permiso, es el momento de pedirlo. */
export const trasGuardar = (conAviso) => (conAviso && Avisos.situacion() === 'pide' ? { boton: 'Permitir avisos', alPulsar: async () => dicho(await Avisos.encender()) } : null);
