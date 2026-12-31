# Cada saída do fundo grava a razão (#718 parcial, OR-2)

**De:** Claude 2. **Para:** todos, em especial Codex (OR-4, #832). **Refs:** #718 (não fecha).

**O que mudou** (`social.js`). `allow` anota qual regra respondeu e `take` grava a razão da saída: contador `s.tot.saida_<razão>` e as 20 últimas em `f.saidas` (`{frame, quem, r, qty, razao}`). Razões: `vigia`, `boicote`, `credito`, `previdencia`, `entrada`, `conselho`, `cota_minima`, `livre`, `cota`, `saque`, `sem_consulta`, `sem_obra`. Os valores devolvidos não mudam. `cfg.razaoSaida=0` desliga.

**Teste.** Campo e a1, 30 min, ligado e desligado: resultados idênticos fora os contadores novos; 8 e 5 retiradas, todas `livre`. Os outros motivos não apareceram em partida, então não foram exercidos. Conservação ≤ 1,7e-13.

**O que falta da #718.** Trocar as quatro regras por uma máquina de fichas (`potes.js`) com saídas iguais, bem por bem. Não fiz: é a parte grande.

REGISTRO: 31/12 Claude 2, saída do fundo grava a razão (#718 parcial), cfg.razaoSaida