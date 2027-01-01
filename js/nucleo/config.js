// Constantes de la app. Aquí no va nada personal ni secreto: el repositorio es público.
export const VERSION = '5.0';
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
  accent: '#FF6A1A', level: 1, neon: true, bg: true, font: 0, rest: 150,
  batido: true, batidoHora: '16:00', peso: true, pesoDias: [5, 6], pesoModo: 'fin', pesoHora: '18:00',
  colores: 'partes', chatEntreno: '', chatRaices: '', fitbitRenovar: '', copiaGoogle: true, pitidoDescanso: false, pantallaDescanso: true,
};
export const FOCO = { trabajo: 25, corto: 5, largo: 15, ciclos: 4, auto: false, sonido: '', volumen: 0.5, campana: true, pantalla: true, bloqueo: 'suave', apps: ['musica', 'claude', 'telefono'], llave: null, salidas: [], nativo: false, sinMovil: false, sinIdeas: [], libres: [] };
export const MEDITA = { voz: true, campanas: true, vibrar: true };

export const FUENTES = [
  ['Space Grotesk', "'Space Grotesk',system-ui,sans-serif", 'Space+Grotesk:wght@500..700'],
  ['Bricolage Grotesque', "'Bricolage Grotesque',system-ui,sans-serif", 'Bricolage+Grotesque:opsz,wght@12..96,700'],
  ['Sora', 'Sora,system-ui,sans-serif', 'Sora:wght@700'],
  ['Unbounded', 'Unbounded,system-ui,sans-serif', 'Unbounded:wght@600'],
  ['Familjen Grotesk', "'Familjen Grotesk',system-ui,sans-serif", 'Familjen+Grotesk:wght@700'],
  ['Geist', 'Geist,system-ui,sans-serif', 'Geist:wght@700'],
];
export const PALETA = [['Naranja', '#FF6A1A'], ['Ámbar', '#FFB020'], ['Rojo', '#FF3B3B'], ['Rosa', '#FF2E88'], ['Violeta', '#A855F7'], ['Azul', '#3B82F6'], ['Cian', '#22D3EE'], ['Lima', '#B6FF3B'], ['Blanco hielo', '#E8F1FF']];
/** Cómo se llama en pantalla cada parte. Por dentro siguen siendo hojas, tronco y raices (rutas, clases, archivos y claves guardadas), que es lo que son en el dibujo. */
export const NOMBRE = { hojas: 'Avance', tronco: 'Cuerpo', raices: 'Mente' };
/** Color de cada parte de la planta. El tronco usa el color que tengas elegido. */
export const PARTES = { hojas: '#3DD68C', raices: '#9B8CFF', cielo: '#5AB8FF' };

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
