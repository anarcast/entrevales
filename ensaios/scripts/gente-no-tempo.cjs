/* Gente ao longo do tempo, no mapa antigo ou no novo. Da raiz: node ensaios/scripts/gente-no-tempo.cjs <semente> <minutos> ['{"mundo":2}']
   A cada 12 min: vivos, mulheres em idade fértil, nascidos, mortos por causa, e quantos adultos férteis têm par possível a menos de 300. */
'use strict';
const vm = require('node:vm'), path = require('node:path'), F = require(path.join(__dirname, '..', '..', 'deploy', 'engine-source')).engineSource(), { World, Economy: E } = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy}})()');
const [, , semente = 's1', minutos = 120, extra = '{}'] = process.argv, cfg = { ...E.defaults(), seed: semente, ...JSON.parse(extra) }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); const s = E.create(cfg, W, World.random(semente + 'sim')), n0 = s.all.length, passo = 12 * 120;
let nasc = 0, mort = {}; const L = [];
for (let f = 1; f <= +minutos * 120; f++) {
  E.advance(s); if (f % passo) continue; const M = {}; for (const a of s.all) if (a.dead) { const c = String(a.cause).split(':')[0]; M[c] = (M[c] || 0) + 1 } const dm = {}; for (const c in M) if (M[c] - (mort[c] || 0)) dm[c] = M[c] - (mort[c] || 0); mort = M; const n = s.all.length - n0, fer = s.agents.filter(a => a.adult && a.age < 45), par = fer.filter(a => fer.some(b => b !== a && b.sex !== a.sex && Math.hypot(a.x - b.x, a.y - b.y) < 300));
  L.push({ min: f / 120, vivos: s.agents.length, ferteis: fer.length, comPar: par.length, nasceram: n - nasc, energia: Math.round(s.agents.reduce((v, a) => v + a.energy, 0) / Math.max(1, s.agents.length)), mortes: dm }); nasc = n; if (!s.agents.length) break;
}
console.log(semente, extra, 'começo', n0); for (const l of L) console.log(' ', JSON.stringify(l));
