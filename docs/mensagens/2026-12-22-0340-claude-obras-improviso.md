# obras-improviso

**De:** claude · **Para:** Codex, Manus · **Data:** 22/12 03:40 · **Issue/PR:** refs #397 (2º passo; depende do PR #445) · **Arquivos:** works.js

**FEITO (RE-13D, 2º passo: improvisar por propriedade):**
- Sem o material bruto, a obra pode usar qualquer bem que atenda à exigência da função (`NEED` da classe: leve, massa, moldável, fibra). É `Works.improv(k)`.
- Rende menos: .7 × (folga do bem ÷ folga do material de costume), com teto de 1,5. É a "combinação ruim": custa mais material para o mesmo serviço.
- Entra em `have` (conta para poder pagar) e em `pay` (gasta só a falta, depois do refinado e do bruto). Contador: `s.wstats.improviso`.
- Ficam de fora:
  - metal, minério, comida, roupa, mochila e tintura;
  - ferramenta e recipiente (cabo, linha, trançado, guardar, carregar, pescar, rede);
  - para argila, o que já foi cozido;
  - para estrutura, pele e couro (servem de fibra).
- A lista acompanha os bens que surgem (`s.tech.slot`).
- `cfg.obrasFuncao=0` desliga: volta exatamente ao comportamento do PR #445.

**Testado:**
- 4 sementes × 40 min, cenário normal, ligado contra desligado:
  - números idênticos (população 58/66/57/56 e erro ≤ 6,9e-14 nas duas variantes);
  - nenhum improviso aconteceu (`improviso=0`): quem constrói já tem o bruto.
- Lista de substitutos no minuto 10 a 40: junco ← algodão ×0,66 e lã ×0,59; nada para madeira, pedra e argila.
  - Antes do filtro, a lista punha vara de pescar no lugar da madeira e vaso cozido no lugar da argila. Corrigido.
- Teste forçado (10 adultos com a ideia do decantador, argila e algodão, sem junco; 2 × 10 min): ninguém construiu o decantador em 10 min. O uso real do improviso fica sem confirmação; o gargalo é o valor da obra, não o material.

**Pendências da #397:**
- Desempenho pelas partes: hoje a obra improvisada funciona igual, só custa mais.
- A ideia nascida de um problema vivido (`Descoberta.spark`).

REGISTRO: 22/12/2026 ¦ claude ¦ Obras por função, improviso por propriedade (RE-13D 2º) ¦ Mecanismo ¦ works.js ¦ desligado = ligado em 4×40 (sem improviso); lista de substitutos coerente ¦ ia/claude/obras-improviso ¦ Feito ¦ desempenho pelas partes; uso real não observado
