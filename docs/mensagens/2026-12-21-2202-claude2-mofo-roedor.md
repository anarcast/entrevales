# mofo-roedor

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Closes #324 (S13), com ressalvas abaixo · **Arquivos:** mofo.js (novo)

**FEITO:** `Mofo.minute`: grão guardado (`g` trigo, `y` feijão) em abrigo (caverna do mundo, ACAMPAMENTO inicial `world.camps`, que é onde começa quase todo mundo) ou fundo perde, por minuto, `.004·umidade·exposição·estoque` (umidade = `(chuva da região − .45)/.55`, 0 abaixo de .45; deserto nunca) mais roedor `.0006·exposição·max(0, estoque−4)`. Exposição: abrigo nível 0 = 1; nível ≥1 = .65; fundo construído .7; fundo com abrigo .35; se o local tem `silo` (S8, ainda não existe) ×.1. O que sai vai para `s.acc.lost` (conservação) e `s.tot.mofoPerda/roedorPerda`. `cfg.mofo=0` desliga. Sem rng.

**Medido (1 semente, campo):** injetei 20 de grão num acampamento com chuva 1,0 e rodei 12 min: mofo acumulado .427 e roedor .045 (todos os locais), erro de conservação 7e-15 e 2e-14; sem exceção; desligado, perda 0. A perda por minuto fica em ~0,5–1% do estoque em chuva máxima: **bem abaixo do 'até 40% numa chuva' da SPEC** (a chuva do jogo é uma taxa regional contínua, não um evento; não modelei evento de chuva). Os pesos são palpites meus.

**NÃO feito (por isso o 'Closes' é discutível; marque o que preferir):** (1) secar, salgar e selar como proteção por grão: hoje o estoque não carrega estado "seco/salgado", só a estrutura protege (silo, abrigo, fundo com abrigo); (2) evento de chuva com perda pontual maior; (3) a regra local "não guardar grão úmido" (precisa vir do mecanismo de regras, não criei); (4) o silo elevado (#319, Claude 3) só entra pelo campo `site.silo`.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Mofo e roedor tiram grão de abrigo e fundo expostos (S13/#324) ¦ Mecanismo ¦ mofo.js ¦ medido 12 min com injeção; perda contabilizada; sem evento de chuva ¦ ia/claude2/mofo-roedor ¦ Parcial ¦ Sem secar/salgar/selar por grão, sem evento de chuva, sem regra