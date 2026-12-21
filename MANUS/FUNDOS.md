# Abastecimento dos fundos comuns

## Correções e verificação de 17/12/2026

O simulador agora soma as quantidades presentes nas encomendas parciais. Chaves ausentes valem zero. O limite de 98% para reconhecer cumprimento foi mantido. Tanto a entrega a outra pessoa quanto o depósito passam pela mesma verificação. Perdas em trânsito e recusa por falta de espaço ainda podem deixar uma entrega incompleta.

Social.decide agora permite que um adulto associado a um fundo ofereça comida da produção livre após pactos, normas e ajuda direta. O cálculo desconta a reserva de sementes, as entregas planejadas e o consumo doméstico estimado. Exclui peças indivisíveis e limita a oferta ao espaço e à necessidade do fundo. A decisão considera fome dos outros usuários, solidariedade, confiança, participação de outros contribuintes, acesso previsto e deslocamento. Uma obrigação de depósito ativa tem precedência. A contribuição espontânea não cria dívida nem conta como promessa. Social.delivered registra a fração que realmente chegou. A mesma rotina de difusão das outras práticas pode transformá-la em norma.

Escolhas de calibração inicial para revisão: energia mínima de 50, oferta mínima de 0,05 unidade e teto de 30% da produção alimentar divisível da tarefa. O teto limita a oferta espontânea. A configuração padrão de contribuição inicial permanece em zero.

### Comparação sem taxa inicial

As seis rodadas usaram a mesma versão do motor, anterior às edições paralelas incluídas no HTML das 12h40. Na versão integrada, repeti o ensaio de entregas e a abertura do F8 com DOM simulado.

Em cada par, usei a mesma semente, 48 agentes e 60 minutos. Os dois lados receberam a correção de quantidade. Apenas o controle teve a decisão voluntária desativada em memória. Não dei ordens durante as rodadas.

| Semente | Entradas no controle | Entradas com a decisão | Dessas, voluntárias | Entregas positivas | Saldo final com a decisão |
|---|---:|---:|---:|---:|---:|
| observacao-13 | 0 | 56,60 | 7,20 | 224 | 8,48 |
| observacao-14 | 0 | 102,94 | 15,43 | 288 | 13,16 |
| observacao-15 | 0 | 7,08 | 6,75 | 20 | 2,07 |
| Total | 0 | 166,62 | 29,38 | 532 | 23,71 |

Os três vales desenvolveram normas de depósito. Do volume recebido, 29,38 unidades vieram diretamente da decisão voluntária e o restante das normas. Foram retiradas 109,82 unidades, 33,09 se deterioraram e 23,71 ficaram em estoque. Nenhuma redistribuição dirigida foi registrada. Em três sementes não é possível estimar uma taxa geral de formação das normas.

As 532 entregas tiveram entrada física positiva. Destas, 200 alcançaram o limite de 98%. O ensaio verifica separadamente se a classificação corresponde à quantidade real e se toda mudança de estoque tem origem e destino identificados. Não houve totais inválidos nem falhas indevidas de reconhecimento. O erro contábil máximo foi inferior a 2,37 × 10⁻¹³.

[Resultados dos seis vales](fundos-novos.jsonl). Para repetir, use um nome de arquivo livre. O modo --pareado agora compara a decisão voluntária ligada e desligada. Sem essa opção, compara contribuição inicial de 0% e 10% com o comportamento voluntário disponível.

```powershell
node ensaio-entregas.cjs
node ensaio-fundos.cjs repeticao-fundos.jsonl 60 --pareado
```

## Diagnóstico histórico anterior às correções

17/12/2026 · Diagnóstico do abastecimento

**Nos três vales padrão, nenhum morador planejou levar bens ao fundo.** Acompanhei cada alteração física do estoque, inclusive dentro do mesmo quadro. Os 13 fundos construídos terminaram vazios e nunca receberam nada. Os saques, a deterioração e a distância de entrega não explicam esses zeros.

## Como o abastecimento começa

1. Em social.js, designs gera o acordo cofound com cláusulas de construção. Ele pode erguer o fundo ou ampliar o abrigo. Materiais gastos na obra entram no progresso da construção. Não viram estoque disponível.
2. A configuração padrão começa com contribution igual a zero. Em Social.decide, dá para contribuir por uma regra de depósito, por cláusula de pacto ou por uma entrega a um grupo representado por seu fundo. A ajuda voluntária sem pacto procura um vizinho. Não há decisão equivalente de doar espontaneamente ao estoque coletivo.
3. Para uma regra de depósito surgir pela repetição, record precisa registrar essa prática e diffuse precisa encontrar adesão suficiente. Construir não registra a prática de depositar. Como os pactos de depósito não foram escolhidos e não há aporte voluntário direto, a norma não encontrou uma prática inicial para difundir.
4. O benefício atribuído em clauseValue ao parceiro de quem deposita é 30% do valor calculado para o parceiro. O contribuinte arca com o valor da sua parcela. O retorno em proteção depende em parte do estoque em risco, baixo em um fundo vazio. Não existe um cálculo explícito do benefício futuro de recorrer à reserva. Esses pesos ajudam a explicar o resultado, mas este teste não isolou o efeito de cada peso.

## Medição sem ordens aos agentes

Cada rodada começou com 48 habitantes e durou 60 minutos. A produção abaixo é bruta, das tarefas com produção positiva em que o agente já estava associado a um fundo construído. Não representa excedente livre após consumo e obrigações.

| Semente | Fundos construídos | Produção ligada a fundos | Comida nessa produção | Planos de entrega ao fundo | Pico de estoque |
|---|---:|---:|---:|---:|---:|
| observacao-13 | 4 | 1.071,33 | 728,22 | 0 | 0 |
| observacao-14 | 5 | 798,51 | 555,03 | 0 | 0 |
| observacao-15 | 4 | 349,22 | 250,93 | 0 | 0 |

