'use strict';
// Custo de combinar em tempo (custos.js, #645). Cena montada: o mesmo pacto com quem mora perto e fala igual e com quem mora longe e fala outra língua.
// Rodar da raiz: node ensaios/scripts/ensaio-custos-tratos.cjs
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Social,Lang,Custos};', g);
const { World, Economy: E, Lang, Custos: C } = g.e;
const cfg = { ...E.defaults(), seed: 'campo' }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random('camposim')); s.frame = 1200;
const [a, perto, longe, amigo] = s.agents.filter(x => x.adult);
for (const x of [a, perto, longe, amigo]) { x.group = -1; x.tratos = undefined; x.known = []; x.lang = a.lang; x.contactHistory = new Map(); x.opportunity = { frame: s.frame, base: .4, dur: 80 } }
const sit = (x, dx) => { x.cave = { ...a.cave, x: a.cave.x + dx, y: a.cave.y }; };
sit(perto, 60); sit(longe, 700); sit(amigo, 30);
longe.lang = Object.fromEntries(Object.entries(a.lang).map(([k, v]) => [k, v])); if (Array.isArray(a.lang)) longe.lang = a.lang.map(v => v + .6);
for (const [x, y] of [[a, perto], [a, amigo], [perto, amigo]]) { x.contactHistory.set(y.id, { n: 6, last: s.frame }); y.contactHistory.set(x.id, { n: 6, last: s.frame }) }
const AJUDA = [{ verb: 'aid' }], TROCA = [{ verb: 'give', res: 'g' }], V = { pago: .3, vem: .4 };
const custo = (b, k, c) => { const P = C.par(s, a, b), t = C.trato(s, P, k, c, c, V, V); return { total: t.a + t.falaA / 14, t, P } };
const r = {}; for (const [n, b] of [['perto', perto], ['longe', longe]]) for (const [k, c] of [['ajuda', AJUDA], ['troca', TROCA]]) { const x = custo(b, k, c); r[n + '_' + k] = x.total; console.log(n, k, x.total.toFixed(4), 'falar', x.t.quadros.toFixed(1), 'quadros; acompanhar', x.t.monitor.toFixed(4), 'cobrar', x.t.enforce.toFixed(4), 'entende', x.P.intel.toFixed(2), 'sabe de graça', x.P.livre.toFixed(2)) }
const dA = r.longe_ajuda - r.perto_ajuda, dT = r.longe_troca - r.perto_troca;
assert(dA > 0, 'ajuda mais cara longe'); assert(dT > 0 && dT < dA, 'diferença menor na troca');
// O grupo e o tipo de trato, sem experiência, não mudam nada.
const antes = custo(longe, 'ajuda', AJUDA).total; longe.group = a.group = 3; assert.equal(custo(longe, 'ajuda', AJUDA).total, antes); assert.equal(custo(longe, 'outro nome', AJUDA).total, antes); a.group = -1;
// Lembrança: falhas encarecem, valem também para o povo da pessoa, e boas experiências desfazem.
perto.group = 3; const p0 = C.recorda(s, a, perto, 'ajuda', 'falha', .3);
for (let i = 0; i < 4; i++) C.viu(s, a, longe, 'ajuda', false, 1);
const p1 = C.recorda(s, a, perto, 'ajuda', 'falha', .3), l1 = C.recorda(s, a, longe, 'ajuda', 'falha', .3); assert(l1 > p1 && p1 > p0, 'preconceito menor que a experiência direta');
C.conta(s, a, amigo); const o = C.recorda(s, amigo, longe, 'ajuda', 'falha', .3); assert(o > .3 && o < l1, 'ouvir pesa menos que viver');
C.conta(s, a, amigo); assert.equal(C.recorda(s, amigo, longe, 'ajuda', 'falha', .3), o, 'a mesma história não soma');
for (let i = 0; i < 12; i++) C.viu(s, a, perto, 'ajuda', true, 1); assert(C.recorda(s, a, perto, 'ajuda', 'falha', .3) < p1, 'desfeito por boa experiência');
s.frame += 200 * 120; assert(Math.abs(C.recorda(s, a, longe, 'ajuda', 'falha', .3) - .3) < .02, 'esquece');
for (let i = 0; i < 90; i++) C.viu(s, a, { id: 1000 + i, group: -1 }, 'x' + i, true, 1); assert(a.tratos.size <= 48);
console.log('custos dos tratos: OK');
