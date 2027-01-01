// El foco cerrado. Un solo objeto en medio, lo que sigue abierto y una salida que cuesta un poco. La idea sale de Monk y de Brick:
// lo que frena no es que sea imposible salir, sino que haya que quererlo.
import { pantallas, acciones, entradas, envios, pintarPronto } from '../nucleo/pintar.js';
import { esc, hhmm, plural } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, rehoja, cerrarHoja, aviso, vibrar, interruptor, segmentos } from '../nucleo/ui.js';
import { permisoAvisos } from '../nucleo/movil.js';
import { cierra } from '../nucleo/movimiento.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as F from '../logica/foco.js';
import * as B from '../logica/bloqueo.js';
import * as Foco from '../motor/foco.js';
import * as Bloqueo from '../motor/bloqueo.js';
import * as Avisos from '../motor/avisos.js';
import { puedeCodigo, puedeNfc, leerCodigo, leerNfc } from '../nucleo/llave.js';
import { relojHtml, relojTic, enLoQue } from './foco.js';
import { ideaHtml } from './pausa.js';

const llevas = () => Math.round(F.dedicado(Foco.foco()) / 60000);
const rato = (s) => (s < 90 ? s + ' segundos' : plural(Math.round(s / 60), 'minuto', 'minutos'));

const enDescanso = () => Foco.foco().fase !== 'foco';
const salirHtml = (txt) => `<button class="bl-salir ${sujeta ? 'va' : ''}" data-a="bl-salir" data-clave="salir"><i></i><span>${txt}</span></button>`;
const apuntaHtml = '<button class="captura" data-a="apuntar">' + ic('mas', 18) + '<span>¿Te viene algo? Apúntalo y sigue</span></button>';
/** El descanso corto con el móvil cerrado: qué hacer, dónde lo dejas y poco más. */
const descansoHtml = (t, c, r) => `<h1 class="sr">Descanso en marcha</h1><div class="bl-cab"><span class="bl-pil">${ic('candado', 15)}Descanso hasta las ${hhmm(t.fin)}</span></div>
    <div class="bl-centro">${relojHtml(t, c)}${ideaHtml(t, { cerrado: true })}</div>
    ${r ? `<div class="col g6" data-clave="nota"><label class="etiq corta" for="fo-nota">${esc(r.nombre)}: ¿dónde lo dejas?</label><input class="campo" id="fo-nota" data-e="fo-nota" data-id="${esc(r.id)}" value="${esc(r.nota || '')}" placeholder="La próxima vez, empezar por…" autocomplete="off" enterkeyhint="done"></div>` : apuntaHtml}${salirHtml('Mantén pulsado para abrir el móvil')}`;

