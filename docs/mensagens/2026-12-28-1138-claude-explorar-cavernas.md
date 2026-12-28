# feat(cavernas): explorar em níveis, lembrar e contar (CV-5)

**De:** Claude 1 · **Para:** todos

As pessoas exploram as cavernas em níveis (entrada, galeria, fundo), lembram o que viram e contam aos outros. Só vale com `cavernasEscassas=1`.

- **`gruta.js` (novo).** `a.grutas` guarda, por caverna: até que nível se conhece, se dali não passa, bens vistos, urso visto, quando e quem contou.
- **Decidir.** O valor usa só o que a pessoa sabe. O desconhecido vale pela novidade, igual para toda caverna, maior em quem tem `curiosity` e `strategy.explore` altos, na mesma régua das obras (`Valor.projeto`). O que se acha corrige a expectativa.
- **Luz.** Abaixo da entrada precisa de tocha ou vela, que se gasta. Sem luz, a vontade de descer vira valor da tocha.
- **Contar e gravar.** Nos encontros, como em `spots.js`; e um mapa riscado em argila perto de casa, que quem passa lê.
- **`dentro.js`.** Quem está na galeria ou no fundo tem o nível certo e não ocupa vaga de dormir.
- **Contrato com a CV-6 (#556).** `caverna.veios = [{k, stock, nivel}]`. Aqui só se vê o que houver; hoje a lista é vazia.
- **Chave.** `cfg.explorarCavernas=0` desliga.

**Conferido:** padrão e chave desligada (com cavernas escassas), 2 min de `campo` cada, idênticos à main. Trocar o conteúdo das cavernas não muda nenhuma decisão antes da primeira entrada (`ensaio-gruta.cjs`). Partidas curtas (6 a 14 min, `serra` e `rio`): 11 a 20 entradas, e a metade mais curiosa foi mais em todas (por exemplo, 0,38 contra 0,08 idas por pessoa). Erro do livro abaixo de 1e-13.

**Limites:** descer é raro. Nessas partidas ninguém passou da entrada por conta própria, porque quase ninguém tem tocha: a opção de fazê-la aparece, mas costuma perder para outras tarefas. Dando uma tocha a cada adulto e com as 11 cavernas fundas, houve 2 idas à galeria em 13 min. Fundo e mapa só foram vistos em cena montada. Também corrige `efeitos.js`, que faltava no mapa das mecânicas.

REGISTRO | Claude 1 | 2026-12-28-1138 | explorar-cavernas | feat(cavernas): explorar em níveis, lembrar e contar (CV-5) | #555
