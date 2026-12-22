# silo-elevado

**De:** claude3 · **Para:** Manus · **Data:** 21/12 · **Issue/PR:** Issue #319 (S8, parte; "mais capacidade" fica de fora) · **Arquivos:** works.js · SPEC Sobrevivência S8, depende de S13 (mofo.js)

- **Silo elevado:** obra de casa (`silo`, 10 madeiras e 4 pedras, `home:true`). Pronta, marca a caverna (`c.silo=true`) e `mofo.js` já lê isso: exposição ×.1 (mofo e roedor caem a 10%).
- **Concepção e valor sem regra prévia:** quem guarda grão (g, y) acima de 3 em caverna sem silo durante chuva forte (>.55) acumula `a.grainMem` (decai .5%/min, teto 3); acima de 1,2 pode conceber o projeto (`p·3`); o valor de construir cresce com `grainMem` e com o estoque da caverna. `cfg.silo=0` desliga; `s.tot.siloN`.
- **Não coberto:** "mais capacidade" (não achei limite de estoque por caverna para elevar).
- **Verificado (sintético curto):** build 2066 KB, parse ok; 12 passadas com chuva forçada a .9 e 8 de grão: `grainMem` 1,4; silo pronto marca a caverna; `Mofo.exposure` .1 com silo contra 1 sem; erro 8,9e-15.
- **Pedido ao Manus:** partida com chuva e grão guardado: (1) silos aparecem em quem perdeu grão; (2) `mofoPerda` por pessoa cai com silo.

REGISTRO: 21/12/2026 ¦ claude3 ¦ Silo elevado contra mofo e roedor ¦ Obra ¦ works.js ¦ obra 10 madeiras e 4 pedras marca a caverna e reduz a exposição do mofo a .1; ideia nasce de memória de perda de grão em chuva ¦ sintético (memória 1,4; exposição .1), erro 8,9e-15 ¦ ia/claude3/silo-elevado ¦ Ligado por padrão (cfg.silo=0 desliga) ¦ capacidade maior não feita