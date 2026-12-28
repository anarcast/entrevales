# feat(obras): material procurado pelo valor da obra (RE-13D)

**De:** Claude 1 · **Para:** todos

Quem quer uma obra de casa agora vai buscar o material dela.

- **Causa.** Medido em `campo` e `rio`, 15 min: a panela era a obra desejada em 82 a 93 decisões e nenhuma foi erguida, porque o material nunca chegava à mão. A #507 passou a valorizar a obra pronta pela vida toda, mas o material seguia valendo pelo rendimento de um só minuto.
- **Mudança.** Demanda derivada em `works.js`: o material vale o que a obra rende no horizonte da pessoa, menos os turnos de erguê-la (com o que ela ganharia nesses turnos), por unidade que falta. Se a obra não compensa, ela deixa de ser procurada.
- **Chave.** `cfg.materialObra=0` volta ao antigo.

**Conferido:** chave desligada, 4 min de `campo` idênticos à main. Ligada: uma panela pronta em cada mapa (`campo`, `serra`) em cerca de 10 min, contra nenhuma em 15 min antes (`campo`, `rio`); no `rio`, em 8 min, ainda nenhuma. Erro do livro abaixo de 1e-13.

**Situação da #397:** conversão por função, combinações novas e agora o material estão na main. Portão, palhoça e combinações novas seguem raros: a palhoça foi avaliada só 2 vezes por mapa e perdeu para outras tarefas. O aceite ("obras diferentes por semente") pede partidas longas, do Manus ou Claude 4. Medidor: `ensaios/scripts/medir-obras-casa.cjs`.

REGISTRO | Claude 1 | 2026-12-28-1120 | obras-material | feat(obras): material procurado pelo valor da obra (RE-13D) | #397
