// La app y el servidor de Route en este ordenador, con una hoja en memoria por clave. Lo usan las pruebas de móvil.
//   node tests/servidor/local.mjs 8900 [carpeta con la versión anterior de la app]
// En el puerto indicado está la app; en el siguiente, la app que diga /_raiz (para probar la actualización de una a otra);
// y en el tercero, la app con lo que cambie /_parche (una versión nueva). Van aparte para que una prueba no estropee a otra.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nube, cargar, deBase } from './nube.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), PUERTO = +process.argv[2] || 8900, VIEJA = process.argv[3] || '';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const CODIGO = { 2: readFileSync(join(RAIZ, 'servidor/Code.gs'), 'utf8') }; const v1 = VIEJA && join(VIEJA, 'servidor/Code.gs'); if (v1 && existsSync(v1)) CODIGO[1] = readFileSync(v1, 'utf8');
const nubes = new Map(), sinRed = new Set(); let raiz = VIEJA || RAIZ; const parches = new Map(); // archivo -> texto: para probar una versión nueva

const cuerpo = async (q) => { const l = []; for await (const x of q) l.push(x); return Buffer.concat(l).toString('utf8'); };
const json = (r, o) => { r.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(o)); };
function prepara({ token, docs = {}, hojas = {}, calendarios = null, version = 2, filas = 1000 }) {
  if (!CODIGO[version]) throw new Error('No tengo el servidor ' + version); const cal = calendarios && calendarios.map((c) => ({ ...c, eventos: (c.eventos || []).map((e) => ({ ...e, ini: new Date(e.ini), fin: new Date(e.fin) })) })), n = nube({ propiedades: { ROUTE_TOKEN: token }, calendarios: cal, hojas: { RouteDB: { filas, columnas: 6, datos: deBase(docs) }, ...Object.fromEntries(Object.entries(hojas).map(([k, datos]) => [k, { datos }])) } });
  nubes.set(token, { ...cargar(CODIGO[version], n), pedidas: [] });
}
async function atender(q, r, base, conParches) {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/api') { const c = JSON.parse(await cuerpo(q)), s = nubes.get(c.token); if (sinRed.has(c.token)) return q.socket.destroy(); if (!s) return json(r, { ok: false, error: 'token' }); s.pedidas.push(c.action); return json(r, s.pedir(c)); }
  if (u.pathname === '/_prepara') { prepara(JSON.parse(await cuerpo(q))); return json(r, { ok: true }); }
  if (u.pathname === '/_escribe') { const { token, hoja, fila } = JSON.parse(await cuerpo(q)), n = nubes.get(token).n; if (!n.hojas.has(hoja)) n.contexto.SpreadsheetApp.openById().insertSheet(hoja); n.hojas.get(hoja).v.push(fila); return json(r, { ok: true }); } // lo que haría Claude con su conector
  if (u.pathname === '/_mira') { const s = nubes.get(u.searchParams.get('token')); return json(r, { docs: s.pedir({ action: 'all' }).docs, hojas: Object.fromEntries([...s.n.hojas].map(([k, h]) => [k, h.v])), calendarios: (s.n.cal || []).map((c) => ({ nombre: c.nombre, eventos: c.eventos.map((e) => e.o) })), pedidas: s.pedidas, registro: s.n.registro }); }
  if (u.pathname === '/_red') { const t = u.searchParams.get('token'); if (u.searchParams.get('hay') === '1') sinRed.delete(t); else sinRed.add(t); return json(r, { ok: true }); }
  if (u.pathname === '/_raiz') { raiz = u.searchParams.get('cual') === 'vieja' ? VIEJA : RAIZ; return json(r, { ok: true }); }
  if (u.pathname === '/_parche') { const { archivo, busca, pon } = JSON.parse(await cuerpo(q)); if (busca) parches.set(archivo, readFileSync(join(RAIZ, archivo), 'utf8').replace(busca, pon)); else parches.delete(archivo); return json(r, { ok: true }); }
  const f = normalize(decodeURIComponent(u.pathname)).replace(/^[\\/]+/, '') || 'index.html', p = join(base(), f); if (!p.startsWith(normalize(base()))) { r.writeHead(403); return r.end(); }
  try { const suelto = conParches && parches.get(f.replace(/\\/g, '/')); let b = suelto || (await readFile(p)); if (/\.(js|html)$/.test(p)) b = String(b).replace(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/g, '/api'); // nada de esto habla nunca con la hoja de verdad
    r.writeHead(200, { 'Content-Type': TIPOS[extname(p)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); r.end(b); } catch (e) { r.writeHead(404); r.end('no está'); }
}
const escucha = (puerto, base, conParches) => new Promise((bien) => http.createServer((q, r) => atender(q, r, base, conParches).catch((e) => { r.writeHead(500); r.end(String((e && e.stack) || e)); })).listen(puerto, '127.0.0.1', bien));
await escucha(PUERTO, () => RAIZ); await escucha(PUERTO + 1, () => raiz); await escucha(PUERTO + 2, () => RAIZ, true); console.log('listo ' + PUERTO + (CODIGO[1] ? ' con los dos servidores' : ''));
