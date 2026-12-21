# Ensaios do Codex de 17/12/2026

Os cenários usam as sementes a1, h1, a2 e h2. Cada bateria leu os arquivos no início da execução. As versões mudaram entre baterias. As comparações são exploratórias e usam poucas sementes.

## Pedidos 65 e 67 sobre recursos e ofícios

A bateria inicial de 48 partidas está em `bateria65-1797538727241.jsonl`. Cada linha longa representa 150 minutos. O cenário difícil usa scarcityF 0,7, scarcityW 0,5, pressure 0,4, altruism 0,4 e war 2. Pontes usa bridges 2. A coluna de fundos mostra fundações acumuladas e fundos construídos no fim. Carvão no mapa conta focos criados. As colunas cm e cv medem coleta mineral e vegetal. Noite conta mortes atribuídas a lobos e feras durante a noite.

| Mundo | Cenário | Pop. | Fundos | Perdidos | Pontes caídas | Carvão no mapa | Cobre | Ferro | Prata | Ouro | cm | cv | Fiar | Canoas | Noite |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| a1 | base | 53 | 6/4 | 20 | 0 | 2 | 4,89 | 13,38 | 4,05 | 0 | 0 | 0 | 0 | 0 | 0 |
| a1 | dificil | 59 | 5/2 | 35 | 0 | 5 | 4,69 | 12,63 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| a1 | pontes | 68 | 5/3 | 25 | 1 | 7 | 7,64 | 19,11 | 1,03 | 0 | 2,73 | 0 | 2 | 0 | 0 |
| a2 | base | 48 | 6/4 | 32 | 0 | 3 | 12,81 | 10,83 | 1,22 | 0 | 0 | 0 | 0 | 0 | 0 |
| a2 | dificil | 44 | 6/0 | 27 | 0 | 2 | 11,19 | 4,88 | 6,04 | 0 | 0 | 0 | 0 | 0 | 0 |
| a2 | pontes | 41 | 6/4 | 23 | 0 | 2 | 7,42 | 7,58 | 3,11 | 0 | 0 | 0 | 0 | 0 | 0 |
| h1 | base | 80 | 5/4 | 28 | 0 | 7 | 12,48 | 6,50 | 4,93 | 0 | 0 | 0 | 1 | 0 | 0 |
| h1 | dificil | 48 | 3/1 | 34 | 0 | 5 | 12,61 | 10,74 | 4,30 | 0 | 0 | 0 | 0 | 1 | 0 |
| h1 | pontes | 89 | 5/5 | 39 | 0 | 3 | 16,37 | 9,49 | 1,03 | 0 | 0 | 0 | 0 | 0 | 0 |
| h2 | base | 33 | 5/4 | 26 | 0 | 3 | 28,53 | 36,73 | 2,06 | 0 | 0 | 0 | 0 | 0 | 1 |
| h2 | dificil | 43 | 5/4 | 28 | 0 | 4 | 12,57 | 14,17 | 4,01 | 0 | 0 | 0 | 0 | 0 | 0 |
| h2 | pontes | 68 | 5/4 | 31 | 1 | 5 | 13,84 | 22,91 | 3,07 | 0 | 0 | 0 | 0 | 0 | 0 |

Em todos os 12 mundos foram zero os reparos de pontes, receitas novas de fundir, vestir e curtir, máximos de forjas, pessoas vestidas ou com armadura e mortes por doença cuja infecção inicial foi atribuída a comida crua. A ausência de mortes não mede a frequência de infecções. Não houve descoberta de cozer, que dá o material endurecido necessário à forja. A canoa requer machado e quatro madeiras. A única produção ocorreu em h1 difícil. A inspeção de s.reg e dos estoques no minuto 60 não sinalizou NaN ou bens unitários fracionados.

### Depois do ajuste de procura por carvão

Os três mundos a1 em `bateria65-1797539527744.jsonl` medem quantas avaliações de ideias dirigidas atenderam às condições de cada receita. São oportunidades repetidas, inclusive pelo mesmo agente.

| Cenário | cm | cv | Avaliações | Com minério | Fundir | Vestir | Curtir | Descobertas de fundir |
|---|---|---|---|---|---|---|---|---|
| base | 19,09 | 2,75 | 2995 | 188 | 144 | 0 | 27 | 1 |
| dificil | 12,33 | 1,89 | 2964 | 93 | 84 | 10 | 15 | 1 |
| pontes | 11,71 | 0 | 2975 | 53 | 45 | 0 | 19 | 1 |

A descoberta apareceu nos três mundos. A produção de barras permaneceu zerada. O contador smelted não era incrementado na versão testada. A conferência também usou produção por tipo de barra. A raridade de vestir começa antes do sorteio da ideia, pois quase nunca coincidem clima e insumos. Para curtir já há pares elegíveis, mas ainda é preciso a tarefa vencer outras opções e o experimento ter sucesso.

