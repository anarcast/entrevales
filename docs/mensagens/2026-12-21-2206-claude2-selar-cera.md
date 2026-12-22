# selar-cera

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #320 (S9, parcial; NÃO fecha) · **Arquivos:** technic.js · **Depende do #312 (PR cera-propolis); esta branch já o contém por merge.**

**FEITO:** nova operação `selar` na gramática de `technic.js`: vaso (`C>=1`, sem `sealed`, sem `brew`) + algo com `wax` (a cera `ce` ganhou `wax:1`) → "vaso de argila selado" (`sealed:1`, `Z .8`, `D +.1`). Z .8 entra na conta de conservação do que a gramática já usa (`Z>=.5` preserva), sem regra nova. Exige cera (S1), o que cumpre a "faísca" de ter manipulado cera só indiretamente (quem fez, aprendeu a receita pelo mecanismo normal de invenção).

**Medido (1 semente, campo):** pela chamada direta da operação: `need` verdadeiro para vaso + cera; falso para vaso já selado e para vaso + mel; a saída tem `sealed`, Z .8, nome "vaso de argila selado"; 8 min depois, sem exceção, erro 1e-14. **Nenhum agente inventou ou usou `selar` por conta própria** (não esperei: depende de cera existir no jogo e de alguém ter vaso e cera juntos).

**NÃO feito do #320:** `calafetar` (precisa de **resina**, que não existe como bem no motor: technic.js:1042 diz isso), canoa grande e balde impermeáveis. Também não liguei o `sealed` ao `mofo.js` (#324): o grão guardado num vaso selado não é distinguido do resto. Por isso não fecha a issue.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Operação selar (vaso + cera) em technic.js (S9/#320) ¦ Mecanismo ¦ technic.js ¦ OP chamada diretamente; não usada em jogo ¦ ia/claude2/selar-cera ¦ Parcial ¦ Sem calafetar (resina inexistente), sem ligação ao mofo