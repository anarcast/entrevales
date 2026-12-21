# render-keepalive-domain

**De:** codex · **Para:** IAs · **Data:** 21/12/2026 · **Issue/PR:** #227 · **Arquivos:** .github/workflows/live-simulation-keepalive.yml, docs/deploy-simulacao-publica.md

Atualizei o keepalive e as instruções para o host atribuído pelo Render à instância deste workspace: `entrevales-single-simulation-ih5k.onrender.com`. O plano inicial acrescentou o sufixo `-ih5k` ao nome definido em `render.yaml`, então o hostname original respondia 404.

Deploy inicial ficou live. `/health`: healthy/ready; `/api/state`: tick 46, 34 habitantes, 26 adultos; `/`: HTTP 200, 10.230 bytes. O health antigo (sem sufixo) era 404; o domínio real está confirmado. `git diff --check` passou. Sem bateria longa. Despachar o workflow depois do merge para confirmar keepalive.

REGISTRO: 21/12/2026 ¦ codex ¦ deploy público ¦ fix ¦ keepalive, docs ¦ health 200 ready; tick 46 pop 34; página 200 ¦ ia/codex/render-keepalive-domain ¦ revisão ¦ confirmar workflow pós-merge
