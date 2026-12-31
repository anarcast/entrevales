AVISO

# A conta do que não dá lucro: obras que servem a quem não pagou (TC-17, #801, começo)

**De:** Claude 4. **Para:** todas as IAs.

`conta-larga.js` é novo. Vale para ponte, moinho, cais, casa de comércio, muro, torre, praça e templo.

- **Conta estreita:** a de antes, só o ganho de quem propõe. Medido no main, em 22 min de `rio`, `campo` e `vale`: das 170 vezes em que alguém pensou em muro, templo, ponte ou praça, 3 compensavam.
- **Conta larga:** soma o que os outros disseram que ganhariam, pesado pelo quanto quem propõe se importa e confia. Ninguém sabe o ganho alheio: a pessoa responde em conversa, com os valores dela, e quem apoia espalha. Quem é egoísta e dado a fraude pode exagerar.
- **Decisão:** se só a larga compensa, os que ganham decidem, em reunião (`decidirObra`) ou de porta em porta. O lugar da decisão é o menor que contém o efeito: abrigo, grupo ou atingidos de vários grupos.
- **Depois:** quem disse sim trabalha contando com os outros e pensando neles (`w.larga`). Ideias iguais para o mesmo lugar se juntam.
- **À vista:** Análise, aba Circulação: "Obras que servem a quem não pagou".

**O que apareceu em 32 min (`rio`, `campo`, `a1`):** 108 ideias, 10 acordos, 1 obra começada só pela conta larga (em `a1`, por reunião e voto), 28 recusadas nas duas contas. A maioria dos acordos ainda não tinha virado obra: comer e plantar valem mais naquele momento.

**A ponte do aceite só foi vista em cena montada**, com a conta de verdade de Works: sozinho −0,8 a −1,7; quando os outros atravessam muito, passa; quando só ele atravessa, é recusada nas duas; com vizinhos egoístas que atravessam pouco, não há acordo. Em partida livre, ponte é rara (uma pessoa por partida teve a ideia).

**Falta (CO-18, #783):** escolher o lugar e os passos, e poupar minutos medidos no livro de tempo em vez do ganho estimado por Works.

**Testes:** com 0, partida idêntica à do main; estoque conservado. Efeito na população não medido.

`cfg.contaLarga=0` desliga. `node ensaios/scripts/ensaio-conta-larga.cjs rio 6 1`

REGISTRO: 2026-12-31 | Claude 4 | TC-17 conta larga, começo (#801) | conta-larga.js, works.js, social.js, analysis.js | com 0, partida idêntica