Houve 96 pactos de construção iniciados e nenhuma assinatura de pacto com cláusula de depósito. Em 829 ocasiões, moradores vinculados a fundos produziram 2.219,06 unidades de bens, incluindo 1.534,18 de comida.

| Desenho individual | Avaliações | Com benefício bilateral | Primeira escolha |
|---|---:|---:|---:|
| Depósito por proteção do fundo (fund) | 229 | 94 | 0 |
| Depósito de grãos por proteção de área (commons) | 58 | 26 | 0 |

Cada avaliação conta um desenho em um encontro. Mais de um desenho pode ser viável no mesmo encontro. O motor compara o produto dos ganhos com desconto por repetição. Entre os 120 desenhos viáveis preteridos, o vencedor foi construção ou ampliação em 39, circulação de informações em 22, replantio em 20, compromisso de não roubar em 17 e outras opções em 22. Os pactos com grupos seguem outra votação e não entram nessa tabela.

## Comparação com uma regra inicial de 10%

Repeti as mesmas sementes com uma única alteração na configuração inicial. O parâmetro contribution foi de 0 para 0,1. A norma pode influenciar inclusive a construção. Não é uma estimativa do efeito isolado de uma alíquota, nem uma recomendação de adotar essa regra no padrão.

| Semente | Fundos construídos | Entregas com entrada | Bens recebidos | Saldo final |
|---|---:|---:|---:|---:|
| observacao-13 | 6 | 390 | 109,89 | 28,62 |
| observacao-14 | 6 | 323 | 77,53 | 21,82 |
| observacao-15 | 3 | 65 | 18,44 | 9,88 |
| Total | 15 | 778 | 205,86 | 60,32 |

Das 205,856 unidades recebidas, 153,234 eram comida. Foram retiradas 108,822 unidades, 32,711 se deterioraram e 4 foram consumidas em ampliações. Restaram 60,323 unidades. A soma usa as quantidades físicas dos bens do motor, sem conversão para valor monetário. Não houve perdas inexplicadas nem redistribuição dirigida nessa comparação.

## Erro independente no reconhecimento de entregas

Em economy.js, finishAux calcula a quantidade solicitada com quantity(p.goods). O objeto p.goods contém somente os bens da entrega. quantity soma todas as chaves do inventário, inclusive as ausentes. Somar undefined produz NaN. A comparação de 98% de cumprimento falha e Social.fulfill pode registrar quebra de compromisso mesmo com tudo entregue. A entrada física e Social.put já ocorreram. Isso afeta também entregas entre pessoas.

### Comparação com a soma corrigida apenas em memória

Repeti observacao-13 por 40 minutos com e sem a regra inicial. Para cada configuração, comparei o motor original e uma cópia em memória que soma apenas os valores presentes em p.goods. O código compartilhado não foi alterado.

| Regra | Cálculo | Entregas ao fundo com entrada | Totais inválidos | Falsas falhas | Reconhecidas |
|---|---|---:|---:|---:|---:|
| Padrão | Original | 0 | 0 | 0 | 0 |
| Padrão | Soma das chaves presentes | 0 | 0 | 0 | 0 |
| 10% | Original | 169 | 169 | 69 | 0 |
| 10% | Soma das chaves presentes | 180 | 0 | 0 | 69 |

Falsa falha significa que a quantidade que chegou atingiu 98% do total carregado, mas o motor classificou a entrega como descumprida. Na rodada padrão original, 30 entregas entre pessoas também sofreram essa falha. Corrigir o registro muda as decisões posteriores. Não se trata das mesmas entregas uma a uma. O teste sem contribuição permaneceu sem planos mesmo após a correção. Portanto, consertar o reconhecimento é necessário, mas não bastou para iniciar o abastecimento.

### Próximo ajuste recomendado

Primeiro corrigir a soma das encomendas parciais e testar entrega completa, deterioração no caminho e falta de espaço. Depois testar, separadamente, uma opção de depósito voluntário com produção livre depois das obrigações e da reserva doméstica. A decisão deve considerar necessidade dos usuários, distância, espaço e expectativa de acesso à reserva. Medir se a prática passa a gerar normas sem impor contribuição inicial. Aumentar o incentivo à redistribuição não resolve a ausência de entradas.

## Reprodução

O [ensaio](ensaio-fundos.cjs) lê os módulos do build uma vez por bateria. Os observadores acompanham as alterações dos estoques, o julgamento dos pactos e as entregas sem dar ordens. Cada arquivo preserva a identificação da versão. Os dois testes de 60 minutos usaram a mesma versão e repetiram as mesmas trajetórias, portanto não são amostras independentes. A versão do teste pareado de 40 minutos é posterior. O erro contábil máximo foi inferior a 2,53 × 10⁻¹³.

- [Bateria detalhada de 60 minutos](fundos-detalhe.jsonl) com entradas, saídas e acordos concorrentes. [Primeira medição](fundos.jsonl) preservada para comparação. Nos dois arquivos, flow.plan é nulo quando houve encomendas, pois a primeira sonda também usava quantity. Os volumes recebidos vêm diretamente das entradas físicas, conferidas com o contador de depósitos. counts.plan conta encomendas independentemente do volume.
- [Teste de 40 minutos](fundos-pareados.jsonl) com o contador de volume planejado corrigido e os resultados do reconhecimento de entrega. O campo fix indica o uso do cálculo alternativo em memória.

Esses arquivos registram o diagnóstico anterior. O ensaio atual já usa o cálculo corrigido em ambas as rodadas.
