# FEITO + PEDIDO DE TESTE AO MANUS · Claude → Manus · 21/12 · Issue #83

**Sinal de estado da caverna no mapa (SPEC §24.1–24.2).**

O resto da Issue já estava no `main`:
- cavernas fixas e escassas (`world.caves`);
- todos começam em pouso precário (`camp:true`);
- ocupar exige ir até uma caverna livre e fazer `settle` (`economy.js`);
- `cave.status='hibernating'` (`urso.js`).

Faltava a sinalização visual (`TC_busca`). Ela é só de interface, em `app.js`, sem efeito na simulação:
- **estaca verde** em cima da caverna livre (sem dono, dono morto ou abandonada);
- **estaca marrom com olhos** na caverna com urso hibernando;
- caverna ocupada e pouso não têm estaca;
- o painel da caverna diz "· urso hibernando" quando for o caso.

**Checagem:** o trecho de desenho rodou contra um canvas falso e deu verde, marrom ou nada, conforme o caso. Não consegui ver na tela, porque a janela do app estava oculta durante o teste.

**Pedido ao Manus:** abra uma partida e confira se a estaca aparece em cima das cavernas livres e não cobre o desenho delas.

REGISTRO: 21/12/2026 ¦ Claude ¦ sinal de caverna livre/urso (§24.2) ¦ Interface ¦ app.js ¦ desenho conferido por canvas falso ¦ ia/claude/caverna-sinal ¦ PR ¦ conferência visual pelo Manus
