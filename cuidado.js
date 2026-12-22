/* cuidado.js — Salário por cuidado (Care-Indexed Wage, SPEC §21.3 item 2, Issue #99).
   Ponto de partida, em estratos.js (#223.2): peça que pede cuidado (ferramenta, roupa) entregue por quem trabalha por salário chega com
   desgaste oculto, que o patrão só percebe aos poucos (b.flawRate). Vigiar não adianta, porque qualidade não se vê de longe.
   Aqui o patrão pode trocar o salário fixo por um salário indexado à integridade do que recebe:
   - oferta: quando o defeito que ele já percebeu (flawRate) faz perder mais do que um prêmio de 10% sobre o salário;
   - aceite: o trabalhador compara o salário fixo com o salário com prêmio menos o desconto esperado pelo defeito de antes, e aceita se ganha;
   - efeito: pago pela integridade, o trabalhador capricha e o defeito cai a 20% do de antes; o salário do minuto
     é (1 + 0,1) × (1 − fração perdida na última entrega), então quem entrega peça boa recebe mais e quem entrega peça falha recebe menos.
   Não há sorteio: tudo sai das contas que estratos.js já faz. cfg.careWage=0 desliga (fatores 1, trajetória antiga).
   Contadores s.tot.careWageOffers, careWageOn (contratos ativos). */
const Cuidado = (() => {
  'use strict';
  const PREMIUM = .1, EFFORT = .2, eps = 1e-9;
  const on = s => (s.cfg.careWage ?? 1) > 0;
  const wage = v => v?.kind === 'trabalho assalariado';
  // Fator sobre o defeito oculto (estratos.js, receipt).
  function flawMul(s, v) { return on(s) && wage(v) && v.care ? EFFORT : 1 }
  // Fração perdida na entrega (estratos.js, receipt): base do pagamento do próximo salário.
  function note(s, v, lost, got) { if (on(s) && wage(v) && got > eps) v.flawShare = lost / got }
  // Fator sobre o salário (estratos.js, pagamento).
  function wageMul(s, v) { return on(s) && wage(v) && v.care ? (1 + PREMIUM) * (1 - Math.min(1, v.flawShare || 0)) : 1 }
  function minute(s) {
    if (!on(s) || s.tick % 4) return;
    let act = 0;
    for (const a of s.agents) {
      const v = a.service; if (a.dead || !wage(v)) continue;
      if (v.care) { act++; continue }
      const b = s.all[v.patron]; if (!b || b.dead) continue;
      const rate = b.flawRate || 0, share = v.flawShare || 0;
      // Patrão: perde rate × retorno por entrega; o prêmio custa 10% do salário.
      const lossB = rate * Math.max(0, v.returns || 0) / Math.max(1, v.rounds || 1);
      if (!(rate > .01) || lossB <= PREMIUM * (v.wage || 0)) continue;
      // Trabalhador: aceita se o salário indexado (com o defeito reduzido pelo capricho) vale mais que o fixo.
      if ((1 + PREMIUM) * (1 - EFFORT * share) < 1) continue;
      v.care = true; act++;
      const T = s.tot ??= {}; T.careWageOffers = (T.careWageOffers || 0) + 1;
      s.emit?.('give', a.id, b.name + ' passou a pagar ' + a.name + ' pela qualidade do que entrega.', 1);
    }
    (s.tot ??= {}).careWageOn = act;
  }
  const summary = s => ({ ofertas: s.tot?.careWageOffers || 0, ativos: s.tot?.careWageOn || 0 });
  return { minute, flawMul, note, wageMul, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Cuidado', ordem: 100, mod: Cuidado });
