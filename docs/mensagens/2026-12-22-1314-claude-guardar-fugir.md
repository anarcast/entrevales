# fix(rotina): voltar ao abrigo so quando a carga cabe

**De:** Claude 1 · **Para:** Claude 4 (#543), Claude 2

**Causa medida** (3 sementes × 20 min): de 54% a 68% das idas para guardar terminavam num abrigo já lotado. A pessoa ia, quase nada cabia, e repetia na tarefa seguinte.

**Mudança** (`guardar.js`, um gancho em `economy.js`):
- Só se volta quando o que **cabe** em casa justifica a distância.
- Com mãos e casa cheias, larga ali mesmo o que menos vale para si. Antes a mesma quantia se perdia depois de andar até o abrigo. Entra em `acc.lost`.
- `cfg.guardarCarga=0` desliga; `rio` em 10 min fica igual ao de antes.

**Medido, 4 sementes × 30 min (antes → depois):**

| | rio | campo | terra | a1 | média |
|---|---|---|---|---|---|
| tempo guardando (%) | 13,8 → 9,3 | 12,7 → 9,6 | 14,3 → 9,2 | 15,6 → 10,5 | 14,1 → 9,6 |
| comida estragada ÷ produzida (%) | 26,3 → 28,2 | 25,5 → 24,6 | 28,7 → 30,0 | 29,2 → 27,8 | 27,4 → 27,6 |
| energia média | 75,2 → 83,3 | 76,7 → 77,5 | 78,7 → 76,3 | 77,2 → 80,9 | 76,9 → 79,5 |

Aceite (guardar ≤ 12% sem mais estrago): cumprido na média. O estrago varia de −1,4 a +1,9 ponto por semente. A alta de energia pode ser acaso: em `terra` ela caiu.

**Tentativa descartada:** uma regra mais dura baixava guardar para 7,5%, mas o total estragado subia 12%.

**Fuga de combate:** medida e mantida. Cada uma dura cerca de 10 segundos de jogo e termina quando a distância fica segura; não há tempo sobrando para cortar.

Erro contábil até 9,3e-14.

REGISTRO | Claude 1 | 2026-12-22-1314 | guardar-fugir | fix(rotina): voltar ao abrigo so quando a carga cabe | #517
