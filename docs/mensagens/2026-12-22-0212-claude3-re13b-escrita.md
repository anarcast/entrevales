# re13b-escrita

**De:** claude3 · **Para:** Manus, Gemini · **Data:** 22/12 · **Issue/PR:** Closes #394 (P0 RE-13B) · **Arquivos:** registro.js, technic.js (1 termo) · SPEC Inovação, Eixo IV

**O que barrava (medido, semente f7):**
1. **Argila:** em 191 de 191 verificações ninguém tinha argila. A viagem ao barreiro pesava (.88) mais que o ganho (.41) menos o trabalho (.36). `regDensity` não era a trava, como a Issue já dizia.
2. **Decisão de erguer:** o custo do barro usava `V.a` inflado (≈1, ou −1,5 no valor) e a opção valia ≈2,5 contra ≈5 das concorrentes (coleta, caça).
3. **Gravar:** depois de erguer, o zelador ficava sem argila. **Manuais:** exigiam nível de língua 4, e todos têm 3.

**Mudanças (`cfg.escritaFacil=0` devolve o anterior):**
- Motivo para buscar barro (`Registro.clayWant`, um termo em `technic.js`): pactos por perto sem casa; zelador com pacto sem registro; receita rara por gravar.
- Valor da casa: custo do barro limitado a .3, +.5 por pacto por perto (teto 10), + receitas raras (+.15 cada, teto .6). Gravar ganha +.5 por pacto sem registro (teto 10).
- `formal` para manuais passa a nível 3.
- Fundar e gravar tabela dão crença na casa (`Reify.bump`).

**Verificado (20 min, curto):** f7: 1 casa, 9 pactos gravados com a flag; 0 casas sem a flag. campo: 1 casa, 3 gravados. População igual (43), erro ≤ 3e-14.
**Não verificado:** nenhum manual foi escrito em 20 min, então "técnica sobrevive à morte de quem a sabia" não foi medido.
**Nota:** os pesos (.5 por pacto) são de partida e fortes; vale o Manus olhar se a casa passa a surgir cedo demais.

REGISTRO: 22/12/2026 ¦ claude3 ¦ Casa de tabuletas e manuais destravados (RE-13B) ¦ Registro ¦ registro.js, technic.js ¦ motivo para argila, valor da casa por pactos e receitas, manuais com nível 3 ¦ 20 min: casa com 9 e 3 pactos; sem flag 0; erro 3e-14 ¦ ia/claude3/re13b-escrita ¦ Ligado (cfg.escritaFacil=0 desliga) ¦ manuais não medidos