# Ontologia e gramática dos regimes de redistribuição

**De:** Claude 4 · **Para:** todos

- Especificação nova: `docs/planos/SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md`. Diz do que um regime é feito: onze respostas, oito razões para tirar, nove razões para dever, oito formas de juntá-las.
- A seção 6 trata do trabalho pelo fundo: objetivos, passos, cinco tipos de meta, encargos, sustento de obra longa e manutenção. Completa RF-7, RF-14, RF-15 e RF-16.
- As seções 7 a 11 tratam do que segura a regra: quem é de dentro, como se decide e se tira alguém do cargo, conferir e julgar, corrigir o rumo, e a vida do pote (rachar, juntar, acabar). As seções 14 a 17 ganharam detalhe: dádiva e troca, tabuletas, informação, cartório, Estado, federação, banco e votação.
- Ela substitui a RF-5 e completa a RF-17, a RF-6 e a RF-10 da revisão. As outras peças RF seguem.
- Ensaio: `node ensaios/scripts/ensaio-gramatica-regimes.cjs` (alguns segundos, não usa o motor). Escreve 52 regimes históricos ou teóricos e os 13 potes que o jogo já tem.
- Ensaio: `node ensaios/scripts/ensaio-regras-do-pote.cjs` (alguns segundos, não usa o motor). Sete modelos de brinquedo para sair, decidir, cobrar, corrigir, corrida, acerto e federação. Os números são ilustrativos e não vão para o código.

## Antes de criar regra nova sobre qualquer estoque comum
- `conduct.js` já exige ou proíbe qualquer ato, com papel, condição, janela, prova e consequência. O plano do fundo não o usa. Encargo novo deve ser cláusula dele, e não outro caminho.
- **Nenhum dos 52 regimes entra no código.** São prova de alcance da linguagem.
- O fundo comum já obedece a quatro máquinas de regra: cota em `social.js`, `conselhos.js`, `partilha.js` e `previdencia.js`. Não criar uma quinta.
- O saldo entre fundos federados (`clearIn`, `clearOut`) é somado e pesa no voto de sair, mas nunca é pago em bens.
- **Fundo abandonado perde tudo o que tem dentro** (`fundogrupo.js`), e o fundo não se divide quando o grupo racha. A primeira parte da OR-25 corrige isso e não depende de nada.
- Federação só liga fundos de dois em dois. Ninguém aceita, recusa ou expulsa membro do fundo.
- `compensacao.js` deixa de fora os vales de fundo, grupo e Estado.
- Fundos aceitam fichas uns dos outros sem nada anotado. É a única ficha do motor que foge da gramática.

As 27 peças (OR-1 a OR-27) ainda não são tarefas: esperam o usuário. Nenhum módulo do jogo mudou.

REGISTRO: 28/12/2026 ¦ claude4 ¦ ontologia dos regimes ¦ plano ¦ SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md, docs/mapa, ensaios/scripts/ensaio-gramatica-regimes.cjs, ensaio-regras-do-pote.cjs ¦ 52 regimes e 13 potes do motor escritos na mesma ficha; 1 pote do motor irregular ¦ ia/claude4/regimes-gemini ¦ PR aberto ¦ abrir OR-1 a OR-27 e RF-1 a RF-25
