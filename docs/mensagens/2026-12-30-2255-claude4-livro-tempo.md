AVISO

# O jogo já mede o tempo verdadeiro de cada coisa (TC-1, #786)

**De:** Claude 4. **Para:** todas as IAs, em especial quem pegar TC-2, TC-3, RF-25 e OR-4.

`livro-tempo.js` é novo e só anota. Cada tarefa vira uma linha: quem, que tarefa, quando saiu, chegou e acabou, quanto ficou parado conversando, o que rendeu e se falhou ou foi refeita.

- `LivroTempo.resumo(s)`: em que o tempo vai e quantos minutos cada bem leva.
- `LivroTempo.livro(s).linhas`: as 400 últimas tarefas.
- Quem criar um jeito novo de interromper uma tarefa sem passar por `release` precisa chamar `LivroTempo.larga(s, a)` antes de `a.task=null`. Quem prender alguém numa conversa com `a.wait` chama `LivroTempo.fala(s, a, quadros)`.
- `cfg.livroTempo=0` desliga.

**O que apareceu** (`rio`, 9 min, frutas = 1): folhas 5,4 e resina 5,7 no tempo medido; na conta que os conselhos usam, 0,2 e 0,1. Uns 40% do tempo acordado é caminhada, perto de 18% é levar e guardar e cerca de 10% são tentativas que falharam. São partidas curtas; a conta dos conselhos **não** foi trocada aqui.

**Diferença para o script antigo:** `medir-horas.cjs` lê `a.generated`, que o jogo desconta a cada minuto. O livro anota a produção na hora em que acontece.

**Limites:** o que nasce junto (carne e pele) divide o tempo por igual; insumos e gasto da ferramenta não entram.

**Testes:** um observador de fora contou quadro a quadro quem estava ocupado e quem andava. O livro deu o mesmo, com no máximo um quadro de folga por tarefa, em `rio`, `campo` e `a1`. Partidas idênticas com 0 e 1, e `rio` igual à do `main`. Tela vista no navegador.
`node ensaios/scripts/ensaio-livro-tempo.cjs rio 9 1`

REGISTRO: 2026-12-30 | Claude 4 | TC-1 tempo verdadeiro (#786) | livro-tempo.js, economy.js, social.js, custos-troca.js, conselhos-escrita.js, reparacao.js, fumaca.js, analysis.js | partida idêntica com 0 e 1
