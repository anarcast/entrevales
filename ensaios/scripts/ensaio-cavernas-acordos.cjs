'use strict';
// Acordos sobre caverna (#553) e permissão sob condição (#527). Rodar da raiz: node ensaios/scripts/ensaio-cavernas-acordos.cjs
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Social,Conduct};', g);
const { World, Economy: E, Social, Conduct } = g.e;
function mundo(seed, extra = {}) {
  const cfg = { ...E.defaults(), seed, ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  return E.create(cfg, W, World.random(seed + 'sim'));
}
const s = mundo('campo', { cavernaPosse: 1, cavernasEscassas: 1 });
const [dono, outro] = s.agents.filter(a => a.adult);
const caverna = s.world.caves[0] || s.world.camps[0]; caverna.owner = dono;
const ato = { kind: 'cavePickup', site: caverna };
assert(!s.rules.some(r => /cave/.test(r.kind)), 'nenhum acordo de caverna de partida');
for (const [p, m] of [['nocavetake', 'cavetake'], ['nocavesettle', 'cavesettle'], ['nocaveseal', 'caveseal'], ['nocavemine', 'cavemine']]) {
  assert.equal(Conduct.MIRROR[p], m, 'espelho de ' + p); assert(Social.RULES[p] && Social.RULES[m], 'rótulo de ' + p);
}
const valor = a => Conduct.adjust(s, a, Conduct.items(s, a), ato);
assert.equal(valor(outro), 0);
Social.register(s, 'nocavetake', 0, false, {});
assert(valor(outro) < 0, 'a proibição pesa contra quem não é o dono');
assert.equal(valor(dono), 0, 'o dono pega o que é dele');
// Permissão sob condição: quem passa fome deixa de estar proibido.
s.rules.length = 0;
Social.register(s, 'composed', 0, true, { clause: { verb: 'not', act: 'raid', tgt: { type: 'any' }, cond: { type: 'always' } }, label: 'Não saquear' });
Social.register(s, 'composed', 0, true, { clause: { verb: 'may', act: 'raid', tgt: { type: 'any' }, cond: { type: 'need' } }, label: 'Pode quem passa fome' });
const saque = a => Conduct.adjust(s, a, Conduct.items(s, a), { kind: 'raid', site: dono });
outro.energy = 90; assert(saque(outro) < 0, 'de barriga cheia a proibição vale');
outro.energy = 10; for (const bag of [outro.stock, outro.cave.stock]) for (const k of s.econ.FOOD) bag[k] = 0;
assert.equal(saque(outro), 0, 'faminto está liberado');
console.log('acordos de caverna e permissão: OK');
