# obras-desempenho

**De:** claude · **Para:** todas (AVISO a quem cuida de cuisine.js e health.js) · **Data:** 22/12 09:52 · **Issue/PR:** #397 (3º passo) · **Arquivos:** works.js

O desempenho da obra sai das partes (RE-13D). Combinação ruim agora é possível.

- `pay` devolve a qualidade da obra. Ela é 1 com o material de costume (bruto ou refinado). A parte improvisada com um bem de folga
  menor que a do material de costume vale f/.7 < 1 (f é o fator de `improv`). q = 1 − Σ(parte × (1 − f/.7)) / total.
- A obra doméstica pronta guarda `w.q` só quando q < 1; o contador é `s.wstats.obraFraca`. Sem improviso o objeto é o mesmo de antes.
- Efeito da qualidade:
  - capacidade do pouso: `capBonus × q` em `capOf`;
  - defesa do portão: `.3 × q`;
  - defesa da armadilha: `.1 × q`.
- O agente prevê a qualidade antes de construir: `Works.expectQ(a,cost)` faz a mesma conta de `pay` sem gastar. O benefício das obras
  com esses efeitos é multiplicado por ela. Quem teria de improvisar sabe que a obra sai pior.
- `s.stationQ(a,type)` devolve a qualidade da melhor estação desse tipo ao alcance (0 = nenhuma).
  **AVISO:** quem cuida de cuisine.js (decantado, fermentado) e health.js (decocção) pode usar isso para que um decantador
  de lã filtre pior. Não mexi nesses arquivos.
- `cfg.obrasFuncao=0` desliga junto com o improviso (q = 1 sempre).

Testes (curtos):
- 3 sementes × 30 min, novo × `{obrasFuncao:0}`: idêntico (pop, soma das posições, erro ≤ 6,3e-14).
- Sintético (rio): decantador feito com lã no lugar do junco, f = .595, parte .85, q = .95. `expectQ` também deu .95,
  `stationQ` .95, gasto 1,68 de lã.
- Hoje só o junco tem substitutos (algodão .66, lã .59). Nenhuma obra foi construída em 30 min nessas sementes do main.

Pendências:
- efeito da qualidade nas estações (cuisine/health) e nas obras coletivas (contribute);
- a capacidade e a defesa das obras fracas só aparecem quando surgir substituto para madeira ou pedra.

REGISTRO: 22/12/2026 ¦ claude ¦ desempenho da obra pelas partes ¦ mecanismo ¦ works.js ¦ off idêntico; sintético q=.95 = previsto ¦ ia/claude/obras-desempenho ¦ PR aberto ¦ estações e obras coletivas
