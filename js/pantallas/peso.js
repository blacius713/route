// El peso: el de verdad (la media de los tres últimos, que quita el baile de cada día), cómo va y cómo apuntarlo.
import { pantallas, acciones, entradas, pintarPronto } from '../nucleo/pintar.js';
import { esc, num, aNum, media, fechaCorta, hhmm, clave, mayus, diaTxt, plural } from '../nucleo/util.js';
import { CLAUDE_NUEVO } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, medidor, aviso, vacio, vibrar } from '../nucleo/ui.js';
import { recuerda, recordar } from '../nucleo/memoria.js';
import * as D from '../datos.js';
import { mensajes } from '../logica/contexto.js';
import { grafica } from '../dibujo/grafica.js';

const BANDA = 0.6; // lo que puede bailar la báscula de un día a otro sin que hayas cambiado
const MOMENTOS = ['antes de entrenar', 'después de entrenar', 'sin entrenar'];
let kg = null, punto = null, todos = false;

const suavizar = (l) => l.map((_, i) => media(l.slice(Math.max(0, i - 2), i + 1).map((w) => w.kg)));
function principal(l) {
  if (!l.length) return vacio('bascula', 'Sin pesajes todavía', 'Apunta el primero aquí abajo o hazlo con una foto de la báscula.');
  const s = suavizar(l), real = s[s.length - 1], hace = l[l.length - 1], atras = Math.min(4, l.length - 1), dif = real - s[s.length - 1 - atras], quieto = Math.abs(dif) < 0.25, ult = l.slice(-12), linea = s.slice(-12), sube = dif > 0;
  return `<section class="tarjeta luz"><div class="fila entre base-t"><h2 class="etiq">Tu peso real</h2><span class="nota">${mayus(diaTxt(clave(hace.at)))}, ${num(hace.kg)} kg</span></div><p class="peso-g disp">${num(real)}<small> kg</small></p>
    <p class="nota f15">${l.length < 3 ? 'Con tres pesajes empezará a ser fiable.' : quieto ? `Sin cambio real en los últimos ${atras + 1} pesajes.` : `${sube ? 'Sube' : 'Baja'} ${num(Math.abs(dif))} kg en los últimos ${atras + 1} pesajes.`}</p>
    ${ult.length > 1 ? grafica({ puntos: ult.map((w) => ({ v: w.kg, et: fechaCorta(w.at) })), linea, banda: BANDA, sel: punto, accion: 'peso-punto', formato: (v, corto) => num(v) + (corto ? '' : ' kg'), titulo: 'Pesajes' }) : ''}<p class="pista">La línea es la media de tres pesajes. La franja (±${num(BANDA)} kg) es agua y comida: lo que cambia de un día a otro sin que cambies tú.</p></section>`;
}
function cuerpo(l) { // lo último que haya leído Claude de una foto
  const f = [...l].reverse().find((w) => w.grasa || w.musculo || w.agua); if (!f) return ''; const x = [['Grasa', f.grasa, ' %'], ['Músculo', f.musculo, ' kg'], ['Agua', f.agua, ' %']].filter(([, v]) => v);
  return `<section class="seccion"><div class="sec-cab"><h2>De qué está hecho</h2><span class="nota">${fechaCorta(f.at)}</span></div><div class="tres">${x.map(([n, v, u]) => `<div class="dato"><span class="etiq">${n}</span><b class="num">${num(v)}<small class="nota">${u}</small></b></div>`).join('')}</div><p class="pista">Las básculas estiman esto con una corriente eléctrica: vale para ver la tendencia, no el número exacto.</p></section>`;
}

pantallas.peso = {
  parte: 'tronco', padre: 'tronco',
  html() {
    const l = D.pesos(), v = kg ?? (l.length ? l[l.length - 1].kg : 70), m = recuerda('pesoMomento', MOMENTOS[0]), ver = (todos ? [...l] : l.slice(-8)).reverse(), url = CLAUDE_NUEVO + encodeURIComponent(mensajes.peso(m, D.elAlmacen().estado.hoja));
    return `${cabecera('Peso')}${principal(l)}
    <section class="seccion"><h2>Apuntar a mano</h2>${medidor('pes', 'kg', v, 0.1, 'kilos', { dec: 1 })}<button class="btn btn-acc" data-a="peso-guardar">Guardar ${num(v)} kg</button></section>
    <section class="tarjeta"><h2 class="f16 s6">Con foto de la báscula</h2><p class="nota">Claude lee peso, grasa, músculo y agua y los guarda aquí. ¿Cuándo te has pesado?</p><div class="fila envuelve" style="gap:8px" role="radiogroup" aria-label="Momento">${MOMENTOS.map((x) => `<button class="chip ${x === m ? 'on' : ''}" role="radio" aria-checked="${x === m}" data-a="peso-momento" data-v="${x}">${mayus(x)}</button>`).join('')}</div>
      <a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${ic('chat', 18)}Abrir Claude y adjuntar la foto</a></section>
    ${cuerpo(l)}
    ${l.length ? `<section class="seccion"><div class="sec-cab"><h2>Pesajes</h2>${l.length > 8 ? `<button data-a="peso-todos">${todos ? 'Ver menos' : 'Ver los ' + l.length}</button>` : ''}</div><div>${ver.map((w) => `<div class="peso-f" data-clave="${esc(w.id)}"><b class="num">${num(w.kg)} kg</b><span class="nota grow corta">${mayus(diaTxt(clave(w.at)))}, ${hhmm(w.at)}${w.momento ? ', ' + esc(w.momento) : ''}${w.grasa ? `, ${num(w.grasa)} % grasa` : ''}</span><button class="btn-ic llano" data-a="peso-borrar" data-id="${esc(w.id)}" aria-label="Borrar el pesaje de ${fechaCorta(w.at)}">${ic('basura', 18)}</button></div>`).join('')}</div></section>` : ''}
    <button class="btn-llano centro" data-a="ir" data-ruta="ajustes" data-id="tronco">${D.ajustes().peso ? 'Cambiar cuándo te toca pesarte' : 'Avisarme cuando toque pesarse'}</button>`;
  },
  alSalir() { kg = null; punto = null; todos = false; },
};
const valor = () => kg ?? (D.pesos().length ? D.pesos()[D.pesos().length - 1].kg : 70);
acciones['pes-mas'] = (el) => { kg = Math.round((valor() + +el.dataset.d) * 10) / 10; vibrar(5); pintarPronto(); };
entradas['pes-num'] = (el) => { const v = aNum(el.value); if (v > 30 && v < 250) { kg = v; pintarPronto(); } };
acciones['peso-guardar'] = () => {
  const v = valor(), hoy = clave(), repe = D.pesos().filter((w) => clave(w.at) === hoy && !/^f\d{8}/.test(w.id)); const id = D.guardarPeso(v); kg = null; punto = null; vibrar(15);
  aviso(repe.length ? `${num(v)} kg guardados. Ya tenías ${plural(repe.length, 'pesaje', 'pesajes')} hoy.` : num(v) + ' kg guardados.', { boton: 'Deshacer', alPulsar: () => D.borrarPeso(id) });
};
acciones['peso-punto'] = (el) => { punto = +el.dataset.i; pintarPronto(); };
acciones['peso-momento'] = (el) => { recordar('pesoMomento', el.dataset.v); pintarPronto(); };
acciones['peso-todos'] = () => { todos = !todos; pintarPronto(); };
acciones['peso-borrar'] = (el) => aviso('Pesaje borrado.', { boton: 'Deshacer', alPulsar: D.borrarPeso(el.dataset.id) });
