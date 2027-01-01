// Un entreno ya hecho: el análisis de Claude, la comparación con los anteriores, la tendencia y las series. Y el historial.
import { pantallas, acciones, entradas, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, num, pct, plural, durTxt, fechaCorta, fechaLarga, hhmm, suma, MESES, DIA3, mayus } from '../nucleo/util.js';
import { TIPOS } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, segmentos, hoja, cerrarHoja, confirmar, aviso, vacio, cargando } from '../nucleo/ui.js';
import { recuerda, recordar, guardarBorrador } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as E from '../logica/entreno.js';
import { checkinTxt } from '../logica/contexto.js';
import { aHtml } from '../logica/texto.js';
import { grafica } from '../dibujo/grafica.js';
import { editarSerie } from './serie.js';

const MEDIDAS = [['e1rm', 'Fuerza'], ['vol', 'Volumen'], ['reps', 'Repeticiones']], QUE = { e1rm: 'Fuerza: el peso máximo que podrías mover una vez, calculado con tu mejor serie.', vol: 'Volumen: kilos por repeticiones, sumando todas las series.', reps: 'Repeticiones: las que has hecho en total, sin mirar el peso.' };
let verPunto = null, abierto = '';

function comparacion(s) {
  const m = recuerda('compM', 'e1rm'), con = recuerda('compCon', 'avg3'), c = E.comparar(D.sesiones(), s, m, con); if (!c.filas.length) return ''; const tope = Math.max(c.ruido * 1.6, ...c.filas.filter((f) => !f.primera).map((f) => Math.abs(f.pct))) * 1.08;
  const fila = (f) => { if (f.primera) return `<div class="comp-f"><span>${esc(f.nombre)}</span><div class="comp-b"><i class="cero"></i></div><span class="num igual">nuevo</span></div>`; const igual = Math.abs(f.pct) <= c.ruido;
    return `<div class="comp-f"><span>${esc(f.nombre)}</span><div class="comp-b" style="--r:${Math.round((c.ruido / tope) * 1000) / 10}%"><i class="ruido"></i><i class="barra ${f.pct >= 0 ? 'sube' : 'baja'} ${igual ? 'igual' : ''}" style="width:${Math.round((Math.abs(f.pct) / tope) * 500) / 10}%"></i><i class="cero"></i></div><span class="num ${igual ? 'igual' : ''}">${pct(f.pct)}</span></div>`; };
  const fuera = c.filas.filter((f) => !f.primera && Math.abs(f.pct) > c.ruido), suben = fuera.filter((f) => f.pct > 0).length, bajan = fuera.length - suben;
  const frase = !c.n ? 'Aún no hay con qué comparar.' : !fuera.length ? 'Todo dentro de lo normal: ni sube ni baja de verdad.' : [suben ? plural(suben, 'ejercicio sube', 'ejercicios suben') : '', bajan ? plural(bajan, 'baja', 'bajan') : ''].filter(Boolean).join(' y ') + ' más de lo que varía un día normal.';
  return `<section class="tarjeta"><h2 class="f16 s6">Frente a ${con === 'avg3' ? 'tus tres últimas veces' : 'la última vez'}</h2>${segmentos('comp-con', [['avg3', 'Media de 3'], ['last', 'Última vez']], con)}${segmentos('comp-m', MEDIDAS, m)}<p class="f15 s6">${mayus(frase)}</p><div class="comp">${c.filas.map(fila).join('')}</div>
    <p class="pista">${QUE[m]} La franja gris es lo que cambias de un día a otro sin que signifique nada (±${num(c.ruido)} %${c.propia ? ', medido con tus propios entrenos' : ', un valor de partida hasta que haya más entrenos'}).${c.media != null ? ` Media de la sesión: ${pct(c.media)}.` : ''}</p></section>`;
}
function tendencia(s) {
  const nombres = s.exercises.filter((e) => (e.sets || []).length && E.anteriores(D.sesiones(), e.name, s.startedAt + 1).length > 1).map((e) => e.name); if (!nombres.length) return ''; const n = nombres.find((x) => x === recuerda('tendEj')) || nombres[0], t = E.tendencia(D.sesiones(), n, s.startedAt); if (!t) return '';
  const { cv } = E.variacion(D.sesiones(), 'e1rm'), banda = (t.suave[t.suave.length - 1] * cv) / 100, claro = Math.abs(t.pct * (t.v.length - 1)) > cv;
  return `<section class="tarjeta"><h2 class="f16 s6">Cómo va cada ejercicio</h2><select class="campo" data-c="tend-ej" aria-label="Ejercicio">${nombres.map((x) => `<option value="${esc(x)}" ${x === n ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
    ${grafica({ puntos: t.v.map((v, i) => ({ v, et: fechaCorta(t.fechas[i]) })), linea: t.suave, banda, sel: verPunto, accion: 'tend-punto', formato: (v, corto) => num(v, 0) + (corto ? '' : ' kg'), titulo: 'Fuerza estimada en ' + n })}
    <p class="f15 s6">${claro ? (t.pct > 0 ? 'Sube' : 'Baja') + ' un ' + num(Math.abs(t.pct)) + ' % por sesión' : 'Estable: los cambios caben en lo normal'}</p><p class="pista">Kilos máximos estimados a una repetición. La línea es la media de tres veces y la franja, lo que varía un día cualquiera.</p></section>`;
}
const series = (s) => `<section class="seccion"><h2>Series</h2><div class="tarjeta" style="gap:14px">${s.exercises.map((e, j) => ((e.sets || []).length ? `<div class="col g4"><b class="f15">${esc(e.name)}</b><div class="series">${e.sets.map((x, i) => `<button class="serie" data-a="res-serie" data-id="${esc(s.id)}" data-j="${j}" data-i="${i}" aria-label="Cambiar la serie ${i + 1} de ${esc(e.name)}"><i>${i + 1}</i><b>${num(x.kg, 2)} kg × ${x.reps}</b><span class="nota corta">${esc(E.etiquetas(x.tags))}</span><span class="pista num">${x.at ? hhmm(x.at) : ''}</span></button>`).join('')}</div></div>` : '')).join('')}</div></section>`;

pantallas.resumen = {
  parte: 'tronco', padre: 'tronco',
  html(p) {
    const s = D.sesion(p.id); if (!s) return D.hayDatos() ? { ir: 'historial' } : cabecera('Entreno') + cargando('Abriendo el entreno', 'Traigo tus datos de la hoja.'); if (abierto !== s.id) { abierto = s.id; verPunto = null; }
    return `${cabecera(D.tipoTxt(s.type), `${fechaLarga(s.startedAt)} · <span style="white-space:nowrap">${D.rangoHoras(s)}</span>`, { derecha: `<button class="btn-ic" data-a="res-menu" data-id="${esc(s.id)}" aria-label="Más opciones">${ic('puntos')}</button>` })}
    <div class="tres"><div class="dato"><span class="etiq">Duración</span><b>${s.endedAt ? durTxt(s.endedAt - s.startedAt) : '–'}</b></div><div class="dato"><span class="etiq">Series</span><b>${E.contarSeries(s)}</b></div><div class="dato"><span class="etiq">Kilos movidos</span><b>${num(suma(s.exercises, (e) => E.medida(e, 'vol') || 0), 0)}</b></div></div>
    ${s.analysis ? `<section class="tarjeta luz"><h2 class="f16 s6">El análisis de Claude</h2><div class="analisis">${aHtml(s.analysis)}</div><button class="btn btn-peq" data-a="res-preguntar" data-id="${esc(s.id)}">${ic('duda', 18)}Preguntar sobre esto</button></section>` : `<button class="fila-b luz" data-a="ir" data-ruta="analizar" data-id="${esc(s.id)}">${ic('pulso', 22)}<span class="grow f15 s6">Analizar con Claude</span>${ic('sigue')}</button>`}
    ${comparacion(s)}${tendencia(s)}${series(s)}
    <section class="seccion"><h2>Cómo llegabas</h2><p class="nota f15">${esc(mayus(checkinTxt(s.checkin)))}.</p>${s.notes ? `<p class="parrafo">${esc(s.notes)}</p>` : ''}</section>`;
  },
};
acciones['comp-con'] = (el) => { recordar('compCon', el.dataset.v); pintarPronto(); };
acciones['comp-m'] = (el) => { recordar('compM', el.dataset.v); pintarPronto(); };
entradas['tend-ej'] = (el) => { recordar('tendEj', el.value); verPunto = null; pintarPronto(); };
acciones['tend-punto'] = (el) => { verPunto = +el.dataset.i; pintarPronto(); };
acciones['res-preguntar'] = (el) => { const s = D.sesion(el.dataset.id); guardarBorrador('pregunta', `Sobre mi ${D.tipoTxt(s.type).toLowerCase()} del ${fechaCorta(s.startedAt)}: `); nav.ir('preguntar'); };
acciones['res-serie'] = (el) => {
  const { id, j, i } = el.dataset, s = D.sesion(id), e = s && s.exercises[+j], x = e && e.sets[+i]; if (!x) return;
  editarSerie(x, { titulo: e.name + ', serie ' + (+i + 1), guardar: (n) => { D.cambiarSesion(id, (y) => { Object.assign(y.exercises[+j].sets[+i], n); }); aviso('Serie corregida.'); }, borrar: () => { let q; D.cambiarSesion(id, (y) => { q = y.exercises[+j].sets.splice(+i, 1)[0]; }); return () => D.cambiarSesion(id, (y) => { y.exercises[+j].sets.splice(+i, 0, q); }); } });
};
acciones['res-menu'] = (el) => { const id = esc(el.dataset.id); hoja(`<h2 class="sr">Más opciones</h2><button class="fila-b" data-a="copiar-entreno" data-id="${id}">${ic('copiar')}<span class="col grow g2"><b class="f15">Copiar para el chat</b><span class="nota">Las series en texto, listas para pegar en Claude</span></span></button><button class="fila-b" data-a="res-otra" data-id="${id}">${ic('refrescar')}<span class="grow f15 s6">Pedir otro análisis</span></button><button class="fila-b" data-a="res-borrar" data-id="${id}">${ic('basura')}<span class="grow f15 s6">Borrar este entreno</span></button>`); };
acciones['res-otra'] = (el) => { const id = el.dataset.id; confirmar('Se borrará el análisis de ahora y Claude hará otro.', 'Pedir otro', () => { D.cambiarSesion(id, (s) => { delete s.analysis; delete s.analyzedAt; s.status = 'pendiente'; }); recordar('peticion', null); nav.ir('analizar', { id }); }, { peligro: false }); };
acciones['res-borrar'] = async (el) => { const id = el.dataset.id; await cerrarHoja(); await nav.atras('historial'); aviso('Entreno borrado.', { boton: 'Deshacer', ms: 9000, alPulsar: D.borrarSesion(id) }); };

// ---------- historial ----------
let tipo = '', cuantos = 40;
pantallas.historial = {
  parte: 'tronco', padre: 'tronco',
  html() {
    const todas = D.sesiones(), l = tipo ? todas.filter((s) => s.type === tipo) : todas, tipos = Object.keys(TIPOS).filter((k) => todas.some((s) => s.type === k)), meses = []; for (const s of l.slice(0, cuantos)) { const k = clave(s.startedAt).slice(0, 7); if (!meses.length || meses[meses.length - 1][0] !== k) meses.push([k, []]); meses[meses.length - 1][1].push(s); }
    return `${cabecera('Historial', plural(todas.length, 'entreno', 'entrenos'))}
    ${tipos.length > 1 ? `<div class="tira fila" style="gap:8px" role="radiogroup" aria-label="Tipo">${[['', 'Todos'], ...tipos.map((k) => [k, TIPOS[k]])].map(([k, n]) => `<button class="chip ${k === tipo ? 'on' : ''}" role="radio" aria-checked="${k === tipo}" data-a="his-tipo" data-v="${k}">${n}</button>`).join('')}</div>` : ''}
    ${meses.map(([k, ss]) => `<section class="seccion" data-clave="${k}"><div class="sec-cab"><h2>${mayus(MESES[+k.slice(5) - 1])}${k.slice(0, 4) === clave().slice(0, 4) ? '' : ' ' + k.slice(0, 4)}</h2><span class="nota">${plural(l.filter((s) => clave(s.startedAt).startsWith(k)).length, 'entreno', 'entrenos')}</span></div><div class="col" style="gap:8px">${ss.map((s) => { const m = s.exercises.filter((e) => (e.sets || []).length); return `<button class="fila-b" data-clave="${esc(s.id)}" data-a="ir" data-ruta="resumen" data-id="${esc(s.id)}"><span class="his-d"><b class="num">${new Date(s.startedAt).getDate()}</b><small>${DIA3[new Date(s.startedAt).getDay()]}</small></span><span class="col grow g2"><b class="f15">${esc(D.tipoTxt(s.type))}</b><span class="nota corta">${m.length ? esc(m[0].name) + ' ' + E.seriesTxt(m[0]) : 'Sin series'}</span></span>${s.analysis ? '' : '<span class="etiq core">Sin analizar</span>'}${ic('sigue', 16)}</button>`; }).join('')}</div></section>`).join('')}
    ${l.length > cuantos ? '<button class="btn btn-peq" data-a="his-mas">Ver más</button>' : ''}${todas.length ? '' : vacio('pesa', 'Aún no hay entrenos', 'El primero que termines aparecerá aquí.')}`;
  },
};
acciones['his-tipo'] = (el) => { tipo = el.dataset.v; cuantos = 40; pintarPronto(); };
acciones['his-mas'] = () => { cuantos += 60; pintarPronto(); };
