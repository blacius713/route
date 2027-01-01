// Lo que han dejado tus chats en la hoja: aquí decides, cosa a cosa, qué entra y qué no.
import { acciones } from '../nucleo/pintar.js';
import { esc, clave, diaTxt, plano, plural, clonar } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { aviso, hoja, copiar, vibrar } from '../nucleo/ui.js';
import * as D from '../datos.js';
import * as Hoja from '../motor/hoja.js';
import { mensajeParaChat, PESTANA } from '../logica/bandeja.js';
import { leerRumbo, leerPractica, practicaTxt } from '../logica/rumbo.js';
import { leerLibro } from '../logica/lectura.js';
import { editarEvento } from './evento.js';

const CLASE = { examen: 'examen', reunion: 'reunion' }, esFecha = (a) => a.tipo === 'fecha', cabe = (a) => a.tipo !== 'novedad' && (!esFecha(a) || a.para);
export function bandejaHtml(l) {
  if (!l.length) return ''; const v = l.slice(0, 12), juntos = l.filter(cabe);
  return `<section class="tarjeta luz" data-clave="bandeja"><div class="fila entre"><h2 class="f16 s6">Te han dejado tus chats</h2>${juntos.length > 1 ? `<button class="chip" data-a="bj-todo" data-ids="${esc(juntos.map((a) => a.id).join(','))}">Guardar ${juntos.length}</button>` : ''}</div><ul class="bjs">${v.map(fila).join('')}</ul>${l.length > v.length ? `<p class="pista">Y ${l.length - v.length} más.</p>` : ''}</section>`;
}
/** Qué dice cada cosa y con qué palabra se acepta. */
function comoSeLee(a) {
  if (a.tipo === 'rumbo') { const r = leerRumbo(a.texto); return [r.t, [r.freno ? 'Me puede frenar: ' + r.freno : '', r.plan ? 'Si pasa: ' + r.plan : ''], 'A tu rumbo']; }
  if (a.tipo === 'practica') return ['Tu práctica', [practicaTxt(leerPractica(a.texto))], 'Ponérmela'];
  if (a.tipo === 'lectura') { const b = leerLibro(a.texto); return [b.t, [b.autor || ''], 'A mis lecturas']; }
  return [a.texto, [], a.tipo === 'duda' ? 'A mis dudas' : esFecha(a) ? 'Al calendario' : a.clase === 'reto' ? 'Aceptar el reto' : 'Guardar tarea'];
}
function fila(a) {
  const [t, pies, si] = comoSeLee(a), m = [a.origen, a.para ? diaTxt(a.para) + (a.hora ? ' a las ' + a.hora : '') : ''].filter(Boolean).join(' · ');
  return `<li class="bj" data-clave="b-${esc(a.id)}"><div class="col grow g2"><span class="f15">${esc(t)}</span>${pies.filter(Boolean).map((x) => `<span class="nota">${esc(x)}</span>`).join('')}${m ? `<small>${esc(m)}</small>` : ''}</div><div class="fila" style="gap:8px">${a.tipo === 'novedad' ? `<button class="btn btn-peq" data-a="bj-visto" data-id="${esc(a.id)}">Visto</button><button class="btn btn-peq" data-a="bj-entra" data-id="${esc(a.id)}">Hacer tarea</button>` : `<button class="btn btn-peq btn-neon" data-a="bj-entra" data-id="${esc(a.id)}">${si}</button><button class="btn btn-peq" data-a="bj-visto" data-id="${esc(a.id)}">Descartar</button>`}${a.enlace ? `<a class="btn-ic" href="${esc(a.enlace)}" target="_blank" rel="noopener" aria-label="Abrir el enlace">${ic('enlace')}</a>` : ''}</div></li>`;
}

