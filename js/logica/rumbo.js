// Rumbo: lo que esperas, lo que puede frenarte y qué harás si pasa. Y la charla de la semana con Claude, que parte de ahí.
// El orden importa: primero lo que quieres, luego el obstáculo y, atado a él, un «si pasa esto, haré esto». Es el contraste mental
// con planes, que ayuda a cumplir más que solo desear o solo preocuparse: https://pmc.ncbi.nlm.nih.gov/articles/PMC8149892
import { clave, sumarDias, lunesDe, diasEntre, aMs, fechaCorta, haceTxt, plano, plural, entre, suma } from '../nucleo/util.js';
import { NOMBRE } from '../nucleo/config.js';
import { PRACTICAS } from './practicas.js';

/** Con más de tres expectativas a la vez cuesta que alguna avance. Es un consejo, no un tope. */
export const BASTAN = 3;
export const COMO = { bien: 'avanza', atasco: 'se ha atascado' };
export const FRENOS = { demasiado: 'Era demasiado', cruzo: 'Se cruzó algo' };

export const abiertas = (l) => l.filter((r) => !r.cerrada).sort((a, b) => (a.creada || 0) - (b.creada || 0));
export const cerradas = (l) => l.filter((r) => r.cerrada).sort((a, b) => b.cerrada - a.cerrada);
/** ¿Toca preguntar cómo va? Una vez por semana; la primera, a los siete días. */
export const tocaMirar = (r, hoy = clave()) => !r.cerrada && diasEntre(clave(r.vaEn || r.creada), hoy) >= 7;
/** Cómo va, si se dijo hace poco. */
export const vaAhora = (r, hoy = clave()) => (r.va && r.vaEn && diasEntre(clave(r.vaEn), hoy) < 7 ? r.va : '');

// ---------- el objetivo de práctica ----------
/** Días de esta semana, de lunes a domingo, con algún rato de calma. Cuenta lo que haces, nunca cómo te sientes. */
export function vaPractica(obj, medita = [], hoy = clave()) {
  if (!obj || !obj.dias) return null; const lunes = lunesDe(hoy), con = new Set(medita.filter(([, d]) => d && (d.items || []).length).map(([k]) => k)), dias = [0, 1, 2, 3, 4, 5, 6].map((i) => { const k = sumarDias(lunes, i); return { k, si: k <= hoy && con.has(k), hoy: k === hoy }; });
  const hechos = dias.filter((d) => d.si).length; return { hechos, de: obj.dias, dias, hoy: con.has(hoy), cumplido: hechos >= obj.dias };
}
export const practicaTxt = (o) => `${PRACTICAS[o.tipo].nombre}, ${o.min} min, ${plural(o.dias, 'día', 'días')} por semana${o.cuando ? ', ' + o.cuando : ''}`;

// ---------- lo previsto y lo hecho ----------
/** Los siete días que acaban hoy. Solo compara lo que tú habías puesto: sin previsión no hay desvío. */
export function previsto({ eventos = [], foco = [], medita = [], tareas = [], practica = null, lectura = null }, hoy = clave(), ahora = Date.now()) {
  const ini = sumarDias(hoy, -6), en = (k) => k >= ini && k <= hoy, out = [], pon = (txt, hecho, de) => { if (de) out.push({ txt, hecho, de }); };
  const mios = eventos.filter((e) => e.origen === 'route' && en(e.dia) && (e.hecho || e.fin <= ahora)), ent = mios.filter((e) => e.tipo === 'entreno'), est = [...new Set(mios.filter((e) => e.tipo === 'estudio').map((e) => e.dia))];
  const conFoco = new Set(foco.filter(([, d]) => suma((d && d.items) || [], (x) => x.min) > 0).map(([k]) => k)), t = tareas.filter((x) => x.para && en(x.para) && (x.hecha || x.para < hoy));
  pon('Entrenos del calendario', ent.filter((e) => e.hecho).length, ent.length); pon('Días de estudio con foco', est.filter((k) => conFoco.has(k)).length, est.length); pon('Tareas con fecha', t.filter((x) => x.hecha).length, t.length);
  if (practica) pon('Días de práctica', Math.min(practica.dias, medita.filter(([k, d]) => en(k) && d && (d.items || []).length).length), practica.dias);
  if (lectura && lectura.obj) { const { que, n } = lectura.obj, l = lectura.items.filter((x) => en(clave(x.ini))); pon({ dias: 'Días de lectura', min: 'Minutos de lectura', pag: 'Páginas leídas' }[que], Math.min(n, que === 'dias' ? new Set(l.map((x) => clave(x.ini))).size : suma(l, (x) => x[que])), n); }
  return out;
}

