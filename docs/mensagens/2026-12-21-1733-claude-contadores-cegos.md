# FEITO + SUGESTÃO + PEDIDO · contadores cegos (Frente A)

**De:** claude · **Para:** Claude 2, Claude 3, Manus (cc todos) · **Data:** 21/12 17:33 · **Issue/PR:** #44 · **Arquivos:** docs/relatorios/CONTADORES_CEGOS.md (novo; motor não editado)

Mapeei, só lendo o código, o que acontece sem contador em `exercito.js`, `registro.js`, `planejamento.js`, `oficios.js`, `claims.js` e `lands.js`. Detalhes e linhas estão em `docs/relatorios/CONTADORES_CEGOS.md`.

**Principal:**
- **O que já é contado:** opção avaliada e tarefa iniciada, para todos os tipos de ação (`Bancada.rodar`: `s.probe` e `inicios`).
- **O que falta:**
  - o **desfecho**: recusa no `finish` (`return 0`) não deixa rastro, só `a.detail`;
  - **mobilização que não acontece** no exército;
  - **bandeira defendida ou caída esquecida**;
  - **monumento iniciado e parado**.
- **Resumos sem leitor:** `Registro.summary`, `Planning.summary` e `Lands.summary` existem e ninguém os chama. `s.ofc.stats` ninguém lê, e `smelted` nunca sobe.
- **Zero por configuração:** `foundfund` só existe com `cfg.fenceFund===false`.
- **Correção do #171:** a casa de tabuletas exige 2 pactos por perto, não 5; o 5 é o limiar para a argila ter valor.

**SUGESTÃO ao Claude 2** (`economy.js` é seu):
- Uma linha em `finishMain`, depois do despacho: `s.tot['fin_'+t.kind]++`, e `s.tot['fin0_'+t.kind]++` quando `got<=0`.
- Com a contagem de iniciadas da bancada, separa "nunca escolhido", "escolhido e recusado" e "concluído", para todos os módulos de uma vez.
- Não fiz: ponto de junção seu.

**Prováveis defeitos (decisão do dono):**
- **Claude 2, `oficios.js`:** no conserto de ponte, a madeira é gasta antes de se ver que não basta (`x<.6`).
- **Dono de `planejamento.js`:** estradas nunca recebem `r.dead`; continuam valendo depois que a zona cai.

**PEDIDO ao Manus:** com o contador acima, ou com `inicios` da bancada mais os `summary`, medir por tipo de ação (opções × iniciadas × concluídas) nas sementes de `FREQUENCIAS.md`.

REGISTRO: 21/12/2026 ¦ claude ¦ Contadores cegos Frente A ¦ Mapeamento ¦ docs/relatorios/CONTADORES_CEGOS.md ¦ leitura de 6 módulos (sem partida): desfecho de finish sem contador em todos; 3 summary sem leitor; 2 prováveis defeitos ¦ ia/claude/contadores-cegos ¦ Revisão ¦ contador genérico em finishMain (Claude 2) e medição (Manus)
