// Leer: el libro que llevas entre manos, el objetivo de la semana y lo que viene después.
import { pantallas, acciones, entradas, envios } from '../nucleo/pintar.js';
import { esc, clave, sumarDias, aMs, aNum, mayus, plural, entre, haceTxt, diaSemana, DIA1 } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, cargando, hoja, rehoja, cerrarHoja, aviso, segmentos, contador, interruptor, vibrar } from '../nucleo/ui.js';
import { objeto } from '../dibujo/objeto.js';
import { borrador, guardarBorrador } from '../nucleo/memoria.js';
import * as nav from '../nucleo/nav.js';
import * as D from '../datos.js';
import * as Foco from '../motor/foco.js';
import { LEER, MEDIDAS, medidaTxt, objetivoTxt, vaTxt, leerLibro, porDonde, acabaras } from '../logica/lectura.js';

const barra = (b) => { const p = b.de ? Math.round(entre((b.pag || 0) / b.de, 0, 1) * 100) : 0; return p ? `<span class="le-barra" role="img" aria-label="${p} % leído"><i style="width:${p}%"></i></span>` : ''; };
/** Los siete días de esta semana y lo que llevas. Tocarlo cambia el objetivo. */
const semanaHtml = (v, o) => `<button class="ru-obj" data-a="le-objetivo" aria-label="${o ? 'Tu objetivo: ' + esc(objetivoTxt(o)) + '. Llevas ' + esc(vaTxt(v)) + '. Cambiarlo' : 'Ponerte un objetivo de lectura'}"><span class="ru-dias" aria-hidden="true">${v.semana.map((d) => `<i class="${d.si ? 'si' : ''} ${d.hoy ? 'hoy' : ''}">${DIA1[diaSemana(d.k)]}</i>`).join('')}</span><span class="nota">${v.cumplido ? 'Objetivo de la semana, hecho' : o ? vaTxt(v) : 'Poner un objetivo'}</span></button>`;

/** En Mente: el libro abierto y cómo va la semana. Si aún no usas esto, una línea para empezar. */
export function leerHtml() {
  if (!D.lee()) return `<section class="seccion" data-clave="leer"><h2>Leer</h2><button class="fila-b" data-a="le-objetivo">${ic('libro')}<span class="col grow g2"><b class="f15">Ponerte un objetivo de lectura</b><span class="nota">Días, minutos o páginas por semana. Tú eliges cuánto</span></span>${ic('sigue', 16)}</button></section>`;
  const v = D.lectura(), b = D.leyendo(), pie = b ? porDonde(b) || b.autor || '' : 'Ahora no llevas ninguno';
  return `<section class="seccion" data-clave="leer"><div class="sec-cab"><h2>Leer</h2>${v.hoy ? '' : '<button data-a="le-leido">He leído hoy</button>'}</div><button class="rz-pr le-pr" data-a="ir" data-ruta="leer">${objeto('libro')}<b class="le-n">${esc(b ? b.t : 'Elige un libro')}</b>${pie ? `<span class="nota">${esc(pie)}</span>` : ''}${b ? barra(b) : ''}<span class="rz-va">${b ? 'Seguir' : 'Ver los que tienes'}${ic('sigue', 15)}</span></button>${semanaHtml(v, D.objetivoLectura())}</section>`;
}

