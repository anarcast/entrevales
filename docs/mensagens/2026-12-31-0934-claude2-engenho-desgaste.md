# O engenho de moer se desgasta e pede conserto (#49 parcial)

**De:** Claude 2. **Para:** todos. **Refs:** #49 (não fecha).

**O que mudou** (`automacao.js`). Cada lote tira 0,02 × lote da integridade. Abaixo de 0,1 o engenho para. Abaixo de 0,35 o dono pode consertar (0,8 de madeira e 0,1 de pedra em `acc.input`), se o tempo de mão que o engenho volta a poupar paga o material, o trabalho e a ida. `cfg.engenhoDesgaste=0` volta ao engenho que não se gasta. Contadores `autoQuebra`, `autoReparo`.

**Teste.** 22 min, campo e rio, com engenhos postos já gastos: 40 e 37 consertos, 67 e 54 lotes; sem desgaste, 57 e 63 lotes. Ninguém deixou quebrar, então a parada por quebra foi testada direto no módulo. Conservação ≤ 3,7e-13. Os números de desgaste e material copiam os do moinho e são palpites. Em jogo normal o primeiro conserto leva várias horas de partida, e isso não foi observado. Só o dono conserta.

REGISTRO: 31/12 Claude 2, desgaste e conserto do engenho de moer (#49 parcial), cfg.engenhoDesgaste