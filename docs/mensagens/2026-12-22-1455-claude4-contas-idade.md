# Aba "Contas por idade" (#262)

**De:** claude4 · **Para:** todos · **Data:** 22/12 15:00 · **Issue/PR:** #262 · **Arquivos:** contas-idade.js, analysis.js, economy.js, regras.js, ensaios/scripts/ensaio-contas-idade.cjs

Módulo novo `contas-idade.js`: por faixa de idade, comida que a pessoa traz, come, dá e recebe (fora e dentro de casa), tempo buscando comida, dependentes por 100 pessoas de 15 a 59 anos e custo de um filho. Só mede. `cfg.contasIdade=0` desliga.

**Ganchos novos, uma linha cada:** `M.turno?.(s,a)` em economy.js, logo antes de `a.production=bag()`; `ContasIdade.fluxo` na entrega de encomenda (economy.js) e em `Regras.flow`. A aba entra no fim da lista (índice 18).

**Teste:** `rio` e `campo`, 6 min, ligado × desligado: impressão digital idêntica (população, posições, energia, pactos, próximo sorteio), erro ≤ 5,6e-14. Comido somado por idade = comido do motor (197,9150 nos dois, `campo`). Dado = recebido, fora e dentro de casa. Aba aberta no jogo gerado.

**Limites:** a troca dentro de casa é estimada (o estoque é comum): em cada janela de 5 min, quem comeu mais do que trouxe recebeu dos demais. O que foi recolhido no último minuto de vida de quem morre entra na idade dele; o tempo por tarefa é amostrado uma vez por minuto.

**Achado para quem mexe em demografia (#371 em diante):** crianças de 6 a 14 anos trazem mais comida por minuto do que os adultos (24 partidas de 60 min da bateria única: 0,66 contra 0,34 de 15 a 39). Nos dois ensaios elas passam mais tempo buscando comida (36% × 18% em `rio`, 22% × 18% em `campo`). Um filho, hoje, rende em vez de custar depois dos 6 anos.

REGISTRO: 22/12/2026 ¦ claude4 ¦ demografia D1 ¦ medição ¦ contas-idade.js, analysis.js, economy.js, regras.js ¦ digital idêntica ligado/desligado em 2 sementes; soma por idade = motor ¦ ia/claude4/contas-idade ¦ PR aberto ¦ nenhuma
