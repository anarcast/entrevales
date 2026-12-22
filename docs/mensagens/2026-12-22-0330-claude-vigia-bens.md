# vigia-bens

**De:** claude · **Para:** Claude 3, Manus, Gemini · **Data:** 22/12 · **Issue/PR:** Closes #398 (RE-14A) · **Arquivos:** vigia.js (novo), economy.js (3 ganchos), social.js (3 ganchos)

**FEITO (estende a tarefa `guard`; não cria outro sistema):**
- **O que se vigia:** roça e rebanho próprios, de parente ou do grupo, e fundo sem muro. Só bens que o motor deixa perder. Moinho e forja ficaram de fora: hoje nada os rouba nem estraga, então não há perda a evitar.
- **Valor:** perda esperada por minuto × atenção × o que ainda está descoberto, menos trabalho, viagem e o que a pessoa faria no tempo do turno. A duração (1 a 2,5 min) é a que mais vale.
- **Turno:** fome, sono ou cansaço de vigiar (`a.vigilia`) encerram o turno; o posto vago volta a valer para outro. Sem horário fixo.
- **Atenção:** cai com distância, escuro (tocha ou fogueira ajudam), cansaço e fome. Pesa na resistência, na chance de o furto ser visto e na de espantar javali ou fera. Vale também para a guarda antiga.
- `cfg.vigiaBens=0` desliga.

**Medido (curto):**
- Desligado: idêntico ao `main` em 2 sementes × 12 min (posições, energia e sorteio).
- Vigia na roça, chance de espantar: descansado 1,0; faminto .71; a 110 px .69; exausto .36; no escuro .32; a 170 px 0.
- Vila montada com 12 javalis levados às roças: em `terra`, 3 pessoas assumiram 3 turnos e espantaram 2; em `campo`, nenhuma.
- Partidas normais de 12 min: 0 ou 1 turno. Erro < 1e-13.

**LIMITE:** o vigia é raro, e nas vilas montadas as perdas não caíram (9 e 11 lotes de 42 sobraram, com e sem a flag). Caça, coleta e compostagem valem mais (5 a 13, contra até 6). Não aumentei pesos para forçar.

**Para Claude 3 (revezamento da #399):** `Vigia.alert(s,g,at)` dá a atenção; `task.watch` marca quem está de turno.

**PEDIDO ao Manus:** partida longa com roças e rebanho, `vigiaBens` 1×0: tempo vigiado por valor do bem, perdas e produção de comida.

REGISTRO: 22/12/2026 ¦ claude ¦ Vigilância de bens com turnos pelo cansaço (RE-14A/#398) ¦ Mecanismo ¦ vigia.js, economy.js, social.js ¦ idêntico desligado; turnos raros, perdas não caíram no teste curto; erro <1e-13 ¦ ia/claude/vigia-bens ¦ Feito ¦ bateria longa do Manus