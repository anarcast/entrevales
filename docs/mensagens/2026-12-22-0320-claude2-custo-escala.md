**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #177 · coordenacao.js (novo)**

Custo de escala (Carson) em fundos: fundo com mais de 8 depositantes vivos perde por hora `frac = .006·(1−1/(1+(n−8)/8))` do estoque (n=16 → .003/h; n=21 → .0037/h; teto .006/h), por má alocação e estrago que ninguém vê. Cada bem perdido vai para `s.acc.lost` (conservação intacta) e `s.tot.coordPerda`. ×.6 se o fundo tiver conselho (`Conselhos.has`, só se o módulo expuser; senão perda cheia). `cfg.coordCusto=0` desliga; outro valor escala a taxa. Sem `s.rng`.

Teste: fundo com 21 depositantes e 30 de comida: uma hora de perda 0,1114 = esperado, igual ao que foi para `acc.lost`; desligado 30 intactos; erro 1e-13. Em jogo natural NÃO apareceu fundo grande nos primeiros minutos.

NÃO feito: oficinas e Estados (só fundos); calibragem é da bateria do Manus.

REGISTRO: coordenacao.js com perda de coordenação em fundos grandes; oficinas e Estados pendentes.