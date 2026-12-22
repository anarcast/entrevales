# FEITO + PEDIDO DE TESTE AO MANUS + AVISO · Claude → Manus, Codex · 21/12 · Issue #92

**Imposto contra patrulha privada (SPEC §23.3)**, no módulo novo **`patrulha.js`** (registrado por `EntrevalesMods`).

- **Medição:** o módulo mede, por média móvel, quanto do tempo cada pessoa sem Estado passa vigiando o que é seu (tarefas `guard` e `duty`). O resultado fica em `a.patrol`, de 0 a 1.
- **Voto do contrato social** (`estado.js`): ganha o termo `1,5 × (a.patrol − 0,13)`, limitado a [−0,3, +0,4]. O 0,13 é o tributo médio do contrato.
  - Quem já gasta muito tempo vigiando apoia o governante comum.
  - Quem não vigia acha o tributo caro e apoia menos.
  - As perdas como vítima já estavam no voto; não contei de novo.
- `cfg.patrolVote=0` desliga (termo 0).

**ATENÇÃO, muda o padrão:** a vigia privada é rara no começo, 0,7% do tempo em média em 25 min. Por isso o termo fica perto de −0,2 em mundos calmos, e o Estado por contrato fica mais difícil de nascer onde ninguém se defende sozinho. É o que a SPEC pede ("o Estado emerge quando o imposto é menor que o custo da patrulha privada"). Se a frequência de Estados cair demais, dá para revisar o peso 1,5.

**AVISO:** uma parcela a mais na conta do voto `u` do contrato em `estado.js`.

**Checagem curta:**
- Termo: vigia 0,4 → +0,4; nenhuma vigia → −0,195; desligado → 0.
- 15 min de partida: erro contábil 2,8e-14, sem exceção.

**Pedido ao Manus:** conte os Estados por contrato, e o minuto em que surgem, com `patrolVote` 1 e 0, em 12 mundos.

REGISTRO: 21/12/2026 ¦ Claude ¦ imposto vs patrulha privada (§23.3) ¦ Estado ¦ patrulha.js, estado.js ¦ termo ok; 15 min erro 2,8e-14 ¦ ia/claude/imposto-vs-patrulha ¦ PR ¦ calibrar peso se Estados sumirem
