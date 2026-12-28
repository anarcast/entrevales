/* Mede quanto tempo de trabalho cada bem leva de verdade no motor e compara com o "valor-trabalho" que conselhos.js usa hoje (s.cons.lambda).
   Só lê: não muda a partida. Tempo = quadros da tarefa inteira (ida e trabalho) de cada pessoa, somado aos bens que a tarefa rendeu.
   Não inclui os insumos, nem o tempo das tarefas que não rendem bem nenhum: esse aparece à parte, em "vazio".
   Uso (da raiz): node ensaios/scripts/medir-horas.cjs <semente> <minutos> <saida.json> */
'use strict';
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const [, , semente = 'rio', minutos = '12', saida = 'horas.json'] = process.argv, raiz = path.join(__dirname, '..', '..');
const F = require(path.join(raiz, 'deploy', 'engine-source')).engineSource();
const { World, Economy: E } = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy}})()');
const cfg = { ...E.defaults(), seed: semente }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim'));
const IDLE = new Set(['sleep', 'rest', 'idle', 'eat', 'wander', 'flee', 'play', 'visit', 'talk', 'chat', 'court', 'home', 'pause', 'follow']);
const T = {}, Q = {}, N = {}, est = new Map(), vazio = {}, tot = { trabalho: 0, semBem: 0 }, larg = {};
const add = (o, k, n) => { o[k] = (o[k] || 0) + n }, snap = o => ({ ...(o || {}) });
function fecha(a, e) {
  const t = e.t; if (IDLE.has(t.kind) || !a.adult) return; tot.trabalho += e.q;
  const g = {}; let n = 0; for (const k in a.generated || {}) { const d = a.generated[k] - (e.g[k] || 0); if (d > 1e-6) { g[k] = d; n++ } }
  if (!n) { tot.semBem += e.q; add(vazio, t.kind, e.q); return }
  for (const k in g) { add(T, k, e.q / n); add(Q, k, g[k]); add(N, k, 1); (larg[k] ??= []).push(e.q / n / g[k]) }
}
for (let f = 1; f <= +minutos * 120; f++) {
  E.advance(s);
  for (const a of s.agents) { const e = est.get(a.id);
    if (e && e.t !== a.task) { fecha(a, e); est.delete(a.id) }
    if (a.task) { const e2 = est.get(a.id); if (e2) e2.q++; else est.set(a.id, { t: a.task, q: 1, g: snap(a.generated) }) } }
}
const L = s.cons.lambda, out = [], med = v => v.sort((x, y) => x - y)[v.length >> 1];
for (const k in Q) if (N[k] >= 5) out.push({ k, nome: s.econ.GOODS[k]?.name || k, vezes: N[k], qtd: +Q[k].toFixed(2), real: T[k] / Q[k] / 120, mediana: med(larg[k]) / 120, p10: larg[k].sort((x, y) => x - y)[Math.floor(larg[k].length * .1)] / 120, p90: larg[k][Math.floor(larg[k].length * .9)] / 120, jogo: L[k] ?? null });
fs.writeFileSync(saida, JSON.stringify({ semente, minutos, vivos: s.agents.filter(a => !a.dead).length, tot, vazio, out }, null, 1)); console.log(semente, 'ok', out.length, 'bens');
