'use strict';
// AN-7 (#670): cada tipo de obra tem silhueta e etapas, a tela não escreve na obra, percebe avanço, fim e desabamento. Uso: node ensaios/scripts/ensaio-obra.cjs
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Works,Obra};', g);
const { World, Economy: E, Works, Obra: O } = g.e;
for (const k of Object.keys(Works.DESIGNS)) assert(O.TIPOS[k], 'sem silhueta: ' + k);
for (const k of Object.keys(O.TIPOS)) {
  let antes = 0; const vistas = new Set();
  for (let i = 0; i <= 200; i++) { const p = i / 200, n = O.quantas(k, p); assert(n >= antes, k); antes = n; vistas.add(O.etapa(k, p)) }
  const todas = ['marcação', 'base', 'estrutura', 'cobertura', 'pronta'], D = Works.DESIGNS[k]; // as pequenas, de uma tarefa só, podem pular uma etapa
  if (!D || D.collective || k === 'fundo') assert.deepEqual([...vistas], todas, k); else assert.deepEqual([...vistas], todas.filter(e => vistas.has(e)), k); assert.notEqual(O.etapa(k, .999), 'pronta', k);
}
assert.deepEqual({ ...O.sobra({ w: 4, s: 1 }, { w: 8, s: 2 }, .25) }, { w: .25, s: .25 }); assert.equal(O.sobra({ w: 4 }, { w: 8 }, .9).w, 0);
const cfg = { ...E.defaults(), seed: 'campo', population: 12 }, W = World.make(cfg), s = E.create(cfg, W, World.random('camposim'));
let chamadas = 0; const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => { chamadas++ }, set: (o, k, v) => (o[k] = v, true) });
const w = { kind: 'work', type: 'torre', x: 500, y: 500, done: false, prog: { h: 0 }, paid: {}, level: 0, builders: new Map([[s.agents[0].id, 1]]) }; for (const k in Works.DESIGNS.torre.cost) w.paid[k] = 0;
s.works.push(w); const foto = () => JSON.stringify([w, [...w.builders], s.frame, s.agents.map(a => [a.x, a.y, a.hp])]), quadro = t => { const f = foto(); const r = O.desenhar(c, w, t, s); O.depois(c, w, t, s); O.quadro(c, s, t); assert.equal(foto(), f, 'a tela escreveu na partida'); return r };
assert(quadro(0)); w.prog.h = Works.DESIGNS.torre.h * .6; for (const k in w.paid) w.paid[k] = Works.DESIGNS.torre.cost[k]; assert(quadro(100)); assert(quadro(300));
w.prog.h = Works.DESIGNS.torre.h * .95; quadro(5000); const conta = t => { const n = chamadas; quadro(t); return chamadas - n }; assert(conta(5500) > conta(5900 + 200), 'poeira da peça nova, que depois assenta'); let n0;
s.frame += 2000; w.done = true; assert.equal(quadro(7000), true, 'torre pronta usa a silhueta');
const w2 = { ...w, done: false, builders: new Map() }; s.works.push(w2); O.desenhar(c, w2, 9800, s); O.quadro(c, s, 9800); n0 = chamadas; O.quadro(c, s, 9900); assert.equal(chamadas, n0); s.works.pop(); O.quadro(c, s, 10500); assert(chamadas > n0, 'desaba');
O.fundo(c, { x: 1, y: 1, progress: { w: 1, s: 0, h: 0 } }, 0, s); O.vala(c, { a: { x: 0, y: 0 }, b: { x: 90, y: 0 }, done: 1, n: 3 }); O.monumento(c, { x: 1, y: 1, size: 2, prog: 1, need: 4 }, 0, s);
assert.equal(O.daTarefa({ task: { kind: 'construct', phase: 'work', design: 'poco' } }), 'poco'); assert.equal(O.daTarefa({ walking: true, task: { kind: 'construct', phase: 'work', design: 'poco' } }), null);
console.log('ensaio-obra: OK');
