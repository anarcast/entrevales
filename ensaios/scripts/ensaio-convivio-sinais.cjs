'use strict';
// AN-9 (#672): sinais de convívio não mudam a partida e aparecem de fato. Da raiz: node ensaios/scripts/ensaio-convivio-sinais.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '6'] = process.argv;
const { World, Economy: E } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy}})()');
const roda = tela => {
  const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  const s = E.create(cfg, W, World.random(semente + 'sim')), n = {}; s.visualOn = tela; const v = s.visual; s.visual = (t, d) => { if (t === 'ato') { n[d.tipo] = (n[d.tipo] || 0) + 1; assert([d.x0, d.y0, d.x1, d.y1].every(Number.isFinite), d.tipo) } return v?.call(s, t, d) };
  for (let i = 0; i < +minutos * 120; i++) E.advance(s);
  return { n, marca: JSON.stringify([s.frame, s.agents.map(a => [a.id, a.x, a.y, a.energy, s.econ.foodOf(a.stock)]), s.pacts.length, s.rules.length, s.rng()]) };
};
const com = roda(true), sem = roda(false); assert.equal(com.marca, sem.marca, 'a tela mudou a partida'); assert(!Object.keys(sem.n).length);
console.log('sinais de convívio: OK', JSON.stringify({ semente, minutos: +minutos, ...com.n }));
