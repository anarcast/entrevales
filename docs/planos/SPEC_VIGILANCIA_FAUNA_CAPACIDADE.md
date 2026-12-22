# Especificação Técnica Auxiliar: Vigilância Policêntrica e Comercial, Ameaças Noturnas da Fauna e Limites de Capacidade Espacial — Entrevales

**Data:** 22/12/2026  
**Prioridade:** **🚨 P0 — EXTREMAMENTE PRIORITÁRIA** (precede toda a fila secundária: `#251`, `#255` e itens não-bloqueantes)  
**Complementa:** [`SPEC_REFORMA_ESTRUTURAL_MASTER.md`](SPEC_REFORMA_ESTRUTURAL_MASTER.md), [`SPEC_CONFLITOS_GUERRAS_DESESPERO.md`](SPEC_CONFLITOS_GUERRAS_DESESPERO.md), [`SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md`](SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md), [`SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md`](SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md), [`SPEC_PLURALIDADE_ENDOGENA_OSTROM.md`](SPEC_PLURALIDADE_ENDOGENA_OSTROM.md) e [`SPEC_INOVACAO_TECNICO_INSTITUCIONAL.md`](SPEC_INOVACAO_TECNICO_INSTITUCIONAL.md).  
**Escopo:** `guard.js`, `conduct.js`, `claims.js`, `lands.js`, `social.js`, `economy.js`, `nature.js`, `life.js`, `world.js`.  
**Tarefa no despacho:** **RE-14** em [`../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md`](../mensagens/2026-12-22-0126-gemini-reforma-estrutural-master.md).

---

## Visão Geral da Reforma Auxiliar

Esta especificação resolve três gargalos operacionais e ambientais críticos identificados no motor do Entrevales:

1. **Gargalo de Vigilância e Proteção de Ativos:** a vigilância restringia-se a abrigos, com alocações temporais ineficazes (~10% do tempo de trabalho/20 segundos por dia), deixando estoques vulneráveis na maior parte do tempo. Não existiam pactos funcionais de patrulha nem mercado de segurança privada.
2. **Ausência de Ameaças Noturnas Reais:** predadores (ursos, lobos e suçuaranas) não atacavam abrigos ou estoques expostos, e o frio noturno não punia o sono ao relento. Os agentes não tinham incentivo vital para construir abrigos coletivos fortificados, manter fogueiras acesas ou contratar rondas noturnas.
3. **Superlotação e Aglomeração Infinita em Células:** múltiplos agentes aglomeravam-se no mesmo tile (como a entrada de uma caverna) sem limite físico de capacidade ou fricção por adensamento.

