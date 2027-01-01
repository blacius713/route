// Ajustes: una lista corta con lo que hay puesto y, dentro, cada cosa en su sitio.
import { pantallas, acciones, entradas, pintarPronto } from '../nucleo/pintar.js';
import { esc, clave, plural, reloj, DIAS, DIA1 } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, interruptor, segmentos, aviso, confirmar, vibrar } from '../nucleo/ui.js';
import { aplicarTema, cargarFuente, estiloDe } from '../nucleo/tema.js';
import { VERSION, ESTILOS, PALETA, FUENTES, TIPOS, NOMBRE } from '../nucleo/config.js';
import { esDemo } from '../nucleo/api.js';
import * as D from '../datos.js';
import { lineas } from '../logica/captura.js';
import { luzEstado } from './estado.js';
import { practicaTxt } from '../logica/rumbo.js';
import { avisosTxt } from './avisos.js';
import { olvidar } from '../motor/avisos.js';
import { chatsHtml, chatsTxt } from './chats.js';
import { objetivoTxt } from '../logica/lectura.js';

const igual = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
const nombreColor = (h) => (PALETA.find(([, x]) => igual(x, h)) || ['A tu gusto'])[0];
const fila = (icono, titulo, pie, accion, extra = '', parte = '') => `<button class="fila-b ${parte ? 'p-' + parte : ''}" ${accion}>${ic(icono)}<span class="col grow g2"><b class="f15">${titulo}</b><span class="nota corta">${pie}</span></span>${extra}${ic('sigue', 16)}</button>`;
const a = (id) => `data-a="ir" data-ruta="ajustes" data-id="${id}"`;
const dias = (l) => { const n = [1, 2, 3, 4, 5, 6, 0].filter((d) => (l || []).includes(d)).map((d) => DIAS[d]); return n.length > 1 ? n.slice(0, -1).join(', el ') + ' o el ' + n[n.length - 1] : n[0] || ''; };

function lista() {
  const st = D.ajustes(), f = D.cfgFoco(), n = Object.keys(D.elAlmacen().todo()).length; return `${cabecera('Ajustes')}
    <div class="grupo">${fila('sol', 'Aspecto', `${st.estilo === 'auto' ? 'Día y Noche, según la hora' : ESTILOS[estiloDe(st)].nombre}`, a('aspecto'))}${fila('campana', 'Avisos', avisosTxt(), 'data-a="ir" data-ruta="avisos"')}${fila('nube', 'Conexión', 'Tu hoja de Google y el Fitbit', 'data-a="ir" data-ruta="estado"', luzEstado().replace(/<button[^>]*>/, '<span class="luz-e ' + (/luz-e (\w+)/.exec(luzEstado()) || [])[1] + '">').replace('</button>', '</span>'))}</div>
    <section class="seccion"><h2>Claude</h2><div class="grupo">${st.chatRoute ? `<a class="fila-b" href="${esc(st.chatRoute)}" target="_blank" rel="noopener">${ic('lapiz')}<span class="col grow g2"><b class="f15">Pedir un cambio en Route</b><span class="nota corta">Abre el chat donde se hace la app</span></span>${ic('sigue', 16)}</a>` : fila('lapiz', 'Pedir un cambio en Route', 'Pega una vez su enlace', 'data-a="chat-route"')}${fila('chat', 'Tus chats', chatsTxt(), a('chats'))}</div></section>
    <section class="seccion"><h2>${NOMBRE.hojas}</h2><div class="grupo p-hojas">${fila('reloj', 'Foco', `${f.trabajo} minutos y ${f.corto} de descanso`, 'data-a="fo-ajustes"')}${fila('pasos', 'Descansos', 'Qué hacer en cada uno, el paseo y el día libre', 'data-a="pa-ver"')}${fila(f.bloqueo === 'llave' ? 'llave' : 'candado', 'Bloqueo', { no: 'Sin bloqueo', suave: 'Suave: se sale manteniendo pulsado', llave: 'Con llave' }[f.bloqueo], 'data-a="bl-ajustes"')}</div></section>
    <section class="seccion"><h2>${NOMBRE.tronco}</h2><div class="grupo">${fila('pesa', 'Entrenos', `Descanso de ${reloj(st.rest * 1000)}${st.batido ? `, batido a las ${esc(st.batidoHora)}` : ''}`, a('tronco'))}${fila('lista', 'Rutinas', 'Con qué ejercicios empieza cada día', a('rutinas'))}</div></section>
    <section class="seccion"><h2>${NOMBRE.raices}</h2><div class="grupo p-raices">${fila('libro', 'Objetivo de lectura', D.objetivoLectura() ? objetivoTxt(D.objetivoLectura()) : 'Días, minutos o páginas por semana', 'data-a="le-objetivo"')}${fila('viento', 'Objetivo de práctica', D.practicaPuesta() ? esc(practicaTxt(D.practicaPuesta())) : 'Cuál, cuántos días y en qué momento', 'data-a="ru-practica"')}</div></section>
    <div class="grupo">${fila('bajar', 'Tus datos', `${plural(n, 'documento', 'documentos')} en este móvil y en tu hoja`, a('datos'))}${fila('hoja', 'Acerca de Route', 'Versión ' + VERSION, a('acerca'))}</div>`;
}

