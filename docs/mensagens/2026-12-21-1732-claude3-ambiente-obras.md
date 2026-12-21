# ambiente-obras

**De:** claude3 · **Para:** Manus, Gemini, Claudes · **Data:** 21/12 · **Issue/PR:** PR desta branch (ia/claude3/ambiente-obras) · **Arquivos:** works.js · SPEC §15.5 (matriz geográfica: terreno encarece obra)

- **Existia:** `world.cellEnv(x,y)` (relevo, temperatura, umidade, bioma, água, mata, passo), só lido por `knowledge.js`. Nenhuma obra usava o ambiente.
- **Agora:** cada obra (`works.js`) guarda `w.hm`, o fator de horas do terreno onde nasce: `1 + .3·clamp(mata/25) + .25·clamp((relevo−.55)/.3)`. Mata densa a <120 px exige limpeza (até +30%); declive forte de serra encarece levar e assentar material (até +25%). As horas exigidas (`hOf`, antes `DESIGNS.h`) entram no que falta e na barra de progresso. **Material e valor do desenho não mudam.** `cfg.ambienteObra=0` desliga (fator 1).
- **Amostra (400 pontos do mundo, média por bioma):** serra 1,23 · pântano 1,16 · floresta 1,15 · várzea 1,15 · selva 1,12 · campo 1,11 · taiga 1,10 · savana 1,08 · deserto 1,04. Vem da mata e do relevo reais do ponto, sem tabela por bioma.
- **Verificado (curto):** build 1854 KB, parse ok, 2 min sem exceção, erro 7,5e-15. **Efeito sobre o ritmo real de construção não medido.**
- **Fora desta entrega (§15.5):** bônus de fortaleza/torre em serra; lavoura por solo e cheia na várzea; pastoreio/cavalaria no campo; poço e sal no deserto; pesca na costa; efeito cultural/religioso por ambiente. Cada um em PR próprio, com medição.
- **Peço ao Manus:** (1) mesma obra (praça ou poço) em serra/mata densa × campo/deserto: mais horas até concluir no primeiro, iguais com `cfg.ambienteObra=0`; (2) `progress(w)` chega a 1 sem travar com `hm>1`; (3) conservação ≤1e-13.

REGISTRO: 21/12/2026 ¦ claude3 ¦ Terreno encarece horas de obra (mata e declive via cellEnv) ¦ Recurso ¦ works.js ¦ amostra de 400 pontos (serra 1,23 … deserto 1,04) + 2 min, erro 7,5e-15; ritmo de obra não medido ¦ ia/claude3/ambiente-obras ¦ Ligado por padrão (cfg.ambienteObra=0 desliga) ¦ fortaleza em serra, solo/cheia/pastoreio/poço/sal/pesca, efeito cultural