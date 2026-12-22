# Especificação Técnica Master de Reforma Estrutural — Entrevales

**Data:** 22/12/2026  
**Prioridade:** **🚨 P0 — EXTREMAMENTE PRIORITÁRIA** (precede toda a fila secundária: `#251`, `#255` e itens não-bloqueantes)  
**Escopo:** `reify.js`, `social.js`, `conduct.js`, `nature.js`, `agro.js`, `economy.js`, `life.js`, `queimadura.js`, `consignacao.js`, `ferraria.js`, `polity.js`, `estado.js` (e impactos em `estratos.js`, `conselhos.js`, `registro.js`, `technic.js`, `lands.js`).  
**Documento auxiliar:** [`SPEC_CONFLITOS_GUERRAS_DESESPERO.md`](SPEC_CONFLITOS_GUERRAS_DESESPERO.md) (Eixo de conflitos, desespero biológico e guerras — Item 8).  
**Despacho de tarefas:** [`../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md`](../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md).

---

## Visão Geral da Reforma

Esta especificação unifica as soluções para os 10 gargalos sistêmicos identificados no simulador Entrevales (`reify.js`, `social.js`, `conduct.js`, `nature.js`, `agro.js`, `economy.js`, `life.js`, `queimadura.js`, `consignacao.js`, `ferraria.js`, `polity.js` e `estado.js`).

A reforma elimina enxertos ad hoc e estabelece uma fundação coerente baseada na Economia dos Custos de Transação (Williamson/Coase), na Governança dos Comuns (Ostrom), na Reificação Antropológica (Godelier) e na Teoria da Decisão com Custo de Oportunidade e Horizonte de Escassez.

```text
                                  ┌─────────────────────────────────────────┐
                                  │   ARQUITETURA DA REFORMA INTEGRADA      │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ EIXO 1: REIFICAÇÃO        │ │ EIXO 2: COGNIÇÃO E        │ │ EIXO 3: ESCASSEZ E        │ │ EIXO 4: GOVERNANÇA        │
│ REFORMULADA (`reify.js`)  │ │ CUSTO DE OPORTUNIDADE     │ │ TRAGÉDIA DOS COMUNS       │ │ AGRÍCOLA E CERCA COASIANA │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ • A_OBS = 0,16            │ │ • Custo de Oportunidade em│ │ • Fator de Sombra Futura  │ │ • Trava Coasiana: Sem     │
│ • Filtro de Adultos       │ │   `consider()`            │ │   sobre Allee (14%)       │ │   cerca, sem plantio      │
│ • Impulsos CRED (+0,35)   │ │ • Regras sociais como     │ │ • Penalidade dinâmica por │ │ • Faixa de Proteção anti- │
│ • Difusão Coletiva        │ │   teto/piso de utilidade  │ │   depleção em `nature.js` │ │   incêndio em `life.js`   │
│ • Limiares (0.25, 0.40,   │ │ • Penalidade coercitiva   │ │ • Prioridade de Colheita  │ │ • Prioridade de Colheita  │
│   0.55)                   │ │   vinculada ao Estado     │ │   antes da expiração (9m) │ │   Urgente no `agro.js`    │
└────────┬──────────────────┘ └────────┬──────────────────┘ └────────┬──────────────────┘ └────────┬──────────────────┘
         │                             │                               │                             │
         └─────────────────────────────┴───────────────┬───────────────┴─────────────────────────────┘
                                                       │
                                                       ▼
                                      ┌─────────────────────────────────┐
                                      │ EIXO 5: INFRAESTRUTURA E PACTOS │
                                      ├─────────────────────────────────┤
                                      │ • Filtro Contextual de Pactos   │
                                      │ • Descentralização Comercial    │
                                      │ • Bootstrapping de Ferrarias    │
                                      │ • Domesticação em 3 Estágios    │
                                      └─────────────────────────────────┘
```

---

## Eixo 1: Reformulação Matemática e Operacional do `reify.js` (Item 1)

### 1.1 Diagnóstico do Gargalo

A curva assintótica $b.s += e \cdot (1 - b.s)$ utilizava constantes reduzidas ($A_{\text{OBS}} = 0{,}08$, $A_{\text{PEER}} = 0{,}12$, $A_{\text{KIN}} = 0{,}20$, $\text{DECAY} = 0{,}008$, $\Theta = 0{,}55$), gerando as seguintes taxas nominais:

- `group:<id>`: $A_{\text{OBS}} \times 0{,}2 = 0{,}016/\text{min}$ ($\sim 50\text{ min}$ de presença contínua para cruzar $0{,}55$).
- `state:<id>`: $0{,}024/\text{min}$ ($\sim 33\text{ min}$).
- `credit:fiat`: $0{,}032/\text{min}$ ($\sim 25\text{ min}$).
- `labor:*`: $0{,}020/\text{min}$ ($\sim 40\text{ min}$).

Além disso:

1. O método `learn()` propagava crença para apenas **1 laço por minuto em rodízio** (`ids[(R.turn + a.id) % ids.length]`).
2. A função `level()` dividia a crença acumulada pelo total de membros (`list.length`), fazendo com que crianças recém-nascidas com $s=0$ diluíssem continuamente a média do grupo.

### 1.2 Solução Matemática e Algorítmica

#### A. Recalibragem de Constantes e Impulsos Discretos por CREDs

```js
// Novas constantes calibradas em reify.js
const A_OBS  = 0.16; // Dobrado de 0.08 para acelerar o aprendizado observacional
const A_PEER = 0.18; // Elevado de 0.12 para reforçar contágio entre pares
const A_KIN  = 0.25; // Elevado de 0.20 para transmissão maternal
const DECAY  = 0.008;

// Impulso Discreto por Eventos de Alto Impacto (CREDs / Ritos públicos)
function bumpCRED(a, key, impactMultiplier = 1.0) {
  if (!a || a.dead) return;
  const B = a.instBelief ??= {};
  const b = B[key] ??= { s: 0, trust: 0.7, last: 0, old: 0 };
  const delta = (0.35 * impactMultiplier) * (1 - b.s);
  b.s += delta;
  b.trust = Math.min(1.0, b.trust + 0.05);
  b.last = S.tick;
}
```

Quando um agente participa de um ritual no templo (`didRitual`), assiste à aprovação de uma tabuleta de leis ou recebe ração de emergência do celeiro, ele recebe um impulso direto de `+0.30` a `+0.45` (base `0.35`).

#### B. Filtro de Adultos no Denominador em `level()`

```js
function level(s, scope, key) {
  // ... tratamentos preliminares ...
  let list;
  if (typeof scope === 'number') list = membersOf(s, scope);
  else if (scope && scope.r) list = s.agents.filter(a => !a.dead && Math.hypot(a.x - scope.x, a.y - scope.y) <= scope.r);
  else list = s.agents.filter(a => !a.dead);

  // CORREÇÃO: Filtra apenas adultos no denominador para evitar que recém-nascidos diluam a média institucional
  const adultList = list.filter(a => a.adult);
  if (adultList.length === 0) return { s: 0, n: 0 };

  let t = 0;
  for (const a of adultList) t += a.instBelief?.[key]?.s || 0;

  const out = { s: t / adultList.length, n: adultList.length };
  R?.cache.set(ck, out);
  return out;
}
```

As crianças continuam aprendendo com a mãe via `learn(a, mother, A_KIN)`, mas deixam de diluir a média política da comunidade.

#### C. Difusão Coletiva em Praças e Eventos Públicos

```js
// Dentro de minute(s, m) em reify.js
// Difusão espacial ampliada para ritos e assembleias públicas (raio de 120px)
for (const a of s.agents) {
  if (a.dead || !a.adult) continue;
  if (a.didRitual?.fire || a.didRitual?.shell || a.task?.kind === 'rite' || a.task?.kind === 'ritual') {
    const nearby = s.agents.filter(other => !other.dead && other.id !== a.id && Math.hypot(other.x - a.x, other.y - a.y) <= 120);
    for (const observer of nearby) {
      learn(observer, a, A_PEER * 1.5); // Aprendizado acelerado por observação direta do rito
    }
  }
}
```

Mantém-se o rodízio individual para a convivência diária informal; em ritos, banquetes e assembleias, a difusão vale para todos os presentes no raio social de 120px.

#### D. Escada Gradual de Limiares em `Reify.has()` / `Reify.stage()`

```js
const THETA_INFORMAL = 0.25; // Libera uso informal e ajuda mútua
const THETA_COLETIVO = 0.40; // Libera depósitos voluntários em celeiros e conselhos
const THETA_PLENO    = 0.55; // Libera coerção estatal, cartórios e reificação autônoma

function has(s, scope, key, theta = THETA_PLENO, k = 3) {
  if (s.cfg.reify === 0) return true;
  const L = level(s, scope, key);
  return L.s >= theta && (L.n === 1 || L.n >= k);
}
```

### 1.3 Efeito em Cadeia nos Outros Módulos

