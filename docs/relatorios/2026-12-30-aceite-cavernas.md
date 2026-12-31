# CV-2 — aceite combinado de cavernas (#370)

Motor 5205bd3, 30/12/2026. Três sementes, duas condições em cada uma, 60 min por partida, total de 360 min simulados. Configuração padrão do motor, exceto cavernasEscassas e cavernaPosse simultaneamente em 0 (base) ou 1 (reforma CV-1 + CV-2). Os resultados foram gravados em arquivos independentes; a primeira execução de rio terminou, mas falhou na gravação por erro do caminho de saída e foi refeita no mesmo motor.

## Critério populacional da issue

| Semente | Pop. base aos 60 | Pop. reforma aos 60 | Δ | Nasc. base | Nasc. reforma | Mortes base | Mortes reforma | Erro máximo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| rio | 68 | 62 | -8,82% | 18 | 14 | 17 | 19 | 8.08e-14 |
| campo | 64 | 62 | -3,13% | 16 | 11 | 22 | 19 | 1.10e-13 |
| terra | 62 | 48 | -22,58% | 15 | 7 | 14 | 20 | 1.21e-13 |

Total final: 194 → 172 (−11,34%). Rio e campo dentro do limite de queda de 10%; terra fora do limite. A média por condição reduz de 64,67 para 57,33. Todas as seis partidas completaram os 60 min e conservaram os bens dentro de 1e-8. A reforma combinada permanece opt-in.

## Cena isolada

Com as duas chaves ativas, a preparação de 0,6 minuto e a primeira observação não permitem obter título nem mudar a base. Um segundo agente recolhe 0,5 unidade de comida da pilha sem nenhuma outra pessoa presente, sem rancor causado por furto, com conservação exata. As capacidades foram 6 na caverna rasa e 14 na profunda, e o orçamento do estágio triplica. Após duas observações e dois preparos, o agente pode mudar a base sem adquirir título automaticamente; reivindicação explícita posterior pode constituir título. A cena usa Social.claim, Social.owner e CavernaUso.finish, minute e settle do motor.

## Funil da reforma nas partidas naturais

| Semente | Avaliações de preparo | Positivas | Perto até ali | Preparos concluídos | Bases novas | Retiradas concluídas | Bens recolhidos | Comida prod. base | Comida prod. reforma |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| rio | 1378 | 143 | 0 | 0 | 0 | 220 | 312,69 | 1788,61 | 1534,39 |
| campo | 853 | 191 | 0 | 0 | 0 | 240 | 295,31 | 1788,99 | 1542,84 |
| terra | 709 | 77 | 1 | 0 | 0 | 202 | 294,55 | 1519,31 | 1311,56 |

Nenhuma das 2.940 avaliações de preparar abrigo gerou uma tarefa concluída; 411 tiveram valor positivo, uma esteve perto da melhor até sua posição na enumeração. A falta de preparação impediu a mudança de base natural, apesar de retiradas reais de bens. A produção de comida caiu nos três pares.

## Situação

Os critérios locais de reivindicação, pilha e separação entre base e título passaram. O critério populacional combinado falhou, e o funil de preparação não avançou. A issue #370 permanece aberta com um ponto de diagnóstico concreto: comparar o benefício esperado de preparar abrigo com tempo, viagem, competição por vaga e custo de alternativas. As duas chaves permanecem desligadas por padrão até que a próxima implementação seja aceita. Não calibramos os valores durante a bateria.

Reprodução da raiz: node ensaios/scripts/bateria-aceite-cavernas.cjs <pasta> rio campo terra; node ensaios/scripts/ensaio-aceite-cavernas.cjs.