```text
                                  ┌─────────────────────────────────────────┐
                                  │   ARQUITETURA DA REFORMA AUXILIAR       │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ EIXO I: VIGILÂNCIA        │ │ EIXO II: COMÉRCIO E       │ │ EIXO III: AMEAÇAS NOTURNAS│ │ EIXO IV: CAPACIDADE       │
│ GENERALIZADA E ESCALAS    │ │ PACTOS DE VIGILÂNCIA      │ │ E FAUNA ATRAÍDA POR CHEIRO│ │ ESPACIAL E FRICÇÃO        │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ • Proteção de qualquer    │ │ • Mercadores de Segurança │ │ • Ursos/Lobos atraídos    │ │ • Limite rígido por       │
│   bem/lote/celeiro/forja. │ │   (`labor:guard` pago).   │ │   por cheiro de alimentos.│ │   célula/caverna.         │
│ • Escalas rotativas de    │ │ • Pactos de vigilância    │ │ • Frio noturno e risco de │ │ • Penalidade de sono,     │
│   ronda (`watch_shift`).  │ │   mútua (`pact:watch`).   │ │   hipotermia ao relento.  │ │   doença e dispersão.     │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

---

## Eixo I: Reformulação do Mecanismo de Vigilância (`guard.js` / `conduct.js` / `claims.js`)

### 1. Diagnóstico do Gargalo

- **Escopo estrito:** o vetor `guards` cobria apenas abrigos (`shelter`), ignorando lotes agrícolas arados, celeiros de grãos, forjas, moinhos e rebanhos.
- **Tempo insuficiente:** a tarefa de vigilância alocava apenas uma fração fixa e isolada do tempo do agente; após poucos segundos, o guarda abandonava o posto para buscar comida, deixando o bem desprotegido ~90% do dia.

### 2. Solução: Vigilância Generalizada por Escalas (*General Watch Shifts*)

#### A. Extensão do Escopo de Proteção
Qualquer ativo territorial ou bem imóvel registrado em `lands.js` ou `claims.js` (caverna, celeiro comunitário, lavoura cercada, moinho, pasto ou forja) passa a aceitar uma **Escala de Vigilância (`watch_shift`)**.

#### B. Escalas Rotativas Coordenadas (`watch_shift`)
O conselho ou grupo organiza três turnos rotativos de 8 horas simuladas:

$$\text{Turnos} = \{\text{Manhã: } 06\text{h--}14\text{h}, \quad \text{Tarde: } 14\text{h--}22\text{h}, \quad \text{Noite: } 22\text{h--}06\text{h}\}$$

Com a escala preenchida, a cobertura do ativo atinge 100% de vigência temporal.

#### C. Dissuasão Total e Bloqueio de Furto Silencioso
Com guarda ativo no raio de `80px` do ativo:
- **Saque silencioso desativado:** chance de roubo sem detecção cai a zero.
- **Intercepção imediata:** tentativas de incursão acionam combate direto ou denúncia pública imediata (`Social.broadcastInfraction`).

```js
// Em conduct.js / claims.js
function isAssetProtected(s, asset) {
  if (!asset || !asset.guards) return false;

  const currentHour = (s.tick % 1440) / 60; // Hora simulada do dia
  const activeGuard = s.agents.find(a =>
    !a.dead &&
    asset.guards.has(a.id) &&
    Math.hypot(a.x - asset.x, a.y - asset.y) <= 80 &&
    isGuardOnDuty(a, currentHour)
  );

  return activeGuard ? { protected: true, guard: activeGuard } : { protected: false };
}
```

---

## Eixo II: Comércio de Segurança e Pactos de Vigilância (`social.js` / `economy.js`)

### 1. Pactos de Vigilância Recíproca (`pact:watch`)

Dois ou mais vizinhos com lotes ou abrigos adjacentes cooperam na segurança:
- **Mecanismo:** um agente vigia todos os lotes do bloco durante um turno, liberando os demais vizinhos para coleta e produção.
- **Redução de custo:** reduz em **66%** o tempo individual gasto em defesa, mantendo proteção integral do bloco agrícola.

### 2. Comércio de Segurança Privada (`labor:guard` / Guarda Pago)

Agentes ricos (patrões) ou celeiros comunitários contratam guardas de tempo integral:

```js
// Em social.js / economy.js (Proposta e execução do contrato de guarda pago)
function designGuardContract(s, patron, worker, asset) {
  return {
    kind: 'pact:guard_service',
    patronId: patron.id,
    workerId: worker.id,
    assetRef: asset.id,
    dailyWage: { item: 'grain', amount: 1.5 }, // Pagamento diário em rações
    shiftHours: [22, 6],                       // Turno noturno obrigatório
    enforcement: 'strict'
  };
}
```

---

## Eixo III: Ameaças Noturnas, Atraentes Olfativos e Preservação da Fauna (`nature.js` / `life.js`)

### 1. Diagnóstico do Gargalo

Anteriormente, ursos (`urso`) e lobos (`lobo`) vagavam como alvos passivos de caça: não atacavam cavernas, não eram atraídos por estoques de carne desprotegidos e o frio noturno não gerava risco de hipotermia.

### 2. Solução: Incursões Noturnas de Predadores e Hipotermia

#### A. Pluma Olfativa de Estoques (*Scent Trail*)

$$\text{AtratividadeOlfativa} = \sum (\text{CarneFresca} \times 1{,}5 + \text{Peixe} \times 1{,}8) \times (1 - \text{NívelCerca})$$

- **Ação dos predadores:** ursos e matilhas de lobos a até `400px` são atraídos durante a noite (20h–05h). Sem fogueira acesa ou guarda desperto, o predador invade a caverna, destrói os potes e ataca agentes dormindo.

#### B. Hipotermia Noturna ao Relento

$$\Delta \text{Saúde}_{\text{noite}} = -0{,}15 \times (1 - \text{TemperaturaAmbiente}) \quad \text{se dormindo fora de abrigo}$$

#### C. O Imperativo do Fogo e do Abrigo Coletivo
Predadores noturnos + hipotermia tornam o Fogo Comunitário (`hearth`) e o Abrigo Coletivo Fortificado requisitos vitais de sobrevivência.

```js
// Em nature.js / life.js
function updateNocturnalPredatorAI(s, predator) {
  const isNight = (s.tick % 1440) >= 1200 || (s.tick % 1440) <= 300;
  if (!isNight) return;

  // Busca Plumas Olfativas de carne desprotegida no raio de caça
  const unprotectedCaves = s.caves.filter(cave => {
    const stockFood = s.econ.foodOf(cave.stock);
    const hasFire = cave.hearth && cave.hearth.fuel > 0;
    const isGuarded = isAssetProtected(s, cave).protected;
    return stockFood >= 5.0 && !hasFire && !isGuarded;
  });

  if (unprotectedCaves.length > 0) {
    const target = unprotectedCaves[0];
    predator.targetSpot = { x: target.x, y: target.y };
    predator.state = 'raid_stock'; // Predador avança para invadir o abrigo
  }
}
```

---

## Eixo IV: Capacidade Espacial, Fricção e Prevenção de Aglomeração (`world.js` / `conduct.js` / `life.js`)

### 1. Diagnóstico do Gargalo

Múltiplos agentes podiam ocupar exatamente a mesma coordenada geométrica (mesmo tile ou entrada de caverna), gerando aglomerações irreais e impedindo expansão geográfica dos assentamentos.

### 2. Solução: Limites de Capacidade Física e Fricção de Superlotação

#### A. Capacidade Máxima de Ocupação (`spaceCapacity`)
- **Caverna rústica (Nível 1):** capacidade máxima = `4` pessoas.
- **Caverna expandida / cabana (Nível 2):** capacidade máxima = `8` pessoas.
- **Célula de entrada de galpão / tile de trabalho:** capacidade máxima = `2` pessoas.

#### B. Efeitos Fisiológicos e Sociais da Superlotação
Quando o número de agentes excede `spaceCapacity`:
1. **Penalidade de sono e descanso:** recuperação de estamina cai em **50%**.
2. **Contágio epidemiológico:** acelera transmissão de parasitas e doenças.
3. **Fricção e conflito interno:** `irritation += 0.05/min`.

#### C. Repulsão Espacial e Indução de Expansão e Migração

$$U_{\text{abrigo}} = U_{\text{base}} - 1{,}20 \times \max\left(0,\, \frac{\text{OcupantesAtuais} - \text{CapacidadeMáxima}}{\text{CapacidadeMáxima}}\right)$$

```js
// Em conduct.js / life.js
function evaluateShelterChoice(agent, cave, state) {
  const currentOccupants = state.agents.filter(a => !a.dead && a.cave?.id === cave.id).length;
  const maxCap = cave.capacity || 4;

  let utility = 1.0;

  // Penalidade de Superlotação em consider()
  if (currentOccupants >= maxCap) {
    const overcrowdRatio = (currentOccupants - maxCap + 1) / maxCap;
    utility -= 1.25 * overcrowdRatio; // Induz o agente a buscar ou erguer novo abrigo
  }

  return Math.max(-0.5, utility);
}
```

---

## Eixo V: Matriz Integrada de Incentivos e Testes Pareados

| Mecanismo | Disparo Físico / Ambiental | Resposta Comportamental dos Agentes |
|---|---|---|
| **Vigilância por Turnos** | Escalas rotativas de 8h e guardas remunerados com rações. | Proteção contínua de lavouras, celeiros e forjas sem janelas de vulnerabilidade. |
| **Ameaça Noturna da Fauna** | Ursos/lobos atraídos por carne; hipotermia ao relento. | Manutenção de fogueiras acesas, cercas e rondas noturnas. |
| **Capacidade Espacial** | Limite rígido por caverna; penalidade de sono e higiene. | Dispersão espacial, novas cabanas e expansão pelo vale. |

### Plano de Testes Pareados de Diagnóstico (`bancada.js`)

| Teste | Configuração da Simulação | Indicador Acompanhado | Critério de Sucesso Esperado |
|---|---|---|---|
| **Teste 1: Rondagem Noturna** | Pluma olfativa (10 carnes em abrigo desprotegido à noite). | Ataque de predadores vs. contratação de guardas. | Ursos atacam abrigos sem fogo; contratação de rondas noturnas. |
| **Teste 2: Dispersão Espacial** | 12 agentes aglomerados em caverna com capacidade 4. | Taxa de migração e novos abrigos. | Expansão para novas cavernas em $\le 10\text{ min}$. |
| **Teste 3: Pactos de Vigilância** | Bloco de 4 lotes agrícolas vizinhos sob ameaça de saque. | Assinatura de `pact:watch` e cobertura de turnos. | Escala rotativa cobrindo 100% dos turnos. |
