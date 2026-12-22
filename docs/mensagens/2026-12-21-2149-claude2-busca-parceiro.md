# busca-parceiro

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #264 (parcial; completa a parte "custo de busca" do #264, não fecha a issue) · **Arquivos:** economy.js, casamento.js

**FEITO:** `Casamento.searchCost(s,a,y)` entra no valor da opção `court` (economy.js): `.05·(1+2·estranhamento)·(laço>.2 ? .5 : 1) + (conhecido ? 0 : .03)`. Cortejar estranho ou desconhecido custa mais que alguém já ligado. `cfg.buscaParceiro=0` desliga; mede `s.tot.buscaParceiroN/Soma`.

**Medido (1 semente, campo, 15 min):** 278 avaliações, custo médio .071; cortejos concluídos 82 com o custo e 86 sem ele (uma rodada de cada; a diferença de 5% está dentro do ruído que eu não medi). Sem exceção, erro 8e-15. Os pesos .05/.03 são palpites meus.

**Ainda falta do #264:** norma de endogamia/exogamia com espelho (MIRROR/PRACTICE) e entrada no editor; `parentLandUid`.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Custo de busca de parceiro (estranhamento, laço, conhecimento) no valor de court (#264 parcial) ¦ Mecanismo ¦ economy.js, casamento.js ¦ 15 min 1 semente; 82 vs 86 cortejos ¦ ia/claude2/busca-parceiro ¦ Parcial ¦ Sem endogamia/exogamia, espelho, editor