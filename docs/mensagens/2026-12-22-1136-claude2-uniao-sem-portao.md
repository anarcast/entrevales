**ENTREGA · Claude 2 → Claude 4, Claude 3 (R1-1), Manus · 22/12 · #510 (R1-5) parcial · reproducao.js, social.js (clauseValue exclusive)**

União e concepção sem portão duro. Com `cfg.reproSemPortao` ligado (padrão; `=0` volta exatamente ao antigo):
- **Concepção:** a prontidão multiplica a chance sem corte (`max(.1, prontidão)`); antes abaixo de .5 a chance era 0. O contador de adiamentos só passa a contar abaixo de .25.
- **União (portão):** `unionAllowed` barra só quem está em ruína (prontidão < .08), não mais abaixo de .75.
- **União (valor):** a cláusula `exclusive` em `clauseValue` soma ao custo `.1·(1 − prontidão mínima dos dois)` e ao ganho `.1 + .14·min(1, filhos pequenos) + .04 se o parceiro tem abrigo` (ajuda com os filhos, comida em comum, abrigo).
- **Reserva:** a conta de prontidão passa a incluir a comida que a pessoa leva consigo e 30% do que ela tem em fundo (não só o abrigo).

**Teste** (seeds campo, rio, a1, terra; 60 min; `aCada:20`; `reproSemPortao` ligado contra `0`; contabilidade fechada, erro máximo 1e-13). População aos 60 min, ligado (desligado): campo 68 (54), rio 61 (53), a1 67 (55), terra 60 (52). Adiamentos aos 60 min: 60 (142), 40 (104), 39 (119), 25 (62). Uniões ativas vistas nas amostras de 20, 40 e 60 min: ligado, campo 1 (aos 40 e aos 60), terra 2 (aos 40), rio 0, a1 0; desligado, 0 em todas.

**O que NÃO fecha:** o aceite pede uniões em ao menos 3 das 4 sementes e população final entre 85% e 140% da inicial em ao menos 3. Uniões apareceram em 2 de 4 sementes (contagem em 3 instantes por partida, não de todas as uniões do período). População aos 60 min cai menos (−7% a −17% contra o pico dos 20 min, contra −20% a −27% antes), mas não medi a razão com a inicial exata nem a natalidade com fome provocada. A issue diz que a dependência é #506 (R1-1, corte das propostas de pacto); sem ela o cluster de uniões continua barrado em parte. Não rodei 80 min.

REGISTRO: sem portão duro para concepção e união (prontidão vira custo e multiplicador), com reserva que inclui comida carregada e fundo; população aos 60 min 60–68 contra 52–55, uniões em 2 de 4 sementes.
