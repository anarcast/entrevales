# Especificação Auxiliar: Conflitos, Desespero Biológico e Guerras — Entrevales

**Data:** 22/12/2026  
**Prioridade:** **🚨 P0 — EXTREMAMENTE PRIORITÁRIA** (precede toda a fila secundária: `#251`, `#255` e itens não-bloqueantes)  
**Complementa:** [`SPEC_REFORMA_ESTRUTURAL_MASTER.md`](SPEC_REFORMA_ESTRUTURAL_MASTER.md) (endereça especificamente o **Item 8** — Gargalo de Conflitos e Guerras).  
**Escopo:** `polity.js`, `social.js`, `economy.js`, `conduct.js`.

---

## Visão Geral e Fundamentação Teórica

Esta especificação auxiliar substitui o viés moral estático e a resolução diplomática precoce por uma Economia Teórica da Agressão sob Escassez Material baseada em modelos de *Survival Games* sob escassez severa de recursos, na Teoria da Vingança e Custo de Dissuasão (`Moral`/`Polity`) e na Economia dos Custos de Transação e Coerção Estatal (Williamson/North).

```text
                                  ┌─────────────────────────────────────────┐
                                  │   ARQUITETURA DE CONFLITOS E GUERRAS    │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ EIXO I: DESESPERO         │ │ EIXO II: REFORMULAÇÃO DE  │ │ EIXO III: REESTRUTURAÇÃO  │ │ EIXO IV: ESCALADA E       │
│ BIOLÓGICO (FOME)          │ │ `raidCost` E `regret`     │ │ DA MATEMÁTICA DE GUERRA   │ │ QUITAÇÃO DE DÍVIDAS       │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ • Módulo de Fome Crítica  │ │ • Atenuação exponencial do│ │ • Duração Mínima (10 min) │ │ • Fatores de Sangue       │
│   (E_inanição < 35).      │ │   Custo Moral por Fome.   │ │ • Fim do decaimento       │ │   (`bloodLock`) impedem   │
│ • Pressão da Inanição     │ │ • Incorporação da         │ │   passivo por tempo curto.│ │   paz imediata.           │
│   supera freios sociais.  │ │   Sobrevivência.          │ │ • Votação atrelada a perdas│ │ • Saques alimentam        │
│                           │ │                           │ │   e saques reais.         │ │   rixas (`s.feuds`).      │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

---

## Eixo I: O Mecanismo de Desespero Biológico e Supressão da Moralidade (`economy.js` / `social.js`)

### 1. Diagnóstico do Gargalo

No código original:

- `raidCost` (`social.js:300`) aplicava penalidade aditiva alta baseada em altruísmo, solidariedade e regras morais (`.31*c.pressure*(.2+a.trust) + .32*c.altruism*a.solidarity`).
- Em `economy.js:920`, a utilidade do saque era:

  $$U_{\text{saque}} = \text{chance} \times \text{gain} - \text{work} - 0{,}0027 \times \text{distance} - \text{regret} + \text{opp}$$

- **Gargalo matemático:** não existia nenhum termo que reduzisse `regret` ou `raidCost` quando a energia do agente caía para níveis críticos. A barreira moral pesava exatamente o mesmo para um agente saciado ou à beira da morte por inanição.

### 2. Solução: Fator de Desespero por Inanição (*Starvation Ratio*)

$$\Phi_{\text{fome}}(a) = \text{clamp}\left(\frac{35 - a.\text{energy}}{35},\, 0,\, 1\right)$$

Quando a energia do agente cai abaixo de $35\%$, a utilidade biológica de obter comida cresce enquanto a barreira moral internalizada sofre atenuação drástica.

#### Ajuste da Fórmula de `raidCost` em `social.js`

```js
// Em social.js (refatoração da função raidCost)
function raidCost(s, a, victim, site, pen) {
  const c = s.cfg;

  // 1. Fator de Desespero por Inanição (0 quando energizado, aproxima-se de 1 na fome extrema)
  const famineRatio = Math.min(1.0, Math.max(0, (35 - (a.energy || 50)) / 35));

  // 2. Modulador de Atenuação Moral: Fome crítica reduz o freio moral em até 85%
  const moralSuppression = 1.0 - (0.85 * Math.pow(famineRatio, 2));

  let basePen = (0.31 * c.pressure * (0.2 + a.trust) + 0.32 * c.altruism * a.solidarity) * moralSuppression;

  if (victim && victim.group >= 0 && a.group >= 0 && victim.group === a.group) {
    basePen *= 1.8 + (0.8 * c.pressure * (0.5 + (r?.opinion || 0.55)));
  }

  if (victim && Life.kin(a, victim)) basePen += 0.6 * moralSuppression;
  if (siteRule(s, 'peace', a)) basePen += (0.7 + 0.9 * c.pressure) * moralSuppression;

  pen = (pen + basePen) * moralSuppression;
  return Math.max(0.05, pen); // Mantém um piso mínimo residual de risco físico
}
```

#### Ajuste da Utilidade de Saque em `economy.js`

```js
// Em economy.js (no laço consider da ação 'raid')
function evaluateRaidOption(s, a, target, resourceKey) {
  const famineRatio = Math.min(1.0, Math.max(0, (40 - a.energy) / 40));

  // Bônus de Sobrevivência Crítica: a urgência biológica da fome adiciona utilidade direta ao saque
  const starvationSurplus = famineRatio * 1.85;

  // Atenuação do Arrependimento (Regret)
  const effectiveRegret = a.regret * Math.pow(1.0 - famineRatio, 2);

  const gainVal = s.econ.values(a)[resourceKey] || 0.3;
  const chance = calculateRaidSuccessChance(a, target);

  const netUtility = (chance * gainVal) + starvationSurplus - effectiveRegret - raidCost(s, a, target.owner, target, 0);

  return netUtility;
}
```

---

## Eixo II: Reestruturação da Matemática de Guerra e Término de Conflitos (`polity.js`)

### 1. Diagnóstico do Gargalo

No código original de `polity.js:263–287`:

- A duração mínima para avaliar o fim da guerra era de apenas **3 minutos** (`dur < 3`).
- A função `judge()` (`polity.js:270`) votava continuar a guerra com:

  $$u = 0{,}4 \cdot \frac{\text{feud}}{3} + 0{,}15 \cdot \text{loot} - 0{,}5 \cdot \text{mine} + 0{,}2 \cdot \text{theirs} - 0{,}08 \cdot \text{dur} + 0{,}3 \cdot \text{boldness} - 0{,}2$$

- Mesmo com zero mortes, o termo `-0.2` base somado a `-0.08 * dur` fazia os dois lados votarem por trégua quase imediatamente.

### 2. Diretrizes de Correção

- Elevar a duração mínima antes de votar trégua (`dur < 10` conforme o diagrama arquitetural acima).
- Remover o decaimento passivo prematuro por tempo curto em `judge()`.
- Vincular o voto de paz a perdas reais, saques e à trava de quitação de dívidas de sangue (`bloodLock` / `truceBloodLock`, já parcialmente coberta em `SPEC §33.2.2` / Issue `#11`).

> **Nota (22/12):** o restante do texto da especificação auxiliar de guerras foi truncado no envio original; completar os parâmetros exatos da nova fórmula de `judge()` e do Eixo IV antes de fechar a implementação de `RE-9` em `polity.js`.
