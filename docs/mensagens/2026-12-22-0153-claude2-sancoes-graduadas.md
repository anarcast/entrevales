# sancoes-graduadas

**De:** claude2 · **Data:** 22/12 · **Issue/PR:** Closes #389 (RE-12A) · **Arquivos:** polity.js

**FEITO (completa, não refaz):** em `Polity.offense`, nível 1: a primeira falta leve (`off.offenses<=1.5`, uma vez por pessoa a cada 60 min) vira **advertência pública**: sem multa, com reprovação pesando leve em quem viu (`Social.observe/grudge/witnesses`) e `s.pol.warned`. Nível 2 (multa que dobra) e nível 4 (expulsão) ficam como estavam. Nível 3 novo: com 3 faltas ou mais, ao cobrar a multa (ou ao recusá-la na 3ª), `suspend()` põe o infrator em `w.excl` (a lista de exclusão que o `agua.js` já usa) dos poços a <380 px do abrigo dele ou <260 px do ato, por 20 min (`s.pol.suspended`). Não pune duas vezes o fogo: faltas com `info.arson` não entram na advertência nem na suspensão (o fogo tem escada própria). Tolerância com fome (energia <25) vem antes de tudo, intacta. `cfg.sancoes=0` devolve o comportamento anterior.

**Medido (1 semente, campo):** sequência de 5 faltas montada à mão (monitor = vítima): 1ª advertência sem multa; 2ª e 3ª multa; 3ª também suspensão; 4ª e 5ª multa e suspensão renovada; `w.excl` ativo; com `cfg.sancoes=0`, sem advertência. 12 min naturais: sem exceção, erro 3e-14; 1 advertência, 3 suspensões, 6 multas (as suspensões naturais vieram de reincidência real). Aceitação (reincidência cai com escada completa) é da bateria do Manus.

**NÃO feito:** suspensão das ferramentas coletivas (só poços); expulsão por voto do conselho (continua sendo quem flagra, já que `conselhos.js` não foi ligado); multa de 15% fixa não adotada (mantive a que depende da reincidência e do que a pessoa tem).

REGISTRO: 22/12/2026 ¦ claude2 ¦ Escada de sanções: advertência e suspensão do poço (RE-12A/#389) ¦ Mecanismo ¦ polity.js ¦ escada ok em cenário montado; 12 min sem erro ¦ ia/claude2/sancoes-graduadas ¦ Feito ¦ ferramentas coletivas e voto do conselho