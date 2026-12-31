'use strict';
// Deveres do dono (#652): cena montada. Rodar da raiz: node ensaios/scripts/ensaio-deveres-dono.cjs
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path');
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,NormasDono,Direito};', g);
const { World, Economy: E, NormasDono: N, Direito: D } = g.e;
function cena(comDever) {
  const cfg = { ...E.defaults(), seed: 'campo' }, W = World.make(cfg);
  cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  const s = E.create(cfg, W, World.random('camposim'));
  const A = s.agents.filter(x => x.adult), dono = A[0], b = A.find(x => x.cave !== dono.cave && x.group !== dono.group) || A.find(x => x.cave !== dono.cave);
  const l = { kind: 'land', uid: 'terra-ensaio', id: 1, owner: dono.id, group: null, x: dono.x, y: dono.y, r: 70, rules: { fee: .5 }, intr: 1, det: new Map(), paid: 0, breaches: 0, fence: [] };
  s.lands.push(l);
  dono.stock.f = 10; b.x = dono.x + 30; b.y = dono.y; b.energy = 20; for (const k of s.econ.FOOD) b.stock[k] = 0;
  if (comDever) assert.equal(N.finish(s, dono, { kind: 'landduty', site: l, rule: 'fee' }), 1);
  const antes = dono.stock.f; N.minute(s);
  return { s, l, dono, b, deu: antes - dono.stock.f, direito: D.de(s, b, l) };
}
const sem = cena(false), com = cena(true);
assert.equal(sem.deu, 0, 'sem dever nada se dá'); assert.equal(sem.direito, 0, 'regra sem retorno não cria aceitação');
assert.equal(com.deu, 1, 'o dono ajudou'); assert(com.direito > 0, 'norma que devolve gera direito');
// Passagem: só à noite ou fraco, e só com o dever.
const { s, l, b } = com; l.rules.noEntry = true; b.energy = 90;
assert(!N.passa(s, b, l)); b.energy = 20; assert(!N.passa(s, b, l), 'sem o dever não passa');
N.finish(s, com.dono, { kind: 'landduty', site: l, rule: 'noEntry' }); assert(N.passa(s, b, l));
// Sem comida, o dono larga o dever e perde aceitação.
for (const k of s.econ.FOOD) com.dono.stock[k] = 0; com.dono.energy = 20; const antes = D.de(s, b, l); N.minute(s);
assert(!l.dever.fee); assert(D.de(s, b, l) < antes);
// Moinho: pagar reconhece; com a promessa, consertar aumenta a aceitação e deixar quebrado a derruba.
{
  const { s, dono, b } = cena(false), w = { id: 999, uid: 'W999', kind: 'work', type: 'moinho', x: dono.x, y: dono.y, done: true, prog: { h: 1 }, paid: {}, level: 0, builders: new Map([[dono.id, 1]]), owner: dono.id, moagem: new Map([[b.id, { rate: .2, until: s.frame + 1e6, paid: 1, rounds: 1 }]]) };
  s.works.push(w); const dir = () => D.de(s, b, w);
  N.pagou(s, b, w); const pago = dir(); assert(pago > 0, 'pagar reconhece o dono do moinho');
  N.consertou(s, dono, w); assert(Math.abs(dir() - pago) < 1e-9, 'sem promessa o conserto não muda'); assert.equal(N.zelo(s, dono, w), 0);
  dono.solidarity = .9; dono.deverAt = 0; let quis = null; N.options(s, dono, { work: () => 0, travel: () => 0, consider: (t, v) => { if (t.site === w) quis = v } }); assert(quis > 0, 'o dono pode querer prometer');
  assert.equal(N.finish(s, dono, { kind: 'landduty', site: w, rule: 'conserva' }), 1); assert.equal(N.finish(s, b, { kind: 'landduty', site: w, rule: 'conserva' }), 0);
  w.quebrado = 'fogo'; assert(N.zelo(s, dono, w) > 0 && N.zelo(s, b, w) === 0, 'a promessa pesa só no dono');
  w.quebrado = null; N.consertou(s, dono, w); const cuidado = dir(); assert(cuidado > pago, 'conserto prometido aumenta a aceitação');
  w.quebrado = 'cheia'; N.minute(s); assert(w.dever?.conserva, 'há prazo'); s.frame += 6 * 120; N.minute(s); assert(!w.dever && dir() < cuidado, 'promessa quebrada derruba a aceitação');
}
// Chave desligada: nada acontece.
s.cfg.normasDono = 0; assert(!N.passa(s, b, l));
// Partida curta: roda sem erro.
const cfg = { ...E.defaults(), seed: 'rio' }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const t = E.create(cfg, W, World.random('riosim')); for (let m = 0; m < 12; m++) E.step(t);
console.log('deveres do dono: OK', JSON.stringify(N.summary(t)));
