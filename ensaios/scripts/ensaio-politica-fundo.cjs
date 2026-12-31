'use strict';
// RF-23 (#740): o planejador pode cair por divergência de objetivo, sem flagrante. Rodar da raiz: node ensaios/scripts/ensaio-politica-fundo.cjs
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path');
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const M = vm.runInThisContext('(function(){' + engineSource() + '\n;return {World,Economy,Conselhos}})()'), { World, Economy: E, Conselhos: K } = M;
const cena = chave => {
  const cfg = { ...E.defaults(), seed: 'rio', politicaFundo: chave }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  const s = E.create(cfg, W, World.random('riosim'));
  let err = 0; const roda = n => { for (let f = 0; f < n; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } };
  roda(8 * 120);
  const f = s.world.funds.filter(f => f.built && K.of(s, f)).sort((x, y) => K.of(s, y).mem.size - K.of(s, x).mem.size)[0], C = K.of(s, f);
  const ms = [...C.mem].map(id => s.all[id]).filter(a => !a.dead), velho = ms[0];
  assert(ms.length >= 3, 'fundo com três membros');
  C.forced = true; C.regime = 'plano'; C.goodRegimes = {}; C.trial = null; C.planner = velho.id; C.agendaEm = 0; C.grudged = new Set([velho.id]);
  for (let m = 0; m < 6; m++) { for (const a of ms) a.viveu = a === velho ? { obras: 1 } : { comida: 1 }; C.draw.f = 2; C.inflow.f = 2; C.regime = 'plano'; roda(120) }
  assert(err < 1e-8, 'conservação ' + err);
  return { trocas: s.cons.stats.agendaSwaps || 0, mudou: C.planner !== velho.id, flagras: s.cons.stats.detected };
};
const com = cena(1), sem = cena(0);
assert(com.trocas >= 1 && com.mudou, 'troca por divergência ' + JSON.stringify(com));
assert(sem.trocas === 0, 'desligado não troca por pauta ' + JSON.stringify(sem));
console.log('política do fundo: OK', JSON.stringify({ com, sem }));
// Prazo do cargo: nasce depois de um flagrante e, vencido, outro assume.
{
  const cfg = { ...E.defaults(), seed: 'rio' }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  const s = E.create(cfg, W, World.random('riosim')); const roda = n => { for (let f = 0; f < n; f++) E.advance(s) };
  roda(8 * 120);
  const f = s.world.funds.filter(f => f.built && K.of(s, f)).sort((x, y) => K.of(s, y).mem.size - K.of(s, x).mem.size)[0], C = K.of(s, f), ms = [...C.mem].map(id => s.all[id]).filter(a => !a.dead);
  for (const a of ms) (a.traits ??= {}).discipline = .9;
  Object.assign(C, { forced: true, regime: 'plano', goodRegimes: {}, trial: null, planner: ms[0].id, agendaEm: 1e9, grudged: new Set([999]) });
  const vez = () => { C.draw.f = 2; C.inflow.f = 2; C.regime = 'plano'; roda(120) };
  vez(); vez(); assert(C.prazo && s.cons.stats.termRules >= 1, 'prazo adotado');
  const antes = C.planner; C.cargoDesde = s.frame - C.prazo; vez(); assert(C.planner !== antes && s.cons.stats.termSwaps >= 1, 'outro assume');
  console.log('prazo do cargo: OK');
}
