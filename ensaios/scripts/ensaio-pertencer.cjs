'use strict';
// OR-22 (#760): a porta do fundo. Um pedido aceito, um recusado e um à espera; quem espera não vota. Rodar da raiz: node ensaios/scripts/ensaio-pertencer.cjs
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path');
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const M = vm.runInThisContext('(function(){' + engineSource() + '\n;return {World,Economy,Conselhos,Pertencer,Social}})()'), { World, Economy: E, Conselhos: K, Pertencer: P } = M;
const cfg = { ...E.defaults(), seed: 'rio' }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random('riosim'));
let err = 0; const roda = n => { for (let f = 0; f < n; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } };
roda(10 * 120);
const [a, b, c, d, amigo, mau, neutro] = s.agents.filter(x => x.adult && !x.dead), f = { id: 0 }, velhos = [a, b, c, d];
for (const x of velhos) { x.solidarity = .2; for (const y of [amigo, mau, neutro]) x.rep.set(y.id, y === amigo ? { g: 9, b: 0 } : y === mau ? { g: 0, b: 9 } : { g: 1, b: 1 }) }
const C = { shareDraw: new Map([[d.id, .5], [neutro.id, .4], [amigo.id, .4], [mau.id, .4]]), shareDep: new Map(), porta: { regra: 'mora', em: s.frame, dentro: new Set(), pedidos: new Map() } };
assert(P.votam(s, f, C, velhos).length === 4 && C.porta.regra === 'aceito', 'porta adotada');
const todos = [...velhos, amigo, mau, neutro];
assert(P.votam(s, f, C, todos).length === 4, 'quem chega não vota');
s.frame += 120; const v = P.votam(s, f, C, todos), r = id => C.porta.pedidos.get(id)?.resposta;
assert(v.includes(amigo) && !v.includes(mau) && !v.includes(neutro), 'aceita o chegado: ' + [r(amigo.id), r(mau.id), r(neutro.id)]);
assert(r(mau.id) === 'recusado' && r(neutro.id) === 'espera', 'recusa e espera: ' + [r(mau.id), r(neutro.id)]);
s.frame += 9 * 120; assert(P.votam(s, f, C, todos).includes(neutro), 'sem resposta, vale aceito');
// Expulsão: quem pesa e tem má fama perde o voto; doente é poupado.
C.porta.dentro.add(mau.id); C.porta.pedidos.delete(mau.id); C.shareDraw.set(d.id, 0); mau.energy = 30; s.frame = C.porta.em; assert(P.votam(s, f, C, todos).includes(mau), 'com fome é ouvido e fica');
mau.energy = 90; mau.wound = 0; mau.ills = {}; s.frame = C.porta.em; assert(!P.votam(s, f, C, todos).includes(mau) && s.tot.dentro_expulso === 1, 'expulso');
s.cfg.pertencer = 0; assert(P.votam(s, f, C, todos) === todos, 'desligado');
s.cfg.pertencer = 1; roda(12 * 120); assert(err < 1e-8, 'conservação ' + err);
console.log('porta do fundo: OK', JSON.stringify(Object.fromEntries(Object.entries(s.tot).filter(([k]) => k.startsWith('dentro_')))), 'erro', err.toExponential(1));
