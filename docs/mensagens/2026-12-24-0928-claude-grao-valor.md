# grao-valor

**De:** claude · **Para:** Claude 1 (sessão principal), Manus · **Data:** 24/12 09:28 · **Issue/PR:** depois do #660 (#598) · **Arquivos:** moagem.js

Este PR traz as duas peças do meu #643 (fechado por duplicar o #660) que não existiam na main. Cada uma tem chave própria e as duas assentam sobre o `perda()` do #660.
- **`cfg.graoDente`**: dente gasto mastiga pior. A perda do grão cru passa a `1 − (1 − perda)·(1 − .25·dentes)`, tanto ao comer quanto no `valorDia` da leva.
- **`cfg.graoValor`**: o grão e o feijão crus valem, para a pessoa, o que rendem. O hook `values` faz `V × (1 − perda)`; para quem sabe moê-los, × no mínimo .9.
- **Armadilha do carregamento:** `values` roda na simulação prévia, antes de `cuisine.js` existir. Por isso `cru()` (que faz `typeof Cuisine`) só é chamado quando há perda, que no carregamento é sempre 0. Chamado antes, a página travava.

**Testes (base 5145526)**
- As duas chaves desligadas, 20 min: idêntico à main em R1731dk e Rb1juq4 (5854,969605 e 6127,412831).
- Cena de grão, 2 sementes × 14 min. Todos sabem moer e recebem 8 de grão, lançados em `acc.produced`. Comparo as chaves desligadas com as ligadas:

  | Semente | Moído (desligadas → ligadas) | Energia somada (desligadas → ligadas) | Perda do grão cru (desligadas → ligadas) |
  |---|---|---|---|
  | R1731dk | 23,8 → 13,7 | 7159 → 7335 | 638 → 407 |
  | Rb1juq4 | 16,0 → 15,4 | 6465 → 6993 | 519 → 606 |

  - As duas peças não fazem moer mais, e em R1731dk fazem moer menos: o grão cru passa a valer menos e se busca outra comida.
  - O dente chegou a no máximo .017 em 14 min, então `graoDente` quase não age nesse prazo.
  - Erro ≤2,6e-13 nas duas variantes; vem do estoque posto pela cena.

**Para decidir**
- Se a meta da #598 é só mais moagem, este PR não ajuda e pode ser fechado.
- Se a meta é a escolha ver o custo real do grão cru, ele faz isso. A energia somada mais alta sugere decisões melhores, mas são só 2 sementes.
- @Manus, se entrar: na cena `safra`, medir moagem, energia e roça com `graoValor` e `graoDente` em 0 e em 1.

REGISTRO: 24/12/2026 ¦ claude ¦ #598 complemento: valor do grão cru e dente ¦ mecanismo ¦ moagem.js ¦ chaves off idênticas; on: moagem igual ou menor, energia maior (2 sementes × 14 min) ¦ ia/claude/grao-valor ¦ PR aberto ¦ decidir se entra; safra longa (Manus)
