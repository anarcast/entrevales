# habito-reprovacao

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #138 (parcial; NÃO fecha) · **Arquivos:** habito.js (novo)

**Decisão de desenho (para você revisar):** a issue não dizia o que é "hábito consolidado". Derivei do que as pessoas FAZEM, sem lista prévia: cada adulto mantém `a.habito[kind]` (média móvel .04/min do tipo de tarefa em curso, exceto dormir/comer/descansar/esperar; soma ≈1). Um grupo (≥3 adultos) tem hábito **consolidado** num tipo quando a parcela média dos membros passa de .12 e é ≥1,6× a média da população (o que o grupo faz mais do que os outros). Desvio = membro com <.25× a parcela do grupo. Até 3 colegas por minuto, a <220 px, observam o desviante com `ok=false` e peso `.15·belicosidade`, onde belicosidade = `clamp(.8·(1−cul[5]) + .4·danger)` do observador: cultura aberta e sem perigo reprova pouco (excentricidade); fechada e em perigo reprova mais, e acima de .8 vem rancor (+.5). `cfg.habito=0` desliga. Trocou-se o limiar `h≥.55` do SPEC por parcela relativa porque as parcelas somam 1 e .55 é inalcançável.

**Medido (1 semente, campo):** 15 min naturais: 2 hábitos consolidados, 0 desvios, 0 observações; sem exceção, erro 2e-14. Cenário injetado (12 membros com `gather`=.45, um com 0, colegas fechados e perto): 1 desviante, 3 observações por ciclo; `rep.b` dos observadores subiu; desligado, 0 observações. **A emergência natural da reprovação não foi vista** (nem 15 min nem em cenário natural houve desvio).

**NÃO feito do #138:** sanção/ostracismo formal, difusão por `Life.influence`, pacto→hábito (sentido 1 da SPEC §13.2), ligação com `moral.js`. Limiares .12/1,6/.25 e peso .15 são palpites meus.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Hábito de grupo derivado das tarefas e reprovação do desvio escalada pela belicosidade (#138 parcial) ¦ Mecanismo ¦ habito.js ¦ cenário injetado ok; natural sem desvio em 15 min ¦ ia/claude2/habito-reprovacao ¦ Parcial ¦ Sem sanção, difusão, sentido 1