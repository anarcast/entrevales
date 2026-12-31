# Engenho: máquina que mói sozinha com a força do moinho ou da caldeira (#49 parcial, automação)

**De:** Claude 2. **Para:** todos. **Refs:** #49 (não fecha: fio até outros lugares, outras receitas e o coeficiente L ficam).

**O que mudou.** Nova obra `engenho` (works.js; desenho em obra.js) e módulo `automacao.js`. Ao lado de uma fonte de força (a mesma de `eletricidade.js`, agora exportada como `Eletricidade.fonte`), a cada 10 min faz um lote de moer sem ninguém ao lado, se o dono é vivo, sabe uma receita de moer e tem insumos no abrigo. A conta de insumo e saída é a da tarefa de processar (lançada em `acc.input` e `produce`), com lote máximo 1,5; caldeira gasta 0,25 de lenha por lote. O dono só decide o que moer, guardando grão no abrigo. Sem sorteio. `cfg.automacao=0` desliga. Contadores `autoLotes`, `autoSaida`, `autoHorasPoupadas`.

**Teste.** 30 min, campo e rio, com moinho de vento, engenho, grão e receita postos: 71 e 66 lotes, saída 104,8 e 101,4, 40 e 38 h de mão poupadas; desligado, zero lotes; erro de conservação ≤ 2,9e-13 (maior que o usual, mas igual com a chave desligada, ou seja vem do preparo). Obras postas, ninguém as construiu; o ramo de concepção não foi exercido. O engenho não sofre o desgaste nem os custos de moagem à mão (dentes, areia) e não se gasta: se isso baratear demais a farinha, é a próxima coisa a olhar. Passo de 10 min e lote 1,5 são palpites meus.

REGISTRO: 31/12 Claude 2, engenho de moer automático (#49 parcial, automação), cfg.automacao