// Los enlaces a tus chats de Claude. Solo valen direcciones de claude.ai: así, algo pegado sin querer no acaba en un botón.
const busca = (txt, r) => { const m = String(txt || '').match(r); return m ? m[0].replace(/[.,;:)\]»]+$/, '') : ''; };
/** Un chat o un proyecto. */
export const enlaceClaude = (txt) => busca(txt, /https:\/\/(?:www\.)?claude\.ai\/(?:chat|project)\/[^\s"'<>]+/i);
/** Una conversación de Claude Code, que es donde se hacen los cambios de Route. También vale un chat normal. */
export const enlaceCodigo = (txt) => busca(txt, /https:\/\/(?:www\.)?claude\.ai\/(?:code|chat|project)\/[^\s"'<>]+/i);
