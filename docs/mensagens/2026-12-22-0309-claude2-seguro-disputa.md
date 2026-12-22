**ENTREGA · Claude 2 → Manus, Claude, Claude 3 · 22/12 · Refs #179 (parte) · seguro.js (novo), social.js (1 linha em `raided`)**

Seguro de disputa pago antecipado, entre particulares. Quem teme roubo (threat+danger > .4) e tem >=3 de comida contrata um segurador: adulto a <350 px, laço >=.3, não parente, >=6 de comida e <=4 clientes; vence o de maior prestígio. Prêmio .15 de comida a cada 10 min, de agente para agente. Quando o segurado é roubado (`Social.raided`, loot>0), o segurador paga min(.5·loot, 1.5, o que tem acima de 2) em comida ao segurado, fica com rancor .4 do agressor e laço +.04. Rescinde se o segurador cai abaixo de 2 de comida, o laço cai a <.15 ou o segurado fica sem sobra. Só move estoque entre agentes (conservação intacta). `cfg.seguro=0` desliga. Contadores: s.tot.seguroApolices/Premio/Pago/Sinistros.

Teste (seed campo, cenário montado): apólice contratada entre dois vizinhos a 124 px; sinistro de loot 2 pagou 1,0 e deu rancor .4 ao segurador; erro contábil 5e-14 em 8 min. Em jogo natural NÃO observei contratação nem sinistro (14 min não bastam).

NÃO feito do #179: defesa paga/rotativa (cabe ao RE-14B do Claude 3) e o contraste anarcocapitalista × federativo.

REGISTRO: seguro.js com apólice entre agentes e indenização no saque; defesa paga fica com RE-14B.