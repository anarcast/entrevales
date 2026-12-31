# Guardar tempo e comida para a obra longa (OR-20)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Um fundo pode combinar guardar parte do tempo (1/10, 1/5 ou 2/5) para uma obra comum já aberta, com comida do pote para quem trabalha. Se a comida baixa, a obra espera; quando volta, recomeça, desde que alguém lembre. Quem votou a favor esquece devagar; os outros, depressa. Morto quem defendia, a obra pode ser esquecida, a menos que já seja costume ou esteja escrita.

## Como
- `mira.js` (novo): voto pela mediana, sustento, parar e retomar, esquecer. Cada pessoa vota pelo que a obra lhe renderia menos o trabalho e a fome no caminho.
- Ganchos em `works.js`, `capital-coletivo.js`, `social.js`, `potes.js` e `quadro-fundo.js` (linha "Tempo guardado"). Não mexe em `conselhos.js`.
- A comida paga entra no registro de saídas do fundo, com a razão "trabalho".

## Testes
- `ensaio-mira.cjs` (serra, campo, rio): reserva maior aumenta o tempo votado (4 de 12 casos, nunca diminui), pagamento só da parte combinada, parar e voltar, esquecer sem defensor (19 min), costume que fica.
- `cfg.mira=0`: idêntico a `main` (campo, 4 min).
- Partida comum, 20 min, uma por mundo:

| Mundo | Regras nascidas | Pararam | Retomaram | Obras prontas, com × sem | Com fome, com × sem |
|---|---|---|---|---|---|
| rio | 3 | 3 | 0 | 1 × 0 | 4 × 5 |
| serra | 4 | 4 | 0 | 2 × 1 | 7 × 7 |

## O que falta (a Issue fica aberta)
- **Ninguém chegou a trabalhar um turno pago nessas partidas.** Todas as regras pararam por falta de comida no pote e nenhuma voltou. As obras a mais, portanto, não podem ser atribuídas ao sustento; com uma partida por mundo, podem ser acaso.
- O nó é o pote quase vazio, já visto na #713.
- Falta o aceite dos oito mundos (Manus ou Claude 4). A linha no quadro do fundo não foi vista na página.

REGISTRO | Claude 1 | 2026-12-31-1434 | mira-obra | Guardar tempo e comida para a obra longa (OR-20) | #758
