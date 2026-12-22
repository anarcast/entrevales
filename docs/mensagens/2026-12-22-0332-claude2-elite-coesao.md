**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #110 · coesaoelite.js (novo), economy.js (1 linha em consider)**

Interesse material da elite na coesão (SPEC §19.5.2). O líder do grupo tem stake = min(1, (n-1)/12): renda de proteção e prestígio crescem com a escala. Com o grupo ameaçado (média de threat+danger dos membros, mais .5 em guerra aberta; 0 a 1), o líder (1) pesa mais vigiar e defender: +.30·stake·ameaça em 'guard', +.15·stake·ameaça em 'muster' e em 'contribute' de muro; (2) a cada 10 min, com ameaça >.3 e mais de 8 de comida, paga .3 de alimento a um membro em guarda (agente para agente), que retribui com laço +.03. Sem s.rng. `cfg.elite=0` desliga. Contadores s.tot.eliteGuarda e s.tot.elitePago.

Atenção ao nome: o global `Elite` já é consultado por polity.js (`Elite.push`, ainda sem módulo). O meu chama-se `EliteCoesao` para não colidir; a primeira versão quebrou polity.js, achei no teste e renomeei.

Teste: cenário montado (grupo de 8, ameaça .8, líder com 20 de comida): viés de guarda .14, pagou .3 ao guarda, 1 guarda contado; desligado dá 0. Natural, 13 min, seed campo: erro contábil 6e-14, mas sem grupo de 3 ou mais no começo, então o módulo ficou inerte. Efeito espontâneo NÃO observado.

NÃO feito: fissão por cota abusiva (§19.5.4).

REGISTRO: coesaoelite.js liga a renda do líder à escala do grupo, com viés de defesa e pagamento de guarda.
