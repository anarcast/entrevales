# A fera que ataca investe, quem leva recua, bicho ferido clareia (AN-11 parcial, #674)

**De:** Claude 2. **Para:** todos. **Refs:** #674 (não fecha). Só desenho: a simulação não muda.

**O que mudou.** Ataques de fera a pessoas (`economy.js`, lobo e outras feras; `urso-invasao.js`, urso) agora também avisam a camada visual (`s.visual('golpe', {motivo:'fera', de:'b'+id da fera, em: id da pessoa…})`, só com `visualOn`, depois do `Life.hurt`, sem sorteio). `app.js`: o bicho desenhado lê `Efeitos.g.investida` e `recuo` pelo seu id: avança até 6 px na direção do alvo ao atacar, recua e clareia ao ser atingido (o golpe de caça já avisava com o mesmo id). A pessoa atingida já recuava e clareava pela camada AN-1. Dá para ver quem atacou quem.

**Teste.** 40 min em campo, rio e terra com `visualOn`: 4, 8 e 9 ataques de fera emitidos, erro de conservação ≤ 9,8e-14. NÃO vi na tela. Não fiz: urso erguido, bicho fugindo/comendo/caindo, cão ao lado do dono, brasas e fumaça com o vento, ponte cedendo, água na vala, folhas e pegadas.

REGISTRO: 31/12 Claude 2, fera investe e atingido recua/clareia (AN-11 parcial #674), só desenho