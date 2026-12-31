'use strict';
// CV-8 (#558): tampar, derrubar e reabrir cavernas, em cenas montadas. Uso: node ensaios/scripts/ensaio-tampa.cjs [semente]
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Tampa,Dentro,Social,Life};', g);
const { World, Economy: E, Tampa: T, Dentro, Social, Life } = g.e, seed = process.argv[2] || 'serra';
let err = 0;
function mundo(extra = {}) {
  const cfg = { ...E.defaults(), seed, cavernasEscassas: 1, cavernaPosse: 1, population: 24, ...extra }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim'));
  const c = W.caves[0], [a, b] = s.agents.filter(x => x.adult && !x.pregnant); return { s, c, a, b };
}
const anda = (s, min, f) => { for (let i = 0; i < min * 120; i++) { E.advance(s); f?.(); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } };
const poe = (x, c) => { x.x = x.px = c.x; x.y = x.py = c.y; x.task = null; x.queue.length = 0 };
const entra = (s, b, c) => { b.cave = c; poe(b, c); b.task = { kind: 'sleep', phase: 'work', site: c, elapsed: 0, dur: 1e4, t: 0 }; Dentro.frame(s); assert.equal(b.dentro?.caverna, c) };
// Desde a CV-2 (#370) só reivindica quem está na caverna, já esteve e a preparou.
const posse = (a, c) => { a.boca = c; a.cavePresence = new Map([[c.uid, 5]]); a.cavePrepared = new Map([[c.uid, 2]]) };
const ctx = o => ({ V: { s: .2, f: 1, g: 1 }, food: 3, work: t => .3 * t, travel: () => .1, access: () => ({ chance: 1, cost: 0, resist: 0 }), consider: (t, v) => { if (v > 0) o.push([t.kind, t.motivo, v]) } });
const opcoes = (s, a) => { const o = []; a.tampaAt = 0; T.options(s, a, ctx(o)); return o };
// 1. Motivos: urso perto de casa, bens guardados, inimigo; cada um sai da situação e some sem ela.
const achados = new Set();
{ const { s, c, a } = mundo(); s.econ.produce(s, a, 's', 3); poe(a, c); assert(!opcoes(s, a).length, 'sem motivo não tampa');
  c.status = 'hibernating'; a.cave.x = c.x + 200; a.cave.y = c.y; for (const [, m] of opcoes(s, a)) achados.add(m); assert(achados.has('urso')); c.status = null }
{ const { s, c, a } = mundo(); s.econ.produce(s, a, 's', 3); poe(a, c); posse(a, c); Social.claim(s, a, c, 6); a.boca = null; a.threat = .6; s.econ.produce(s, a, 'g', 3); c.stock.g += s.econ.draw(a.stock, 'g', 3);
  assert.equal(Social.owner(s, c)?.id, a.id); for (const [, m] of opcoes(s, a)) achados.add(m); assert(achados.has('esconder')) }
{ const { s, c, a, b } = mundo(); s.econ.produce(s, a, 's', 3); b.cave = c; poe(a, c); a.solidarity = .3; a.boldness = .8; assert(!opcoes(s, a).length); a.grudge.set(b.id, 5); for (const [, m] of opcoes(s, a)) achados.add(m); assert(achados.has('negar')) }
// 2. Tampar com gente dentro: fica preso, culpa, cava, sai; tudo volta e o livro fecha.
{ const { s, c, a, b } = mundo(); s.econ.produce(s, a, 's', 3); entra(s, b, c); s.econ.produce(s, b, 'g', 2); c.stock.g += s.econ.draw(b.stock, 'g', 2); const g0 = c.stock.g, ped = c.stock.s;
  poe(a, c); assert.equal(T.finish(s, a, { kind: 'tampar', site: c, t: .7, motivo: 'negar' }), 1); assert.equal(b.preso, c); assert((b.grudge.get(a.id) || 0) >= 2, 'rancor'); assert.equal(c.stock.s, ped + 3); assert(c.stock.g === g0);
  let saiu = 0, max = 0; anda(s, 8, () => { if (b.dead) return; if (b.preso) { max = Math.max(max, Math.hypot(b.x - c.x, b.y - c.y)); assert.equal(b.dentro?.caverna, c) } else saiu ||= s.frame });
  assert(saiu, 'cavou e saiu'); assert(max < 5, 'não atravessou a parede: ' + max); assert(!c.closed); assert.equal(s.tampaN, 0); console.log('preso saiu no minuto', (saiu / 120).toFixed(1)) }
// 3. Queda: sozinho demora muito mais; bens e morto ficam; quem fechou é o matador.
{ const { s, c, a, b } = mundo(); entra(s, b, c); poe(a, c); s.econ.produce(s, a, 'pw', 1); while (!c.closed) assert(T.finish(s, a, { kind: 'derrubar', site: c, t: 1.2, motivo: 'negar' }) === 1 && !a.dead);
  s.econ.produce(s, b, 'g', 1); const leva = b.stock.g, antes = c.stock.g; T.finish(s, b, { kind: 'cavar', site: c, t: .6 }); assert(c.closed.falta > 7);
  let quem; const d0 = s.tot.tampaMortos || 0; Life.die(s, b, 'fome'); quem = s.tot.tampaMortos - d0; assert.equal(quem, 1); assert(Math.abs(c.stock.g - antes - leva) < 1e-9, 'bens do morto ficam lá'); assert(c.closed); anda(s, 2); console.log('queda: falta', c.closed?.falta.toFixed(2)) }
// 4. De fora: parente que sabe quer cavar; ninguém mais começa tarefa ali.
{ const { s, c, a, b } = mundo(); s.econ.produce(s, a, 's', 3); entra(s, b, c); poe(a, c); T.finish(s, a, { kind: 'tampar', site: c, t: .7, motivo: 'negar' }); const p = s.agents.find(x => x.adult && !x.pregnant && x !== a && x !== b); poe(p, c); p.ties.set(b.id, .9); T.minute(s);
  assert(opcoes(s, p).some(([k]) => k === 'cavar')); assert(T.barra(p, { kind: 'store', site: c })); assert(T.barra(p, { kind: 'court', site: b })); assert(!T.barra(p, { kind: 'cavar', site: c })) }
// 5. Urso trancado não acorda; reaberta, volta à vida normal.
{ const { s, c, a } = mundo(); const n = s.world.animals.find(x => !x.dead); n.species = 'urso'; n.pen = null; n.wild = true; n.hibernating = true; n.hcave = c; c.status = 'hibernating'; s.econ.produce(s, a, 's', 3); poe(a, c);
  assert.equal(T.finish(s, a, { kind: 'tampar', site: c, t: .7, motivo: 'urso' }), 1); a.x = a.px = c.x + 400; anda(s, 6); assert(n.dead || !c.closed || n.hibernating, 'urso preso') }
assert(err < 1e-8, 'livro ' + err); console.log('ensaio-tampa: OK; motivos', [...achados].join(', '), '; erro', err);
