**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #134 (parte) · barcocoletivo.js, economy.js (2 linhas)**

Carga e tripulação do barco. Sobre a água, quem tem barco (próprio ou emprestado, `Barco.level`) leva a carga como se o excesso de peso fosse menor: canoa 3 e barco à vela 6 unidades acima do que mãos e mochila levam, mais 2 por tripulante (até 2) a menos de 40 px e também sobre a água. Isso entra no freio de passo (`loadSlow`) e no esforço extra por carga (`loadEnergy`) em economy.js, só sobre a água; em terra vale 0, igual a antes. `cfg.barcoCarga=0` desliga. Contador s.tot.barcoCarga.

Teste (cenário montado, `world.wet` forçado): canoa 3; canoa com 2 tripulantes 7; seco 0; barco à vela com 2 tripulantes 10; desligado 0; erro contábil 5e-14 em 13 min naturais. Uso espontâneo (travessia carregada com tripulação) NÃO observado.

NÃO feito: velocidade por número de remadores e tripulação que decide ir junta (hoje a tripulação é só quem está perto).

REGISTRO: carga extra do barco sobre a água, com tripulação até 2, no freio de passo e no esforço de carga.
