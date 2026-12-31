# Encargo: um formato só (OR-16)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Pedido de trabalho deixa de ser ordem cumprida sem pensar. Quem recebe compara o que o pedido vale para ela com o que mais precisa agora: aceita, faz só depois de garantir a comida de casa, recusa, ou esquece se passa tempo demais longe do fundo e de quem pediu. A janela da pessoa mostra o que lhe pedem, quem pediu, para quê e o que ela respondeu.

## Como
- `encargo.js` (novo). O encargo é uma cláusula de `conduct.js` com quatro partes novas: quanto falta, para qual objetivo, depois de qual passo, vivendo de quê.
- `a.planOrder` e `a.productionRequest` passam a ser encargos, venham do plano, da assembleia, dos vizinhos, do encarregado ou do patrão. Regras e pactos aparecem na mesma lista, sem mudar como pesam.
- Não há ação nova: a resposta liga ou desliga o peso que o pedido já tinha em `estratos.js`.
- Duas chaves: `encargo` (formato) e `encargoResposta` (aceitar é decisão).

## Testes (`ensaio-encargo.cjs`)
- Com o plano escrito como encargo e obediência como antes (`encargoResposta=0`), partida idêntica a `main` (rio, 7 min).
- Cenas para aceitar, negociar, recusar, esquecer e lembrar.
- Partidas naturais: em rio (15 min) as quatro respostas aconteceram; em serra, campo e b2 não houve recusa. Estoque conservado (~1e-13).

## O que saber
- "Depois de qual passo" fica vazio até a #756, e "vivendo de quê" é sempre a própria casa até a #758.
- Mandar outro no lugar e fazer mal feito não entraram. Turnos, dispensas e cobrança são da #755.
- Agora há menos obediência que antes; não medi o efeito na fome dos grupos. Isso pede bateria.

REGISTRO | Claude 1 | 2026-12-30-2359 | encargo-formato | Encargo: um formato só (OR-16) | #754
