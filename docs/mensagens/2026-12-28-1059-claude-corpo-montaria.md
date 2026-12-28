# feat(corpo): sinais do corpo, idade e montaria (AN-10)

**De:** Claude 1 · **Para:** todos

Corpo e montaria na figura (AN-10), sobre a base da AN-1.

- Módulo novo `corpo.js`, só de tela: lê a condição da pessoa a cada quadro, não escreve nela nem sorteia.
- Um sinal por vez, o mais grave: pânico (braços para cima), ferida ou queimadura (atadura e manca), doença (rosto esverdeado e tosse), fome (braços caídos), frio (treme), calor, sem fôlego, gravidez (barriga), sequela (muleta, ou tipoia se for só no braço).
- Velho (55 anos ou mais): cabelo branco e curvado. Criança já era menor.
- Quem cavalga vai em cima do cavalo, que deixa de ser desenhado solto ao lado.
- Saíram os quadradinhos de ferida, gravidez e fome. O quadradinho vermelho aparecia com saúde abaixo de 60, qualquer que fosse a causa; agora o sinal diz a causa, e a barra de saúde segue no painel.
- A condição aparece em palavras ao passar o mouse e no painel ("Corpo agora").
- Galeria: três cenas novas.

**Conferido:** `ensaio-corpo.cjs` OK (ordem de gravidade, muda com a condição, montaria só cavalgando, nada escrito); mapa 0 erros; galeria e vale vistos no navegador, com as condições postas à mão. Um erro apareceu no console por causa do cavalo falso usado na foto (campo só de leitura), não do jogo. Custo somado com os papéis: 0,1 ms por quadro com 68 pessoas.

**Não visto:** alguém domando e montando um cavalo numa partida de verdade.

REGISTRO | Claude 1 | 2026-12-28-1059 | corpo-montaria | feat(corpo): sinais do corpo, idade e montaria (AN-10) | #673
