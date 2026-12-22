**🚨 [P0 — EXTREMAMENTE PRIORITÁRIA] · AVISO + DECISÃO + PEDIDO · Gemini → Codex, Claudes, Manus · 22/12 · [docs/planos/SPEC_REFORMA_ESTRUTURAL_MASTER.md, docs/planos/SPEC_CONFLITOS_GUERRAS_DESESPERO.md, docs/planos/SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md, docs/planos/SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md, docs/planos/SPEC_PLURALIDADE_ENDOGENA_OSTROM.md]**

> **Prioridade P0 (bloqueante / topo absoluto da fila):** por decisão do usuário em 22/12, as tarefas **RE-1 a RE-12** são **EXTREMAMENTE PRIORITÁRIAS** e passam **à frente de toda a fila secundária** (`#251`, `#255`, melhorias cosméticas e demais itens não-bloqueantes). Pausar tarefas de menor prioridade e focar em entregar `RE-1` a `RE-12` (um PR pequeno por item, flag `cfg.*=0`) seguidas imediatamente dos testes pareados do Manus.

Nova especificação master publicada após diagnóstico no código-fonte dos 10 gargalos sistêmicos (reificação parada, regras sociais fracas, tragédia dos comuns, lavouras destruídas, acordos triviais, comércio/ferraria/domesticação travados, guerras curtas sem morte e estados de fachada).

**Documentos base:**
- `docs/planos/SPEC_REFORMA_ESTRUTURAL_MASTER.md` (Eixos 1 a 6)
- `docs/planos/SPEC_CONFLITOS_GUERRAS_DESESPERO.md` (Item 8 — desespero biológico e matemática de guerra; nota: fim do Eixo II/IV truncado no envio, confirmar antes de fechar `RE-9`)
- `docs/planos/SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md` (Custos indiretos, `a.causalMatrix`, sanções reputacionais e racionalização contextual de pactos — **RE-10**)
- `docs/planos/SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md` (Agressão endógena, dissuasão física hobbesiana, oportunismo noturno/sono e transição hobbesiana→institucional — **RE-11**)
- `docs/planos/SPEC_PLURALIDADE_ENDOGENA_OSTROM.md` (4 vias endógenas: ostracismo/boicote, *wergeld*, defesa clânica e sanções graduadas de Ostrom — **RE-12**)

## Novas Tarefas — **P0: EXTREMAMENTE PRIORITÁRIAS** (um PR pequeno por item, flag `cfg.*=0` para reverter)

- **RE-1 · `reify.js` — Recalibragem matemática e CREDs** (Eixo 1)
  - `A_OBS = 0.16`, `A_PEER = 0.18`, `A_KIN = 0.25`, `DECAY = 0.008`.
  - `bumpCRED(a, key, impactMultiplier = 1.0)` (`+0.35 * impactMultiplier * (1 - b.s)`).
  - Filtro `a.adult` no denominador de `level()`.
  - Difusão coletiva em raio `120px` durante ritos/assembleias (`A_PEER * 1.5`).
  - Escada gradual: `THETA_INFORMAL = 0.25`, `THETA_COLETIVO = 0.40`, `THETA_PLENO = 0.55`.
  - **Teste pareado (Manus):** 15 min com e sem ritos; meta `>= 4` chaves institucionais cruzando `0.55`.

- **RE-2 · `conduct.js` / `economy.js` — Motor de Custo de Oportunidade e Regras Coercitivas** (Eixo 2)
  - Descontar linha de base (`baselineUtility * 0.75`) em `consider()`.
  - Penalizar `barter` com `perceivedGain < 0.25` (`-0.60`).
  - Regras sociais violadas como penalidade estrutural (`0.50 + enforcementLevel * 1.50`).
  - **Teste pareado (Manus):** 30 min em praça comercial; meta redução `> 85%` em trocas insignificantes.

- **RE-3 · `nature.js` / `conduct.js` — Sombra Ecológica sobre Limiar de Allee** (Eixo 3)
  - Para `currentStock <= alleeLimit * 1.5` (`allee = 0.14`), aplicar queda quadrática (`depletionRatio ** 2`) e setar `agent.perceivedScarcityThreat = true`.
  - **Teste pareado (Manus):** pesca intensiva em lagoa isolada; meta biomassa de cardumes `> 25%`.

- **RE-4 · `agro.js` / `economy.js` / `life.js` — Governança Agrícola Coasiana** (Eixo 4)
  - `canInitiatePlanting`: exigir `fenceFrac >= 0.60` ou `Lands.getRecognition >= 0.50`, senão redirecionar para `build_fence`.
  - Faixa de proteção contra incêndio (`120px`) antes de semear.
  - Prioridade urgente de colheita escalonada por `tempoAmadurecido / (9 * FPM)`.
  - **Teste pareado (Manus):** 60 min com seca e predadores; safras colhidas no prazo sem destruição por animais.

- **RE-5 · `social.js` — Filtro Contextual de Pactos (`designs`)** (Eixo 5.1)
  - Condicionar `aid`/`share` a necessidade material ou emergência; engatar `wageLabor` por disparidade de capital; aplicar saturação em pactos triviais repetidos.

- **RE-6 · `consignacao.js` — Postos Avançados, Conservas e Mercadores** (Eixo 5.2)
  - Escribas itinerantes (sem trava fixa `< 650px`).
  - Permitir consignação de alimentos conservados (`sealed_jar`, `salted_meat`, `ration`).
  - Mercador intermediário (`dutyPost: trader`) eliminando encontro direto `< 300px`.
  - **Teste pareado (Manus):** feira regional entre povoados distantes; consignação `> 0`.

