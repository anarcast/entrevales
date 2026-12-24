'use strict';
// Custo de transação, pactos e trocas por tipo de par (parente, mesmo grupo, sem grupo, outro grupo).
// Rodar da raiz: node ensaios/scripts/ensaio-custos-transacao.cjs <semente> <minutos> [saida.json] [cfgJSON]
// Juntar vários: node ensaios/scripts/ensaio-custos-transacao.cjs --juntar a.json b.json ...
// Só mede: as marcas entram numa cópia do código em memória e não usam sorteio, então a partida é a mesma.
const vm = require('node:vm'), fs = require('node:fs');
const PARES = ['parente', 'grupo', 'semgrupo', 'outro'];
const n3 = x => +(+x || 0).toFixed(3);

function tabela(runs) {
  const S = {};
  for (const r of runs) for (const k in r.d) for (const c in r.d[k]) { S[k] ??= {}; S[k][c] = (S[k][c] || 0) + r.d[k][c] }
  const v = (k, c) => S[k]?.[c] || 0, div = (a, b) => b ? n3(a / b) : '-';
  const L = (t, f) => console.log(t.padEnd(40) + PARES.map(c => String(f(c)).padStart(10)).join(''));
  L(runs.length + ' mundo(s)', c => c);
  L('encontros', c => v('encontro', c));
  L('custo calculado por oferta de pacto', c => div(v('ofertaTx', c), v('ofertaN', c)));
  for (const [k, t] of [['neg', 'conversar'], ['med', 'medir'], ['vig', 'vigiar'], ['exe', 'cobrar']]) L('  ' + t, c => div(v(k, c), v('ofertaN', c)));
  L('pactos bons sem o custo', c => v('bom', c));
  L('  barrados só pelo custo (%)', c => div(100 * v('barrado', c), v('bom', c)));
  L('pactos feitos por 100 encontros', c => div(100 * v('pacto', c), v('encontro', c)));
  L('trocas por 100 encontros', c => div(100 * v('troca', c), v('encontro', c)));
  L('  deram comida', c => v('deuComida', c));
  L('  e ficaram com menos de 1,2 por pessoa', c => v('abaixo', c));
  L('trocas a crédito', c => v('credito', c));
  const g = S.entreGrupos || {};
  console.log('propostas de pacto com um grupo: ' + ((g.sim || 0) + (g.nao || 0)) + '; com ao menos uma opção boa: ' + (g.sim || 0));
  for (const r of runs) console.log(r.semente + ': ' + JSON.stringify(r.fim));
}

if (process.argv[2] === '--juntar') { tabela(process.argv.slice(3).map(f => JSON.parse(fs.readFileSync(f, 'utf8')))); process.exit(0) }

const [, , semente = 'campo', minutos = '4', saida, extra] = process.argv;
const { engineSource } = require('../../deploy/engine-source');
let fonte = engineSource().replace(/\r\n/g, '\n');
const poe = (a, b) => { if (fonte.split(a).length !== 2) throw Error('trecho mudou no motor: ' + a); fonte = fonte.replace(a, () => b) };
poe('const limA=CR?tx.falaA:baseA,limB=CR?tx.falaB:baseB;', "const limA=CR?tx.falaA:baseA,limB=CR?tx.falaB:baseB;let bom_=false;if(tx){const q=TX.par(a,b);TX.add('ofertaN',q);TX.add('ofertaTx',q,tx.total);TX.add('neg',q,tx.negotiate);TX.add('med',q,tx.measure);TX.add('vig',q,tx.monitor);TX.add('exe',q,tx.enforce)}");
poe('if(ua*(d.dur||1)<=limA||ub*(d.dur||1)<=limB)continue;', 'if(tx&&(ua+tx.a)*(d.dur||1)>(CR?0:baseA)&&(ub+tx.b)*(d.dur||1)>(CR?0:baseB))bom_=true;if(ua*(d.dur||1)<=limA||ub*(d.dur||1)<=limB)continue;');
poe('if(best)options.push(best);\n    }\n    if(!options.length)return null;\n    // Escolha racional', "if(bom_){const q=TX.par(a,b);TX.add('bom',q);if(!best)TX.add('barrado',q)}if(best)options.push(best);\n    }\n    if(!options.length)return null;\n    // Escolha racional");
poe('if(R&&pick.tx){R.paid(s,a,b,pick.tx);', "if(R&&pick.tx){TX.add('pacto',TX.par(a,b));R.paid(s,a,b,pick.tx);");
poe('    Lang.meet(s,a,b);\n    if(typeof Moral', "    TX.add('encontro',TX.par(a,b));Lang.meet(s,a,b);\n    if(typeof Moral");
poe('s.acc.flows.trade+=got+back;s.acc.swaps++;', "s.acc.flows.trade+=got+back;s.acc.swaps++;TX.troca(s,a,b,r1);TX.troca(s,b,a,pay.r);");
poe('s.acc.flows.credit+=got;s.acc.issued++;', "s.acc.flows.credit+=got;s.acc.issued++;TX.add('credito',TX.par(a,b));");
poe('    if(!options.length)return null;\n    options.sort((x,y)=>y.np-x.np);\n    // Uma contraproposta', "    TX.add('entreGrupos',options.length?'sim':'nao');if(!options.length)return null;\n    options.sort((x,y)=>y.np-x.np);\n    // Uma contraproposta");

const TX = { d: {}, add(k, c, n = 1) { const o = this.d[k] ??= {}; o[c] = (o[c] || 0) + n } };
const scope = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, TX };
vm.createContext(scope);
vm.runInContext(fonte + '\n;globalThis.engine={World,Economy,Social,Life};', scope);
const { World, Economy: E, Social, Life } = scope.engine;
TX.par = (a, b) => Life.kin(a, b) ? 'parente' : a.group >= 0 && a.group === b.group ? 'grupo' : a.group < 0 || b.group < 0 ? 'semgrupo' : 'outro';
const comida = a => E.FOOD.reduce((v, k) => v + ((a.stock[k] || 0) + (a.cave?.stock[k] || 0)) * (E.GOODS[k].food || 0), 0);
TX.troca = (s, a, b, r) => {
  const q = TX.par(a, b); TX.add('troca', q, .5);
  if (!E.FOOD.includes(r)) return;
  TX.add('deuComida', q); if (comida(a) / Math.max(1, a.household || 1) < 1.2) TX.add('abaixo', q);
};

const cfg = { ...E.defaults(), seed: semente, ...JSON.parse(extra || '{}') }, W = World.make(cfg);
cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim'));
for (let i = 0; i < +minutos * 120; i++) E.advance(s);
const terras = (s.lands || []).filter(l => !l.dead);
const fim = { populacao: s.agents.length, coisas: s.objects.size, terras: terras.length, terrasReconhecidas: terras.filter(l => l.recog >= .5).length,
  casasDeTabuletas: (s.arch?.houses || []).filter(h => !h.dead).length, marcasVivas: s.tokens.filter(t => !t.dead).length, estados: (s.est?.states || []).filter(x => !x.dead).length };
const run = { semente, minutos: +minutos, d: TX.d, fim };
if (saida) fs.writeFileSync(saida, JSON.stringify(run));
tabela([run]);
