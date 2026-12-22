# Especificação Técnica de Pluralidade Endógena: Governança Policêntrica, Sanções Graduadas e Economia de Reparação — Entrevales

**Data:** 22/12/2026  
**Prioridade:** **🚨 P0 — EXTREMAMENTE PRIORITÁRIA** (precede toda a fila secundária: `#251`, `#255` e itens não-bloqueantes)  
**Complementa:** [`SPEC_REFORMA_ESTRUTURAL_MASTER.md`](SPEC_REFORMA_ESTRUTURAL_MASTER.md), [`SPEC_CONFLITOS_GUERRAS_DESESPERO.md`](SPEC_CONFLITOS_GUERRAS_DESESPERO.md), [`SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md`](SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md) e [`SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md`](SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md).  
**Escopo:** `social.js`, `polity.js`, `conselhos.js`, `conduct.js`, `life.js`.  
**Tarefa no despacho:** **RE-12** em [`../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md`](../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md).

---

```text
                                  ┌─────────────────────────────────────────┐
                                  │   MATRIZ DE PLURALIDADE INSTITUCIONAL   │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ CAMINHO 1: OSTRACISMO E   │ │ CAMINHO 2: REPARAÇÃO E    │ │ CAMINHO 3: DEFESA DE      │ │ CAMINHO 4: GOVERNANÇA     │
│ BOICOTE ECONÔMICO         │ │ WERGELD (GRAEBER)         │ │ PARENTESCO (SIMON HEß)    │ │ POLICÊNTRICA (OSTROM)     │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ • Reputação de trapaça    │ │ • Transmutação de dívida  │ │ • Retaliação descentrali- │ │ • Sanções graduadas       │
│   (`fraud > 0.40`).       │ │   de sangue em bens/trab. │ │   zada por clãs e famílias│ │   (alerta → multa →       │
│ • Bloqueio de trocas e    │ │   (`pact:wergeld`).       │ │   sem mediação estatal.   │ │   perda de uso → banimento│
│   uso do celeiro comum.   │ │ • Liquidação via estoque  │ │ • Dissuasão por rede de   │ │ • Resolução local por     │
│                           │ │   ou servidão por dívida. │ │   parentesco mútuo.       │ │   conselhos de vizinhos.  │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

---

## 1. As 4 Vias Endógenas de Ordem Social e Resolução de Conflitos

Em vez de uma trajetória única, o motor de decisão em `consider()` avalia quatro rotas institucionais alternativas. A rota que prevalecer em cada vila depende das condições materiais, da densidade de parentesco, da linguagem e dos ritos comunitários.

### Via 1: Ostracismo, Boicote Econômico e Retaliação Moral (Sanções Reputacionais)

Não é necessário ter polícias ou tribunais para punir um agressor ou ladrão. Se um agente violar uma norma ou roubar um vizinho:

1. **Contágio reputacional (`Social.broadcastInfraction`):** a vítima e as testemunhas transmitem a denúncia oralmente; o índice `fraud` do agressor sobe na memória do grupo.
2. **Boicote de mercados e caverna (`boycott` / `social.js`):** agentes recusam-se a realizar `barter` ou assinar pactos com o trapaceiro; o infrator perde o direito de dormir na caverna comum e de colher nas lavouras do grupo.
3. **Mecanismo de correção:** a fome e o isolamento extremo forçam o infrator a pedir perdão, pagar uma compensação ou se mudar para outra região como migrante/estranho.

### Via 2: Economia de Reparação Coasiana e *Wergeld* (`pact:wergeld` / Graeber)

1. **Transformação do rancor em dívida:** quando ocorre roubo, pisoteio de lavoura ou agressão física, `polity.js`/`social.js` não exige guerra ou vingança física. Se os agentes tiverem inteligibilidade linguística (`Lang.intel >= 2`), o agressor pode propor um **Pacto de Reparação (`pact:wergeld`)**.
2. **Moedas de liquidação de conflito:**
   - **Bens materiais:** transferência imediata de ferramentas (`tools`), sacos de grãos ou cabeças de gado.
   - **Serviço contratual:** o agressor aceita prestar `labor:wage` (trabalho sem salário por período determinado) para a vítima até quitar o dano.
3. **Efeito no sistema:** a dívida de sangue ou rixa (`s.feuds`) é encerrada assim que o contrato é assinado e cumprido, evitando colapso por guerras perpétuas.

### Via 3: Proteção de Parentesco e Dissuasão Descentralizada por Clãs (Simon Heß)

1. **Dissuasão de clã:** um agressor evita roubar membro de família grande por esperar retaliação de múltiplos parentes diretos (`Life.kin`), não apenas da vítima.
2. **Pactos exogâmicos de paz (`pact:wed` / `pact:alliance`):** agentes buscam parcerias conjugais cruzadas para evitar guerras entre clãs ou cavernas vizinhas.
3. **Efeito no sistema:** o risco de atacar quem tem muitos laços de parentesco torna a agressão desvantajosa sem necessitar de Estado formal.

### Via 4: Governança Policêntrica dos Comuns e Sanções Graduadas (Elinor Ostrom)

| Nível | Estágio da Infração | Mecanismo Institucional de Punição | Efeito na Autonomia do Agente |
|---|---|---|---|
| **1** | Primeira infração (ex.: sobrepesca leve) | **Advertência moral pública** em assembleia de vila. | Aumento do `stigma` individual; desutilidade moral temporária. |
| **2** | Reincidência moderada (ex.: colheita sem cerca) | **Multa em mantimentos** alocada no celeiro comum. | Transferência compulsória de **15%** dos estoques para o fundo comunitário. |
| **3** | Violação recorrente (ex.: destruição do solo) | **Suspensão de direitos de uso** por `N` minutos da simulação. | Bloqueio de acesso ao poço comum e às ferramentas coletivas. |
| **4** | Reincidência grave / calote de multa | **Ostracismo / expulsão** aprovado por votação de conselho. | Perda do título de membro do grupo; o agente torna-se *Outsider*. |

---

## 2. A Escolha Endógena da Via no Motor de Decisão (`consider()`)

$$U_{\text{mecanismo}} = f(\text{DensidadeDeParentesco},\, \text{Lang.intel},\, \text{Reify(ideol)},\, \text{RecursosDoInfrator})$$

```js
// Em social.js / polity.js — Avaliador de Resolução de Conflitos
function selectConflictResolutionStrategy(s, victim, offender, cause) {
  const kinDensity = getKinshipDensity(s, victim);
  const langLevel = s.lang?.intel || 1;
  const ideologyReification = Reify.level(s, victim.group, 'ideol:share').s;
  const offenderWealth = s.econ.foodOf(offender.stock);

  // 1. Se o agressor tem recursos e há linguagem desenvolvida: Rota do Wergeld / Reparação
  if (langLevel >= 2 && offenderWealth > 4.0) {
    return { strategy: 'propose_wergeld', utilityBonus: 0.85 };
  }

  // 2. Se a vila tem normas comunitárias reificadas (Ostrom): Rota de Sanções Graduadas
  if (ideologyReification >= 0.40) {
    return { strategy: 'apply_ostrom_sanction', utilityBonus: 0.95 };
  }

  // 3. Se a rede de parentesco for forte: Rota de Retaliação por Clã
  if (kinDensity >= 0.50) {
    return { strategy: 'clan_retaliation', utilityBonus: 0.70 };
  }

  // 4. Se o agressor for fraco e isolado: Rota de Boicote e Ostracismo
  return { strategy: 'boycott_and_stigma', utilityBonus: 0.60 };
}
```

---

## 3. Matriz de Síntese: Pluralidade Institucional Emergente

| Configuração Local | Mecanismo Dominante de Ordem | Resultado Institucional Emergente |
|---|---|---|
| **Alta densidade de linguagem e feiras** | Reparações patrimoniais e pactos de *wergeld* em tabuletas. | **Sociedade contratual e comercial** (crédito, dívidas e trocas ricas). |
| **Forte identidade comunitária/sacra** | Sanções graduadas, ritos de praça e governança de comuns. | **Comunidades autogestionadas de Ostrom** (sem Estado, conservação e apoio). |
| **Redes familiares fortes e dispersas** | Retaliação clânica e pactos de aliança matrimonial exogâmica. | **Sociedade de linhagem / clãs feudais** (alianças familiares e chefias tradicionais). |
| **Alta concentração de riqueza e armas** | Cobrança compulsória de impostos e força policial remunerada. | **Estado coercitivo centralizado** (estrutura militar e autoridade burocrática). |
