/* Ensaio do caderno de técnicas (TC-20, #804). Da raiz:  node ensaios/scripts/ensaio-caderno.cjs <semente> <minutos> <0|1>
   O caderno só lê: a digital com 0 e com 1 tem de ser a mesma. Depois, em cena montada, confere as três respostas, o tempo gasto e perdido e a prova das teorias. */
'use strict';
const vm = require('node:vm'), path = require('node:path'), raiz = path.join(__dirname, '..', '..'), [, , semente = 'rio', minutos = '6', liga = '1'] = process.argv;
const F = require(path.join(raiz, 'deploy', 'engine-source')).engineSource(), M = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy,Tecnicas,UnidadeConta,Caderno}})()'), { World, Economy: E, Tecnicas: T, Caderno: K } = M;
const cfg = { ...E.defaults(), seed: semente, caderno: +liga }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')), falhas = [], ok = (c, m) => { if (!c) falhas.push(m) }; let err = 0;
for (let f = 1; f <= +minutos * 120; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) }
const dig = () => [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame].join('|');
const d0 = dig(), fundos = W.funds.filter(f => f.built), limpa = h => h.replace(/<\/p>|<\/summary>/g, '\n').replace(/<[^>]+>/g, '');
for (const f of fundos) { const h = K.painel(s, f); ok(+liga ? h.length > 80 : h === '', 'janela do fundo ' + (f.id + 1)); ok(!/undefined|NaN|\[object|Infinity/.test(h), 'texto quebrado: ' + limpa(h)) } K.prova(s); K.analise(s, { row: (a, b) => a + b, help: x => x, safe: String });
ok(dig() === d0, 'ler mexeu na partida'); console.log('digital', d0 + '|' + s.rng().toFixed(12), '· erro', err); ok(err < 1e-8, 'estoque: ' + err);
if (!+liga) ok(!s.all.some(a => a?.caderno || a?.cadTempo), 'desligado e mesmo assim anotou'); else if (!fundos.length) console.log('sem fundo construído ainda: cena pulada'); else {
  ok(s.agents.some(a => a.cadTempo?.q > 0), 'ninguém teve o tempo anotado'); const f = fundos[0], U = s.agents.filter(a => !a.dead && a.adult).slice(0, 5); for (const a of s.agents) { a.caderno = null; a.cadTempo = null; if (U.includes(a)) a.fund = f.id; else { a.fund = null; if (a.group === f.group) a.group = -1 } a.unidadesConhecidas = new Map(); a.tec = new Map() }
  s.tecnicas = { rows: {}, manuais: [], serial: 0 }; const [a, b, c, d, e] = U;
  // Medida: o fundo conta em frutas; dois fecharam a última troca em madeira, um em frutas, dois não trocaram.
  s.unidadesConta = new Map([['fund:' + f.id, { type: 'fund', id: f.id, goods: { f: 5 }, last: s.frame, good: 'f' }]]); for (const [x, k] of [[a, 'w'], [b, 'w'], [c, 'f']]) x.unidadesConhecidas.set('bem:' + k, { good: k, rate: 1, when: s.frame }); const m = K.medida(s, f); ok(m.u === 'f' && m.com === 3 && m.sem === 2 && m.n === 2 && m.outros[0][0] === 'w', 'medida errada: ' + JSON.stringify({ ...m, U: 0 }));
  // Técnicas: 'a' perde metade do tempo, descobre e usa; 'b' aprende com 'a'; o perdido cai. Três teorias, em datas diferentes.
  const vive = (x, q, fim) => K.linha(s, x, { adulto: true, tipo: 'gather', q, fim, refaz: false }, true); vive(a, 300, 'feita'); vive(a, 300, 'vazia'); vive(d, 600, 'vazia'); for (const id of ['avisar-o-que-foge', 'cartao-puxa', 'acertar-em-roda']) { T.descobre(s, a, T.DEFS.get(id), 'aperto'); a.tec.get(id).grau = 3 }
  T.aprende(s, b, 'cartao-puxa', 'ensino', { grau: 2, de: a.id, porque: true }); T.usou(s, a, 'cartao-puxa', .5); ok(Math.abs(a.caderno['cartao-puxa'].gasto - .5) < 1e-9 && Math.abs(a.caderno['cartao-puxa'].antes - .5) < 1e-9, 'gasto ou antes errado'); for (let i = 0; i < 6; i++) vive(a, 600, 'feita');
  T.usou(s, a, 'avisar-o-que-foge', .3); T.usou(s, a, 'acertar-em-roda', .3); let p = K.prova(s).find(x => x.fundo === f.id); ok(p.teorias.length === 3 && p.deUmaVez && !p.passa, 'três de uma vez devia ser recusada'); a.caderno['cartao-puxa'].desde -= 600; p = K.prova(s).find(x => x.fundo === f.id); ok(p.passa && !p.deUmaVez, 'três em datas diferentes devia passar');
  const t = K.saber(s, f).find(t => t.id === 'cartao-puxa'); ok(t.autor === a.id && t.faz.length === 1 && t.entende.length === 1 && t.agora < t.antes && t.nao === 1, 'ficha errada: ' + JSON.stringify(t));
  const h = limpa(K.painel(s, f)); console.log(h); ok(h.includes('Ideia de ' + a.name) && h.includes('2 de 3 fecharam') && /antes perdia 5,0/.test(h), 'janela sem as três respostas'); ok(!/Ohno|Beer|Proudhon/.test(h), 'nome de autor na janela'); ok(/Ohno/.test(K.analise(s, { row: (a, b) => a + b, help: x => x, safe: String })), 'análise sem a semelhança');
}
if (falhas.length) { console.error('FALHAS (' + falhas.length + '):\n  ' + [...new Set(falhas)].slice(0, 10).join('\n  ')); process.exit(1) } console.log('tudo certo');