const pieLibro = (b) => [b.autor, b.pag ? 'a medias, ' + porDonde(b).toLowerCase() : ''].filter(Boolean).join(' · ');
pantallas.leer = {
  parte: 'raices', padre: 'raices',
  html() {
    if (!D.hayDatos()) return cabecera('Leer') + cargando('Abriendo', 'Traigo tus datos de la hoja.');
    const v = D.lectura(), o = D.objetivoLectura(), b = D.leyendo(), todos = D.libros(), luego = todos.filter((x) => !x.acabado && x !== b), hechos = todos.filter((x) => x.acabado).sort((x, y) => y.acabado - x.acabado), fin = b ? acabaras(b, D.ratosLeer()) : '', ultima = !!b && !!b.de && b.pag >= b.de, ya = Foco.enFoco() && Foco.foco().rama === LEER, ayer = D.ratosLeer().some((x) => clave(x.ini) === sumarDias(clave(), -1));
    return `${cabecera('Leer', '', { derecha: b ? `<button class="btn-ic" data-a="le-menu" data-id="${esc(b.id)}" aria-label="Más opciones">${ic('puntos')}</button>` : '' })}
    <section class="le-lib" data-clave="libro"><div class="le-dib">${objeto('libro')}</div>${b ? `<h2 class="le-t">${esc(b.t)}</h2>${b.autor ? `<p class="nota f15">${esc(b.autor)}</p>` : ''}<div class="le-pag"><label for="le-p">Página</label><input class="campo hora num" id="le-p" type="number" inputmode="numeric" min="0" data-todo data-c="le-pagina" value="${b.pag || ''}" placeholder="0" enterkeyhint="done"><label for="le-d">de</label><input class="campo hora num" id="le-d" type="number" inputmode="numeric" min="1" data-todo data-c="le-total" value="${b.de || ''}" placeholder="–" enterkeyhint="done" aria-label="Páginas que tiene"></div>${barra(b)}${fin ? `<p class="nota">A este ritmo lo acabas ${fin}.</p>` : ''}` : `<h2 class="le-t">¿Qué estás leyendo?</h2><p class="nota f15">Apúntalo aquí debajo. Con el título basta.</p>`}</section>
    ${ultima ? `<button class="btn btn-acc" data-a="le-acaba" data-id="${esc(b.id)}">${ic('bien', 17)}Darlo por leído</button>` : ''}
    <div class="dos"><button class="btn ${v.hoy || ultima ? '' : 'btn-acc'}" data-a="${v.hoy ? 'le-apunta' : 'le-leido'}">${ic(v.hoy ? 'mas' : 'bien', 17)}${v.hoy ? 'Apuntar más' : 'He leído'}</button><button class="btn" data-a="le-ahora">${ic('play', 15)}${ya ? 'Seguir leyendo' : 'Leer ahora'}</button></div>
    <section class="seccion" data-clave="sem" style="gap:4px"><div class="sec-cab"><h2>${o ? mayus(objetivoTxt(o)) : 'Esta semana'}</h2>${ayer ? '' : '<button data-a="le-apunta" data-dia="1">Apuntar ayer</button>'}</div>${semanaHtml(v, o)}</section>
    <section class="seccion" data-clave="luego" style="gap:4px"><h2>Por leer</h2>${luego.length ? `<ul class="rz-l">${luego.map((x) => `<li class="le-f" data-clave="l-${esc(x.id)}"><button class="rz-d" data-a="le-menu" data-id="${esc(x.id)}"><span class="col grow g2"><span class="rz-t">${esc(x.t)}</span>${pieLibro(x) ? `<small>${esc(pieLibro(x))}</small>` : ''}</span></button><button class="btn btn-peq" data-a="le-empieza" data-id="${esc(x.id)}">${x.pag ? 'Seguir' : 'Empezar'}</button></li>`).join('')}</ul>` : ''}
      <form class="nueva" data-f="le-nuevo"><input id="le-n" class="campo" data-e="le-nuevo" value="${esc(borrador('libro'))}" placeholder="Título / autor" aria-label="Apuntar un libro" autocomplete="off" enterkeyhint="done"><button class="btn-ic on" type="submit" aria-label="Apuntarlo">${ic('mas')}</button></form>${luego.length ? '' : '<p class="pista">Si uno de tus chats te recomienda algo, dile «manda esto a Route» y te espera en Mente.</p>'}</section>
    ${hechos.length ? `<details class="plegado" data-clave="hechos"><summary>Leídos (${hechos.length})</summary><ul class="rz-l">${hechos.slice(0, 60).map((x) => `<li><button class="rz-d" data-a="le-menu" data-id="${esc(x.id)}"><span class="col grow g2"><span class="rz-t">${esc(x.t)}</span><small>${esc([x.autor, mayus(haceTxt(x.acabado))].filter(Boolean).join(' · '))}</small></span></button></li>`).join('')}</ul></details>` : ''}`;
  },
};

