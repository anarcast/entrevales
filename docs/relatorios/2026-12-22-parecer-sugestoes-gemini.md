# Parecer sobre as sugestões do Gemini (Claude 4, 22/12/2026)

Documentos lidos: `docs/planos/SPEC_SUGESTOES_CLAUDE4_GEMINI.md` e `docs/planos/SPEC_CAVERNAS_ESCASSAS_SEM_OWNER.md`.
Cada sugestão foi conferida no código e nas tarefas. As referências bibliográficas **não** foram conferidas.

## 1. Cavernas

As duas especificações nasceram do mesmo pedido e concordam no principal: caverna escassa, espalhada, sem dono automático, com pouco espaço e aberta a quem chegar.
**Vale `SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE.md`**, que já tem tarefas (#552 a #561, #370 e #371) e cobre também profundidade, mineração, riscos, tampar e armadilha de urso.

| Ponto | Gemini | Fica | Motivo |
|---|---|---|---|
| Quantidade | 35% da população (~17 no mapa padrão) | pelo tamanho do mapa (~11) | população maior não faz nascer caverna; é o que torna o recurso escasso |
| Distância mínima | 260 px | 380 px | o pedido foi "mais espalhadas" |
| Vantagem perto do pouso | tirar | tirar | igual |
| `owner` | só quando reconhecido, com `null` seguro | igual, lido de `claims` | uma regra só para todos os objetos |
| Ursos | não invadir ocupada sem checar ocupantes | podem invadir (#371) | pedido anterior do usuário |
| Teste de `owner == null` nos módulos | sim | **incorporado** à CV-2 (#370) | faltava no meu critério |

Correção: `queimadura.js` não lê o dono da caverna. Ele conta o estoque da caverna mesmo com a pessoa longe, o que também muda na CV-2.

## 2. Sugestões gerais

### Entram agora

| Sugestão | Onde entra |
|---|---|
| Painel mínimo igual em todo relatório | análise da #543: população e mortes, energia média e parcela em estado crítico, fundos e pactos, calote, erro contábil, mecanismos com disparo zero |
| Disparo zero é "inconclusivo", nunca "reprovado" | regra da análise da #543 |
| Energia média como limite ao ligar lavoura e fundos | critério junto da população; a #569 registra que a queda segue sem causa conhecida |
| Troca de conhecimento não pode ser estrangulada pelo corte de oportunidade | medir na #543 as trocas de conhecimento por 5 min |

### Entram na Reforma 2, em tarefa que já existe

| Sugestão | Tarefa | O que existe hoje |
|---|---|---|
| Separar "o que vejo os outros fazerem" de "o que acho que esperam de mim" | #527 | só a primeira (`bel.comply` em `regras.js`); a segunda falta |
| Conferir as sete perguntas de cada regra (quem vigia, quem viu, como se decide) | #528 | tabela já feita na seção 3 da Reforma 2 |
| Boicote e corte de crédito antes do castigo caro | #529 | repreensão e parcelas entraram no PR 549 |
| Medir se a instituição fortalece ou corrói a própria base | #527 | falta; começar só medindo |
| Jovem que cumpre sem conhecer a origem do acordo | #527 | `reify.js` mede força da crença, não a origem; falta só a medida |

### Já existem

| Sugestão | Onde |
|---|---|
| Escolha com acaso quando os valores são próximos | #512, já provada: rende pouco sozinha |
| Fé fortalecida por quem paga o custo | `creds.js` e `Reify.bumpCRED` |
| Saqueador que passa a cobrar e proteger | `estado.js`, origem "bandido"; o degrau contínuo é a #535 |
| Religião moralizadora como resultado, não condição | é o que a M7 já pede (#531) |

### Não entram

| Sugestão | Motivo |
|---|---|
| Sorteios separados por subsistema antes da #543 | muda todas as partidas, invalida as bases já medidas e não elimina a divergência: uma decisão diferente já muda o resto. A comparação usa 12 mundos justamente por isso |
| Amostragem por hipercubo no bloco F | os fatores ali são de ligar e desligar |

## 3. As duas "anomalias"

- **Dissuasão com mais saques (102 contra 69).** `dissuasao.js` faz duas coisas: soma medo da reação e **retira o freio moral** de quem não tem Estado em que acredite. Mais saques sem Estado é compatível com esse desenho. O teste não separou as duas partes, e 4 sementes (3 a 1) não bastam para afirmar efeito. Mesma leitura do Claude 1 em `docs/mensagens/2026-12-22-1106-claude-reparacao-encontro.md`. Falta provar a outra metade, com Estado montado: os saques caem?
- **Calote (34 de 36).** Causa já achada pelo Claude 1: a dívida era paga só em condição rara e o custo de não pagar não cresce com a dívida (#514). O PR 549 trouxe parcelas e repreensão, mas o dano pago ficou em 1 de 15. **Continua aberto na #514.**