- **`estratos.js`:** o portão de reinvestimento do patrão (`Reify.has(s, b, 'labor:wage')`) cruza o limiar em 6 a 10 min de trabalho assalariado contínuo; o patrão reinveste em picaretas, forjas e expansão.
- **`conselhos.js`:** o fundo comum (`fund:<id>`) atinge reificação coletiva em `0.40` logo nos primeiros banquetes ou doações na praça, liberando redistribuição e segurança alimentar.
- **`registro.js`:** contratos gravados em tabuletas de argila sustentam memória jurídica de terras e dívidas entre gerações.
- **`polity.js` e `estado.js`:** `state:<id>` atinge autonomia, permitindo que a cobrança de impostos financie o salário real dos guardas e a aplicação efetiva das leis.

---

## Eixo 2: Motor de Custo de Oportunidade e Efetividade de Regras Sociais (Item 2)

### 2.1 Diagnóstico do Gargalo

As regras sociais em `social.js` inseriam apenas bônus aditivos marginais ($+0{,}12$ a $+0{,}45$) na utilidade de opções isoladas em `polity.js`. Como a tomada de decisão em `consider()` era dominada por `work()`, `travel()` e `V.f`, os bônus normativos eram irrelevantes.

### 2.2 Reforma da Cognição: Motor de Custo de Oportunidade

O avaliador de opções em `consider()` passa a calcular o **Custo de Oportunidade da Melhor Alternativa Não Escolhida**:

$$\text{UtilidadeLíquida}(A) = U(A) - \max\big(U(\text{ColetaEficiente}), U(\text{Descanso}), U(\text{TrabalhoÚtil})\big) - \text{CustoTempo}$$

```js
// Em conduct.js / economy.js (no laço consider)
function evaluateOptionsWithOpportunityCost(agent, options, state) {
  // 1. Calcula a utilidade bruta de cada opção disponível
  const rawEvaluations = options.map(opt => ({
    option: opt,
    rawU: calculateRawUtility(agent, opt, state)
  }));

  // 2. Identifica a melhor opção básica de subsistência/descanso (Linha de Base)
  const baselineUtility = Math.max(
    getBaselineGatherUtility(agent, state),
    getBaselineRestUtility(agent, state)
  );

  // 3. Aplica o Custo de Oportunidade e o Filtro Normativo Reificado
  return rawEvaluations.map(item => {
    const opt = item.option;
    let netU = item.rawU - (baselineUtility * 0.75); // Desconto do custo de oportunidade

    // Penalidade por Custo de Tempo em interações insignificantes (ex: spam de trocas)
    if (opt.kind === 'barter' && opt.perceivedGain < 0.25) {
      netU -= 0.60; // Invalida trocas de pequenas frações irrisórias
    }

    // Regras Sociais Iniciais atuam como Limiares Rígidos quando Coercitivas (Enforcement)
    if (opt.violatesRule) {
      const enforcementLevel = getGroupEnforcement(agent, state);
      const rulePenalty = 0.50 + (enforcementLevel * 1.50); // Penalidade estrutural, não marginal
      netU -= rulePenalty;
    }

    return { option: opt, utility: netU };
  });
}
```

---

## Eixo 3: Horizonte de Escassez e Prevenção da Tragédia dos Comuns (Itens 3 e 4)

### 3.1 Diagnóstico do Gargalo

Em `nature.js:23`, os cardumes possuem `max: 8`, `regen: .11` e `allee: .14`. Quando a população cai abaixo do limiar de Allee ($14\%$), o recurso entra em colapso irreversível. A cláusula `fishrush` suplantava a cláusula `lowfish`, fazendo os agentes pescarem até a extinção do cardume sem considerar a escassez futura.

### 3.2 Solução: Fator de Sombra Ecológica Futura

A utilidade percebida de extrair um recurso renovável incorpora uma penalidade dinâmica de depleção próxima ao limiar de Allee:

$$V_{\text{efetivo}}(r) = V_{\text{bruto}}(r) \times \left[1 - \exp\left(-\frac{\text{EstoqueAtual} - \text{AlleeThreshold}}{\text{AlleeThreshold}}\right)\right]$$

```js
// Em nature.js / conduct.js (no cálculo da utilidade de pesca e extrativismo)
function getResourceExtractionUtility(agent, resourcePool, state) {
  const currentStock = resourcePool.stock;
  const alleeLimit = resourcePool.max * resourcePool.allee; // Limiar de 14%

  // Se o recurso está próximo do colapso de Allee, a utilidade de extrair cai exponencialmente
  if (currentStock <= alleeLimit * 1.5) {
    const depletionRatio = Math.max(0, (currentStock - alleeLimit) / alleeLimit);
    const ecologicalDiscount = Math.pow(depletionRatio, 2); // Queda quadrática da utilidade de pesca

    // Ativa a utilidade de propor e respeitar Quotas (Conduct.lowfish / Ostrom)
    agent.perceivedScarcityThreat = true;
    return baseGatherUtility * ecologicalDiscount;
  }

  return baseGatherUtility;
}
```