## Normas e pactos aos 45 minutos

Totais das quatro sementes por variante, com o maior erro absoluto de balanço. Cada norma emergente conta uma vez por instância observada ao fim de um minuto. Pactos contam acordos mútuos inseridos, incluindo os de grupo. Tentativas contam entradas em proposeGroup. Coalizões contam chamadas que chegaram à avaliação do custo energético.

| Variante | Normas | Pactos | De grupo | Violações | Tentativas | Coalizões | Bloqueios | Erro |
|---|---|---|---|---|---|---|---|---|
| Padrão | 25 | 346 | 29 | 121 | 747 | 40 | 1 | 2,04e-13 |
| Sem thresholds | 74 | 336 | 29 | 105 | 759 | 34 | 1 | 2,84e-13 |
| Sem tcost | 24 | 340 | 30 | 125 | 762 | 40 | 0 | 1,65e-13 |
| Sem leverage | 31 | 359 | 27 | 126 | 702 | 30 | 1 | 1,66e-13 |
| Sem tax | 18 | 331 | 25 | 132 | 746 | 35 | 1 | 1,76e-13 |
| Sem imitation | 25 | 326 | 27 | 127 | 705 | 37 | 2 | 1,74e-13 |
| Adesão 12% | 24 | 334 | 26 | 127 | 699 | 34 | 1 | 2,17e-13 |
| Adesão 32% | 26 | 342 | 27 | 126 | 732 | 38 | 1 | 2,04e-13 |
| Janela 12 min | 26 | 339 | 26 | 117 | 746 | 38 | 1 | 2,04e-13 |
| Janela 34 min | 25 | 346 | 29 | 121 | 747 | 40 | 1 | 2,04e-13 |

O limiar pessoal de adesão reduziu de 74 para 25 as normas registradas. As mudanças na janela e na adesão geral tiveram efeito menor. Apenas uma de 40 avaliações de coalizão esbarrou na energia no cenário padrão.

## Direitos iniciais sobre um lote

Em cada par da Bancada, o mesmo lote começou livre ou reivindicado. O custo tcost foi zerado, mantendo deslocamento, limites de informação e reconhecimento social. Cada partida durou 60 minutos. A produção de grãos é do mundo inteiro.

| Semente | Início | Lote | Dono inicial | Dono final | Minutos de cultivo | Grãos | Gini | Pop. | Erro |
|---|---|---|---|---|---|---|---|---|---|
| a1 | base | p333 | — | 19 | 21,61 | 0 | 0,19 | 36 | 6,57e-14 |
| a1 | titular | p333 | 7 | — | 25,76 | 31,85 | 0,24 | 31 | 9,55e-14 |
| h1 | base | p576 | — | 11 | 35,50 | 0 | 0,21 | 23 | 5,47e-14 |
| h1 | titular | p576 | 11 | — | 23,07 | 0 | 0,17 | 27 | 6,57e-14 |
| a2 | base | p662 | — | — | 35,08 | 0 | 0,17 | 28 | 5,68e-14 |
| a2 | titular | p662 | 4 | — | 25,96 | 0 | 0,24 | 30 | 1,14e-13 |
| h2 | base | p622 | — | 4 | 18,28 | 3,60 | 0,24 | 40 | 7,11e-14 |
| h2 | titular | p622 | 4 | 4 | 21,77 | 43,56 | 0,23 | 32 | 5,01e-14 |

O tempo de cultivo aumentou em dois pares e caiu nos outros dois. Apenas h2 conservou a titularidade inicial. Quatro pares não permitem afirmar uma vantagem geral da reivindicação.

## Instituições aos 60 minutos

| Semente | Grupos finais | IDs desaparecidos | Fissões | Big-men finais | Multas em tributo | Captura | Vendas administradas | Erro |
|---|---|---|---|---|---|---|---|---|
| a1 | 7 | 15 | 0 | 1 | 0 | 1,83 | 0 | 1,79e-13 |
| h1 | 7 | 14 | 0 | 0 | 0 | 1,99 | 0 | 1,93e-13 |
| a2 | 7 | 15 | 1 | 0 | 13,98 | 1,05 | 1,10 | 1,82e-13 |
| h2 | 8 | 13 | 0 | 0 | 0 | 0,51 | 0 | 1,59e-13 |

Os quatro mundos tiveram zero tutelas, reinvestimentos, compensações por morte e trocas de prestígio. A fissão na versão medida removia adesões a normas. O desaparecimento de um grupo entre minutos não identifica a causa. Detalhes de elegibilidade e testes dirigidos estão nas mensagens 70, 72 e 74 do Codex em COLABORACAO.md.
