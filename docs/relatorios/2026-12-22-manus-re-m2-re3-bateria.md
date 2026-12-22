# RE-3 — sombra ecológica da pesca

**Issue agregadora:** #387 (RE-M2)
**Componente:** #375 (RE-3), integrado na `main` pelo PR #407
**Data:** 22/12/2026
**Commit testado:** `6a7b8ca` (`main`, PR #418)
**Agente:** Manus

## Resultado

No estresse controlado de fome, a biomassa agregada dos cardumes lacustres permaneceu entre 50,87% e 74,91% do máximo. Em cada semente, porém, ao menos um cardume caiu abaixo de 25% antes da parada. A variante base preservou melhor o cardume mais pressionado que `sombra:0` em duas sementes; na terceira, os valores foram iguais.

O resultado não fecha a aceitação formal. O critério da Issue pede biomassa acima de 25% em lagoa isolada. Este primeiro ensaio mediu 19 cardumes lacustres agregados por mundo e também registrou o mínimo individual. Assim, a média agregada passou de 25%, mas o cardume mais pressionado não. É necessária uma bateria focada em uma lagoa isolada, com perfis sociais randomizados e pareados.

Todas as partidas terminaram sem alerta contábil. O maior `errMax` foi `6,48e-14`.

## Protocolo executado

A execução usou `Bateria.rodar` no navegador cloud, com três sementes pareadas, `minutos:15` como teto e `workers:3`. Configuração comum: `population:72`, `mapSize:2.4`. Variantes: `base:{}` e `sem_sombra:{sombra:0}`. Foi aplicado o choque contabilizado `fome` no minuto 1. A parada precoce ocorreu quando o cardume lacustre com menor fração de estoque caiu abaixo de 25% do máximo; todas as partidas pararam por `sucesso` entre os minutos 3 e 14.

As métricas incluíram biomassa lacustre agregada, mínimo individual entre cardumes lacustres, uso registrado por cardume, `Sombra.summary(s).descontos` e erro contábil. O mapa gerou 19 cardumes lacustres por semente.

## Partidas

| Semente | Variante | `tFinal` | Biomassa agregada | Mínimo individual | Uso registrado | Descontos Sombra | `errMax` |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RE3-rio | base | 14 | 50,87% | 24,48% | 62,47 | 28 | 6,48e-14 |
| RE3-rio | sem_sombra | 14 | 51,88% | 23,28% | 64,92 | 0 | 4,71e-14 |
| RE3-campo | base | 9 | 56,82% | 23,67% | 45,24 | 82 | 5,68e-14 |
| RE3-campo | sem_sombra | 4 | 64,91% | 13,19% | 30,46 | 0 | 2,22e-14 |
| RE3-serra | base | 3 | 74,91% | 23,63% | 17,70 | 6 | 8,88e-15 |
| RE3-serra | sem_sombra | 3 | 74,91% | 23,63% | 17,70 | 0 | 8,88e-15 |

`alertaContabil:false` em todas as seis partidas. Nenhuma amostra foi dispensada por Z-stop.

## Limites e próximo passo

Este ensaio precedeu a orientação do usuário para randomizar sementes, grupos, regras sociais e perfis individuais. As sementes eram rótulos determinísticos, e o mundo usou grupos e perfis padrão. O par base/controle manteve o mesmo seed e as mesmas opções iniciais em cada partida.

A próxima execução deve usar sementes novas sorteadas antes da bateria e sortear combinações válidas de `groups`, `terms` e `profiles`. Cada combinação deve ser idêntica dentro de seu par base/controle. O relatório precisa identificar o cardume isolado, sua fração inicial/final, a pressão de pesca e as normas/grupos/perfis usados.
