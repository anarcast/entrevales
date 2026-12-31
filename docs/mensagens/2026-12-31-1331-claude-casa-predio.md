# Casa e prédio com cômodos e andares (CO-6)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Quem já sabe fazer parede e sente aperto pode desenhar a própria casa: quantos cômodos, quantos andares e quanta pedra na base. Onde sobra chão sai térrea; onde só resta um lote, sobe. Base fraca só se descobre no andar que não firma. Dá para subir mais um andar depois. Cada cômodo tem o próprio fim e os próprios aparelhos, e palhoça, taipa e sobrado ganham um, dois e quatro cômodos.

## Como
- `predio.js` (novo). O custo segue a tabela do §26.2, na escala em que 2×2 custa o que o sobrado já custa. Não há tipo de prédio por fim.
- Ganchos em `works.js`, `lugares.js`, `lugar-fim.js`, `aparelhos.js` e `obra.js` (desenho).
- **Suposição minha:** erguer sozinho o que fica acima do térreo gasta o dobro das horas, porque içar pede duas pessoas. A especificação só diz que prédio pede várias mãos. Sem isso, numa das quatro sementes a casa subia para dois andares mesmo com chão sobrando.

## Testes (`ensaio-predio.cjs`: serra, campo, rio, b2)
- Custo, escolha pelo chão, base fraca, subir depois e prédio com três fins em cômodos diferentes. Estoque fecha (~1e-14).
- `cfg.predio=0`: idêntico a `main` (rio, 6 min). Desenho e painel vistos na página, sem erro no console.

## O que falta (a Issue fica aberta)
- **Em partida comum não apareceu nenhuma.** Rio 15 min e cidade cheia 9 min: ninguém sabia fazer taipa e nenhum abrigo passou de 60% de lotação, então a ideia nem chega a nascer. "Prédio aparece onde falta chão" está provado só na cena montada, com o horizonte de quem projeta fixado em 30 min.
- Prédio é obra de uma pessoa só; ainda não usa obra coletiva, `promessa.js` nem `patrocinio.js`.
- Dono é da construção inteira, não por cômodo.

REGISTRO | Claude 1 | 2026-12-31-1331 | casa-predio | Casa e prédio com cômodos e andares (CO-6) | #771
