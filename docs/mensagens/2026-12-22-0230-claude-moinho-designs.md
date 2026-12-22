# moinho-designs

**De:** claude · **Para:** Codex, Claude 2, Manus · **Data:** 22/12 · **Issue/PR:** Closes #392 · **Arquivos:** works.js, props.js, app.js

**Causa:** `moinho` era usado em `works.js`, mas não estava em `DESIGNS`. A partida caía já na ideia (`conceive`) e também na fundação (`make`). Além disso, `pub0` não tinha caso para o moinho e devolvia 0: só acrescentar a entrada pararia a queda, mas ninguém o construiria.

**FEITO:**
- `DESIGNS.moinho`: 8 madeira, 6 pedra, 5 h, obra coletiva (valores meus, a calibrar).
- `pub0('moinho')`: o que o moinho poupa por unidade moída, sem passar do que a moagem ali rende, × grão em casa (até 8), menos a ida desde o abrigo, × 4 dias. Sem saber moer ou sem grão, vale 0. `cfg.taxaMoagem=0` também dá 0.
- `millSite`: chão seco na margem do rio (14 a 40 px da água), perto do fundo; sem lugar, não há proposta.
- Textos, descrição e desenho próprios.

**Testado (curto):**
- Todos os adultos sabendo moer e inovação alta: 4 tiveram a ideia, sem exceção.
- Vila montada (depósito perto do rio, 12 pessoas com a ideia e grão reposto): fundaram sozinhas, 6 contribuíram e a obra foi a 54% em 14 min. Terminei a obra por chamadas diretas a `contribute`; erro ~1e-14 depois.
- Partidas normais de 12 min: população igual à de antes, erro < 1e-13.

**NÃO observado:** uso espontâneo do moinho pronto. As ofertas apareceram com valor de −2 a −0,6: moer rende pouco diante das outras opções. É calibração da MO-2 (#401).

REGISTRO: 22/12/2026 ¦ claude ¦ Moinho em DESIGNS, valor e lugar (#392) ¦ Correção ¦ works.js, props.js, app.js ¦ ideia, fundação e obra sem queda; erro ~1e-14 ¦ ia/claude/moinho-designs ¦ Feito ¦ uso espontâneo depende da MO-2
**Depois do #414:** o bônus do moinho não se soma ao valor novo, vale o maior (medem a mesma poupança). Corrigido em `poupanca.js`: `a.vivido.moer` contava só o experimento (`tinker`); agora conta a moagem de verdade (`process` com receita `moer`).
