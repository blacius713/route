// Repasar la semana: cinco minutos el domingo por la tarde, o cuando quieras. De arriba abajo: lo hecho, lo que se quedó atrás y lo que viene.
import { pantallas, acciones, entradas } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, lunesDe, diaSemana, diaTxt, plural, num } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, aviso, vibrar } from '../nucleo/ui.js';
import { borrador, guardarBorrador } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as Hoja from '../motor/hoja.js';
import * as F from '../logica/foco.js';
import * as S from '../logica/semana.js';
import { semanaQueToca, cuandoTxt } from '../logica/tareas.js';
import { lineas } from '../logica/captura.js';
import { porDecidir, paraRevisar } from '../logica/dudas.js';
import { filaEvento } from './calendario.js';
import { rumboSemana } from './rumbo.js';

const chips = (accion, id, l) => `<div class="fila envuelve" style="gap:8px">${l.map(([v, n]) => `<button class="chip" data-a="${accion}" data-id="${esc(id)}" data-v="${v}">${n}</button>`).join('')}</div>`;
/** Una cosa por decidir: qué es, los botones para moverla y una x para dejarla ir. */
const decide = (accion, id, nombre, pie, l, [vx, tx]) => `<li class="rs" data-clave="rs-${esc(id)}"><div class="fila"><div class="col grow g2"><span class="f15">${esc(nombre)}</span><small>${pie}</small></div><button class="btn-ic llano" data-a="${accion}" data-id="${esc(id)}" data-v="${vx}" aria-label="${tx}: ${esc(nombre)}">${ic('x', 18)}</button></div>${chips(accion, id, l)}</li>`;
const filaTarea = (t, hoy, l) => decide('rs-tarea', t.id, t.t, [cuandoTxt(t, hoy) || 'Desde ' + diaTxt(clave(t.creada), hoy), esc(D.nombreRama(t.rama))].filter(Boolean).join(' · '), l, ['soltar', 'Soltarla']);

function loHecho(hoy) {
  const d = { sesiones: D.sesiones(), foco: D.diasFoco(), tareas: D.tareas(), medita: D.diasMedita(), dudas: D.dudas(), lectura: D.ratosLeer() }, a = S.hecho(d, hoy), b = S.hecho(d, hoy, 7), dif = a.foco - b.foco, pd = (k) => (Hoja.diaFitbit(k) || {}).pasos, pa = S.pasosMedios(pd, hoy), pb = S.pasosMedios(pd, hoy, 7);
  const pie = [Math.abs(dif) >= 15 && b.foco ? F.minTxt(Math.abs(dif)) + (dif > 0 ? ' más' : ' menos') + ' de foco que la anterior' : '', a.cerrados ? `${a.limpios} de ${plural(a.cerrados, 'foco', 'focos')} sin despistes` : '', pa ? num(pa, 0) + ' pasos al día' + (pb && Math.abs(pa - pb) >= 500 ? (pa > pb ? ', más' : ', menos') + ' que la anterior' : '') : '', a.calma ? F.minTxt(a.calma) + ' de calma' : '', a.lectura ? plural(a.lectura, 'día', 'días') + ' de lectura' : '', a.dudas ? plural(a.dudas, 'duda tratada', 'dudas tratadas') : ''].filter(Boolean);
  return `<section class="tarjeta" data-clave="hecho"><h2 class="f16 s6">Lo que has hecho en siete días</h2><div class="medidas"><div class="p-hojas"><span class="etiq">Foco</span><b class="num">${a.foco ? F.minTxt(a.foco) : '–'}</b><small>en total</small></div><div class="p-hojas"><span class="etiq">Tareas</span><b class="num">${a.tareas || '–'}</b><small>${a.tareas === 1 ? 'hecha' : 'hechas'}</small></div><div class="p-tronco"><span class="etiq">Entrenos</span><b class="num">${a.entrenos || '–'}</b><small>${b.entrenos ? 'la anterior, ' + b.entrenos : 'esta semana'}</small></div></div>${pie.length ? `<p class="nota">${pie.join(' · ')}</p>` : ''}</section>`;
}

