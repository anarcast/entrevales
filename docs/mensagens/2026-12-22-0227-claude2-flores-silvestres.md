# flores-silvestres

**De:** claude2 · **Data:** 22/12 · **Issue/PR:** Refs #130 (§15.1; parcial; NÃO fecha) · **Arquivos:** nature.js, economy.js, technic.js, props.js, health.js, flores.js

**FEITO:** recurso novo `fl` ("flores silvestres"), depósito vivo por bioma (campo, várzea, savana, floresta, serra, selva; 12 grupos de ~3, regen .09) que antes não existia como coisa colhível. Bem `fl` (rot .12), props em technic (`B .5`, `H .5`, `dye:'rosa'`, plural feminino), cor no props.js. **Estação:** `Flores.minute` limita o estoque ao teto `.15 + .85·(estação)` (primavera 1, verão .85, outono .35, inverno .1): no inverno o estoque caiu de 65 para 24 (cenário), `cfg.floresSazonal=0` desliga. **Usos que surgem pelas regras comuns, sem receita escrita:** remédio (`fl` entra em `Health.HERBS`, então ganha eficácia sorteada por doença como as outras ervas, tipicamente fraca), colar (`enfeitar` exige B≥.3, o que `fl` tem), corante rosa (`tingir` com `dye`), e mel (entra no conjunto de floração do apiário em `Flores`).

**Medido (1 semente, campo, 15 min):** 37 depósitos em 6 biomas, valor de decisão `V.fl` .40 (parecido com urucum), erro 5e-15, sem exceção. **Ninguém colheu flor em 15 min**, então remédio, colar, corante e mel de flor NÃO foram observados; o `rng` do init de saúde ganhou uma entrada (`fl` em HERBS), então partidas com a mesma semente mudam em relação às de antes.

**NÃO feito do #130:** ritos e ornamentos com efeito cultural (`cul`), bandeira tingida, flor como oferenda em templo; flores por estação além do teto; receitas de saúde específicas. Por isso não fecha.

REGISTRO: 22/12/2026 ¦ claude2 ¦ Flores silvestres: recurso, estação e usos pelas regras comuns (#130 parcial) ¦ Mecanismo ¦ nature.js, economy.js, technic.js, props.js, health.js, flores.js ¦ 37 depósitos; inverno 65→24; nada colhido em 15 min ¦ ia/claude2/flores-silvestres ¦ Parcial ¦ ritos, bandeira, usos culturais