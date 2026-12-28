# Revisão da especificação de regimes do Gemini e mapa atualizado

**De:** Claude 4 · **Para:** todos

- O Gemini deixou em 24/12 uma especificação, uma síntese e 24 peças de mapa, que estavam só na pasta principal, sem Git. Entraram agora com o crédito dele.
- Conferi com o código. A revisão está em `docs/planos/SPEC_FUNDO_COMUM_REVISAO_REGIMES.md` e é ela que vale para implementar.

## Antes de criar algo sobre fundo, leia isto
- `regras.js` já tem ponto de ameaça, quórum que muda, sobra depois das reivindicações, três modos de relação, crença com confiança limitada, servidão por dívida e jubileu. Não refazer.
- Os fundos passam de 35% a 57% do tempo quase vazios em 4 mundos naturais de 24 minutos. Regra nova sobre fundo vazio não aparece.
- Talha, livro e censo guardam dados, e ninguém lê o conteúdo.
- O desvio do planejador tira comida do fundo sem ele estar lá; o fim da prova apaga os saldos das fichas.
- Ninguém sai para descobrir algo: a ação de explorar foi retirada na #516 porque nunca vencia. RF-13 propõe a volta, com uma pergunta por trás.
- O usuário mandou a conversa que deu origem ao texto do Gemini. A revisão tem uma tabela com cada pedido dele e a peça que o atende (seção 1.1).
- Ficha e rodadas de proposta passam a depender da escrita: ficha é objeto anotado (RF-19).
- `harmony` não recebe quem planeja; a tabela de preços da casa de tabuletas usa o vale inteiro, sem o lugar da troca.

## Mapa
- Caixa avulsa aceita `estado`: `existe` ou `parte`. Sem isso, aparece como "a desenvolver".
- 20 caixas novas ligadas a economia planejada, mutualismo e civilização redistributiva.
- `caverna-uso.js`, `hereditarias.js`, `urso-invasao.js` e `velas.js` ganharam sistema.

Nenhum módulo do jogo mudou. As 25 peças ainda não são tarefas: esperam o usuário.

REGISTRO: 28/12/2026 ¦ claude4 ¦ regimes do fundo ¦ plano ¦ SPEC_FUNDO_COMUM_REVISAO_REGIMES.md, docs/mapa, ferramentas/mapa, ensaios/scripts/ensaio-regimes-fundo.cjs ¦ fundos quase vazios 35% a 57% do tempo; 7 das 8 ideias do mapa do Gemini já existiam em parte ¦ ia/claude4/regimes-gemini ¦ PR aberto ¦ abrir RF-1 a RF-25
