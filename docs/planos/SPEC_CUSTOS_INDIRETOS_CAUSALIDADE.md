# Especificação Técnica Auxiliar: Detecção de Custos Indiretos, Aprendizado Causal Heurístico e Racionalização de Pactos — Entrevales

**Data:** 22/12/2026  
**Prioridade:** **🚨 P0 — EXTREMAMENTE PRIORITÁRIA** (precede toda a fila secundária: `#251`, `#255` e itens não-bloqueantes)  
**Complementa:** [`SPEC_REFORMA_ESTRUTURAL_MASTER.md`](SPEC_REFORMA_ESTRUTURAL_MASTER.md) e [`SPEC_CONFLITOS_GUERRAS_DESESPERO.md`](SPEC_CONFLITOS_GUERRAS_DESESPERO.md).  
**Escopo:** `conduct.js`, `moral.js`, `knowledge.js`, `social.js`.  
**Tarefa no despacho:** **RE-10** em [`../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md`](../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md).

---

```text
                                  ┌─────────────────────────────────────────┐
                                  │   ARQUITETURA EPISTÊMICA E CAUSAL       │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ EIXO I: DETECÇÃO DE DANO  │ │ EIXO II: ENGINE DE        │ │ EIXO III: RACIONALIZAÇÃO  │ │ EIXO IV: SANÇÕES          │
│ INDIRETO E OPORTUNISMO    │ │ APRENDIZADO CAUSAL LEVE   │ │ CONTEXTUAL DE PACTOS      │ │ REPUTACIONAIS E GRUDGE    │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ • Monitor de Capital      │ │ • Matriz Causal Esparsa   │ │ • Proposta de pactos base-│ │ • Marcação de Trapaceiro  │
│   (pisoteio/destruição).  │ │   `a.causalMatrix`.       │ │   ada em correlações lidas│ │   (`fraud += delta`).     │
│ • Monitor de Depleção de  │ │ • Atualização Reativa por │ │ • Condicionamento da      │ │ • Rejeição de parcerias e │
│   Allee em Cardumes.      │ │   Choque (sem peso p/tick)│ │   confiança (`trust`).    │ │   ostracismo comunitário. │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

---

## Eixo I: Detecção de Custos Indiretos e Destruição de Comuns (`conduct.js` / `moral.js`)

### 1.1 Destruição de Capital Agrícola e Solo Trabalhado

Quando um agente presencia outro realizando uma colheita prematura, destruindo a estrutura do solo arado (`plot.tilled`) ou pisoteando o cercado de um lote:

1. O observador calcula a **Perda de Capacidade Produtiva Indireta** ($\Delta K$):

   $$\Delta K = (\text{Custo de Trabalho para Arar/Cercar}) + (\text{Rendimento Futuro Esperado da Safra})$$

2. Se o observador tinha o hábito de colher naquele lote ou dependia daquele alimento, o infrator é imediatamente etiquetado com um incremento de Trapaça (`a.social.fraud += 0.35`) e a relação ganha um acréscimo de Rancor (`grudge += 0.40`).

### 1.2 Sobre-Exploração e Indução ao Colapso do Cardume

Quando um agente colhe peixes de um cardume ou armadilha e a sua ação reduz o estoque abaixo do limiar crítico de Allee ($14\%$):

1. Todas as testemunhas no raio de percepção (`150px`) registram o evento como **Vandalismo Ecológico dos Comuns**.
2. O infrator não é visto apenas como "alguém pescando", mas como o causador direto da fome futura da vila.
3. O custo moral de punir o infrator cai a zero, liberando o ostracismo ou agressão de retaliação sem penalidade moral para a testemunha.

---

## Eixo II: Engine de Aprendizado Causal Leve (*Lightweight Heuristic Correlation Engine*)

Para evitar que regressões estatísticas complexas desacelerem a simulação por tick, o aprendizado de causa e efeito utiliza uma **Matriz de Coincidência Eventual (`a.causalMatrix`)** atualizada apenas reativamente (baseada em choques/eventos).

| Contexto / Ação Observada | Consequência Observada | Sinal e Força ($\omega$) | Impacto na Decisão Futura |
|---|---|---|---|
| `Colheita_Prematura` | `Escassez_Alimentar` | Negativo ($\omega = -.8$) | Prioriza regras de cerca e marcação de trapaceiro. |
| `Pacto_Cerca_Respeitado` | `Safra_Completa` | Positivo ($\omega = +.7$) | Busca pactos de propriedade com vizinhos confiáveis. |
| `Sobrepesca_Limiar` | `Sumiço_Do_Cardume` | Negativo ($\omega = -.9$) | Exige quotas rígidas (`Conduct.lowfish`). |

### Mecanismo de Atualização Reativa (Zero Custo Ocioso)

```js
// Em conduct.js / knowledge.js — Executado APENAS quando ocorre um evento de impacto (choque)
function recordCausalEvent(agent, causeCategory, outcomeCategory, impactSeverity) {
  const M = agent.causalMatrix ??= {};
  const key = causeCategory + '->' + outcomeCategory;

  const currentVal = M[key] || 0;
  // Atualização Bayesiana Simplificada (Média Móvel Reativa)
  const learningRate = 0.25;
  M[key] = currentVal + learningRate * (impactSeverity - currentVal);

  // Calibra a sensibilidade a pactos e marcadores morais
  if (M[key] < -0.60) {
    agent.traitSensitivity[causeCategory] = Math.min(1.0, (agent.traitSensitivity[causeCategory] || 0.5) + 0.15);
  }
}
```

---

## Eixo III: Racionalização Contextual na Formação de Pactos (`social.js`)

A tomada de decisão ao buscar ou aceitar um pacto consulta tanto a Matriz Causal Leve quanto as Marcas de Trapaça acumuladas:

1. **Rejeição Automática a Trapaceiros:** se o agente $B$ possui `fraud > 0.40` na memória de $A$ (por ter pisoteado solo ou colapsado cardumes), $A$ rejeita qualquer pacto de reciprocidade simples (`aid`, `share`), propondo apenas pactos de cobrança / servidão / fiança (`vassal`, `collateral`).
2. **Busca Ativa de Pactos por Correlação:**
   - Se a `causalMatrix` de um agente correlaciona `Solo Pisoteado → Fome`, a utilidade para propor e assinar **Pactos de Cercamento Coletivo (`pact:fence`)** e Vigilância Comum sobe drasticamente.
   - Se correlaciona `Pesca no Limiar → Sumiço de Cardume`, a utilidade para propor **Quotas de Acesso Organizado (`pact:quota`)** ganha prioridade máxima na agenda social.

---

## Eixo IV: Estrutura de Código e Integração Módulo a Módulo

```js
// Integrado em conduct.js ao presenciar destruição ou sobre-exploração
function observeIndirectDamage(witness, offender, actionType, assetContext) {
  if (witness.id === offender.id) return;

  let damageSeverity = 0;

  if (actionType === 'trample_crop' || actionType === 'destroy_till') {
    damageSeverity = 0.75;
    recordCausalEvent(witness, 'destroy_land', 'scarcity', -0.8);
  } else if (actionType === 'collapse_fish_stock') {
    damageSeverity = 0.90;
    recordCausalEvent(witness, 'overfish', 'empty_river', -0.95);
  }

  if (damageSeverity > 0) {
    // 1. Incrementa o traço percebido de trapaça no infrator
    const rel = witness.social.getRelation(offender.id);
    rel.fraud = Math.min(1.0, rel.fraud + damageSeverity * 0.5);
    rel.grudge = Math.min(1.0, rel.grudge + damageSeverity * 0.6);

    // 2. Emite sinal moral público (CRED negativo / denúncia oral)
    Social.broadcastInfraction(witness, offender, actionType);
  }
}
```
