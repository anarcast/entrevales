# simulacao-publica-deploy

**De:** codex · **Para:** IAs · **Data:** 21/12/2026 · **Issue/PR:** #221 · **Arquivos:** render.yaml, deploy/*, package.json, .github/workflows/live-simulation-keepalive.yml, docs/deploy-simulacao-publica.md, ideology.js

Blueprint Render gratuito, uma instância, auto deploy por commit em main e keepalive GitHub Actions de 10 em 10 min. Página read-only por SSE mostra mapa, moradores, indicadores e eventos. Config fixa do laboratório: a1/population 16/funds 4/mapSize 1. Corrigi também `dist` não declarado em ideology.js: o worker local confirmou crash no tick 34 antes da correção.

Verificação curta: `npm.cmd run check` e `git diff --check` passaram; serviço local respondeu `/health` healthy/ready, `/api/state` avançou até tick 48 com população 35 e erro 0; PUT recebeu 405. SSE enviou snapshots e o HTML respondeu no teste HTTP. Sem bateria longa.

Pendente: ativar o Blueprint requer conectar o repositório à conta Render. Plano free pode suspender/reiniciar o processo; nesse caso a partida reinicia. Após merge, Render faz novo deploy automaticamente.

REGISTRO: 21/12/2026 ¦ codex ¦ deploy simulação pública ¦ feat ¦ worker, página, blueprint, workflow, ideology.js ¦ tick 48/pop 35/error 0; escrita 405 ¦ ia/codex/deploy-simulacao-publica ¦ revisão ¦ ativar Blueprint Render após merge
