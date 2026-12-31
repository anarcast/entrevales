'use strict';
// CV-3 (#553): com posse por reivindicação, a caverna do morto passa ao cônjuge com acordo; sem acordo, ao filho; sem ninguém, fica livre.
// Da raiz: node ensaios/scripts/ensaio-caverna-heranca.cjs [semente] [minutos naturais]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, CavernaUso: C, Social: S, Life: L } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,CavernaUso,Social,Life}})()');
const cria = extra => { const cfg = { ...E.defaults(), seed: semente, cavernasEscassas: 1, cavernaPosse: 1, ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena({ casados, filho, chave = 1 }) {
  const s = cria({ casamentoHeranca: chave }), [morto, par, cria2] = s.agents.filter(a => a.adult), c = s.world.caves.find(c => !c.camp);
  Object.assign(c, { prof: 3, closed: null, status: null, dead: false }); c.claims.clear(); s.pacts.length = 0;
  for (const a of [morto, par, cria2]) { a.cave = c; a.x = c.x; a.y = c.y; a.task = null; a.ties.clear() } for (const a of s.agents) a.ties.delete(morto.id);
  morto.kids = filho ? [cria2.id] : []; c.claims.set(morto.id, 3); morto.claims.add(c.uid); assert.equal(S.owner(s, c)?.id, morto.id, 'reconhecido pelos outros');
  if (casados) s.pacts.push({ id: 1e6, a: morto.id, b: par.id, ga: null, gb: null, ta: [{ verb: 'exclusive' }], tb: [{ verb: 'exclusive' }], kind: 'union', until: 1e9, since: 0, misses: 0, last: { a: -1e9, b: -1e9 } });
  L.die(s, morto, 'velhice'); return { dono: S.owner(s, c)?.id ?? null, par: par.id, filho: cria2.id, conta: s.tot.herdaCaverna || 0 };
}
let r = cena({ casados: true, filho: true }); assert.equal(r.dono, r.par, 'cônjuge com acordo herda'); assert.equal(r.conta, 1);
r = cena({ casados: false, filho: true }); assert.equal(r.dono, r.filho, 'sem acordo, o filho'); r = cena({ casados: false, filho: false }); assert.equal(r.dono, null, 'sem ninguém, fica livre');
r = cena({ casados: true, filho: true, chave: 0 }); assert.equal(r.dono, r.filho, 'desligada, regra antiga'); console.log('cena: OK');
const s = cria(); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) }
assert(err < 1e-8); console.log('herança da caverna: OK', JSON.stringify({ semente, minutos: +minutos, herdaCaverna: s.tot.herdaCaverna || 0, mortos: s.graves.length }), 'erro', err.toExponential(1));