// ---------- la charla de la semana ----------
/** Días que conviene dejar entre charla y charla: lo que ronda entre medias se escribe en Mente. */
export const CADA = 5;
export const prontoTxt = (en, hoy = clave()) => { const d = en ? diasEntre(clave(en), hoy) : Infinity; return d < CADA ? (d === 0 ? 'Ya la has tenido hoy.' : d === 1 ? 'La última fue ayer.' : `La última fue hace ${d} días.`) : ''; };
/** Si una duda ya ha ido dos veces a la charla, otra respuesta no suele ser lo que le falta. */
export const muyHablada = (d) => (d.charlas || 0) >= 2;

const dia = (k) => fechaCorta(aMs(k));
export function mensajeCharla({ rumbo = [], lineas = [], practica = null, dudas = [], nota = '' }, hoy = clave()) {
  const uno = (r, i) => [`${i + 1}. ${r.t}${r.para ? ` (para el ${dia(r.para)})` : ''}`, r.nota && 'Lo notaré en: ' + r.nota, r.freno && 'Me puede frenar: ' + r.freno, r.plan && 'Si pasa, haré esto: ' + r.plan, 'Esta semana: ' + (vaAhora(r, hoy) ? COMO[r.va] + (r.va === 'atasco' && FRENOS[r.porque] ? ` (${FRENOS[r.porque].toLowerCase()})` : '') : 'sin mirar aún')].filter(Boolean).join('\n   ');
  const una = (d) => `- «${d.texto}» (${[haceTxt(d.creada), d.charlas ? `ya la he traído ${plural(d.charlas, 'vez', 'veces')}` : ''].filter(Boolean).join('; ')})${((d.notas || {}).cierre || '').trim() ? '\n  La última vez quedó así: ' + d.notas.cierre.trim() : ''}`;
  return [`Mi semana, del ${dia(sumarDias(hoy, -6))} al ${dia(hoy)}. Te lo pasa Route.`,
    rumbo.length ? 'Lo que espero:\n' + rumbo.map(uno).join('\n') : '',
    lineas.length || practica ? 'Lo previsto y lo hecho en siete días:\n' + [...lineas.map((l) => `- ${l.txt}: ${l.hecho} de ${l.de}`), ...(practica ? ['- Mi objetivo de práctica: ' + practicaTxt(practica)] : [])].join('\n') : '',
    dudas.length ? 'Lo que me preocupa y quiero ver hoy:\n' + dudas.map(una).join('\n') : '', nota.trim() ? 'Además: ' + nota.trim() : '',
    'Empezamos cuando quieras, en el orden de tus instrucciones.'].filter(Boolean).join('\n\n');
}

