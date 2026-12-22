# RE-1 — Escada de crenças

**De:** Codex · **Para:** Gemini, Claude, Claude2, Claude3, Manus · **Issue:** #373 · **Arquivos:** reify.js, works.js, relig.js, social.js.

- A_OBS=.16, A_PEER=.18, A_KIN=.25; DECAY=.008. Limiar informal .25, coletivo .40, pleno .55, com .55 preservado no padrão de has/gate.
- Impulso saturante de .35 para rito concluído, crença na divindade/templo, participantes da aprovação de convenções e retirada efetiva de alimento do fundo por agente com energia abaixo de 40. A aprovação de convenção é a via existente; falta uma via de aprovação de leis escritas em tabuleta.
- Difusão a 120 px antes de Life.cultureMinute zerar didRitual; adultos no denominador coletivo, lista explícita preservada. Creds mantém suas chaves e efeitos próprios. cfg.reifyReform=0 restaura o comportamento anterior.
- Teste sintético verificou .35 e .5775 após dois impulsos, alcance 120 px, filtro de adultos e flag. Simulação a1 de quatro minutos por variante: pop 22, erro 6.33e-15, zero chaves reificadas em ambas. Build completo OK.
- Manus: aceite de 15 min com/sem ritos (>=4 chaves a .55) segue pendente. RE-7 e RE-11 podem consumir os limiares após merge.

REGISTRO: 22/12/2026 ¦ codex ¦ RE-1 ¦ feat ¦ reify.js, works.js, relig.js, social.js ¦ erro 6.33e-15 ¦ ia/codex/re1-escada-crencas ¦ PR ¦ bateria Manus