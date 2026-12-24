'use strict';
// Caçador faminto x presa mansa, e esforço de golpes seguidos. Rodar da raiz: node ensaios/scripts/ensaio-fome-combate.cjs
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { engineSource } = require('../../deploy/engine-source');
const scope = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(scope);
const alvo = 'return {storageKeep,create,advance,step,', fonte = engineSource();
assert.equal(fonte.split(alvo).length, 2, 'ponto de exposição do motor mudou');
vm.runInContext(fonte.replace(alvo, 'return {tick,task,assign,settle,storageKeep,create,advance,step,') +
  '\n;globalThis.engine={World,Economy,Combate,Nature,AtaqueRapido,Life};', scope);
const { World, Economy: E, Combate: C, Nature, AtaqueRapido: R, Life } = scope.engine;
// Um mundo só para todos os casos; cada caso troca as chaves e limpa o que o anterior deixou.
const cfg0 = { ...E.defaults(), seed: 'a1', population: 16, mapSize: 1, funds: 4 };
const mundo = E.create({ ...cfg0 }, World.make(cfg0), World.random(cfg0.seed + 'sim'));
E.bind(mundo); mundo.tot ??= {};
function make(extra = {}) {
  delete mundo.cfg.cacaMansa; delete mundo.cfg.golpeEsforco; Object.assign(mundo.cfg, extra);
  mundo.combatThreats = null; mundo.frame += 1000;
  for (const a of mundo.agents) { a.lastStrike = null; a.combatAvoid = null; a.recentCombatThreat = null; }
  return mundo;
}
// Põe um caçador com a energia pedida ao lado de um bicho da espécie e roda um quadro.
function caca(extra, especie, muda = () => {}) {
  const s = make(extra), a = s.agents.find(a => a.adult && Life.canFight(a));
  const n = s.world.animals.find(n => !n.dead);
  Object.assign(n, { species: especie, wild: true, hp: 1, cool: 999, combatMode: null });
  Object.assign(a, { task: null, queue: [], wait: 0, energy: 5, hp: 80, stamina: 80, pregnant: null, combat: null });
  a.x = n.x + 5; a.y = n.y;
  E.assign(s, a, E.task(s, a, { kind: 'hunt', site: n, r: 'm', t: .6, dur: 52, main: true, phase: 'work' }));
  C.tick(s, a, () => true); // abre o confronto
  a.combat && muda(a, n);
  let fugiu = false;
  C.tick(s, a, (_, __, t) => { if (t?.kind === 'combatFlee') fugiu = true; return true; });
  return fugiu;
}
const mansas = Object.keys(Nature.SPECIES).filter(k => { const p = Nature.SPECIES[k]; return !p.predator && !p.venom && !(p.risk >= .5); });
assert.ok(mansas.includes('cervo') && mansas.includes('cabra'));
for (const k of mansas) assert.equal(caca({}, k), false, 'faminto não foge de ' + k);
assert.equal(caca({ cacaMansa: 0 }, 'cervo'), true, 'chave desligada volta ao antigo');
for (const k of ['lobo', 'urso', 'javali', 'boi', 'cobra']) assert.equal(caca({}, k), true, 'faminto ainda foge de ' + k);
assert.equal(caca({}, 'cervo', a => { a.hp -= 20; }), true, 'ferido ainda pode recuar');
assert.equal(caca({}, 'cervo', (a, n) => { n.combatMode = 'fight'; }), true, 'bicho que revida deixa de ser manso');
console.log('caçador faminto e presa mansa: OK (' + mansas.length + ' espécies)');

// Esforço: primeiro golpe inteiro, seguintes pelo tempo decorrido; alvo novo volta a pagar inteiro.
{
  const s = { cfg: {}, frame: 1000 }, a = {}, x = {}, y = {}, t = (site, kind = 'hunt') => ({ kind, site, strikeOriginalDuration: 50 });
  assert.equal(R.effortShare(s, a, t(x)), 1);
  s.frame += 10; assert.equal(R.effortShare(s, a, t(x)), .2);
  s.frame += 1; assert.equal(R.effortShare(s, a, t(x)), .05);
  s.frame += 60; assert.equal(R.effortShare(s, a, t(x)), 1);
  s.frame += 5; assert.equal(R.effortShare(s, a, t(y)), 1);
  s.frame += 5; assert.equal(R.effortShare(s, a, { site: y }), 1, 'tarefa comum não muda');
  for (const k of ['assault', 'raid']) { s.frame += 5; assert.equal(R.effortShare(s, a, t(y, k)), 1, k + ' contra pessoa paga inteiro'); }
  s.cfg.golpeEsforco = 0; assert.equal(R.effortShare(s, a, t(y)), 1);
}
// O desconto chega à conta de energia do motor.
function gasto(extra) {
  const s = make(extra), a = s.agents.find(a => a.adult && !a.pregnant), site = s.world.animals.find(n => !n.dead);
  const golpe = () => { a.extra = 0; E.settle(s, a, { kind: 'hunt', site, t: .6, elapsed: 2, strikeOriginalDuration: 52 }, 0); return a.demand; };
  const um = golpe(); s.frame += 13; return golpe() / um;
}
assert.ok(Math.abs(gasto({}) - .25) < 1e-9, 'segundo golpe após 1/4 do tempo custa 1/4');
assert.ok(Math.abs(gasto({ golpeEsforco: 0 }) - 1) < 1e-9);
console.log('esforço de golpes seguidos: OK');
