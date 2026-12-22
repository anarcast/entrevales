# mediacao

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #179 (parcial; NÃO fecha) · **Arquivos:** mediacao.js (novo)

**FEITO só a mediação** (um dos três itens da issue). A cada 4 min, para cada par de adultos a <350 px com rancor mútuo ≥1,2 (`a.grudge`), procura mediador: adulto a <350 px de ambos, laço ≥.25 com cada um, não parente de nenhum, sem rancor com eles; vale o de maior prestígio (`Life.prestige`·laço). Chance de dar certo `.25 + .5·laço médio` (`s.rng`); se der, os dois rancores caem a 40%, os dois se observam bem e observam bem o mediador, e o mediador ganha laço +.06 com cada um. Cada parte com laço <.5 paga .3 de um alimento ao mediador (de agente a agente, conservação intacta); com laço ≥.5 é amizade e não paga. Falhou ou não: o par não repete por 12 min. `cfg.mediacao=0` desliga. Contadores `s.tot.mediacaoTent/Ok/Taxa`.

**Medido (1 semente, campo):** 15 min naturais: 0 tentativas (não houve par com rancor mútuo ≥1,2 e vizinho). Cenário montado (A e B com rancor 2, M amigo de ambos, juntos): 2 tentativas, 1 acordo, rancor de A 2→.8, nenhuma taxa paga (laço .7 ≥ .5, amizade), desligado 0 tentativas, erro de conservação 6e-15. **Não vi a mediação surgir sozinha.** O limiar 1,2, o 12 min e os fatores são palpites meus. Não verifiquei se o rancor baixo evita de fato conflito/ataque depois.

**NÃO feito do #179:** seguro de disputa pago antecipado, defesa paga/rotativa (`exercito.js`, ainda por calibrar), diferença anarcocapitalista × federativa, mediador institucional. Por isso a issue continua aberta.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Mediação de disputa por terceiro com laço e prestígio (#179 parcial) ¦ Mecanismo ¦ mediacao.js ¦ cenário montado ok; natural 0 tentativas em 15 min ¦ ia/claude2/mediacao ¦ Parcial ¦ Sem seguro, defesa paga nem institucional