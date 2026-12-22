# Especificação Técnica Master de Inovação Técnico-Institucional — Entrevales

**Data:** 22/12/2026  
**Prioridade:** **🚨 P0 — EXTREMAMENTE PRIORITÁRIA** (precede toda a fila secundária: `#251`, `#255` e itens não-bloqueantes)  
**Complementa:** [`SPEC_REFORMA_ESTRUTURAL_MASTER.md`](SPEC_REFORMA_ESTRUTURAL_MASTER.md), [`SPEC_CONFLITOS_GUERRAS_DESESPERO.md`](SPEC_CONFLITOS_GUERRAS_DESESPERO.md), [`SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md`](SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md), [`SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md`](SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md) e [`SPEC_PLURALIDADE_ENDOGENA_OSTROM.md`](SPEC_PLURALIDADE_ENDOGENA_OSTROM.md).  
**Escopo:** `technic.js`, `registro.js`, `works.js`, `ferraria.js`, `conselhos.js`, `planejamento.js`, `estratos.js`, `economy.js`, `conduct.js`, `social.js`, `reify.js`.  
**Tarefa no despacho:** **RE-13** em [`../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md`](../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md).

---

## Visão Geral e Objetivo da Reforma

Esta especificação resolve a estagnação tecnológica, a ausência de escrita e a incapacidade de coordenação de longo prazo no simulador Entrevales (`technic.js`, `registro.js`, `works.js`, `ferraria.js`, `conselhos.js`, `planejamento.js`, `estratos.js`, `economy.js`, `conduct.js`, `social.js` e `reify.js`).

A reforma estabelece que as tecnologias não são meras ferramentas operacionais passivas, mas **dispositivos de redução drástica de custos de transação e custos de produção**. Além disso, resolve a falha de cooperação no investimento inicial de grande escala: através da integração de Crédito (`credit:fiat`), Fundos Comuns (`conselhos.js`), Trabalho Assalariado (`labor:wage`) e Casas de Registro (`registro.js`), os agentes passam a financiar coletivamente obras e tecnologias que nenhum indivíduo conseguiria erguer isoladamente.

```text
                                  ┌─────────────────────────────────────────┐
                                  │ ARCHITECTURA DE COORDENAÇÃO TECNOLÓGICA │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ EIXO I: MATRIZ DE         │ │ EIXO II: REDUÇÃO MATEMÁT- │ │ EIXO III: POOLING DE      │ │ EIXO IV: REVOLUÇÃO DAS    │
│ INVENÇÕES E CADEIAS       │ │ ICA DE CUSTOS (COASE/NORT)│ │ CAPITAL E COORDENAÇÃO     │ │ TABULETAS E ESCRITA       │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ • Taxonomia de invenções  │ │ • Mapeamento formal dos   │ │ • Financiamento coletivo  │ │ • Argila como suporte     │
│   (Preservação, Capital,  │ │   custos que cada tecnolo-│ │   via Fundos, Crédito/    │ │   cognitivo (`registro`). │
│   Infraestrutura, Cognição│ │   gia reduz no motor/tick.│ │   Tokens e Trabalho Pago. │ │ • Manuais de Receitas     │
│ • Árvore de Dependência   │ │ • Avaliação de VPL de     │ │ • Planos compartilhados   │ │   (`writeManual`/`study`) │
│   Tecnológica (DAG).      │ │   Trabalho em `consider()`.│ │   (`planejamento.js`).    │ │ • Imunidade à Perda Morte.│
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

---

## Eixo I: Mapeamento da Matriz de Invenções e Árvore de Dependência Tecnológica (DAG)

```text
[ NÍVEL 0: SUBSISTÊNCIA RÚSTICA ]
  (Coleta manual, pedra lascada, fogueira simples)
                 │
                 ▼
[ NÍVEL 1: TRANSFORMAÇÃO PRIMÁRIA ] ──► (Olaria/Argila Cozida, Salga/Defumação, Cercas Rústicas)
                 │
                 ▼
[ NÍVEL 2: PRESERVAÇÃO E REGISTRO ] ──► (Zeer Pots, Vasos Selados, Tabuletas de Argila, Pista/Estrada)
                 │
                 ▼
[ NÍVEL 3: CAPITAL FIXO DE ESCALA ] ──► (Moinhos de Pedra/Água, Silos Estanhados, Forjas/Alto-Forno)
                 │
                 ▼
