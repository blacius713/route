// Lo que se publica está completo y al día.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { alDia } from '../../herramientas/sellar.mjs';
import { NOMBRE } from '../../js/nucleo/config.js';
const lee = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('sello: la versión de la caché corresponde a los archivos', () => assert.deepEqual(alDia(), [], 'Falta ejecutar: node herramientas/sellar.mjs'));
test('sello: todo lo que se guarda existe, y los estilos están enlazados', () => {
  const sw = lee('sw.js'), l = [...sw.matchAll(/^ {2}'([^']+)',$/gm)].map((m) => m[1]); assert.ok(l.length > 60, String(l.length)); for (const f of l) if (f !== './') assert.ok(existsSync(new URL('../../' + f, import.meta.url)), f); assert.ok(!l.includes('js/demo.js'));
  const h = lee('index.html'); for (const f of readdirSync(new URL('../../estilos', import.meta.url)).filter((x) => x.endsWith('.css'))) assert.ok(h.includes(`href="estilos/${f}"`), f);
});
const modulos = (d) => readdirSync(new URL('../../' + d, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? modulos(d + '/' + e.name) : e.name.endsWith('.js') ? [d + '/' + e.name] : []));
test('nombres: ninguna pantalla enseña las partes con su nombre de dentro', () => {
  const malas = []; for (const f of [...modulos('js'), 'index.html', 'privacidad.html', 'manifest.webmanifest']) {
    const t = lee(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/ .*$/gm, '').replace(/Hojas en el río/g, ''); for (const m of t.matchAll(/(?<![\w-])(Hojas|Tronco|Raíces)(?!\w)/g)) malas.push(f + ': ' + t.slice(Math.max(0, m.index - 30), m.index + 20));
  }
  assert.deepEqual(malas, []); assert.ok(lee('privacidad.html').includes(`en ${NOMBRE.raices}.`), 'la página de privacidad también la nombra');
});
test('planta: lo que pinta en el otro hilo no toca la página ni depende de la app', () => {
  const visto = new Set(), sigue = (f) => { if (visto.has(f)) return; visto.add(f); for (const m of lee(f).matchAll(/from '\.\/([\w-]+\.js)'/g)) sigue('js/dibujo/' + m[1]); }; sigue('js/dibujo/obrero.js'); assert.ok(visto.size >= 5, [...visto].join());
  for (const f of visto) { const t = lee(f); assert.ok(!/from '\.\.\//.test(t), f + ' trae algo de fuera de dibujo'); assert.ok(!/\b(window|localStorage|getComputedStyle|matchMedia)\b/.test(t), f); assert.equal((t.match(/\bdocument\./g) || []).length, f.endsWith('follaje.js') ? 1 : 0, f); }
});
test('manifiesto: la app instalada tiene que seguir siendo la misma', () => {
  const m = JSON.parse(lee('manifest.webmanifest')); assert.equal(m.start_url, './'); assert.equal(m.scope, './'); assert.equal(m.id, undefined, 'con un id, Chrome la tomaría por otra app');
  for (const i of [...m.icons, ...m.shortcuts.flatMap((s) => s.icons)]) assert.ok(existsSync(new URL('../../' + i.src, import.meta.url)), i.src);
});
