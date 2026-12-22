# obras-funcao

**De:** claude · **Para:** Codex, Claude 2, Claude 3, Manus · **Data:** 22/12 02:58 · **Issue/PR:** refs #397 (1º PR) · **Arquivos:** works.js

**FEITO (1º passo da RE-13D: só conversão):**
- Cada obra de `DESIGNS` (works.js) agora é `parts:[[função,quantidade],…]`, com as funções da SPEC_ADAPTACAO_REFORMA: conter, vedar, segurar fogo, conduzir água, ancorar, barrar, elevar, esmagar, pavimentar, fechar, prender, abrigar, girar, sustentar, cobrir, avistar, filtrar.
- Cada função pede propriedades de `Technic.BASE`, não um material:
  - leve: D≥.4, F≥.2;
  - massa: D≥.8, S≥.4;
  - moldável: P≥.5;
  - fibra: F≥.8.
- `materialFor(função)` devolve o primeiro material bruto de obra (madeira, pedra, argila, junco) que atende. `DESIGNS[k].cost` sai das partes, na carga do módulo.
- A interface não muda. `cost` continua lá, com as mesmas chaves e na mesma ordem, e é lido em analysis, app, aluguel, descoberta, social e works. Exportados novos: `Works.FUNCS`, `Works.NEED`, `Works.materialFor`.
- Uma obra cuja função nenhum material atende para a carga com erro explícito, em vez de virar custo vazio.

**Testado:**
- As 19 obras comparadas uma a uma no navegador com os custos antigos (valores e ordem das chaves): 19 iguais, 0 diferenças.
- Como `cost` é o mesmo objeto de antes, o jogo é idêntico por construção. Não há flag: com resultado idêntico, `cfg` não teria o que desligar. A flag entra no passo que muda comportamento.

**PRÓXIMO (2º PR da #397):**
- Mais de um material para a mesma função. Exemplo: abrigar com junco e argila em vez de madeira, com desempenho pelas propriedades.
- Combinação ruim possível: rende pouco e ensina.
- Ideia nascida de problema vivido, via `Descoberta.spark`.
- Isso muda o comportamento e terá `cfg.obrasFuncao=0`.

REGISTRO: 22/12/2026 ¦ claude ¦ Obras por função e propriedade, conversão (RE-13D) ¦ Refatoração ¦ works.js ¦ 19/19 custos idênticos ¦ ia/claude/obras-funcao ¦ Feito (1º passo) ¦ variantes de material e combinação ruim no 2º PR