pantallas.semana = {
  parte: 'cielo', padre: 'hojas',
  html() {
    const hoy = clave(), g = D.gruposTareas(), { nombre: sem, corto } = semanaQueToca(hoy), viejas = S.olvidadas(g.libres, hoy).slice(0, 6), quietos = S.parados({ ramas: D.frentes(), foco: D.diasFoco(), tareas: D.tareas() }, hoy), l = D.dudas(), nd = porDecidir(l).length, nr = paraRevisar(l, hoy).length;
    const ev = D.eventos(sumarDias(hoy, 1), sumarDias(hoy, 8)).filter((e) => !e.hecho && (e.tipo === 'examen' || e.tipo === 'reunion' || !e.rep)).slice(0, 8), antes = D.repaso().nota;
    const bloque = (n, t, h) => `<section class="seccion" data-clave="${n}"><h2>${t}</h2>${h}</section>`;
    return `${cabecera('Repasar la semana', 'Unos cinco minutos')}${antes ? `<p class="nota f15">La última vez te propusiste: <span class="soft">${esc(antes)}</span></p>` : ''}${loHecho(hoy)}${rumboSemana()}
    ${g.atrasadas.length ? bloque('atras', 'Se quedaron atrás', `<ul class="rss">${g.atrasadas.slice(0, 12).map((t) => filaTarea(t, hoy, [['hoy', 'Hoy'], ['sem', corto], ['libre', 'Algún día']])).join('')}</ul>`) : ''}
    ${viejas.length ? bloque('viejas', 'Llevan tiempo esperando', `<ul class="rss">${viejas.map((t) => filaTarea(t, hoy, [['sem', corto], ['sigue', 'Dejarla ahí']])).join('')}</ul>`) : ''}
    ${quietos.length ? bloque('quietos', 'Frentes sin moverse', `<ul class="rss">${quietos.map(({ r, dias }) => decide('rs-rama', r.id, r.nombre, (dias > 60 ? 'Más de dos meses' : dias + ' días') + ' sin foco, tareas ni notas', [['paso', 'Siguiente paso'], ['sigue', 'Está en pausa']], ['cerrar', 'Cerrarlo'])).join('')}</ul>`) : ''}
    ${nd + nr ? `<button class="fila-b p-raices" data-a="ir" data-ruta="raices">${ic('duda')}<span class="col grow g2"><b class="f15">${[nd ? plural(nd, 'duda por decidir', 'dudas por decidir') : '', nr ? nr + ' que revisar' : ''].filter(Boolean).join(' y ')}</b><span class="nota">En ${NOMBRE.raices}</span></span>${ic('sigue', 16)}</button>` : ''}
    ${ev.length ? bloque('viene', 'Lo que viene', `<ul class="evs">${ev.map((e) => filaEvento(e, { dia: true })).join('')}</ul>`) : ''}
    <section class="seccion" data-clave="plan"><h2><label for="rs-p">¿Qué quieres sacar ${sem === 'Esta semana' ? 'esta semana' : 'la semana que viene'}?</label></h2><textarea id="rs-p" class="campo" rows="3" data-e="rs-plan" placeholder="Una cosa por línea. Con tres va bien.">${esc(borrador('semana'))}</textarea>
      <label class="etiq" for="rs-n">¿Y qué harías distinto?</label><input id="rs-n" class="campo" data-e="rs-nota" value="${esc(borrador('semanaNota'))}" placeholder="Opcional, te lo recordaré" autocomplete="off" enterkeyhint="done"></section>
    <button class="fila-b p-raices" data-a="ir" data-ruta="charla">${ic('chat')}<span class="col grow g2"><b class="f15">Pensarlo con Claude</b><span class="nota">La charla de la semana, con todo esto ya escrito</span></span>${ic('sigue', 16)}</button>
    <button class="btn btn-acc" data-a="rs-cerrar">Cerrar la semana</button>`;
  },
};
entradas['rs-plan'] = (el) => guardarBorrador('semana', el.value);
entradas['rs-nota'] = (el) => guardarBorrador('semanaNota', el.value);

acciones['rs-tarea'] = (el) => {
  const { id, v } = el.dataset, hoy = clave(), antes = D.tareas().find((t) => t.id === id); if (!antes) return; vibrar(10); if (v === 'soltar') { aviso('Fuera de la lista.', { boton: 'Deshacer', alPulsar: D.borrarTarea(id) }); return; }
  const s = semanaQueToca(hoy); D.cambiarTarea(id, (t) => { if (v === 'sigue') { t.visto = Date.now(); return; } delete t.para; delete t.sem; if (v === 'hoy') t.para = hoy; if (v === 'sem') t.sem = s.sem; if (v === 'libre') t.visto = Date.now(); });
  aviso({ hoy: 'Pasa a hoy.', sem: s.nombre + '.', libre: 'Sin fecha.', sigue: 'Se queda. Te la vuelvo a enseñar en dos semanas.' }[v], { boton: 'Deshacer', alPulsar: () => D.cambiarTarea(id, (t) => { for (const k of ['para', 'sem', 'visto']) if (antes[k]) t[k] = antes[k]; else delete t[k]; }) });
};
acciones['rs-rama'] = (el) => {
  const { id, v } = el.dataset, n = D.nombreRama(id); if (v === 'paso') { nav.ir('frente', { id }); return; } vibrar(10);
  if (v === 'cerrar') aviso(n + ', cerrado.', { boton: 'Deshacer', alPulsar: D.cerrarRama(id) }); else { D.cambiarRama(id, (r) => { r.visto = Date.now(); }); aviso('Vale. Te pregunto otra vez en diez días.'); }
};
acciones['rs-cerrar'] = async () => {
  const hoy = clave(), { sem } = semanaQueToca(hoy), l = lineas(borrador('semana')), nota = borrador('semanaNota').trim(), finde = [0, 6].includes(diaSemana(hoy));
  for (const x of l) D.apuntarLinea(x, { sem });
  D.guardarRepaso({ at: Date.now(), nota, ...(finde || S.tocaRepasar(null) ? { ultimo: S.tocaRepasar(null) || lunesDe(hoy) } : {}) }); guardarBorrador('semana', ''); guardarBorrador('semanaNota', ''); vibrar([12, 60, 18]); await nav.atras('hojas'); aviso(l.length ? 'Semana cerrada. ' + plural(l.length, 'cosa', 'cosas') + ' para la que empieza.' : 'Semana cerrada.');
};
