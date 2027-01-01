// Los descansos del foco: qué hacer en cada uno, el paseo a una hora fija y el día libre.
import { acciones } from '../nucleo/pintar.js';
import { DIAS, DIA1 } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, rehoja, interruptor, vibrar } from '../nucleo/ui.js';
import * as D from '../datos.js';
import * as Foco from '../motor/foco.js';
import { IDEAS, paseo, diasTxt } from '../logica/pausa.js';
import { editarEvento } from './evento.js';

/** Lo que se propone en el descanso en marcha. Con el bloqueo puesto (`cerrado`) no hay otra pantalla a la que ir. */
export function ideaHtml(t, { cerrado = false } = {}) {
  const x = IDEAS[t.idea]; if (!x) return '';
  return `<div class="fo-idea" data-clave="idea"><i>${ic(x.icono, 26)}</i><div class="col grow g2"><b class="f16">${x.t}</b><span class="nota">${x.como}</span></div><button class="btn-ic llano" data-a="pa-otra" aria-label="Otra idea">${ic('refrescar', 19)}</button></div>
    ${cerrado ? '' : x.practica ? `<button class="chip fo-ex p-raices" data-a="ir" data-ruta="practica" data-id="${x.practica}">${ic('play', 14)}Hacerlo con guía</button>` : t.idea === 'fuera' ? '' : '<p class="pista centro">Deja el móvil en la mesa: si lo miras, descansas menos.</p>'}`;
}
acciones['pa-otra'] = () => { Foco.otraIdea(); vibrar(8); };

const lista = (k) => D.cfgFoco()[k] || [], cambia = (k, v) => D.ajustarFoco(k, lista(k).includes(v) ? lista(k).filter((x) => x !== v) : [...lista(k), v]);
function cuerpo() {
  const c = D.cfgFoco(), sin = lista('sinIdeas'), libres = lista('libres'), p = paseo(D.agenda()); return `<h2 class="t2">Tus descansos</h2>
    <div class="col" style="gap:10px"><h3 class="etiq">Qué te propongo</h3><div class="fila envuelve" style="gap:8px">${Object.entries(IDEAS).map(([k, x]) => `<button class="chip ${sin.includes(k) ? '' : 'on'}" aria-pressed="${!sin.includes(k)}" data-a="pa-idea" data-v="${k}">${ic(x.icono, 16)}${x.corto}</button>`).join('')}</div><p class="pista">Caminar sale uno de cada dos. Si acabas de entrenar o es tarde, salen las tranquilas.</p></div>
    ${c.bloqueo === 'no' ? '' : `<div>${interruptor('pa-sin', c.sinMovil, 'Sin móvil en el descanso corto', 'El bloqueo sigue hasta que acabe. Mirar el móvil descansa menos')}</div>`}
    <button class="fila-b" data-a="pa-paseo">${ic('calendario')}<span class="col grow g2"><b class="f15">Caminar a una hora fija</b><span class="nota">${p ? diasTxt(p[1].rep.dias) + (p[1].hora ? ' a las ' + p[1].hora : '') : 'Te avisa el calendario, aunque Route esté cerrada'}</span></span>${ic('sigue', 16)}</button>
    <div class="col" style="gap:10px"><h3 class="etiq">Día libre</h3><div class="siete" role="group" aria-label="Día libre">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="dia-c ${libres.includes(d) ? 'on' : ''}" aria-pressed="${libres.includes(d)}" aria-label="${DIAS[d]}" data-a="pa-libre" data-d="${d}">${DIA1[d]}</button>`).join('')}</div><p class="pista">Ese día la portada no te manda a concentrarte y, en la planta, descansar cuenta.</p></div>
    <button class="btn-llano centro" data-a="fo-ajustes">Cuánto dura cada descanso</button>`;
}
acciones['pa-ver'] = () => hoja(cuerpo(), { parte: 'hojas' });
acciones['pa-idea'] = (el) => { cambia('sinIdeas', el.dataset.v); vibrar(6); rehoja(cuerpo()); };
acciones['pa-libre'] = (el) => { cambia('libres', +el.dataset.d); vibrar(6); rehoja(cuerpo()); };
acciones['pa-sin'] = () => { D.ajustarFoco('sinMovil', !D.cfgFoco().sinMovil); vibrar(8); rehoja(cuerpo()); };
/** Después de comer, de lunes a viernes: se guarda como algo que se repite en el calendario, y ahí se cambia. */
acciones['pa-paseo'] = () => { const p = paseo(D.agenda()); if (p) editarEvento(p[0]); else editarEvento(null, { tipo: 'otro', titulo: 'Caminar 15 minutos', hora: '15:30', fin: '15:45', rep: { dias: [1, 2, 3, 4, 5], cada: 1 } }); };