pantallas.bloqueo = {
  get parte() { return enDescanso() ? 'cielo' : 'hojas'; }, clase: 'bloqueo',
  html() {
    if (!Bloqueo.cerrado()) return { ir: 'hojas', op: nav.ahora().pila.includes('hojas') ? { hasta: 'hojas' } : { reemplazar: true } };
    const t = Foco.foco(), c = D.cfgFoco(), x = enLoQue(t), r = D.rama(t.rama), duda = Bloqueo.porAclarar(), l = B.abiertas(c.apps, { chat: r && r.chat, android: Bloqueo.esAndroid });
    if (enDescanso()) return descansoHtml(t, c, r); return `<h1 class="sr">Foco en marcha</h1>
    <div class="bl-cab"><span class="bl-pil">${ic(c.bloqueo === 'llave' ? 'llave' : 'candado', 15)}${t.libre ? (t.toques ? 'Buen momento para parar' : 'Hasta que termines') : 'Hasta las ' + hhmm(t.fin)}</span><button class="btn-ic llano" data-a="fo-son" aria-label="Sonido de fondo">${ic(c.sonido ? 'sonido' : 'mudo')}</button></div>
    <div class="bl-centro">${relojHtml(t, c)}<div class="bl-que">${x || r ? `<b class="corta">${esc(x ? x.t : r.nombre)}</b>${x && r ? `<span class="nota">${esc(r.nombre)}</span>` : ''}` : '<b>Una cosa. La que tienes delante.</b>'}</div></div>
    ${duda ? `<section class="tarjeta luz bl-duda" data-clave="duda"><p class="f15"><b>Has estado ${rato(duda.seg)} fuera.</b> ¿Qué ha pasado?</p><div class="tres"><button class="btn btn-peq" data-a="bl-aclara" data-v="">Móvil guardado</button><button class="btn btn-peq" data-a="bl-aclara" data-v="">Hacía falta</button><button class="btn btn-peq" data-a="bl-aclara" data-v="1">Un despiste</button></div></section>`
      : `<section class="bl-abre" data-clave="abre" aria-label="Sigue abierto">${l.map((a) => `<a class="bl-app" href="${esc(a.href)}" ${a.pestana ? 'target="_blank" rel="noopener"' : ''} data-a="bl-abre" data-k="${esc(a.k)}"><i>${ic(a.icono, 23)}</i><span class="corta">${esc(a.corto)}</span></a>`).join('')}</section>`}
    ${apuntaHtml}${salirHtml('Mantén pulsado para salir')}`;
  },
  tic: relojTic,
  alEntrar() {
    const p = document.querySelector('#app .pantalla:not(.sale)'); if (p && Date.now() - Foco.foco().ini < 1500) cierra(p);
  },
};
// Mantener pulsado. Se escucha en el documento: así da igual que la pantalla se repinte con el dedo puesto.
let sujeta = 0, listo = 0;
const suelta = () => { clearTimeout(sujeta); sujeta = 0; const b = document.querySelector('.bl-salir'); if (b) b.classList.remove('va'); };
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest && e.target.closest('.bl-salir'); if (!b || e.button) return; suelta(); b.classList.add('va'); vibrar(8);
  sujeta = setTimeout(() => { suelta(); vibrar([10, 40, 20]); listo = Date.now(); if (Bloqueo.cerrado()) salir(); }, 1400);
});
for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, () => { if (sujeta) suelta(); });
acciones['bl-salir'] = (el, ev) => { if (Date.now() - listo < 600) return; if (ev && ev.detail === 0) salir(); else aviso('Mantén pulsado un momento.', { ms: 1800 }); }; // con teclado o lector de pantalla, basta con pulsar
acciones['bl-abre'] = (el) => Bloqueo.salePor(el.dataset.k);
acciones['bl-aclara'] = (el) => { const mal = !!el.dataset.v, t = Foco.foco(), min = Math.ceil(F.queda(t) / 60000); Bloqueo.aclarar(mal); vibrar(10); aviso(mal ? 'Pasa. ' + (t.libre ? 'Sigue donde lo dejaste.' : min === 1 ? 'Queda un minuto.' : `Quedan ${min} minutos.`) : 'Apuntado: no cuenta.', { ms: 2600 }); };

