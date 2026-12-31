'use strict';
// Medidas sobre regras (#527): cena montada e partida curta. Rodar da raiz: node ensaios/scripts/ensaio-medidas-regras.cjs
const vm = require('node:vm'), assert = require('node:assert'), path = require('node:path');
const { engineSource } = require(path.join(process.cwd(), 'deploy', 'engine-source'));
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,MedidasRegras,Social};', g);
const { World, Economy: E, MedidasRegras: M } = g.e;
function mundo(extra = {}) {
  const cfg = { ...E.defaults(), seed: 'campo', ...extra }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
  return E.create(cfg, W, World.random('camposim'));
}
assert.equal(M.gini([1, 1, 1]), 0); assert(M.gini([0, 0, 9]) > .6);
const s = mundo(), m = s.agents.filter(a => a.adult).slice(0, 8);
for (const a of s.agents) a.group = -1;
for (const a of m) { a.group = 0; a.x = m[0].x; a.y = m[0].y }
s.rules.length = 0; s.rules.push({ kind: 'peace', scope: 0 });
// Cada um não aprova, mas vê a maioria dos vizinhos "aprovando" por um tempo e depois ninguém aprova: a espera demora a cair.
const crenca = (q) => m.forEach((a, i) => { (a.instBelief ??= {})['rule:peace'] = { s: i < q ? 1 : 0 } });
crenca(8); for (let i = 0; i < 8; i++) { s.frame += 120; M.minute(s) }
crenca(1); for (let i = 0; i < 3; i++) { s.frame += 120; M.minute(s) }
const R = M.summary(s).lista[0];
assert(R.apoio < .35 && R.minutosSemApoio > 0, 'mantida sem apoio ' + JSON.stringify(R));
assert(R.antes && R.depois === R.depois, 'guardou a base');
// Partida curta: medir não muda nada.
const marca = t => t.agents.map(a => a.x.toFixed(3) + a.energy.toFixed(3)).join();
const a = mundo(), b = mundo({ medirRegras: 0 }); for (let i = 0; i < 12; i++) { E.step(a); E.step(b) }
assert.equal(marca(a), marca(b), 'partida idêntica com e sem a medida');
const r = M.summary(a);
console.log('medidas de regras: OK', JSON.stringify({ regras: r.regras, mantidasSemApoio: r.mantidasSemApoio, jovens: r.jovensSemOrigem }));