---

## Eixo 4: Governança Agrícola Coasiana e Proteção de Lavouras (Item 5)

### 4.1 Diagnóstico do Gargalo

As plantações eram destruídas prematuramente por três caminhos:

1. **Incêndios em árvores próximas (`life.js:307` / `queimadura.js:45`):** zeravam `c.crop = null` e aplicavam `noPlantUntil` por 15 min.
2. **Destruição por animais sem cerca (`economy.js:446-451`):** se `c.fence < 1`, animais reduziam `growth -= 0.35` com 35% de chance por checagem.
3. **Expiração por demora na colheita (`economy.js:326`):** se a lavoura amadurecida não fosse colhida em até 9 min (`p.ripe > 9*FPM`), era apagada do mapa.

### 4.2 Solução Integrada de Governança Agrícola

#### Trava Coasiana de Plantio (Cerca Prévia Obrigatória)

```js
// Em agro.js / economy.js
function canInitiatePlanting(agent, plot, state) {
  const hasFence = (plot.fenceFrac || 0) >= 0.60;
  const hasLegalRecognition = Lands.getRecognition(state, agent, plot) >= 0.50;

  // Trava Coasiana: Impede o desperdício de sementes em terrenos de acesso aberto
  if (!hasFence && !hasLegalRecognition) {
    // Redireciona a tarefa do agente: Cercar primeiro, plantar depois
    return { allowed: false, recommendedTask: 'build_fence' };
  }
  return { allowed: true };
}
```

#### Faixa de Proteção Contra Incêndios (*Fire Buffer Zone*)

Antes de semear, os agentes realizam a varredura e remoção de vegetação seca e árvores inflamáveis em um raio de `120px` do lote agrícola, evitando o gatilho de `queimadura.js`.

#### Motor de Prioridade Urgente de Colheita

Lavouras que atingem `growth >= 1.0` ganham multiplicador escalonado de prioridade à medida que o tempo de expiração se aproxima:

$$P_{\text{colheita}} = P_{\text{base}} \times \left(1 + \frac{\text{tempoAmadurecido}}{9 \times \text{FPM}}\right)$$

---

## Eixo 5: Destravamento de Infraestruturas e Matriz de Barganha (Itens 6 e 7)

### 5.1 Filtro Contextual de Pactos e Fim do Spam Trivial (Item 6)

**Diagnóstico:** Em `designs(s, a, b)` (`social.js:1271-1361`), a lista de propostas sempre incluía opções simples (`aid`, `share`, `peace`, `inform`, `outgroup`, `boycott`), enquanto opções complexas exigiam pré-condições raras.

```js
// Em social.js (refatoração da função designs)
function designs(s, a, b) {
  const proposals = [];
  const materialNeed = evaluatePairMaterialContext(s, a, b);

  // 1. Desativa a inclusão cega de pactos triviais (aid/share) se não houver crise de fome ou parentesco
  if (materialNeed.hasScarcity) {
    proposals.push(designQuotaPact(s, a, b));
    proposals.push(designExchangePact(s, a, b));
  }

  // 2. Pactos de Trabalho e Vassalagem engatados por disparidade de capital
  if (materialNeed.patronCapitalSurplus && materialNeed.workerLaborAvailable) {
    proposals.push(designWageLaborPact(s, a, b));
  }

  // 3. Aplica Saturação de Utilidade em pactos triviais repetidos entre os mesmos agentes
  if (hasRecentTrivialPact(a, b, 'aid') && !materialNeed.inEmergency) {
    filterOutProposal(proposals, 'aid');
  }

  return proposals;
}
```

### 5.2 Descentralização e Correção do Comércio (`consignacao.js`)

**Diagnóstico:** Exigia simultaneamente mercado ativo, casa de tabuletas viva a $< 650\text{ px}$ com zelador vivo a $< 500\text{ px}$, relação mútua $> 0{,}3$, item não-alimentar, sobra de estoque $> 4 + \text{reserva}$, e comprador a $< 300\text{ px}$ sem o bem e com comida suficiente.

**Solução — Postos Avançados e Mercados Regionais:**