// ---------- salir antes de tiempo ----------
let corta = null; const cortar = () => { if (corta) corta.abort(); corta = null; };
function salir() { if (enDescanso()) abrirMovil(); else if (D.cfgFoco().bloqueo === 'llave' && Bloqueo.llave()) pideLlave(); else opciones(); }
function opciones() {
  const t = Foco.foco(), n = llevas(), min = Math.ceil(F.queda(t) / 60000);
  hoja(`<h2 class="t2">¿Lo dejas aquí?</h2><p class="nota f15">Llevas ${F.minTxt(n)}${t.libre ? '' : ` y ${min === 1 ? 'queda 1 minuto' : 'quedan ' + min}`}.</p><button class="btn btn-acc" data-a="hoja-cerrar">Seguir concentrado</button>
    <div class="dos"><button class="btn" data-a="bl-pausa">${ic('pausa', 16)}Pausar</button><button class="btn" data-a="bl-fin">${n ? 'Terminar' : 'Descartar'}</button></div>${n ? '<p class="pista centro">Al terminar se apunta el tiempo que llevas.</p>' : ''}`, { parte: 'hojas' });
}
/** Del descanso se sale sin llave: es tu descanso. Solo se pregunta una vez. */
const abrirMovil = () => hoja(`<h2 class="t2">¿Abro el móvil?</h2><p class="nota f15">El descanso acaba a las ${hhmm(Foco.foco().fin)}. Si lo miras, descansas menos.</p><button class="btn btn-acc" data-a="hoja-cerrar">Seguir sin móvil</button><div class="dos"><button class="btn" data-a="bl-abrir">Abrirlo</button><button class="btn" data-a="bl-otro">${ic('play', 15)}Otro foco</button></div>`, { parte: 'cielo' });
acciones['bl-abrir'] = async () => { await cerrarHoja(); Foco.abrir(); };
acciones['bl-otro'] = async () => { const t = Foco.foco(); await cerrarHoja(); Foco.empezar({ fase: 'foco', libre: false, rama: t.rama || null, tarea: t.tarea || null }); };
acciones['bl-pausa'] = async () => { await cerrarHoja(); Foco.pausar(); };
acciones['bl-fin'] = async () => { const n = llevas(); await cerrarHoja(); if (n) Foco.acabarYa(); else aviso('Foco descartado.', { boton: 'Deshacer', alPulsar: Foco.descartar() }); };

const visor = (pie) => `<div class="bl-visor"><video playsinline muted></video><i aria-hidden="true"></i></div><p class="nota centro" role="status" id="bl-dice">${pie}</p>`;
const di = (t) => { const e = document.getElementById('bl-dice'); if (e) e.textContent = t; };
const porque = (e) => (e && e.name === 'NotAllowedError' ? 'Chrome no tiene permiso. Se cambia en los permisos de Route.' : e && e.name === 'NotFoundError' ? 'No encuentro la cámara.' : e && e.message === 'ilegible' ? 'Esa tarjeta no se deja leer desde el navegador. Prueba con otra.' : 'No ha podido ser. Prueba otra vez.');
/** Espera la llave y llama a `alLeer` con lo leído. */
async function escucha(tipo, alLeer) {
  cortar(); const c = (corta = new AbortController());
  try { const v = tipo === 'codigo' ? await leerCodigo(document.querySelector('.bl-visor video'), c.signal) : await leerNfc(c.signal); if (c.signal.aborted) return; vibrar(20); await alLeer(v); } catch (e) { if (!c.signal.aborted) di(porque(e)); }
}
function pideLlave() {
  const l = Bloqueo.llave(), s = Bloqueo.salidas(), cod = l.tipo === 'codigo';
  const mira = () => escucha(l.tipo, async (v) => { if (await Bloqueo.abre(v)) { await cerrarHoja(); opciones(); } else { di('Esa no es la llave.'); vibrar([40, 60, 40]); setTimeout(() => { if (nav.hayHoja() && document.getElementById('bl-dice')) mira(); }, 900); } });
  hoja(`<h2 class="t2">Trae la llave</h2>${cod ? visor('Apunta al código de barras que elegiste.') : `<div class="bl-nfc">${ic('llave', 40)}</div><p class="nota centro" role="status" id="bl-dice">Acerca la pegatina a la parte de atrás del móvil.</p>`}
    <button class="btn btn-acc" data-a="hoja-cerrar">Seguir concentrado</button>${s ? `<button class="btn-llano centro" data-a="bl-urge">Salida de emergencia (${s === 1 ? 'queda 1' : 'quedan ' + s} este mes)</button>` : '<p class="pista centro">Este mes ya no quedan salidas de emergencia.</p>'}`, { parte: 'hojas', cerrar: cortar }); mira();
}
acciones['bl-urge'] = async () => { Bloqueo.gastarSalida(); await cerrarHoja(); opciones(); };

