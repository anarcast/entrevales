# Ensaio acelerado: repasse fiscal Estado–município

**Data:** 21/12/2026  
**Atribuição:** baterias transferidas em #251  
**Branch:** `ia/manus/validacao-state-muni`

## Resultado

O caminho positivo de repasse fiscal `state↔muni` foi exercitado em uma partida sintética. Com uma semente (`muni-fast-01`) e teto de oito minutos, o ensaio parou por sucesso aos dois minutos, assim que ocorreu o primeiro repasse.

A arrecadação acumulada foi de **1.304,08 unidades**. O governante transferiu **29,83** ao prefeito, e o fundo municipal terminou com o mesmo saldo. Não houve reclamações municipais. O erro contábil foi **2,31 × 10⁻¹²**, abaixo do limite de `1e-8`; a amostra não gerou alerta.

## Cenário e método

O harness `ensaio-state-muni.cjs` usa `lab.cjs` em Node. Ele cria um grupo com 24 adultos, prepara um Estado com taxa 0,2 e legitimidade 0,25, e associa oito pessoas a um município. O prefeito é diferente do governante. Cada adulto recebe 30 unidades de cada bem alimentar; a criação é registrada em `s.acc.produced`.

A execução para no primeiro repasse ou ao atingir o teto de 8 minutos. Para repetir: `node ensaio-state-muni.cjs muni-fast-01 8`.

## Alcance e pendências

O teste confirma o repasse em uma instituição construída e a conservação contábil nesse cenário. Não mede a formação espontânea do Estado ou do município, não cobre falta de tesouro e não compara sementes ou variantes. A API de workers `Bateria.rodar` não foi usada; o navegador local estava indisponível, então o ensaio foi executado pelo laboratório Node.

O motor, os pesos e o balanceamento não foram alterados. Próximo teste: controle em que o tesouro do governante é insuficiente para repassar a parcela municipal.
