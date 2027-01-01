// El texto que escribe Claude, a HTML. Primero se escapa todo y luego se admite lo justo: títulos, listas y negritas.
import { esc } from '../nucleo/util.js';

const enLinea = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?=[\s.,;:)]|$)/g, '$1<i>$2</i>');

export function aHtml(txt) {
  const out = []; let lista = null, parrafo = [];
  const cierraP = () => { if (parrafo.length) out.push('<p>' + parrafo.join('<br>') + '</p>'); parrafo = []; }, cierraL = () => { if (lista) out.push('<ul>' + lista.map((x) => '<li>' + x + '</li>').join('') + '</ul>'); lista = null; };
  for (const cruda of String(txt || '').replace(/\r/g, '').split('\n')) {
    const l = cruda.trim(); if (!l) { cierraP(); cierraL(); continue; }
    const t = l.match(/^#{1,4}\s+(.+)$/) || l.match(/^\*\*([^*]+)\*\*:?$/), v = l.match(/^(?:[-•*]|\d+[.)])\s+(.+)$/);
    if (t) { cierraP(); cierraL(); out.push('<h3>' + enLinea(t[1]) + '</h3>'); } else if (v) { cierraP(); (lista = lista || []).push(enLinea(v[1])); } else { cierraL(); parrafo.push(enLinea(l)); }
  }
  cierraP(); cierraL(); return out.join('');
}