// ---------- ajustes ----------
const QUE = { no: 'Solo el temporizador. Puedes moverte por Route y salir cuando quieras.', suave: 'Route se cierra, te avisa si te vas y te pregunta al volver. Para salir hay que mantener pulsado.', llave: 'Igual, y para salir antes de tiempo hay que levantarse a por la llave.' };
function cuerpo() {
  const c = D.cfgFoco(), l = Bloqueo.llave(), on = c.apps || []; return `<h2 class="t2">Bloqueo durante el foco</h2>${segmentos('bl-nivel', [['no', 'No'], ['suave', 'Suave'], ['llave', 'Con llave']], c.bloqueo, { etiqueta: 'Nivel' })}<p class="nota">${QUE[c.bloqueo]}</p>
  ${c.bloqueo === 'llave' ? `<button class="fila-b ${l ? '' : 'luz'}" data-a="bl-crea">${ic('llave')}<span class="col grow g2"><b class="f15">${l ? 'Cambiar la llave' : 'Crear la llave'}</b><span class="nota">${l ? (l.tipo === 'nfc' ? 'Es una pegatina NFC' : 'Es un código de barras') + ` · ${plural(Bloqueo.salidas(), 'salida', 'salidas')} de emergencia este mes` : 'Hasta que la crees, se sale manteniendo pulsado'}</span></span>${ic('sigue', 16)}</button>` : ''}
  ${c.bloqueo === 'no' ? '' : `<div class="col"><h3 class="etiq">Sigue abierto</h3><div class="fila envuelve" style="gap:8px">${Object.entries(B.APPS).map(([k, a]) => `<button class="chip ${on.includes(k) ? 'on' : ''}" aria-pressed="${on.includes(k)}" data-a="bl-app" data-k="${k}">${ic(a[2], 15)}${a[0]}</button>`).join('')}${on.filter((a) => a.u).map((a) => `<button class="chip on" aria-pressed="true" data-a="bl-app" data-k="${esc(a.u)}">${ic('enlace', 15)}${esc(a.n)}</button>`).join('')}<button class="chip" data-a="bl-otra">${ic('mas', 15)}Otra</button></div></div>
  <button class="fila-b" data-a="bl-real">${ic('candado')}<span class="col grow g2"><b class="f15">Cerrar las demás apps</b><span class="nota">${c.nativo ? 'Conectado con Route Bloqueo' : 'Hace falta una app en el móvil'}</span></span>${ic('sigue', 16)}</button>
  ${permisoAvisos() === 'default' ? interruptor('bl-avisos', false, 'Avisarme si me voy', 'Una notificación sin ruido con lo que queda') : ''}`}`;
}
export const ajustesBloqueo = () => hoja(cuerpo(), { parte: 'hojas' });
acciones['bl-ajustes'] = ajustesBloqueo;
acciones['bl-avisos'] = async () => { const s = await Avisos.encender(); aviso(['abierta', 'total'].includes(s) ? 'Listo: te aviso si te vas.' : s === 'negado' ? 'Android los tiene bloqueados. Mira cómo activarlos en Ajustes → Avisos.' : 'Sin avisos por ahora.'); if (nav.hayHoja()) rehoja(cuerpo()); };
acciones['bl-nivel'] = (el) => { D.ajustarFoco('bloqueo', el.dataset.v); vibrar(8); rehoja(cuerpo()); };
acciones['bl-app'] = (el) => { const k = el.dataset.k, l = D.cfgFoco().apps || [], es = (a) => a === k || (a && a.u === k); if (!l.some(es) && l.length >= 5) { aviso('Con cinco ya hay bastante abierto. Quita una antes.'); return; } D.ajustarFoco('apps', l.some(es) ? l.filter((a) => !es(a)) : [...l, k]); rehoja(cuerpo()); };
acciones['bl-otra'] = () => hoja(`<form data-f="bl-otra" class="col p-hojas" style="gap:14px"><h2 class="t2">Otra que haga falta</h2><input class="campo" id="blo-n" placeholder="Nombre: campus virtual, apuntes…" aria-label="Nombre" autocomplete="off" autofocus><input class="campo" id="blo-u" type="url" inputmode="url" placeholder="Enlace: https://…" aria-label="Enlace" autocomplete="off" enterkeyhint="done"><button class="btn btn-acc" type="submit">Añadir</button></form>`, { parte: 'hojas' });
envios['bl-otra'] = () => { const n = document.getElementById('blo-n').value.trim(), u = document.getElementById('blo-u').value.trim(), url = /^https?:\/\//.test(u) ? u : u ? 'https://' + u : ''; let bien = false; try { bien = /^https?:$/.test(new URL(url).protocol) && new URL(url).hostname.includes('.'); } catch (e) {} if (!n || !bien) { aviso(n ? 'Ese enlace no parece bueno.' : 'Ponle un nombre.'); return; } D.ajustarFoco('apps', [...(D.cfgFoco().apps || []).filter((a) => a.u !== url).slice(0, 4), { n, u: url }]); ajustesBloqueo(); };

acciones['bl-crea'] = () => {
  const cod = puedeCodigo(), nfc = puedeNfc(); hoja(`<h2 class="t2">Tu llave</h2><p class="nota f15">Elige algo que viva lejos de donde estudias: un bote de la cocina, un libro del salón. Para salir antes de tiempo tendrás que ir hasta allí.</p>
    ${cod ? `<button class="fila-b" data-a="bl-graba" data-v="codigo">${ic('camara')}<span class="col grow g2"><b class="f15">Un código de barras o QR</b><span class="nota">El de cualquier cosa. Lo lee la cámara</span></span>${ic('sigue', 16)}</button>` : ''}${nfc ? `<button class="fila-b" data-a="bl-graba" data-v="nfc">${ic('llave')}<span class="col grow g2"><b class="f15">Una pegatina NFC</b><span class="nota">Se acerca y ya está, como el disco de Monk</span></span>${ic('sigue', 16)}</button>` : ''}${cod || nfc ? '' : '<p class="nota f15">Este navegador no sabe leer códigos ni NFC. Hazlo desde Route en el móvil, con Chrome.</p>'}
    <p class="pista">Route no guarda el código, solo una huella para reconocerlo.</p>`, { parte: 'hojas' });
};
acciones['bl-graba'] = (el) => {
  const tipo = el.dataset.v; hoja(`<h2 class="t2">Enseña la llave</h2>${tipo === 'codigo' ? visor('Apunta al código y espera un momento.') : `<div class="bl-nfc">${ic('llave', 40)}</div><p class="nota centro" role="status" id="bl-dice">Acerca la pegatina a la parte de atrás del móvil.</p>`}<button class="btn" data-a="bl-ajustes">Cancelar</button>`, { parte: 'hojas', cerrar: cortar });
  escucha(tipo, async (v) => { await Bloqueo.guardarLlave(v, tipo); cortar(); ajustesBloqueo(); aviso('Llave guardada. Ahora déjala lejos.'); });
};

/** Lo que una web no puede hacer, dicho claro, y los dos caminos que hay. */
const cuerpoReal = () => `<h2 class="t2">Cerrar las demás apps</h2><p class="nota f15">Desde el navegador no se puede: Android solo se lo permite a una app instalada y con permiso de accesibilidad. Por eso Monk también tiene la suya.</p>
  ${interruptor('bl-nativo', D.cfgFoco().nativo, 'Tengo Route Bloqueo instalada', 'Al empezar un foco, Route le dice hasta qué hora y qué dejas abierto. Lo demás lo tapa')}
  ${D.cfgFoco().nativo ? '' : '<p class="pista">Es la app pequeña que acompaña a Route. Se saca gratis de tu repositorio: los pasos están en movil/LEEME.md.</p>'}
  <a class="fila-b" href="https://curbox.app/" target="_blank" rel="noopener">${ic('enlace')}<span class="col grow g2"><b class="f15">Mientras tanto, Curbox</b><span class="nota">Gratis y de código abierto. Tiene un modo que deja solo lo que elijas y se enciende desde los ajustes rápidos</span></span></a><button class="btn" data-a="bl-ajustes">Volver</button>`;
acciones['bl-real'] = () => hoja(cuerpoReal(), { parte: 'hojas' });
acciones['bl-nativo'] = () => { D.ajustarFoco('nativo', !D.cfgFoco().nativo); vibrar(8); rehoja(cuerpoReal()); };
