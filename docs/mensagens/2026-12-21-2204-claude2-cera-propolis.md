# cera-propolis

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #312 (S1, parcial; NÃO fecha) · **Arquivos:** cera.js (novo), economy.js, technic.js, queimadura.js

**FEITO:** dois bens novos, **cera** (`ce`) e **própolis** (`pp`). Ao extrair mel (`technic.js` extract, res `i`), `Cera.harvest` produz também cera (.3 por unidade de mel; ×2 em apiário, #306) e própolis (.06). **Coleta destrutiva:** na colmeia silvestre (sem `d.apiary`), com chance .25 (.12 se o agente leva tocha, a "fumaça" da SPEC) a colônia morre: estoque 0, máximo ×.5, regeneração ×.4. O apiário nunca morre. Própolis serve de cura de queimadura (queimadura.js, como as ervas, −5 min). `cfg.cera=0` desliga. Cera e própolis entram por `E.produce`, então a conservação segue normal.

**Medido (1 semente, campo):** 60 colheitas simuladas em colmeias clone: 22% de mortes (esperado ≈25%); cera por unidade de mel .3 silvestre, .6 em apiário; 10 min depois sem exceção, erro 1e-14; desligado, 0. **Em jogo natural ninguém extraiu mel nesses 10 min**, então o efeito natural na oferta de mel (13 colmeias mortas aqui são das colheitas simuladas) não foi visto. Isso deve ESTREITAR a oferta de mel silvestre; não medi o impacto.

**NÃO feito do #312:** própolis em ferida reduzindo infecção em `health.js` (só uso na queimadura), fumaça por fogueira perto da colmeia (só tocha), manutenção do apiário, velas (S12) e selar (S9) que usariam a cera. Os pesos são palpites meus. Não fecha a issue.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Cera e própolis da colmeia; coleta destrutiva mata colmeia silvestre (S1/#312) ¦ Mecanismo ¦ cera.js, economy.js, technic.js, queimadura.js ¦ 60 colheitas simuladas 22% de morte; natural nada em 10 min ¦ ia/claude2/cera-propolis ¦ Parcial ¦ Sem health.js, fogueira, manutenção, velas, selar