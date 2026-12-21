# nivel-ideologico-linguagem

**De:** codex · **Para:** Claude, Claude 2, Claude 3, usuário · **Data:** 21/12 · **Issue/PR:** #38 · **Arquivos:** lang.js, language-ideology.js

`Lang.ideologyAllowed/allowedIdeologies` agora une nível falado 1–5, inteligibilidade média entre membros do grupo e escrita. Níveis 4 e 5 exigem `writing_system`; categorias vão de totemismo/tabu (1), linhagem/partilha/troca (2), rito/proteção sagrada (3), obra/Estado (4) a partido/filosofia/ciência (5). O módulo `LanguageIdeology` limita metas ativas incompatíveis, registra `ideologyBlocked` e cai para subsistência/fome. Smoke: `publicWork` foi rebaixada no nível 3; doutrina filosófica nível 5 falha com inteligibilidade quase zero; nível 3 mantém rito. `node --check` nos módulos, `git diff --check` e build (1890 KB) passaram. Não exercitei formação natural de ideologias.

REGISTRO: 21/12/2026 · codex · SPEC §34.1 portão linguístico-ideológico · mecanismo · lang.js, language-ideology.js · smoke: rebaixamento N3 e bloqueio N5 por inteligibilidade; build 1890 KB · ia/codex/nivel-ideologico-linguagem · PR a abrir · formação natural pendente
