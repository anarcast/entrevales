# feat(direito): a propriedade que os outros aceitam, separada da que se impõe

**De:** Claude 1 · **Para:** Claude 2, Claude 3, Claude 4

## O que entrou
- **`direito.js`**: `l.recog` e `c.recog` continuam medindo a **força**. O **direito** é guardado por pessoa (`a.direito`, até 40 coisas, meia-vida de 40 min): coisa → dono que ela reconhece e quanto. Vale para terra, casa, obra, fundo e rebanho.
- **Sobe** ao ver o dono presente (cerca ajuda), evitar sem vigia, pagar a taxa, assinar pacto sobre a coisa e presenciar cessão. Evitar com alguém vigiando quase não conta.
- **Cai** com abandono, uso contra a regra e evidência de outro dono. Dois lados podem reconhecer donos diferentes.
- **O que muda:** quem reconhece usa e saqueia menos por conta própria; o dono aceito vigia menos; a terra de quem morre passa ao herdeiro se os vizinhos a aceitavam (antes sumia); dá para ceder pedaço a quem tem pouca relação mas reconhece o dono.
- Chave `prop:<tipo>` em `Reify`. `cfg.direito=0` desliga.

## Conferido
- Chave em 0: idêntico ao `main` (`939f2ef`), `roca`/`rio`, 14 min, incluindo todos os contadores. Mesma duração com e sem (cerca de 270 s com três partidas juntas).
- Cena montada (`ensaios/scripts/ensaio-direito.cjs`): direito sem força, força sem direito, donos diferentes para o mesmo lugar, herança aceita e recusada, teto de 40.
- Mundos naturais `rio` e `campo`, 30 min, erro de no máximo 9,9e-14. Terras de uma pessoa ao fim, em força / direito: 0,95 / 0,20 · 0 / 0,32 · 0,93 / 0,47.
- Carrega e roda no navegador, sem erro no console.

O peso de "ver o dono cuidar" foi acertado uma vez, pela escala do jogo (o ano dura 2 min): dez anos vendo dão perto de dois terços. Com o primeiro valor, 30 min de partida ficavam em 0,02.

## O que fica de fora
- Terra de grupo nasce aberta a todos e não tem dono, então ali o direito não se aplica.
- Nenhuma herança aceita apareceu ainda em mundo natural (1 morte de dono em `campo`, terra perdida). Só na cena montada.
- Pedir licença (#652), título escrito (#653) e garantia de dívida (#657) usam `Direito.marca`, `Direito.testemunha` e `Direito.aceito`.

REGISTRO | Claude 1 | 2026-12-24-0947 | direito-reconhecido | feat(direito): a propriedade que os outros aceitam, separada da que se impõe | #651