[ NÍVEL 4: INFRAESTRUTURA COMPLEXA] ──► (Pontes de Pedra, Faróis, Redes Financeiras de Crédito, Leis Gravadas)
```

### Tabela Detalhada da Matriz de Invenções

| Invenção / Obra | Insumos e Requisitos Operacionais | Função Primária e Custo Reduzido |
|---|---|---|
| **1. Vasos e *Zeer Pots*** | Argila Cozida + Areia + Água (`a` + `w` + olaria). | **Reduz a deterioração alimentar a zero ($D=0$).** Viabiliza excedentes e feiras. |
| **2. Salga e Defumação** | Carne/Peixe + Sal Mineral (`m` + `l` + defumador). | **Transforma perecíveis em Rações ($R$).** Permite marchas e comércio de longo alcance. |
| **3. Tabuletas de Argila** | Argila Cozida + Estilete (`a` + `writing_system`). | **Reduz custo de memória e calote a zero.** Registra pactos, dívidas e manuais. |
| **4. Moinho de Pedra/Água** | 6 Pedras Talhadas + 4 Toras (`s` + `w` + engenharia). | **Reduz o tempo de moagem de grãos em 90%.** Gera renda por taxa (*banalité*). |
| **5. Silo Elevado Estanhado** | 10 Tábuas + 4 Blocos de Pedra (`w` + `s` + `bc`). | **Proteção total contra mofo e ratos.** Expande a capacidade do celeiro para 800 un. |
| **6. Forja e Alto-Forno** | 8 Pedras + Minério de Ferro + Combustível (`s` + `cm` + `fuel`). | **Permite ferramentas de ferro.** Multiplica produtividade agrícola e de corte. |
| **7. Torre/Farol de Vigia** | 8 Toras + Fogueira de Pedra (`w` + `hearth`). | **Reduz custos de monitoramento ($\gamma$).** Aumenta visão noturna e alerta invasões. |

---

## Eixo II: Redução Matemática de Custos de Transação e Produção (North/Williamson)

### 1. Redução de Custos de Transação

#### A. Custos de Medição e Informação Assimétrica ($C_{\text{info}}$)
- **Sem tabuletas:** pactos verbais sofrem decaimento de memória de $5\%/\text{min}$ (`registro.js:2409`) e desaparecem com a morte de qualquer parte.
- **Com tabuletas de argila (`p.reg.tb = true`):** taxa de esquecimento zerada; risco percebido de calote cai de $0{,}40$ para $0{,}05$, viabilizando empréstimos de grãos a juros baixos e contratos diferidos.

#### B. Custos de Vigilância e Aplicação da Lei ($\gamma$)
- **Sem cerca e torre:** proteger um lote exige presença contínua (`guard`), com alto custo de oportunidade.
- **Com cerca fortificada e torre de vigia:** $\gamma$ é reduzido em $80\%$; uma patrulha noturna cobre um assentamento inteiro de 8 cavernas.

#### C. Custos de Busca e Troca ($C_{\text{busca}}$)
- **Sem crédito/moeda:** trocas exigem dupla coincidência presencial (`barter`).
- **Com marcas de crédito gravadas (`credit:fiat` / `tokens`):** meio de troca diferido que circula entre terceiros.

### 2. Redução de Custos de Produção e Armazenamento

#### A. Taxa de Perda por Deterioração ($D$)
$$\text{Estoque}_{\text{final}} = \text{Estoque}_{\text{inicial}} \times (1 - D)$$
- Sem conservação: $D = 0{,}30/\text{dia}$ em celeiros expostos.
- Com *Zeer Pot* e Silo Estanhado: $D = 0{,}01/\text{dia}$.

#### B. Eficiência do Trabalho por Unidade de Rendimento ($L/Y$)
$$\text{TempoTrabalho}(\text{Farinha}) = \begin{cases} 12 \text{ ticks/unidade} & \text{(Pilão manual)} \\ 1{,}2 \text{ ticks/unidade} & \text{(Moinho de Pedra/Água)} \end{cases}$$

---

## Eixo III: Financiamento Coletivo de Capital (*Resource & Labor Pooling*)

### 1. Diagnóstico da Falha Anterior

Anteriormente, construir forja, moinho ou casa de tabuletas exigia que um único agente tivesse todos os insumos no próprio estoque (`agent.stock.w >= 7 && agent.stock.s >= 6`). Como ninguém acumulava tanto sozinho, as grandes obras nunca eram erguidas.

### 2. Solução: Projetos de Capital Compartilhado (`SharedProjects`)

```text
                                  ┌─────────────────────────────────────────┐
                                  │ CANAIS DE FINANCIAMENTO COLETIVO (POOL) │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ CANAL A: FUNDO COMUNITÁ-  │ │ CANAL B: NOTAS DE CRÉDITO │ │ CANAL C: PATRONATO E      │ │ CANAL D: TRABALHO         │
