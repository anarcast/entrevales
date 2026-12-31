/* Ensaio de escolher o lugar da obra (CO-18, #783). Da raiz:  node ensaios/scripts/ensaio-lugar-obra.cjs <semente> <minutos>
   Para cada casa, duas pessoas diferentes escolhem o lugar da mesma obra: devem divergir às vezes, com razão legível, e sempre em chão firme. */
'use strict';
const vm = require('node:vm'), path = require('node:path'), raiz = path.join(__dirname, '..', '..'), [, , semente = 'rio', minutos = '8'] = process.argv;
const F = require(path.join(raiz, 'deploy', 'engine-source')).engineSource(), { World, Economy: E, LugarObra: L } = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy,LugarObra}})()');
const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); const s = E.create(cfg, W, World.random(semente + 'sim')), falhas = [], ok = (c, m) => { if (!c) falhas.push(m) };
let err = 0; for (let f = 1; f <= +minutos * 120; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } ok(err < 1e-8, 'estoque: ' + err);
const G = s.agents.filter(a => a.adult && !a.dead && a.cave), pref = (p, O) => O.map(o => [o, L.custo(s, p, 'arquivoColetivo', o).total]).reduce((x, y) => y[1] < x[1] - 1e-9 ? y : x)[0]; let pares = 0, difere = 0;
for (const a of G) { const base = { x: a.cave.x + 35, y: a.cave.y + 20 }, b = G.find(b => b !== a && b.cave !== a.cave && Math.hypot(b.cave.x - a.cave.x, b.cave.y - a.cave.y) < 300); if (!b) continue; const O = L.opcoes(s, a, [a, b], 'arquivoColetivo', base); pares++; if (pref(a, O) !== pref(b, O)) difere++;
  const x = L.escolhe(s, a, 'arquivoColetivo', { ...base, kind: 'spot', uid: 'x' }); ok(x.onde && x.kind === 'spot', 'escolha sem razão'); ok(x.onde.nome === 'casa' || W.bank(x.x, x.y) >= 25, 'dentro da água'); const t = L.texto(s, { porque: x.onde }); ok(t && !/undefined|NaN/.test(t), 'texto: ' + t) }
ok(difere > 0 && difere < pares, 'todos iguais ou todos diferentes: ' + difere + ' de ' + pares); const w = s.cfg.lugarObra; s.cfg.lugarObra = 0; const d = { x: 1, y: 2 }; ok(L.escolhe(s, G[0], 'arquivoColetivo', d) === d, 'desligado e mudou o lugar'); s.cfg.lugarObra = w;
console.log(semente, 'pares', pares, 'escolhem lugares diferentes', difere); if (falhas.length) { console.error('FALHAS:', [...new Set(falhas)].slice(0, 8)); process.exit(1) } console.log('tudo certo');
