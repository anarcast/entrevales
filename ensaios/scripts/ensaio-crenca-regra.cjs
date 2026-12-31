'use strict';
// #579: quem tem a regra por real cumpre mais, com a mesma opinião e pressão. Da raiz: node ensaios/scripts/ensaio-crenca-regra.cjs [semente] [minutos] [chave 0|1]
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path'), [, , semente = 'rio', minutos = '3', chave = '1'] = process.argv;
const { World, Economy: E, Reify: R, Conduct: C } = vm.runInThisContext('(function(){' + require(path.join(process.cwd(), 'deploy', 'engine-source')).engineSource() + '\n;return {World,Economy,Reify,Conduct}})()');
const cria = extra => { const cfg = { ...E.defaults(), seed: semente, ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population); return E.create(cfg, W, World.random(semente + 'sim')) };
{
  const s = cria(), [a] = s.agents.filter(x => x.adult), regra = (kind, scope) => ({ kind, scope, opinion: .6, support: .6, mass: 5, due: 0, res: 'all' });
  a.group = 3; const crer = (r, x, t = .7) => { a.instBelief = { [R.chaveRegra(s, r)]: { s: x, trust: t, last: s.tick, old: 0 } } };
  const mede = kind => { // proibição e obrigação: quanto pesa na mesma opção
    const r = regra(kind, 3); s.rules = [r]; const act = kind === 'nocaveseal' ? 'tampar' : 'escorar', o = { kind: act, site: s.world.trees?.[0] || s.world.caves[0] }, v = x => { crer(r, x); return C.adjust(s, a, C.items(s, a), o) };
    return [v(0), v(.6), v(1)];
  };
  const nao = mede('nocaveseal'), sim = mede('caveshore'); assert(nao[0] > nao[1] && nao[1] > nao[2] && nao[2] < 0, 'proibição ' + nao); assert(sim[0] < sim[1] && sim[1] < sim[2] && sim[0] > 0, 'obrigação ' + sim);
  const r3 = regra('nofire', 3), r4 = regra('nofire', 4); crer(r3, .9); assert(R.peso(s, a, r3) > 1 && R.peso(s, a, r4) === 1, 'um grupo não empresta a crença ao outro');
  crer(r3, .6); const p = R.peso(s, a, r3); assert(p > 1 && p < 1.7); crer(r3, .6, .2); assert(R.peso(s, a, r3) < p, 'sem confiança pesa menos'); crer(r3, .6); R.viveu(s, a, r3, true); const c = R.peso(s, a, r3); assert(c > p); R.viveu(s, a, r3, false); assert(R.peso(s, a, r3) < c);
  s.cfg.reifyRuleGate = 0; const d = mede('nocaveseal'); assert(d[0] === d[2] && Math.abs(d[0] - nao[0]) < 1e-9, 'desligada, a crença não conta'); console.log('cena: OK');
}
const s = cria({ reifyRuleGate: +chave }); let err = 0; for (let i = 1; i <= +minutos * 120; i++) { E.advance(s); if (i % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } assert(err < 1e-8);
let n = 0, t = 0, v = [0, 0, 0]; for (const a of s.agents) if (!a.dead && a.adult) for (const r of s.rules) if (r.scope == null || r.scope === a.group) { const p = R.peso(s, a, r); n++; t += p; v[p < 1.05 ? 0 : p < 1.3 ? 1 : 2]++ }
console.log('crença na regra: OK', JSON.stringify({ semente, minutos: +minutos, chave: +chave, vivos: s.agents.filter(a => !a.dead).length, regras: s.rules.length, cumpre: +s.cooperation.toFixed(3), pesoMedio: +(t / Math.max(1, n)).toFixed(2), pesoBaixoMedioAlto: v }), 'erro', err.toExponential(1));
