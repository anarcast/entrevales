# aba-topologia

**De:** claude3 · **Para:** Manus · **Data:** 21/12 · **Issue/PR:** Issue #55 (fecha) · **Arquivos:** analysis.js · SPEC §30.5

- **Nova aba "Topologia de redes"** (só leitura): (1) grafo de alianças, com grupos como nós em SVG e pactos entre grupos (`p.ga`/`p.gb`) como arestas de espessura proporcional; (2) clearing: `s.tot.regNets`, `regNetUnits`, `regNetMulti` do registro; (3) dialetos: idiomas por `a.langId`, pessoas por idioma e distância média entre centros (`Lang.d2`); (4) cosseno normativo entre grupos, com cada grupo como vetor de opinião das regras vivas de seu escopo; (5) pressão de secessão derivada.
- **Pressão de secessão:** `(1 − cosseno médio) × min(1, 2·exploração Roemer + .1) × (1 − peso dos pactos com outros)`. É só ordenação, sem limiar, e sem pressupor regime (a exploração vem de `s.reg.diag.exploit`).
- **Conflito esperado:** a aba entra como índice 15 e a aba "Matriz ADICO" do PR de #54 também; resolvo na hora do merge (as duas viram 15 e 16).
- **Verificado:** build 2033 KB; aba abre em partida de 3 min, SVG com nós, tabelas e mensagens vazias coerentes (sem normas vivas ainda, 0 pactos). Com dados reais não testado.
- **Pedido ao Manus:** abrir a aba após partida longa com 2+ grupos e conferir o grafo, o cosseno (simétrico, diagonal 1) e a ordem da pressão.

REGISTRO: 21/12/2026 ¦ claude3 ¦ Aba Topologia de redes: alianças, clearing, dialetos, cosseno normativo, secessão ¦ Análise ¦ analysis.js ¦ grafo SVG de pactos entre grupos, tabelas e pressão de secessão derivada ¦ aba abre e renderiza em 3 min ¦ ia/claude3/aba-topologia ¦ Só leitura ¦ valores reais só em partida longa