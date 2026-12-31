'use strict';
// RF-6 (#723): separar antes de repartir, em cenas montadas. Uso: node ensaios/scripts/ensaio-descontos.cjs [semente]
const vm = require('node:vm'), assert = require('node:assert'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Descontos,Social,Oficios,FundoGrupo};', g);
const { World, Economy: E, Descontos: D, Social } = g.e, seed = process.argv[2] || 'serra'; let err = 0;
function cena(x = {}) {
  const cfg = { ...E.defaults(), seed, population: 24, relatoFundo: 0, previdencia: 0, councils: 0, ...x }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim'));
  const L = s.agents.filter(a => a.adult && !a.pregnant).slice(0, 6), f = W.addFund(L[0].cave.x + 60, L[0].cave.y + 20); g.e.Oficios.initFund(s, f); f.built = true; f.level = 2; Social.founded?.(s, f);
  for (const b of L) { b.fund = f.id; b.x = f.x; b.y = f.y; b.energy = 90; b.age = Math.min(b.age, 25); for (const c of L) if (c !== b) b.ties.set(c.id, .5) } return { s, f, L };
}
const tudo = (s, a, k, q) => { s.econ.produce(s, a, k, q); a.stock[k] -= q; return q }, dep = (s, f, a, k, q) => { f.stock[k] += tudo(s, a, k, q); Social.put(s, a, f, k, q) }, regra = (f, o) => { f.desconto = {}; for (const t in o) f.desconto[t] = { parte: o[t], rever: 1e9, sim: 1, votos: 1 } };
// 1. A marca: quem não é do fim não conta com ela; quem é, conta; tirar gasta a marca; estrago também.
{ const { s, f, L: [a, b] } = cena(); f.quota = { cap: 1, min: 0 }; regra(f, { semente: .2, guarda: .1 }); dep(s, f, a, 'g', 10); assert(Math.abs(D.tem(f, 'semente', 'g') - 2) < 1e-9); const c = Social.allow(s, b, f, 'g'); assert(Math.abs(c - 7) < 1e-9, 'livre ' + c);
  f.guards.add(b); assert(Math.abs(Social.allow(s, b, f, 'g') - 8) < 1e-9, 'vigia conta com a sua'); f.stock.g -= 7.5; Social.take(s, b, f, 'g', 7.5); assert(Math.abs(D.tem(f, 'guarda', 'g') - .5) < 1e-9, 'gastou da sua'); assert(Math.abs(D.tem(f, 'semente', 'g') - 2) < 1e-9);
  const n = f.desconto; f.desconto = null; f.separado = null; assert.equal(Social.allow(s, b, f, 'g'), f.stock.g); f.desconto = n }
// 2. Voto: grupos com faltas diferentes separam coisas diferentes; quem nada sentiu nada separa; sem a falta, cai na revisão.
{ const sai = {}; for (const [nome, o] of Object.entries({ fartura: {}, fome: { seca: .8 }, roça: { semente: .9 }, cerco: { guarda: .6 } })) { const { s, f, L } = cena(); for (const a of L) { a.sentiu = { ...o }; a.cave.stock.f = 9 } for (let i = 0; i < 3; i++) D.reuniao(s, f); sai[nome] = Object.entries(f.desconto || {}).map(([t, d]) => t + ' ' + Math.round(100 * d.parte) + '%').join(' + ') || 'nada';
    if (nome === 'fome') { for (const a of L) a.sentiu = {}; s.frame += 13 * 120; D.reuniao(s, f); assert(!f.desconto.seca, 'caiu na revisão'); assert.equal(s.tot.desc_cai, 1) } }
  console.log(JSON.stringify(sai)); assert.equal(sai.fartura, 'nada'); assert.equal(new Set(Object.values(sai)).size, 4) }
{ const { s, f, L } = cena(); L[0].sentiu = { cuidado: .5 }; for (const a of L) { a.solidarity = .1; for (const k of E.FOOD) a.stock[k] = a.cave.stock[k] = 0 } D.reuniao(s, f); assert(!f.desconto?.cuidado, 'quem está apertado vota contra') }
// 3. Conserto com a madeira separada.
{ const { s, f, L: [a] } = cena(); regra(f, { conserto: .5 }); dep(s, f, a, 'w', 4); const l = { fund: f.id }; a.stock.w = 0; a.cave.stock.w = 0; f.madeira = .3; assert.equal(g.e.FundoGrupo.repair(s, a, l), 1); assert(f.madeira > .7); assert(Math.abs(D.tem(f, 'conserto', 'w') - 1) < 1e-9 && Math.abs(f.stock.w - 3) < 1e-9) }
// 4. SÓ RELATO, aceite não provado: a falta na safra seguinte não aparece, porque cada casa já guarda semente (a.seedKeep). (Plantar de fato ainda depende da escolha de cada um, que hoje raramente é a roça, #509): mesmo mundo, mesmo grão no fundo, com e sem semente separada; o grão livre se come.
{ const r = {}; for (const com of [0, 1]) { const { s, f, L } = cena({ councils: 0 }); f.quota = { cap: 1, min: 0 }; if (com) regra(f, { semente: .4 }); for (const a of L) { (a.crops ??= new Set()).clear(); a.crops.add('g'); a.planted = true; for (const k of ['g', 'f', 'y']) for (const o of [a.stock, a.cave.stock]) { s.acc.lost[k] += o[k] || 0; o[k] = 0 } s.econ.produce(s, a, 'm', 4) } // comida em casa: sem ela, a fome leva alguém a saquear a semente (visto em 30/12)
    dep(s, f, L[0], 'g', 8); const lotes = new Set(), M = new Set(L.map(a => a.id)); for (let i = 1; i <= 480; i++) { E.advance(s); for (const c of s.world.cells) if (c.crop && M.has(c.crop.planter)) lotes.add(c.uid + ':' + c.crop.sown); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } r[com ? 'com' : 'sem'] = { plantados: lotes.size, daParaPlantar: Math.floor(L.reduce((v, a) => v + (a.dead ? 0 : ['g', 'f', 'y'].reduce((q, k) => q + (a.stock[k] || 0) + (a.cave.stock[k] || 0), 0)), 0) / .3 + 1e-6) + Math.floor(D.tem(f, 'semente', 'g') / .3 + 1e-6), buscou: +(s.tot.desc_usou_semente || 0).toFixed(2), graoNoFundo: +f.stock.g.toFixed(2) } }
  console.log('4 min depois:', JSON.stringify(r), 'erro', err.toExponential(1)); assert(err < 1e-8); const n = x => x.plantados + x.daParaPlantar; console.log('lotes possíveis: sem', n(r.sem), 'com', n(r.com)); assert.equal(r.sem.buscou, 0) }
console.log('ok', seed);
