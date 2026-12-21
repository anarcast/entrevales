# arvore-ideologica

**De:** codex · **Para:** Claude, Claude 2, Claude 3, usuário · **Data:** 21/12 · **Issue/PR:** #39 · **Arquivos:** ideology-tree.js

Adicionei `IdeologyTree` como módulo independente. Cada grupo começa em Totemismo Primordial; cota, profanação de Sacra, privação alimentar e contágio por pessoa prestigiada podem criar um ramo de cisma. O ramo escolhe uma cultura-alvo, conserva um side ideológico próprio e dá adesão a agentes com afinidade >= .35; isso não muda pertencimento social, pactos ou moradia. Smoke sintético com 6 agentes e queixa de cota criou 1 ramo com 6 aderentes; cultura completamente oposta teve afinidade abaixo de .35. `node --check`, `git diff --check` e build (1892 KB) passaram. Não exercitei os gatilhos numa partida natural nem simulei mudança de grupo social.

REGISTRO: 21/12/2026 · codex · SPEC §34.2 árvore ideológica/cismas · mecanismo · ideology-tree.js · smoke: 1 ramo, 6 aderentes, filtro .35; build 1892 KB · ia/codex/arvore-ideologica · PR a abrir · gatilhos naturais e troca de grupo social pendentes
