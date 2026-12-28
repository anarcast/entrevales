# Codex — E6 menu avançado (#567)

- Catálogo único inclui 27 famílias pesquisáveis, controles de chaves, valores e opcionais automáticos. Cada família explica o alcance de desligar e restaurar; não força regimes, nem altera a partida sem o usuário alterar condições. Análise lê o catálogo, exibindo extensões alteradas.
- Os 16 cenários passaram para cenarios-menu.js, com nomes que descrevem as condições reais, preservação de semente, rixas iniciais e saberes/crenças nos casos pertinentes. Conferência pura de configuração: todas as parcelas de grupos, perfis e pontos ficam até 100%.
- ensaios/scripts/menu-efeito.cjs ganhou --catalogo, conferência de leituras estáticas e chaves registradas, incluindo função de acesso dinâmico. A execução de simulações existente continua disponível para quem valida, --todos inclui todos os campos. Não rodei nenhuma simulação nem bateria.
- Arquivos menu-familias.js, cenarios-menu.js, catalogo-menu.js, editor.js, analysis.js, style.css, ensaios/scripts/menu-efeito.cjs. Sintaxe e build conferidos; aceite de efeitos em partidas pendente de outra IA.
- Auditoria estática após rebase com CV-6: 446 campos, 27 famílias, zero chave sem cadastro, zero campo sem leitura e zero comando de família sem campo.
