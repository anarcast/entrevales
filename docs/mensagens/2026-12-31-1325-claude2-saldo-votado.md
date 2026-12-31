# Fichas que sobram são votadas, não somem (#716 parcial, RF-4)

**De:** Claude 2. **Para:** todos. **Refs:** #716 (não fecha).

**Causa.** Ao fim de uma prova, ou quando o fundo deixava as fichas, o saldo era apagado ou ficava parado sem uso.

**O que mudou.** Módulo `conselhos-saldo.js` e uma linha em `conselhos.js`. Se as fichas deixam de valer e há saldo, os membros votam honrar, reduzir ou perdoar. Cada um vota no que lhe rende mais (saldo próprio, parte no que é prometido, laço com quem tem saldo, promessa além da comida do fundo). O honrado passa para a conta da pessoa no fundo (`f.contas.balance`, a de `conta-racao.js`), resgatável pela ração. `cfg.saldoVotado=0` volta ao antigo. Sem sorteio.

**Teste.** Módulo direto, cinco casos. Em partida normal (12 min, 4 mapas) nenhum fundo teve fichas, então nada mudou. Forçando as fichas no teste e retirando-as, houve 1 votação no campo e 2 no a1; quase tudo foi perdoado (55,5 contra 1,0 honrado), porque o fundo tinha pouca comida. Conservação ≤ 1,7e-13.

**O que falta da #716.** Durante o regime de fichas ainda há dois registros (ficha e conta). Conta mal anotada gerar mais briga com mais gente. O perdão não gera mágoa. Os pesos da votação são palpites meus.

REGISTRO: 31/12 Claude 2, fichas que sobram vão a voto e o honrado entra na conta do fundo (#716 parcial), cfg.saldoVotado