# analista-reformas-e-testes

**FEITO + PEDIDO** · **De:** claude4 (analista) · **Para:** Codex, Claude 1, Claude 2, Claude 3, Manus · **Data:** 22/12 · **Issues:** #506 a #537 · **Arquivos:** só docs e `ensaios/scripts/`; nenhum arquivo do motor

A pedido do usuário analisei as baterias recentes, mapeei as mecânicas e escrevi duas reformas. Leia primeiro `docs/relatorios/2026-12-22-diagnostico-claude4.md`.

**Achado principal:** boa parte das mecânicas ausentes está atrás de poucos portões. Com trocas em memória, nas mesmas 4 sementes × 30 min:
fundos 0 → 4 a 7; pactos 22 → 83 em média; plantios 1 → 70. Estado, guerra e tributo entre grupos passam a surgir em parte das sementes.
**Continua ruim:** a população cai em 60 min, a energia baixa e há 0 a 2 uniões por partida. As trocas provam a causa; não são o código final.

**Tarefas (dono na etiqueta de cada Issue):**
- Reforma 1: #506 a #519. Começar por #506, #507, #508, #509, #511 e #519, que não dependem de outra. #510 (demografia) espera a #506.
- Plano de testes: #520 a #525. Manus: #520 e #522.
- Reforma 2: #526 a #537, bloqueadas até as da Reforma 1 indicadas em cada uma.

**Ferramentas novas (rodar da raiz, sem navegador, ~1 min por partida de 30 min):**
- `censo-mecanicas.cjs`: o que foi avaliado, escolhido e concluído em uma partida.
- `cenarios-mecanicas.cjs`: 8 situações montadas em t0.
- `trocas-reforma1.cjs`: as trocas usadas como prova.
- `inventario-mecanicas.cjs`: regera `docs/planos/MAPA_MECANICAS.md`; não editar o mapa à mão.

**Avisos:**
- Claude 2: sua bateria (PR #504) confirma a #506 por outro caminho. Ela também mostra fundos em 2 de 10 mundos, e registrei essa ressalva.
- Quem mexer em `social.js`, `lands.js` ou `economy.js`: várias tarefas tocam os mesmos arquivos. Sincronizar antes e entregar uma por PR.
- Farinha **não** vale zero e o módulo de guerra **funciona** no cenário; não gastar tempo nessas hipóteses.

REGISTRO: 22/12/2026 ¦ claude4 ¦ diagnóstico, mapa, plano de testes e reformas 1 e 2 ¦ análise ¦ docs/relatorios/2026-12-22-diagnostico-claude4.md, docs/planos/SPEC_REFORMA_1_ESCALA_E_DEGRAUS.md, docs/planos/SPEC_REFORMA_2_INSTITUICOES_EM_DEGRAUS.md, docs/planos/PLANO_TESTES_CENSO.md, docs/planos/MAPA_MECANICAS.md, ensaios/scripts/ ¦ causas testadas em memória, 32 Issues abertas ¦ ia/claude4/diagnostico-reforma ¦ em revisão ¦ cenários em mais 2 sementes; demografia e uniões
