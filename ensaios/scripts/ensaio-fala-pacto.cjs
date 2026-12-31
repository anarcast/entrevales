'use strict';
// CT-2 (#646): o pacto entre duas pessoas gasta o tempo de se entender. Da raiz: node ensaios/scripts/ensaio-fala-pacto.cjs [semente] [minutos] [chave 0|1]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3', chave = '1'] = process.argv;
const { World, Economy: E, Custos: C } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Custos}})()');
const cria = extra => { const cfg = { ...E.defaults(), seed: semente, ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
{
  const s = cria(), [a, b] = s.agents.filter(x => x.adult), P = C.par(s, a, b), q = (intel, n = 3) => C.fala(s, { ...P, intel }, 'aid', n); a.designResults?.delete('aid'); b.designResults?.delete('aid');
  const igual = q(1), longe = q(.3); assert(longe > igual, 'fala diferente demora mais'); (a.designResults ??= new Map()).set('aid', { n: 1 }); (b.designResults ??= new Map()).set('aid', { n: 1 }); const sabido = q(.3); assert(sabido < longe && sabido <= igual, 'trato praticado passa numa rodada'); assert(q(.01, 9) <= 72 || !a.designResults, 'há limite de paciência');
  C.conversa(s, P, 'aid', { quadros: 13.2 }, false); assert.equal(C.gastou(s), 14); assert.equal(s.tot.falaPerdida, 14); assert.equal(C.gastou(s), 0, 'não conta duas vezes'); s.cfg.falaPacto = 0; C.conversa(s, P, 'aid', { quadros: 13 }, true); assert.equal(C.gastou(s), 0, 'desligada'); console.log('cena: OK');
}
const s = cria({ falaPacto: +chave }); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8);
const t = s.tot, m = {}; for (const g of ['praticado', 'novo', 'estranho']) m[g] = t['falaN_' + g] ? { conversas: t['falaN_' + g], quadros: +(t['falaQ_' + g] / t['falaN_' + g]).toFixed(1) } : null;
console.log('fala do pacto: OK', JSON.stringify({ semente, minutos: +minutos, chave: +chave, vivos: s.agents.filter(a => !a.dead).length, pactos: s.pacts.length, malEntendidos: t.malEntendidos || 0, perdidos: t.falaPerdida || 0, quadrosParados: t.busyFrames || 0, ...m }), 'erro', err.toExponential(1));
