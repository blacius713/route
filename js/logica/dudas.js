// Dudas y preocupaciones: primero se sueltan en el papel y luego se decide qué hacer con cada una.
import { clave, sumarDias, plano } from '../nucleo/util.js';

export const VIAS = {
  desmontar: { nombre: 'Desmontarla', icono: 'capas', para: 'Cuando sospechas que tu cabeza exagera', hecho: 'Desmontada' },
  profundizar: { nombre: 'Profundizar', icono: 'ojo', para: 'Cuando importa y quieres entenderla', hecho: 'Explorada' },
  resolver: { nombre: 'Resolverla', icono: 'rayo', para: 'Cuando puedes hacer algo', hecho: 'Con plan' },
  soltar: { nombre: 'Soltarla', icono: 'soltar', para: 'Cuando no depende de ti o ya no pesa', hecho: 'Soltada' },
};

/** Pasos de cada camino. Todos se pueden saltar. */
export const PASOS = {
  desmontar: [
    { k: 'temor', p: '¿Qué es exactamente lo que temes que pase, o lo que das por hecho?', ej: 'Escríbelo como una frase que se pueda comprobar' },
    { k: 'comprobado', p: '¿Qué tienes comprobado?', ej: 'Solo hechos: lo que vería cualquiera desde fuera' },
    { k: 'supuesto', p: '¿Qué estás suponiendo?', ej: 'Lo que rellenas tú: intenciones, futuros, «seguro que…»' },
    { k: 'contra', p: '¿Cuál es la mejor defensa de lo contrario?', ej: 'Como si tuvieras que ganar el debate del otro lado' },
    { k: 'prob', p: 'Siendo realista, ¿qué probabilidad le das?', tipo: 'prob' },
    { k: 'cierre', p: 'Entonces, en una frase, ¿cómo queda?', ej: 'La versión que te crees de verdad, no la bonita' },
  ],
  profundizar: [
    { k: 'importa', p: '¿Por qué te importa esto?', ej: 'Qué valor tuyo está tocando' },
    { k: 'desde', p: '¿Cuándo aparece y qué lo despierta?', ej: 'Momentos, personas, sitios' },
    { k: 'debajo', p: 'Si rascas un poco, ¿qué hay debajo?', ej: 'La primera respuesta suele ser la educada; busca la segunda' },
    { k: 'amigo', p: 'Si te lo contara un amigo, ¿qué le dirías?', ej: 'Con sus mismas palabras' },
    { k: 'saber', p: '¿Qué necesitarías saber o vivir para verlo claro?', ej: 'Un dato, una conversación, una prueba pequeña' },
    { k: 'cierre', p: '¿Qué te llevas de haberlo escrito?', ej: 'Una frase basta' },
  ],
  resolver: [
    { k: 'depende', p: '¿Qué parte depende de ti?', ej: 'Aunque sea pequeña' },
    { k: 'accion', p: '¿Cuál es el siguiente paso, el más pequeño que cuente?', ej: 'Algo que se pueda tachar: «escribir a…», «mirar…»' },
    { k: 'cuando', p: '¿En qué momento lo harás?', tipo: 'cuando' },
  ],
};

export const estadoDe = (d) => d.estado || 'nueva';
export const porDecidir = (l) => l.filter((d) => estadoDe(d) === 'nueva').sort((a, b) => b.creada - a.creada);
/** Lo que toca mirar hoy: aparcadas cuyo día ha llegado y predicciones que ya se pueden comprobar. */
export const paraRevisar = (l, hoy = clave()) => l.filter((d) => d.revisar && d.revisar <= hoy && (estadoDe(d) === 'aparcada' || (d.via === 'desmontar' && !d.paso))).sort((a, b) => (a.revisar < b.revisar ? -1 : 1));
export const tratadas = (l) => l.filter((d) => ['tratada', 'soltada'].includes(estadoDe(d))).sort((a, b) => (b.tratada || b.creada) - (a.tratada || a.creada));

/** De las que tenías por peligrosas y ya has comprobado, cuántas pasaron. Con menos de 3 no se dice nada. */
export function balance(l) {
  const c = l.filter((d) => d.paso); if (c.length < 3) return null; const no = c.filter((d) => d.paso === 'no').length;
  return { n: c.length, no, parte: c.filter((d) => d.paso === 'parte').length, si: c.filter((d) => d.paso === 'si').length, prob: Math.round(c.filter((d) => d.prob != null).reduce((s, d, i, a) => s + d.prob / a.length, 0)) || null };
}
export const APARCAR = (hoy = clave()) => [['Esta noche', hoy], ['Mañana', sumarDias(hoy, 1)], ['En una semana', sumarDias(hoy, 7)], ['En un mes', sumarDias(hoy, 30)]];

/** Si el texto habla de hacerse daño, la app enseña antes que nada a quién llamar. No se envía a ningún sitio. */
export const urgente = (t) => /\b(suicid\w*|matarme|quitarme la vida|acabar con (?:mi vida|todo)|no quiero (?:seguir )?(?:viv\w+(?! (?:en|con|aqui|alli|alla|lejos|cerca|sol[oa]|de|fuera|donde|asi)\b)|estar viv[oa]\b)|quiero (?:morir\w*|desaparecer)|hacerme dano|autolesion\w*|cortarme)\b/.test(plano(t));

/** Texto para seguir la duda en Claude. Solo se usa si pulsas el botón. */
export function paraClaude(d) {
  const n = { ...(d.notas || {}), ...(d.prob == null ? {} : { prob: String(d.prob) }) }, via = PASOS[d.via] || PASOS.profundizar;
  const esc = via.filter((s) => n[s.k]).map((s) => s.p + '\n' + (Array.isArray(n[s.k]) ? n[s.k].join(', ') : n[s.k]) + (s.tipo === 'prob' ? ' %' : ''));
  return `Tengo esta duda y quiero pensarla contigo:\n«${d.texto}»\n${esc.length ? '\nLo que ya he escrito:\n' + esc.join('\n\n') + '\n' : ''}
Ayúdame a verla con más claridad. Separa lo comprobado, lo supuesto y tu opinión; dime la mejor defensa de la postura contraria a la mía y qué dato me haría cambiar de idea. Hazme como mucho tres preguntas antes de opinar. Si ves que lo que necesito es hablar con una persona o un profesional, dímelo claro.`;
}
