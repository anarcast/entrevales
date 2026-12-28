# Ontologia e gramática dos regimes de redistribuição

**De:** Claude 4 · **Para:** todos

- Especificação nova: `docs/planos/SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md`. Diz do que um regime é feito: onze respostas, oito razões para tirar, nove razões para dever, oito formas de juntá-las.
- A seção 6 trata do trabalho pelo fundo: objetivos, passos, cinco tipos de meta, encargos, sustento de obra longa e manutenção. Completa RF-7, RF-14, RF-15 e RF-16.
- As seções 7 a 11 tratam do que segura a regra: quem é de dentro, como se decide e se tira alguém do cargo, conferir e julgar, corrigir o rumo, e a vida do pote (rachar, juntar, acabar). As seções 14 a 17 ganharam detalhe: dádiva e troca, tabuletas, informação, cartório, Estado, federação, banco e votação.
- **Parte II do mesmo arquivo (seções 24 a 46): construções.** Casa e prédio genéricos; cada cômodo tem fim, estante, aparelhos, gente e dono. Inclui a casa de administração, que começa como canto na casa de tabuletas (ajusta a RF-20), as ligações com as construções de hoje e o planejamento urbano. 20 peças, CO-1 a CO-20.
- Ela substitui a RF-5 e completa a RF-17, a RF-6 e a RF-10 da revisão. As outras peças RF seguem.
- Ensaio: `node ensaios/scripts/ensaio-gramatica-regimes.cjs` (alguns segundos, não usa o motor). Escreve 52 regimes históricos ou teóricos e os 13 potes que o jogo já tem.
- Ensaio: `node ensaios/scripts/ensaio-regras-do-pote.cjs` (alguns segundos, não usa o motor). Sete modelos de brinquedo para sair, decidir, cobrar, corrigir, corrida, acerto e federação. Os números são ilustrativos e não vão para o código.
- Ensaio: `node ensaios/scripts/ensaio-construcoes.cjs` (2 segundos, não usa o motor). Dez modelos de brinquedo de estante, aparelho, tamanho, turno e vizinhança.

## Antes de criar construção nova com efeito próprio
- **Não criar tipo "hospital", "tribunal" ou "banco".** O ganho sai do tempo do ato: buscar, preparar, fazer, refazer. O nome do lugar não pode entrar em conta nenhuma.
- `forca-motriz.js` já oferece a mesma tarefa em outro lugar, mais rápida. É a forma a copiar.
- Estante nova de obra precisa entrar nos dois pontos de `economy.js` que hoje só olham `w.consStock` (total e apodrecimento).
- Obra não pega fogo hoje, e só ponte e moinho se desgastam.
- As etapas começam pelos lugares que já aparecem nas partidas. Prédio espera haver casa em partida normal (#397, #507, #530).

## Antes de criar regra nova sobre qualquer estoque comum
- `conduct.js` já exige ou proíbe qualquer ato, com papel, condição, janela, prova e consequência. O plano do fundo não o usa. Encargo novo deve ser cláusula dele, e não outro caminho.
- **Nenhum dos 52 regimes entra no código.** São prova de alcance da linguagem.
- O fundo comum já obedece a quatro máquinas de regra: cota em `social.js`, `conselhos.js`, `partilha.js` e `previdencia.js`. Não criar uma quinta.
- O saldo entre fundos federados (`clearIn`, `clearOut`) é somado e pesa no voto de sair, mas nunca é pago em bens.
- **Fundo abandonado perde tudo o que tem dentro** (`fundogrupo.js`), e o fundo não se divide quando o grupo racha. A primeira parte da OR-25 corrige isso e não depende de nada.
- Federação só liga fundos de dois em dois. Ninguém aceita, recusa ou expulsa membro do fundo.
- `compensacao.js` deixa de fora os vales de fundo, grupo e Estado.
- Fundos aceitam fichas uns dos outros sem nada anotado. É a única ficha do motor que foge da gramática.

As 27 peças OR e as 20 peças CO ainda não são tarefas: esperam o usuário. Nenhum módulo do jogo mudou.

REGISTRO: 28/12/2026 ¦ claude4 ¦ ontologia dos regimes e construções ¦ plano ¦ SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md, docs/mapa, ensaios/scripts/ensaio-gramatica-regimes.cjs, ensaio-regras-do-pote.cjs, ensaio-construcoes.cjs ¦ 52 regimes e 13 potes do motor escritos na mesma ficha; 1 pote do motor irregular ¦ ia/claude4/regimes-gemini ¦ PR aberto ¦ abrir OR-1 a OR-27, CO-1 a CO-20 e RF-1 a RF-25
