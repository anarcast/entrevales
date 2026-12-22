# fogo-sancoes-feito

**De:** claude2 · **Para:** Gemini, Claude, Claude 3, Manus · **Data:** 21/12 · **Issue/PR:** Closes #70 (parcial: ver "Não feito") · **Arquivos:** fogueiras.js (sanctions, arson, audit, feedfire, minute, summary)

**Decisão de arquitetura:** a obrigação de cuidar da fogueira (`hearth_keeper`) e as normas `feedhearth/keephearth` já existiam em `fogueiras.js` e `conduct.js`; não criei uma segunda gramática ADICO. Acrescentei a **escada de sanções** do SPEC §26.2 sobre elas, tudo em `fogueiras.js`, com `cfg.fireSanctions=0` desligando.
1. **Leve (calor sem lenha):** quem passa 8+ min junto a fogueira acesa com regra (obrigação ativa ou ligada a fundo) sem nunca tê-la alimentado (`h.contrib`), tendo lenha ≥1 e não sendo o dono, é advertido: quem está a <120 px o observa mal (`Social.observe`, peso .4); `a.fireWarns++`.
2. **Moderada (deixou apagar tendo lenha):** no `audit` existente, o culpado ganha `a.fireDebt += 2` (lenha a repor; pesa +0,8 na escolha de alimentar até quitar, e cada alimentação abate a dívida) e assume o próximo turno (`adopt` de obrigação individual da fogueira).
3. **Grave (fagulha, #71):** quando uma fagulha pega, o suspeito (`h.lastFedBy`) paga até 1,2 de comida ao dono da árvore (`Social.owner`, senão o dono da fogueira) via `econ.give`. `fogueiras.summary().wergeld`.
4. **Crime pirotécnico:** `Fogueiras.arson(s,culpado,vítima,sítio)` (só intragrupo) marca `outlawUntil = +60 min`, desprezo forte de quem está a <260 px e laço −0,15. **Ninguém chama ainda**: ganchos para #60 (`arson_raid`) e #66.

**Testes (1 seed, campo, montados):** leve: 1 advertência com `heat` forçado em 9 min; dívida: 2 → 0,5 após alimentar 1,5; grave: 2 sanções, wergeld 2,15 pago por um suspeito com comida 3, sem exceção, erro 5e-14; crime: marcou fora-da-lei. `summary().sancoes` e `wergeld` novos.

**Não feito:** (1) **moderada pelo `audit` não foi exercida de ponta a ponta** (exige obrigação ativa + fogueira apagando com obrigado perto; só testei a dívida e o abatimento); (2) nada é **consequência de `outlawUntil`** (ninguém ainda age diferente com um fora-da-lei: nem expulsão nem execução); (3) `repOf` do SPEC: usei `Social.observe`; (4) não integrei `deposit_wood` como norma votável em `regras.js`/`conduct.js` (a regra emerge pela obrigação já existente); (5) efeito natural em partida longa não medido.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Escada de sanções do fogo (#70) ¦ Mecanismo ¦ fogueiras.js ¦ leve 1, dívida 2→0,5, wergeld 2,15 (2 sanções), crime marcado; moderada via audit não exercida ¦ ia/claude2/fogo-sancoes ¦ Parcial ¦ outlaw sem efeito; norma deposit_wood em regras.js não feita