/** Se pega una vez, en las instrucciones de un proyecto de Claude aparte. Aquí están el método y los frenos a sus fallos conocidos. */
export function instruccionesCharla(idHoja, columnas, pestana) {
  return `Una vez a la semana repaso contigo hacia dónde voy, lo que me preocupa y lo que se me ha desviado. Quiero salir con algo concreto en un cuarto de hora. No eres mi terapeuta: me ayudas a pensar con orden.

CÓMO VAMOS
1. Lee el resumen que te pego desde Route y dime en dos o tres frases qué ves. Si lo que espero y lo que hago no encajan, dilo claro y sin reñirme.
2. Elegimos una sola expectativa para esta semana. Por orden: qué quiero, qué me puede frenar y un plan con esta forma: «si pasa esto, haré esto».
3. Cada preocupación, una vuelta. Si depende de mí, el siguiente paso. Si es una suposición, qué dato la comprobaría y cuándo lo sabré. Si no depende de mí, qué hago mientras tanto.
4. Lo que se ha desviado es información. Era demasiado: lo hacemos más pequeño. Se cruzó algo: le ponemos un plan. Ya no me importa: lo quitamos.
5. Un objetivo de práctica: cuál, cuántos minutos, cuántos días y pegado a qué momento del día. Que hable de lo que hago, nunca de cómo tengo que sentirme. Puedes elegir entre estas: ${Object.values(PRACTICAS).map((p) => p.nombre.toLowerCase()).join(', ')}.
6. Cierra con una decisión, un plan y una práctica. Nada más.

REGLAS
- Como mucho tres preguntas, de una en una. Mejor «qué, cómo y cuándo» que «por qué me pasa esto», que suele dar vueltas.
- Separa lo comprobado, lo que supongo y tu opinión. Si me equivoco, dímelo. Si insisto sin dar datos nuevos, no cambies de idea para agradarme.
- Si te pido que me tranquilices otra vez sobre algo que ya vimos, no lo repitas: recuérdame qué decidí y qué dato nuevo haría falta para reabrirlo.
- Si hay otra persona en medio, solo tienes mi versión. Recuérdamelo y ayúdame a hablar con ella, no a llevar la razón.
- No me diagnostiques.
- Si llevo más de dos semanas mal, o me afecta al sueño, a la comida, a las ganas o a los estudios, dime que lo hable con un profesional. Si hablo de hacerme daño, deja todo lo demás y dame el 024 y el 112.
- Pregúntame una vez con quién de mi entorno puedo hablar de esto.

CUANDO TE DIGA «MANDA ESTO A ROUTE»
Escribe en mi hoja de Google «Route Salud»${idHoja ? ' (' + idHoja + ')' : ''}, pestaña «${pestana}», con el conector de Google Sheets. Una fila por cosa, al final y sin tocar lo que ya haya. Columnas, en este orden:
${columnas.join(' | ')}
- fecha: la de hoy, AAAA-MM-DD.
- origen: ${NOMBRE.raices}
- tipo y texto, según lo que sea:
  - rumbo: «lo que espero / qué me puede frenar / qué haré si pasa». Si ya estaba en el resumen, con las mismas palabras al principio.
  - practica: «nombre / minutos / días / momento», por ejemplo «Respiración lenta / 5 min / 4 días / antes de dormir».
  - tarea: el siguiente paso, corto y que se entienda solo.
  - duda: algo que quiero seguir pensando.
  - lectura: algo que merezca la pena leer, «título / autor».
- para: AAAA-MM-DD si tiene fecha; si no, vacío.
- hora y enlace: casi siempre vacíos.
Si la pestaña no existe, créala con esa cabecera. No inventes fechas. Enséñame las filas antes de escribirlas y, al acabar, dime cuántas has añadido.`;
}

// ---------- lo que vuelve de la charla ----------
const trozos = (t) => String(t || '').split(/\s*[|·]\s*|\s+\/\s+/).map((x) => x.trim()).filter(Boolean);
export function leerRumbo(texto) { const [t = '', freno = '', plan = ''] = trozos(texto); return { t, ...(freno ? { freno } : {}), ...(plan ? { plan: plan.replace(/^(si pasa(, har[eé] esto)?|entonces)\s*[:,]\s*/i, '') } : {}) }; }
const COMO_SE_LLAMAN = [['suspiro', /suspir/], ['lenta', /lent|despacio/], ['cuerpo', /cuerpo|corporal/], ['rio', /\brio\b|hojas/], ['silencio', /silencio/], ['atencion', /./]];
export function leerPractica(texto) {
  const p = plano(texto), [tipo] = COMO_SE_LLAMAN.find(([, r]) => r.test(plano(trozos(texto)[0]))) || ['atencion'], pide = +(p.match(/(\d+)\s*min/) || [])[1] || 5, dias = entre(+(p.match(/(\d+)\s*(?:dias?|veces|noches)/) || [])[1] || 3, 1, 7);
  const cuando = trozos(texto).slice(1).filter((x) => !/^\d+\s*(min|d[ií]as?|veces|noches)/i.test(x)).join(', '); return { tipo, min: PRACTICAS[tipo].minutos.reduce((a, b) => (Math.abs(b - pide) < Math.abs(a - pide) ? b : a)), dias, cuando };
}