/** Pone una cosa en su sitio. Devuelve lo que se dice y cómo deshacerlo. */
function entra(a) {
  if (a.tipo === 'rumbo') {
    const r = { ...leerRumbo(a.texto), ...(a.para ? { para: a.para } : {}) }, ya = D.rumbo().find((x) => !x.cerrada && plano(x.t) === plano(r.t)); if (!ya) { const id = D.crearExpectativa(r); return ['En tu rumbo.', () => D.borrarExpectativa(id)]; }
    const antes = clonar(ya); D.cambiarExpectativa(ya.id, (x) => Object.assign(x, r, { t: x.t })); return ['Tu rumbo, al día.', () => D.cambiarExpectativa(ya.id, (x) => { for (const k of ['freno', 'plan', 'para']) if (antes[k] === undefined) delete x[k]; else x[k] = antes[k]; })];
  }
  if (a.tipo === 'practica') return ['Objetivo puesto.', D.ponerPractica({ ...leerPractica(a.texto), desde: clave() })];
  if (a.tipo === 'lectura') { const { id, ya } = D.crearLibro(leerLibro(a.texto)); return [ya ? 'Ya lo tenías entre tus libros.' : 'En tus lecturas.', ya ? () => {} : () => D.borrarLibro(id)]; }
  if (a.tipo === 'duda') { const id = D.guardarDuda(a.texto); return ['En tus dudas.', () => D.borrarDuda(id)]; }
  if (esFecha(a)) { const id = D.guardarEvento(null, { titulo: a.texto, tipo: CLASE[a.clase] || 'otro', fecha: a.para, hora: a.hora || '', fin: '', rama: a.rama }); return ['En el calendario: ' + diaTxt(a.para) + '.', () => D.borrarEvento(id)]; }
  const id = D.guardarTarea({ t: a.texto, rama: a.rama, para: a.para }); return [a.para ? 'Tarea para ' + diaTxt(a.para) + '.' : 'Tarea guardada.', () => D.borrarTarea(id)];
}
const busca = (id) => Hoja.todosLosAvisos().find((a) => a.id === id);
acciones['bj-entra'] = (el) => {
  const a = busca(el.dataset.id); if (!a) return; if (esFecha(a) && !a.para) { editarEvento(null, { titulo: a.texto, tipo: CLASE[a.clase] || 'otro', rama: a.rama, fecha: clave() }); D.verEnBandeja([a.id]); return; }
  const [txt, deshaz] = entra(a); D.verEnBandeja([a.id]); vibrar(12); aviso(txt, { boton: 'Deshacer', alPulsar: () => { deshaz(); D.verEnBandeja([a.id], false); } });
};
acciones['bj-visto'] = (el) => { const id = el.dataset.id; D.verEnBandeja([id]); aviso('Fuera de la bandeja.', { boton: 'Deshacer', alPulsar: () => D.verEnBandeja([id], false) }); };
acciones['bj-todo'] = (el) => {
  const l = el.dataset.ids.split(',').map(busca).filter(Boolean), deshaz = l.map((a) => entra(a)[1]), ids = l.map((a) => a.id); D.verEnBandeja(ids); vibrar(18);
  aviso(plural(l.length, 'cosa guardada', 'cosas guardadas') + '.', { boton: 'Deshacer', alPulsar: () => { deshaz.reverse().forEach((f) => f()); D.verEnBandeja(ids, false); } });
};

/** Cómo se conecta un chat: se le pega una vez un mensaje y ya sabe dejar cosas en la hoja. */
export function comoBandeja(r = null) {
  const l = D.ramas(), mente = !!r && r.parte === 'raices'; hoja(`<h2 class="t2">${r ? 'Conectar ' + esc(r.nombre) : 'Que tus chats manden cosas aquí'}</h2><p class="nota f15">Route no puede leer ${r ? 'ese chat, pero él sí puede' : 'tus chats, pero ellos sí pueden'} escribir en tu hoja. Pega este mensaje una vez ${r ? 'allí' : 'en cada chat'} y, cuando quieras guardar ${mente ? 'un reto, una lectura o una idea' : 'algo'}, dile <b class="soft">«manda esto a Route»</b>.</p>
    <div class="col" style="gap:8px">${(r ? [r] : l).map((x) => `<button class="fila-b" data-a="bj-copia" data-id="${esc(x.id)}">${ic('copiar')}<span class="col grow g2"><b class="f15">Copiar el mensaje para ${esc(x.nombre)}</b><span class="nota">${x.chat ? 'Y abrir su chat para pegarlo' : 'Todavía no tiene chat puesto'}</span></span></button>`).join('')}</div>
    <p class="pista">Hace falta el conector de Google Sheets en ese chat. Lo que manden queda en la pestaña ${PESTANA} de tu hoja y aquí decides qué entra. Si usas un proyecto de Claude, pégalo en sus instrucciones y valdrá para todos sus chats.</p>`, { parte: mente ? 'raices' : 'hojas' });
}
acciones['bj-como'] = (el) => comoBandeja(D.rama(el.dataset.id));
acciones['bj-copia'] = async (el) => { const r = D.rama(el.dataset.id); if (!(await copiar(mensajeParaChat(r.nombre, D.elAlmacen().estado.hoja, { mente: r.parte === 'raices' })))) { aviso('El móvil no me ha dejado copiar.'); return; } aviso(r.chat ? 'Copiado. Pégalo en el chat.' : 'Copiado.'); if (r.chat) window.open(r.chat, '_blank', 'noopener'); };
