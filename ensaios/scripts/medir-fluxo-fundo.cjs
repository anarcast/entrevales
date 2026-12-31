'use strict';
/* RF-1 (#713): para onde vai o que entra nos fundos e por que não se deposita mais. Não altera a partida.
   node ensaios/scripts/medir-fluxo-fundo.cjs <semente> <minutos> '<cfg JSON>'   (LIM=segundos corta antes) */
const vm = require('node:vm'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone, Error, Proxy, __q: {} };
vm.createContext(g);
let src = engineSource(); const i0 = src.indexOf('function offerFood('), i1 = src.indexOf('function decide(s,a)', i0); let k = 0;
src = src.slice(0, i0) + src.slice(i0, i1).replace(/\)return;/g, () => `){__q[${++k}]=(__q[${k}]||0)+1;return}`).replace('add(f,available,', '__q.sim=(__q.sim||0)+1;add(f,available,') + src.slice(i1);
vm.runInContext(src + '\n;globalThis.e={World,Economy,Conselhos};', g, { filename: 'm.js' });
const { World, Economy: E } = g.e, [, , seed = 'rio', mins = '15', extra = '{}'] = process.argv, cfg = { ...E.defaults(), seed, ...JSON.parse(extra) }, W = World.make(cfg);
cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(seed + 'sim')), F = new Set(E.FOOD), quem = {}, feito = new WeakSet(), L = src.split('\n');
let vigia = null; const ERR = vm.runInContext('Error', g); ERR.stackTraceLimit = 4;
function embrulha(f) { if (feito.has(f.stock)) return; const alvo = f.stock, P = new Proxy(alvo, { set(o, k, v) { const d = v - (o[k] || 0); if (Math.abs(d) > 1e-12) { const st = new ERR().stack.split('\n').filter(x => x.includes('m.js')).slice(0, 2).map(x => x.trim().replace(/^at /, '').replace(/ \(m\.js:(\d+).*/, '').replace(/^m\.js:(\d+).*/, 'linha $1')).join(' < '); const c = (d > 0 ? '+' : '-') + (F.has(k) ? 'comida ' : 'outros ') + st; quem[c] = (quem[c] || 0) + Math.abs(d) } o[k] = v; return true } }); feito.add(P); f.stock = P }
const t0 = Date.now(), lim = +(process.env.LIM || 1e9) * 1000, R = { fundoMin: 0, vazio: 0, comidaMembro: 0, fome: 0, pessoaMin: 0 }; let err = 0;
for (let i = 1; i <= +mins * 120 && Date.now() - t0 < lim; i++) {
  E.advance(s); for (const f of s.world.funds) if (f.built) embrulha(f);
  if (i % 120) continue; err = Math.max(err, Math.abs(s.stats.error || 0));
  for (const a of s.agents) { R.pessoaMin++; if (a.energy < 40) R.fome++ }
  for (const f of s.world.funds) if (f.built) { const u = s.agents.filter(a => a.fund === f.id).length; if (!u) continue; R.fundoMin++; const c = E.FOOD.reduce((v, k) => v + (f.stock[k] || 0), 0); if (c < .3) R.vazio++; if (c >= .05) f.jaTeve = 1; if (f.jaTeve) { R.usado = (R.usado || 0) + 1; if (c < .3) R.usadoVazio = (R.usadoVazio || 0) + 1 } R.comidaMembro += c / u }
}
const N = { 1: 'criança/sem fundo/cansado', 2: 'sem altruísmo', 3: 'não produziu comida agora', 4: 'fundo cheio/cota 0', 5: 'já leva algo ao fundo', 6: 'sem sobra em casa', 7: 'sem outros usuários', 8: 'fundo já no alvo', 9: 'nada a ganhar', 10: 'custo maior que ganho', 11: 'quantia mínima', sim: 'DEPOSITOU' };
console.log('metas', JSON.stringify(s.world.funds.filter(f => f.built).map(f => f.meta?.porPessoa ?? null)), 'votos', s.tot.metaVotos || 0, 'mudou', s.tot.metaMuda || 0);
console.log(seed, 'min', s.frame / 120, 'vivos', s.agents.length, 'mortes', s.history.reduce((v, m) => v + (m.deaths || 0), 0), 'fundos', s.world.funds.filter(f => f.built).length, 'nivel', s.world.funds.filter(f => f.built).map(f => f.level).join(), 'err', err.toExponential(1));
console.log('  vazio', (100 * R.vazio / Math.max(1, R.fundoMin)).toFixed(0) + '%', 'depois do 1º depósito', (100 * (R.usadoVazio || 0) / Math.max(1, R.usado || 0)).toFixed(0) + '%', 'estoque final', s.world.funds.filter(f => f.built).reduce((v, f) => v + E.FOOD.reduce((q, k) => q + (f.stock[k] || 0), 0), 0).toFixed(1), 'comida/usuário', (R.comidaMembro / Math.max(1, R.fundoMin)).toFixed(3), 'com fome', (100 * R.fome / R.pessoaMin).toFixed(1) + '%', 'comida em casa/pessoa', (s.agents.reduce((v, a) => v + E.FOOD.reduce((q, k) => q + a.stock[k] + a.cave.stock[k], 0), 0) / s.agents.length).toFixed(2));
if (!process.env.CURTO) { console.log('  ' + Object.entries(quem).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => v.toFixed(2).padStart(7) + ' ' + k).join('\n  ')); console.log('  desistências: ' + Object.entries(g.__q).map(([k, v]) => (N[k] || k) + ' ' + v).join(' · ')) }
