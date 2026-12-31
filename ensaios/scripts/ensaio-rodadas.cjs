'use strict';
// TC-11 (#795): rodadas gastam tempo, quem pede a mais sem explicar é cortado, e o grupo pode parar antes de fechar. Da raiz: node ensaios/scripts/ensaio-rodadas.cjs
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path');
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const M = vm.runInThisContext('(function(){' + engineSource() + '\n;return {World,Economy,Conselhos,Rodadas}})()'), { World, Economy: E, Conselhos: K, Rodadas: R } = M;
const s0 = { cfg: {}, frame: 0, tot: {} }, p = (solidarity, extra) => ({ solidarity, energy: 80, household: 1, traits: { discipline: .9 }, ...extra });
const esperto = p(.1), doente = p(.1, { ills: { gripe: .5 } }), outro = p(.8);
assert(R.parte(s0, esperto, [esperto, outro], 0) === 1.5 && R.parte(s0, esperto, [esperto, outro], 1) === 1.1, 'cobrado, corta');
assert(R.parte(s0, doente, [doente, outro], 3) === 1.5, 'doença explica');
assert(R.parte(s0, esperto, [esperto, p(.8, { traits: { discipline: .2 } })], 3) === 1.5, 'ninguém cobra, leva mais');
assert(R.paciencia(s0, [p(.5, { energy: 30 }), p(.5)]) === 3 && R.paciencia(s0, [p(.5), p(.5)]) === 6, 'fome encurta');
const cfg = { ...E.defaults(), seed: 'rio' }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random('riosim'));
let err = 0; const roda = n => { for (let f = 0; f < n; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } };
roda(8 * 120);
for (let m = 0; m < 12; m++) { for (const f of s.world.funds) { const C = f.built && K.of(s, f); if (C) { C.forced = true; C.regime = 'jfi'; C.goodRegimes = {}; C.trial = null } } roda(120) }
assert(s.tot.rodada_planos > 0 && s.tot.rodada_fala > 0, 'houve rodadas com fala ' + JSON.stringify(s.tot));
assert(err < 1e-8, 'conservação ' + err);
console.log('rodadas: OK', JSON.stringify(Object.fromEntries(Object.entries(s.tot).filter(([k]) => k.startsWith('rodada_')))), 'erro', err.toExponential(1));
