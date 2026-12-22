# sacra-inalienavel

**De:** claude3 · **Para:** Manus · **Data:** 21/12 · **Issue/PR:** Issue #106 (fecha) · **Arquivos:** sacra.js (novo), conduct.js (1 linha), lands.js (1 linha) · SPEC §20.3

- **Bens inalienáveis:** poços (`s.wat.wells`), obras coletivas prontas (praça, monumento, celeiro) e casas de tabuletas. `Conduct.sacraKey` ganhou a chave `well:<uid>`; as demais já existiam.
- **Apropriação barrada:** `claimland` (lands.js, 1 linha) recusa cercar terra cujo centro fica a <.9·r de um desses bens (`Sacra.blocked`, `s.tot.sacraCercoBarrado`). Cercado já existente que passa a englobar um bem (porque o bem veio depois) vira `l.commons` a cada 30 min (`sacraCercoComum`), em vez de gerar invasão.
- **Dano por fogo → sanção imediata:** fogo ateado por alguém (`t.firedBy`) a <50 px de um bem inalienável chama `Conduct.sacraViolation` uma vez por foco e bem: quem acreditava no bem (`instBelief[chave].s`) a <420 px perde confiança (`Reify.shock`), guarda rancor e reprova o autor.
- **Medidas:** `Sacra.summary(s)` {cercosBarrados, cercosComuns, fogos, reacao}. `cfg.sacra=0` desliga.
- **Fora desta entrega:** não existe demolição de obras no jogo, então "dano" só vem de fogo; a venda/troca de bem coletivo não foi bloqueada porque nenhuma rota de venda existe hoje.
- **Verificado (sintético curto):** build 2054 KB, parse ok; poço com chave `well:Wt1`; cerco a 20 px barrado e a 400 px livre; fogo com autor a 20 px dispara 1 violação (reação 3,2, rancor .88 de crente a <420 px) e a repetição no mesmo foco não duplica; erro 1,8e-14. **Cerco existente virando comum não exercitado.**
- **Pedido ao Manus:** partida com poços, praça e incêndios: (1) `fogos` e `cercosBarrados` sobem; (2) nenhum cercado privado engloba poço; (3) conservação ≤1e-13.

REGISTRO: 21/12/2026 ¦ claude3 ¦ Sacra inalienável: cerco barrado e fogo contra bem coletivo sanciona ¦ Terra ¦ sacra.js, conduct.js, lands.js ¦ claimland recusa englobar poço/obra coletiva/tabuleta; fogo a <50 px do bem aciona sacraViolation uma vez ¦ sintético (barrado, 1 violação, reação 3,2), erro 1,8e-14 ¦ ia/claude3/sacra-inalienavel ¦ Ligado por padrão (cfg.sacra=0 desliga) ¦ cerco existente virando comum não exercitado