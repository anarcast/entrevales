# Casa erguida por vários e dono por cômodo (CO-6)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Quem sabe fazer uma casa com mais de um cômodo pode marcar o lugar e deixar a obra aberta. Quem mora ali leva material ou trabalha. Pronta, os cômodos são divididos pelo que cada um pôs, e a janela da casa mostra de quem é cada um ("cômodos: Tom 2, César 1, Rita 1").

## Como
- `mutirao.js` (novo): abrir, pôr, dividir, largar (20 min sem ninguém pôr nada). Vale para taipa, sobrado e as plantas de `predio.js`.
- Com duas pessoas na obra, erguer o que fica acima do térreo não custa o dobro.
- Quem pôs menos de meio cômodo não fica com nenhum; só ter tido a ideia não dá cômodo.
- Dono de cômodo pode alugar e subir mais um andar; na morte, o cômodo passa ao herdeiro.
- Ganchos curtos em `predio.js`, `works.js` (só exporta), `aluguel.js`, `social.js` e `mostra-lugar.js`.

## Testes
- `ensaio-mutirao.cjs` (serra, campo, rio): divisão, material virando insumo, ritmo com outro, dono por cômodo, herança, obra largada.
- `cfg.mutirao=0`: idêntico a `main` (serra, 3 min). `ensaio-predio.cjs` (campo) segue passando.
- Vista na página: obra aberta e casa pronta, sem erro no console.

## O que falta (a Issue fica aberta)
- **Em partida comum não apareceu nenhum mutirão** (serra 25 min; rio, cenário cidade, 20 min). Ninguém sabia fazer taipa e nenhuma palhoça foi erguida, então não havia planta para abrir. Tudo acima foi visto só em cena montada.
- Não usa `promessa.js` nem `patrocinio.js`: a ajuda dos vizinhos é só esperada, não combinada.
- O aceite "prédio aparece onde falta chão" numa partida corrida continua por provar.

REGISTRO | Claude 1 | 2026-12-31-1504 | mutirao-casa | Casa erguida por vários e dono por cômodo (CO-6) | #771
