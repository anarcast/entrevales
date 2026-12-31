'use strict';
// Provas da #527: dano repartido faz propor ao menos 3 vezes mais que dano num só; queimadas repetidas fazem surgir regra sobre fogo em 10 min.
// Da raiz: node ensaios/scripts/ensaio-danos-regra.cjs <semente>
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio'] = process.argv;
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const M = vm.runInThisContext('(function(){' + engineSource() + '\n;return {World,Economy,Danos}})()'), { World, Economy: E, Danos: D } = M;
const gente = Array.from({ length: 6 }, (_, i) => ({ id: i, age: 30, x: i * 10, y: 0, ties: new Map() }));
const p = vitimas => D.propensao({ danos: vitimas.map(v => ({ ato: 'burn', vitima: v, valor: 6 / vitimas.length })) }, gente, 'burn');
const igual = p([0, 1, 2, 3, 4, 5]), so = p([0]);
assert(igual >= 3 * so, 'M1: ' + igual + ' contra ' + so);
const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim'));
let surgiu = null;
for (let f = 1; f <= 18 * 120 && surgiu === null; f++) {
  E.advance(s);
  // Do minuto 8 em diante, uma queimada por minuto em cima de cada grupo.
  if (f > 8 * 120 && f % 120 === 1) for (const g of s.groups) for (const x of g.members) { const a = typeof x === 'object' ? x : s.all[x]; if (a && a.adult && !a.dead) D.note(s, 'burn', a, 1, null) }
  if (f > 8 * 120 && f % 120 === 0) { const r = s.rules.find(r => r.danoAto === 'burn'); if (r) surgiu = { min: f / 120 - 8, regra: r.label } }
}
console.log(JSON.stringify({ semente, m1: +(igual / so).toFixed(1), grupos: s.groups.length, surgiu, propostas: s.tot.danoPropostas || 0, rejeitadas: s.tot.danoRejeitadas || 0, proibir: s.tot.danoRegra_proibir || 0, reparar: s.tot.danoRegra_reparar || 0 }));
