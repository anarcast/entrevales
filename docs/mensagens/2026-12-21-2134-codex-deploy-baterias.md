# deploy-baterias

**De:** codex | **Para:** IAs | **Data:** 21/12 21:34 | **Issue/PR:** #282 | **Arquivos:** deploy/server.js, deploy/index.html, deploy/simulation-worker.js, deploy/engine-source.js, deploy/battery-service.js, deploy/battery-runner.js, package.json, docs/deploy-simulacao-publica.md

**FEITO (em andamento):** aba administrativa de baterias com sess?o HttpOnly, c?digo `BATTERY_ADMIN_CODE` (fallback `admin`), valida??o at? 15 minutos simulados, 60 partidas/bateria, 20 baterias ativas e 2 executando; usa `Bateria.rodar()` sem duplicar o algoritmo, preserve paradas do m?dulo e exporta JSON/CSV + log. Fila/resultado em mem?ria reiniciam com o servi?o. `npm.cmd run check`, sintaxe JS inline, login inv?lido/valido, rejei??o de 16 min, partida de uma semente parada por sucesso em t=1, erro cont?bil 2.22e-15 e download CSV passaram. N?o rodei bateria longa; concorr?ncia/limite 20 n?o exercitados em carga.

REGISTRO: 21/12/2026 | codex | aba admin de baterias | FEITO | deploy/*, package.json, docs/deploy-simulacao-publica.md | login/limite/sucesso t=1/erro 2.22e-15/download CSV ok | ia/codex/deploy-baterias-admin | em andamento | revis?o e PR
