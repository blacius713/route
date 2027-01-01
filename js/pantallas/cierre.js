// Cerrar el día: ver lo hecho, dejar escrito mañana y soltar lo que ronda. Escribir lo pendiente antes de acostarse ayuda a dormirse antes.
import { pantallas, acciones, entradas, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, suma, plural, durTxt } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, vibrar } from '../nucleo/ui.js';
import { borrador, guardarBorrador } from '../nucleo/memoria.js';
import * as D from '../datos.js';
import * as F from '../logica/foco.js';
import { lineas } from '../logica/captura.js';
import { urgente } from '../logica/dudas.js';
import { LEER } from '../logica/lectura.js';
import { listaTareas } from './tareas.js';
import { filaEvento } from './calendario.js';
import { ayuda } from './raices.js';

/** El día que se cierra. Hasta las cinco de la mañana sigue siendo el de ayer. */
const elDia = (t = Date.now()) => clave(t - 5 * 3600000);
let hecho = null; // lo que se acaba de guardar

function loDeHoy(dia) {
  const l = [], foco = suma(((new Map(D.diasFoco()).get(dia) || {}).items || []).filter((x) => x.rama !== LEER), (x) => x.min), leido = D.ratosLeer().filter((x) => elDia(x.ini) === dia), lm = suma(leido, (x) => x.min), lp = suma(leido, (x) => x.pag), t = D.tareas().filter((x) => x.hecha && elDia(x.hecha) === dia), s = D.sesiones().find((x) => elDia(x.startedAt) === dia), m = suma(((new Map(D.diasMedita()).get(dia) || {}).items || []), (x) => x.min);
  if (foco) l.push(['reloj', F.minTxt(foco) + ' de foco', 'hojas']); if (t.length) l.push(['bien', t.length === 1 ? t[0].t : plural(t.length, 'tarea hecha', 'tareas hechas'), 'hojas']); if (s) l.push(['pesa', D.tipoTxt(s.type) + (s.endedAt ? ', ' + durTxt(s.endedAt - s.startedAt) : ''), 'tronco']); if (m) l.push(['viento', F.minTxt(m) + ' de calma', 'raices']);
  if (leido.length) l.push(['libro', lm ? F.minTxt(lm) + ' de lectura' + (lp ? ', ' + plural(lp, 'página', 'páginas') : '') : lp ? plural(lp, 'página leída', 'páginas leídas') : 'Has leído', 'raices']);
  return l.length ? `<ul class="ci-hoy">${l.map(([i, x, p]) => `<li class="p-${p}">${ic(i, 19)}<span class="corta">${esc(x)}</span></li>`).join('')}</ul>` : '<p class="nota f15">Hoy no hay nada apuntado. También hay días así.</p>';
}

pantallas.cierre = {
  parte: 'raices', padre: 'raices',
  html() {
    if (hecho) return `<div class="pr-centro" style="gap:14px">${ic('luna', 44, 'style="color:var(--core)"')}<h1 class="t1 centro">Día cerrado</h1><p class="nota f15 centro">${[hecho.t ? plural(hecho.t, 'cosa', 'cosas') + ' para mañana' : '', hecho.d ? 'una duda en ' + NOMBRE.raices : ''].filter(Boolean).join(' y ') || 'Mañana será otro día'}. Ya no hace falta que lo sujetes tú.</p></div>
      <button class="btn btn-acc" data-a="ir" data-ruta="practica" data-id="lenta" data-reemplaza>${ic('viento', 17)}Respirar dos minutos</button><button class="btn" data-a="ir" data-ruta="inicio">Dejarlo aquí</button>`;
    const dia = elDia(), man = sumarDias(dia, 1), g = D.tareas().filter((t) => !t.hecha && t.para === man), ev = D.eventos(man, man).filter((e) => !e.hecho), r = borrador('ronda');
    return `${cabecera('Cerrar el día')}<section class="tarjeta" data-clave="hoy"><h2 class="f16 s6">Hoy</h2>${loDeHoy(dia)}</section>
    <section class="seccion" data-clave="man"><h2><label for="ci-m">¿Qué toca mañana?</label></h2>${ev.length ? `<ul class="evs">${ev.map((e) => filaEvento(e)).join('')}</ul>` : ''}${listaTareas(g, { fecha: false })}<textarea id="ci-m" class="campo" rows="3" data-e="ci-manana" placeholder="Una cosa por línea, cuanto más concreta mejor">${esc(borrador('manana'))}</textarea></section>
    <section class="seccion" data-clave="ron"><h2><label for="ci-r">¿Te ronda algo?</label></h2><textarea id="ci-r" class="campo" rows="2" data-e="ci-ronda" placeholder="Suéltalo aquí. Mañana decides qué hacer con ello">${esc(r)}</textarea></section>${urgente(r) ? ayuda() : ''}
    <button class="btn btn-acc" data-a="ci-cierra">${ic('luna', 17)}Cerrar el día</button>`;
  },
  alEntrar() { hecho = null; },
};
entradas['ci-manana'] = (el) => guardarBorrador('manana', el.value);
entradas['ci-ronda'] = (el) => { guardarBorrador('ronda', el.value); pintarPronto(); };
acciones['ci-cierra'] = () => {
  const dia = elDia(), man = sumarDias(dia, 1), l = lineas(borrador('manana')), d = borrador('ronda').trim();
  for (const x of l) D.apuntarLinea(x, { para: man }, dia);
  if (d) D.guardarDuda(d); hecho = { t: l.length, d: !!d }; D.guardarRepaso({ cierre: dia }); guardarBorrador('manana', ''); guardarBorrador('ronda', ''); vibrar([12, 80, 18]); scrollTo(0, 0);
};
