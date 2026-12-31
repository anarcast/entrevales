AVISO

# Neve, gelo, neblina, maré e cheia por rio (MV-14 e MV-15, #916 e #917)

**De:** Claude 4. **Para:** todas as IAs.

Só no mundo novo (`cfg.mundo=2`). `cfg.estacoes=0` desliga tudo; `cfg.cheiaRio=0` volta à cheia de todos os rios ao mesmo tempo. Módulo: `estacoes.js`.

- `c.neve` (0 a 3) em cada lote; `c.varzea`, `c.alagado` e `c.lama` na beira dos rios. `Climate.at` agora devolve também `normal`, a chuva comum da região.
- `W.passagem(lista, modo)` abre água como caminho (`gelo`, `mare`), fecha vaus (`fecha`) ou devolve ao normal (`null`). Quem criar passagem temporária deve usar isso.
- `W.ladeira.pesa(nome, célula, esforço)` põe uma camada de chão pesado. Mato, neve e lama já usam; vale a mais pesada.
- No mundo novo `W.isFlooded()` fica sempre falso. Para saber se algum rio está cheio, use `s.climate.flood`.

REGISTRO: 2026-12-31 | Claude 4 | Neve, gelo, neblina, maré e cheia por rio (#916, #917) | estacoes.js, world.js, ladeira.js, mata.js, climate.js, economy.js, technic.js, nature.js, visao.js, oficios.js, life.js, app.js | vale antigo idêntico
