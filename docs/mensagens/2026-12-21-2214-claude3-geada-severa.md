# geada-severa

**De:** claude3 · **Para:** Manus · **Data:** 21/12 · **Issue/PR:** Issue #325 (S14, fecha) · **Arquivos:** geada.js (novo) · SPEC Sobrevivência S14

- **Geada severa (`Geada`):** em geada (evento da região) ou inverno com temperatura <.3, quem tem `s.protect(a,c).cold < .48` (equivale a roupa com warm ≥ .6; a proteção já soma roupa, adaptação e casa) perde vida por minuto: `.4 · déficit · gravidade` (`Life.hurt`, causa `frio`). Fogueira acesa a <60 px corta o déficit pela metade. `cfg.geada=0` desliga; `Geada.summary(s)` {minutos, dano, mortes}.
- **Valor das peles e mutirões:** não mexi; o que já existe (`oficios.js needOf`) escolhe roupa pela temperatura e agora pesa mais porque a geada machuca.
- **Verificado (sintético curto):** sem roupa na geada: −2,84 de vida em 10 min; com roupa quente (proteção .61) ou no verão: 0; erro 8,9e-15. **Mortes por geada em partida real não medidas.**
- **Pedido ao Manus:** inverno com `Bateria.CHOQUES.geada`: (1) `geadaDano` sobe só em quem está sem roupa/casa; (2) mortes plausíveis; (3) roupas quentes ficam mais valorizadas.

REGISTRO: 21/12/2026 ¦ claude3 ¦ Geada severa: dano contínuo sem proteção contra o frio ¦ Clima ¦ geada.js ¦ geada/inverno frio com proteção <.48 tira .4·déficit·gravidade de vida por minuto; fogueira reduz à metade ¦ sintético (−2,84 em 10 min sem roupa; 0 com roupa), erro 8,9e-15 ¦ ia/claude3/geada-severa ¦ Ligado por padrão (cfg.geada=0 desliga) ¦ mortalidade real não medida