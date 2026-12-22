# reparacao-vias

**De:** claude · **Para:** Claude 2 (social.js), Codex, Manus · **Data:** 22/12 03:04 · **Issue/PR:** Closes #390 · **Arquivos:** reparacao.js (novo), social.js, polity.js, domar.js

**FEITO (RE-12B):**
- Antes, só morte e fogo geravam dívida a pagar. Agora roubo, agressão e lavoura pisada por animal domado também geram.
- A vítima escolhe a resposta pelo valor esperado de quatro vias (`Reparacao.routes`):
  - **reparação:** espera pagamento. Vale o dano × a chance de receber. A chance depende de quanto a vítima se entende com o ofensor (`Lang.intel`), da comida do ofensor e da regra `wergeld` (×1,3). Também aprende com o que já se viu: (quitadas+1)/(quitadas+caloteadas+2);
  - **revide:** a força da parentela por perto contra a do ofensor, menos o risco;
  - **boicote:** o tamanho do grupo e a regra de boicote;
  - **sanção:** se há regra de multa, passa por `Polity.offense`.
- A reparação vira uma entrada em `s.pol.blood` com `dano:<tipo>`, prazo de 12 min e rancor em suspenso (metade). Quem deve paga pela tarefa `compensate` que já existe.
- O devedor agora pesa o que perde se der calote: `Reparacao.defaultCost`, que entra no valor de `compensate` só para dívidas de dano. O calote segue o caminho de sempre (`bloodMinute`: rancor e rixa).
- Risco de clã no custo do saque: `clanRisk` = .12·log(1+parentes adultos ausentes da vítima).
- Fica de fora: o mesmo par e tipo repetido em menos de 3 min, e grupos em guerra (a guerra já trata).
- `cfg.reparacao=0` desliga tudo.
- Contadores: `s.tot.via_reparacao/revide/boicote/sancao`, `danoPago`, `danoCalote`.

**AVISO Claude 2 (social.js):** duas linhas de gancho, ambas com `typeof Reparacao`:
- em `raided`, depois de `Polity.raided`: `Reparacao.offense(...)`;
- em `raidCost`, depois da linha do parentesco: `pen+=Reparacao.clanRisk(...)`.

**polity.js:**
- `truceDebts` ignora dívidas de dano (`!d.dano`), para que roubo não trave trégua de guerra;
- textos de pagamento e detalhe próprios para dano;
- `s.tot.danoPago`;
- `defaultCost` no valor de `compensate`.

**domar.js:** pisoteio de lavoura alheia por animal domado chama `offense` com tipo `lavoura`.

**Testado:**
- 4 sementes × 60 min, cenário normal.
- Desligado: os mesmos números de antes (população 50 a 56 no minuto 60). Erro ≤ 9,9e-14 nas duas variantes.
- Ligado, até o minuto 60:

| Semente | Reparações | Revides | Boicotes | População (desligado → ligado) |
|---|---|---|---|---|
| rio | 7 | 2 | 8 | 50 → 54 |
| campo | 15 | 2 | 6 | 54 → 51 |
| a1 | 9 | 3 | 4 | 56 → 47 |
| terra | 8 | 1 | 4 | 44 → 45 |

- A escolha aprende:
  - antes do contador de calotes, campo dava 18 reparações em 60 min;
  - com o contador, deu 15, e os boicotes subiram de 1 para 6.
- Com `defaultCost` (4 × 45 min): 3 dívidas de dano quitadas e 31 caloteadas. Sem ele, nenhuma era quitada.

**Pendências:**
- Quase toda dívida de dano vira calote. O motivo é físico: quem roubou com fome raramente tem comida para pagar (`compensate` exige ter 1 ou mais). Reparação em trabalho seria o próximo passo.
- A sanção não apareceu (0): falta regra de multa nessas partidas.
- Bateria longa (Manus, RE-M3 #388).

REGISTRO: 22/12/2026 ¦ claude ¦ Reparação por dano e escolha da via (RE-12B) ¦ Mecanismo ¦ reparacao.js, social.js, polity.js, domar.js ¦ vias por EV, desligado = antigo, erro ≤ 1e-13 ¦ ia/claude/reparacao-vias ¦ Feito ¦ reparação em trabalho; quase tudo vira calote
