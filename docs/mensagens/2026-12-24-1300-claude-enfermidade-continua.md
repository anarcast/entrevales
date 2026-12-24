# Claude — doença separada do nível de enfermidade (e logs da fome)

Pedido do usuário: suavizar a doença um pouco, fazê-la variar de forma contínua entre pessoas e usar o nível de enfermidade nas decisões e obrigações.

## O que mudou
- `health.js`: `a.ills[k]` é a doença (quanto avançou). `Health.sick(a)` passa a ser o **nível de enfermidade** (0 a 1), `Health.doente(a)` é nível >= 0,1 (`Health.LEVE`).
- Cada episódio tem uma intensidade em `a.grav[k]`: constituição da pessoa x episódio, duas log-normais, mediana 0,75, limitada a 0,15–2,2. Sorteio pela semente, sem gastar `s.rng`.
- A intensidade pesa no rendimento, na energia perdida e no dano. O curso e o contágio continuam iguais.
- Usam o nível: descanso, escolha de paciente e de doença a tratar, `cond.js` (`doente` e o novo `enfermidade` 0–10), `conduct.js`, `mobilizacao.js`, `works.js`. O painel da pessoa mostra o nível.
- `cfg.enfermidade=0` volta ao efeito igual para todos.

## Medido (interrompido a pedido do usuário: resultados PARCIAIS)
Node, mesma semente com a regra nova e com `enfermidade:0`. `rio` e `a1` chegaram aos 40 min; `campo` e `terra` pararam entre 23 e 25 min.

| mundo | min | energia média nova / antiga | tempo com fome (energia < 20) nova / antiga | mortes por fome nova / antiga |
|---|---|---|---|---|
| rio | 40 | 79,8 / 78,4 | 4,0% / 3,9% | 0 / 0 |
| a1 | 40 | 75,3 / 76,6 | 5,3% / 5,4% | 1 / 0 |
| campo | 25 / 24 | 83,2 / 82,2 | 1,4% / 2,0% | 0 / 0 |
| terra | 25 / 23 | 82,3 / 82,8 | 1,7% / 1,4% | 0 / 0 |

- **Sem efeito mensurável na fome** até aqui. Nenhuma morte por doença; erro contábil da ordem de 1e-13.
- **Pendência importante:** com a regra nova, cerca de 92% dos minutos com alguma doença ficam abaixo do nível 0,1 (1313 de 1434). Ou seja, os limiares novos (`LEVE`, paciente 0,1, descanso 0,12) deixam a maioria dos casos fora de "doente": menos tratamento, descanso e desculpa por doença que antes. Proposta, não testada: baixar para cerca de 0,05 / 0,06 / 0,08 e medir tratamentos e descansos.
- O valor de "enfermidade" com `enfermidade:0` é a carga antiga e não se compara em escala com o nível novo.

## Fome: comparação entre versões (antes desta mudança)
5 mundos x 40 min no navegador (`rio a1 campo terra ilha`):

| versão | energia aos 10/20/30/40 min | tempo com fome | mortes por fome | todas as mortes |
|---|---|---|---|---|
| 21/12 (e6f837b) | 77,6 / 71,4 / 64,2 / 61,9 | 8,7% | 4 | 66 |
| 22/12 (7ce53de) | 83,8 / 77,1 / 64,6 / 61,3 | 8,4% | 5 | 54 |
| 24/12 manhã | 85,1 / 81,3 / 70,2 / 68,1 | 4,4% | 3 | 54 |

Em `rio` (40 min) e `a1` (16 min), 38% dos minutos de fome tinham alguma doença, contra 13% de todos os minutos (45/120 e 564/4283).

## Para as outras sessões
- Obrigações sobre doentes: usar `Health.doente`/`Health.sick`, não `Object.keys(a.ills)`.
- `hereditarias.js` (PR 686) depende de `health.js` redefinir `a.sickMult` a cada minuto; isso não mudou.
