// Se ejecuta antes de publicar: node herramientas/sellar.mjs
// Apunta en sw.js qué archivos forman la app y una versión que cambia cuando cambia cualquiera de ellos, y en index.html la precarga de los módulos.
// Así nadie tiene que acordarse de subir la versión de la caché a mano.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const andar = (d) => readdirSync(join(RAIZ, d)).flatMap((n) => { const p = join(d, n); return statSync(join(RAIZ, p)).isDirectory() ? andar(p) : [relative(RAIZ, join(RAIZ, p)).split(sep).join('/')]; });
const lee = (f) => readFileSync(join(RAIZ, f), 'utf8').replace(/\r\n/g, '\n');
const DEJA = new Set(['js/demo.js']); // la demostración no hace falta sin conexión
const APARTE = new Set(['js/guardia.js', 'js/arranque.js', ...['obrero', 'pintores', 'pintor', 'follaje', 'botanica', 'piezas', 'materia', 'taller'].map((n) => `js/dibujo/${n}.js`)]); // los dos primeros ya los carga la página, y los otros el hilo que pinta

/** Lo que debería haber en los dos archivos. */
export function sello() {
  const mod = andar('js').filter((f) => !DEJA.has(f)).sort(), otros = [...andar('estilos'), ...andar('atajos'), 'manifest.webmanifest', 'privacidad.html', ...readdirSync(RAIZ).filter((f) => /\.png$/.test(f))].sort();
  const pre = mod.filter((f) => !APARTE.has(f)).map((f) => `<link rel="modulepreload" href="${f}">`).join('\n');
  const index = lee('index.html').replace(/<!-- precarga -->[\s\S]*?<!-- fin de la precarga -->/, `<!-- precarga -->\n${pre}\n<!-- fin de la precarga -->`);
  const h = createHash('sha256').update(index); for (const f of [...mod, ...otros]) h.update(f).update(/\.(png|webp)$/.test(f) ? readFileSync(join(RAIZ, f)) : lee(f)); const base = lee('sw.js').replace(/const V = '[^']*';/, "const V = '';").replace(/const ARCHIVOS = \[[\s\S]*?\];/, 'const ARCHIVOS = [];'); h.update(base);
  const sw = base.replace("const V = '';", `const V = 'route-v5-${h.digest('hex').slice(0, 10)}';`).replace('const ARCHIVOS = [];', 'const ARCHIVOS = [\n' + ['./', ...mod, ...otros].map((f) => `  '${f}',`).join('\n') + '\n];');
  return { 'index.html': index, 'sw.js': sw };
}
export const alDia = () => Object.entries(sello()).filter(([f, t]) => lee(f) !== t).map(([f]) => f);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const l = alDia(), s = sello(); for (const f of l) writeFileSync(join(RAIZ, f), s[f]); console.log(l.length ? 'Sellado: ' + l.join(', ') + ' · ' + s['sw.js'].match(/route-v5-\w+/)[0] : 'Ya estaba al día.'); }