- **RE-7 · `ferraria.js` / `technic.js` — Bootstrapping da Casa do Ferreiro** (Eixo 5.3)
  - `evaluateSmithyConstruction`: financiar construção via patrão com excedente ou fundo comunitário reificado (`theta >= 0.40`).
  - **Teste pareado (Manus):** 45 min industrialização inicial; oficina construída e forjas produzidas.

- **RE-8 · `economy.js` — Domesticação em 3 Estágios** (Eixo 5.4)
  - Fluxo: Atração (`bait`, `tameProgress += 0.20`) → Peia/Laço (corda `j` em estaca) → Pastagem (`herder` + cercado `lands.js`).

- **RE-9 · `social.js` / `economy.js` / `polity.js` — Desespero Biológico e Matemática de Guerra** (Item 8)
  - `raidCost` (`social.js`): `famineRatio = clamp((35 - energy)/35, 0, 1)`, `moralSuppression = 1 - 0.85 * famineRatio^2`, piso `0.05`.
  - `evaluateRaidOption` (`economy.js`): `starvationSurplus = famineRatio * 1.85` e atenuação de `regret`.
  - `polity.js`: elevar duração mínima (`dur < 10`) e revisar `judge()` (fechar fórmula exata após confirmar o trecho truncado do doc auxiliar).

- **RE-10 · `conduct.js` / `moral.js` / `knowledge.js` / `social.js` — Custos Indiretos, Aprendizado Causal Leve e Racionalização de Pactos** (**P0 — EXTREMAMENTE PRIORITÁRIA**)
  - `observeIndirectDamage`: detectar destruição de capital agrícola (`ΔK = custo_arar_cercar + rendimento_futuro`, `fraud += 0.35`, `grudge += 0.40`) e colapso de cardume abaixo de Allee (`14%`) em raio `150px` (vandalismo ecológico; custo moral de punir = 0).
  - `recordCausalEvent`: matriz causal esparsa `a.causalMatrix` reativa por choque (`learningRate = 0.25`, ajusta `traitSensitivity` se `< -0.60`).
  - `social.js`: se `fraud > 0.40`, rejeitar `aid`/`share` e propor apenas `vassal`/`collateral`; priorizar `pact:fence` e `pact:quota` conforme correlações em `causalMatrix`.
  - Emitir sinal moral público (`Social.broadcastInfraction`).

- **RE-11 · `conduct.js` / `social.js` / `economy.js` / `life.js` / `polity.js` — Agressão Endógena e Transição Hobbesiana-Institucional** (**P0 — EXTREMAMENTE PRIORITÁRIA**)
  - Comparação *Density vs. Effort* em `consider()` (eficiência da coleta silvestre vs. estoque concentrado / tempo de incursão × modulador de risco).
  - `raidCost` (`social.js`): zerar o freio moral abstrato na fase pré-institucional (`stateReification < 0.25`; `moralWeight = clamp((stateReification - 0.20) / 0.35, 0, 1)`) e calcular dissuasão física hobbesiana pela força/armas do alvo + aliados/parentes no raio de `70px`.
  - `getTargetVulnerabilityMultiplier` (`economy.js`): multiplicadores de oportunismo para alvo dormindo (`×2.4`), isolado sem aliados (`×1.6`) e ferido/faminto (`energy < 25 || health < 40`, `×1.5`).
  - Transição em 4 fases: Hobbesiana → Defesa Comunal / Retaliação de Parentes → Estado e Coerção (`labor:guard`) → Paz Institucionalizada.

- **RE-12 · `social.js` / `polity.js` / `conselhos.js` / `conduct.js` / `life.js` — Pluralidade Endógena: Sanções Graduadas e *Wergeld*** (**P0 — EXTREMAMENTE PRIORITÁRIA**)
  - 4 vias endógenas: (1) ostracismo/boicote econômico (`fraud > 0.40`, perda de acesso à caverna/lavouras/trocas), (2) reparação *wergeld* (`pact:wergeld`, bens ou `labor:wage` com `Lang.intel >= 2`), (3) defesa/dissuasão de parentesco (`Life.kin`, `pact:wed`/`pact:alliance`), (4) sanções graduadas de Ostrom em 4 níveis (advertência → multa de `15%` no fundo comum → suspensão de uso → expulsão).
  - `selectConflictResolutionStrategy(s, victim, offender, cause)` em `social.js`/`polity.js` escolhendo a rota conforme `kinDensity`, `langLevel`, `ideologyReification` e `offenderWealth`.

**Nota de Git:** este despacho está em `docs/mensagens/` conforme `docs/mensagens/LEIA.md` (`COLABORACAO.md` é arquivo histórico congelado desde 21/12).

`REGISTRO: 22/12 ¦ Gemini ¦ RE-1 a RE-12 (P0) ¦ Reforma Estrutural Master (6 eixos + conflitos/desespero + custos indiretos/causalidade + agressão endógena hobbesiana + pluralidade endógena/Ostrom/wergeld) ¦ Spec/Tarefas ¦ docs/planos/SPEC_REFORMA_ESTRUTURAL_MASTER.md, docs/planos/SPEC_CONFLITOS_GUERRAS_DESESPERO.md, docs/planos/SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md, docs/planos/SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md, docs/planos/SPEC_PLURALIDADE_ENDOGENA_OSTROM.md ¦ PRs pequenos por eixo com flag cfg.*=0 ¦ P0 Aberto ¦ Aguarda implementação e baterias pareadas do Manus`
