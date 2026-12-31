'use strict';
// MO-4 (#403): o moleiro que rouba no peso. Da raiz: node ensaios/scripts/ensaio-moleiro-peso.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, PesoMoinho: P, MoinhoTempo: T, Social: S } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,PesoMoinho,MoinhoTempo,Social}})()');
const cria = extra => { const cfg = { ...E.defaults(), seed: semente, ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena(betray, extra) {
  const s = cria(extra), [m, a, viz, dono] = s.agents.filter(x => x.adult), w = { uid: 'M9', type: 'moinho', done: true, x: 900, y: 600, corte: 1, madeira: 1, giro: 1, giroA: 0, builders: new Map([[dono.id, 5]]), owner: dono.id, moleiro: m.id, moleiroAte: 1e9 };
  s.works = [w]; for (const x of s.agents) { x.x += 5000; x.ties.clear(); x.rep.clear() } for (const x of [m, a, viz]) { x.x = 900; x.y = 610 } m.social.betray = betray; m.solidarity = .3; m.energy = 80; a.stock.gf = 0; const k = 'g'; a.stock[k] = 50; m.stock[k] = 0;
  return { s, m, a, viz, w, k, moe: () => { const t = a.stock[k] + m.stock[k]; T.used(s, w, a, k, 1); assert(Math.abs(a.stock[k] + m.stock[k] - t) < 1e-9, 'nada some'); } };
}
{ // Desonesto: leva mais que os 3%, é pego ao pesar, perde fama e posto.
  const c = cena(1); c.moe(); assert(c.m.stock.g > .035, 'tirou a mais'); const r0 = S.rel(c.a, c.m.id), v0 = S.rel(c.viz, c.m.id); let n = 1; while (!c.s.tot.peso_pego && n++ < 40) c.moe(); assert(c.s.tot.peso_pego === 1 && n > 2, 'pego, e não na primeira'); assert(S.rel(c.a, c.m.id) < r0 && S.rel(c.viz, c.m.id) < v0, 'má fama');
  assert(P.barrado(c.s, c.w, c.m) && c.w.moleiroAte <= c.s.frame, 'perdeu o posto'); c.w.moleiroAte = 1e9; assert(T.cut(c.s, c.w, c.a) > .03 && T.cut(c.s, c.w, c.viz) === .03, 'só o roubado conta com a perda'); c.s.frame += 21 * 120; assert(!P.barrado(c.s, c.w, c.m));
}
{ const c = cena(0); for (let i = 0; i < 20; i++) c.moe(); assert(Math.abs(c.m.stock.g - .6) < 1e-6 && !c.s.tot.peso_pego, 'honesto leva só a sua parte'); }
{ const c = cena(0); for (let i = 0; i < 40; i++) { c.w.corte = .2; c.moe() } assert(c.s.tot.peso_honesto > 0 && !c.s.tot.peso_pego && S.rel(c.a, c.m.id) > .5, 'suspeita injusta se desfaz e dá crédito') }
{ const c = cena(1); c.m.ties.set(c.a.id, 2); const x = P.vontade(c.s, c.m, c.a, { susp: 0 }); assert(x < P.vontade(c.s, c.m, c.viz, { susp: 0 }), 'tira menos de quem gosta') }
{ const c = cena(1, { moleiroPeso: 0 }); c.moe(); assert(Math.abs(c.m.stock.g - .03) < 1e-9, 'desligado') } console.log('cena: OK');
const s = cria(); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8);
console.log('moleiro: OK', JSON.stringify({ semente, minutos: +minutos, ...T.summary(s), ...P.summary(s) }), 'erro', err.toExponential(1));
