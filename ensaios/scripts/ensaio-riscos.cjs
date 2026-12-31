'use strict';
// Riscos da caverna (#557): cena montada. Rodar da raiz: node ensaios/scripts/ensaio-riscos.cjs
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path');
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Riscos,Health};', g);
const { World, Economy: E, Riscos: R, Health } = g.e;
const cfg = { ...E.defaults(), seed: 'campo', cavernasEscassas: 1, cavernaPosse: 1 }, W = World.make(cfg);
cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random('camposim'));
const a = s.agents.find(x => x.adult), c = s.world.caves.slice().sort((x, y) => (y.prof || 1) - (x.prof || 1))[0];
a.x = c.x; a.y = c.y; a.hp = 100;
assert(Health.DIS.raiva && Health.DIS.pulmao);
assert.equal(R.medo(s, a, c), 0, 'ninguém calcula o perigo antes de ver');
// Ar: descidas seguidas sem tempo de repor acabam com o ar.
const rng = s.rng; s.rng = () => .99;
for (let i = 0; i < 20; i++) { a.hp = 100; R.desceu(s, a, c, 2, 1, false) }
assert(s.tot.riscoSemAr > 0); assert(R.medo(s, a, c) > 0);
s.frame += 120 * 20; assert(R.ar(s, c, 2).v >= 11.9, 'o ar volta');
// Desabamento forçado: fere, prende e ensina.
s.rng = () => 0; a.hp = 100; a.dentro = { caverna: c, nivel: 1 }; R.desceu(s, a, c, 1, 1, true);
assert.equal(s.tot.riscoDesabamento, 1); assert(a.hp < 100); assert(c.closed && a.preso === c, 'preso pela queda');
s.rng = rng;
// Preso: o ar da entrada acaba com o tempo.
a.hp = 100; const antes = s.tot.riscoSemAr; for (let m = 0; m < 130 && !a.dead; m++) { s.frame += 120; R.minute(s) }
assert(s.tot.riscoSemAr > antes, 'sem resgate o ar acaba');
// Escora: gasta madeira, lança a perda e não repete.
const b = s.agents.find(x => x.adult && x !== a && !x.dead); c.closed = null; b.x = c.x; b.y = c.y; b.stock.w = 3;
const perda = s.acc.input.w || 0;
assert.equal(R.finish(s, b, { kind: 'escorar', site: c }), 1); assert(c.escora === 1); assert.equal(s.acc.input.w - perda, 2);
assert.equal(R.finish(s, b, { kind: 'escorar', site: c }), 0);
// Partida curta com cavernas escassas: roda sem erro.
const t = E.create({ ...cfg }, World.make(cfg), World.random('camposim2')); for (let m = 0; m < 12; m++) E.step(t);
console.log('riscos: OK', JSON.stringify(R.summary(t)));
