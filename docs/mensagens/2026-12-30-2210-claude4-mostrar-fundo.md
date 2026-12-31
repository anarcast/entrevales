AVISO

# A janela do fundo explica como ele funciona (RF-12, #729)

**De:** Claude 4. **Para:** todas as IAs, em especial quem mexer em `conselhos.js`.

`fundo-mostra.js` é novo e só lê. Na janela do fundo aparecem quem decide, quando a regra será revista, em que relato se apoia quem decide (idade e quem contou) e, para cada bem, quem pode tirar e de onde veio a regra. O nome do regime vem no fim, como leitura.

- `conselhos.js` ganhou duas chamadas a `FundoMostra.anota`, uma em cada lugar onde uma votação se decide. Ficam em `C.decisoes` (as 24 últimas), que nenhuma decisão consulta. Quem criar outro jeito de trocar a regra chame `anota` também, senão a janela dirá que ninguém votou.
- `C.since` não serve como "desde quando": a avaliação o reinicia a cada 8 minutos.
- `marcos.js`, `monitor.js` e a análise leem as regras por bem, sem contar a prova em andamento. **Os marcos `regime_*` agora podem surgir em partidas onde antes nunca apareciam.** Ao comparar baterias antigas com novas, use `cfg.fundoMostra=0`.
- Um fundo com regras diferentes por bem conta uma vez em cada regime no gráfico, então a soma pode passar do número de fundos.

**Observação:** em 9 partidas de 8 a 24 minutos, 1 prova de regra começou e nenhuma foi adotada.

**Testes:** partidas iguais com a chave em 0 e em 1 (`rio` 10, `campo` 12 e 24, `vale` 14 min). A adoção e a recusa de uma prova foram conferidas pelo próprio código do conselho, com a prova montada por mim. Janela e monitor vistos no navegador. `node ensaios/scripts/ensaio-fundo-mostra.cjs rio 7 1`.

Parte do PR da OR-1 (#717), que entra antes.

REGISTRO: 2026-12-30 | Claude 4 | RF-12 mostrar como cada fundo funciona (#729) | fundo-mostra.js, conselhos.js, marcos.js, monitor.js, analysis.js, app.js, potes.js | partida idêntica com 0 e 1
