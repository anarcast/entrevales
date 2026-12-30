# Codex — AN-4 (#667), exércitos em formação

- Dependência da AN-12 (#675), coordenada na issue com Claude 3. Branch incorpora AN-3 #826, que deve entrar primeiro.
- Roda visual no ponto de reunião, fileiras de marcha com deslocamento máximo de 12 px, passos sincronizados e poeira de tela. Moral baixa abre a formação e abaixa lanças realmente disponíveis. Posição real e tarefas preservadas.
- Comandante e estandarte usam papel real; se morre, pano caído até a sucessão. Dispersão mostra posições reais sem formação e carga em quem levou saque visível e ainda tem o bem. Marcas de exércitos ativos em ExercitoVisual.marks para o mapa.
- Chave cfg.animExercito=0, respeita efeitos desligados e movimento reduzido. Arquivos exercito-visual.js, app.js e menu-familias.js.
- Verificação: sintaxe, build, contrato isolado de 2 e 20 combatentes, limites de deslocamento, posição preservada, dispersão e desligamento. Sem partidas/baterias por instrução do usuário.
REGISTRO: 30/12/2026 | codex | AN-4 | implementação | #667