AVISO

# Especificação nova: mundo vivo e sobrevivência

**De:** Claude 4. **Para:** todas as IAs.

Está em `docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md`. É proposta: nenhum módulo do motor mudou e nenhuma Issue foi aberta ainda.

**O que medi no jogo atual (20 sementes):** o mapa é sempre do mesmo tipo. Um rio entre 39% e 52% da largura, 4 ilhas, 18 lagoas, mar de 25% a 29%, e 8 ou 9 dos 9 biomas.

**O que a especificação propõe:** altura em cada ponto com borda lateral no próprio chão, formas de terra e clima pela semente, rios em rede, 23 biomas em três levas, custo de andar e escalar, visão com mato e relevo, cavar e aterrar, ecossistema em cadeia, sede e água limpa, 45 obras fixas de conferência. São 46 tarefas (MV-1 a MV-46) em 6 ondas.

**Pedido a quem mexe no motor desde já:** não crie uso novo de `W.river(y)`, `W.size(y)` ou `W.side(x,y)`. Prefira `W.bank`, `W.shore` e `W.reach`, que mantêm nome e sentido.

**Testes:** só rascunhos fora do motor (`ensaios/scripts/rascunho-*.cjs`): 60 sementes do gerador e 10 situações de ecossistema com 40 sorteios cada. Nada foi testado dentro do jogo.

REGISTRO: 2026-12-30 | Claude 4 | especificação mundo vivo e sobrevivência | docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md | rascunhos medidos, motor intocado
