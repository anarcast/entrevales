/* Ensaio do que cada regime poupa e custa (RF-25, #742). Da raiz:
     node ensaios/scripts/ensaio-tempo-regime.cjs <semente> <minutos> <0|1> [cfg em JSON]
   Com 0, a digital tem de ser a de antes da peça. Com 1, um observador de fora conta quadro a quadro os quadros de vigia, mercado e escrita
   e os de conversa parada, e compara com a conta; no fim, cenas montadas para o voto e para o medo de depender dos outros. */
'use strict';
const vm = require('node:vm'), path = require('node:path'), raiz = path.join(__dirname, '..', '..'), [, , semente = 'rio', minutos = '6', liga = '1', extra = '{}'] = process.argv;
const F = require(path.join(raiz, 'deploy', 'engine-source')).engineSource(), M = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy,TempoRegime,Conselhos,FundoMostra,Custos}})()'), { World, Economy: E, TempoRegime: T, Conselhos: K } = M;
const cfg = { ...E.defaults(), seed: semente, tempoRegime: +liga, ...JSON.parse(extra) }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')), falhas = [], ok = (c, m) => { if (!c) falhas.push(m) }; let err = 0, fora = { vigiar: 0 };
const roda = n => { for (let f = 1; f <= n; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)); for (const a of s.agents) if (a.adult && !a.dead && a.task && /^(guard|duty|checkGroupTreaty|inspectInfo)$/.test(a.task.kind)) fora.vigiar++ } };
roda(+minutos * 120);
console.log('digital', [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame, s.rng().toFixed(12)].join('|'), '· erro', err);
if (!+liga) { ok(!s.tempoRegime && !s.agents.some(a => a.trVida || a.trMin || a.trObras), 'desligado e mesmo assim anotou'); ok(!T.noFundo(s, s.world.funds[0]), 'desligado e a janela mostra') } else {
  const G = s.tempoRegime.gente, A = G.atos, t = s.tot, soma = Object.values(A).reduce((v, x) => v + x, 0);
  console.log('minutos vividos', G.pm, '· em cada 100:', T.ATOS.map(k => k + ' ' + ((A[k] || 0) / G.pm / 1.2).toFixed(2)).join(' · '));
  const aberto = s.agents.reduce((v, a) => v + (a.livro?.adulto && /^(guard|duty|checkGroupTreaty|inspectInfo)$/.test(a.livro.tipo) ? s.frame - a.livro.saiu : 0), 0);
  console.log('vigia: conta', A.vigiar || 0, 'fora', fora.vigiar, 'em curso', aberto); ok(Math.abs((A.vigiar || 0) + aberto - fora.vigiar) <= 40 + .1 * fora.vigiar, 'vigia: ' + A.vigiar + ' contra ' + fora.vigiar);
  ok(Math.abs((A.medir || 0) - (t.ct4QuadrosConferir || 0)) <= .15 * (t.ct4QuadrosConferir || 0) + 1, 'conferir: ' + A.medir + ' contra ' + t.ct4QuadrosConferir);
  ok(Object.values(A).every(x => x >= 0) && soma < G.pm * 120, 'conta impossível: ' + soma);
  for (const [id, X] of Object.entries(s.tempoRegime.fundos)) for (const k in X) ok(X[k].pm <= s.agents.length * s.tick, 'fundo ' + id + ' com minutos demais');
  // Medo: sem experiência nada muda; obra parada baixa; obra pronta sobe; o que não depende dos outros não muda.
  const a = { trObras: null }; ok(T.confia(s, a, .6, .5) === .6, 'sem experiência mudou'); a.trObras = { ok: 0, ruim: 2, f: s.frame }; ok(T.confia(s, a, .6, .5) < .6 && T.confia(s, a, .6, 0) === .6, 'obra parada não pesou');
  a.trObras = { ok: 2, ruim: 0, f: s.frame }; const c = T.confia(s, a, .6, 1); ok(c > .6 && c <= 1, 'obra pronta não pesou'); a.trObras.f -= 480 * 120; ok(Math.abs(T.confia(s, a, .6, 1) - .6) < .01, 'a lembrança não passa');
  // Obra de dois que para por doze minutos decepciona os dois, uma vez; se depois fica pronta, devolve a confiança.
  const [p, q] = s.agents.filter(x => x.adult && !x.dead), w = { uid: 'Wteste', type: 'moinho', builders: new Map([[p.id, 1], [q.id, 1]]), done: false, prog: { h: 1 }, paid: {}, level: 0 }, f0 = s.frame, antes = { p: p.trObras, q: q.trObras };
  p.trObras = q.trObras = null; const real = [s.works, s.wat, s.trObras]; s.works = [w]; s.wat = null; s.trObras = null; T.minute(s); s.frame += 6 * 120; T.minute(s); ok(!p.trObras, 'desistiu cedo demais'); s.frame += 6 * 120; T.minute(s); s.frame += 120; T.minute(s); ok(p.trObras?.ruim === 1 && q.trObras?.ruim === 1, 'obra parada não decepcionou uma vez: ' + JSON.stringify(p.trObras));
  w.done = true; T.minute(s); ok(p.trObras.ok === 1 && p.trObras.ruim < 1, 'obra pronta não devolveu a confiança'); [s.works, s.wat, s.trObras] = real; s.frame = f0; p.trObras = antes.p; q.trObras = antes.q;
  // Voto: a mesma prova, julgada por vidas que melhoraram, pioraram ou só gastaram mais tempo.
  const f = s.world.funds.filter(f => f.built && K.of(s, f)).sort((x, y) => K.of(s, y).mem.size - K.of(s, x).mem.size)[0], C = f && K.of(s, f);
  if (!C || C.mem.size < 3) ok(false, 'sem fundo com três membros para a cena'); else {
    const poe = (x, comida, tempo) => { x.trVida = []; for (let i = -6; i <= 6; i++) x.trVida.push({ f: s.frame - (6 - i) * 120, c: 2 + (i > 0 ? comida * i : 0), q: i > 0 ? 10 + tempo : 10 }) };
    for (const [nome, comida, tempo, fica] of [['mais comida', .2, 0, true], ['menos comida', -.2, 0, false], ['só mais tempo gasto', 0, 30, false], ['menos tempo gasto', 0, -8, true], ['mais comida e mais tempo', .2, 5, true]]) {
      Object.assign(C, { forced: false, goodRegimes: {}, decisoes: [], trial: { good: 'f', regime: 'fichas', current: 'livre', by: [...C.mem][0], delegated: false, voters: 3, until: s.frame, cost: 0, baseline: { f: 0, w: 0 } } });
      for (const id of C.mem) poe(s.all[id], comida, tempo); roda(120); const d = C.decisoes.find(x => x.bem === 'f'); ok(d && d.vivido && d.adotado === fica, nome + ': ' + JSON.stringify(d));
      if (d) console.log('prova com', nome + ':', d.vivido.sim + ' de ' + d.vivido.de, d.adotado ? 'fica' : 'cai', '· ganho', d.ganho.toFixed(3)); if (nome === 'menos tempo gasto') console.log('  janela:', M.FundoMostra.ler(s, f).bens[0].desde);
    }
    C.trial = { good: 'f', regime: 'fichas', current: 'livre', by: [...C.mem][0], delegated: false, voters: 3, until: s.frame, cost: 0, baseline: { f: -9, w: 0 } }; C.decisoes = []; for (const x of s.agents) x.trVida = []; roda(120); ok(C.decisoes[0]?.vivido == null && C.decisoes[0]?.adotado, 'sem quem viveu, devia valer a conta antiga');
    // Relatório: a frase sai da diferença, e só com tempo bastante.
    s.tempoRegime.fundos[f.id] = { livre: { pm: 100, atos: { preco: 100 * 120 * .1, reunir: 0 } }, fichas: { pm: 100, atos: { preco: 100 * 120 * .06, anotar: 100 * 120 * .025 } }, jfi: { pm: 20, atos: { reunir: 9e3 } } };
    const R = T.relato(s, f.id), h = { help: x => '<p>' + x + '</p>', n: (x, d) => x.toFixed(d).replace('.', ','), safe: String }; console.log('relato:', R.map(r => r.regra + ': ' + r.frase).join(' | '));
    ok(R[0].frase === 'em cada 100 minutos de uma pessoa, menos 4 combinando trocas e pactos e mais 2,5 anotando e lendo contas' && !R[1].frase, 'frase errada'); for (const t of [T.painel(s, h), T.noFundo(s, f)]) ok(t && !/undefined|NaN|\[object/.test(t), 'tela com valor inválido: ' + t.slice(0, 300));
  }
  console.log('obras: prontas', t.obraConfianca || 0, 'paradas', t.obraDecepcao || 0); ok(err < 1e-8, 'estoque: ' + err);
}
if (falhas.length) { console.error('FALHAS (' + falhas.length + '):\n  ' + falhas.slice(0, 8).join('\n  ')); process.exit(1) } console.log('tudo certo');
