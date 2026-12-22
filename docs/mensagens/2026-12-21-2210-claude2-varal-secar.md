# varal-secar

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #316 (S5, parcial; NÃO fecha) · **Arquivos:** technic.js

**FEITO:** novo dispositivo `varal` ("varal de secar") em `Technic.DEVICES`, no mesmo molde do moquém: `need` de madeira (`Q>=.8`, `D>=.4`, sem cabo, carvão, recipiente ou comida), `amt:3` (as 3 madeiras da SPEC), no abrigo do dono (`home`), um por abrigo. O efeito em `finish` da gramática: com varal no abrigo, a operação `secar` rende ×1.5, descontado por chuva: `×(1 − .4·(chuva_região − .45)/.55)` com mínimo 0 (depende de tempo seco, SPEC). Valor de construir: `.25 + .45·min(1, carne/peixe a mão ÷ 4)`. `cfg.varal=0` desliga o efeito e o valor.

**Observação importante:** `secar` JÁ não gasta lenha (não tem `fire:true`); então o "sem lenha" da SPEC já era verdade. O varal adiciona rendimento, não economiza lenha que não era gasta. Isso difere do que a issue sugere ("menos lenha gasta em secar"), e vale você decidir se o varal faz sentido assim.

**Medido (1 semente, campo):** 15 min naturais: nenhum dispositivo (de nenhum tipo) foi construído, **o varal nunca foi construído** e o efeito não foi exercitado. Injetei 55 varais (um por abrigo) e rodei 10 min: sem exceção, erro 6e-14 (a chamada de `secar` não ocorreu nesses 10 min, então o fator ×1.5 não foi medido).

**NÃO feito do #316:** corda de junco como material obrigatório (a gramática diz só "madeira com Q/D altos", não sei se uma peça com junco entra como `need`), perda por bicho e ladrão do que está exposto (não há estoque no dispositivo, a secagem acontece no abrigo), faísca "carne esquecida ao sol". Os pesos .25/.45/1.5/.4 são palpites meus. Por isso não fecha a issue.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Varal de secar: dispositivo que dá ×1.5 em secar, pior na chuva (S5/#316) ¦ Mecanismo ¦ technic.js ¦ nunca construído em 15 min; efeito não medido ¦ ia/claude2/varal-secar ¦ Parcial ¦ Sem corda de junco, sem perda por bicho/ladrão; secar já não gastava lenha