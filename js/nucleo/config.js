// Constantes de la app. Aquí no va nada personal ni secreto: el repositorio es público.
export const VERSION = '5.1';
export const API_URL = 'https://script.google.com/macros/s/AKfycbx_wCSwPkfDLgSOHX6g3E_hBBZWxgHB85_qYars_McrN5TNqSIdCopnfEpfKOwZmMcXcA/exec';
export const CLAUDE_NUEVO = 'https://claude.ai/new?q=';

export const TIPOS = { push: 'Push', pull: 'Pull', pierna: 'Pierna', torso: 'Torso', accesorios: 'Accesorios' };
export const PLANTILLAS = {
  push: ['Press banca', 'Press inclinado', 'Elevaciones laterales', 'Tríceps polea unilateral', 'Katana'],
  pull: ['Remo con barra', 'Jalón', 'Remo abierto', 'Dorsal unilateral', 'Aperturas inversas', 'Curl bíceps alterno'],
  pierna: ['Sentadilla', 'Hack squat', 'Curl femoral', 'Extensiones', 'Gemelo', 'Aductores'],
  torso: ['Press banca', 'Remo apoyado', 'Elevaciones laterales', 'Curl bíceps alterno', 'Tríceps polea unilateral'],
  accesorios: ['Elevaciones laterales', 'Aperturas inversas', 'Curl bíceps alterno', 'Tríceps polea unilateral'],
};

/** Ajustes por defecto. Los guardados en la hoja (settings/main) van por encima. */
export const AJUSTES = {
  estilo: 'noche', accent: '#FF6A1A', level: 1, neon: true, bg: true, font: 0, rest: 150,
  batido: true, batidoHora: '16:00', peso: true, pesoDias: [5, 6], pesoModo: 'fin', pesoHora: '18:00',
  colores: 'partes', chatEntreno: '', chatRaices: '', chatRoute: '', fitbitRenovar: '', copiaGoogle: true, pitidoDescanso: false, pantallaDescanso: true,
};
export const FOCO = { trabajo: 25, corto: 5, largo: 15, ciclos: 4, auto: false, sonido: '', volumen: 0.5, campana: true, pantalla: true, bloqueo: 'suave', apps: ['musica', 'claude', 'telefono'], llave: null, salidas: [], nativo: false, sinMovil: false, sinIdeas: [], libres: [] };
export const MEDITA = { voz: true, campanas: true, vibrar: true };
/** De qué avisa Route. De serie, solo de lo que tú has puesto a una hora y del final del foco. */
export const AVISOS = { agenda: true, tareas: true, foco: true, manana: false, mananaHora: '08:30', entreno: false, practica: false, practicaHora: '22:30', lectura: false, lecturaHora: '21:30', batido: false, cierre: false, cierreHora: '22:00' };

/** La primera es la de serie: una sola familia para todo, ancha en los títulos y estrecha en los números. */
export const FUENTES = [
  ['Mona Sans', "'Mona Sans',system-ui,sans-serif", 'Mona+Sans:wdth,wght@75..125,200..900'],
  ['Bricolage Grotesque', "'Bricolage Grotesque',system-ui,sans-serif", 'Bricolage+Grotesque:opsz,wght@12..96,700'],
  ['Sora', 'Sora,system-ui,sans-serif', 'Sora:wght@700'],
  ['Unbounded', 'Unbounded,system-ui,sans-serif', 'Unbounded:wght@600'],
  ['Familjen Grotesk', "'Familjen Grotesk',system-ui,sans-serif", 'Familjen+Grotesk:wght@700'],
  ['Geist', 'Geist,system-ui,sans-serif', 'Geist:wght@700'],
  ['Space Grotesk', "'Space Grotesk',system-ui,sans-serif", 'Space+Grotesk:wght@500..700'],
];
export const PALETA = [['Naranja', '#FF6A1A'], ['Ámbar', '#FFB020'], ['Rojo', '#FF3B3B'], ['Rosa', '#FF2E88'], ['Violeta', '#A855F7'], ['Azul', '#3B82F6'], ['Cian', '#22D3EE'], ['Lima', '#B6FF3B'], ['Blanco hielo', '#E8F1FF']];
/** Cómo se llama en pantalla cada parte. Por dentro siguen siendo hojas, tronco y raices (rutas, clases, archivos y claves guardadas), que es lo que son en el dibujo. */
export const NOMBRE = { hojas: 'Avance', tronco: 'Cuerpo', raices: 'Mente' };
/** Los estilos: la misma app en otro material. De aquí salen el color de cada parte (para pintarla y para la pantalla) y el fondo con el que se comprueba que todo se lea. */
export const ESTILOS = {
  noche: { nombre: 'Noche', de: 'Viva y a oscuras. Lo que haces la enciende por dentro.', fondo: '#080A09', partes: { hojas: '#9ED85F', tronco: '#FF7A2E', raices: '#9B8CFF', cielo: '#8FB8FF' } },
  dia: { nombre: 'Día', de: 'Un grabado botánico en papel. Lo que haces le da color.', fondo: '#F0F1EC', claro: true, partes: { hojas: '#5E9C3C', tronco: '#D4571E', raices: '#6E5BD6', cielo: '#2F6FB8' } },
  acero: { nombre: 'Acero', de: 'Fundida en metal. Lo que haces la va tiñendo.', fondo: '#171E25', partes: { hojas: '#55A548', tronco: '#E0662A', raices: '#7A6AE0', cielo: '#6FA8E8' } },
  neon: { nombre: 'Neón', de: 'Como era antes: negro, neón y resplandor.', fondo: '#0A0A0A', partes: { hojas: '#3DD68C', tronco: '#FF6A1A', raices: '#9B8CFF', cielo: '#5AB8FF' } },
};

/** Tipos de cosa del calendario. Colores comprobados para daltonismo sobre fondo oscuro; siempre van con su nombre. */
export const TIPOS_AGENDA = {
  estudio: { nombre: 'Estudio', color: '#4FB573' },
  examen: { nombre: 'Examen', color: '#E0457B' },
  reunion: { nombre: 'Reunión', color: '#3E9BE0' },
  entreno: { nombre: 'Entreno', color: '#E8641C' },
  otro: { nombre: 'Otro', color: '#8C7BEA' },
};
/** Media hora después de acabar: lo que hace falta de pulso para ver cómo baja. */
export const ESPERA_PULSO = 30;
