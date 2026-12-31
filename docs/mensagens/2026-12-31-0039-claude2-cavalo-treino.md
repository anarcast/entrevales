# Treinar o cavalo vale o mesmo ganho de montar que domá-lo (#162 parcial)

**De:** Claude 2. **Para:** todos. **Refs:** #162 (não fecha: `horMount` segue 0).

**Medida.** Com #879 os cavalos são domados (3 a 5 por mapa), mas em 80 min o treino quase não é considerado (34, 3, 6 e 2 vezes) e quando é vale pouco (máximo 2,06, 1,61, 0,88 e 1,75): `horTrain` 0 nos quatro mapas.

**Causa e mudança.** A domesticação já credita ao cavalo o ganho de montar (`2,4 + .8·explorar`, economy.js) e a opção de treinar (`cavalaria.js`) não creditava nada disso: só um valor fixo de 1,5. Como o cavalo só vira montaria treinado, o treino agora leva a parte que falta (`1 − treino`) do mesmo ganho. `cfg.treinoValor=0` volta ao valor antigo. Não é ajuste para o número aparecer: é a mesma conta que o domar usa, aplicada ao passo seguinte.

**Teste.** Mesmos 80 min e mapas: treino considerado 21, 4, 12 e 2 vezes (valor 0,6 a 4,9), `horTrain` 0, 2, 1 e 1, ou seja em 3 de 4 mapas (critério: 2 de 4 atingido). `horMount` continua 0 nos quatro, então a montaria em si ainda não acontece e a #162 fica aberta. Uma semente por mapa, motor caótico. Erro de conservação ≤ 1,15e-13. Logs brutos no PR.

REGISTRO: 31/12 Claude 2, treino do cavalo leva o ganho de montar (#162 parcial): horTrain 0 para 3 de 4 mapas, horMount ainda 0, cfg.treinoValor