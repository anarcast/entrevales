'use strict';
// CO-19 (#784): ver por dentro de um lugar. Uso: node ensaios/scripts/ensaio-mostra-lugar.cjs [semente]
const vm = require('node:vm'), assert = require('node:assert'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,MostraLugar,LugarFim,Lugares,Works};', g);
const { World, Economy: E, MostraLugar: M, LugarFim, Lugares, Works } = g.e, seed = process.argv[2] || 'serra', cfg = { ...E.defaults(), seed, population: 40 }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim')); for (let i = 0; i < 360; i++) E.advance(s);
const esc = t => String(t).replace(/</g, '&lt;'), limpo = h => { assert(!/undefined|NaN|\[object|null/.test(h), h); return h }, a = s.agents.find(a => a.adult && Lugares.dono(s, a.cave)?.id === a.id) || s.agents[0], c = a.cave;
// Todo lugar que existe responde às quatro perguntas, sem buraco no texto.
let n = 0; for (const o of Lugares.objects(s)) { const h = M.painel(s, o, esc); if (o.kind === 'fund') { assert.equal(h, ''); continue } for (const q of ['Para que serve', 'O que falta', 'Quem manda', 'Por que rende ou não', 'Por dentro']) assert(h.includes(q)); limpo(h); n++ } assert(n > 5);
// Para que serve: o fim, com quem disse.
LugarFim.fez(s, a, 'tratar', c, []); const L = s.lugarFins.get(LugarFim.chave(c)); L.fim = { ato: 'tratar', origem: 'dono', por: a.id, desde: s.frame }; LugarFim.sabe(s, a, L, 'tratar'); assert(M.ler(s, c).serve.includes('quem disse foi o dono, ' + a.name)); console.log(M.ler(s, c));
// O ganho dito é o mesmo que o jogo aplica.
const k = Lugares.conta(s, c); assert.equal(k.fator, Lugares.passo(s, a, 'tratar', c)); assert(Math.abs(1 - k.deEstante - k.deFuncoes - k.fator) < 1e-12);
// Obra: diz o material que falta.
const w = { id: 77, uid: 'w77', kind: 'work', type: 'templo', x: c.x + 40, y: c.y, level: 0, done: false, dead: false, paid: { w: 3, s: 0 }, prog: { h: 0 }, builders: new Map(), consStock: null }; const x = M.ler(s, w); assert(x.falta.includes('5 de madeira') && x.falta.includes('8 de pedra'), x.falta); assert(x.rende.includes('em obra')); console.log(x.falta);
// Desenhar não mexe na partida nem quebra; desligado, nada aparece.
const antes = JSON.stringify([s.frame, s.agents.map(a => [a.x, a.y, a.energy]), s.tot]); let q = 0; const ctx = new Proxy({}, { get: (t, p) => p in t ? t[p] : () => { q++ }, set: (t, p, v) => { t[p] = v; return true } }); M.desenha(ctx, s, () => true, 1000); assert(q > 0); assert.equal(JSON.stringify([s.frame, s.agents.map(a => [a.x, a.y, a.energy]), s.tot]), antes);
s.cfg.mostraLugar = 0; assert.equal(M.painel(s, c, esc), ''); q = 0; M.desenha(ctx, s, () => true, 0); assert.equal(q, 0); console.log('ok', seed);