│ RIO (`conselhos.js`)      │ │ E PROMISSÓRIAS (`tokens`) │ │ SALÁRIOS (`labor:wage`)   │ │ VOLUNTÁRIO / MUTIRÃO      │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ O conselho da vila vota o │ │ O proponente emite marcas │ │ Um agente rico (patrão)   │ │ Vizinhos contribuem com   │
│ uso de pedras/madeira do  │ │ de crédito pagando os     │ │ financia os materiais e   │ │ horas de trabalho (`build`│
│ celeiro coletivo.         │ │ trabalhadores na obra.    │ │ contrata operários.       │ │ em troca do uso futuro.   │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

```js
// Em planejamento.js / works.js
function evaluateCollectiveCapitalProject(s, group, projectType) {
  const specs = {
    buildarchive: { w: 4, a: 5, s: 2, label: 'Casa de Tabuletas' },
    mill:         { w: 6, s: 8, a: 0, label: 'Moinho de Pedra' },
    smithy:       { w: 5, s: 6, cm: 4, label: 'Casa do Ferreiro' },
    silo:         { w: 8, s: 4, bc: 2, label: 'Silo Estanhado' }
  };

  const req = specs[projectType];
  if (!req) return null;

  // 1. Mapeia estoques somados do Fundo Comunitário + Líder + Membros voluntários
  const commonFund = s.funds?.find(f => f.group === group.id);
  const totalW = (commonFund?.stock.w || 0) + group.members.reduce((acc, id) => acc + (s.all[id]?.stock.w || 0), 0);
  const totalS = (commonFund?.stock.s || 0) + group.members.reduce((acc, id) => acc + (s.all[id]?.stock.s || 0), 0);
  const totalA = (commonFund?.stock.a || 0) + group.members.reduce((acc, id) => acc + (s.all[id]?.stock.a || 0), 0);

  // 2. Se a soma dos recursos do grupo atinge o requisito, aciona o Plano Coletivo
  if (totalW >= req.w && totalS >= req.s && totalA >= req.a) {
    return {
      canInitiate: true,
      action: 'plan_collective_construction',
      allocation: {
        fundContrib: extractFundShare(commonFund, req),
        laborAssignments: assignWorkerRoles(group, req)
      }
    };
  }

  return { canInitiate: false };
}
```

---

## Eixo IV: A Revolução das Tabuletas de Argila e Escrita (`registro.js`)

### 1. Diagnóstico do Gargalo da Escrita

Anteriormente, `buildarchive` dependia de uma trava rígida em `registro.js:5118` (`!(a.regDensity >= 5)` mais argila estocada). Como esses eventos raramente se alinhavam, as casas de tabuletas quase nunca surgiam, inviabilizando `writeManual` e `studyManual`.

### 2. Reformulação dos Gatilhos de Escrita e Memória Coletiva

#### A. Descoberta Endógena da Escrita (`writing_system`)
A escrita surge quando três fatores se alinham:
1. Inteligibilidade linguística (`Lang.intel >= 3`).
2. Pelo menos 3 pactos ativos ou receitas técnicas em uso.
3. Disponibilidade de argila moldável (`a > 0`) próximo a rios/cavernas.

#### B. Nova Função de Desejo de Construção de Cartório (`buildarchive`)

```js
// Em registro.js (refatoração do gatilho de criação de cartório)
function considerBuildArchive(s, agent, ctx) {
  if (s.cfg.registro === 0 || !agent.adult || agent.pregnant) return;

  const group = s.groups.find(g => g.id === agent.group);
  const hasWritingCapability = agent.writing_system || (s.lang?.intel || 1) >= 3;

  const activePacts = (s.pacts || []).filter(p => p && !p.dead && (p.a === agent.id || p.b === agent.id)).length;
  const techRecipesCount = Object.keys(agent.tech_recipes || {}).length;

  const desireVal = (0.25 * activePacts) + (0.35 * techRecipesCount) + (hasWritingCapability ? 0.40 : 0);

  if (desireVal >= 0.55) {
    const plan = evaluateCollectiveCapitalProject(s, group, 'buildarchive');
    if (plan && plan.canInitiate) {
      ctx.consider({ kind: 'buildarchive', site: agent.cave || agent, t: 0.5 }, desireVal);
    }
  }
}
```

#### C. Preservação Intergeracional via Manuais de Argila (`writeManual` / `studyManual`)

| Fase | Ação Mecânica no Código | Efeito no Sistema e Memória Coletiva |
|---|---|---|
| **1. Gravação (*Write*)** | Sábio executa `writeManual` na Casa de Tabuletas (`h.tablets`). | Receita gravada em tabuleta mantida (ex.: `op:calafetar`, `op:destilar`). |
| **2. Custódia (*Keeper*)** | O zelador da casa (`h.keeper`) preserva o acervo. | Sem decaimento de memória individual; sobrevive por 10.000 quadros. |
| **3. Aprendizado (*Study*)** | Jovem agente executa `studyManual`. | Adquire a receita instantaneamente sem acidentes empíricos. |

---

## Eixo V: Racionalidade Cognitiva em `consider()`: Avaliação de VPL Tecnológico

$$\text{VPL}_{\text{tecnologia}} = \sum_{t=1}^{N} \frac{\Delta \text{TrabalhoSalvo}_t + \text{PerdaEvitada}_t}{(1 + r)^t} - \text{CustoInvestimentoInicial}$$

```js
// Em economy.js / technic.js (Cálculo de utilidade para construção de bens de capital)
function calculateTechInvestmentUtility(agent, techType, state) {
  let savedLaborTicksPerMin = 0;
  if (techType === 'mill') savedLaborTicksPerMin = 8.5;
  if (techType === 'zeer_pot') savedLaborTicksPerMin = 6.0;
  if (techType === 'tablets') savedLaborTicksPerMin = 7.0;

  const discountRate = 0.05;
  const timeHorizon = 50;

  let netPresentValue = 0;
  for (let t = 1; t <= timeHorizon; t++) {
    netPresentValue += savedLaborTicksPerMin / Math.pow(1 + discountRate, t);
  }

  const sharedCost = getIndividualShareOfProjectCost(agent, techType);
  const finalUtilityBonus = (netPresentValue - sharedCost) * 0.12;

  return Math.max(0, finalUtilityBonus);
}
```

---

## Eixo VI: Harmonização com os Eixos da Reforma Master Anterior

1. **Reificação institucional (`reify.js`):** erguer uma Casa de Tabuletas ou Moinho aciona `bumpCRED(a, 'house:' + h.id, 0.40)`.
2. **Governança agrícola coasiana (`lands.js` / `agro.js`):** arado e irrigação só são construídos em solos reconhecidos e registrados em tabuletas (`p.reg.tb = true`).
3. **Pluralidade de conflitos (Ostrom / *Wergeld*):** leis gravadas em tabuletas ativam a Fase 4 da ordem institucional (multas e sanções graduadas automáticas).

---

## Plano de Testes Pareados de Validação Tecnológica

| Teste | Configuração da Simulação | Indicador Acompanhado | Critério de Sucesso Esperado |
|---|---|---|---|
| **Teste 1: Emergência da Escrita** | Vale com `Lang.intel >= 3` e 5 pactos ativos por 20 min. | Construção de Casa de Tabuletas (`m.buildarchive`). | $\ge 1$ cartório erguido com pactos gravados. |
| **Teste 2: Preservação de Manuais** | Morte induzida do único especialista que conhecia `op:destilar`. | Taxa de retenção via `studyManual`. | Preservação da receita no grupo pela leitura da tabuleta. |
| **Teste 3: Pooling de Capital** | Projeto de Moinho exigindo 6 pedras e 4 toras com grupo de 4 agentes. | Financiamento via Fundo Comunitário. | Conclusão conjunta em $\le 15\text{ min}$. |

---

## Síntese das Reformas Integradas

1. **Reificação reformulada (`reify.js`):** emergência orgânica em 5 a 10 min via impulsos CRED e filtro de adultos.
2. **Cognição coasiana e custo de oportunidade (`consider()`):** fim do spam de trocas inúteis e das aglomerações em cavernas.
3. **Horizonte ecológico (`nature.js` / Allee):** preservação dos comuns e combate à tragédia dos cardumes.
4. **Governança agrícola (`agro.js`):** cercamento prévio obrigatório e prioridade de colheita urgente.
5. **Pluralidade de conflitos (`polity.js` / Graeber / Ostrom):** *wergeld*, ostracismo, retaliação por clã e sanções graduadas.
6. **Agressão sob escassez (`social.js`):** saques e conflitos ativados por desespero biológico e dissuasão hobbesiana.
7. **Matriz tecnológica e escrita (`registro.js` / `works.js`):** financiamento coletivo de obras e preservação em tabuletas.
