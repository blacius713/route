// Enlaces a tus chats de Claude: el de los entrenos y el de cada frente. Los pegas una vez y se quedan guardados.
import { acciones, envios } from '../nucleo/pintar.js';
import { esc } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, cerrarHoja, aviso, copiar } from '../nucleo/ui.js';
import * as D from '../datos.js';
import { enTexto } from '../logica/entreno.js';

/** Solo se aceptan chats y proyectos de claude.ai: así un enlace pegado sin querer no acaba en un botón. */
export function enlaceClaude(txt) { const m = String(txt || '').match(/https:\/\/(?:www\.)?claude\.ai\/(?:chat|project)\/[^\s"'<>]*/i); return m ? m[0] : ''; }
const PROYECTO = '<p class="nota">Entra en claude.ai desde el navegador, abre el proyecto y copia la dirección de arriba, la que empieza por <b>claude.ai/project/</b>.</p>';
const COMO = '<p class="nota">Entra en claude.ai desde el navegador, abre ese chat y copia la dirección de arriba, la que empieza por <b>claude.ai/chat/</b>. No uses «Compartir»: eso crea una copia pública, no tu chat.</p>';

let alGuardar = null;
export function pedirEnlace({ titulo, valor = '', parte = 'tronco', proyecto = false, guardar }) {
  alGuardar = guardar;
  hoja(`<form data-f="enlace" class="col" style="gap:14px"><h2 class="t2">${esc(titulo)}</h2>${proyecto ? PROYECTO : COMO}<input class="campo" id="enl" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://claude.ai/${proyecto ? 'project' : 'chat'}/…" value="${esc(valor)}" aria-label="Enlace" autofocus>
    <button class="btn btn-acc" type="submit">Guardar</button>${valor ? `<button type="button" class="btn-llano centro" data-a="enlace-quitar">Quitar el enlace</button>` : ''}</form>`, { parte });
}
envios.enlace = async () => { const v = document.getElementById('enl').value, u = enlaceClaude(v); if (!u) { aviso(/claude\.ai\/share/i.test(v) ? 'Ese enlace es una copia pública. Necesito el que empieza por claude.ai/chat/.' : 'Eso no parece un chat de claude.ai.', { ms: 5000 }); return; } const f = alGuardar; await cerrarHoja(); f(u); aviso('Enlace guardado.', { boton: 'Abrir', alPulsar: () => window.open(u, '_blank', 'noopener') }); };
acciones['enlace-quitar'] = async () => { const f = alGuardar; await cerrarHoja(); f(''); aviso('Enlace quitado.'); };

export const ponerChatEntreno = () => pedirEnlace({ titulo: 'El chat de tus entrenos', valor: D.ajustes().chatEntreno, guardar: (u) => D.ajustar('chatEntreno', u) });
acciones['chat-entreno'] = ponerChatEntreno;

/** Botón redondo del chat: abre si ya hay enlace; si no, lo pide. */
export const botonChat = () => { const u = D.ajustes().chatEntreno; return u ? `<a class="btn-ic" href="${esc(u)}" target="_blank" rel="noopener" aria-label="Abrir el chat de los entrenos">${ic('chat')}</a>` : `<button class="btn-ic" data-a="chat-entreno" aria-label="Poner el chat de los entrenos">${ic('chat')}</button>`; };

/** Lo mismo, como acceso grande en Cuerpo. */
export const accesoChat = () => { const u = D.ajustes().chatEntreno, t = `${ic('chat', 22)}<span>Chat de entrenos</span>`; return u ? `<a class="acceso" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : `<button class="acceso" data-a="chat-entreno">${t}<small class="pista">Pegar el enlace</small></button>`; };

/** Copia el entreno en texto y abre el chat: allí solo hay que pegar. */
acciones['copiar-entreno'] = async (el) => {
  const w = el.dataset.id ? D.sesion(el.dataset.id) : D.actual(); if (!w) return; const u = D.ajustes().chatEntreno, bien = await copiar(enTexto(w));
  if (!bien) { aviso('El móvil no me ha dejado copiar.'); return; } if (u) { aviso('Copiado. Pégalo en el chat.'); window.open(u, '_blank', 'noopener'); } else aviso('Entreno copiado.', { boton: 'Poner el chat', alPulsar: ponerChatEntreno });
};
