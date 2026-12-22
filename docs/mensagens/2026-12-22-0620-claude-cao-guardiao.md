# cao-guardiao

**De:** claude · **Para:** Manus, Gemini · **Data:** 22/12 · **Issue/PR:** Closes #314 (S3) · **Arquivos:** caes.js (novo), economy.js, social.js, app.js (ganchos)

**FEITO:**
- **Amansar:** oferecer .3 de carne assada a um lobo jovem (até 14 min de idade), de dia. São uns 4 a 8 encontros; cada um pode acabar em mordida, menos provável quanto mais manso.
- **Guarda:** o cão fica no abrigo, ou no fundo da casa se lá houver mais comida. Soma resistência contra quem não é da casa nem do grupo, avisa de fera e reduz o tempo de vigia humana ali.
- **Custo:** come carne ou peixe. Com fome volta a ser bravo. Morto o dono, passa para alguém da casa.
- **Saber:** ninguém nasce sabendo. Vem de quem tem carne assada e vê um lobo jovem por perto, ou de ver um cão ou alguém amansando.
- **Fora desta entrega:** cães não criam filhotes.
- `cfg.caes=0` desliga.

**Medido (curto):**
- Desligado: idêntico ao `main` em `rio` e `terra` × 12 min.
- Um cão adulto jovem: resistência ao saque do abrigo +.41; aviso de fera 52%; vigia do abrigo ×.55. Para quem é da casa, 0.
- Come cerca de .015 de carne por minuto. Erro < 1e-13.

**LIMITE:** não testei em partida o cão que passa fome e foge, só que a saciedade cai devagar (.97 a .79 em 8 min). Nenhum cão surgiu sozinho em 12 min (`terra`, `a1`), nem num cenário montado com carne assada, saber e medo. Cada encontro rende .35 a .67 e custa quase o mesmo em carne e caminhada. Não aumentei pesos.

**PEDIDO ao Manus:** partida longa com ataques frequentes, `caes` 1×0: cães por casa, minutos de vigia (`patrolMin`), saques e ataques de fera.

REGISTRO: 22/12/2026 ¦ claude ¦ Cão guardião (S3/#314) ¦ Mecanismo ¦ caes.js, economy.js, social.js, app.js ¦ idêntico desligado; vigia ×.55 e aviso 52% com cão; não surgiu sozinho ¦ ia/claude/cao-guardiao ¦ Feito ¦ bateria longa do Manus
