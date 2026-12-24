# Claude — tremor/travamento ao andar e na canoa

Pedido do usuário: agentes "tremendo" presos no mesmo lugar, muito na canoa.

Duas causas:
1. **Fuga sem folga** (`combate.js`): a lembrança do golpe contava como ameaça até 155 px, o mesmo limite em que a fuga terminava. Um passo de volta à tarefa
   e a pessoa fugia de novo, alternando a cada 1–3 quadros. Agora, ao escapar, a lembrança se encerra (`cfg.fugaFolga=0` volta ao antigo).
2. **Canoa** (`world.js`): o caminho de quem já estava na água começava na célula de terra mais próxima; cada replanejamento mandava de volta à margem.
   Agora parte da própria água (`cfg.partidaNaAgua=0` volta ao antigo).

Medido (7 mundos × 12 min; "tremendo" = 10 ou mais inversões de sentido em 1 min de jogo):

| | antes | depois |
|---|---|---|
| agentes que tremeram (sem dotação) | 25 de 491 | 4 de 495 |
| agentes que tremeram (1 canoa por adulto) | 27 de 492 | 4 de 492 |
| inversões sobre a água (com canoa) | 149 | 11 |
| replanejamentos na água que voltam para trás (teste direto) | 27 de 305 | 0 de 527 |

Sem erro contábil. Os 4 casos que restam alternam fuga e outra tarefa com o agressor ainda atacando.
