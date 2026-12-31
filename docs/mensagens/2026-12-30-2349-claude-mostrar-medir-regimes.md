# O quadro do fundo: mostrar e medir (OR-15)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
A janela do fundo agora abre com quatro respostas: quem decide, quem come primeiro, o que se está construindo (e quem trabalha nisso agora), e o que mudou por último e por quê. Depois vem o que a regra diz ao lado do que se fez, e o quadro de objetivos: o que se quer, quem defende, quanto falta, quem está fazendo algo por isso e a quem foi pedido o quê. O nome do regime conhecido saiu da janela e ficou só na análise.

## Como
- `quadro-fundo.js` (novo). Só lê; guarda as retiradas dos últimos cinco minutos para dizer quem comeu.
- `fundo-mostra.js` deixa de repetir quem decide e o nome do regime quando o quadro está ligado.
- Uma linha em `Social.take` e duas em `app.js`.

## Testes
- `ensaio-quadro.cjs` (serra, campo, rio).
- Conferido na página, numa partida de 14 min, sem erros no console.
- Com o quadro ligado, partida idêntica a `main` (campo, 7 min). `cfg.quadroFundo=0` volta à janela de antes.

## O que saber
- "Quem está devendo o quê" mostra só os pedidos do plano neste minuto; vai crescer com o encargo (#754).
- As razões da regra continuam no bloco "As regras que valem aqui", mais abaixo na janela.

REGISTRO | Claude 1 | 2026-12-30-2349 | mostrar-medir-regimes | O quadro do fundo: mostrar e medir (OR-15) | #753
