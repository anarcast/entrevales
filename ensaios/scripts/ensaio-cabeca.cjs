'use strict';
// RF-14 (#731): a cabeça do planejador, em cenas montadas. Uso: node ensaios/scripts/ensaio-cabeca.cjs [semente]
const vm = require('node:vm'), assert = require('node:assert'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Cabeca,Social,Oficios,Conselhos,Relatos,Lang};', g);
const { World, Economy: E, Cabeca: X, Social, Relatos, Conselhos } = g.e, seed = process.argv[2] || 'serra', FPM = 120, nome = k => E.GOODS[k].name;
function cena(x = {}) {
  const cfg = { ...E.defaults(), seed, population: 24, previdencia: 0, ...x }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim')); s.frame = 10 * FPM;
  const L = s.agents.filter(a => a.adult && !a.pregnant).slice(0, 6), f = W.addFund(L[0].cave.x + 60, L[0].cave.y + 20); g.e.Oficios.initFund(s, f); f.built = true; f.level = 2; Social.founded?.(s, f);
  for (const b of L) { b.fund = f.id; b.group = -1; b.x = f.x; b.y = f.y; b.energy = 90; b.aperto = 0; b.rate = { f: .3, w: .3, c: .3, g: .3 }; b.lastV = { f: .4, g: .35, w: .5, c: .3, z: .2, s: .3 }; b.cul = Array(6).fill(.5); b.solidarity = .5; if (b.moralVec) b.moralVec.equality = .5; b.ideologyGoal = null; b.contactHistory = new Map(); for (const k in b.stock) b.stock[k] = 0 }
  s.cons.F[f.id] = { id: f.id, regime: 'plano', mem: new Set(L.map(a => a.id)), draw: {}, inflow: {}, load: .7, planner: L[0].id, hist: [] };
  for (const b of L) Relatos.observe(s, b, f, true); return { s, f, L, C: s.cons.F[f.id], K: ['f', 'g', 'w', 'c'] };
}
const intel = g.e.Lang.intel; g.e.Lang.intel = () => 1; // nas cenas todos se entendem; a partida do fim usa a língua de verdade
const viu = (s, P, b) => P.contactHistory.set(b.id, { last: s.frame, n: 1 }), dif = (c, P, Q) => X.diferenca(c.s, P, Q, c.f, c.C, c.L, c.K);
// 1. Mesmo fundo, mesma hora, planejadores diferentes: planos diferentes, e se sabe o traço.
{ const T = {}; const caso = (esperado, monta) => { const c = cena(); const [P, Q] = c.L; monta(c, P, Q); const d = dif(c, P, Q); T[esperado] = nome(d.um[0]) + ' × ' + nome(d.outro[0]) + ' (' + d.causa + ')'; assert.notEqual(d.um[0], d.outro[0], esperado); assert.equal(d.causa, esperado) };
  const cheio = c => { for (const k of ['f', 'g']) c.f.stock[k] = 0; c.C.draw = { w: .3, c: .3 } };
  caso('repartir', (c, P, Q) => { cheio(c); const b = c.L[2]; b.energy = 25; for (const x of [P, Q]) { viu(c.s, x, b); x.lastV = { ...x.lastV, w: 1.6 } } P.solidarity = .05; P.cul[3] = .05; Q.solidarity = .95; Q.cul[3] = .95 });
  caso('gosto', (c, P, Q) => { cheio(c); P.lastV = { ...P.lastV, w: 2 }; Q.lastV = { ...Q.lastV, c: 2 } });
  caso('medo', (c, P, Q) => { cheio(c); for (const x of [P, Q]) x.lastV = { ...x.lastV, w: 1.2 }; Q.aperto = .8 });
  caso('ideia', (c, P, Q) => { cheio(c); for (const x of [P, Q]) { x.lastV = { f: .1, g: .1, w: .5, c: .4 } } Q.ideologyGoal = { kind: 'rite', until: 1e9 } });
  caso('noticia', (c, P, Q) => { cheio(c); const b = c.L[2]; b.energy = 20; for (const x of [P, Q]) { x.lastV = { ...x.lastV, w: 1 }; x.solidarity = .7 } viu(c.s, Q, b); viu(c.s, P, c.L[3]) });
  console.log(JSON.stringify(T)) }
