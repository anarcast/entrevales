'use strict';
// RF-23 (#740): um põe o grão, o outro guarda. Da raiz: node ensaios/scripts/ensaio-grao-guarda.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, GraoGuarda: G, Social, Oficios } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,GraoGuarda,Social,Oficios}})()');
const cria = () => { const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena() {
  const s = cria(); s.frame = 3000; const L = s.agents.filter(a => a.adult && !a.pregnant), a = L[0], b = L.find(x => x.cave !== a.cave), f = s.world.addFund(a.cave.x + 60, a.cave.y + 20); Oficios.initFund(s, f); f.built = true; f.level = 2; Social.founded?.(s, f); s.agents = [a, b];
  for (const x of s.agents) { x.fund = f.id; x.x = f.x; x.y = f.y; x.energy = 90; x.age = 25; x.task = null; x.wound = 0; x.solidarity = .5; for (const k in x.stock) x.stock[k] = x.cave.stock[k] = 0 } a.stock.g = 2; a.cave.stock.g = 9 * Math.max(1, a.household || 1); a.rep.set(b.id, { g: 9, b: 0 }); b.rep.set(a.id, { g: 9, b: 0 }); f.stock.g = 3; f.attacks = 3;
  const op = (x, k) => { let m = null; x.graoGAt = 0; G.options(s, x, { V: { f: 1 }, work: t => .1 * t, travel: () => .02, consider: (o, v) => { if (o.kind === k) m = { ...o, v } } }); return m?.v > 0 ? m : null }, tudo = () => s.econ.foodOf(f.stock) + s.econ.foodOf(a.stock) + s.econ.foodOf(b.stock); return { s, a, b, f, op, tudo };
}
{
  const { s, a, b, f, op, tudo } = cena(); assert.equal(G.finish(s, a, op(a, 'combinarGrao')), 1); const p = G.de(s, b); assert(p && p.A === a.id, 'trato'); assert.equal(op(b, 'guard'), null, 'só guarda depois que o outro pôs'); const t0 = tudo();
  assert.equal(G.finish(s, a, op(a, 'porGrao')), 1); assert(Math.abs(p.pos - 1.5) < 1e-9 && Math.abs(tudo() - t0) < 1e-9, 'pôs da mão'); assert(op(b, 'guard'), 'agora guarda'); const c0 = f.contas.get(a.id).balance; f.guards.add(b); G.minute(s); assert.equal(G.finish(s, b, op(b, 'receberGuarda')), 1); assert(Math.abs(s.econ.foodOf(b.stock) - .75) < 1e-9 && Math.abs(tudo() - t0) < 1e-9, 'recebe metade'); assert(Math.abs(c0 - f.contas.get(a.id).balance - .75) < 1e-9, 'sai da conta de quem pôs'); assert.equal(op(b, 'receberGuarda'), null, 'uma vez só');
  f.guards.delete(b); s.frame += 720; G.minute(s); assert(G.de(s, a) && s.tot.graoG_rodada === 1, 'rodada cumprida'); a.stock.g = 2; G.finish(s, a, op(a, 'porGrao')); const r = Social.rel(a, b.id); s.frame += 720; G.minute(s); assert(!G.de(s, a) && s.tot.graoG_quebra === 1 && Social.rel(a, b.id) < r, 'não guardou: acaba');
}
{ const { s, a, b, f, op } = cena(); G.finish(s, a, op(a, 'combinarGrao')); f.guards.add(b); const r = Social.rel(b, a.id); s.frame += 720; G.minute(s); assert(!G.de(s, b) && Social.rel(b, a.id) < r, 'não pôs: acaba') }
{ const { s, a, b, op } = cena(); b.rep.set(a.id, { g: 0, b: 9 }); b.cave.stock.g = 2 * Math.max(1, b.household || 1); a.cave.stock.g += 30; // com o que comer, a desconfiança decide
  G.finish(s, a, op(a, 'combinarGrao')); assert(!G.de(s, a) && s.tot.graoG_recusa === 1); s.cfg.graoGuarda = 0; a.semGrao = 0; assert.equal(op(a, 'combinarGrao'), null, 'desligado') } console.log('cena: OK');
const s = cria(); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8);
console.log('grão e guarda: OK', JSON.stringify({ semente, minutos: +minutos, vivos: s.agents.filter(a => !a.dead).length, ...G.summary(s) }), 'erro', err.toExponential(1));
