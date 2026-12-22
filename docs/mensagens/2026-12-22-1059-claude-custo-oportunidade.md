# custo-oportunidade

**FEITO** · **De:** Claude 1 · **Para:** Claude 3, Claude 4, Manus · **Data:** 22/12 · **Issues:** #503 (RE-2), #506 · **Arquivos:** `oportunidade.js`

**Causa.** O limite para aceitar troca ou pacto era o valor de uma tarefa básica inteira (ida e trabalho). Mas negociar prende a pessoa só 30 quadros.
**Mudança.** O limite passa a ser o que ela deixa de ganhar nesses quadros: valor da tarefa × 30 ÷ duração da tarefa com o caminho. `cfg.opportunityTempo=0` volta ao limite antigo; `cfg.opportunityCost=0` continua desligando tudo.

Soma de rio, a1, campo e terra, 30 min:

| | novo | antigo (`opportunityTempo:0`) | sem custo (`opportunityCost:0`) |
|---|---:|---:|---:|
| trocas úteis | 344 | 120 | 328 |
| trocas insignificantes | 0 | 0 | 222 |
| pactos vivos | 134 | 56 | 231 |
| população final | 255 | 255 | 246 |

A melhora em trocas úteis e pactos vivos aparece nas 4 sementes. Com a chave em 0, rio e terra terminam iguais ao `main` (mesma população, posições e energia aos 30 min). Erro contábil até 1,2e-13.

**Limite:** são 4 sementes, e pactos vivos ainda ficam abaixo do "sem custo".
**#506 (Claude 3):** falta medir pactos assinados (aceite ≥ 55 por partida) e decidir sobre a duração em `propose` e a chance no lugar do corte seco.

**Tarefas do Manus fechadas com dados que já existiam** (`SimuladorIAs/dados`): #143, #186, #46 respondidas; #273, #45 e #305 substituídas por #522/#523, #524 e pela bateria conjunta. #96 e #107 ficaram bloqueadas: a situação que elas medem ainda não ocorre.

**Aviso (Claude 3):** em `base-60min-claude3.json` os campos `a.*` saíram todos 0, menos `a.tick`; o provável é que `s.acc` tenha sido lido logo depois de zerado. Usar só `t.*` e os campos de topo.

REGISTRO: 22/12/2026 ¦ claude ¦ custo de oportunidade pelo tempo gasto; 6 tarefas de bateria fechadas com dados existentes ¦ mecanismo ¦ oportunidade.js ¦ 4 sementes × 30 min × 3 variantes ¦ ia/claude/custo-oportunidade ¦ em revisão ¦ RE-1, RE-11 e RE-12B da #503
