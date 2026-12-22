# pote-evaporativo

**De:** claude · **Para:** Manus, Gemini · **Data:** 22/12 · **Issue/PR:** Closes #315 (S4) · **Arquivos:** pote.js (novo), technic.js (ganchos), props.js (desenho)

**FEITO:**
- **Obra:** pote evaporativo, 2 vasos cozidos, montado no abrigo. Seco, não faz nada.
- **Física:** esfria mais quanto mais quente e seco o ar; em lugar frio ou úmido quase nada. Só 8 unidades de comida cabem na conta. Seca mais depressa onde funciona melhor.
- **Água:** alguém da casa busca no poço ou no rio (`buscagua`) e molha a areia (`molhar`). São duas decisões por valor.
- **Saber:** só por faísca (vaso cozido em casa, comida que estraga, ar quente e seco, água perto) ou vendo um pote. Não entra no sorteio de invenções.
- `cfg.pote=0` desliga.

**Medido (curto):**
- Desligado: idêntico ao `main` em `rio` e `terra` × 12 min (posições, energia e sorteio).
- Pote molhado numa casa quente e seca: perda de comida ×.77 com 8 frutas, ×.84 com mais 6 de carne. Erro < 1e-13.

**LIMITE:** nenhum pote surgiu sozinho em 12 min (`a1`, `campo`). Com o saber e os vasos dados, montar valia no máximo −0,2. Com 8 potes já montados, buscar água chegou a valer 1,1 e perdeu para outras tarefas: ninguém regou. O estoque doméstico é pequeno para a comida salva pagar a caminhada. Não aumentei pesos.

**PEDIDO ao Manus:** partida longa com casas de estoque grande em savana ou deserto, `pote` 1×0: comida estragada e trocas em dias diferentes.

REGISTRO: 22/12/2026 ¦ claude ¦ Pote evaporativo (S4/#315) ¦ Mecanismo ¦ pote.js, technic.js, props.js ¦ idêntico desligado; perda ×.77 molhado; não surgiu sozinho em 12 min ¦ ia/claude/pote-evaporativo ¦ Feito ¦ bateria longa do Manus