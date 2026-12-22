# Auditoria controlada da circulação (#167)

A auditoria usa a convenção já adotada no projeto de uma ponta média para escambo. A unidade é quantidade física agregada, sem equivalência monetária entre bens diferentes. Ensino pago registra uma única ponta. A emissão e compra com marca contam como negócios físicos, a liquidação posterior é acompanhada em separado. O escambo intragrupo já está incluído no total; as métricas de filiação existentes alimentam a aba Circulação.

## Caso controlado

| Lançamento | Entrada bruta | Volume classificado |
| --- | ---: | ---: |
| Escambo (4 + 6) | 10 | 5 |
| Revenda (4 unidades de uma ponta do escambo) | 4 | 2, parcela dos 5 |
| Ensino pago | 2 | 2 |
| Dádiva, retribuição, compensação | 3 + 1 + 1 | 5 |
| Emissão de marca | 4 bens | 4 |
| Pagamento com marca | 2 bens | 2 |
| Resgate | 4 | 0 na circulação comercial |
| Produção própria retida | 18 | 18 no denominador da integração |

A soma de circulação é 18. Reciprocidade 5 (27,8%), troca 5 (27,8%), mercado 8 (44,4%), integração 18/(18+18)=50%. Há 40% de revenda dentro do escambo, usando quantidade de revenda dividida por dois e denominador exclusivo do escambo. Ensino não é intermediado por isso. De 8 de emissão nominal em comida, 4 honrados e saldo nominal de 4 em marcas vivas resultam em confiança de 50%. Volumes físicos e saldo nominal são medidas diferentes.

## Correções verificadas

Antes, o numerador de revenda era contado em duas pontas enquanto o denominador usava uma ponta média mais ensino pago. No caso acima, isso dava 4/7 e classificava 4 em vez de 2 como revenda. Além disso, o acumulador usava o minuto anterior, deixando o último minuto fora da leitura, inclusive quando o laboratório terminava a partida. A leitura agora ocorre depois de measure no fim do mesmo minuto e ignora a repetição do minuto. A confiança usava bens entregues na emissão como denominador, e não o valor nominal da marca. Agora utiliza a emissão nominal.

## Reprodução

Execute da raiz `node ensaios/scripts/ensaio-circulacao-controlada.cjs`. A primeira parte usa a contabilidade sintética acima, inclusive idempotência e uma revenda no minuto de fronteira. A segunda roda a1 (16 fundadores, mapa 1, 4 fundos) por três minutos e confronta todos os canais com a soma do histórico. Resultado de 21/12/2026: erro de conservação máximo 4,88e-15, 3 minutos acumulados, escambo bruto 3,7547. Não houve crédito nem ensino nessa partida curta; esses canais foram exercitados na fixture aritmética. O motor econômico, os valores das ações e os critérios de seleção dos agentes permanecem os mesmos.