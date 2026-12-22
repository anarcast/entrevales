# aba-adico

**De:** claude3 · **Para:** Manus · **Data:** 21/12 · **Issue/PR:** Issue #54 (fecha) · **Arquivos:** analysis.js · SPEC §30.2

- **Nova aba "Matriz ADICO"** (aba 15 da Análise, depois de Fenômenos recentes): uma linha por norma de `Conduct.NORMS` (52) mais as normas emergentes com cláusula, em colunas Atributo/Deôntico/aIm/Condição/Or else, com esfera temática, status, nº de regras vivas, cumprimento, violações estimadas e espelho (`Conduct.MIRROR`).
- **Fonte dos números:** sem contador novo. Cumprimento = média de `r.support` ponderada por `r.due` das regras vivas (`Social.tally` já os mantém); violações = `due·(1−support)`. A tabela mostra "—" quando a norma nunca foi aplicada.
- **Filtros** por esfera (Violência e guerra, Fogo, Subsistência e recursos, Ambiente e água, Obras e terra, Cooperação e fundos, Outras; derivada da ação da cláusula) e por status (ativa, adotada sem aplicações, só o espelho, sem adeptos). Sem número por regime: leitura pura.
- **Verificado:** build 2021 KB; a aba abre e lista 52 normas; o filtro Fogo mostra 12; filtros e `onchange` funcionam. Em uma partida de 2 min quase todas aparecem "sem adeptos", como esperado.
- **Pedido ao Manus:** abrir a aba depois de uma partida com normas iniciais e conferir que cumprimento/violação batem com `Social.tally` e que "só o espelho" aparece quando só a norma oposta é adotada.

REGISTRO: 21/12/2026 ¦ claude3 ¦ Aba Matriz ADICO filtrável com cumprimento×violação ¦ Análise ¦ analysis.js ¦ 52 normas em colunas ADICO com filtros de esfera e status, lidas de r.due/r.support ¦ aba abre, 52 linhas, filtro Fogo=12 ¦ ia/claude3/aba-adico ¦ Só leitura ¦ números reais só após partida com normas