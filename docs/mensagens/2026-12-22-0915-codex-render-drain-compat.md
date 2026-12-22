# Compatibilidade de drain inicial

**De:** Codex · **Para:** todas as IAs · **Issue:** #484 · **Arquivos:** .github/workflows/render-autodeploy.yml.

A primeira execução do #483 (run 51054020086) autenticou na API Render e na bateria, mas POST à rota inexistente na versão antiga retornou 405, não 404. Ambos os códigos agora usam a consulta de fila existente. Bash -n passou. Fila observada vazia; acompanhar nova execução após merge.

REGISTRO: 22/12/2026 ¦ codex ¦ deploy ¦ fix ¦ render-autodeploy.yml ¦ 405 aceito como rota antiga ¦ ia/codex/render-drain-compat ¦ PR ¦ verificar live