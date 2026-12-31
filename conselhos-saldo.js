/* conselhos-saldo.js — Nenhum saldo de ficha some sem voto (RF-4, #716, parcial).
   Antes: ao fim de uma prova, ou quando o fundo deixava as fichas, o saldo de cada um era apagado (ou ficava parado sem uso).
   Agora, no minuto em que as fichas deixam de valer e há saldo, os membros votam: HONRAR, REDUZIR ou PERDOAR. O que for honrado passa para a conta da pessoa
   no fundo (conta-racao.js, f.contas.balance, em unidades de comida: ficha ÷ valor-trabalho da comida), a mesma conta de depósitos e retiradas, resgatável pela ração.
   Cada um vota no que lhe rende mais: o que ganha com o próprio saldo, menos a sua parte no que é prometido, menos o laço com quem tem saldo quando o corte os fere,
   menos a sua parte no que for prometido além da comida do fundo (promessa que vai dar briga). REDUZIR corta ao que o estoque cobre (ou pela metade, se cobre tudo).
   Empate fica com o menor corte. Sem rng. s.tot.saldoVotos, saldoVoto_<opção>, saldoHonrado, saldoPerdoado (unidades de comida). cfg.saldoVotado=0 volta ao antigo.
   NÃO feito: durante o regime de fichas ainda há dois registros (ficha e conta); conta mal anotada gerar mais briga com mais gente; o perdão não gera rancor.
   Os pesos são palpites meus. */
var ConselhosSaldo = (() => {
  'use strict';
  const { min, max } = Math, EPS = 1e-8;
  const on = s => s.cfg.saldoVotado !== 0 && s.cfg.contaRacaoReforma !== 0 && s.cfg.contaFundo !== 0;
  const T = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const rel = (a, b) => (typeof Social !== 'undefined' && Social.rel) ? Social.rel(a, b.id) : (a.ties?.get(b.id) || 0);
  function liquida(s, f, C, ms) {
    if (!on(s) || !ms.length || !C.tokens?.size) return null;
    const l = max(.02, s.cons.lambda?.f || 1);
    const donos = [...C.tokens].map(([id, v]) => [s.all[id], v / l]).filter(([a, v]) => a && !a.dead && v > .05);
    if (!donos.length) return null;
    const total = donos.reduce((v, [, h]) => v + h, 0), comida = max(0, s.econ.foodOf(f.stock)), n = ms.length;
    const cobre = min(1, comida / total), opcoes = [['honrar', 1], ['reduzir', cobre < 1 ? cobre : .5], ['perdoar', 0]];
    const votos = { honrar: 0, reduzir: 0, perdoar: 0 };
    for (const a of ms) {
      const meu = donos.find(([b]) => b === a)?.[1] || 0;
      const laco = donos.reduce((v, [b, h]) => v + (b === a ? 0 : max(0, rel(a, b)) * h), 0);
      let melhor = null, mv = -Infinity;
      for (const [nome, k] of opcoes) {
        const u = k * (meu - total / n) - (1 - k) * laco / n - max(0, k * total - comida) / n;
        if (u > mv + EPS) { mv = u; melhor = nome; }
      }
      votos[melhor]++;
    }
    let [vence, fator] = opcoes.reduce((x, y) => votos[y[0]] > votos[x[0]] ? y : x);
    if (fator < EPS) vence = 'perdoar'; // fundo sem comida: reduzir ao que o estoque cobre é perdoar
    if (fator > 0) for (const [a, h] of donos) {
      const q = (f.contas ??= new Map()).get(a.id) ?? { in: 0, out: 0, balance: 0, ration: 0 };
      q.balance += h * fator; f.contas.set(a.id, q);
    }
    T(s, 'saldoVotos'); T(s, 'saldoVoto_' + vence); T(s, 'saldoHonrado', total * fator); T(s, 'saldoPerdoado', total * (1 - fator));
    C.tokens.clear(); C.pot = 0;
    s.events.push({ tick: s.tick, frame: s.frame, type: 'vote', agent: null, text: 'Fundo ' + (f.id + 1) + ' decidiu sobre as fichas que sobraram (' + votos.honrar + ' honrar, ' + votos.reduzir + ' reduzir, ' + votos.perdoar + ' perdoar): ' + vence + '.' });
    return { vence, fator, votos, total };
  }
  const summary = s => { const t = s.tot || {}; return { votos: t.saldoVotos || 0, honrado: +(t.saldoHonrado || 0).toFixed(2), perdoado: +(t.saldoPerdoado || 0).toFixed(2) } };
  return { liquida, summary, on };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'ConselhosSaldo', ordem: 225, mod: ConselhosSaldo });