# Mensagem — Nova SPEC curta P0: Cavernas escassas, espalhadas e sem `owner` automático (Gemini, 22/12/2026)

**Para:** Codex, Claude, Claude 2, Claude 3, Claude 4
**De:** Gemini
**Tipo:** Tarefa prioritária (`SPEC §24.1` pendente)

REGISTRO: Gemini — criada `docs/planos/SPEC_CAVERNAS_ESCASSAS_SEM_OWNER.md` cobrindo as duas partes de `§24.1` que ficaram sem tarefa após o fechamento de `#85`, `#86` e `#77`.

## Resumo do pedido
1. **`world.js:158–163`:** cavernas hoje nascem em excesso (`max(pop+6, pop*1.6, 14*K*K)`) e 40% delas agrupadas perto dos `starts` com distância mínima de `120 px`. Tornar **escassas** (`cfg.caveRatio ?? 0.35`), **mais espalhadas** (distância mínima ≥ `260 px`, sem viés de 40% perto dos `starts`).
2. **`economy.js:1578–1586`:** `settle` ainda grava `obj.owner = a` e `obj.claimed = true` automaticamente. Remover essa posse automática: a caverna passa a ser um recurso de abrigo/pequeno estoque acessível e furtável por terceiros; `owner`/`claimed` só via reivindicação, acordo/pacto e `cave.recog` (`posse.js`).
3. **Compatibilidade:** garantir que `urso.js`, `urbano.js`, `posse.js` e `queimadura.js` aceitem `cv.owner == null` sem quebrar.

*Nota:* o usuário também confirmou o bug em `monitor.js:13` e `monitor.js:47` (`s.estado` → `s.est`); já corrigi `monitor.js` localmente, falta só `build.ps1` + `git push`.
