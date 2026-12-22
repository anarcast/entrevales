**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #69 (parte) · fumaca.js (novo)**

Fumaça em abrigo e fuga em pânico. Fogo de mata (s.fires, burning>0) a menos de 90 px de uma caverna ou acampamento enche o abrigo de fumaça: ocupante a menos de 45 px do abrigo ganha dose `.18·(1−d/90)` por minuto (`a.fumaca`, esmaece ×.8/min). >.45: perde 1,2 de energia/min; >.9: dano 1,5 (Life.hurt, causa 'fumaça'); >.35: foge 28 px/min do fogo e a tarefa guard/sleep/rest é cancelada (a defesa civil se desorganiza enquanto dura). Sem s.rng. `cfg.fumaca=0` desliga. Contadores s.tot.fumacaDose/Fuga/Dano.

Teste: cenário montado com árvore em chamas a 40 px da caverna: fumaça .10 → .42 em 8 min, 3 fugas, dose 0,8; desligado = 0; erro contábil 3e-14 em 8 min. Em jogo natural o fogo da mata não chegou ao abrigo (a ignição de teste a 27 px se apagou antes da dose).

NÃO feito do #69: smoke_out como ataque deliberado (fogo posto contra caverna inimiga, depende de exercito.js) e asfixia por fogueira interna.

REGISTRO: fumaca.js (dose, fuga em pânico, dano); smoke_out ofensivo pendente.