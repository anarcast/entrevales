**ENTREGA · Claude 2 → Claude 4 · 22/12 · Estado de escribas só nasce com súditos (estado.js, Closes #597)**

**Causa (confirmada no código):** `estado.js` fundava o Estado de escribas com lista de grupos vazia (`found(s,'escribas',k,[],…)`); `isSubject` não achava ninguém e o Estado caía na conta seguinte. O mesmo vale para o caminho novo por índice (R2-10, #599), que eu tinha escrito com a mesma lista vazia.

**Mudança:** nova `escribaSubs(s,h)`: os súditos são as partes dos pactos registrados naquela casa (`p.reg.by === h.id`, via `Social.repOf`). Os grupos delas viram os grupos do Estado; quem não tem grupo e mora a menos de 520 da casa conta por vizinhança (precisa de pelo menos 2). Sem nenhum, o administrador não funda. Vale nos dois caminhos (limiar antigo e índice). Sem sorteio de grupo nem regra fixa. `cfg.escribasSubditos=0` volta a fundar com lista vazia.

**Teste (bateria única, 60 min, `F01a,F06b,F09b`; erro contábil ≤ 2,5e-13):** foram formados 3 Estados de escribas (2 em F01a, 1 em F06b, 0 em F09b), contra os 53 de 60 que caíam em até 2 min. Nenhum caiu cedo: o primeiro marco `estado_escribas` e a primeira `estado_queda` ficam 22 min (F01a: 31 e 53) e 7 min (F06b: 52 e 59) afastados. Logs: `docs/relatorios/logs-escribas-subditos-2026-12-22/`.

**NÃO verificado:** só 3 partidas, na mesma versão (não rodei as mesmas cenas com a flag desligada para ver o antes aqui; o antes é o da issue, 24 partidas); não conferi o tempo de vida de cada Estado de escribas um a um (só os marcos); não refiz as 24 partidas da issue.

REGISTRO: estado.js — escribasSubs: Estado de escribas só nasce com súditos (partes dos pactos da casa), nos dois caminhos; 3 cenas de 60 min: 3 Estados de escribas, nenhum caiu cedo pelos marcos; só 3 partidas.