function aspecto() {
  const st = D.ajustes(), e = estiloDe(st); return `${cabecera('Aspecto')}
    <div class="aj-est" role="radiogroup" aria-label="Estilo">${Object.entries(ESTILOS).map(([k, x]) => `<button role="radio" aria-checked="${k === e}" class="${k === e ? 'on' : ''}" data-a="aj-pon" data-k="estilo" data-v="${k}"><img src="estilos/m-${k}.webp" alt="" width="84" height="135">${x.nombre}</button>`).join('')}</div>
    <p class="nota f15">${ESTILOS[e].de}</p>
    <div>${interruptor('aj-auto', st.estilo === 'auto', 'Día y Noche, según la hora', 'De ocho a ocho, en papel. Después, a oscuras')}${interruptor('aj-sw', st.bg, 'Movimiento de fondo', e === 'acero' ? 'La piedra y la madera laten despacio. Quitarlo gasta menos batería' : 'La planta se mece. Quitarlo gasta menos batería', 'data-k="bg"')}${e === 'dia' ? '' : interruptor('aj-sw', st.neon, 'Savia', 'La luz que sube por la planta', 'data-k="neon"')}</div>
    <section class="seccion"><div class="sec-cab"><h2>${st.colores === 'uno' ? 'Tu color' : 'El color de ' + NOMBRE.tronco}</h2><span class="nota">${nombreColor(st.accent)}</span></div><div class="aj-pal" role="radiogroup" aria-label="Color">${PALETA.map(([n, h]) => `<button role="radio" aria-checked="${igual(h, st.accent)}" aria-label="${n}" data-a="aj-color" data-v="${h}" class="${igual(h, st.accent) ? 'on' : ''}" style="--c:${h}"><i></i></button>`).join('')}<label class="otro" aria-label="Otro color">${ic('mas', 18)}<input type="color" value="${esc(st.accent)}" data-e="aj-color-ve" data-c="aj-color-si"></label></div></section>
    ${segmentos('aj-pon', [['partes', 'Uno por parte', 'verde, naranja, violeta'], ['uno', 'Uno para todo', 'el tuyo']], st.colores, { datos: 'data-k="colores"', etiqueta: 'Colores' })}
    ${e === 'neon' ? `<section class="seccion"><h2>Brillo del neón</h2>${segmentos('aj-pon', [[0, 'Suave'], [1, 'Medio'], [2, 'Fuerte']], st.level, { datos: 'data-k="level"', etiqueta: 'Brillo' })}</section>` : ''}
    <section class="seccion"><h2>La letra de los títulos y los números</h2><div class="aj-let" role="radiogroup" aria-label="Letra">${FUENTES.map(([n, f], i) => `<button class="opcion ${st.font === i ? 'on' : ''}" role="radio" aria-checked="${st.font === i}" data-a="aj-pon" data-k="font" data-v="${i}"><span class="col g2"><span style="font:700 21px/1.15 ${f.replace(/"/g, '')}">105 × 8</span><span class="nota">${n}</span></span></button>`).join('')}</div></section>`;
}

