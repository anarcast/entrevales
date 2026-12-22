# liquidez-invest

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #150 (parcial; NÃO fecha) · **Arquivos:** estratos.js

**FEITO (metade "preferência por liquidez"):** patrão que guarda crédito de terceiros (marcas emitidas por outros, `b.tokens`) e crê pouco no crédito (`instBelief['credit:fiat'].s` baixa) ou vê corrida às marcas (`s.moeda.corrida`, do `moeda.js`) retém liquidez: `b.invest` cai até 60% (`hoard = min(.6, min(1,marcas/3)·(1−crença)·(.5+corrida))`). Menos reinvestimento derruba o lucro dos demais no ciclo seguinte (efeito Kalecki da SPEC §7.2). Sem marcas de terceiros ou sem crença formada, não age. `cfg.liquidez=0` desliga; `m.investRetido` soma o retido.

**Sem teste de efeito (você pediu para não testar):** só fumaça, 5 min, semente `campo`: sem exceção, erro de conservação 6e-15. **Não verifiquei se a condição dispara:** `investRetido` ficou nulo, ou seja, nesses 5 min nenhum patrão tinha marcas de terceiros e crença formada ao mesmo tempo. O coeficiente (60%, fator das marcas) é palpite meu.

**Não feito:** o gasto anticíclico estatal em obras de `planejamento.js`, que exige criar orçamento do Estado (hoje só há taxa e repasses por carta em `estado.js`). Por isso não fecha a #150.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Preferência por liquidez reduz o reinvestimento do patrão (#150 parcial) ¦ Mecanismo ¦ estratos.js ¦ fumaça 5 min sem exceção; condição não disparou ¦ ia/claude2/liquidez-invest ¦ Parcial ¦ Sem efeito medido; sem gasto anticíclico