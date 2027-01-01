// Pasarle un entreno (o varios) a Claude y esperar su análisis. También las preguntas sueltas.
import { pantallas, acciones, entradas, envios, pintarPronto } from '../nucleo/pintar.js';
import { esc, hhmm, fechaCorta, plural, haceTxt } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, cargando, aviso, vacio } from '../nucleo/ui.js';
import { borrador, guardarBorrador, recuerda, recordar } from '../nucleo/memoria.js';
import * as D from '../datos.js';
import * as E from '../logica/entreno.js';
import { checkinTxt } from '../logica/contexto.js';
import * as A from '../motor/analisis.js';

const enlaceListo = (t, texto) => `<section class="tarjeta luz" data-clave="listo"><h2 class="f16 s6">${t.abierto ? 'Esperando a Claude' : 'Todo listo'}</h2><p class="nota f15">${texto}</p>
  <a class="btn ${t.abierto ? '' : 'btn-acc'}" href="${esc(t.url)}" target="_blank" rel="noopener" data-a="claude-abierto">${ic('chat', 18)}${t.abierto ? 'Abrir Claude otra vez' : 'Abrir Claude'}</a>${t.abierto ? `<button class="btn btn-neon" data-a="ana-comprobar">${ic('refrescar', 18)}Ya ha terminado: comprobar</button>` : ''}</section>`;
const fallo = (t, accion) => `<section class="tarjeta avisa"><div class="fila">${ic('aviso')}<b class="f15">No he podido preparar los datos</b></div><p class="nota">Motivo: ${esc(t.error)}. El entreno está guardado; no se pierde nada.</p><button class="btn btn-peq" data-a="${accion}">Volver a intentarlo</button></section>`;
acciones['claude-abierto'] = () => A.abierto();
acciones['ana-comprobar'] = async () => { aviso('Mirando la hoja…'); await D.elAlmacen().refrescar(); pintarPronto(); setTimeout(() => { if (document.querySelector('[data-a=ana-comprobar]')) aviso('Todavía no está. Aparecerá aquí en cuanto Claude lo guarde.'); }, 300); };

// ---------- uno o varios entrenos ----------
let sinEsperar = '';
function varias() {
  const g = recuerda('variasIds'); let ids = g && Date.now() - g.en < 12 * 3600000 ? g.ids : null; if (!ids || !ids.some((id) => (D.sesion(id) || {}).analysis === undefined && D.sesion(id))) { ids = D.sinAnalizar().map((s) => s.id); recordar('variasIds', ids.length ? { ids, en: Date.now() } : null); }
  return ids.map((id) => D.sesion(id)).filter(Boolean);
}
pantallas.analizar = {
  parte: 'tronco', padre: 'tronco',
  html(p) {
    if (!D.hayDatos()) return cabecera('Analizar') + cargando('Abriendo tus entrenos', 'Traigo tus datos de la hoja.'); if (p.id === 'varias') return variasHtml(); const s = D.sesion(p.id); if (!s) return { ir: 'tronco' }; if (s.analysis) return { ir: 'resumen', p: { id: s.id } };
    const t = A.trabajo(A.claveSesion(s)), q = A.pulso(s), espera = q.falta && sinEsperar !== s.id && !t, cab = cabecera('Analizar ' + D.tipoTxt(s.type).toLowerCase(), fechaCorta(s.startedAt) + ', ' + D.rangoHoras(s));
    if (espera) return `${cab}<section class="tarjeta luz"><div class="fila">${ic('pulso', 22, 'style="color:var(--core)"')}<b class="f16">Falta un poco de pulso</b></div><p class="nota f15">${q.pronto ? `Para ver cómo baja tras el entreno hacen falta datos hasta las <b class="soft">${hhmm(q.listo)}</b>.` : 'La Fitbit aún no ha pasado los últimos datos a la hoja. Suele tardar unos 15 minutos.'}${q.hasta ? ` Ahora hay hasta las ${q.hasta}.` : ''} Puedes cerrar la app: el entreno está guardado y te estará esperando.</p>
      <button class="btn" data-a="ana-pulso" data-id="${esc(s.id)}" ${q.mirando ? 'disabled' : ''}>${ic('refrescar', 18)}${q.mirando ? 'Mirando…' : 'Volver a comprobar'}</button><button class="btn btn-llano" data-a="ana-ya" data-id="${esc(s.id)}">Analizar ya, sin esa parte</button></section>`;
    if (!t || t.estado === 'preparando') return cab + cargando('Preparando tus datos', 'Series, historial, sueño y pulso van a tu hoja para que Claude los lea.');
    if (t.estado === 'error') return cab + fallo(t, 'ana-otra');
    return `${cab}${enlaceListo(t, t.abierto ? 'Cuando Claude acabe, el análisis aparecerá aquí solo. Si te hace preguntas, contéstalas allí.' : 'Se abre Claude con el mensaje ya escrito: dale a enviar y contesta allí sus preguntas. El análisis volverá aquí solo.')}<section class="seccion"><h2>Lo que va a leer</h2><ul class="lleva">${[plural(E.contarSeries(s), 'serie', 'series') + ', con su hora y sus etiquetas', 'Cómo llegabas (' + checkinTxt(s.checkin) + ')', 'Tus ' + Math.min(14, D.sesiones().filter((x) => x.startedAt < s.startedAt).length) + ' entrenos anteriores y los últimos pesajes', q.parada ? 'De la Fitbit, solo hasta ' + (haceTxt(q.parada) === 'ayer' ? 'ayer' : haceTxt(q.parada)) + ': la sincronización está parada' : 'Sueño, recuperación y pulso de la Fitbit'].map((x) => `<li>${ic(x.startsWith('De la Fitbit') ? 'aviso' : 'bien', 16)}<span>${esc(x)}</span></li>`).join('')}</ul></section>`;
  },
  alEntrar(p) { this.mueve(p); },
  tic() { const p = (history.state || {}).p || {}; this.mueve(p); },
  /** Prepara solo, sin tener que pulsar nada, en cuanto se puede. */
  mueve(p) {
    if (p.id === 'varias') { const l = varias().filter((s) => !s.analysis); if (l.length && !A.trabajo(A.claveVarias(varias()))) A.analizarVarias(varias()); return; }
    const s = D.sesion(p.id); if (!s || s.analysis || A.trabajo(A.claveSesion(s))) return; if (A.pulso(s).falta && sinEsperar !== s.id) { A.mirarPulso(s); return; } A.analizar(s);
  },
};
function variasHtml() {
  const l = varias(), faltan = l.filter((s) => !s.analysis), cab = cabecera('Analizar ' + plural(l.length, 'entreno', 'entrenos')); if (!l.length) return { ir: 'tronco' };
  if (!faltan.length) return `${cab}${vacio('bien', 'Analizados los ' + l.length, 'Ya tienes todos los análisis.')}${lista(l)}`; const t = A.trabajo(A.claveVarias(l));
  if (!t || t.estado === 'preparando') return cab + cargando('Preparando ' + plural(l.length, 'entreno', 'entrenos'), 'Con varios tarda un poco más: se junta el pulso de cada día.');
  if (t.estado === 'error') return cab + fallo(t, 'ana-otra-v') + lista(l);
  return `${cab}${enlaceListo(t, t.abierto ? (faltan.length < l.length ? `Han llegado ${l.length - faltan.length} de ${l.length}. ` : '') + 'Los análisis irán apareciendo aquí según Claude los guarde.' : 'Se abre Claude con el mensaje ya escrito: dale a enviar. Cuando termine, vuelve y estarán los análisis.')}${lista(l)}`;
}
const lista = (l) => `<div class="col" style="gap:8px">${l.map((s) => `<button class="fila-b" data-a="ir" data-ruta="${s.analysis ? 'resumen' : 'analizar'}" data-id="${esc(s.id)}">${ic(s.analysis ? 'bien' : 'reloj')}<span class="grow f15 s6">${esc(D.tipoTxt(s.type))}, ${fechaCorta(s.startedAt)}</span><span class="nota">${s.analysis ? 'Listo' : 'Pendiente'}</span></button>`).join('')}</div>`;
acciones['ana-pulso'] = (el) => A.mirarPulso(D.sesion(el.dataset.id), true);
acciones['ana-ya'] = (el) => { sinEsperar = el.dataset.id; A.analizar(D.sesion(el.dataset.id)); };
acciones['ana-otra'] = () => A.analizar(D.sesion(history.state.p.id));
acciones['ana-otra-v'] = () => A.analizarVarias(varias());

