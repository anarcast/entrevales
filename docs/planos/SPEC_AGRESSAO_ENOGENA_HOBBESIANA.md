# Especificação Técnica Auxiliar: Calibragem da Matriz de Agressão Endógena e Transição Hobbesiana-Institucional — Entrevales

**Data:** 22/12/2026  
**Prioridade:** **🚨 P0 — EXTREMAMENTE PRIORITÁRIA** (precede toda a fila secundária: `#251`, `#255` e itens não-bloqueantes)  
**Complementa:** [`SPEC_REFORMA_ESTRUTURAL_MASTER.md`](SPEC_REFORMA_ESTRUTURAL_MASTER.md), [`SPEC_CONFLITOS_GUERRAS_DESESPERO.md`](SPEC_CONFLITOS_GUERRAS_DESESPERO.md) e [`SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md`](SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md).  
**Escopo:** `conduct.js`, `social.js`, `economy.js`, `life.js`, `polity.js`.  
**Tarefa no despacho:** **RE-11** em [`../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md`](../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md).

---

## Visão Geral

Esta especificação resolve a falsa paz inicial e a irrealidade do cálculo de agressão. A inibição da violência deixa de ser uma constante moral fixa herdada do código e passa a ser um mecanismo dinâmico e endógeno: no início da simulação (estado pré-institucional/Hobbesiano), o que impede um agente de roubar ou violentar outro é a **dissuasão física direta** (medo da reação, força do alvo, presença de aliados) e a **eficiência comparativa da coleta silvestre**.

