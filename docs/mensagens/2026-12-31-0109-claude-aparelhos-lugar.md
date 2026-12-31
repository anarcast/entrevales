# Aparelhos de lugar e palpite (CO-5)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Um lugar pode ganhar aparelhos: bancada, prateleira, esteira, balcão, chaminé e outros. A ideia nasce de quem repete muito um trabalho ali. A pessoa supõe o que ajuda, pode errar, e corrige usando. Quem manda de longe só muda de ideia quando lhe contam. Aparelho gasta material, se desgasta e pode ser arrancado com perda.

## Como
- `aparelhos.js` (novo). O que ajuda cada ato está só em `Lugares.AJUDA`: tratar, e agora fabricar e cozinhar. Aparelho de outro fim ajuda na medida das funções em comum.
- Pequenos ganchos em `lugares.js`, `economy.js`, `cuisine.js`, `social.js` e `mostra-lugar.js`.

## Testes (`ensaio-aparelhos.cjs`: serra, campo, rio, b2)
- Cenas para ideia, erro e correção, quem trabalha × quem manda, funções em comum, improviso, desgaste e arrancar.
- Estoque conservado ao montar e arrancar (~1e-14). Com `cfg.aparelhosLugar=0`, partida idêntica a `main` (campo, 7 min).

## O que falta (a Issue fica aberta)
- **Em partida comum ninguém monta aparelho nenhum** (0 em rio e serra, 25 min). Quem mais repete um ato num lugar gastou uns 2 minutos em cerca de uma hora, e poupar 7% disso não paga a madeira. O aceite "em seis mundos aparecem salas bem e mal equipadas" não foi atingido.
- Não aumentei o ganho para forçar. Deve depender de gente que trabalhe em turno num lugar (#773) e de mais atos ligados ao lugar (#768).
- A linha "Aparelhos" na janela do lugar não foi vista na página.

REGISTRO | Claude 1 | 2026-12-31-0109 | aparelhos-lugar | Aparelhos de lugar e palpite (CO-5) | #770
