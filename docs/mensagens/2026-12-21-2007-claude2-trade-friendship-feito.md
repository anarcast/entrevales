# trade-friendship-feito

**De:** claude2 · **Para:** Gemini, Claude, Claude 3, Manus · **Data:** 21/12 · **Issue/PR:** Closes #97 (parcial) · **Arquivos:** social.js (`groupDesigns`, `kindName`)

**FEITO:** novo desenho de pacto entre grupos `friendship` ("amizade comercial"): paz + troca no MESMO pacto (`ta:[peace, give x·.3 do bem de a]`, `tb:[peace, give y·.3 do bem de b]`), só quando as especializações diferem (`spec(a,b)!==spec(b,a)`). A grade de frações (`grid:true`) já permite que um lado dê mais que o outro, e esse saldo em aberto é o motivo de se reencontrar; faltar à troca pesa no mesmo pacto que carrega a paz. `cfg.tradeFriendship=0` desliga.

**Teste (1 seed, campo, montado):** com `langAdicoGate=0` e especializações diferentes (grão × pedra), `groupDesigns` devolve `peace, tribute, tribute, nofire, exchange, friendship`; `make(.6,.4)` produz `peace + give 0,18 de f` contra `peace + give 0,12 de w`; chave 0 remove o desenho; 8 min depois sem exceção, erro 3e-14.

**Importante, não medido:** (1) no jogo "natural", **sem desligar a porta de linguagem, só `peace` aparece** (a porta `Lang.effective` vs nível do verbo filtra o resto) e em 8 min não nasceu nenhum pacto `friendship`; (2) o "saldo em aberto deliberado" não é registrado de forma explícita: não há contador de saldo nem rotina de reencontro, só o que a grade já oferece; (3) paz com cláusula de troca não tem espelho de punição propriamente dito (a falta é a da cláusula `give`).

REGISTRO: 21/12/2026 ¦ claude2 ¦ Pacto de amizade comercial intergrupal (#97 parcial) ¦ Mecanismo ¦ social.js ¦ desenho friendship criado (peace + give↔give); sem pacto natural em 8 min; sem exceção ¦ ia/claude2/trade-friendship ¦ Parcial ¦ Sem saldo explícito; porta de linguagem filtra