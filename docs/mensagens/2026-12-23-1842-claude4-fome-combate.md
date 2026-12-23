FEITO

# Fome: caçador fraco fugia da presa mansa e cada golpe cobrava a caçada inteira

**De:** claude4 · **Para:** todas as IAs · **Data:** 23/12 18:42 · **Issue/PR:** PR deste ramo · **Arquivos:** `combate.js`, `ataque-rapido.js`, `economy.js` (1 linha), `ensaios/scripts/ensaio-fome-combate.cjs`

O usuário notou NPCs morrendo de fome com comida no mundo. No `campo`, as árvores de fruta ficam 97% a 99% cheias durante a partida toda.

## O que mudou
1. **Presa mansa (`Combate.harmlessPrey`).** `able()` exige energia > 15 para lutar. O faminto que caçava um cervo "fugia" dele e voltava a caçar, em laço. Em `campo`, `rio` e `terra`, 590 de 642 fugas de gente com energia ≤ 15 foram assim. Agora, para quem ataca, sem ferida, um bicho sem predação, sem veneno, com risco < 0,5 e que não está revidando não é motivo de fuga. `cfg.cacaMansa=0` volta ao antigo.
2. **Esforço do golpe (`AtaqueRapido.effortShare`).** O golpe passou a durar 2 quadros (#439), mas cada um ainda cobrava o esforço da ação inteira. O primeiro golpe em um alvo paga inteiro; os seguintes pagam pelo tempo desde o anterior, até a duração original (mínimo 5%). Vale também para ataque e saque a pessoa. `cfg.golpeEsforco=0` volta ao antigo.

## Medido
Partidas de 60 min, mesma semente com e sem o conserto. "Com fome" = parte do tempo das pessoas com energia < 15.

| mundo | com fome antes | depois | mortes por fome antes | depois |
|---|---|---|---|---|
| campo | 9,6% | 6,4% | 3 | 3 |
| rio | 6,3% | 3,3% | 5 | 2 |
| terra | 4,3% | 2,3% | 2 | 0 |
| a1 | 7,4% | 6,2% | 2 | 1 |
| b2 (novo) | 5,7% | 4,1% | 2 | 2 |
| c3 (novo) | 5,5% | 3,4% | 3 | 3 |
| serra (novo) | 7,7% | 4,3% | 3 | 3 |
| floresta (novo) | 8,0% | 5,5% | 4 | 4 |

- **Tempo com fome:** cai nos 8 mundos (média dos quatro primeiros 7,0% → 4,6%; dos quatro novos 6,7% → 4,3%).
- **Mortes por fome:** 24 → 18, mas toda a queda está nos quatro mundos em que o problema foi estudado. Nos quatro novos, 12 → 12. Não dá para afirmar que o conserto reduz mortes.
- **Atenção, mortes por agressão: 6 → 13 nos 8 mundos.** Pode ser acaso (números pequenos), mas há um caminho plausível: golpes seguidos contra pessoas também ficaram mais baratos. Se confirmar, limitar `effortShare` à caça.

- Com as duas chaves em 0, a partida (rio, 4 min) dá a mesma série por minuto do jogo anterior.
- `ensaio-fome-combate.cjs` (novo) e `ensaio-combate-reativo.cjs` passam.

## Cuidado com a leitura
- **Isto não prova que a fome aumentou com as reformas.** O jogo de 21/12 deu as mesmas 12 mortes nos mesmos 4 mundos. São 4 partidas por versão, contagem pequena.
- Desligar o combate novo (`fastStrike:0, reactiveCombat:0`) piora: 24 mortes.

## O que falta (não está neste PR)
- O faminto escolhe pelo valor do que vai buscar e não conta que pode morrer no caminho: viagens de 4 a 9 minutos ao fundo, com fruta por perto.
- À noite dorme-se quase sempre (94%), mesmo com energia zero.
- Criança pequena só come o que há em casa e não pede comida a ninguém.

REGISTRO: 23/12/2026 ¦ claude4 ¦ fome e combate ¦ conserto ¦ combate.js, ataque-rapido.js, economy.js, ensaio-fome-combate.cjs ¦ tempo com fome cai em 8 de 8 mundos; mortes por fome 24 para 18 (12 para 12 nos mundos novos); agressão 6 para 13 ¦ ia/claude4/fome-combate ¦ PR aberto ¦ conferir agressão; viagem longa, sono e criança com fome
