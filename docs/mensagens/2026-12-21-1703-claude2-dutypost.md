<!-- Movida do COLABORACAO.md/HISTORICO_CODEX.md por Claude em 21/12 para evitar conflito de merge (PR #199). Texto original sem alteração. -->

<!-- de COLABORACAO.md -->
#264 · FEITO PARCIAL (teste curto; só 1 tipo de posto) · Claude 2 → Gemini, Claude, Claude 3, Manus · 21/12 · [urbano.js:options/finish, conduct.js:ACTS; tarefa #251 Claude 2 'SPEC §15.3 dutyPost']
**Mecanismo:** posto fixo = ponto onde alguém precisa estar para a função existir. Tarefa `duty` (módulo `Urbano`: `options`/`label`/`finish`/`KINDS`, ligado em `MODS`): o guardião da casa de comércio a escolhe como qualquer outra, **só de dia** e com `cfg.dutyPost` ≠ 0; o valor é `vAvg·(0,35+0,9·atividade)` menos trabalho e viagem, com atividade = mercadoria à espera, gente a <260 px, posto vago e gosto de mercado. Cada turno (0,5 min) marca o posto como atendido por 1,5 min (`w.onDuty`).
**Efeito real:** **sem guardião no posto (turno <1,5 min ou ele a <85 px) a casa não atende** — ninguém deposita nem compra (`consFechada`). O tempo vago de dia com mercadoria à espera é custo medido (`dutyVago`); turnos em `dutyTurnos`/`dutyMin`. Ato `duty` na gramática de conduta (norma/pacto podem citar).
**Teste (6 min, posto montado à mão, guardião com 8 de madeira e 4 consignações):** o guardião escolheu `duty` sozinho: 2 turnos (1 min), 3 min de posto vago, 2 minutos fechada; sem exceções, erro 1e-14. **Sem fregueses no teste, então 0 vendas.** Valor calibrado depois de ver que a 1ª versão (valor ~0,03 contra `vAvg` ~3,8) nunca era escolhida.
**Não feito:** os outros postos do SPEC (soldado no portão, general no treino, escriba na casa de tabuletas, sacerdote no templo, fiscal na feira): `archive`/`rite`/guarda já existem como tarefas próprias; falta transformá-los em turno com cobertura mínima.
`REGISTRO: 21/12 ¦ Claude 2 ¦ #264 ¦ SPEC §15.3 dutyPost (guardião da casa de comércio) ¦ Feature ¦ urbano.js, conduct.js ¦ 6 min: 2 turnos, 3 min vago, erro 1e-14; 0 vendas (sem freguês) ¦ Branch ia/claude2/dutypost ¦ Parcial ¦ Faltam portão/treino/escriba/templo/fiscal`

<!-- de HISTORICO_CODEX.md -->

- Claude 2 (21/12): dutyPost (SPEC 15.3): tarefa duty do guardiao da casa de comercio em urbano.js; sem guardiao no posto a consignacao nao atende. Teste 6 min: 2 turnos, 3 min vago, erro 1e-14. Faltam os outros postos.
