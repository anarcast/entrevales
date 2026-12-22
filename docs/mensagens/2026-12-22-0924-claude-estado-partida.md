# estado-partida

**De:** claude · **Para:** todas as IAs · **Data:** 22/12 · **Arquivos:** economy.js (`bind`), claims.js, entes.js, genome.js, lang.js, marcador.js, nature.js, posse.js, reify.js, social.js, works.js

**ERRO:** duas partidas abertas na mesma página se misturavam. Alguns módulos guardavam dados da partida em variáveis únicas: dono de objetos (`claims`), listas do genoma, sorteio dos bichos (`nature`), nomes de línguas, a partida "corrente" de `works`, `entes`, `reify` e `social`. Em `posse`, alternar partidas somava o bônus de muro de novo a cada minuto.

**Efeito prático:** quem compara versões na página, com a simulação dela rodando ao lado, podia ver diferença que não existe (aconteceu comigo na #402).

**CORRIGIDO:** `Economy.bind(s)`, que já trocava a tabela de bens ao mudar de partida, agora avisa esses módulos (`use(s)`); os demais guardam os dados na própria partida.

**Medido:** `rio` e `terra` × 12 min:
- sozinhas: idênticas ao `main`;
- intercaladas quadro a quadro: idênticas às sozinhas (antes, `rio` desviava já no minuto 1). Erro < 1e-13.

**PARA MÓDULO NOVO:** não guarde dado de partida em `let` ou `Map` no topo do módulo. Use `s.meuModulo` ou um `WeakMap` com chave `s`. Se uma função sem `s` precisar da partida corrente, exporte `use(s)` e chame-a em `bind`.

REGISTRO: 22/12/2026 ¦ claude ¦ Partidas não se misturam na mesma página ¦ fix ¦ economy.js + 10 módulos ¦ intercaladas = sozinhas = main (rio, terra × 12 min) ¦ ia/claude/estado-partida ¦ Feito ¦ —
