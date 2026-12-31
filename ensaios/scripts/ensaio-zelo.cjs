/* Ensaio de cuidar do que foi feito e repartir o ganho (OR-21, #759). Da raiz:  node ensaios/scripts/ensaio-zelo.cjs <semente> <minutos> <0|1>
   Com 0, a digital tem de ser a de antes da peça. Com 1: quem se oferece, rodízio, ninguém; o conserto de passagem; a falha; quem trabalhou e não ganhou. */
'use strict';
const vm = require('node:vm'), path = require('node:path'), raiz = path.join(__dirname, '..', '..'), [, , semente = 'rio', minutos = '6', liga = '1'] = process.argv;
const F = require(path.join(raiz, 'deploy', 'engine-source')).engineSource(), M = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy,Works,Social,FundoGrupo,Zelo:typeof Zelo!=="undefined"?Zelo:null}})()'), { World, Economy: E, Social, FundoGrupo: G, Zelo: Z } = M;
const cfg = { ...E.defaults(), seed: semente, zelo: +liga }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')), falhas = [], ok = (c, m) => { if (!c) falhas.push(m) }; let err = 0;
for (let f = 1; f <= +minutos * 120; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) }
console.log('digital', [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame, s.rng().toFixed(12)].join('|'), '· erro', err); ok(err < 1e-8, 'estoque: ' + err);
if (!+liga) ok(!W.funds.some(f => f.zelo) && !Object.keys(s.tot).some(k => k.startsWith('zelo_')), 'desligado e mesmo assim agiu'); else {
  console.log(JSON.stringify(Z.summary(s))); const f = W.funds.find(f => f.built && f.landUid) || null;
  if (!f) console.log('sem fundo construído ainda: cenas puladas'); else {
    const l = s.objects.get(f.landUid), U = s.agents.filter(a => a.adult && !a.dead).slice(0, 4); s.wat = { wells: [], ditches: [], serial: 0 }; for (const o of W.funds) if (o !== f) o.built = false;
    const zera = (S, D, I) => { f.zelo = null; f.zeloTenta = 0; f.madeira = .5; for (const a of s.agents) if (a.fund === f.id) a.fund = null; for (const a of U) { a.fund = f.id; a.x = f.x + 5 * U.indexOf(a); a.y = f.y; a.energy = 90; a.hp = 100; a.dentro = null; a.task = null; a.solidarity = S; a.strategy = { ...a.strategy, discipline: D }; a.moralVec = { ...(a.moralVec || {}), equality: I }; a.zeloVale = null; a.colheu = null; a.rep.clear() } };
    // Quem se oferece; revezar; ninguém.
    zera(.3, .5, .2); U[1].solidarity = .9; Z.minute(s); ok(f.zelo?.razao === 'ofereceu' && Z.daVez(f) === U[1].id, 'não se ofereceu quem pensa nos outros'); ok(Z.peso(s, U[1], f, .3) > .7 && Z.peso(s, U[2], f, .3) < .3, 'peso: ' + Z.peso(s, U[1], f, .3) + ' ' + Z.peso(s, U[2], f, .3));
    zera(.5, .6, .8); Z.minute(s); ok(f.zelo?.razao === 'vez' && f.zelo.quem.length > 1, 'não revezaram: ' + JSON.stringify(f.zelo)); const v0 = Z.daVez(f); Z.fez(s, s.all[v0], f); ok(Z.daVez(f) !== v0, 'a vez não passou');
    f.depositors.clear(); f.saidas = []; zera(.3, .3, .2); Z.minute(s); ok(!f.zelo && f.zeloTenta > s.frame, 'cuidou quem não quis');
    // De passagem: madeira na mão, conta positiva, tempo pago. Longe ou sem compensar, não.
    const tenta = (v, x, w) => { zera(.3, .5, .2); U[0].solidarity = .7; Z.minute(s); const a = s.all[Z.daVez(f)]; a.stock.w = w; if (w < 1) a.cave.stock.w = 5; a.x = f.x + x; a.busyUntil = 0; Z.pesou(s, a, f, l, () => v); const m0 = a.stock.w + a.cave.stock.w; Z.every10(s); return { fez: f.madeira > .9, gastou: m0 - a.stock.w - a.cave.stock.w, tempo: a.busyUntil - s.frame } };
    const p = tenta(1, 20, 3), casa = tenta(1, 20, 0); ok(p.fez && Math.abs(p.gastou - 1) < 1e-9 && p.tempo === 36, 'passagem: ' + JSON.stringify(p)); ok(casa.fez && casa.tempo > 36, 'buscar em casa não custou tempo: ' + JSON.stringify(casa)); ok(!tenta(-1, 20, 3).fez && !tenta(1, 400, 3).fez, 'consertou sem compensar ou de longe');
    // Deixou apodrecer: quem vê confia menos, e o cuidado volta a ser de ninguém. Sempre sozinho: cansa.
    zera(.3, .5, .2); U[0].solidarity = .7; Z.minute(s); const r0 = Social.rel(U[1], U[0].id); f.madeira = .1; U[0].energy = 90; Z.minute(s); ok(!f.zelo && Social.rel(U[1], U[0].id) < r0, 'falhou e ficou por isso mesmo'); zera(.3, .5, .2); U[0].solidarity = .7; Z.minute(s); for (let i = 0; i < 3; i++) Z.fez(s, U[0], f); ok(!f.zelo && s.tot.zelo_cansou, 'não cansou');
    // Quem ergueu e não usou acredita menos na próxima; exige parte; prometido e não dado, cobra. Quem usou segue igual.
    zera(.8, .5, .8); const w = { type: 'templo', uid: 'WZ', x: f.x, y: f.y, done: true, starter: U[3].id, builders: new Map(U.map(a => [a.id, 1])), usou: new Map([[U[1].id, 2]]) }; w.prontaEm = s.frame - 9 * 120; Z.julga(s, w, w.starter, w.builders.keys()); const n = { type: 'templo', uid: 'WN', x: U[0].cave.x, y: U[0].cave.y, done: false, starter: U[3].id, builders: new Map() };
    ok(Z.fe(s, U[0], n) < 1 && Z.fe(s, U[1], n) === 1 && Z.fe(s, U[3], n) === 1, 'fé errada: ' + [0, 1, 3].map(i => Z.fe(s, U[i], n))); s.works.push(n); U[0].colheu = { n: 2, s: 0 }; for (const [a, b] of [[U[3], U[0]], [U[0], U[3]]]) a.rep.set(b.id, { g: 5, b: 0 }); Z.conversa(s, U[0], U[3]); ok(n.parte?.has(U[0].id) && Z.fe(s, U[0], n) === 1, 'exigiu parte e não foi ouvido');
    n.done = true; n.prontaEm = s.frame - 9 * 120; U[3].x = U[0].x; U[3].stock.f = 5; n.builders.set(U[0].id, 1); const c0 = s.econ.foodOf(U[0].stock), q0 = s.tot.zelo_pagou || 0; Z.julga(s, n, U[3].id, n.builders.keys()); ok(s.tot.zelo_pagou === q0 + 1 && s.econ.foodOf(U[0].stock) > c0, 'prometeu, não deu e não pagou'); s.works.splice(s.works.indexOf(n), 1); console.log(JSON.stringify(Z.texto(s, f)));
  }
}
if (falhas.length) { console.error('FALHAS (' + falhas.length + '):\n  ' + [...new Set(falhas)].slice(0, 12).join('\n  ')); process.exit(1) } console.log('tudo certo');
