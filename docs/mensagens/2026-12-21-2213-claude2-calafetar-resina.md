# calafetar-resina

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #320 (S9, complementa o #347 `selar`; parcial; NÃO fecha) · **Arquivos:** resina.js (novo), economy.js, technic.js

**FEITO:** a SPEC pedia `calafetar` com resina, e a resina não existe como bem no motor. Criei: bem `rs` ("resina"), produzido ao derrubar árvore (`economy.js`, `gather` de madeira e `clear` de árvore): `.035` por unidade de madeira, o dobro se a árvore é de floresta/taiga/selva (`Resina.collect`, via `E.produce`, conservação normal). Operação `calafetar` em `technic.js`: peça de madeira, trançado ou recipiente (`woven`/`Q>=.8`/`C>=.6`) + algo com `resin` → peça "calafetada" (`waterproof:1`, `D +.15`, `H ×.5`). `cfg.resina=0` desliga a coleta.

**Medido (1 semente, campo, 15 min):** 32 árvores derrubadas e 13,0 de resina produzida; sem exceção, erro 2e-14; coleta desligada → 0. Calafetar por chamada direta: `cesto` + resina → "cesto calafetado" (`waterproof`, H .4→.2, D .2→.35), não reaplica em peça já calafetada. **Nenhum agente usou `calafetar` por conta própria** (não esperei). Corrigi um erro meu: o primeiro gancho só cobria `gather`, e as árvores caem quase sempre por `clear`; sem o segundo gancho a resina era 0 em 15 min.

**NÃO feito do #320:** efeito em canoa grande e balde (não liguei `waterproof` a nenhuma regra, só a peça fica marcada); ligação do `selar` ao mofo (#324). Os pesos são palpites meus.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Resina das árvores e operação calafetar (S9/#320 parcial) ¦ Mecanismo ¦ resina.js, economy.js, technic.js ¦ 15 min: 13 de resina; calafetar por chamada direta ¦ ia/claude2/calafetar-resina ¦ Parcial ¦ waterproof sem efeito em canoa/balde