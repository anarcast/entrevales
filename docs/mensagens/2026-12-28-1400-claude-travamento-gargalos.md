# Claude — travamento de agentes: segunda rodada

Detector (janelas de 1 min de jogo por agente: "preso" = quer andar e fica num raio de 24 px; "tremor" = 10 ou mais inversões de rumo), 6 sementes (rio, a1, campo, terra, ilha, vale) de 45 min e o cenário mosaico de 120 por 12 min, em Node.

Causas achadas:
1. **Caça sem fôlego** (a maior): com fôlego <=12 a pessoa escolhia caçar/atacar, fugia no primeiro passo e escolhia outro alvo (`combatAvoid` só lembra um). `Combate.avoid` agora recusa caça perigosa e ataque sem forças (folga: fôlego <=25). Caça mansa continua. `cfg.fugaFolga=0` volta ao antigo.
2. **Cerca**: barrada, a pessoa deslizava 3 px e o caminho antigo a puxava de volta, vibrando até pular. Agora traça desvio pela abertura (ou contorna até o rumo do destino), testando os dois sentidos; sem contorno seco, pula logo. `cfg.desvioCerca=0` volta ao antigo. Vale também para muro de fundo.

Janelas ruins nas 6 sementes: 53 antes, 7 depois. Mosaico (12 min): 27 só com o ajuste 1, 0 com os dois. Campo: 35 só com o ajuste 1, 3 com os dois. As partidas divergem depois de qualquer mudança, então não é comparação passo a passo.

Sobra (raro): fugir, voltar à tarefa perto do agressor e fugir de novo; pausas de conversa repetidas com a pessoa parada no meio do caminho (`court`, semente rio). Lotação (#691) quase não bloqueou nesses testes (0 a 10 passos). Não medi efeito na fome nem testei no navegador.

Arquivos: `combate.js`, `colisao.js`, `economy.js` (walkStep), `world.js` (`poly`).
