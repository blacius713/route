// Enlaces a tus chats de Claude: el de los entrenos y el de cada frente. Los pegas una vez y se quedan guardados.
import { acciones, envios } from '../nucleo/pintar.js';
import { esc } from '../nucleo/util.js';
import { ic } from '../nucleo/iconos.js';
import { hoja, cerrarHoja, aviso, copiar } from '../nucleo/ui.js';
import * as D from '../datos.js';
import { enTexto } from '../logica/entreno.js';
import { enlaceClaude, enlaceCodigo } from '../logica/chats.js';

/** Cómo se saca la dirección de cada cosa: un chat, un proyecto o una conversación de Claude Code. */
const COMO = {
  chat: 'Entra en claude.ai desde el navegador, abre ese chat y copia la dirección de arriba, la que empieza por <b>claude.ai/chat/</b>. No uses «Compartir»: eso crea una copia pública, no tu chat.',
  project: 'Entra en claude.ai desde el navegador, abre el proyecto y copia la dirección de arriba, la que empieza por <b>claude.ai/project/</b>.',
  code: 'Es la conversación de Claude Code donde se hace la app. Abre la lista en el navegador, entra en ella y copia la dirección de arriba, la que empieza por <b>claude.ai/code/</b>.',
};
const LISTA = `<a class="btn btn-peq" href="https://claude.ai/code" target="_blank" rel="noopener">${ic('enlace', 17)}Abrir la lista</a>`;

let alGuardar = null, cual = 'chat';
export function pedirEnlace({ titulo, valor = '', parte = 'tronco', tipo = 'chat', guardar }) {
  alGuardar = guardar; cual = tipo; const cod = tipo === 'code';
  hoja(`<form data-f="enlace" class="col" style="gap:14px"><h2 class="t2">${esc(titulo)}</h2><p class="nota">${COMO[tipo]}</p>${cod ? LISTA : ''}<input class="campo" id="enl" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://claude.ai/${tipo}/…" value="${esc(valor)}" aria-label="Enlace" ${cod ? '' : 'autofocus'}>
    <button class="btn btn-acc" type="submit">Guardar</button>${valor ? `<button type="button" class="btn-llano centro" data-a="enlace-quitar">Quitar el enlace</button>` : ''}${cod ? '<p class="pista">Ese chat trabaja en tu ordenador. Para que conteste tiene que estar encendido y con Claude abierto.</p>' : ''}</form>`, { parte });
}
envios.enlace = async () => { const v = document.getElementById('enl').value, u = (cual === 'code' ? enlaceCodigo : enlaceClaude)(v); if (!u) { aviso(/claude\.ai\/share/i.test(v) ? 'Ese enlace es una copia pública. Necesito el que empieza por claude.ai/chat/.' : cual === 'code' ? 'Necesito la dirección de esa conversación, la que empieza por claude.ai/code/.' : 'Eso no parece un chat de claude.ai.', { ms: 5000 }); return; } const f = alGuardar; await cerrarHoja(); f(u); aviso('Enlace guardado.', { boton: 'Abrir', alPulsar: () => window.open(u, '_blank', 'noopener') }); };
acciones['enlace-quitar'] = async () => { const f = alGuardar; await cerrarHoja(); f(''); aviso('Enlace quitado.'); };

export const ponerChatEntreno = () => pedirEnlace({ titulo: 'El chat de tus entrenos', valor: D.ajustes().chatEntreno, guardar: (u) => D.ajustar('chatEntreno', u) });
acciones['chat-entreno'] = ponerChatEntreno;
/** El chat donde se hace la app: para pedir cambios desde el móvil. */
acciones['chat-route'] = () => pedirEnlace({ titulo: 'El chat de los cambios', valor: D.ajustes().chatRoute, tipo: 'code', guardar: (u) => D.ajustar('chatRoute', u) });

/** Botón redondo del chat: abre si ya hay enlace; si no, lo pide. */
export const botonChat = () => { const u = D.ajustes().chatEntreno; return u ? `<a class="btn-ic" href="${esc(u)}" target="_blank" rel="noopener" aria-label="Abrir el chat de los entrenos">${ic('chat')}</a>` : `<button class="btn-ic" data-a="chat-entreno" aria-label="Poner el chat de los entrenos">${ic('chat')}</button>`; };

/** Lo mismo, como acceso grande en Cuerpo. */
export const accesoChat = () => { const u = D.ajustes().chatEntreno, t = `${ic('chat', 20)}<span>Chat</span>`; return u ? `<a class="acceso" href="${esc(u)}" target="_blank" rel="noopener" aria-label="Abrir el chat de los entrenos en Claude">${t}</a>` : `<button class="acceso" data-a="chat-entreno" aria-label="Poner el chat de los entrenos">${t}</button>`; };

/** Copia el entreno en texto y abre el chat: allí solo hay que pegar. */
acciones['copiar-entreno'] = async (el) => {
  const w = el.dataset.id ? D.sesion(el.dataset.id) : D.actual(); if (!w) return; const u = D.ajustes().chatEntreno, bien = await copiar(enTexto(w));
  if (!bien) { aviso('El móvil no me ha dejado copiar.'); return; } if (u) { aviso('Copiado. Pégalo en el chat.'); window.open(u, '_blank', 'noopener'); } else aviso('Entreno copiado.', { boton: 'Poner el chat', alPulsar: ponerChatEntreno });
};
