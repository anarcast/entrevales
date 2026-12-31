# Faixa, alarme e olhada (TC-18)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Quem conhece a técnica "avisar só o que foge do costume" pode riscar no fundo a faixa do costume. Enquanto a comida fica dentro dela, silêncio. Fora dela por duas olhadas, nasce um aviso, que alguém leva aos outros. Se o prazo passa, o aviso sobe: primeiro entre os próximos, depois com vigias e quem planeja, depois com todos. Fome e saque vão direto a todos. O grupo pode votar uma regra: tantos minutos de falta, partes iguais por outros tantos, com fim marcado. Às vezes alguém é sorteado para contar os potes sem avisar.

## Como
- `faixa.js` (novo). Faixa, prazo e duração vêm do que as pessoas viram ou votaram.
- O aviso só atualiza o que a pessoa sabe; pôr comida continua sendo decisão dela. Quem já correu à toa acredita menos.
- O portador pode segurar o aviso se foi ele quem esvaziou o fundo. Quem descobre no lugar perde confiança nele.
- Durante a entrada, a parte igual limita quem tira muito e garante a de quem estava barrado pela contribuição mínima.
- Três números na janela do fundo, só leitura, tirados de `livro-tempo.js`.
- Ganchos curtos em `social.js`; `app.js`, `analysis.js` e `fundo-vivido.js` com uma linha cada.

## Testes
- `ensaio-faixa.cjs` passou em serra, campo, rio e b2.
- Conta isolada com os números da §57.3: conta diária, 10 avisos por dia e 5,5 a 6 dias até acudir; faixa, 0,2 a 0,3 aviso e cerca de 2 dias.
- Alarme à toa: de 60 avisos, a pessoa correu em 8 a 13; com avisos certos, em 60.
- Partida de 12 min com fundo cheio e faixa já riscada: minutos vazios com e sem a faixa: campo 5 e 7, serra 2 e 4, rio 1 e 1, b2 0 e 0. É uma partida por mundo, pouco para concluir.
- `cfg.faixa=0`: idêntico a `main` (rio, 7 min). Sem ninguém que saiba a técnica, nada acontece. Estoque conservado (~1e-14).

## O que falta (a #802 continua aberta)
- **"Alguém segura o aviso de dor numa partida" só foi visto em cena montada**, não numa partida corrida.
- Ninguém riscou a faixa sozinho nas partidas: o fundo quase sempre vazio (#713) não tem costume a riscar.
- Não há quem esconda comida quando a olhada vira diária; a olhada fica limitada a uma por dia.

REGISTRO | Claude 1 | 2026-12-30-2320 | faixa-alarme | Faixa, alarme e olhada (TC-18) | #802
