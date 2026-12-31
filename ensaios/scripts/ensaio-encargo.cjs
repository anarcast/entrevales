'use strict';
// OR-16 (#754): encargo, um formato só. Uso: node ensaios/scripts/ensaio-encargo.cjs [semente] [minutos de partida, 0 = só cenas]
const vm = require('node:vm'), assert = require('node:assert'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Encargo,Estratos,Social,Oficios};', g);
const { World, Economy: E, Encargo: X, Estratos, Social } = g.e, seed = process.argv[2] || 'serra', MIN = +(process.argv[3] ?? 12), FPM = 120;
function cena(x = {}) {
  const cfg = { ...E.defaults(), seed, population: 24, ...x }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim')); s.frame = 30 * FPM;
  const L = s.agents.filter(a => a.adult && !a.pregnant).slice(0, 4), f = W.addFund(L[0].cave.x + 60, L[0].cave.y + 20); g.e.Oficios.initFund(s, f); f.built = true; f.level = 2;
  for (const b of L) { b.fund = f.id; b.x = f.x + 400; b.y = f.y; b.solidarity = .5; b.strategy = { ...b.strategy, loyal: .5 }; b.traits = { ...b.traits, discipline: .5 }; b.contactHistory = new Map(); b.viveu = {}; b.cave.stock.g = 9 * (b.household || 1); b.lastV = { f: .5, w: .5, c: .5 }; for (const c of L) if (c !== b) b.ties.set(c.id, .6) } return { s, f, L };
}
const pede = (s, a, P, k = 'w', support = .9) => a.productionRequest = X.escreve(s, a, { good: k, support, contributors: 5, fund: a.fund }, { modo: 'plano', quem: P.id, falta: 4 }), de = (s, a) => X.estado(s, a, a.productionRequest);
const conf = (a, b, v) => { a.rep.set(b.id, v ? { g: 12, b: 0 } : { g: 0, b: 12 }); a.ties.set(b.id, v ? 1 : -1) };
// 1. O formato: cláusula de conduta e as quatro partes novas; a frase diz quem, o quê, onde, quanto e para quê.
{ const { s, f, L: [a, P] } = cena(); const o = pede(s, a, P); assert.equal(o.c.verb, 'do'); for (const k of ['falta', 'para', 'depois', 'vive']) assert(k in o); f.objetivos = [{ assunto: 'defesa', prazo: 'medio', sabem: new Set() }]; const t = X.frase(s, a, pede(s, a, P)); console.log(t); assert(t.includes(P.name) && t.includes('madeira') && t.includes('defesa') && t.includes('faltam uns 4')); s.cfg.encargo = 0; const v = { good: 'w' }; assert.equal(X.escreve(s, a, v, { modo: 'par' }), v); assert(!v.c) }
// 2. Aceitar, negociar, recusar.
{ const R = {}; const caso = (n, monta) => { const { s, f, L } = cena(), [a, P] = L; conf(a, P, true); monta(a, P); pede(s, a, P); R[n] = de(s, a); return { s, a } };
  caso('confia e nada lhe falta', () => {}); const N = caso('confia, mas a comida aperta', a => { a.lastV = { f: 3, w: .5, c: .4 } }); caso('não confia e precisa de outra coisa', (a, P) => { conf(a, P, false); a.lastV = { f: 1.5, w: .1, c: 1.6 } }); console.log(JSON.stringify(R)); assert.deepEqual(Object.values(R), ['aceito', 'negociado', 'recusado']);
  const { s, a } = N; assert(X.vale(s, a, a.productionRequest)); for (const k of E.FOOD) a.stock[k] = a.cave.stock[k] = 0; assert.equal(X.vale(s, a, a.productionRequest), null, 'negociado espera a comida') }
// 3. Só pesa na decisão de quem aceitou.
{ const { s, L: [a, P] } = cena(); conf(a, P, true); pede(s, a, P); const V = { ...a.lastV }; for (const k of E.KEYS) V[k] ??= .1; const v0 = V.w; Estratos.values(s, a, V); assert(V.w > v0); a.encargos.values().next().value.estado = 'recusado'; const U = { ...V, w: v0 }; Estratos.values(s, a, U); assert.equal(U.w, v0) }
// 4. Esquecer longe do fundo e de quem pediu; lembrar ao passar lá.
{ const { s, f, L: [a, P] } = cena(); conf(a, P, true); const t = {}; for (const d of [0, 1]) { a.encargos = null; a.traits.discipline = d; a.x = f.x + 400; let m = 0; for (; m < 20; m++) { pede(s, a, P); if (de(s, a) === 'esquecido') break; s.frame += FPM } t[d] = m } console.log('esquece em min, sem e com disciplina:', t[0], t[1]); assert(t[0] < t[1] && t[1] < 20); a.x = f.x; pede(s, a, P); assert.equal(de(s, a), 'aceito'); assert.equal(s.tot.enc_lembrou, 1) }
// 5. Quem não quer responder obedece como antes.
{ const { s, L: [a, P] } = cena({ encargoResposta: 0 }); conf(a, P, false); a.lastV = { f: 1.5, w: .1, c: 1.6 }; const o = pede(s, a, P); assert.equal(X.vale(s, a, o), o); assert(!a.encargos) }
// 6. Partida comum: as quatro respostas acontecem? Só relata; exige o livro de estoque fechado.
if (MIN) { const cfg = { ...E.defaults(), seed, population: 60 }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim')); let err = 0; const ex = new Set(); for (let i = 1; i <= MIN * FPM; i++) { E.advance(s); if (i % FPM === 0) { err = Math.max(err, Math.abs(s.stats.error || 0)); for (const a of s.agents) for (const x of X.de(s, a)) if (ex.size < 60) ex.add(x.modo + ': ' + x.texto) } } const m = {}; for (const x of ex) m[x.split(':')[0]] ??= x; console.log(seed, MIN + ' min', JSON.stringify(X.summary(s)), 'erro', err.toExponential(1)); console.log(Object.values(m).join('\n')); assert(err < 1e-8) }
console.log('ok', seed);
