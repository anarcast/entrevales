'use strict';
// TC-12 (#796): um poço dividido por dois grupos conforme o uso. Da raiz: node ensaios/scripts/ensaio-poco-dividido.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, PocoDividido: P, Agua: A } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,PocoDividido,Agua}})()');
const cria = () => { const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
{
  const s = cria(), G = s.agents.filter(a => a.adult).slice(0, 8), w = { uid: 'P9', kind: 'well', x: 700, y: 500, q: .4, q0: 1, users: new Map(), claims: new Map(), guards: new Set() }; s.wat.wells = [w]; s.pol.wars = [];
  G.forEach((a, i) => { a.group = i < 6 ? 1 : 2; a.x = 700 + i; a.y = 500; a.cave = { ...a.cave, x: 700, y: 500 }; a.solidarity = .5; a.task = null; w.users.set(a.id, s.frame) }); const a = G[0], b = G[6];
  let op = null; const ctx = { V: {}, work: t => .1 * t, travel: () => .02, consider: (o, v) => op = { ...o, v } }; P.options(s, a, ctx); assert(op && op.site.group === 2 && op.v > 0, 'procura o outro grupo');
  s.pol.wars = [{ a: 1, b: 2 }]; assert.equal(P.finish(s, a, op), 0, 'em guerra não'); s.pol.wars = []; assert.equal(P.finish(s, a, op), 1); assert.equal(w.divide.lados[1].parte, .75, 'parte conforme o uso'); assert.equal(w.divide.lados[2].parte, .25);
  assert(P.protege(s, b, w), 'o zelador não fecha a quem está no acordo'); const d0 = P.dever(s, b, w); for (let i = 0; i < 8; i++) P.limpou(s, a, w); assert(P.dever(s, b, w) > d0 && P.dever(s, a, w) === 0, 'o atrasado sente o dever');
  P.minute(s); assert(!P.fora(s, b, w)); s.frame += 10 * 120; for (const x of G) w.users.set(x.id, s.frame); P.minute(s); assert(P.fora(s, b, w) && !A.wellNear(s, b.cave, b) && A.wellNear(s, a.cave, a), 'sem limpar perde a vez');
  P.limpou(s, b, w); assert(!P.fora(s, b, w) && A.wellNear(s, b.cave, b), 'limpou, volta'); s.frame += 31 * 120; P.minute(s); assert.equal(w.divide, null, 'vence');
  w.q = .69; b.solidarity = 0; for (const x of G) w.users.set(x.id, s.frame); for (const x of G.slice(1, 6)) w.users.delete(x.id); P.finish(s, a, { site: b, poco: 'P9' }); assert(!w.divide && w.semAcordo > s.frame, 'o outro lado pode recusar'); console.log('cena: OK');
}
const s = cria(); let err = 0, dois = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) { err = Math.max(err, Math.abs(s.stats.error || 0)); for (const w of A.wells(s)) if ([...P.usos(s, w).values()].filter(n => n >= 2).length > 1) dois++ } } assert(err < 1e-8);
console.log('poço dividido: OK', JSON.stringify({ semente, minutos: +minutos, vivos: s.agents.filter(a => !a.dead).length, pocos: A.wells(s).length, minutosComDoisGrupos: dois, limpezas: s.tot.watTend || 0, ...P.summary(s) }), 'erro', err.toExponential(1));
