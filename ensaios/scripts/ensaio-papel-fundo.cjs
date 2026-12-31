'use strict';
// RF-10 (#727): quinhão por papel. Da raiz: node ensaios/scripts/ensaio-papel-fundo.cjs [semente] [minutos]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3'] = process.argv;
const { World, Economy: E, Descontos: D, PapelFundo: P, Social, Oficios, Vigia } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Descontos,PapelFundo,Social,Oficios,Vigia}})()');
const cria = (x = {}) => { const cfg = { ...E.defaults(), seed: semente, ...x }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
function cena(x = {}) {
  const s = cria({ relatoFundo: 0, previdencia: 0, councils: 0, ...x }); s.frame = 3000; const L = s.agents.filter(a => a.adult && !a.pregnant).slice(0, 6), f = s.world.addFund(L[0].cave.x + 60, L[0].cave.y + 20); Oficios.initFund(s, f); f.built = true; f.level = 2; Social.founded?.(s, f);
  for (const b of L) { b.fund = f.id; b.x = f.x; b.y = f.y; b.energy = 90; b.age = Math.min(b.age, 25); b.task = null; b.group = -1; for (const c of L) if (c !== b) b.ties.set(c.id, .5) } f.group = -1; s.agents = L; f.quota = { cap: .1, min: 0 }; return { s, f, L };
}
const K = { gain: (k, q) => q }, regra = (f, o) => { f.desconto = {}; for (const t in o) f.desconto[t] = { parte: o[t], por: 0, sim: 4, votos: 6, desde: 0, rever: 1e9 } }, dep = (s, f, a, k, q) => { f.stock[k] += q; Social.put(s, a, f, k, q) }, perto = (x, y, m) => assert(Math.abs(x - y) < 1e-6, m + ': ' + x + ' ≠ ' + y);
{ // direito a tirar, dividido, e perdido quando se deixa o papel
  const { s, f, L: [a, b, c, d] } = cena(); regra(f, { guarda: .3, luta: .2 }); dep(s, f, d, 'g', 10); perto(D.tem(f, 'guarda', 'g'), 3, 'separou'); const comum = Social.allow(s, c, f, 'g'); assert(comum <= .5 + 1e-9, 'sem papel, só a cota do que é livre');
  a.task = { kind: 'guard', site: f }; b.task = { kind: 'duty', site: f }; P.minute(s); a.task = b.task = null; perto(Social.allow(s, a, f, 'g'), 1.5, 'metade para cada vigia'); c.army = 1; P.minute(s); perto(Social.allow(s, c, f, 'g'), 2, 'quem luta tira a sua');
  f.accessRule = { kind: 'access' }; f.quota = { cap: .1, min: 0 }; const v0 = s.acc.violations; Social.allow(s, a, f, 'g'); f.stock.g -= 1.5; Social.take(s, a, f, 'g', 1.5); perto(D.tem(f, 'guarda', 'g') + D.tem(f, 'luta', 'g'), 3.5, 'saiu da marca'); assert.equal(s.acc.violations, v0, 'não é quebra de regra'); assert(s.tot.papel_tirou === 1.5);
  f.accessRule = null; s.frame += 5 * 120; assert(Social.allow(s, b, f, 'g') < 1, 'deixou o papel, perdeu o direito'); assert(P.motivo(s, d, f, K) > .9, 'a parte guardada chama quem ainda não vigia'); f.separado.guarda = {}; assert.equal(P.motivo(s, d, f, K), 0, 'parte vazia não chama ninguém');
}
{ // votar a parte de um papel que alguém faz, e contestar quando esvazia
  const { s, f, L } = cena(); L[0].army = 1; P.minute(s); for (const a of L) { a.sentiu = {}; a.solidarity = .8 } L[0].sentiu = { luta: .9 }; for (const a of L) a.cave.stock.g = 20; D.reuniao(s, f); assert(f.desconto?.luta?.parte > 0, 'votou a parte da luta');
  regra(f, { luta: .3 }); for (const a of L) for (const k of s.econ.FOOD) { a.stock[k] = 0; a.cave.stock[k] = 0 } for (const k in f.stock) f.stock[k] = 0; P.minute(s); assert(f.desconto.luta.rever <= s.frame && s.tot.papel_contesta === 1, 'fundo vazio: pedem para rever');
}
{ const { s, f, L: [a, , , d] } = cena({ quinhaoPapel: 0 }); regra(f, { guarda: .3 }); dep(s, f, d, 'g', 10); a.task = { kind: 'guard', site: f }; P.minute(s); assert(Social.allow(s, a, f, 'g') <= .7 + 1e-9 && P.motivo(s, a, f, K) === 0, 'desligado') } console.log('cena: OK');
const s = cria(); let err = 0; const adota = {}; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) { err = Math.max(err, Math.abs(s.stats.error || 0)); for (const f of s.world.funds) for (const t in f.desconto || {}) if (P.PAPEIS.includes(t)) adota[t] = (adota[t] || 0) + 1 } } assert(err < 1e-8);
console.log('quinhão por papel: OK', JSON.stringify({ semente, minutos: +minutos, vivos: s.agents.filter(a => !a.dead).length, minutosComRegra: adota, ...P.summary(s) }), 'erro', err.toExponential(1));
