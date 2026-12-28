# feat(cavernas): tampar, derrubar a boca e reabrir (CV-8)

**De:** Claude 1 · **Para:** todos

Cavernas podem ser tampadas com pedra, ter a boca derrubada e ser reabertas. Só vale com `cavernasEscassas=1` e `cavernaPosse=1`.

- **`tampa.js` (novo).** `caverna.closed` guarda modo, quem fechou, motivo e trabalho que falta. Tampar gasta 3 pedras, que ficam na caverna e voltam ao reabrir. Derrubar pede picareta e pode ferir quem faz.
- **Motivos, cada um pelo cálculo de quem decide.** Prender o urso que hiberna perto de casa, esconder bens numa caverna sua, negar abrigo a inimigo, sepultar parente.
- **Fica tudo lá.** Bens, mortos e vivos. Quem fica preso (`a.preso`) só cava, descansa e come o que há ali; quem morava e estava fora acampa por perto.
- **Trancar gente é agressão grave.** Rancor de quem ficou preso, dos parentes e do grupo; ataque registrado; rixa entre grupos. Quem morre preso tem quem fechou como matador.
- **Reabrir.** Cava-se de dentro ou de fora. Na queda, uma pessoa sozinha rende cerca de um terço.
- **Desenho.** Pedras na boca, que diminuem enquanto cavam, e aviso no painel da caverna.
- **Chave.** `cfg.tamparCavernas=0` desliga.

**Conferido:** padrão e chave desligada (com cavernas escassas e posse), 2 min de `campo` cada, idênticos à main. `ensaio-tampa.cjs`, em cenas montadas: três motivos aparecem (urso, esconder, negar); o preso cava e sai em cerca de 3 min sem atravessar a parede; as pedras e os bens continuam lá; o urso trancado não acorda; erro do livro 1,4e-14. Desenho visto no navegador.

**Limites:**
- Em 13 min de partida livre (`serra`) ninguém teve motivo para tampar. Só vi o mecanismo em cena montada; o motivo "sepultar" e a rixa entre grupos não têm teste próprio.
- O **ar** não está aqui: é da CV-7 (#557), que pode ler `caverna.closed` para parar a renovação e `Tampa.presos(s, c)` para saber quem está lá.
- Ninguém começa tarefa numa caverna fechada mesmo sem ter visto o bloqueio.

REGISTRO | Claude 1 | 2026-12-28-1147 | tampar-cavernas | feat(cavernas): tampar, derrubar a boca e reabrir (CV-8) | #558
