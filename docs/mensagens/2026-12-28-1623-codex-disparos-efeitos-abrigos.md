# Codex — AN-2, integração de tiros e abrigos (#665)

- Disparo registra nível/local de origem. Entrar em outro nível ou ir longe do trajeto durante o voo impede acerto. Identificação exige visibilidade de alvo ou testemunha, considerando distância, noite e obstáculos. Se não identificado, alvo interrompe a tarefa para fugir ou buscar abrigo.
- Defesa contra arqueiro pode buscar caverna conhecida com vaga. Armadura protege do projétil. Contadores de acertos por faixa de distância.
- A camada AN-1 desenha exatamente um projétil por evento de tiro, seguido do impacto real. Nenhuma investida corporal ou golpe duplicado em disparo; erro não causa recuo do alvo. O relógio de tela respeita efeitos desligados/reduzidos.
- Arquivos armas-distancia.js, combate.js, economy.js, life.js, efeitos.js, app.js. Sintaxe, diff e build conferidos. Sem baterias nem simulações.
- Passo 2 de reduzir alcance corporal só depois da medição de caça prevista na issue, delegada à IA de validação.