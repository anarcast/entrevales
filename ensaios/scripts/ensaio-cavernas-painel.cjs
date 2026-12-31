'use strict';
// CV-11 (#560): menu e análise das cavernas. Uso: node ensaios/scripts/ensaio-cavernas-painel.cjs
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,CavernasPainel,Dentro,Riscos,Arapuca};', g);
const { World, Economy: E, CavernasPainel: P } = g.e, base = { ...E.defaults(), seed: 'serra', population: 24 };
const menu = new Map(g.EntrevalesMenu.map(f => [f.key, f])); for (const k of ['cavernasEscassas', 'cavernaPosse', 'cavernas', 'cavernasProfundas', 'ursoInvasao', 'tamparCavernas', 'riscosCaverna', 'armadilhaUrso']) assert(menu.has(k), k);
const mapa = x => World.make({ ...base, ...x }).caves.map(c => [c.x, c.y, c.prof]), txt = x => JSON.stringify(mapa(x)), fundas = x => mapa(x).filter(c => c[2] === 3).length;
const padrao = Object.fromEntries([...menu.values()].filter(f => /cavern|urso/i.test(f.key)).map(f => [f.key, f.default]));
assert.equal(txt({}), txt(padrao), 'padrão do menu não muda o mundo');
const E1 = { cavernasEscassas: 1, cavernaPosse: 1 }; assert.equal(txt(E1), txt({ ...padrao, ...E1 })); assert.equal(fundas({ ...E1, cavernasProfundas: 0 }), 0); assert(fundas({ ...E1, cavernasProfundas: 5 }) > fundas(E1)); assert(mapa({ ...E1, cavernas: 2 }).length > mapa(E1).length);
const util = { help: t => '<p>' + t + '</p>', n: String, safe: t => String(t).replace(/</g, '&lt;') };
for (const x of [{}, E1]) {
  const cfg = { ...base, ...x }, W = World.make(cfg), s = E.create(cfg, W, World.random('serrasim')); for (let i = 0; i < 180; i++) E.advance(s);
  const c = W.caves[0], a = s.agents.find(q => q.adult); a.cave = c; if (x.cavernasEscassas) { a.grutas = new Map([[c.uid, { nivel: 1, bens: [{ k: 's', n: 2, nivel: 1 }] }]]); c.closed = { modo: 'queda', falta: 8 } }
  const antes = JSON.stringify(s.tot), h = P.panel(s, util); assert(h.includes(a.name)); assert(!/undefined|NaN|\[object/.test(h), h.match(/.{40}(undefined|NaN|\[object).{20}/)?.[0]); assert.equal(JSON.stringify(s.tot), antes);
  assert(h.includes('Ninguém tem experiência') && (x.cavernasEscassas ? h.includes('Galerias escoradas') : h.includes('Só há riscos')));
  if (x.cavernasEscassas) { // riscos e armadilhas: aparecem, e ler não muda o ar nem o saber
    const d = W.caves[1], f0 = s.frame; d.ar = { 2: { v: 1, f: f0 } }; d.escora = 1; a.medoCaverna = new Map([[d.uid, 1]]); (s.arapucas ??= []).push({ x: d.x, y: d.y, c: d, lugar: 'caverna', dono: a.id, desde: f0, sabe: new Set() }); g.e.Arapuca.anota(a, 'caverna', true); s.tot.riscoDesabamento = 3; s.tot.arapucaUrso_caverna = 1;
    const ar0 = JSON.stringify(d.ar), k0 = JSON.stringify(s.agents.map(b => b.arapucaSaber || 0)), z = P.panel(s, util); for (const q of ['pouco ar', 'escorada', 'armadilha dentro', '1 pessoa a teme', '10% / 18%', '<strong>3 / 0</strong>']) assert(z.includes(q), q); assert.equal(JSON.stringify(d.ar), ar0); assert.equal(JSON.stringify(s.agents.map(b => b.arapucaSaber || 0)), k0); s.frame += 480; assert(Math.abs(P.dados(s).find(y => y.c === d).ar * 12 - g.e.Riscos.ar(s, d, 2).v) < 1e-9, 'mesma conta de riscos.js'); s.frame = f0;
    s.cfg.riscosCaverna = 0; s.cfg.armadilhaUrso = 0; const o = P.panel(s, util); assert(o.includes('Só há riscos') && o.includes('Desligadas')); delete s.cfg.riscosCaverna; delete s.cfg.armadilhaUrso }
  if (x.cavernasEscassas) { assert(h.includes('boca derrubada') && h.includes('a galeria')); assert.match(P.conhecida(s, c), /galeria/) }
}
console.log('ensaio-cavernas-painel: OK');
