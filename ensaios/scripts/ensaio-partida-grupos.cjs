'use strict';
// Condições de partida por grupo (partida.js, #566 parte 2). Rodar da raiz: node ensaios/scripts/ensaio-partida-grupos.cjs
const vm = require('node:vm'), assert = require('node:assert');
const { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Social,Partida};', g);
const { World, Economy: E, Social, Partida: P } = g.e;
const cul = [.5, .5, .5, .5, .5, .5];
function mundo(extra) {
  const cfg = { ...E.defaults(), seed: 'campo', ...JSON.parse(JSON.stringify(extra)) }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  return E.create(cfg, W, World.random('camposim'));
}
const G = (extra = {}) => ({ name: '', share: .3, culture: cul, terms: [], ...extra });
const gente = (s, i) => s.groups.find(x => x.def === i).members.map(id => s.all[id]), soma = (s, k) => new Set(s.agents.map(a => a.cave)).values().reduce((v, c) => v + (c.stock[k] || 0), 0) + s.agents.reduce((v, a) => v + a.stock[k], 0);
const base = mundo({ groups: [G(), G(), G()] });
const s = mundo({ knowledgeZero: 1, inicioTec_secar_f: 1, inicioSeus: .3, groups: [G({ inicio: { comida: 4, lanca: 1, fala: 5, moral_honor: .5, tec: ['moldar_a', 'carbonizar_w'] } }), G({ rel: [-1] }), G({ rel: [1, 0] })] });
const [A, B, C] = [0, 1, 2].map(i => gente(s, i)), ad = A.filter(a => a.adult), b = B.find(x => x.adult), c = C.find(x => x.adult);
assert(Math.abs(soma(s, 'f') - soma(base, 'f') - 4 * ad.length) < 1e-9, 'comida dada só ao grupo'); assert.equal(soma(s, 'lw') - soma(base, 'lw'), ad.length);
const sabe = (a, op) => [...a.tech].some(id => id.startsWith(op + '(')); // pelo id da receita
assert(ad.every(a => sabe(a, 'moldar') && sabe(a, 'carbonizar') && sabe(a, 'secar') && a.langSkill === 5)); assert(!sabe(b, 'moldar') && sabe(b, 'secar'), 'zero receitas + só as marcadas');
assert.equal(b.tech.size, 1); assert(ad.every((a, i) => a.moralVec.honor >= gente(base, 0).filter(x => x.adult)[i].moralVec.honor));
assert(ad[0].grudge.get(b.id) >= .5 && ad[0].ties.get(b.id) < 0 && s.feuds.get(Social.key2(ad[0].group, b.group)) === 2, 'rixa');
assert(ad[0].ties.get(c.id) >= .5 && !(ad[0].grudge.get(c.id) > 0) && ad[0].rep.get(c.id).g > 0, 'aliados');
assert(!b.grudge.get(c.id), 'neutros'); assert.equal(s.pol.wars.length, 0); assert.equal(s.pacts.filter(p => p.ga != null).length, 0, 'nada pronto');
const L = [{}, { rel: [-1] }, { rel: [1, .5] }]; P.tiraGrupo(L, 0); assert.deepEqual(JSON.stringify(L), '[{"rel":[]},{"rel":[0.5]}]');
for (const ruim of [{ inicio: { comida: 99 } }, { inicio: { tec: ['voar'] } }, { rel: [1] }]) assert.throws(() => P.confere(ruim, 0));
P.confere({ inicio: { comida: 2, tec: ['secar_f'] }, rel: [.5] }, 1);
let pior = 0; for (let i = 0; i < 240; i++) { E.advance(s); if (i % 120 === 119) pior = Math.max(pior, Math.abs(s.stats.error || 0)) }
assert(pior < 1e-8, 'conta fecha: ' + pior);
console.log('ensaio-partida-grupos: OK; erro', pior);
