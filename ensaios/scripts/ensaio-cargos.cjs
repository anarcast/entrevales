'use strict';
// #528: prazo e destituição do cargo no grupo. Da raiz: node ensaios/scripts/ensaio-cargos.cjs [semente] [minutos de partida natural]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '10'] = process.argv;
const M = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Cargos,Social}})()'), { World, Economy: E, Cargos: C } = M;
// Cena sem mundo: um grupo de seis com chefe em "partilha".
const pessoa = (id, r) => ({ id, name: 'P' + id, adult: true, dead: false, group: 1, trust: .55, cul: [.5, .5, .5, .5, .3, .5], rep: new Map([[0, r]]), ties: new Map() });
const cena = (r, cfg = {}) => { const all = [0, 1, 2, 3, 4, 5].map(i => pessoa(i, r)), g = { id: 0, name: 'G', members: all.map(a => a.id), gov: {}, hier: .5 }; for (const a of all) a.group = 0; return { s: { cfg, all, agents: all, groups: [g], events: [], tot: {}, frame: 1200, tick: 4 }, g } };
const RUIM = { g: 0, b: 8 }, BOM = { g: 8, b: 0 }, governa = (s, g) => { const gov = g.gov.partilha = { mode: 'chefe', holders: [0] }; C.aplica(s, g, 'partilha', gov, [[0, 5], [1, 2], [2, 1]]); return gov.holders[0] };
{ // Chefe malquisto: nasce regra; aplicada, assume quem vem a seguir; depois de descansar pode voltar.
  const { s, g } = cena(RUIM); governa(s, g); for (let i = 0; i < 6 && !g.cargos?.partilha?.destituir; i++) { s.tick += 4; s.frame += 480; governa(s, g); C.minute(s) }
  assert(g.cargos?.partilha?.destituir, 'destituição votada'); s.frame += 480; assert.equal(governa(s, g), 1, 'cai e o segundo assume'); assert.equal(governa(s, g), 1, 'não volta logo'); assert(s.tot.cargo_destituido >= 1 && C.texto(s, g).length >= 1);
}
{ // Chefe benquisto e recente: ninguém propõe.
  const { s, g } = cena(BOM); governa(s, g); C.minute(s); assert(!g.cargos, 'sem queixa não há regra');
}
{ // Prazo: vence, reveza e a pessoa volta depois do descanso.
  const { s, g } = cena(BOM); g.cargos = { partilha: { prazo: 1200, fora: {} } }; assert.equal(governa(s, g), 0); s.frame += 1200; assert.equal(governa(s, g), 1, 'reveza'); s.frame += 1201; const x = governa(s, g); assert.equal(x, 0, 'volta depois do descanso');
}
{ // Sem mais ninguém que possa, o cargo não fica vazio.
  const { s, g } = cena(BOM); g.members = [0]; for (const a of s.all.slice(1)) a.group = 9; g.cargos = { partilha: { prazo: 1200, fora: {} } }; governa(s, g); s.frame += 1300; assert.equal(governa(s, g), 0, 'cargo não fica vazio');
}
{ // Veto: três decisões contra a maioria viram queixa e regra; com ela a decisão não vale; travou três vezes, cai.
  const { s, g } = cena(BOM); governa(s, g); for (const a of s.all) a.cul[4] = .3; for (let i = 0; i < 4; i++) assert.equal(C.veta(s, g, 'partilha', 2, 6, true, 'chefe'), true); C.minute(s);
  assert(g.cargos?.partilha?.vetar, 'veto votado'); assert.equal(C.veta(s, g, 'partilha', 4, 6, true, 'chefe'), true, 'com maioria vale'); for (let i = 0; i < 3; i++) assert.equal(C.veta(s, g, 'partilha', 2, 6, true, 'chefe'), false); assert(!g.cargos.partilha.vetar, 'travou três vezes, cai');
}
{ // Sorteio: só se pede quando o cargo gira entre os mesmos dois; o sorteado é alguém que pode.
  const { s, g } = cena(BOM); s.rng = () => .99; for (const a of s.all) a.cul[4] = .2; g.cargos = { partilha: { prazo: 1200, fora: {}, quem: [0, 1, 0] } }; governa(s, g); C.minute(s); assert(g.cargos.partilha.sortear, 'sorteio votado');
  s.frame += 1200; assert.equal(governa(s, g), 5, 'sorteado assume');
}
{ const { s, g } = cena(RUIM, { cargosRegra: 0 }); governa(s, g); C.minute(s); assert(!g.cargos && !g.mandatos, 'desligado') }
console.log('cena: OK');
const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')); let err = 0, chefes = 0; for (let f = 1; f <= +minutos * 120; f++) { E.advance(s); if (f % 120 === 0) { err = Math.max(err, Math.abs(s.stats.error || 0)); chefes += s.groups.filter(g => Object.values(g.gov || {}).some(x => x.mode === 'chefe')).length } }
assert(err < 1e-8); console.log('cargos: OK', JSON.stringify({ semente, minutos: +minutos, chefesPorMinuto: +(chefes / minutos).toFixed(1), ...C.summary(s) }), 'erro', err.toExponential(1));
