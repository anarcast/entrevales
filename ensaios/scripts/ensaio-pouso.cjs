'use strict';
// CV-3 (#553): dar pouso, paga e vaga garantida; herança e casamento da caverna. Da raiz: node ensaios/scripts/ensaio-pouso.cjs [semente] [minutos naturais]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, Pouso: P, CavernaUso: C, Social: S, Life: L, Urbano: U } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Pouso,CavernaUso,Social,Life,Urbano}})()');
const cria = extra => { const cfg = { ...E.defaults(), seed: semente, cavernasEscassas: 1, cavernaPosse: 1, ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
{
  const s = cria(), [dona, hosp, outro, filho] = s.agents.filter(a => a.adult), c = s.world.caves.find(c => !c.camp) || s.world.caves[0]; assert(c, 'há caverna');
  Object.assign(c, { prof: 3, closed: null, status: null, dead: false, abandoned: false, owner: dona }); dona.cave = c;
  const poe = (a, dx) => { a.x = c.x + dx; a.y = c.y + 6; a.task = null; a.energy = 60 }; poe(dona, 4); poe(hosp, 10); poe(outro, 16);
  for (const a of s.agents) if (![dona, hosp, outro].includes(a)) { a.x += 5000 }
  hosp.cave = outro.cave = { camp: true, x: c.x + 900, y: c.y, stock: { ...c.stock }, kind: 'cave', uid: 'camp1', level: 0 }; dona.rep.set(hosp.id, { g: 9, b: 0 }); dona.rep.set(outro.id, { g: 0, b: 9 }); dona.solidarity = .9;
  const noite = L.isNight; for (let k = 0; k < 40 && !L.isNight(s); k++) s.frame += 60;
  assert(L.isNight(s), 'noite'); let op = null; P.options(s, dona, { V: { f: 1, g: 1, w: 1 }, work: t => .1 * t, consider: (o, v) => { op = { ...o, v } } }); assert(op && op.guest === hosp.id && op.v > 0, 'chama quem tem boa fama');
  assert.equal(P.finish(s, dona, op), 1); assert(P.convidado(s, hosp, c) && !P.convidado(s, outro, c)); assert.equal(S.access(s, hosp, c).resist, 0, 'a entrada se abre');
  hosp.stock.g = 1; P.chega(s, hosp, c); assert(hosp.lodge?.mode === 'rent' && hosp.lodge.cave === c); hosp.dentro = { caverna: c, nivel: 0 }; for (const k in c.stock) c.stock[k] = 0; hosp.x = c.x; hosp.y = c.y; const tot = hosp.stock.g + c.stock.g; U.lodged(s, hosp, c);
  assert(Math.abs(hosp.stock.g + c.stock.g - tot) < 1e-9 && c.stock.g > .29, 'aluguel passou de mão'); assert(c.vaga?.get(hosp.id) > s.frame, 'vaga garantida'); hosp.dentro = null;
  const cama = a => { a.task = { kind: 'sleep', phase: 'work', site: c } }; cama(dona); cama(filho); filho.x = c.x; assert(!C.canSleep(s, outro, c), 'o de fora não toma a vaga paga'); assert(C.canSleep(s, hosp, c), 'quem pagou tem lugar');
  hosp.task = { kind: 'sleep', phase: 'work', site: hosp.cave }; assert(C.canSleep(s, outro, c), 'dormiu fora: a vaga se solta');
  s.cfg.pouso = 0; assert.equal(P.reservados(s, outro, c), 0); console.log('cena: OK');
}
const s = cria(); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) }
assert(err < 1e-8); console.log('pouso: OK', JSON.stringify({ semente, minutos: +minutos, noites: s.tot.lodgingNights || 0, ...P.summary(s) }), 'erro', err.toExponential(1));
