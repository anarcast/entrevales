'use strict';
// TC-12 (#796): a fumaça da oficina, a queixa e o que o dono faz. Da raiz: node ensaios/scripts/ensaio-incomodo.cjs [semente] [minutos] [chave 0|1]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3', chave = '1'] = process.argv;
const { World, Economy: E, Incomodo: I, Ferraria: F } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Incomodo,Ferraria}})()');
const cria = extra => { const cfg = { ...E.defaults(), seed: semente, ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena(ajusta = () => { }) {
  const s = cria(), [dono, v1, v2, longe] = s.agents.filter(a => a.adult), m = { id: 0, uid: 'F9', kind: 'smithy', x: 800, y: 600, owner: dono.id, group: -1, built: true, integrity: 1, open: true, users: new Map(), smelted: 0, forged: 0, claims: new Map(), guards: new Set() };
  s.fer.list = [m]; s.register(m); for (const a of s.agents) { a.x += 4000; a.solidarity = .5 } const casa = (a, dx) => { a.cave = { camp: true, kind: 'cave', x: 800 + dx, y: 600, stock: s.econ.bag(), uid: 'c' + dx }; a.x = 800 + dx; a.y = 600; a.energy = 80; a.hp = 100; a.fumaca = 0; a.task = null; a.ties.clear(); a.rep?.clear?.() };
  casa(dono, 5); casa(v1, 30); casa(v2, 45); casa(longe, 300); dono.solidarity = v1.solidarity = v2.solidarity = .5; s.agents = [dono, v1, v2, longe];
  const c = { s, dono, v1, v2, longe, m, queima(n) { for (let i = 0; i < n; i++) { dono.task = { kind: 'smelt', phase: 'work', site: m }; I.minute(s); s.frame += 120; v1.fumaca *= .8; v2.fumaca *= .8 } dono.task = null }, queixa() { v1.x = dono.x + 5; return I.finish(s, v1, { site: dono, oficina: 'F9' }) } };
  ajusta(c); return c;
}
{
  const c = cena(); const e = c.v1.energy, e2 = c.longe.energy; c.queima(12); assert(c.v1.energy < e && c.v2.energy < e && c.longe.energy === e2, 'só o vizinho respira'); assert(c.v1.incomodos.get('F9') > c.v2.incomodos.get('F9'), 'mais perto, mais fumaça'); assert(!c.dono.incomodos, 'quem é dono aceita a sua');
  let v = null; I.options(c.s, c.v1, { V: { f: 2 }, work: t => .1 * t, travel: () => .05, consider: (o, x) => v = x }); assert(v > 0, 'reclamar vale a pena');
  c.v1.fumaca = c.v2.fumaca = 0; assert.equal(c.queixa(), 1); assert.equal(c.m.trato.tipo, 'paga'); assert(c.m.trato.preco.get(c.v1.id) > c.m.trato.preco.get(c.v2.id), 'quem respira mais recebe mais');
  const n = c.s.pol.blood.length; c.queima(3); const d = c.s.pol.blood.filter(b => b.fumo === 'F9'); assert(c.s.pol.blood.length === n + 2 && d.every(b => b.due > 0), 'dívida no livro'); v = null; c.v1.queixaAt = 0; I.options(c.s, c.v1, { V: { f: 2 }, work: () => 0, travel: () => 0, consider: (o, x) => v = x }); assert.equal(v, null, 'espelho: quem recebe não reclama');
  for (const b of d) b.until = c.s.frame; I.minute(c.s); assert.equal(c.m.trato, null, 'calote derruba a licença');
}
{ const c = cena(c => { c.dono.solidarity = 1; for (const v of [c.v1, c.v2]) c.dono.ties.set(v.id, 2) }); c.queima(12); c.v1.hp = c.v2.hp = 40; c.queixa(); assert.equal(c.m.trato.tipo, 'para'); assert.equal(F.access(c.s, c.dono, c.m), 0, 'forja apagada'); c.s.frame += 31 * 120; I.minute(c.s); assert.equal(F.access(c.s, c.dono, c.m), 2, 'o pedido vence') }
{ const c = cena(c => { c.dono.solidarity = 1; c.m.integrity = .3; c.dono.stock.w = c.dono.stock.s = 3; for (const v of [c.v1, c.v2]) c.dono.ties.set(v.id, 2) }); c.queima(12); c.v1.hp = c.v2.hp = 40; c.queixa(); assert(c.m.dead, 'muda de lugar'); assert(!I.longe(c.s, c.dono, 820, 600) && I.longe(c.s, c.dono, 1500, 900) && I.longe(c.s, c.longe, 820, 600), 'só quem sabe evita as casas') }
{ const c = cena(c => { c.dono.solidarity = 0; c.dono.rep = new Map([[c.v1.id, { g: 0, b: 9 }], [c.v2.id, { g: 0, b: 9 }]]) }); c.queima(12); c.v1.hp = c.v2.hp = 40; c.queixa(); assert(!c.m.trato && !c.m.dead && c.v1.grudge.get(c.dono.id) > 0, 'não ligou: rancor') }
console.log('cena: OK');
const s = cria({ incomodo: +chave }); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8);
console.log('incômodo: OK', JSON.stringify({ semente, minutos: +minutos, chave: +chave, vivos: s.agents.filter(a => !a.dead).length, oficinas: s.fer.list.filter(m => !m.dead).length, erguidas: s.fer.list.length, fundiu: +(s.tot.ferSmelt || 0).toFixed(1), forjou: s.tot.ferForged || 0, ...I.summary(s) }), 'erro', err.toExponential(1));