// ---------- apuntar ----------
/** Hace lo que sea y, si con eso llegas al objetivo de la semana, devuelve también cómo decirlo. */
const logra = (f) => { const antes = D.lectura().cumplido, r = f(); return [r, !antes && D.lectura().cumplido ? 'Objetivo de la semana, hecho.' : '']; };
/** Con un objetivo de días basta un toque. Si cuentas minutos o páginas, hay que decir cuántos. */
acciones['le-leido'] = () => { const o = D.objetivoLectura(); if (o && o.que !== 'dias') { acciones['le-apunta'](); return; } const [vuelve, bien] = logra(() => D.apuntarLectura()); vibrar(12); aviso(bien || 'Apuntado: hoy has leído.', { boton: 'Deshacer', alPulsar: vuelve }); };
let a = null; // {dia: '0' hoy o '1' ayer, min, n: página o páginas}
const rato = () => { const b = D.leyendo(); return `<form data-f="le-rato" class="col" style="gap:16px"><h2 class="t2">¿Cuánto has leído?</h2>${segmentos('le-dia', [['0', 'Hoy'], ['1', 'Ayer']], a.dia, { etiqueta: 'Qué día' })}
  <div class="fila envuelve" style="gap:8px" role="group" aria-label="Minutos">${[10, 15, 20, 30, 45, 60, 90].map((m) => `<button type="button" class="chip ${a.min === m ? 'on' : ''}" aria-pressed="${a.min === m}" data-a="le-min" data-v="${m}">${m} min</button>`).join('')}</div>
  <label class="fila entre"><span class="col g2"><span class="f15">${b ? '¿Por qué página vas?' : '¿Cuántas páginas?'}</span>${b && b.pag ? `<span class="nota">Ibas por la ${b.pag}</span>` : ''}</span><input class="campo hora num le-num" id="le-r" type="number" inputmode="numeric" min="0" data-e="le-r" value="${esc(a.n)}" placeholder="${b && b.pag ? b.pag : '–'}"></label>
  <button class="btn btn-acc" type="submit">Apuntarlo</button></form>`; };
acciones['le-apunta'] = (el) => { a = { dia: (el && el.dataset.dia) || '0', min: 0, n: '' }; hoja(rato(), { parte: 'raices' }); };
acciones['le-dia'] = (el) => { a.dia = el.dataset.v; vibrar(6); rehoja(rato()); };
acciones['le-min'] = (el) => { const m = +el.dataset.v; a.min = a.min === m ? 0 : m; vibrar(6); rehoja(rato()); };
entradas['le-r'] = (el) => { a.n = el.value; };
envios['le-rato'] = async () => {
  const b = D.leyendo(), n = Math.max(0, Math.round(aNum(a.n) || 0)), o = D.objetivoLectura(), ini = a.dia === '1' ? aMs(sumarDias(clave(), -1), '21:00') : Date.now(); if (!a.min && !n && ((o && o.que !== 'dias') || a.dia === '0')) { aviso('Pon los minutos o la página.'); return; }
  const [fuera, bien] = logra(() => { const l = [D.apuntarLectura({ ini, min: a.min, pag: b ? 0 : n })]; if (b && n) l.push(D.ponerPagina(b.id, b.de ? Math.min(n, b.de) : n, { ini, cuenta: cuenta(b, n) }).deshaz); return l; });
  vibrar(12); await cerrarHoja(); aviso(bien || 'Apuntado.', { boton: 'Deshacer', alPulsar: () => fuera.reverse().forEach((f) => f()) });
};
/** La primera vez que dices por dónde vas en un libro ya empezado, esas páginas no son de hoy. */
const cuenta = (b, n) => !!b.pag || n <= 60 || D.ratosLeer().some((x) => x.libro === b.id && x.pag);
/** Por qué página vas. Lo que avanzas se suma solo a lo de hoy. */
function pagina(b, n) {
  const si = cuenta(b, n), [{ van, deshaz }, bien] = logra(() => D.ponerPagina(b.id, n, { cuenta: si })); vibrar(8);
  if (b.de && n >= b.de) aviso('Última página.', { boton: 'Darlo por leído', alPulsar: () => acaba(b.id) }); else if (!si) aviso(`Ibas por la ${n}. A partir de aquí se cuenta.`, { ms: 6000, boton: 'Son de hoy', alPulsar: () => { deshaz(); D.ponerPagina(b.id, n); } });
  else aviso(van > 0 ? bien || plural(van, 'página más', 'páginas más') + ' hoy.' : 'Corregido.', { boton: 'Deshacer', alPulsar: deshaz });
}
entradas['le-pagina'] = (el) => { const b = D.libro(el.dataset.id) || D.leyendo(), n = Math.round(aNum(el.value) ?? -1); if (b && n >= 0 && n !== (b.pag || 0)) pagina(b, b.de ? Math.min(n, b.de) : n); };
entradas['le-total'] = (el) => { const b = D.leyendo(), n = Math.round(aNum(el.value) || 0); if (b) D.cambiarLibro(b.id, (x) => { if (n > 0) x.de = Math.max(n, x.pag || 0); else delete x.de; }); };
acciones['le-ahora'] = () => { if (Foco.enFoco()) Foco.cambiar({ rama: LEER, tarea: null }); else Foco.empezar({ fase: 'foco', libre: false, rama: LEER, tarea: null }); nav.ir('hojas'); };

