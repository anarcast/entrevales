'use strict';
// RF-9 (#726): a prova dura até dar para comparar, e a regra tem data para rever. Rodar da raiz: node ensaios/scripts/ensaio-prova-dura.cjs
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path');
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const M = vm.runInThisContext('(function(){' + engineSource() + '\n;return {World,Economy,Conselhos}})()'), { World, Economy: E, Conselhos: K } = M;
const cfg = { ...E.defaults(), seed: 'rio' }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random('riosim'));
let err = 0; const roda = n => { for (let f = 0; f < n; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } };
roda(8 * 120);
const f = s.world.funds.filter(f => f.built && K.of(s, f)).sort((x, y) => K.of(s, y).mem.size - K.of(s, x).mem.size)[0], C = f && K.of(s, f);
assert(C && C.mem.size >= 3, 'fundo com três membros');
const membros = [...C.mem].map(id => s.all[id]), junta = () => { for (const a of membros) { a.x = f.x; a.y = f.y } };
const St = s.cons.stats;
// 1. Sem entradas nem saídas a prova não termina aos 6 minutos; no teto de 18 termina de qualquer jeito.
C.forced = false; C.goodRegimes = {}; C.revisao = {};
C.trial = { good: 'f', regime: 'fichas', current: 'livre', by: membros[0].id, delegated: false, voters: 3, until: s.frame, cost: 0, baseline: { f: 0, w: 0 }, desde: s.frame - 6 * 120, ent: 0, sai: 0 };
const antes = St.trialsExtended || 0; roda(120); assert(C.trial && St.trialsExtended > antes, 'prova estendida');
C.trial.desde = s.frame - 18 * 120; C.trial.until = s.frame; roda(120); assert(C.trial?.desde !== s.frame - 18 * 120 && !(C.trial && C.trial.good === 'f' && C.trial.until < s.frame), 'no teto termina');
// 2. Na data, a regra que ninguém quer cai, voltando à anterior.
C.trial = null; C.goodRegimes = { f: 'plano' }; C.planner = null; C.revisao = { f: { regime: 'plano', antes: 'livre', em: s.frame, vezes: 0, base: 99 } };
junta(); let caiu = St.reviewsDropped || 0; roda(120);
assert(St.reviewsDropped > caiu && !C.revisao.f && C.goodRegimes.f !== 'plano', 'regra ruim cai');
// 3. A que rende e é defendida fica, e ganha nova data.
C.trial = null; C.goodRegimes = { f: 'livre' }; C.revisao = { f: { regime: 'livre', antes: 'livre', em: s.frame, vezes: 0, base: -99 } }; // mesma utilidade: decide o que o bem rendeu
junta(); const fica = St.reviewsKept || 0; roda(120);
assert(St.reviewsKept > fica && C.revisao.f?.vezes >= 1 && C.revisao.f.em > s.frame && C.goodRegimes.f === 'livre', 'regra boa fica');
assert(err < 1e-8, 'conservação ' + err);
console.log('prova que dura: OK, erro', err.toExponential(1));
