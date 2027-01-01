// Mente: soltar lo que te ronda, decidir qué hacer con ello y parar un rato.
import { pantallas, acciones, entradas, envios, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, haceTxt, diaTxt, mayus, plural } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, aviso, vibrar } from '../nucleo/ui.js';
import { objeto } from '../dibujo/objeto.js';
import { borrador, guardarBorrador } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import { VIAS, estadoDe, porDecidir, paraRevisar, tratadas, balance, urgente } from '../logica/dudas.js';
import { PRACTICAS, ORDEN, sugerida } from '../logica/practicas.js';
import { vaPractica } from '../logica/rumbo.js';
import * as Hoja from '../motor/hoja.js';
import { bandejaHtml } from './bandeja.js';
import { rumboHtml, objetivoHtml } from './rumbo.js';
import { leerHtml } from './leer.js';
import { tarjetaRama } from './hojas.js';

/** A quién llamar, antes que nada, si lo que se escribe habla de hacerse daño. */
export const ayuda = () => '<section class="tarjeta luz" data-clave="ayuda"><p class="f15"><b>Si estás pensando en hacerte daño, llama ahora al 024.</b> Es gratis, confidencial y atiende a cualquier hora. Si es urgente, al 112.</p><a class="btn btn-acc" href="tel:024">Llamar al 024</a></section>';
const fila = (d, pie) => `<li><button class="rz-d" data-a="ir" data-ruta="duda" data-id="${esc(d.id)}"><span class="col grow g2"><span class="rz-t">${esc(d.texto)}</span><small>${pie}</small></span>${ic('sigue', 16)}</button></li>`;
const chips = (id, l) => `<div class="fila envuelve" style="gap:8px">${l.map(([v, n]) => `<button class="chip" data-a="rz-${v.includes(':') ? v.split(':')[0] : v}" data-id="${esc(id)}" data-v="${v.split(':')[1] || ''}">${n}</button>`).join('')}</div>`;

/** Lo que tocaba mirar hoy: temores que ya se pueden comprobar y dudas que aparcaste hasta ahora. */
function revisar(l) {
  return `<section class="tarjeta luz" data-clave="rev"><h2 class="f16 s6">Toca mirarlo</h2><ul class="rz-rev">${l.map((d) => { const pred = d.via === 'desmontar' && estadoDe(d) !== 'aparcada', temor = (d.notas && d.notas.temor) || ''; return `<li data-clave="rv-${esc(d.id)}"><button class="rz-t" data-a="ir" data-ruta="duda" data-id="${esc(d.id)}">${esc(d.texto)}</button>${pred ? `<p class="nota">${temor ? `Temías: ${esc(temor.replace(/[.\s]+$/, ''))}. ` : ''}${d.prob != null ? `Le diste un ${d.prob} %. ` : ''}¿Ha pasado?</p>${chips(d.id, [['paso:no', 'No'], ['paso:parte', 'En parte'], ['paso:si', 'Sí']])}` : chips(d.id, [['trata', 'Tratarla'], ['otra', 'Otra semana'], ['suelta', 'Soltarla']])}</li>`; }).join('')}</ul></section>`;
}
function practica(l) {
  const e = D.examenesCerca()[0], s = D.sesiones()[0], items = D.diasMedita().flatMap(([, d]) => d.items || []).sort((a, b) => b.ini - a.ini), o = D.practicaPuesta(), v = vaPractica(o, D.diasMedita()), [k, porque] = v && !v.hoy && !v.cumplido ? [o.tipo, esc(mayus(o.cuando || 'La que te has propuesto'))] : sugerida({ hora: new Date().getHours(), examen: e ? e.faltan : null, entrenado: !!s && Date.now() - (s.endedAt || s.startedAt) < 3 * 3600000, dudas: porDecidir(l).length, ultima: items[0] ? items[0].tipo : null }), P = PRACTICAS[k];
  return `<section class="seccion" data-clave="pr"><h2>Parar un rato</h2><button class="rz-pr" data-a="ir" data-ruta="practica" data-id="${k}">${objeto('piedra')}<b>${P.nombre}</b><span class="nota">${porque}</span><span class="rz-va">Empezar${ic('sigue', 15)}</span></button>${objetivoHtml()}<div class="fila tira" style="gap:8px">${ORDEN.filter((x) => x !== k).map((x) => `<button class="chip" data-a="ir" data-ruta="practica" data-id="${x}">${ic(PRACTICAS[x].icono, 16)}${PRACTICAS[x].nombre}</button>`).join('')}</div></section>`;
}
/** Los chats con los que piensas o aprendes: su página guarda los retos que te ponen y por dónde ibas. */
const chatsHtml = () => { const l = D.chatsMente(), min = D.resumenFoco().ramas; return l.length ? `<section class="seccion" data-clave="chats"><div class="sec-cab"><h2>Tus chats</h2><button data-a="ch-nuevo">Añadir</button></div><ul class="frs" style="margin-top:-6px">${l.map((r) => tarjetaRama(r, min[r.id])).join('')}</ul></section>` : ''; };

