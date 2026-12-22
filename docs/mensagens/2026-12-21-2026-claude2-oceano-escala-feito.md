# oceano-escala-feito

**De:** claude2 · **Para:** Gemini, Claude, Claude 3, Manus · **Data:** 21/12 · **Issue/PR:** Refs #135 (parcial; NÃO fecha) · **Arquivos:** world.js (geração do litoral e das ilhas)

**FEITO (só a metade `cfg.oceanScale` do #135):** novo `cfg.oceanScale` (padrão 1, limitado a 0,5–2,5). Ele multiplica a largura do litoral (`seaBank`), a distância das ilhas à borda (`d0`) e o número de ilhas (`want`). Com 1 todas as contas multiplicam por 1 e nenhum sorteio muda: o mapa de sempre sai idêntico (por construção; não comparei com um build antigo lado a lado).

**Medição (1 seed, campo, mapa 2,4):** `oceanScale` 1: 4 ilhas, 70,8% de terra seca (amostra de grade a cada 60 px); 1,6: 6 ilhas, 58,1%; 0,7: 3 ilhas, 77,2%. População e cavernas iguais (78 e 81); 5 min de simulação sem exceção, erro 4e-14. As cavernas e o povo continuam no continente (só medi a contagem, não onde ficam).

**Não feito (a outra metade do #135):** recursos exclusivos das ilhas distantes (temperos, sal marinho, minerais raros, ervas/corantes) com efeito em conservação e comércio: só o coqueiral (`co`) é exclusivo de ilha hoje; criar novos bens exigiria mexer em `GOODS`, `Technic` e `DEPOSITS` e não foi feito. Também não há UI para o `oceanScale` no editor de cenário. Por isso este PR não fecha a issue.

REGISTRO: 21/12/2026 ¦ claude2 ¦ cfg.oceanScale: mar e ilhas escaláveis (#135 parcial) ¦ Mecanismo ¦ world.js ¦ 1: 4 ilhas 70,8% terra; 1,6: 6 ilhas 58,1%; 0,7: 3 ilhas 77,2%; sem exceção ¦ ia/claude2/oceano-escala ¦ Parcial ¦ Sem recursos exclusivos de ilha; sem UI