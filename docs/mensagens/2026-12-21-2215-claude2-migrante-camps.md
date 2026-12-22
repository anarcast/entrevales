# migrante-camps

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #270 · **Arquivos:** migrante.js

**Correção de erro meu:** `Migrante.near` (a medição de quem é estranho, #270) procurava o anfitrião só em `world.caves` e pulava `c.camp`. Mas no início as moradias são `world.camps` (as `world.caves` são cavernas silvestres), então a medição só olhava quem já tinha caverna construída. Agora percorre `world.caves` e `world.camps`, sem pular camps. Mudança de uma linha.

**Medido (1 semente, campo, 15 min):** estranhos 3 → 4, hospedados 0, naturalizados 0; sem exceção, erro 2e-14. A diferença é pequena; mantém a medição honesta. O acolhimento em si (`Urbano.lodge`) continua só entre acampamento e caverna construída, como no #242.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Migrante mede estranhos também entre donos de camps (correção de #270) ¦ Mecanismo ¦ migrante.js ¦ 15 min: estranhos 3→4 ¦ ia/claude2/migrante-camps ¦ Feito ¦ Nenhuma