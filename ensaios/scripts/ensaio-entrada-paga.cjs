'use strict';
// OR-22 (#760): "traga sua parte" e sair levando o que pôs. Da raiz: node ensaios/scripts/ensaio-entrada-paga.cjs [semente] [minutos naturais]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '6'] = process.argv;
const { World, Economy: E, Pertencer: P, Social: S } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Pertencer,Social}})()');
const cria = () => { const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
{ // Cena montada, sem avançar o mundo.
  const s = cria(), f = { id: 0, kind: 'fund', built: true, x: 500, y: 500, level: 0, group: -1, stock: Object.fromEntries(s.econ.KEYS.map(k => [k, k === 'f' ? 8 : 0])), quota: { cap: 1, min: 0 }, guards: new Set(), depositors: new Map(), contas: new Map() }; s.world.funds = [f];
  const [a, b, c, d, novo, pobre] = s.agents.filter(x => x.adult && !x.dead), velhos = [a, b, c, d], todos = [...velhos, novo, pobre];
  for (const x of velhos) { x.solidarity = .2; for (const y of [novo, pobre]) x.rep.set(y.id, { g: 1, b: 1 }) }
  for (const x of todos) { x.energy = 90; x.wound = 0; x.ills = {} } pobre.energy = 30;
  const C = { shareDraw: new Map([[novo.id, .4], [pobre.id, .4]]), shareDep: new Map(), porta: { regra: 'aceito', em: 1e9, dentro: new Set(velhos.map(x => x.id)), pedidos: new Map() } };
  P.votam(s, f, C, todos); s.frame += 120; P.votam(s, f, C, todos); const r = x => C.porta.pedidos.get(x.id)?.resposta;
  assert.deepEqual([r(novo), r(pobre)], ['traga', 'espera'], 'a quem tem fome não se cobra'); assert.equal(novo.entrada.falta, 2);
  for (const k in novo.stock) novo.stock[k] = 0; novo.stock.f = 6; const env = []; P.oferta(s, novo, { shared: {} }, new Map(), (to, g) => env.push([to, g])); assert(env[0][0] === f && env[0][1].f > .5 && env[0][1].f <= 2, 'leva só a parte, da sobra');
  novo.entrada && f.depositors.set(novo.id, 2); s.frame += 480; assert(P.votam(s, f, C, todos).includes(novo) && !novo.entrada && s.tot.dentro_pagou === 1, 'trouxe, entrou');
  s.frame += 480; assert(P.votam(s, f, C, todos).includes(pobre), 'quem tinha fome entrou sem pagar');
  // Voto da saída: três têm mais guardado que os outros; um se muda, busca só o seu, e sem estoque para todos recebe em proporção.
  for (const [x, v] of [[a, 5], [b, 5], [c, 5], [d, 5], [novo, 0], [pobre, 0]]) { f.contas.set(x.id, { in: v, out: 0, balance: v, ration: 0 }); x.solidarity = .2 }
  C.porta.em = s.frame; P.votam(s, f, C, todos); assert(C.porta.leva, 'voto da saída'); const antes = a.cave; a.cave = { x: f.x + 3000, y: f.y, stock: antes.stock }; const reach = s.world.reach; s.world.reach = (p, q) => p === a.cave ? 3000 : reach.call(s.world, p, q);
  P.votam(s, f, C, todos.slice(1)); assert(!C.porta.dentro.has(a.id) && s.tot.dentro_levaDireito === 1); assert(Math.abs(P.devido(s, f, a, 'f', f.stock) - 5 * 8 / 20) < 1e-9, 'em proporção'); assert(P.devido(s, f, b, 'f', f.stock) === null);
  assert(Math.abs(S.allow(s, a, f, 'f') - 2) < 1e-9 || f.guards.size, 'o fundo deixa tirar'); f.contas.get(a.id).balance = 0; P.votam(s, f, C, todos.slice(1)); assert(s.tot.dentro_levou === 1 && P.devido(s, f, a, 'f', f.stock) === null, 'levou e acabou');
  s.world.reach = reach; console.log('cena: OK');
}
const s = cria(); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) }
assert(err < 1e-8); console.log('entrada paga: OK', JSON.stringify({ semente, minutos: +minutos, tirou: s.tot.saida_saida || 0, ...Object.fromEntries(Object.entries(s.tot).filter(([k]) => k.startsWith('dentro_'))) }), 'erro', err.toExponential(1));
