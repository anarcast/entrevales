'use strict';
// OR-15 (#753): o quadro do fundo, em cena montada. Uso: node ensaios/scripts/ensaio-quadro.cjs [semente]
const vm = require('node:vm'), assert = require('node:assert'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,QuadroFundo,Objetivos,Social,Oficios};', g);
const { World, Economy: E, QuadroFundo: Q, Objetivos: X, Social } = g.e, seed = process.argv[2] || 'serra';
const cfg = { ...E.defaults(), seed, population: 24 }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim')); s.frame = 3600;
const L = s.agents.filter(a => a.adult && !a.pregnant).slice(0, 5), f = W.addFund(L[0].cave.x + 60, L[0].cave.y + 20); g.e.Oficios.initFund(s, f); f.built = true; f.level = 2; Social.founded?.(s, f);
for (const b of s.agents) { b.fund = null; b.group = -1 } for (const b of L) { b.fund = f.id; b.x = f.x; b.y = f.y; b.dentro = null; b.energy = 90; b.solidarity = .6; b.viveu = { defesa: .6 }; b.task = null; for (const c of L) if (c !== b) b.ties.set(c.id, .6) }
const [a, b, c] = L, R = () => { const x = Q.ler(s, f); return Object.fromEntries([...x.linhas, ['feito', x.feito]]) };
assert(R()['Quem come primeiro'].includes('ninguém tirou')); assert(R()['O que mudou'].includes('nada mudou')); assert(R()['O que se constrói'].includes('nada'));
f.stock.g = 10; f.quota = { cap: 1, min: 0 }; c.energy = 20; const tira = (x, q) => { f.stock.g -= q; Social.take(s, x, f, 'g', q) }; tira(a, 1); assert(R()['Quem come primeiro'].includes('só ' + a.name)); tira(b, 3); let r = R()['Quem come primeiro'];
assert(r.includes(a.name + ' foi quem tirou primeiro') && r.includes(b.name + ' 75%') && r.includes('sem tirar nada: ' + c.name), r); a.task = { kind: 'raid', site: f }; tira(a, 4); a.task = null; assert(R().feito.includes('50% foi saque'), R().feito);
X.reuniao(s, f, L); assert(R()['O que mudou'].includes('defesa')); for (const x of L) x.viveu.defesa = .45; a.task = { kind: 'guard', site: f }; const o = Q.ler(s, f).objetivos[0]; assert.equal(Math.round(100 * o.falta), 50); assert.deepEqual([...o.nisso], [a.name]); assert.equal(o.defende.length, 5); a.task = null;
b.planOrder = { fund: f.id, good: 'w', until: s.frame + 60 }; assert(Q.ler(s, f).pedidos[0].endsWith('a ' + b.name)); f.stock.g = 0; s.frame += 700; assert(R()['Quem come primeiro'].includes('ninguém tirou'));
const h = Q.painel(s, f); assert(!/undefined|NaN|\[object/.test(h)); cfg.quadroFundo = s.cfg.quadroFundo = 0; assert.equal(Q.painel(s, f), ''); console.log('ok', seed);
