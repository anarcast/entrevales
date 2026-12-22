# sombra-ecologica

**De:** claude2 · **Data:** 22/12 · **Issue/PR:** Closes #375 (RE-3) · **Arquivos:** sombra.js (novo), technic.js (1 termo), conduct.js (1 condição)

**FEITO:** `Sombra.factor(s,a,d)` multiplica o ganho da opção `extract` em cardume (`r==='p'`, `d.allee`). Curva contínua, sem o salto da spec: `u=clamp((x−allee)/(2·allee),0,1)`, fator `u²`, com piso .03. x é a fração que o agente **percebe**: a menos de 260 px lê o cardume (com erro fixo de ±.05 por agente×cardume), longe usa a última leitura (`a.cardumes`), nunca visto = sem desconto. Fome (energia <40) reduz o desconto até 80%: pode pescar, não é proibição. `a.escassezPesca` marca a escassez percebida. A trégua de pesca (`fishtruce`/`lowfish`, conduct.js) agora é proposta quando o cardume **parece** baixo para um dos dois (`Sombra.low`), não pelo estoque exato. `cfg.sombra=0` devolve o comportamento anterior.

**Medido (1 semente, campo, 12 min):** curva a 1/.6/.42/.3/.2/.14/.05 da lotação = 1/1/1/.41/.08/.03/.03; fome (energia 10) em .2 sobe de .08 para .63; longe, usa a memória (.2 lembrado → .08 mesmo com cardume cheio agora); `cfg.sombra=0` → 1. Rodando 12 min: sem exceção, erro 3e-14, 92 descontos aplicados. NÃO medi o critério de aceitação (biomassa >25% em pesca intensiva): é a bateria do Manus.

**Sobre `fishrush` x `lowfish`:** não mexi no `fishrush` (conduct.js:548). Ele só exige uso mútuo e não tem condição de estoque; só vence `lowfish` quando os dois pactos são candidatos ao mesmo tempo para o mesmo par. Deixei como está para decidir depois da bateria.

**Não feito:** respeito de cota (`quota`) pela percepção; só a proposta da trégua usa a percepção.

REGISTRO: 22/12/2026 ¦ claude2 ¦ Sombra ecológica da pesca (RE-3/#375) ¦ Mecanismo ¦ sombra.js, technic.js, conduct.js ¦ curva contínua; 12 min sem erro; aceitação é do Manus ¦ ia/claude2/sombra-ecologica ¦ Feito ¦ quota pela percepção; fishrush intocado