```text
                                  ┌─────────────────────────────────────────┐
                                  │   ARQUITETURA DA AGRESSÃO ENDÓGENA      │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ EIXO I: COMPARAÇÃO        │ │ EIXO II: DISSUASÃO        │ │ EIXO III: OPORTUNISMO     │ │ EIXO IV: TRANSIÇÃO        │
│ DENSIDADE VS. ESFORÇO     │ │ FÍSICA HOBBESIANA         │ │ VULNERABILIDADE E SONO    │ │ HOBBESIANA-INSTITUCIONAL  │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ • Eff_coleta vs           │ │ • Freio moral inicial = 0.│ │ • Sono, isolamento e      │ │ • Transição do freio:     │
│   Val_estoque.            │ │ • Risco = Força do Alvo   │ │   fraqueza física elevam  │ │   Dissuasão Física →      │
│ • Escassez silvestre      │ │   + Aliados no Raio de    │ │   a utilidade do saque    │ │   Punição Estatal /       │
│   torna o saque racional. │ │   Visão (70px).           │ │   drasticamente.          │ │   Reputação Comunitária.  │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

---

## Eixo I: A Matriz de Decisão: Coleta Silvestre vs. Saque/Agressão (`economy.js` / `conduct.js`)

### 1. Diagnóstico do Problema Atual

No estado inicial do simulador, mesmo sem leis, polícias ou religiões reificadas, o motor aplica um `raidCost` moral elevado (`social.js:300`). Além disso, a utilidade da coleta silvestre é calculada isoladamente da facilidade de roubar um recurso concentrado.

O agente prefere andar `200px` para colher 1 unidade de fruto rústico em vez de tomar 20 unidades de comida estocadas na caverna desprotegida ao lado, porque o código trata o roubo como um desvio moral gravíssimo desde o tick zero.

### 2. Solução: Taxa de Eficiência Relativa de Insumos (*Density vs. Effort Ratio*)

O avaliador de opções em `consider()` passa a comparar a Taxa de Retorno do Trabalho Silvestre com a Densidade de Recursos Acumulados no Alvo:

$$\text{Eficiência}_{\text{coleta}} = \frac{\text{Rendimento Estimado da Fonte Silvestre}}{\text{Tempo de Deslocamento} + \text{Gasto de Estamina}}$$

$$\text{Atratividade}_{\text{saque}} = \frac{\text{Estoque Concentrado no Pote/Caverna}}{\text{Tempo de Incursão}} \times \text{ModuladorDeRisco}$$

- **Natureza abundante:** $\text{Eficiência}_{\text{coleta}}$ é alta e o risco físico do combate torna o saque desvantajoso.
- **Escassez local:** o tempo de caminhada e o rendimento da coleta pioram; o pote do vizinho torna-se um ativo de alta densidade, elevando a utilidade relativa do saque até superar a coleta pacífica.

---

## Eixo II: Dissuasão Física Endógena no Estado Pré-Institucional (`social.js` / `conduct.js`)

### 1. O Fator de Inibição Hobbesiano

Quando a reificação do Estado e das leis formais é nula ($\text{Reify}(\text{state}) < 0{,}25$), a penalidade moral/social abstrata é zerada ($raidCost_{\text{moral}} \approx 0$). A inibição de agressão é calculada exclusivamente via **Matriz de Dissuasão Física Direta**:

$$\text{RiscoFísico}(A \to B) = \text{clamp}\left(\frac{\text{Força}_B + \text{Armas}_B + \sum \text{Força}_{\text{aliados\_próximos}}}{\text{Força}_A + \text{Armas}_A + \sum \text{Força}_{\text{cúmplices\_próximos}}},\, 0.1,\, 3.0\right)$$

```js
// Em social.js (refatoração da função raidCost)
function raidCost(s, a, victim, site, pen) {
  const c = s.cfg;
  const stateReification = Reify.level(s, a.group, 'state:' + a.stateId).s;

  // 1. Fase Pré-Institucional: O freio moral/social abstrato é desativado
  // O agente só respeita a lei se houver Estado reificado; caso contrário, vigora o cálculo Hobbesiano
  const moralWeight = Math.min(1.0, Math.max(0, (stateReification - 0.20) / 0.35));

  // 2. Cálculo da Dissuasão Física Hobbesiana (Força e Aliados do Alvo no Raio de 70px)
  let physicalDeterrence = 0;
  if (victim && !victim.dead) {
    const victimArm = victim.toolTier ? victim.toolTier('spear') * 0.4 : 0;
    const victimPower = (victim.strength || 1.0) + victimArm;

    // Contabiliza aliados/parentes do alvo no raio de defesa física (70px)
    const nearbyDefenders = s.agents.filter(other =>
      !other.dead && other.id !== victim.id &&
      (other.group === victim.group || Life.kin(other, victim)) &&
      Math.hypot(other.x - victim.x, other.y - victim.y) <= 70
    );

    const defendersPower = nearbyDefenders.reduce((acc, def) => acc + (def.strength || 1.0), 0);
    const attackerPower = (a.strength || 1.0) + (a.toolTier ? a.toolTier('spear') * 0.4 : 0);

    physicalDeterrence = ((victimPower + defendersPower) / Math.max(0.5, attackerPower)) * 0.45;
  }

  // 3. Modulação de Penalidade Moral (só pesa em sociedades com normas reificadas)
  const baseMoralPen = (0.31 * c.pressure * (0.2 + a.trust) + 0.32 * c.altruism * a.solidarity) * moralWeight;

  return physicalDeterrence + baseMoralPen;
}
```

---

## Eixo III: Oportunismo Estratégico e Vulnerabilidade da Vítima (`conduct.js`)

| Estado do Alvo | Condição Fisiológica / Vigilância | Multiplicador de Atratividade do Saque |
|---|---|---|
| **Dormindo / Inconsciente** | `victim.task.kind === 'sleep'` em abrigo desprotegido. | **Risco físico reduzido em 80%.** Saque noturno altamente atrativo (`×2.4`). |
| **Isolado / Distante** | Sem aliados ou parentes no raio visual de `150px`. | **Dissuasão comunitária zera** (`×1.6`). |
| **Gravemente Ferido / PCD** | `victim.health < 40` ou lesão física grave (`Life.hurt`). | **Incapacidade de retaliação** (`×1.5`) sem rede de *care*. |

```js
// Em economy.js (avaliação de alvo para saque)
function getTargetVulnerabilityMultiplier(attacker, victim) {
  let mult = 1.0;

  // Alvo dormindo: grande oportunidade de roubo sem combate direto
  if (victim.task?.kind === 'sleep' || victim.asleep) {
    mult *= 2.4;
  }

  // Alvo isolado sem testemunhas
  if (victim.nearbyAlliesCount === 0) {
    mult *= 1.6;
  }

  // Alvo debilitado por fome ou ferimentos
  if (victim.energy < 25 || victim.health < 40) {
    mult *= 1.5;
  }

  return mult;
}
```

---

## Eixo IV: A Transição Dinâmica da Inibição (Hobbesiana → Estatal)

```text
                                  ┌─────────────────────────────────────────┐
                                  │   TRANSIÇÃO DA INIBIÇÃO DA VIOLÊNCIA    │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ FASE 1: HOBBESIANA        │ │ FASE 2: DEFESA COMUNAL    │ │ FASE 3: ESTADO E REIFICA- │ │ FASE 4: PAZ INSTITUCION-  │
│ (Sem Reificação)          │ │ E RETALIAÇÃO DE PARENTES  │ │ ÇÃO COERCITIVA            │ │ ALIZADA                   │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ Freio: Apenas dissuasão   │ │ Freio: Rancor acumulado,  │ │ Freio: Patrulha de guardas│ │ Freio: Culpa internaliza- │
│ física individual (força e│ │ dívidas de sangue e risco │ │ pagos com rações do       │ │ da, tribunal formal e     │
│ armas do dono).           │ │ de vingança da facção.    │ │ celeiro (`labor:guard`).  │ │ perda de cidadania.       │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

### Resultado Esperado na Simulação

1. **Início do jogo (Fase Hobbesiana):** agentes com fome não hesitam em roubar ou agredir vizinhos fracos/dormindo se a coleta silvestre for difícil. A agressão é uma ferramenta real de subsistência.
2. **Emergência de defesa:** o roubo frequente força as famílias a se reunirem na mesma caverna e construírem cercas em volta dos estoques para elevar a dissuasão física.
3. **Formalização da paz:** a constante ameaça de saques e rixas impulsiona a votação por guardas remunerados (`labor:guard`) e tabuletas de leis, transicionando a simulação para um regime de ordem pública autêntica.
