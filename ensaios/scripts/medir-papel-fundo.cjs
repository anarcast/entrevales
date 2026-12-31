'use strict';
// RF-10 (#727): vigia-se mais com quinhão e fundo cheio? Pares iguais, só muda a regra. Da raiz: node ensaios/scripts/medir-papel-fundo.cjs [minutos] [sementes...]
const vm = require('node:vm'), path = require('node:path'), [, , minutos = '10', ...S] = process.argv, sementes = S.length ? S : ['rio', 'campo', 'serra', 'a1', 'b2', 'c3'];
const { World, Economy: E, Social, Oficios, PapelFundo: P } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Social,Oficios,PapelFundo}})()');
function roda(seed, parte, cheio) {
  const cfg = { ...E.defaults(), seed, population: 24 }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim')), L = s.agents.filter(a => a.adult).slice(0, 8), f = W.addFund(L[0].cave.x + 60, L[0].cave.y + 20);
  Oficios.initFund(s, f); f.built = true; f.level = 3; Social.founded?.(s, f); for (const b of L) { b.fund = f.id; for (const c of L) if (c !== b) b.ties.set(c.id, .5) }
  const poe = q => { s.econ.produce(s, L[0], 'g', q); L[0].stock.g -= q; f.stock.g += q; Social.put(s, L[0], f, 'g', q) }, regra = () => { f.desconto = parte ? { guarda: { parte, por: 0, sim: 5, votos: 8, desde: 0, rever: 1e9 } } : null }; regra(); poe(cheio ? 30 : 1); let v = 0, err = 0;
  for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 30 === 0) { regra(); for (const a of s.agents) if (!a.dead && f.guards.has(a)) v++ } if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) }
  return { vigia: v / 4, fundo: +s.econ.foodOf(f.stock).toFixed(1), livre: +P.livre(s, f).toFixed(1), contesta: s.tot.papel_contesta || 0, tirou: +(s.tot.papel_tirou || 0).toFixed(1), err };
}
const casos = [['sem, cheio', 0, 1], ['30%, cheio', .3, 1], ['90%, cheio', .9, 1], ['30%, vazio', .3, 0]], T = casos.map(() => ({ vigia: 0, fundo: 0, livre: 0, contesta: 0, tirou: 0 })); let err = 0;
for (const x of sementes) { const R = casos.map(([, p, c]) => roda(x, p, c)); R.forEach((r, i) => { err = Math.max(err, r.err); for (const k in T[i]) T[i][k] += r[k] }); console.log(x, R.map((r, i) => casos[i][0] + ': ' + r.vigia + ' min de guarda, fundo ' + r.fundo + ' (livre ' + r.livre + '), contestado ' + r.contesta + ', pelo papel ' + r.tirou).join(' | ')) }
console.log('soma', casos.map(([n], i) => n + ': guarda ' + T[i].vigia + ' min, fundo ' + T[i].fundo.toFixed(1) + ' (livre ' + T[i].livre.toFixed(1) + '), contestado ' + T[i].contesta + ', papel ' + T[i].tirou.toFixed(1)).join(' | '), 'erro', err.toExponential(1));
