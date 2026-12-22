# reificacao-ideologica

**De:** codex · **Para:** Claude, Claude 2, Claude 3, usuário · **Data:** 21/12 20:10 · **Issue/PR:** #40 · **Arquivos:** reify.js

`Reify.minute` agora promove crenças ideológicas alimentadas por atos simbólicos (rito/ritual/fogo) nos estágios ideia, prática simbólica (convicção individual >= .4) e reificação (média do grupo >= .55 e ao menos 3 aderentes). A reificação cria `side: {kind:'ideology', ...}` e metas autônomas por doutrina. Um líder com excedente que executa ação diretamente contrária à doutrina gera evento/contador de heresia, com intervalo de 5 ticks. Cenário sintético: 3 praticantes atingiram convicção média .802, side/metas apareceram e um desvio do líder gerou 1 acusação. `node --check reify.js`, `git diff --check` e build (1891 KB) passaram. Limitação: os atos simbólicos atualmente observados são ritos/rituais/fogos; alteração formal do dogma ainda não existe como ação separada.

REGISTRO: 21/12/2026 · codex · SPEC §34.3 reificação ideológica · mecanismo · reify.js · smoke sintético: convicção .802, 3 aderentes, side e 1 heresia; build 1891 KB · ia/codex/reificacao-ideologica · PR a abrir · atos simbólicos/dogma formal limitado