1. **Descentralização do Zelador:** escribas itinerantes com tabuletas móveis registram trocas sem exigir proximidade física fixa de $< 650\text{ px}$ da casa de tabuletas.
2. **Consignação de Alimentos Conservados:** incluir produtos processados de alta durabilidade (`sealed_jar`, `salted_meat`, `ration`).
3. **Agentes Mercadores Intermediários (`dutyPost: trader`):** adquirem produtos em lote no celeiro produtor e os transportam para o posto comercial, eliminando a exigência de encontro direto a $< 300\text{ px}$.

### 5.3 Bootstrapping da Casa do Ferreiro (`ferraria.js`)

**Diagnóstico:** Exigia `w >= 4` (com pedra) ou `w >= 7`, nenhuma oficina a $< 460\text{ px}$, `drive > 0.4` e sofria penalidade por capacidade ociosa.

```js
// Em ferraria.js / technic.js
function evaluateSmithyConstruction(s, agent) {
  const group = s.groups.find(g => g.id === agent.group);
  const patron = findWealthyPatron(s, group);

  // Se houver um patrão com excedente ou celeiro comunitário reificado (theta >= 0.40),
  // a comunidade/patrão financia a madeira (w) e pedra (s) necessárias para erguer a oficina.
  if (patron || Reify.has(s, group?.id, 'fund:common', THETA_COLETIVO)) {
    return { canBuild: true, bootstrapSupport: true };
  }

  return { canBuild: agent.stock.w >= 4 };
}
```

### 5.4 Domesticação em 3 Estágios (`economy.js`)

**Diagnóstico:** Exigia `SP.tame && tpen && seed >= 0.6` (cercado prévio + sementes raras), e animais domesticados destruíam lavouras sem cerca.

| Estágio | Condição e Insumos | Consequência e Instalação |
|---|---|---|
| **1. Atração (*Baiting*)** | Colocar isca/restos de comida em um ponto fixo no mapa (`bait`). | O animal aproxima-se e ganha familiaridade (`tameProgress += 0.20`). |
| **2. Peia/Laço (*Tethering*)** | Uso de Corda de Junco (`j`) em um animal amansado. | Contido individualmente em uma estaca sem exigir cercado completo imediato. |
| **3. Pastagem (*Pasture*)** | Construção do cercado demarcado em `lands.js`. | Alocado no cercado e conduzido pelo pastor (`dutyPost: herder`), impedido de circular sobre cultivos. |

---

## Eixo 6: Matriz de Diagnóstico e Plano de Testes Pareados

| Módulo | Alteração Principal | Teste de Validação Pareada | Métrica de Sucesso |
|---|---|---|---|
| `reify.js` | `A_OBS = 0.16`, filtro de adultos e impulsos CRED (`+0.35`). | Bateria de 15 min comparando vale com e sem ritos. | $\ge 4$ chaves institucionais cruzando $\Theta \ge 0{,}55$. |
| `conduct.js` | Custo de Oportunidade e penalidade coercitiva de regras. | Ensaio comparativo de 30 min em praça comercial. | Redução de $> 85\%$ em trocas insignificantes. |
| `nature.js` | Fator de desconto ecológico sobre o limiar de Allee (`14%`). | Ensaio de pesca intensiva em lagoa isolada. | Manutenção da biomassa de cardumes acima de `25%`. |
| `agro.js` | Trava Coasiana de Cerca Prévia e prioridade de colheita urgente. | Rodada agrícola de 60 min com seca e predadores. | Safras colhidas no prazo sem destruição por animais. |
| `consignacao.js` | Postos avançados, mercadores e comércio de conservas. | Teste de feira regional entre povoados distantes. | Volume de transações de consignação $> 0$. |
| `ferraria.js` | Bootstrapping por patronato e remoção de dupla idoneidade. | Bateria de industrialização inicial em 45 min. | Construção bem-sucedida da oficina e produção de forjas. |

---

## Síntese do Fluxo Unificado

| Componente | Modificação Aplicada | Resultado Prático na Simulação |
|---|---|---|
| **`reify.js`** | `A_OBS = 0.16`, filtro de adultos no denominador e impulsos por CREDs. | Instituições emergem em 5 a 10 minutos de prática comunitária. |
| **Cognição** | Motor de Custo de Oportunidade e Custo de Tempo em `consider()`. | Elimina trocas inúteis na caverna e induz tarefas de alto valor. |
| **Produção** | Governança Coasiana: investimento condicionado à segurança jurídica/cerca. | Agentes cercam e formalizam a posse antes de cultivar. |
| **Conflitos** | Desespero biológico + trava de liquidação de dívidas de sangue (ver [`SPEC_CONFLITOS_GUERRAS_DESESPERO.md`](SPEC_CONFLITOS_GUERRAS_DESESPERO.md)). | Guerras têm combates reais e exigem compensações para encerrar. |