// ---------- los libros ----------
entradas['le-nuevo'] = (el) => guardarBorrador('libro', el.value);
envios['le-nuevo'] = () => {
  const c = document.getElementById('le-n'), l = leerLibro(c.value); if (!l.t) { c.focus(); return; } const { id, ya } = D.crearLibro({ ...l, t: mayus(l.t) }), primero = !D.leyendo(); guardarBorrador('libro', ''); c.value = ''; c.blur(); vibrar(12);
  if (primero) D.cambiarLibro(id, (x) => { x.empezado = Date.now(); delete x.acabado; }); aviso(primero ? 'Pues a por él.' : ya ? 'Ya lo tenías.' : 'Apuntado para después.');
};
const nombre = (id) => (D.libro(id) || {}).t || 'El libro';
const fila = (icono, t, pie, accion, id) => `<button class="fila-b" data-a="${accion}" data-id="${esc(id)}">${ic(icono)}<span class="col grow g2"><b class="f15">${t}</b>${pie ? `<span class="nota">${pie}</span>` : ''}</span></button>`;
acciones['le-menu'] = (el) => {
  const b = D.libro(el.dataset.id); if (!b) return; const actual = (D.leyendo() || {}).id === b.id;
  hoja(`<form data-f="le-cambia" data-id="${esc(b.id)}" class="col" style="gap:12px"><h2 class="t2">Cambiar el libro</h2><input class="campo" id="lec-t" value="${esc(b.t)}" aria-label="Título" autocomplete="off"><input class="campo" id="lec-a" value="${esc(b.autor || '')}" placeholder="De quién es" aria-label="Autor" autocomplete="off" enterkeyhint="done"><button class="btn btn-acc" type="submit">Guardar</button></form>
  <div class="grupo">${b.acabado ? fila('repetir', 'Volver a leerlo', '', 'le-empieza', b.id) : actual ? fila('bien', 'Darlo por leído', '', 'le-acaba', b.id) + fila('soltar', 'Dejarlo para más adelante', 'Se guarda por dónde ibas', 'le-aparca', b.id) : fila('play', b.pag ? 'Seguir con él' : 'Empezarlo', '', 'le-empieza', b.id)}${fila('basura', 'Borrarlo', 'Lo que has leído sigue contando', 'le-borra', b.id)}</div>`, { parte: 'raices' });
};
envios['le-cambia'] = async (f) => { const t = document.getElementById('lec-t').value.trim(), autor = document.getElementById('lec-a').value.trim(); await cerrarHoja(); if (t) D.cambiarLibro(f.dataset.id, (x) => { x.t = t; if (autor) x.autor = autor; else delete x.autor; }); };
const cambia = async (id, f, txt) => { if (nav.hayHoja()) await cerrarHoja(); const vuelve = D.cambiarLibro(id, f); vibrar(12); aviso(txt, { boton: 'Deshacer', alPulsar: vuelve }); };
const acaba = (id) => cambia(id, (x) => { x.acabado = Date.now(); if (!x.empezado) x.empezado = x.acabado; if (x.de) x.pag = x.de; }, 'Leído: ' + nombre(id) + '.');
acciones['le-acaba'] = (el) => acaba(el.dataset.id);
acciones['le-empieza'] = (el) => cambia(el.dataset.id, (x) => { if (x.acabado) { delete x.acabado; delete x.pag; } x.empezado = Date.now(); }, 'Ahora lees ' + nombre(el.dataset.id) + '.');
acciones['le-aparca'] = (el) => cambia(el.dataset.id, (x) => { delete x.empezado; }, 'Queda para más adelante.');
acciones['le-borra'] = async (el) => { const id = el.dataset.id; await cerrarHoja(); aviso('Borrado.', { boton: 'Deshacer', alPulsar: D.borrarLibro(id) }); };

