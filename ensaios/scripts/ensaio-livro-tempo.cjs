/* Ensaio do livro de tempo (TC-1, #786). Da raiz:
     node ensaios/scripts/ensaio-livro-tempo.cjs <semente> <minutos> <0|1>
   Um observador de fora conta, quadro a quadro, quem está com tarefa e quem está andando. O livro, que só anota começo, chegada e fim,
   tem de dar o mesmo tempo, com folga de um quadro por tarefa. Com 0 o livro fica desligado: a digital das duas tem de ser igual. */
'use strict';
const vm = require('node:vm'), path = require('node:path'), raiz = path.join(__dirname, '..', '..'), [, , semente = 'rio', minutos = '6', liga = '1'] = process.argv;
const F = require(path.join(raiz, 'deploy', 'engine-source')).engineSource(), { World, Economy: E, LivroTempo: L } = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy,LivroTempo}})()');
const cfg = { ...E.defaults(), seed: semente, livroTempo: +liga }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')), falhas = [], ok = (c, m) => { if (!c) falhas.push(m) };
const fora = new Map(), por = id => fora.get(id) || fora.set(id, { q: 0, ir: 0, n: 0, t: null }).get(id), livro = new Map(); let err = 0;
for (let f = 1; f <= +minutos * 120; f++) {
  E.advance(s); if (f % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0));
  for (const a of s.agents) { const o = por(a.id); if (a.task && !a.dead) { o.q++; if (a.task.phase === 'walk') o.ir++; if (a.task !== o.t) o.n++ } o.t = a.task }
  if (f % 20 === 0 && +liga) for (const e of L.livro(s).linhas) if (!e.visto) { e.visto = 1; const m = livro.get(e.a) || livro.set(e.a, { q: 0, ir: 0, n: 0 }).get(e.a); m.q += e.q; m.ir += (e.chegou ?? e.acabou) - e.saiu; m.n++ }
}
console.log('digital', [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame, s.rng().toFixed(12)].join('|'), '· erro', err);
if (+liga) {
  let Q = 0, D = 0, DI = 0, T = 0, pior = 0;
  for (const [id, o] of fora) {
    const m = livro.get(id) || { q: 0, ir: 0, n: 0 }, e = s.all[id].livro, ab = e ? (e.acabou ?? s.frame) - e.saiu : 0, abIr = e ? (e.chegou ?? e.acabou ?? s.frame) - e.saiu : 0, n = m.n + (e ? 1 : 0);
    // linhas fechadas depois da última olhada
    const d = Math.abs(m.q + ab - o.q), di = Math.abs(m.ir + abIr - o.ir); Q += o.q; T += n; D += d; DI += di; pior = Math.max(pior, d - n);
    ok(d <= n + 1, 'pessoa ' + id + ': livro ' + (m.q + ab) + ', fora ' + o.q + ', tarefas ' + n + '/' + o.n); ok(di <= n + 1, 'pessoa ' + id + ' andando: livro ' + (m.ir + abIr) + ', fora ' + o.ir + ', tarefas ' + n);
  }
  const R = L.resumo(s), soma = Object.entries(R.ramos).reduce((v, [k, x]) => v + (k === 'refazer' ? 0 : x), 0);
  ok(Math.abs(soma - R.quadros) < 1e-6 * R.quadros, 'os ramos somam ' + soma + ' de ' + R.quadros); ok(Object.values(R.ramos).every(x => x >= 0), 'ramo negativo');
  console.log('tempo com tarefa', Q, 'quadros · tarefas', T, '· diferença', D, 'andando', DI, '· conversa fora de tarefa', R.solto);
  const util = R.quadros - R.ramos.descanso; console.log('ramos', Object.entries(R.ramos).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([k, x]) => k + ' ' + (100 * x / (k === 'descanso' ? R.quadros : util)).toFixed(1) + '%').join(' · '));
  console.log('outros:', Object.entries(L.livro(s).tipo).filter(([k, t]) => L.ramo(k) === 'outros').map(([k, t]) => k + (Object.keys(t.bens).length ? '*' : '') + ':' + t.q).join(' '));
  for (const b of R.bens.slice(0, 14)) console.log(' ', (s.econ.GOODS[b.k]?.name || b.k).padEnd(12), String(b.n).padStart(4), b.min.toFixed(2).padStart(7), b.comFalha.toFixed(2).padStart(7), (b.real ?? 0).toFixed(1).padStart(6), (b.diz ?? 0).toFixed(1).padStart(6));
  const h = { row: (a, b) => a + b, help: x => x, pct: x => Math.round(100 * x) + '%', n: (x, d) => x.toFixed(d), safe: String }; ok(!/undefined|NaN|\[object/.test(L.painel(s, h)), 'painel com valor inválido');
}
if (falhas.length) { console.error('FALHAS (' + falhas.length + '):\n  ' + falhas.slice(0, 8).join('\n  ')); process.exit(1) } console.log('tudo certo');
