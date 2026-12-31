'use strict';
// RF-1 (#713): depositar pelo que se viveu e votar a meta de reserva, em cenas montadas. Uso: node ensaios/scripts/ensaio-fundo-vivido.cjs [semente]
const vm = require('node:vm'), assert = require('node:assert'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,FundoVivido,Social,Oficios};', g);
const { World, Economy: E, FundoVivido: V } = g.e, seed = process.argv[2] || 'serra'; let err = 0;
// Um fundo pronto entre os usuários; todos conhecidos entre si.
function cena(extra = {}) {
  const cfg = { ...E.defaults(), seed, population: 24, relatoFundo: 0, ...extra }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim'));
  const L = s.agents.filter(a => a.adult && !a.pregnant).slice(0, 6), a = L[0], f = W.addFund(a.cave.x + 60, a.cave.y + 20); g.e.Oficios.initFund(s, f); f.built = true; f.level = 1; g.e.Social.founded?.(s, f);
  for (const b of L) { b.fund = f.id; b.x = f.x; b.y = f.y; b.energy = 90; for (const c of L) if (c !== b) { b.ties.set(c.id, .5); (b.contactHistory ??= new Map()).set(c.id, { last: s.frame, n: 5 }) } }
  return { s, f, a, L };
}
const rico = (s, a, q) => { for (const k of E.FOOD) for (const o of [a.stock, a.cave.stock]) { s.acc.lost[k] = (s.acc.lost[k] || 0) + (o[k] || 0); o[k] = 0 } s.econ.produce(s, a, 'f', q) };
const oferece = (s, a, f) => { let q = 0; a.fundoVivAt = 0; V.oferta(s, a, f, { shared: {} }, new Map(), (to, gs) => { for (const k in gs) q += gs[k] }); return q };
// 1. Quem tem sobra deposita; quem não tem, não.
{ const { s, f, a } = cena(); rico(s, a, 6); const q = oferece(s, a, f); assert(q > .1, 'sobra vai ao fundo'); rico(s, a, .8); assert.equal(oferece(s, a, f), 0); console.log('com 6 de comida oferece', q.toFixed(1)) }
// 2. Fundo que devolve atrai; fundo que falha afasta; quem viu estragar põe menos.
{ const r = {}; for (const [nome, faz] of Object.entries({ novo() { }, devolve(s, a, f) { V.pos(s, a, f, 'f', 2); for (let i = 0; i < 4; i++) V.foi(s, a, f, 'f', 1) }, falha(s, a, f) { V.pos(s, a, f, 'f', 2); for (let i = 0; i < 6; i++) V.foi(s, a, f, 'f', 0) } })) {
    const { s, f, a } = cena(); rico(s, a, 4); a.aperto = .3; faz(s, a, f); r[nome] = [oferece(s, a, f), V.conta(s, a, f).chance] }
  assert(r.devolve[0] > r.novo[0], 'devolver atrai'); assert(r.falha[0] < r.novo[0], 'falhar afasta'); console.log('oferta e confiança:', JSON.stringify(r)) }
{ const { s, f, a } = cena(); rico(s, a, 5); a.aperto = .3; const antes = oferece(s, a, f); a.fundoViv = new Map([[f.id, { dep: 0, rec: 0, foi: 0, veio: 0, guarda: 6 }]]); assert(oferece(s, a, f) < antes, 'viu estragar') }
// 3. Meta: só quem está lá vota; quem passou falta quer mais; fundo que falha baixa a meta; igual à atual, sem reunião.
{ const { s, f, L } = cena(), D = () => L.map(b => V.deseja(s, b, f)), soma = l => l.reduce((v, x) => v + x, 0); for (const b of L) { b.solidarity = .1; rico(s, b, 2) }
  for (const b of L) b.aperto = 0; const calmo = D(); for (const b of L) b.aperto = .9; const aflito = D(); assert(soma(aflito) > soma(calmo), 'falta pede mais ' + calmo + ' / ' + aflito);
  f.meta = null; V.vota(s, f); const alta = V.metaPorPessoa(s, f); for (const b of L) for (let i = 0; i < 9; i++) V.foi(s, b, f, 'f', 0); V.vota(s, f); assert(f.meta && f.meta.porPessoa < alta, 'fundo que falha perde a meta ' + alta + ' ' + f.meta?.porPessoa);
  const m = f.meta, n = s.tot.metaVotos; V.vota(s, f); assert.equal(f.meta, m); assert.equal(s.tot.metaVotos, n, 'sem motivo não se reúnem'); console.log('desejo calmo', calmo.join(' '), '| com falta', aflito.join(' '), '| meta', alta, '→', m.porPessoa) }
{ const { s, f, a } = cena(); f.stock.f = 2; assert.equal(V.deixa(s, a, f, 'f', 1), 0, 'sem combinado nada muda'); f.meta = { porPessoa: 1 }; const m = V.deixa(s, a, f, 'f', 1); assert(m > 0); f.stock.f = 14; assert.equal(V.deixa(s, a, f, 'f', 1), 0, 'acima do combinado é livre'); a.energy = 30; f.stock.f = 2; assert.equal(V.deixa(s, a, f, 'f', 1), 0, 'com fome leva'); console.log('tirar 1 abaixo do combinado pesa', m.toFixed(2)) }
{ const { s, f, L } = cena(); for (const b of L) { b.aperto = .9; b.x += 900 } V.vota(s, f); assert(!f.meta, 'longe não vota') }
// 4. Partida curta: depósito pela máquina normal e livro fechado.
{ const { s, f, a } = cena(); for (const b of s.agents) if (b.adult) s.econ.produce(s, b, 'f', 3); for (let i = 0; i < 240; i++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8, 'livro ' + err); console.log('2 min:', JSON.stringify(V.summary(s)), 'erro', err.toExponential(1)) }
console.log('ok', seed);
