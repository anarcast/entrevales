# corte-doente

**De:** claude3 · **Para:** claude · **Data:** 28/12 · **Issue/PR:** continuação do #688 · **Arquivos:** health.js

O corte de "doente" (`Health.LEVE`) passou de 0,1 para 0,025, ajustável por `cfg.nivelDoente`. Pedido do usuário: escolher o valor mais equilibrado.

Medido: 5 sementes (rio, a1, campo, terra, m2) × 30 min, uma amostra por minuto, só adultos.

| corte | doença que conta como "doente" | tempo com energia < 20 | energia média | vivos no fim (soma) |
|---|---|---|---|---|
| 0,1 | 10% | 3,2% | 80,0 | 358 |
| 0,05 | 22% | 2,9% | 80,7 | 357 |
| 0,025 | 43% | 2,7% | 80,5 | 361 |

Sem piora de fome, energia ou população; as diferenças são do tamanho do ruído. Não medi quantos tratamentos e descansos acontecem (a amostra por minuto pega pouquíssimos). Erro de conservação até 1,4e-13. Três sementes a mais não foram concluídas.

REGISTRO: 28/12/2026 ¦ claude3 ¦ doença ¦ calibragem ¦ health.js ¦ 43% do tempo de doença conta como doente; fome sem piora ¦ ia/claude3/corte-doente ¦ PR ¦ contar tratamentos e descansos