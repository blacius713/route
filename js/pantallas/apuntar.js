// Un solo sitio para apuntar lo que sea. Lo que escribes propone el destino y la fecha; tú lo cambias si no acierta.
import { acciones, entradas, envios } from '../nucleo/pintar.js';
import { esc, clave, diaTxt, mayus, horaDe, minDe } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, rehoja, cerrarHoja, aviso, vibrar } from '../nucleo/ui.js';
import { borrador, guardarBorrador, ponerHoy } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as Bloqueo from '../motor/bloqueo.js';
import { urgente } from '../logica/dudas.js';
import { TIPOS_AGENDA, NOMBRE } from '../nucleo/config.js';
import { elegirDiaHtml, recuerdaHtml, horaAviso } from './tareas.js';
import { trasGuardar } from './avisos.js';
import { semanaQueToca, cuandoTxt } from '../logica/tareas.js';

const PARTE = { tarea: 'hojas', agenda: 'cielo', duda: 'raices' };
let s = null; // {texto, destino, fecha, hora, fin, rama, tipo, manual:{…}} — manual: lo que has elegido tú, que ya no se toca

function leer(texto) { const r = D.entender(texto); s.texto = texto; s.limpio = r.texto; for (const k of ['destino', 'fecha', 'sem', 'hora', 'fin', 'rama', 'tipo']) if (!(k in s.manual)) s[k] = r[k]; if (s.destino === 'agenda' && !s.fecha) s.fecha = clave(); }

function cuerpo() {
  const t = s.destino, boton = t === 'duda' ? 'Guardar la duda' : t === 'agenda' ? 'Poner en el calendario' : 'Guardar la tarea' + (s.fecha ? ' para ' + diaTxt(s.fecha) : s.sem ? ' para ' + cuandoTxt({ sem: s.sem }, clave()).toLowerCase() : ''); const ramas = D.ramas();
  return `<form data-f="apuntar" class="col p-${PARTE[t]} apunta" style="gap:14px"><h2 class="sr">Apuntar</h2>
    <label class="sr" for="ap">Qué quieres apuntar</label><textarea id="ap" class="campo" data-e="apuntar" autofocus rows="2" enterkeyhint="done" placeholder="${t === 'duda' ? 'Lo que te ronda, tal como te salga' : 'Repasar el tema 3 mañana a las 16:00'}">${esc(s.texto)}</textarea>
    <div class="segs" style="grid-template-columns:repeat(3,1fr)" role="radiogroup" aria-label="Dónde va">${[['tarea', 'Tarea', 'lista'], ['agenda', 'Calendario', 'calendario'], ['duda', 'Duda', 'duda']].map(([v, n, i]) => `<button type="button" class="seg ${t === v ? 'on' : ''}" role="radio" aria-checked="${t === v}" data-a="ap-destino" data-v="${v}">${ic(i, 18)}<span>${n}</span></button>`).join('')}</div>
    ${t === 'duda' ? `<p class="nota">Se queda en ${NOMBRE.raices}. Luego decides si la desmontas, la exploras, la resuelves o la sueltas.</p>${urgente(s.texto) ? '<p class="nota f15"><b>Si estás pensando en hacerte daño, llama ahora al 024</b> (gratis y confidencial, a cualquier hora) o al 112.</p><a class="btn btn-neon" href="tel:024">Llamar al 024</a>' : ''}` : `
    <div class="fila envuelve" style="gap:8px">${elegirDiaHtml('ap-dia', s.fecha, t === 'tarea' ? { sem: s.sem || '' } : {})}</div>`}
    ${t === 'tarea' && s.fecha ? recuerdaHtml('ap', s.hora) : ''}
    ${t === 'agenda' ? `<div class="fila"><label class="nota grow" for="aph">Empieza</label><input id="aph" class="campo hora" type="time" value="${s.hora || ''}" data-c="ap-hora"><label class="nota" for="apf">acaba</label><input id="apf" class="campo hora" type="time" value="${s.fin || (s.hora ? horaDe(minDe(s.hora) + 60) : '')}" data-c="ap-fin"></div>
    <div class="fila envuelve" style="gap:8px" role="radiogroup" aria-label="Tipo">${Object.entries(TIPOS_AGENDA).map(([k, x]) => `<button type="button" class="chip ${s.tipo === k ? 'on' : ''}" role="radio" aria-checked="${s.tipo === k}" data-a="ap-tipo" data-v="${k}"><i class="punto" style="--c:${x.color}"></i>${x.nombre}</button>`).join('')}</div>` : ''}
    ${t !== 'duda' && ramas.length ? `<div class="fila tira" style="gap:8px" role="group" aria-label="Frente">${ramas.map((r) => `<button type="button" class="chip ${s.rama === r.id ? 'on' : ''}" aria-pressed="${s.rama === r.id}" data-a="ap-rama" data-v="${esc(r.id)}">${esc(r.nombre)}</button>`).join('')}</div>` : ''}
    <button class="btn btn-acc" type="submit">${boton}</button></form>`;
}