// ---------- pregunta suelta ----------
let pregunta = ''; // la que se ha preparado
const IDEAS = ['¿Qué me toca hoy y con qué pesos?', '¿Estoy recuperando bien esta semana?', '¿Cambio algún ejercicio que se haya estancado?'];
pantallas.preguntar = {
  parte: 'tronco', padre: 'tronco',
  html() {
    const q = borrador('pregunta'), t = pregunta === q.trim() && pregunta ? A.trabajo(A.clavePregunta(pregunta)) : null, w = D.actual();
    return `${cabecera('Pregunta a Claude', 'Con tus datos delante')}
    <form data-f="pregunta" class="col g12"><textarea id="preg" class="campo" rows="4" data-e="pregunta" placeholder="Lo que quieras saber" aria-label="Tu pregunta">${esc(q)}</textarea>${q.trim() ? '' : `<div class="col" style="gap:8px">${IDEAS.map((i) => `<button type="button" class="fila-b" data-a="preg-idea" data-v="${esc(i)}"><span class="grow f15">${i}</span>${ic('sigue', 16)}</button>`).join('')}</div>`}
    ${!t || t.estado === 'preparando' ? `<button class="btn btn-acc" type="submit" ${q.trim() && !t ? '' : 'disabled'}>${t ? 'Preparando tus datos…' : 'Preparar la pregunta'}</button>` : ''}</form>
    ${t && t.estado === 'error' ? fallo(t, 'preg-otra') : ''}${t && t.estado === 'listo' ? enlaceListo({ ...t, abierto: 0 }, 'Se abre Claude con la pregunta escrita: dale a enviar. La respuesta se queda en ese chat.') : ''}
    <p class="pista">Claude recibe tu perfil, los últimos entrenos, los pesajes, la Fitbit de esta semana${w ? ' y lo que llevas de ' + esc(D.tipoTxt(w.type).toLowerCase()) : ''}. No se envía nada hasta que lo mandas tú desde Claude.</p>`;
  },
};
entradas.pregunta = (el) => { guardarBorrador('pregunta', el.value); pintarPronto(); };
acciones['preg-idea'] = (el) => { guardarBorrador('pregunta', el.dataset.v); pintarPronto(); };
envios.pregunta = () => { const q = borrador('pregunta').trim(); if (!q) return; pregunta = q; if (document.activeElement) document.activeElement.blur(); A.preguntar(q); };
acciones['preg-otra'] = () => A.preguntar(pregunta);
