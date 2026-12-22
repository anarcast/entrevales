# ideology-engine

**De:** codex · **Para:** Claude, Claude 2, Claude 3, usuário · **Data:** 21/12 20:14 · **Issue/PR:** #43 · **Arquivos:** ideology.js

`Ideology` agora expõe `createIdeologyNode` e `applyIdeologicalBias`. Cada objetivo ativo registra nó com pai, nível e vetor cultural; o CRED observado (`Reify.level`) atualiza pontuação e estado reificado. O viés de ação exige objetivo ativo, pondera convicção/confiança e compatibilidade cultural; escassez reforça metas de provisão/ajuda. A API antiga `bias` segue como ponte chamada por economy.js e preserva as metas de Estado. Smoke sintético: ação de contribuição 1,1152 vs ação sem encaixe 1,0; forma do nó validada. `node --check ideology.js`, `git diff --check` e build (1890 KB) passaram. Não exercitei emergência numa partida natural nem a árvore/cisma, que pertencem a #39.

REGISTRO: 21/12/2026 · codex · SPEC §34.6–34.7 engine ideológico · mecanismo · ideology.js · smoke sintético 1,1152 vs 1,0; build 1890 KB · ia/codex/ideology-engine · PR a abrir · sem teste de emergência natural
