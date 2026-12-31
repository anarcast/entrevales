'use strict';
// CT-8 (#652): cobrar pelo uso e conservar (poço, ponte, oficina). Da raiz: node ensaios/scripts/ensaio-cobra-uso.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, CobraUso: C, Social } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,CobraUso,Social}})()');
const cria = () => { const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena(tipo) {
  const s = cria(); s.frame = 5000; const V = s.agents.filter(a => a.adult), d = V[0], fora = V.filter(b => b.cave !== d.cave && !(b.group >= 0 && b.group === d.group)).slice(0, 4), base = { uid: 'T9', x: 700, y: 600, owner: d.id, users: new Map(), dead: false, born: 0 }; let o;
  s.wat = { ...(s.wat || {}), wells: [] }; s.fer = { list: [], serial: 0 }; s.works = [];
  if (tipo === 'well') { o = { ...base, kind: 'well', q: 1, q0: 1 }; s.wat.wells.push(o) } else if (tipo === 'smithy') { o = { ...base, kind: 'smithy', integrity: 1 }; s.fer.list.push(o) } else { const br = { x: 700, y: 600, integrity: 1 }; s.world.bridges.push(br); o = { ...base, kind: 'work', type: 'ponte', done: true, bridge: br, builders: new Map([[d.id, 2], [fora[3].id, .3]]) }; s.works.push(o) }
  s.agents = [d, ...fora]; for (const b of s.agents) { b.x = 700; b.y = 600; b.energy = 80; b.task = null; b.solidarity = .3; b.ties.clear(); b.rep.clear(); b.cul[4] = .5; for (const k in b.stock) b.stock[k] = 0; b.stock.g = 2; b.stock.w = 2 } (d.strategy ??= {}).claim = .9;
  const op = (a, k) => { let m = null; a.cobraAt = 0; C.options(s, a, { V: { f: 1, w: .2 }, gain: (k, q) => q, work: t => .1 * t, travel: () => .02, consider: (x, v) => { if (x.kind === k) m = { ...x, v } } }); return m?.v > 0 ? m : null };
  const usa = () => { for (const b of fora) o.users.set(b.id, s.frame); C.minute(s) }, tudo = () => s.agents.reduce((v, a) => v + s.econ.foodOf(a.stock), 0); return { s, d, fora, o, op, usa, tudo };
}
for (const tipo of ['well', 'work']) {
  const { s, d, fora, o, op, usa, tudo } = cena(tipo), [bom, mau] = fora; bom.rep.set(d.id, { g: 20, b: 0 }); mau.rep.set(d.id, { g: 0, b: 20 }); assert.equal(op(d, 'cobrarUso'), null, 'sem uso não há o que cobrar'); usa(); const c = op(d, 'cobrarUso'); assert(c, tipo + ': quer cobrar'); assert.equal(op(bom, 'cobrarUso'), null, 'só quem fez cobra'); assert.equal(C.finish(s, d, c), 1);
  const t0 = tudo(), g = s.econ.foodOf(bom.stock), m = s.econ.foodOf(mau.stock); s.frame += 120; usa(); assert(s.econ.foodOf(bom.stock) < g && s.econ.foodOf(mau.stock) === m && Math.abs(tudo() - t0) < 1e-9, 'um paga na mão, o outro se recusa'); assert(s.tot.cobraUso_negou >= 1 && Social.rel(d, mau.id) < Social.rel(d, bom.id));
  if (tipo === 'work') assert(!o.cobra.usos.has(fora[3].id), 'quem ajudou a erguer não paga');
  const p = op(d, 'prometerCuidar'); assert(p, 'promete'); C.finish(s, d, p); const novo = fora[2]; novo.rep.clear(); if (tipo === 'well') o.q = .4; else o.bridge.integrity = .4; assert(op(d, tipo === 'well' ? 'tendwell' : 'mendbridge'), 'a palavra pesa em consertar');
  const r = Social.rel(bom, d.id); for (let i = 0; i < 7; i++) { s.frame += 120; C.minute(s) } assert(!o.cobra.cuida && s.tot.cobraUso_descumpriu === 1 && Social.rel(bom, d.id) < r, 'não conservou: perde a confiança');
  for (const b of fora) b.rep.set(d.id, { g: 0, b: 20 }); for (let i = 0; i < 13 && o.cobra.cobrando; i++) { s.frame += 120; usa() } assert(!o.cobra.cobrando && s.tot.cobraUso_largou === 1, 'mais recusas que pagamentos: desiste');
}
{ const { s, d, o, op, usa, tudo } = cena('smithy'); const t0 = tudo(); usa(); s.frame += 120; usa(); assert.equal(tudo(), t0, 'a taxa da oficina continua em ferraria.js'); const p = op(d, 'prometerCuidar'); assert(p); C.finish(s, d, p); o.integrity = .4; assert(op(d, 'tendsmithy')); s.cfg.cobraUso = 0; assert.equal(op(d, 'tendsmithy'), null, 'desligado') } console.log('cena: OK');
const s = cria(); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8);
const L = C.coisas(s); console.log('cobrar pelo uso: OK', JSON.stringify({ semente, minutos: +minutos, vivos: s.agents.filter(a => !a.dead).length, pocos: L.filter(o => o.kind === 'well').length, oficinas: L.filter(o => o.kind === 'smithy').length, pontes: L.filter(o => o.kind === 'work').length, ...C.summary(s) }), 'erro', err.toExponential(1));