// 2. O vital que acabou não perde a vez para o supérfluo muito retirado. A harmonia de antes perdia.
{ const c = cena(), { s, f, L, C, K } = c, P = L[0]; f.stock.c = 1; f.stock.w = 5; C.draw = { c: 3 }; C.inflow = { f: .5, g: .5 }; for (const b of L) Relatos.observe(s, b, f, true); const Q = L[1]; Q.energy = 40; X.vazio(s, Q, f, 'f'); viu(s, P, Q); X.meet(s, Q, P);
  const O = k => ((f.stock[k] || 0) + (C.inflow[k] || 0)) / (3 * (C.draw[k] || 0) + .5), antes = K.slice().sort((x, y) => O(x) - O(y))[0], pede = X.decide(s, P, f, C, L, K); console.log('harmonia pediria', nome(antes) + '; a cabeça pede', pede.map(nome).join(', '), '·', C.pensa.topo[0].porque); assert.equal(antes, 'c'); assert(E.FOOD.includes(C.pensa.topo[0].k)); assert.equal(s.tot.cab_pedido, 1); const tx = X.texto(s, f); console.log('janela:', tx.map(x => x.join(': ')).join(' | ')); assert.equal(tx.length, 2) }
// 3. Só sabe do pedido quem ouviu; o pedido envelhece.
{ const { s, f, L } = cena(), [P, Q] = L; X.vazio(s, Q, f, 'f'); assert(!X.pedidos(s, P, f).f); X.meet(s, Q, P); assert(X.pedidos(s, P, f).f.has(Q.id)); assert(!X.pedidos(s, L[2], f).f); s.frame += 7 * FPM; assert(!X.pedidos(s, P, f).f) }
// 4. Medida que não melhora perde força; e com tudo farto ninguém pede nada.
{ const { s, f, L, C, K } = cena(), P = L[0]; P.lastV = { f: .1, g: .1, w: 1, c: .1 }; C.draw = { w: 1 }; for (let i = 0; i < 9; i++) { X.decide(s, P, f, C, L, K); s.frame += FPM; for (const b of L) Relatos.observe(s, b, f, true) } const r = P.cabeca.rende['pedir:w']; console.log('pedir madeira rendia .5, agora', r); assert(r < .5);
  s.frame++; for (const k of K) f.stock[k] = 40; C.draw = {}; P.idaVazia = null; Relatos.observe(s, P, f, true); assert.equal(X.decide(s, P, f, C, L, K).length, 0); assert.equal(C.pensa.ato, 'nada') }
// 5. Poucos assuntos por vez: menos quando a sobrecarga cresce.
{ const n = {}; for (const load of [.5, 1, 2]) { const { s, f, L, C, K } = cena(), P = L[0]; P.aperto = 1; C.load = load; P.lastV = { f: 2, g: 2, w: 2, c: 2 }; X.decide(s, P, f, C, L, K); n[load] = P.cabeca.feito.length } console.log('assuntos por sobrecarga', JSON.stringify(n)); assert(n[.5] >= n[1] && n[1] >= n[2] && n[2] >= 1) }
// 6. Partida com um fundo mantido no regime de plano, com a chave ligada e desligada. Só relata; exige o livro de estoque fechado.
g.e.Lang.intel = intel; if (process.argv[3] !== 'curto') for (const cabeca of [1, 0]) { const { s, f, L } = cena({ cabeca }); s.frame = 0; s.cons.F = {}; let err = 0, fome = 0, n = 0; for (let i = 1; i <= 1200; i++) { const C = s.cons.F[f.id]; if (C && !C.forced) { C.forced = true; C.regime = 'plano' } E.advance(s); if (i % 120 === 0) { err = Math.max(err, Math.abs(s.stats.error || 0)); for (const a of L) if (!a.dead) { n++; if (a.energy < 45) fome++ } } }
  console.log('10 min, cabeca', cabeca, JSON.stringify(X.summary(s)), 'ordens', s.cons.stats.orders, 'fome', (100 * fome / n).toFixed(0) + '%', 'erro', err.toExponential(1), JSON.stringify(s.cons.F[f.id]?.pensa?.topo || [])); assert(err < 1e-8) }
console.log('ok', seed);
