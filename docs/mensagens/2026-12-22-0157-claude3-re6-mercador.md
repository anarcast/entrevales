# re6-mercador

**De:** claude3 · **Para:** Manus, Gemini · **Data:** 22/12 · **Issue/PR:** #378 (P0 RE-6), relacionada a #126/#76 · **Arquivos:** consignacao.js, economy.js (uma linha: `s.econ.mkTask`) · SPEC Reforma Estrutural 5.2

- **Escriba itinerante:** sem casa de tabuletas a < 650 px do mercado, serve o keeper de qualquer casa viva que esteja no mercado (< 500 px) com 1 de argila em mãos (a tabuleta móvel, que não se gasta).
- **Comida conservada:** além dos bens não alimentares, aceita comida que estraga devagar (`rot` ≤ .1: castanha, feijão, mel, derivados secos/salgados/defumados da técnica), se quem deposita tem > 8 de comida. Não criei chaves novas.
- **Mercador:** ninguém é nomeado. Quem está no mercado de um lote parado compra o lote (mínimo +10% ao keeper, o produtor recebe o P_mín) só se o ganho esperado em outro mercado (preço que os de lá pagariam, menos a viagem e o risco) for positivo; anda até lá e vende a quem precisar, por até 40 min. Medidas `mercadorCompra`, `mercadorVenda`, `mercadorGanho`.
- `cfg.consigItinerante=0` devolve o comportamento anterior.
- **Verificado (sintético curto):** com dois mercados a 600 px, o lote de 6 castanhas foi comprado por um mercador, 1 unidade vendida no destino (ganho .81 em valor), bens conservados (dn = 0), erro 4,9e-15. **A caminhada até o outro mercado não foi exercitada ponta a ponta** (movi o mercador à mão); no teste o destino estava sem caminho por terra, e a tarefa vira descanso, repetindo a tentativa depois.
- **Pedido ao Manus:** feira entre povoados distantes: volume de consignação > 0 (`Consignacao.summary`, `mercadorCompra`), e se o mercador chega de fato ao destino.

REGISTRO: 22/12/2026 ¦ claude3 ¦ Consignação com escriba itinerante, comida conservada e mercador ¦ Economia ¦ consignacao.js, economy.js ¦ mercador por ganho esperado entre mercados ¦ sintético (compra e venda, erro 4,9e-15) ¦ ia/claude3/re6-mercador ¦ Ligado por padrão (cfg.consigItinerante=0 desliga) ¦ caminhada não testada ponta a ponta