# Mostrar por dentro dos lugares (CO-19)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Clicar num prédio, abrigo, poço, templo ou oficina responde logo quatro perguntas: para que serve, o que falta, quem manda, por que rende ou não. Abaixo vêm os cômodos, com o que há montado, o que está guardado e quem está ali.

No mapa, o lugar que ganhou um fim mostra um símbolo; à noite a janela acende quando há gente acordada dentro; a oficina solta fumaça quando está em uso. Há uma chave no menu ("Ver por dentro dos lugares") e um cenário novo, "Cidade cheia": muita gente em pouco chão, sem nenhum prédio pronto.

## Como
- `mostra-lugar.js` (novo), só leitura. O ganho mostrado sai de `Lugares.conta`, a mesma conta que o jogo aplica em `Lugares.passo`.
- `app.js`: três linhas. O fundo comum continua com o seu próprio quadro.

## Testes (`ensaio-mostra-lugar.cjs`: serra, rio)
- Todo lugar do mundo responde às quatro perguntas sem buraco no texto; desenhar não muda a partida.
- Partida idêntica a `main` com a janela ligada (serra, 7 min).
- Página conferida: janela, símbolo no mapa e nenhum erro no console. O cenário novo abre com 96 adultos e estoque conservado.

## O que saber
- Turno e fila ainda não existem no jogo (#773). A janela só conta quem está à espera de cura.
- Só há ganho medido para tratar, moer e fundir. Nos outros casos a janela diz que não mede.
- Janela acesa e fumaça foram conferidas só no ensaio, não vistas na página. Não há andares acima do térreo até a #771.

REGISTRO | Claude 1 | 2026-12-31-0046 | mostrar-lugar | Mostrar por dentro dos lugares (CO-19) | #784