pantallas.raices = {
  parte: 'raices',
  html() {
    const l = D.dudas(), hoy = clave(), txt = borrador('duda'), dec = porDecidir(l), rev = paraRevisar(l, hoy), apar = l.filter((d) => estadoDe(d) === 'aparcada' && !rev.includes(d)).sort((a, b) => (a.revisar < b.revisar ? -1 : 1)), trat = tratadas(l).filter((d) => !rev.includes(d)), b = balance(l), h = new Date().getHours(), dia = clave(Date.now() - 5 * 3600000), cierra = (h >= 20 || h < 4) && D.repaso().cierre !== dia;
    const pieDec = (d) => (d.via && VIAS[d.via] ? 'A medias · ' : '') + mayus(haceTxt(d.creada));
    return `${cabecera(NOMBRE.raices, '', { clase: 'chica' })}
    <form class="rz-nueva" data-f="duda-nueva"><textarea id="dn" class="campo" rows="2" data-e="duda-nueva" placeholder="¿Qué te ronda? Escríbelo tal como te salga" aria-label="Qué te ronda">${esc(txt)}</textarea>${txt.trim() ? '<button class="btn btn-acc" type="submit">Soltarlo aquí</button>' : ''}</form>${urgente(txt) ? ayuda() : ''}
    ${cierra ? `<button class="fila-b luz" data-a="ir" data-ruta="cierre">${ic('luna')}<span class="col grow g2"><b class="f15">Cerrar el día</b><span class="nota">Lo de hoy, lo de mañana y a dormir</span></span>${ic('sigue', 16)}</button>` : ''}
    ${bandejaHtml(Hoja.avisosRaices())}
    ${rev.length ? revisar(rev.slice(0, 4)) : ''}
    ${dec.length ? `<section class="seccion" data-clave="dec"><h2>Por decidir</h2><ul class="rz-l">${dec.slice(0, 5).map((d) => fila(d, pieDec(d))).join('')}</ul>${dec.length > 5 ? `<details class="plegado"><summary>Las demás (${dec.length - 5})</summary><ul class="rz-l">${dec.slice(5).map((d) => fila(d, pieDec(d))).join('')}</ul></details>` : ''}</section>` : ''}
    ${practica(l)}
    ${leerHtml()}
    ${rumboHtml()}
    ${chatsHtml()}
    <div>${apar.length ? `<details class="plegado" data-clave="apar"><summary>Aparcadas (${apar.length})</summary><ul class="rz-l">${apar.map((d) => fila(d, 'Hasta ' + diaTxt(d.revisar, hoy))).join('')}</ul></details>` : ''}
    ${trat.length ? `<details class="plegado" data-clave="trat"><summary>Tratadas (${trat.length})</summary>${b ? `<p class="nota f15" style="margin-bottom:10px">De ${b.n} temores que has comprobado, ${b.no === b.n ? 'no pasó ninguno' : plural(b.no, 'no pasó', 'no pasaron')}.${b.prob ? ` De media les dabas un ${b.prob} %.` : ''}</p>` : ''}<ul class="rz-l">${trat.slice(0, 40).map((d) => fila(d, (VIAS[d.via] || VIAS.soltar).hecho + ' · ' + haceTxt(d.tratada || d.creada))).join('')}</ul></details>` : ''}</div>
    <p class="pista centro">Se guarda en tu móvil y en tu hoja privada, en ningún sitio más. Si un día se hace cuesta arriba, el <a href="tel:024">024</a> atiende gratis a cualquier hora.</p>`;
  },
};
entradas['duda-nueva'] = (el) => { guardarBorrador('duda', el.value); pintarPronto(); };
envios['duda-nueva'] = () => { const c = document.getElementById('dn'), t = c.value.trim(); if (!t) { c.focus(); return; } const id = D.guardarDuda(t); guardarBorrador('duda', ''); c.value = ''; c.blur(); vibrar(12); if (!urgente(t)) aviso('Aquí se queda. Ya no hace falta que la sujetes tú.', { boton: 'Tratarla', alPulsar: () => nav.ir('duda', { id }) }); else nav.ir('duda', { id }); };

const cambia = (id, f, txt) => { const antes = D.duda(id); D.cambiarDuda(id, f); vibrar(10); aviso(txt, { boton: 'Deshacer', alPulsar: () => D.cambiarDuda(id, (d) => { for (const k of ['estado', 'via', 'tratada', 'revisar', 'paso']) if (antes[k] === undefined) delete d[k]; else d[k] = antes[k]; }) }); };
export const soltar = (id, txt = 'Soltada.') => cambia(id, (d) => { d.estado = 'soltada'; d.via = 'soltar'; d.tratada = Date.now(); delete d.revisar; }, txt);
export const aparcar = (id, dia) => cambia(id, (d) => { d.estado = 'aparcada'; d.revisar = dia; }, 'Aparcada hasta ' + diaTxt(dia) + '.');
export const siPaso = (id, v) => cambia(id, (d) => { d.paso = v; }, { no: 'Apuntado: no pasó.', parte: 'Apuntado: pasó en parte.', si: 'Apuntado: pasó.' }[v]);
acciones['rz-paso'] = (el) => siPaso(el.dataset.id, el.dataset.v);
acciones['rz-trata'] = (el) => nav.ir('duda', { id: el.dataset.id });
acciones['rz-otra'] = (el) => aparcar(el.dataset.id, sumarDias(clave(), 7));
acciones['rz-suelta'] = (el) => soltar(el.dataset.id);
