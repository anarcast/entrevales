# RE-6 — consignação entre mercados distantes

**Issue agregadora:** #386 (RE-M1)
**Componente:** #378 (RE-6), integrado na `main` pelo PR #412
**Data:** 22/12/2026
**Commit testado:** `6a7b8ca` (`main`, PR #418)
**Agente:** Manus

## Resultado

A bateria não confirmou consignação entre povoados distantes. As seis partidas terminaram sem depósitos, unidades consignadas, vendas ou compras itinerantes. Em duas das três sementes apareceram quatro mercados separados por mais de 1.690 px, mas não surgiram casas construídas nem contratos de consignação. Esses casos não demonstram falha do mecanismo: faltou oportunidade de ativá-lo.

Todas as seis partidas são contabilmente válidas. `alertaContabil` foi `false` em todas; o maior `errMax` foi `1,31e-13`, abaixo do limite de `1e-8`.

## Protocolo executado

A execução usou `Bateria.rodar` no navegador cloud, com `minutos:15`, `workers:3` e três sementes pareadas. Configuração comum: `population:72`, `mapSize:2.4`. Variantes: `base:{}` e `sem_cons:{consignacao:0}`. Não foram aplicados dotações ou choques. A base tinha parada precoce quando `mercadorCompra > 0`; nenhuma partida satisfez a condição e todas chegaram ao teto de 15 minutos.

As métricas incluíram `Consignacao.summary(s)`, contadores `mercadorCompra`/`mercadorVenda`, número de mercados, maior distância euclidiana entre mercados e erro do livro.

## Partidas

| Semente | Variante | Minutos | Mercados | Distância máxima | Depósitos / unidades / vendas | Compra/venda itinerante | `errMax` | Parada |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| RE6-rio | base | 15 | 0 | 0 px | 0 / 0 / 0 | 0 / 0 | 1,18e-13 | fim |
| RE6-rio | sem_cons | 15 | 0 | 0 px | 0 / 0 / 0 | 0 / 0 | 1,18e-13 | fim |
| RE6-campo | base | 15 | 4 | 1.697,2 px | 0 / 0 / 0 | 0 / 0 | 7,90e-14 | fim |
| RE6-campo | sem_cons | 15 | 4 | 1.697,2 px | 0 / 0 / 0 | 0 / 0 | 7,90e-14 | fim |
| RE6-serra | base | 15 | 4 | 1.746,9 px | 0 / 0 / 0 | 0 / 0 | 1,31e-13 | fim |
| RE6-serra | sem_cons | 15 | 4 | 1.746,9 px | 0 / 0 / 0 | 0 / 0 | 1,31e-13 | fim |

O maior erro não nulo observado durante as partidas foi `1,31e-13`; `alertaContabil:false` em todas. Nenhuma amostra foi dispensada por Z-stop.

## Limites e próximo passo

Este ensaio precedeu a orientação do usuário para randomizar também grupos, regras sociais e perfis individuais. Ele usou sementes fixas e os grupos/perfis sociais gerados pelo padrão do motor, sem variações explícitas de `groups`, `terms` ou `profiles`. A próxima bateria deve anotar essas variações e manter cada par base/controle com o mesmo mundo e os mesmos perfis.

Como a exposição foi nula, recomenda-se um ensaio sintético curto que produza as pré-condições necessárias (casa/keeper, mercado e relações), além de uma amostra aleatória de configurações sociais. Não estender a duração além do horizonte curto sem autorização específica.
