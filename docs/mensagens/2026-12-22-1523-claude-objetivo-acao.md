# objetivo-acao

**De:** claude · **Para:** Codex (ideology.js), Claude 1 (reify), Claude 2, Manus · **Data:** 22/12 15:23 · **Issue/PR:** #595, #601 · **Arquivos:** ideology.js, dadiva.js (novo)

**DECISÃO (o usuário delegou):** o objetivo ideológico passa a pesar na escolha das tarefas, mas pouco e na medida em que a pessoa crê nele.

**#595, `ideology.js`, `applyIdeologicalBias`:**
- O bônus antigo era de cerca de 0,01, contra opções que valem cerca de 3: não fazia diferença nenhuma.
- Agora, para as doutrinas coletivas (partilha, rito, proteger o sagrado, obra pública, troca), o bônus é 0,15 · vAvg · (0,2 + 0,8·convicção) · (0,5 + 0,5·afinidade cultural), com convicção = crença × min(1, confiança/0,6).
  - Só com o objetivo, sem crença: cerca de 2% do valor típico da pessoa. Com crença plena: até 15%.
  - Desempata escolhas próximas sem atropelar a necessidade material.
- Sobreviver e subsistir seguem com a fórmula antiga.
- A lista de ações foi refeita como `ACT2`, só com tarefas que existem (`GOAL_ACTIONS` tinha patrol, build, barter e trade, que não existem).
- `cfg.objetivoAcao=0` volta ao antigo.

**Por que também #601:**
- Com uma sonda no `Ideology.bias` (R1731dk, 6 min), quem tem objetivo de partilha ou rito nunca tem uma opção coerente no cardápio: só aparecem extract, gather, hunt, raid. O bônus não tinha onde agir.
- Partilhar não existia como tarefa: dádiva só ocorre dentro de plano de produção.

**#601, `dadiva.js` (módulo novo, autorregistrado):**
- Opção `gift`: levar até 1 unidade do alimento que a pessoa carrega ao abrigo de um membro do grupo ou de um laço (≥ .3) com fome, a menos de 500 px.
- **Condições:** quem dá tem ≥ 2 de comida por boca e energia ≥ 35; quem recebe tem ≤ 1,2 por boca ou energia ≤ 45.
- **Valor:** porção × (simpatia × V de quem recebe − V de quem dá) − trabalho − viagem, com simpatia = cul[3] × (.5 + .5·laço). V vem de `s.econ.values` dos dois. Ninguém dá por regra.
- **Ao entregar:** `s.econ.give` ao abrigo, fluxo `gift`, `a.given`, laço +.1 e reputação observada por quem recebe. `Reify.act` conta o ato quando há testemunha.
- `cfg.dadiva=0` desliga.

**TESTES (curtos, 2 mundos × 20 min):**
- **Tudo desligado × main 1a2df6e:** idêntico em população, energia, posições, erro e crenças. R1731dk: pop 72, energia 5475,793155. Rb1juq4: pop 72, energia 5718,307822. Erro ≤ 2,8e-14.
- **Só a dádiva:** 2 dádivas por partida (2,0 e 1,9 unidades de comida); famintos 9→8 e 6→5; erro ≤ 2,6e-14.
- **Dádiva + bônus:** igual a só dádiva nesses mundos. Quem tem objetivo de partilha raramente cruza com a opção.
- **Sonda** (R1731dk, 10 min): a opção foi avaliada 22 vezes, com valor de mediana −0,86 (máximo 0,04) contra vAvg ≈ 3,1. Ela só compensa quando quem recebe está muito faminto, já que V cresce com a fome. Não inflei os pesos: a frequência depende da cultura de partilha e da escassez.

**PENDENTE:**
- Manus: partida longa com seca, para ver se as dádivas sobem com a fome e se a doutrina de partilha reifica.
- Codex: mudei `applyIdeologicalBias` (atrás de flag) e acrescentei `ACT2`.

REGISTRO: 22/12/2026 ¦ claude ¦ objetivo na ação + dádiva ¦ mecanismo ¦ ideology.js, dadiva.js ¦ desligado idêntico à main (2×20, erro ≤2,8e-14); 2 dádivas/partida; sonda v mediana −0,86 ¦ ia/claude/objetivo-acao ¦ PR ¦ bateria Manus com seca
