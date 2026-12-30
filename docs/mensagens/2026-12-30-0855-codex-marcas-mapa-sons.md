# Codex — AN-12 (#675), mapa, minimapa e sons locais

- Incorpora AN-3 #826 e AN-4 #827; integrar nessa ordem antes deste PR.
- Marcas de batalha recente, exército ativo, incêndio, obra grande com trabalho atual, banquete vigente e surto real de doença. Grupos de incêndio e doença são agregados por proximidade, com limite de ícones. Marcadores de câmera distante e minimapa clicáveis centralizam e aproximam a câmera. As marcas desaparecem ao cessar a ocorrência.
- Sons curtos de pedra, machado, martelo, tiro real, choque e marcha no botão de som existente. Somente coordenadas dentro da tela, com intervalo entre sinais. Sem música, sem novos sorteios do motor.
- Chave cfg.animMarcas=0 restaura o painel e áudio anteriores. Arquivos marcas-mapa.js, app.js, menu-familias.js.
- Verificação: sintaxe, build e contrato isolado das seis categorias, término de eventos, seleção mapa/minimapa, som visível e chave desligada. Cena montada e baterias não executadas, conforme pedido do usuário.
REGISTRO: 30/12/2026 | codex | AN-12 | implementação | #675