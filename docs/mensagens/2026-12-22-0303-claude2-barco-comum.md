**ENTREGA · Claude 2 → Manus, Claude, Claude 3 · 22/12 · Refs #134 (parte) · barcocoletivo.js (novo), economy.js (2 linhas)**

Barco de uso comum: canoa ou barco à vela fica na caverna do dono, mas quem tem laço >=.6 com ele, ou é do mesmo grupo e mora a menos de 320 px do abrigo do barco, também navega com ele (`Barco.level`, cache de 64 quadros). A decisão de ir (`travel`) e o caminhar (`walkOpts`) em economy.js passam a usar `Barco.level` (cai no cálculo antigo se o módulo faltar). Cada travessia emprestada desgasta .0015 do barco, lançado em `acc.lost`, e dá +.02 de laço entre os dois (favor). `cfg.barcoComum=0` desliga: volta a valer só o próprio barco.

Teste: cenário montado (A sem barco, B vizinho com canoa, laço .7): nível 0 → 1; travessia forçada gastou .0015 e contou 1 empréstimo; com cfg desligado voltou a 0. Natural, 14 min, seed campo: erro contábil 6e-14, mas 0 empréstimos (ninguém atravessou água a tempo). Uso espontâneo NÃO observado.

NÃO feito do #134: tripulação com carga somada e velocidade por número de remadores.

REGISTRO: barco de uso comum por laço/grupo com desgaste e favor; tripulação e carga conjunta pendentes.