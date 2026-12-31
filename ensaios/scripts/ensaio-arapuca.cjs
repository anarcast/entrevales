'use strict';
// Armadilha de urso (#559): cena montada. Rodar da raiz: node ensaios/scripts/ensaio-arapuca.cjs
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path');
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Arapuca};', g);
const { World, Economy: E, Arapuca: A } = g.e;
const cfg = { ...E.defaults(), seed: 'campo' }, W = World.make(cfg);
cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random('camposim'));
const [a, b] = s.agents.filter(x => x.adult && !x.pregnant);
assert.equal(A.esperado(a, 'aberto'), A.esperado(a, 'caverna'), 'expectativa inicial igual');
const c = s.world.caves.find(c => c !== a.cave);
s.world.animals.length = 0;
const bicho = (x, y) => { const n = { species: 'urso', wild: true, x, y, px: x, py: y, meat: 6, hp: 30 }; s.world.animals.push(n); return n };
const arma = (site, lugar, marca = false) => { a.x = site.x; a.y = site.y; a.stock.w = 3; a.stock.s = 2; assert.equal(A.finish(s, a, { kind: 'armarUrso', site, lugar, marca }), 1) };
// Experiências montadas: acertos na caverna, fracassos no mato.
const rng = s.rng;
for (let i = 0; i < 4; i++) {
  s.world.animals.length = 0; const carne = c.stock.m || 0, prod = s.acc.produced.m || 0;
  arma(c, 'caverna'); bicho(c.x + 5, c.y); s.rng = () => 0; A.minute(s); s.rng = rng;
  assert(s.world.animals[0].dead, 'urso caiu');
  assert(Math.abs((c.stock.m - carne) - (s.acc.produced.m - prod)) < 1e-8 && c.stock.m - carne === 6, 'carcaça no estoque e na conta');
  s.world.animals.length = 0; arma({ x: c.x + 300, y: c.y }, 'aberto'); s.frame += 31 * 120; A.minute(s);
}
assert(A.esperado(a, 'caverna') > 2 * A.esperado(a, 'aberto'), 'a escolha passa para a caverna');
// Ouvir aproxima a expectativa, sem igualar ao que o outro viveu.
const antes = A.esperado(b, 'caverna'); A.ouve(b, a); assert(A.esperado(b, 'caverna') > antes && A.esperado(b, 'caverna') < A.esperado(a, 'caverna'), 'ouvido pesa menos que o vivido');
// Quem não foi avisado se fere; a marca e o aviso protegem.
s.world.animals.length = 0; const chao = { x: c.x + 300, y: c.y + 100 };
for (const x of s.agents) if (x !== a) { x.x = 0; x.y = 0 }
arma(chao, 'aberto'); a.x = 0; b.x = chao.x; b.y = chao.y; b.hp = 100; s.rng = () => 0; A.minute(s); s.rng = rng;
assert(b.hp < 100 && s.tot.arapucaFerido === 1, 'desavisado se fere');
arma(chao, 'aberto', true); a.x = 0; b.hp = 100; s.rng = () => 0; A.minute(s); s.rng = rng;
assert.equal(b.hp, 100, 'marcada não fere');
// A armadilha de entrada também pega urso e gasta carga.
s.world.animals.length = 0; (s.works ??= []).push({ type: 'armadilha', done: true, charges: 4, x: c.x + 4, y: c.y, owner: a.id });
const bicho2 = bicho(c.x + 6, c.y); s.rng = () => 0; A.minute(s); s.rng = rng; assert(bicho2.dead && s.works.at(-1).charges === 3 && s.tot.arapucaEntrada === 1, 'entrada pega urso');
// Partida curta: roda sem erro.
const cfg2 = { ...cfg }, t = E.create(cfg2, World.make(cfg2), World.random('camposim2')); for (let m = 0; m < 12; m++) E.step(t);
console.log('arapuca: OK', JSON.stringify(A.summary(t)));
