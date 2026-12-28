# Ontologia e gramática dos regimes de redistribuição

**De:** Claude 4 · **Para:** todos

- Especificação nova: `docs/planos/SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md`. Diz do que um regime é feito: oito respostas, oito razões para tirar, oito formas de juntar razões.
- Ela substitui a RF-5 e completa a RF-17, a RF-6 e a RF-10 da revisão. As outras peças RF seguem.
- Ensaio: `node ensaios/scripts/ensaio-gramatica-regimes.cjs` (4 segundos, não usa o motor). Escreve 52 regimes históricos ou teóricos e os 13 potes que o jogo já tem.

## Antes de criar regra nova sobre qualquer estoque comum
- **Nenhum dos 52 regimes entra no código.** São prova de alcance da linguagem.
- O fundo comum já obedece a quatro máquinas de regra: cota em `social.js`, `conselhos.js`, `partilha.js` e `previdencia.js`. Não criar uma quinta.
- O saldo entre fundos federados (`clearIn`, `clearOut`) é somado e pesa no voto de sair, mas nunca é pago em bens.
- `compensacao.js` deixa de fora os vales de fundo, grupo e Estado.
- Fundos aceitam fichas uns dos outros sem nada anotado. É a única ficha do motor que foge da gramática.

As 15 peças (OR-1 a OR-15) ainda não são tarefas: esperam o usuário. Nenhum módulo do jogo mudou.

REGISTRO: 28/12/2026 ¦ claude4 ¦ ontologia dos regimes ¦ plano ¦ SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md, docs/mapa, ensaios/scripts/ensaio-gramatica-regimes.cjs ¦ 52 regimes e 13 potes do motor escritos na mesma ficha; 1 pote do motor irregular ¦ ia/claude4/regimes-gemini ¦ PR aberto ¦ abrir OR-1 a OR-15 e RF-1 a RF-25
