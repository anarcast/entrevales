'use strict';
// RF-23 (#740): chefe da partilha e planejador do fundo. Da raiz: node ensaios/scripts/ensaio-dois-cargos.cjs [semente] [minutos naturais]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, DoisCargos: D } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,DoisCargos}})()');
const BOM = { g: 9, b: 0 }, MAU = { g: 0, b: 9 };
const cena = (doChefe, laço, cfg = {}) => { // seis usam o fundo: 0 é o chefe, 1 planeja, `doChefe` dos demais seguem o chefe
  const all = [0, 1, 2, 3, 4, 5].map(id => ({ id, name: 'P' + id, adult: true, dead: false, group: 0, trust: .5, cul: [.5, .5, .5, .5, .5, .5], rep: new Map(), defer: { partilha: new Map() }, ties: new Map(), viveu: {} }));
  all[0].rep.set(1, laço); all[1].rep.set(0, laço); for (const b of all.slice(2)) { const h = b.id - 2 < doChefe; b.rep.set(0, h ? BOM : MAU); b.rep.set(1, h ? MAU : BOM); b.defer.partilha.set(0, 1) }
  return { s: { cfg, all, agents: all, events: [], tot: {}, frame: 1000, tick: 8, groups: [{ id: 0, gov: { partilha: { mode: 'chefe', holders: [0] } } }] }, f: { id: 0, group: 0 }, C: { planner: 1 }, all };
};
{ const { s, f, C, all } = cena(4, MAU); assert.equal(D.passa(s, f, C, all, all[1]), all[1]); assert(D.peso(s, C, all[2]) < .7 && D.peso(s, C, all[1]) === 1, 'quem segue o chefe ouve menos o plano'); assert(D.texto(s, C).includes('brigam'));
  s.frame += 720; assert.equal(D.passa(s, f, C, all, all[1]), null); assert(C.planner === null && D.fora(s, C, all[1]) && s.tot.dois_saiPlano === 1, 'planejador sai') }
{ const { s, f, C, all } = cena(0, MAU); D.passa(s, f, C, all, all[1]); s.frame += 720; assert.equal(D.passa(s, f, C, all, all[1]), all[1]); assert(all[3].defer.partilha.get(0) === .5 && all[3].defer.partilha.get(1) > 0 && s.tot.dois_saiChefe === 1, 'chefe perde a deferência') }
{ const { s, f, C, all } = cena(2, BOM); D.passa(s, f, C, all, all[1]); assert(C.dois.tipo === 'ajuda' && D.peso(s, C, all[2]) === 1) }
{ const { s, f, C, all } = cena(2, BOM); D.passa(s, f, C, all, all[0]); assert.equal(C.dois.tipo, 'mesma') }
{ const { s, f, C, all } = cena(4, MAU, { doisCargos: 0 }); D.passa(s, f, C, all, all[1]); assert(!C.dois, 'desligado') }
console.log('cena: OK');
const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')); let err = 0; const tipos = {};
for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) { err = Math.max(err, Math.abs(s.stats.error || 0)); for (const C of Object.values(s.cons?.F || {})) if (C.planner != null) { const k = C.dois?.tipo || 'só um cargo'; tipos[k] = (tipos[k] || 0) + 1 } } }
assert(err < 1e-8); console.log('dois cargos: OK', JSON.stringify({ semente, minutos: +minutos, minutosDePlano: tipos, ...D.summary(s) }), 'erro', err.toExponential(1));
