/* MV-1 (#898): as perguntas ao mundo dão exatamente a resposta da fórmula antiga do rio. Da raiz: node ensaios/scripts/ensaio-perguntas-rio.cjs */
'use strict';
const vm = require('node:vm'), path = require('node:path'), F = require(path.join(__dirname, '..', '..', 'deploy', 'engine-source')).engineSource(), { World, Economy: E } = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy}})()');
let n = 0, erros = 0; const ok = c => { n++; if (!c) erros++ }, { abs, min, max } = Math;
for (const seed of ['rio', 'campo', 'vale']) {
  const W = World.make({ ...E.defaults(), seed, bridges: 2 }), r = World.random(seed + 't'), P = () => ({ x: 40 + r() * (W.w - 80), y: 30 + r() * (W.h - 60) }), cruz = [...W.bridges, ...W.fords];
  for (let k = 0; k < 3000; k++) {
    const p = P(), q = P(), y = min(W.h - 80, max(80, p.y)), l = W.lugarPonte(p);
    ok(W.distRio(p.x, p.y) === abs(p.x - W.river(p.y))); ok(W.outraMargem(p, q) === (W.side(p.x, p.y) !== W.side(q.x, q.y))); ok(l.x === W.river(y) && l.y === y);
    ok(W.travessiaPerto(l) === (W.bridges.some(b => abs(b.y - y) < 230) || W.fords.some(f => abs(f.y - y) < 180)));
    ok(W.travessias().reduce((v, c) => min(v, W.aoLongo(c, l)), 1e9) === cruz.reduce((v, c) => min(v, abs(c.y - y)), 1e9));
    const velho = [], novo = []; for (const dy of [0, 30, -30, 60, -60, 90, -90]) { const y = p.y + dy; if (y < 50 || y > W.h - 40) continue; const rx = W.river(y), s = p.x >= rx ? 1 : -1; for (let d = 10; d < 160; d += 6) velho.push(rx + s * d, y) }
    for (const m of W.beiras(p)) for (let d = 10; d < 160; d += 6) novo.push(m.x + m.nx * d, m.y + m.ny * d); ok(velho.length === novo.length && velho.every((v, i) => v === novo[i]));
  }
  for (const b of W.bridges) { const c = W.cabeceira(b); ok(c.x === b.x - (b.b - b.a) / 2 - 8 && c.y === b.y) } const a = W.addBridge({ x: 0, y: 700.4 }); ok(a.y === 700 && a.x === W.river(700));
}
console.log(n, 'conferências,', erros, 'erros'); process.exit(erros ? 1 : 0);
