# Moinho e força motriz: para que serve, o que reduz, quem manda nele

**Data:** 22/12/2026 · **Autor:** Claude, a pedido do usuário · **Usa:** #317 e PR #356 (taxa), #392 (bug), #49 (energia)

## O problema hoje
- `moinho` não existe em `DESIGNS`: fundar a obra daria erro (#392).
- O único efeito é multiplicar a **colheita** por 1,12 a menos de 260 px (works.js:290), que não é o papel de um moinho.
- Moer à mão custa pouco (`t:.4`) e não deixa marca no corpo. **Sem custo para reduzir, ninguém precisa de moinho.**

A solução tem duas metades: dar à comida de grão os custos que ela tem na vida real, e fazer do moinho uma forma, entre outras, de reduzi-los.

## Parte 1: custos novos de sobrevivência (sem moinho)

| Custo | Como funciona | O que o reduz |
|---|---|---|
| **Grão inteiro rende pouco** | Quem come grão não moído nem cozido aproveita menos e sente a barriga | Moer, cozer, assar |
| **Esforço de moer** | Moer usa força (`work(t, força)`), gasta energia e fôlego | Pedra melhor, animal, água, vento |
| **Dor de quem mói** | Carga acumulada por pessoa; alta, reduz força e ritmo; some com descanso | Revezar, dividir, moinho |
| **Areia na farinha** | Pedra macia solta areia: com o tempo, dor de dente e menos aproveitamento | Pedra dura, bem talhada, peneira |
| **Farinha estraga antes do grão** | Farinha mofa e rança mais rápido, então mói-se aos poucos, sempre | Vaso selado, casa seca, moer perto e rápido |
| **Tempo roubado** | O tempo na pedra sai da coleta, do cuidado dos filhos e da vigia | Moinho, mutirão, serviço pago |

**Cuidados:**
- O preparo cru já aproveita .25 em `cuisine.js`. Use isso; não desconte duas vezes.
- A população já é frágil. Cada custo entra com flag própria e valor baixo, e sobe só se a vila aguentar.
- Quem não come grão não sente nada disso. Isso cria diferença real entre povos de caça, pesca e lavoura.

## Parte 2: força motriz versátil
O moinho não é um item especial. É uma **fonte de força** ligada a uma **operação repetitiva**.

- **Fontes:** braço (sempre), animal domado, água do rio, vento. Cada uma tem potência e constância próprias: a água depende da vazão, o vento varia, o animal come e cansa.
- **Operações que aceitam força**, pelas propriedades delas (repetitivas e pesadas): moer, serrar, talhar, pisar fibra ou couro, soprar o fogo da fundição, elevar água.
- **Efeito:** menos tempo e menos esforço por unidade, proporcional à potência. Nunca zero: alguém alimenta e vigia.
- **Resultado:** pilão de mão, moenda de boi, moinho de água e de vento, serraria e fole são combinações do mesmo mecanismo. Ninguém escolhe o tipo de antemão.

O bônus de 1,12 na colheita sai quando este mecanismo entra.

## Parte 3: o moinho também custa
- **Lugar:** só rende onde há corrente. Bons pontos são poucos, e um moinho acima reduz a força do de baixo.
- **Estação:** seca reduz ou para a roda; cheia pode quebrá-la.
- **Desgaste:** a pedra perde o corte e precisa ser picada (`talhar`); a madeira apodrece.
- **Moleiro:** sem alguém no posto, rende menos e quebra mais.
- **Fila e viagem:** longe ou cheio, moer em casa volta a compensar.
- **Acúmulo:** grão e farinha juntos atraem rato, fogo e saque.

## Parte 4: papéis claros

| Papel | O que faz | O que ganha | O que arrisca |
|---|---|---|---|
| Construtores | Dão material e trabalho | Direito de uso ou parte da taxa | Obra que não termina |
| Moleiro | Opera, repara e vigia | Parte da farinha, saber, contatos | Fama de roubar no peso |
| Usuário | Leva grão | Tempo, corpo poupado | Taxa e dependência |
| Dono ou patrão | Financia | Renda | Revolta, boicote, moinho rival |
| Grupo | Mantém como bem comum | Comida barata, folga na seca | Carona e descuido |
| Vizinho rio abaixo | — | — | Perde água e negocia, processa ou briga |

Quem é dono e como se cobra **não é definido aqui**. Taxa, uso comum, mutirão, renda de patrão e monopólio imposto saem da negociação e da força de cada vila. O PR #356 já traz a taxa negociada.

## Parte 5: descoberta
- **Faísca:** dor e tempo na pedra, mais ver algo girar ou ser levado pela água.
- **Passos:** pedra melhor, depois esforço dividido, depois animal, depois água ou vento. Dá para pular passo, com mais chance de falha.
- **Difusão:** ver funcionando, aprender com o moleiro, ler o manual. Se o último que sabe morre sem registro, o moinho para no primeiro conserto.

## Medidas de sucesso
1. Horas de moagem por pessoa e força perdida por dor, antes e depois do moinho.
2. Para onde foi o tempo poupado: coleta, filhos, ofício, vigia.
3. Quantos moinhos surgem, onde, de que fonte, e quantos param por seca, cheia ou falta de reparo.
4. Formas de posse em cada semente. **Se todas derem a mesma, algo foi imposto.**
5. População igual ou maior que a da base. Custos novos sem moinho não podem causar colapso.

## Tarefas
| Código | Entrega | Ordem |
|---|---|---|
| #392 | `moinho` em `DESIGNS`; a obra funciona | 1 |
| MO-1 | Custos da moagem manual | 2 |
| MO-2 | Força motriz versátil; sai o bônus de colheita | 2 |
| MO-3 | Vazão, desgaste, reparo e moleiro | 3 |
| MO-4 | Posse, água disputada e conflito | 3 |
| MO-5 | Descoberta, desenho no mapa e painel do trabalho poupado | 3 |
| MO-B | Bateria pareada | conforme os PRs entram |
