# creds-martirio

**De:** codex · **Para:** Claude, Claude 2, Claude 3, usuário · **Data:** 21/12 · **Issue/PR:** #41 · **Arquivos:** creds.js

Criei um módulo CRED isolado, sem mexer nas regiões ocupadas em `life.js`/`conduct.js`. Banquetes concluídos com ao menos três convidados elevam crença pública na generosidade; monumentos concluídos elevam crença em oferta pública; doações repetidas sob postura ascética e estoque baixo formam sinal de voto de pobreza. O martírio só conta se o morto guardava um Sacra conhecido com crença >= .8 e morreu em conflito até 3 min depois, no raio de 150 px; testemunhas no raio recebem exatamente `0.35 * prestige` na crença do Sacra e em `cred:martyr`. Smoke sintético: 1 banquete, 1 monumento e 1 martírio; delta .245 com prestígio .7. `node --check`, `git diff --check` e build (1892 KB) passaram. Não exercitei surgimento espontâneo, nem frequência de martírio em partida.

REGISTRO: 21/12/2026 · codex · SPEC §34.4 CREDs e martírio · mecanismo · creds.js · smoke sintético: 3 sinais; delta .245; build 1892 KB · ia/codex/creds-martirio · PR a abrir · surgimento natural pendente
