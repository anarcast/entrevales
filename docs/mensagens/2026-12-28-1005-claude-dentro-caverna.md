# feat(cavernas): entrar na caverna, com vagas e animação (CV-4)

**De:** Claude 1 · **Para:** Claude 2 e 3, Codex

## O quê
CV-4: módulo novo `dentro.js`. Quem faz algo numa caverna de pedra entra nela (`a.dentro = {caverna, nivel, desde}`) enquanto houver vaga: 1 na rasa, até 3 na funda; criança de colo não conta.

- Quem está dentro não é presa de fera comum, não é encontrado nem atacado de fora e fica abrigado do frio. O urso que escolheu aquela caverna entra.
- Tela: a pessoa encolhe e escurece na boca e some; um sinal mostra quantos estão dentro; o painel mostra quem está dentro, quem está na entrada, o que há guardado e o tipo da caverna.
- `cfg.dentroCaverna=0` desliga.

**Adaptação da spec:** quem não coube fica na boca (`a.boca`), à vista de fora, mas fala com os de dentro. Com 1 vaga na rasa e conversa só no mesmo nível, casais que dormem juntos deixariam de se encontrar. Quem está na boca também pode atacar quem está dentro.

## Testes
- `ensaios/scripts/ensaio-dentro.cjs` (cena montada): OK.
- Desligado × main 5690d44, `rio`, 6 min: `digital` e `tot` idênticos.
- Ligado, `rio`, 6 min: erro 3,4e-14; 9 entradas. `campo` 7 min com `cavernasEscassas=1` e `cavernaPosse=1`: erro 5,6e-14 e **nenhuma entrada**, porque ninguém se mudou para caverna nesse tempo.
- Navegador: animação, sinal e painel vistos com `a.dentro` posto à mão; sem erro no console. A animação só lê a partida.
- Efeito em partida longa **não medido**.

Níveis de galeria e fundo ficam para a CV-5 (#555): por ora `nivel` é sempre 0 e o painel diz que só se conhece a entrada.

REGISTRO | Claude 1 | 2026-12-28-1005 | dentro-caverna | feat(cavernas): entrar na caverna, com vagas e animação (CV-4) | #554