export function apuntar({ texto = '', destino = null, rama = null, fecha = null, tipo = null } = {}) {
  s = { manual: {} }; const previo = texto || borrador('apuntar'); if (destino) { s.destino = destino; s.manual.destino = 1; } if (rama) { s.rama = rama; s.manual.rama = 1; } if (fecha) { s.fecha = fecha; s.manual.fecha = s.manual.sem = 1; } if (tipo) { s.tipo = tipo; s.manual.tipo = 1; }
  leer(previo); hoja(cuerpo(), { alAbrir: (h) => { const t = h.querySelector('textarea'); t.setSelectionRange(t.value.length, t.value.length); } });
}
const repinta = () => rehoja(cuerpo());

acciones.apuntar = (el) => apuntar({ destino: el.dataset.destino || null, rama: el.dataset.rama || null, fecha: el.dataset.fecha || null });
entradas.apuntar = (el) => { guardarBorrador('apuntar', el.value); leer(el.value); repinta(); };
acciones['ap-destino'] = (el) => { s.destino = el.dataset.v; s.manual.destino = 1; if (s.destino === 'agenda' && !s.fecha) s.fecha = clave(); repinta(); };
acciones['ap-dia'] = (el) => { const v = el.dataset.v; if (v === 'sem') { s.sem = s.sem ? null : semanaQueToca(clave()).sem; s.fecha = null; } else { s.fecha = s.fecha === v && s.destino !== 'agenda' ? null : v; s.sem = null; } s.manual.fecha = s.manual.sem = 1; repinta(); };
entradas['ap-dia'] = (el) => { if (el.value) { s.fecha = el.value; s.sem = null; s.manual.fecha = s.manual.sem = 1; repinta(); } };
entradas['ap-hora'] = (el) => { s.hora = el.value || null; s.manual.hora = 1; if (!s.manual.fin) s.fin = null; repinta(); };
acciones['ap-av'] = () => { s.hora = s.hora ? null : horaAviso(s.fecha); s.manual.hora = 1; vibrar(8); repinta(); };
entradas['ap-rhora'] = (el) => { if (el.value) { s.hora = el.value; s.manual.hora = 1; } };
entradas['ap-fin'] = (el) => { s.fin = el.value || null; s.manual.fin = 1; };
acciones['ap-tipo'] = (el) => { s.tipo = el.dataset.v; s.manual.tipo = 1; repinta(); };
acciones['ap-rama'] = (el) => { s.rama = s.rama === el.dataset.v ? null : el.dataset.v; s.manual.rama = 1; repinta(); };

envios.apuntar = async () => {
  const texto = s.texto.trim(); if (!texto) { document.getElementById('ap').focus(); return; } const x = { ...s }; let msg, boton = 'Ver', ver;
  if (x.destino === 'duda') { const id = D.guardarDuda(texto); msg = `Guardada en ${NOMBRE.raices}.`; boton = 'Tratarla'; ver = () => nav.ir('duda', { id }); }
  else if (x.destino === 'agenda') { D.guardarEvento(null, { titulo: mayus(x.limpio), tipo: x.tipo || 'otro', fecha: x.fecha, hora: x.hora || '', fin: x.hora ? x.fin || horaDe(minDe(x.hora) + 60) : '', rama: x.rama || null }); msg = 'En el calendario: ' + diaTxt(x.fecha) + (x.hora ? ' a las ' + x.hora : '') + '.'; ver = () => { ponerHoy('calDia', x.fecha); nav.ir('calendario'); }; }
  else { D.guardarTarea({ t: mayus(x.limpio), rama: x.rama || null, para: x.fecha || null, ...(x.fecha && x.hora ? { hora: x.hora } : {}), ...(x.sem && !x.fecha ? { sem: x.sem } : {}) }); msg = x.fecha ? 'Tarea para ' + diaTxt(x.fecha) + (x.hora ? '. Te aviso a las ' + x.hora : '') + '.' : x.sem ? 'Tarea para ' + cuandoTxt({ sem: x.sem }, clave()).toLowerCase() + '.' : 'Tarea guardada.'; ver = () => nav.ir('hojas', { id: 'tareas' }); }
  guardarBorrador('apuntar', ''); vibrar(12); await cerrarHoja(); const pide = trasGuardar(x.hora && x.destino !== 'duda'); if (Bloqueo.cerrado()) aviso('Apuntado. Sigue con lo tuyo.'); else aviso(msg, pide || { boton, alPulsar: ver }); // con el foco cerrado, ir a mirarlo sería otra distracción
};
