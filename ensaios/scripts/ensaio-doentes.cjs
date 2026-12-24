'use strict';
// Obrigações com os doentes (doentes.js). Rodar da raiz: node ensaios/scripts/ensaio-doentes.cjs [minutos semente doentes(0|1)]
// Sem argumentos: cena montada. Com argumentos: mede uso e efeito de uma partida, com o módulo ligado ou desligado.
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Social,Conduct,Doentes,Health};', g);
const { World, Economy: E, Conduct, Doentes: D } = g.e;
function mundo(seed, extra = {}) {
  const cfg = { ...E.defaults(), seed, ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  return E.create(cfg, W, World.random(seed + 'sim'));
}
// 4º argumento: cenário 'duro' (mais doença e plantas crescendo menos).
const [min, seed = 'rio', liga = '1', cen = ''] = process.argv.slice(2);
if (!min) {
  const s = mundo('campo'), A = s.agents.filter(a => a.adult), a = A[0], b = A.find(x => x.cave !== a.cave);
  for (const [no, yes] of D.PAIRS) assert.equal(Conduct.MIRROR[no], yes, 'toda proibição tem o espelho: ' + no);
  assert(!s.rules.some(r => D.RULE_KEYS.includes(r.kind)), 'nenhuma norma sobre doentes de partida');
  b.ills = { gripe: .6 }; b.x = a.x + 20; b.y = a.y; a.stock.f = 5; b.stock.f = 0;
  assert(D.finish(s, a, { kind: 'feedsick', site: b }) > 0); assert(b.stock.f > 0);
  const deve = { verb: 'do', act: 'feedsick', tgt: { type: 'sick' } };
  assert(Conduct.matchTarget(s, a, deve, b, {})); b.ills = {}; assert(!Conduct.matchTarget(s, a, deve, b, {}));
  b.ills = { gripe: .6 }; a.group = b.group = 0; const casa = b.cave = a.cave; casa.owner = a;
  D.finish(s, a, { kind: 'expelsick', site: b }); assert(b.expelledAt >= 0); assert(b.cave !== casa || !s.world.caves.some(c => c.abandoned));
  const k = s.agents.find(x => !x.adult) || A[2]; k.adult = false; k.pcd = .6; k.x = a.x; k.y = a.y;
  D.finish(s, a, { kind: 'killpcd', site: k }); assert(k.dead); assert.equal(k.cause, 'infanticídio'); assert.equal(s.tot.pcdMortos, 1);
  assert(D.designs(s, a, b).some(d => d.kind === 'cada um por si na doença'));
  // Emergência: o costume repetido por muitos vira norma; o contrário, pela mesma regra.
  for (const key of ['feedsick', 'nofeedsick']) {
    const t = mundo('norma' + key, { thresholds: 0, langAdicoGate: 0 });
    for (let m = 0; m < 9 && !t.rules.some(r => r.kind === key); m++) { for (const x of t.agents) D.stance(t, x, key); E.step(t); }
    assert(t.rules.some(r => r.kind === key), 'não virou norma: ' + key);
  }
  console.log('doentes: OK');
} else {
  const s = mundo(seed, { doentes: +liga, ...(cen === 'duro' ? { disease: 4, growth: E.defaults().growth * .5 } : {}) }), t0 = Date.now(), seen = new Set();
  for (let m = 1; m <= +min; m++) {
    E.step(s); // um minuto
    for (const r of s.rules) if (D.RULE_KEYS.includes(r.kind)) seen.add(r.kind);
    if (m % 4 === 0 || m === +min) console.log(m, seed, 'doentes=' + liga, JSON.stringify({ ...D.summary(s), jaValeu: [...seen], vivos: s.agents.length, assinados: [...(s.reg?.funnel?.signed || [])].filter(([k]) => /doença|sem tratamento/.test(k)) }), Math.round((Date.now() - t0) / 1000) + 's');
  }
}