function tronco() {
  const st = D.ajustes(); return `${cabecera('Entrenos')}
    <section class="seccion"><h2>Descanso entre series</h2>${segmentos('aj-pon', [90, 120, 150, 180].map((v) => [v, reloj(v * 1000)]), st.rest, { datos: 'data-k="rest"', etiqueta: 'Descanso' })}<div>${interruptor('aj-sw', st.pitidoDescanso, 'Pitido al acabar', 'Además de la vibración', 'data-k="pitidoDescanso"')}${interruptor('aj-sw', st.pantallaDescanso, 'Pantalla encendida mientras descansas', '', 'data-k="pantallaDescanso"')}</div></section>
    <section class="tarjeta" style="gap:4px"><h2 class="f16 s6">Recordatorios</h2>${interruptor('aj-sw', st.batido, 'Batido', 'Un toque en la portada para apuntarlo. Que suene se enciende en Avisos', 'data-k="batido"')}${st.batido ? `<div class="fila" style="padding-bottom:10px"><label class="grow nota" for="aj-bh">Hora</label><input class="campo hora" id="aj-bh" type="time" value="${esc(st.batidoHora)}" data-c="aj-hora" data-k="batidoHora"></div>` : ''}
      ${interruptor('aj-sw', st.peso, 'Pesarte', (st.pesoDias || []).length ? `Al terminar de entrenar el ${dias(st.pesoDias)}, si esa semana aún no te has pesado` : 'Elige al menos un día', 'data-k="peso"')}${st.peso ? `<div class="aj-dias" role="group" aria-label="Días para pesarte">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="seg ${(st.pesoDias || []).includes(d) ? 'on' : ''}" data-a="aj-dia" data-v="${d}" aria-pressed="${(st.pesoDias || []).includes(d)}" aria-label="${DIAS[d]}">${DIA1[d]}</button>`).join('')}</div>` : ''}</section>
    <section class="seccion"><h2><label for="aj-fit">Enlace para renovar el Fitbit</label></h2><p class="nota">Si un día deja de llegar el pulso, este enlace lo arregla. Se guarda en tu hoja, no en la web.</p><input class="campo" id="aj-fit" type="url" inputmode="url" autocomplete="off" placeholder="https://script.google.com/…" value="${esc(st.fitbitRenovar)}" data-c="aj-fit"></section>`;
}
const rutinas = () => `${cabecera('Rutinas')}<p class="nota f15">Un ejercicio por línea, en el orden en que los haces. Si en un entreno cambias algo, la rutina se actualiza sola.</p>
  ${Object.entries(D.plantillas()).filter(([k]) => TIPOS[k]).map(([k, l]) => `<section class="seccion" data-clave="ru-${k}"><h2><label for="ru-${k}">${TIPOS[k]}</label></h2><textarea class="campo" id="ru-${k}" rows="${Math.max(3, l.length)}" data-c="aj-rutina" data-k="${k}" autocapitalize="sentences" spellcheck="false">${esc(l.join('\n'))}</textarea></section>`).join('')}`;

const datos = () => { const e = D.elAlmacen().estado; return `${cabecera('Tus datos')}<p class="nota f15">Todo se guarda en este móvil y en tu hoja de Google, que es privada. Route no tiene servidor propio, ni anuncios, ni nadie mirando. ${e.pendientes ? `<b>Ahora mismo hay ${plural(e.pendientes, 'cambio', 'cambios')} por subir.</b>` : ''}</p>
  <div class="grupo"><button class="fila-b" data-a="aj-baja">${ic('bajar')}<span class="col grow g2"><b class="f15">Descargar una copia</b><span class="nota">Un archivo con todo: entrenos, tareas, dudas y ajustes</span></span></button><label class="fila-b" style="position:relative">${ic('refrescar')}<span class="col grow g2"><b class="f15">Recuperar de una copia</b><span class="nota">Solo añade lo que falte. No pisa nada</span></span><input type="file" accept="application/json,.json" data-c="aj-trae" class="aj-arch" aria-label="Elegir la copia"></label></div>
  <a class="fila-b" href="privacidad.html" target="_blank" rel="noopener">${ic('ojo')}<span class="grow f15 s6">Privacidad, en detalle</span>${ic('sigue', 16)}</a>
  <button class="btn btn-mal btn-peq" data-a="aj-olvida">Quitar mis datos de este móvil</button><p class="pista centro">Para cuando cambies de móvil. En tu hoja sigue todo.</p>`; };
const acerca = () => `${cabecera('Acerca de Route')}<div class="col centro" style="gap:10px;padding:18px 0"><img src="icon-192.png" width="96" height="96" alt="" style="border-radius:24px"><b class="disp f22">Route ${VERSION}</b><span class="nota">Hecha para una sola persona</span></div>
  <p class="nota f15"><b>${NOMBRE.raices}</b> es cómo estás; <b>${NOMBRE.tronco}</b>, entrenar y cuidarte; <b>${NOMBRE.hojas}</b>, lo que sacas adelante. Cada parte sostiene a la siguiente, y el día las une.</p>
  <div class="grupo"><button class="fila-b" data-a="planta-info">${ic('raiz')}<span class="grow f15 s6">Qué significa la planta</span>${ic('sigue', 16)}</button>${esDemo ? `<a class="fila-b" href="./">${ic('atras')}<span class="grow f15 s6">Salir de la demostración</span></a>` : `<a class="fila-b" href="?demo">${ic('ojo')}<span class="col grow g2"><b class="f15">Ver la demostración</b><span class="nota">Con datos inventados. Los tuyos no se tocan</span></span>${ic('sigue', 16)}</a>`}</div>`;

const SECCIONES = { aspecto, chats: chatsHtml, tronco, rutinas, datos, acerca };
pantallas.ajustes = {
  parte: 'tronco', html: (p) => (SECCIONES[p.id] || lista)(),
  alEntrar(p) { if (p.id === 'aspecto') FUENTES.forEach((f) => cargarFuente(f[2])); },
  alSalir() { aplicarTema(D.ajustes()); },
};

const valor = (v) => (/^\d+$/.test(v) ? +v : v);
acciones['aj-pon'] = (el) => { D.ajustar(el.dataset.k, valor(el.dataset.v)); vibrar(8); };
acciones['aj-sw'] = (el) => { const k = el.dataset.k; D.ajustar(k, !D.ajustes()[k]); vibrar(8); };
acciones['aj-auto'] = () => { const st = D.ajustes(); D.ajustar('estilo', st.estilo === 'auto' ? estiloDe(st) : 'auto'); vibrar(8); };
acciones['aj-color'] = (el) => { D.ajustar('accent', el.dataset.v); vibrar(8); };
entradas['aj-color-ve'] = (el) => aplicarTema({ ...D.ajustes(), accent: el.value }); // mientras lo mueves se ve; al soltarlo se guarda
entradas['aj-color-si'] = (el) => D.ajustar('accent', el.value.toUpperCase());
entradas['aj-hora'] = (el) => { if (el.value) D.ajustar(el.dataset.k, el.value); };
acciones['aj-dia'] = (el) => { const d = +el.dataset.v, l = D.ajustes().pesoDias || []; D.ajustar('pesoDias', l.includes(d) ? l.filter((x) => x !== d) : [...l, d].sort()); vibrar(6); };
entradas['aj-fit'] = (el) => { const v = el.value.trim(); if (v && !/^https:\/\/script\.google\.com\//.test(v)) { aviso('Ese enlace no es de Google Apps Script.'); return; } D.ajustar('fitbitRenovar', v); aviso(v ? 'Enlace guardado.' : 'Enlace quitado.'); };
entradas['aj-rutina'] = (el) => { const l = lineas(el.value, 20); if (!l.length) { aviso('Deja al menos un ejercicio.'); el.value = D.plantillas()[el.dataset.k].join('\n'); return; } D.guardarRutina(el.dataset.k, l); aviso(TIPOS[el.dataset.k] + ', guardada.'); };

acciones['aj-baja'] = () => {
  const b = new Blob([JSON.stringify({ app: 'Route', version: VERSION, fecha: new Date().toISOString(), docs: D.elAlmacen().todo() }, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(b), e = document.createElement('a'); e.href = u; e.download = 'route-' + clave() + '.json'; document.body.append(e); e.click(); e.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); aviso('Copia descargada. Lleva cosas tuyas: guárdala en sitio seguro.', { ms: 5000 });
};
entradas['aj-trae'] = async (el) => {
  const f = el.files[0]; el.value = ''; if (!f) return; let j; try { j = JSON.parse(await f.text()); } catch (e) {} const l = j && j.app === 'Route' && j.docs && typeof j.docs === 'object' ? Object.entries(j.docs).filter(([p, d]) => /^[a-z]+\/[\w-]+$/i.test(p) && d && typeof d === 'object') : null; if (!l) { aviso('Ese archivo no es una copia de Route.'); return; }
  const al = D.elAlmacen(), borrados = new Set((al.leer('state/deleted') || {}).ids || []), falta = l.filter(([p]) => !al.tiene(p) && !borrados.has(p.split('/')[1])); if (!falta.length) { aviso('No falta nada: todo lo de la copia ya está aquí.'); return; }
  confirmar(`¿Añadir ${plural(falta.length, 'documento que falta', 'documentos que faltan')}?`, 'Añadir', () => { for (const [p, d] of falta) al.poner(p, d); pintarPronto(); aviso(plural(falta.length, 'documento recuperado.', 'documentos recuperados.')); }, { peligro: false });
};
acciones['aj-olvida'] = () => { const n = D.elAlmacen().estado.pendientes; confirmar(n ? `Hay ${plural(n, 'cambio que no ha', 'cambios que no han')} subido a tu hoja y se ${n === 1 ? 'perdería' : 'perderían'}. ¿Quitarlo todo de este móvil?` : '¿Quitar tus datos y la clave de este móvil? Para volver necesitarás tu enlace personal.', 'Quitarlo todo', async () => {
  await olvidar(); const pre = esDemo ? 'route-demo' : 'route'; try { for (const k of Object.keys(localStorage)) if (k.startsWith(pre + '.')) localStorage.removeItem(k); } catch (e) {} window.routeOlvidada = true; try { for (const k of ['route-dibujos', 'route-compartido']) await caches.delete(k); } catch (e) {} await new Promise((r) => { const q = indexedDB.deleteDatabase(pre); q.onsuccess = q.onerror = q.onblocked = () => r(); setTimeout(r, 1500); }); location.replace(location.pathname + location.search);
}); };
