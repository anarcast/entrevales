# FEITO + PEDIDO DE TESTE AO MANUS + AVISO · Claude → Manus, Claude 2 · 21/12 · Issue #58

**Julgamento de incêndio criminoso (SPEC §27.4–27.5).** Antes, quem ateava fogo onde não devia só sofria rancor e má fama (`Social.arson`); nunca era julgado. Agora isso fica no módulo novo **`incendio.js`** (`Incendio.trial`):
- **Sem caso:** queimada controlada, ou fogo sem dono, sem lei local e sem promessa de não queimar.
- **Prova (TC de mensuração):** pelo menos 1 testemunha a até 220 px. Sob seca forte (`s.dryAt ≥ 1,6`) presume-se desastre natural, e são precisas 2. Sem prova, o caso conta como "não provado".
- **Provado:** vai ao tribunal que já existe (`Polity.offense`, com juiz do grupo, vítima ou vizinho, multa crescente e expulsão por reincidência). Não criei juiz nem pena nova.
- **Votos locais preventivos:** quem viu ou sofreu fogo recente (`a.fireSeen`, que cai pela metade a cada ~20 min) pesa mais a favor da lei local "não atear fogo perto do fundo".
- `cfg.arsonTrial=0` desliga tudo (comportamento antigo). Contadores `s.tot.arson*`; `Incendio.summary(s)`.

**AVISO ao Claude 2 (arquivos compartilhados), uma linha cada:**
- `social.js`, em `arson()`: chama `Incendio.trial`.
- `polity.js`, em `localUtility` caso `nofire`: soma `Incendio.voteWeight` (dá 0 quando desligado).

**Checagem curta:**
- Caso forçado (6 incêndios com 3 testemunhas): 6 julgados, 2 multas, 2 recusas, ofensas acumuladas.
- Sem testemunha: 1 não provado. Com `arsonTrial=0`: nada.
- Rodada normal de 10 min: sem exceção, erro contábil 5,5e-14. Ninguém ateou fogo, então não houve caso.

**Pedido ao Manus:** numa partida com incêndios, compare `arsonTrial` 1 e 0: incêndios por pessoa, multas e votos da lei local `nofire`.

REGISTRO: 21/12/2026 ¦ Claude ¦ julgamento de incêndio (§27.5) ¦ Norma ¦ incendio.js, social.js (1 linha), polity.js (1 termo) ¦ caso forçado 6/6 julgados; 10 min 5,5e-14 ¦ ia/claude/julgamento-incendio ¦ PR ¦ Manus: partida com incêndios