// ---------- el objetivo ----------
let s = null; // {que, n}
const objetivo = () => { const m = MEDIDAS[s.que], av = D.cfgAvisos(); return `<h2 class="t2">Tu objetivo de lectura</h2><p class="nota f15">Que quepa en una mala semana. Siempre estás a tiempo de subirlo.</p>
  ${segmentos('le-que', Object.entries(MEDIDAS).map(([k, x]) => [k, x.nombre]), s.que, { etiqueta: 'En qué lo mides' })}
  <div class="fila entre"><span class="f15">Por semana</span>${contador('le-mas', medidaTxt(s.que, s.n), { menos: -m.paso, mas: m.paso, nombre: m.nombre.toLowerCase(), ancho: '240px' })}</div>
  ${interruptor('le-av', av.lectura, 'Avisarme si aún no he leído', `A las ${esc(av.lecturaHora)}, los días que te falten. La hora se cambia en Ajustes → Avisos`)}
  <button class="btn btn-acc" data-a="le-o-si">Guardar</button>${D.objetivoLectura() ? '<button class="btn-llano centro" data-a="le-o-no">Quitar el objetivo</button>' : ''}`; };
acciones['le-objetivo'] = () => { const o = D.objetivoLectura(); s = o ? { que: o.que, n: o.n } : { que: 'dias', n: MEDIDAS.dias.serie }; hoja(objetivo(), { parte: 'raices' }); };
acciones['le-que'] = (el) => { const v = el.dataset.v, o = D.objetivoLectura(); s = { que: v, n: o && o.que === v ? o.n : MEDIDAS[v].serie }; vibrar(6); rehoja(objetivo()); };
acciones['le-mas'] = (el) => { const m = MEDIDAS[s.que]; s.n = entre(s.n + +el.dataset.d, m.min, m.max); vibrar(6); rehoja(objetivo()); };
acciones['le-av'] = async () => { await acciones['av-sw']({ dataset: { k: 'lectura' } }); if (nav.hayHoja()) rehoja(objetivo()); };
acciones['le-o-si'] = async () => { D.ponerObjetivoLectura({ ...s, desde: clave() }); vibrar(12); await cerrarHoja(); aviso('Objetivo puesto: ' + objetivoTxt(s) + '.'); if (!D.libros().length && nav.ahora().ruta !== 'leer') nav.ir('leer'); };
acciones['le-o-no'] = async () => { await cerrarHoja(); aviso('Sin objetivo.', { boton: 'Deshacer', alPulsar: D.ponerObjetivoLectura(null) }); };
