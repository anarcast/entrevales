'use strict';
// CV-11 (#560): menu e análise das cavernas. Uso: node ensaios/scripts/ensaio-cavernas-painel.cjs
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,CavernasPainel,Dentro};', g);
const { World, Economy: E, CavernasPainel: P } = g.e, base = { ...E.defaults(), seed: 'serra', population: 24 };
const menu = new Map(g.EntrevalesMenu.map(f => [f.key, f])); for (const k of ['cavernasEscassas', 'cavernaPosse', 'cavernas', 'cavernasProfundas', 'ursoInvasao', 'tamparCavernas']) assert(menu.has(k), k);
const mapa = x => World.make({ ...base, ...x }).caves.map(c => [c.x, c.y, c.prof]), txt = x => JSON.stringify(mapa(x)), fundas = x => mapa(x).filter(c => c[2] === 3).length;
const padrao = Object.fromEntries([...menu.values()].filter(f => /cavern|urso/i.test(f.key)).map(f => [f.key, f.default]));
assert.equal(txt({}), txt(padrao), 'padrão do menu não muda o mundo');
const E1 = { cavernasEscassas: 1, cavernaPosse: 1 }; assert.equal(txt(E1), txt({ ...padrao, ...E1 })); assert.equal(fundas({ ...E1, cavernasProfundas: 0 }), 0); assert(fundas({ ...E1, cavernasProfundas: 5 }) > fundas(E1)); assert(mapa({ ...E1, cavernas: 2 }).length > mapa(E1).length);
const util = { help: t => '<p>' + t + '</p>', n: String, safe: t => String(t).replace(/</g, '&lt;') };
for (const x of [{}, E1]) {
  const cfg = { ...base, ...x }, W = World.make(cfg), s = E.create(cfg, W, World.random('serrasim')); for (let i = 0; i < 180; i++) E.advance(s);
  const c = W.caves[0], a = s.agents.find(q => q.adult); a.cave = c; if (x.cavernasEscassas) { a.grutas = new Map([[c.uid, { nivel: 1, bens: [{ k: 's', n: 2, nivel: 1 }] }]]); c.closed = { modo: 'queda', falta: 8 } }
  const antes = JSON.stringify(s.tot), h = P.panel(s, util); assert(h.includes(a.name)); assert(!/undefined|NaN|\[object/.test(h), h.match(/.{40}(undefined|NaN|\[object).{20}/)?.[0]); assert.equal(JSON.stringify(s.tot), antes);
  if (x.cavernasEscassas) { assert(h.includes('boca derrubada') && h.includes('a galeria')); assert.match(P.conhecida(s, c), /galeria/) }
}
console.log('ensaio-cavernas-painel: OK');
