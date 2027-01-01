// Ajustes → Tus chats: todos los de Claude en una lista. Un toque los abre; el lápiz cambia su enlace.
import { acciones, entradas, envios } from '../nucleo/pintar.js';
import { esc, haceTxt, mayus } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { ic } from '../nucleo/iconos.js';
import { cabecera, hoja, rehoja, aviso, segmentos, vibrar } from '../nucleo/ui.js';
import * as D from '../datos.js';
import * as Hoja from '../motor/hoja.js';
import { enlaceClaude } from '../logica/chats.js';
import { comoBandeja } from './bandeja.js';
import { cerradosHtml } from './hojas.js';
import './chat.js';

/** Por partes: [parte, título, [[nombre, para qué, enlace, lo que hace su botón], …]] */
function grupos() {
  const st = D.ajustes(), ch = D.charla(), de = (r) => [r.nombre, r.nota || '', r.chat, `data-a="fr-chat" data-id="${esc(r.id)}"`];
  return [
    ['', 'Route', [['Pedir un cambio', 'El chat donde se hace la app', st.chatRoute, 'data-a="chat-route"']]],
    ['tronco', NOMBRE.tronco, [['Entrenos', 'Dudas, análisis y qué toca', st.chatEntreno, 'data-a="chat-entreno"']]],
    ['raices', NOMBRE.raices, [['La charla de la semana', ch.en ? 'La última, ' + haceTxt(ch.en) : 'Un cuarto de hora y tres decisiones', st.chatRaices, st.chatRaices ? 'data-a="ch-enlace"' : 'data-a="ir" data-ruta="charla"'], ...D.chatsMente().map(de)]],
    ['hojas', NOMBRE.hojas, D.frentes().map(de)],
  ].filter(([, , l]) => l.length);
}
const fila = ([n, pie, url, boton]) => `<li class="ch-f">${url ? `<a class="fila-b" href="${esc(url)}" target="_blank" rel="noopener" aria-label="Abrir en Claude: ${esc(n)}">${ic('chat')}<span class="col grow g2"><b class="f15 corta">${esc(n)}</b>${pie ? `<span class="nota corta">${esc(pie)}</span>` : ''}</span></a><button class="btn-ic llano" ${boton} aria-label="Cambiar el enlace de ${esc(n)}">${ic('lapiz', 18)}</button>`
  : `<button class="fila-b" ${boton}>${ic('enlace')}<span class="col grow g2"><b class="f15 corta">${esc(n)}</b><span class="nota">Falta su enlace</span></span>${ic('sigue', 16)}</button>`}</li>`;
/** La línea que sale en Ajustes. */
export const chatsTxt = () => { const l = grupos().flatMap(([, , x]) => x), n = l.filter((x) => x[2]).length; return n === l.length ? 'Todos a un toque' : n ? `${n} de ${l.length} a un toque` : 'Entrenos, la charla y los que añadas'; };

export const chatsHtml = () => `${cabecera('Tus chats', 'Un toque y se abren en Claude')}
  ${grupos().map(([p, t, l]) => `<section class="seccion ${p ? 'p-' + p : ''}" data-clave="ch-${p || 'route'}" style="gap:2px"><h2>${t}</h2><ul class="ch-l">${l.map(fila).join('')}</ul></section>`).join('')}
  <button class="btn btn-acc" data-a="ch-nuevo">${ic('mas', 17)}Añadir un chat</button>
  <button class="fila-b" data-a="bj-como">${ic('bandeja')}<span class="col grow g2"><b class="f15">Que tus chats manden cosas aquí</b><span class="nota">Tareas, fechas, lecturas y novedades, sin copiar nada</span></span>${ic('sigue', 16)}</button>
  ${cerradosHtml(D.ramasCerradas().filter((r) => r.parte === 'raices'), 'Quitados')}
  <p class="pista">Route no puede leer lo que hablas en Claude. Estos enlaces se guardan en tu hoja privada, no en la web.</p>`;

// ---------- añadir uno ----------
let s = null; // {n: nombre, u: enlace, parte}
const nuevo = () => `<form data-f="ch-nuevo" class="col p-${s.parte}" style="gap:14px"><h2 class="t2">Añadir un chat</h2>
  <input class="campo" id="chn-n" data-e="chn" data-k="n" value="${esc(s.n)}" placeholder="Cómo lo llamas" aria-label="Cómo lo llamas" autocomplete="off" autofocus>
  ${segmentos('chn-parte', [['raices', NOMBRE.raices, 'pensar, leer, aprender'], ['hojas', NOMBRE.hojas, 'tareas, fechas y foco']], s.parte, { etiqueta: 'Dónde va' })}
  <input class="campo" id="chn-u" data-e="chn" data-k="u" value="${esc(s.u)}" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="https://claude.ai/chat/…" aria-label="Su enlace">
  <p class="pista">Abre ese chat en claude.ai, desde el navegador, y copia la dirección de arriba. Si ahora no la tienes a mano, déjalo en blanco.</p>
  <button class="btn btn-acc" type="submit">Añadir</button></form>`;
acciones['ch-nuevo'] = () => { s = { n: '', u: '', parte: 'raices' }; hoja(nuevo(), { parte: 'raices' }); };
acciones['chn-parte'] = (el) => { s.parte = el.dataset.v; vibrar(6); rehoja(nuevo()); };
entradas.chn = (el) => { s[el.dataset.k] = el.value; };
/** Nada más añadirlo se enseña la otra mitad: el mensaje que le explica cómo mandar cosas aquí. */
envios['ch-nuevo'] = () => {
  const n = s.n.trim(), u = enlaceClaude(s.u); if (!n) { document.getElementById('chn-n').focus(); return; }
  if (s.u.trim() && !u) { aviso(/claude\.ai\/share/i.test(s.u) ? 'Ese enlace es una copia pública. Necesito el que empieza por claude.ai/chat/.' : 'Eso no parece un chat de claude.ai.', { ms: 5000 }); return; }
  const id = D.crearChat({ nombre: mayus(n), parte: s.parte, chat: u }); vibrar(12); Hoja.traerBandeja(true); comoBandeja(D.rama(id)); aviso(D.nombreRama(id) + ', añadido.');
};
