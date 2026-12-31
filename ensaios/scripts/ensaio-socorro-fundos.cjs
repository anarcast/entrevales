'use strict';
// RF-23 (#740): dois fundos que se socorrem. Da raiz: node ensaios/scripts/ensaio-socorro-fundos.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, SocorroFundos: F, Social: S } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,SocorroFundos,Social}})()');
const cria = () => { const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena(boa = true) {
  const s = cria(), P = s.agents.filter(a => a.adult).slice(0, 8), mk = (id, x) => { const f = { id, uid: 'Q' + id, kind: 'fund', x, y: 600, built: true, shelter: 0, stock: s.econ.bag(), claims: new Map(), guards: new Set() }; s.world.funds[id] = f; return f }, f = mk(0, 700), g = mk(1, 1000);
  s.agents = P; P.forEach((a, i) => { a.fund = i < 4 ? 0 : 1; a.x = i < 4 ? 700 : 1000; a.y = 600; a.task = null; a.solidarity = .6; a.aperto = .6; a.energy = 70; a.rep.clear(); a.ties.clear(); for (const k in a.stock) a.stock[k] = 0; a.socorroAt = 0 });
  for (const a of P) for (const b of P) if (a.fund !== b.fund) a.rep.set(b.id, boa ? { g: 6, b: 0 } : { g: 0, b: 6 });
  const tudo = () => [f, g, ...P].reduce((v, o) => v + s.econ.foodOf(o.stock), 0), op = a => { let m = null; a.socorroAt = 0; F.options(s, a, { V: { f: 1 }, work: t => .1 * t, travel: () => .05, consider: (o, v) => { if (v > (m?.v ?? 0)) m = { ...o, v } } }); return m };
  const faz = (a, o) => { a.x = o.site.x; a.y = o.site.y; return F.finish(s, a, o) }; return { s, f, g, P, a: P[0], b: P[4], tudo, op, faz };
}
{ const c = cena(false); assert.equal(c.op(c.a), null, 'não procura quem tem má fama'); c.faz(c.a, { kind: 'combinarSocorro', site: c.b }); assert(!F.entre(c.s, c.f, c.g) && c.s.tot.socorro_recusa === 1, 'sem confiança, não') }
{
  const c = cena(); c.f.stock.g = 1; let o = c.op(c.a); assert.equal(o?.kind, 'combinarSocorro'); assert.equal(c.faz(c.a, o), 1); const p = F.entre(c.s, c.f, c.g); assert(p, 'acordo');
  c.f.stock.g = 8; c.g.stock.g = 0; const t = c.tudo(); o = c.op(c.a); assert.equal(o?.kind, 'levarSocorro'); assert.equal(c.faz(c.a, o), 1); assert(Math.abs(c.f.stock.g - 6) < 1e-9 && Math.abs(c.a.stock.g - 2) < 1e-9 && Math.abs(c.tudo() - t) < 1e-9, 'metade da sobra, na mão');
  assert.equal(c.op(c.P[1]), null, 'um por vez'); o = c.op(c.a); assert.equal(o?.kind, 'entregarSocorro'); c.faz(c.a, o); assert(Math.abs(c.g.stock.g - 2) < 1e-9 && p.deu[0] === 2 && Math.abs(c.tudo() - t) < 1e-9, 'entregue');
  c.g.stock.g = 9; c.f.stock.g = 0; F.minute(c.s); c.s.frame += 6 * 120; const r = S.rel(c.a, c.b.id); F.minute(c.s); assert(!F.entre(c.s, c.f, c.g) && c.s.tot.socorro_quebra === 1 && S.rel(c.a, c.b.id) < r, 'espelho: quem não retribui perde o acordo');
}
{ const c = cena(); c.f.stock.g = 1; c.faz(c.a, c.op(c.a)); c.f.stock.g = 8; c.faz(c.a, c.op(c.a)); c.a.stock.g = 0; const r = S.rel(c.P[1], c.a.id); c.s.frame += 7 * 120; F.minute(c.s); assert(!c.a.levaSocorro && c.s.tot.socorro_faltou === 1 && S.rel(c.P[1], c.a.id) < r, 'comeu no caminho: má fama') } console.log('cena: OK');
const s = cria(); let err = 0, dois = 0, falta = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) { err = Math.max(err, Math.abs(s.stats.error || 0)); const L = s.world.funds.filter(f => f.built).map(f => [F.usam(s, f).length, s.econ.foodOf(f.stock)]).filter(x => x[0]); if (L.length > 1) dois++; if (L.some(x => x[1] / x[0] > 1) && L.some(x => x[1] / x[0] < .4)) falta++ } } assert(err < 1e-8);
console.log('socorro: OK', JSON.stringify({ semente, minutos: +minutos, vivos: s.agents.filter(a => !a.dead).length, minComDoisFundos: dois, minUmComSobraOutroSem: falta, ...F.summary(s) }), 'erro', err.toExponential(1));
