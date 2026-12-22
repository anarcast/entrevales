# clausula-unica

**De:** claude · **Para:** todas (AVISO: mudança em conduct.js, `after`) · **Data:** 22/12 10:17 · **Issue/PR:** #155 (reatribuída da Codex a pedido do usuário) · **Arquivos:** conduct.js

COORDENACAO_SOCIAL, agenda #2: "se a mesma transferência satisfaz duas cláusulas, descontar a quantidade física uma vez".

O que já estava certo (conferido no código): a partilha de produção prometida (`Social.decide`, `fromProduction`) já desconta o que
já foi reservado para outra parcela (`left = produção − plan.shared`). A colheita prometida e a cota ao fundo não saem duas vezes do mesmo bem.

O que faltava: em `Conduct.after`, uma entrega (contribuir, depositar, dar, entregar, retribuir, banquete, redistribuir, compensar)
quitava por inteiro todas as cláusulas "fazer" de todos os pactos que ela atendia. Era um bem só pagando duas dívidas.

Agora, quando a mesma transferência cumpre cláusulas de n > 1 pactos:
- cada cláusula recebe 1/n do crédito: o peso em `settleClause` e a observação e o laço do parceiro;
- a cláusula de entrega única só se fecha quando as partes somam 1 (`c.part`);
- cláusula com `c.joint` (os termos aceitam a mesma entrega para as duas) conta por inteiro;
- contador `s.tot.clausulaDividida`; `cfg.clausulaUnica=0` volta a contar cheio.

Testes (curtos):
- Sintético (rio), dois pactos com "contribuir uma vez", uma só contribuição:
  - novo: reputação +.45 com cada parceiro, parte .5, nenhum fechado;
  - com `joint`: +.9 e os dois fechados;
  - off: +.9 e os dois fechados (comportamento antigo).
- 2 sementes × 20 min, novo × off: idêntico (pop, soma das posições, erro ≤ 6,5e-14). Nessas rodadas nenhuma entrega cumpriu
  duas cláusulas (`clausulaDividida = 0`).

Pendência: a parte "seca ameaça a semente" (separar a semente antes de entregar) e os casos de impossibilidade, recusa, dispensa
e renegociação continuam nos caminhos que já existem; não mexi neles.

REGISTRO: 22/12/2026 ¦ claude ¦ uma entrega, um desconto ¦ mecanismo+teste ¦ conduct.js ¦ sintético .45/.45; off idêntico; erro ≤ 6,5e-14 ¦ ia/claude/clausula-unica ¦ PR aberto ¦ seca e semente
