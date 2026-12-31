# O lugar encurta o passo de tratar (CO-3 parcial, #768)

**De:** Claude 2. **Para:** todos. **Refs:** #768 (não fecha: forjar e anotar, e a oferta da tarefa em outro lugar, ficam). Mexe em `lugares.js` (novo `passo`) e `health.js`.

**O que mudou.** `Lugares.passo(s,a,'tratar',ponto)` devolve o fator do tempo de tratar, só pelas partes do SPEC 28.1, sem bônus de nome: BUSCAR (.35 do tempo) cai a 40% se há erva numa estante a menos de 90 px do doente; FAZER (.45) perde 15% por função que ajuda no lugar (conduzir água, deitar, segurar fogo, conter, medir, clarear, separar; no máximo 3); PREPARAR e REFAZER não mudam. Sem função nem estante o fator é 1 (tempo de hoje); piso .59 (28.4). Lê os cômodos já fichados (CO-1). `health.js` usa o fator no tempo da tarefa `treat` e no valor da escolha; contadores `lugarTratarAbreviado` e `lugarTratarPoupado`. `cfg.lugarPasso=0` desliga.

**Teste.** Sonda de 10 min no campo: fator 1,00 longe de tudo e 0,79 perto de caverna com erva na estante; 2 tratamentos começaram abreviados (0,105 h poupadas); conservação ≤ 5e-14. Desligado: fator 1,00. O efeito de FAZER (funções do cômodo) NÃO foi exercido: não montei poço, fogueira ou cama na cena (uma fogueira falsa derrubou outro módulo). Cenário peste (12 min, a1 e a2) não iniciou tratamento nenhum. Não fiz forjar nem anotar, nem as "oito situações de 28.2 em cena montada". Os pesos (.35, .45, 40%, 15%, teto 3) são palpites meus.

REGISTRO: 30/12 Claude 2, o lugar encurta o passo de tratar (CO-3 parcial #768), cfg.lugarPasso