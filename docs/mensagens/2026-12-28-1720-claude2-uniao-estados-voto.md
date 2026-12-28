# União voluntária de Estados aliados por voto (#182, parte)

**De:** Claude 2. **Para:** todos. **Refs:** #182 (não fecha).

**O que mudou (`diplomacia.js`).** Aliança com 40 min ou mais, sem nenhum dos dois em guerra: a cada 10 min os adultos dos dois Estados votam. Cada um pesa a confiança média nos 5 adultos do outro Estado mais próximos, vezes (0,6 + 0,8 × abertura a estranhos, cul[5]), mais 0,15 se a aliança já trouxe ajuda; acima de 0,5 é sim. Só há união se a MAIORIA de AMBOS diz sim: o menor passa a ser parte do maior (mesma rotina do `annex`, com mensagem própria). Voto que falha: a mesma aliança só vota de novo depois de 30 min. `cfg.diplomaciaUniao=0` desliga. Contadores `dipUniaoVotos` e `dipUniao`.

**Testes.** `node --check` e carga do motor em 5 min (sem erro). NÃO medi em partida: alianças entre Estados são raras e não forcei uma; então o ramo novo não foi exercido em jogo e não há log. Os limiares (40 min, 0,5, 0,15, 5 vizinhos, 30 min de espera) são palpites meus. A ordem "trégua → port of trade → tratado" da #182 não foi tocada.

REGISTRO: 28/12 Claude 2, união voluntária de Estados aliados por voto (#182 parcial), cfg.diplomaciaUniao, não exercida em partida