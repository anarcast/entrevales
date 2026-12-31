'use strict';
// TC-11 (#795): contar o plano passado, vizinhança, limites e voto entre planos. Da raiz: node ensaios/scripts/ensaio-rodadas-planos.cjs [semente] [minutos naturais]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, Rodadas: R } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Rodadas}})()');
const cena = (cfg = {}) => { const ms = [0, 1, 2, 3, 4, 5].map(id => ({ id, name: 'P' + id, x: 0, y: 0, cave: { x: id < 3 ? 0 : 900, y: 0 }, energy: 90, wound: 0, ills: {}, household: 1, solidarity: .1, traits: { discipline: .5 }, rep: new Map(), trust: .5 })); return { ms, s: { cfg, all: ms, agents: ms, frame: 100, tick: 1, tot: {}, events: [] } } };
{ const { s, ms } = cena(); assert.equal(R.falam(s, ms, 1).length, 6); assert.equal(R.falam(s, ms, 2).length, 2, 'um por vizinhança');
  const C = {}; assert(R.conta(s, C, ms)); R.fim(s, C, ms.slice(0, 2), {}, true); assert(R.conta(s, C, ms) && s.tot.rodada_contado === 1); assert(!R.conta(s, C, ms.slice(2)), 'quem não esteve não sabe');
  const ant = {}; R.muda(s, C, ant, 'f', .4, 0); assert.equal(R.muda(s, C, ant, 'f', -.4, 1), -.4); R.fim(s, C, ms, ant, false); assert(C.rodLimite, 'foi e voltou: limite'); const b = {}; R.muda(s, C, b, 'f', .4, 0); assert(Math.abs(R.muda(s, C, b, 'f', -.4, 1) + .28) < 1e-9, 'muda menos que antes') }
{ // Voto: soma repartida igual ao que há, ninguém recebe mais do que pediu; a maioria que trabalhou pouco não escolhe "esforço".
  const { s, ms } = cena(), C = { price: { f: 1 }, alloc: new Map(ms.map(a => [a.id, { f: 1 }])), rating: new Map(ms.map(a => [a.id, a.id === 0 ? 3 : .5])) }; ms[5].energy = 30;
  const p = R.vota(s, { id: 0 }, C, ms, ['f'], { f: 3 }, { f: 6 }), v = [...p.values()].map(q => q.f); assert(Math.abs(v.reduce((x, y) => x + y) - 3) < 1e-9 && v.every(x => x <= 1 + 1e-9)); assert.equal(C.rodPlano, 'igual');
  for (const a of ms) a.solidarity = 1; const q = R.vota(s, { id: 0 }, C, ms, ['f'], { f: 3 }, { f: 6 }); assert(C.rodPlano === 'precisa' && q.get(5).f > q.get(4).f, 'solidários atendem quem precisa') }
{ const { s, ms } = cena({ rodadasPlanos: 0 }); assert(R.falam(s, ms, 4) === ms && R.vota(s, {}, {}, ms, [], {}, {}) === null && R.muda(s, { rodLimite: 1 }, {}, 'f', .4, 3) === .4) }
console.log('cena: OK');
const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) }
assert(err < 1e-8); console.log('rodadas e planos: OK', JSON.stringify({ semente, minutos: +minutos, ...Object.fromEntries(Object.entries(s.tot).filter(([k]) => k.startsWith('rodada_'))) }), 'erro', err.toExponential(1));
