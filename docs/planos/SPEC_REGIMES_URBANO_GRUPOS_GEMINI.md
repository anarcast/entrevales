# Especificação Técnica Mínima — Reificação Institucional, Planejamento Urbano Real e Evolução de Grupos (`#193`)

> **Status:** Proposta de design (somente especificação — nenhum arquivo `.js` do motor foi alterado).  
> **Origem:** Pedido do usuário em 18/12/2026 (`COLABORACAO.md #193` e `#196`).  
> **Princípio de integração:** Reutilizar ganchos existentes (`conselhos.js`, `planejamento.js`, `social.js`, `polity.js`, `estado.js`, `lands.js`, `estratos.js`, `economy.js`), mantendo conservação `<= 1e-13`, flags `cfg.*` para desligar cada camada e **zero determinismo** (nenhum regime é escolhido de antemão).

---

## 1. Reificação Institucional Endógena (`a.instBelief`)

**Ideia:** Hoje `Conselhos.system`, rótulos de regime e padrões de pacto são apenas **medidores globais** passivos. Com `a.instBelief`, cada agente mantém seu próprio "medidor interno" heterogêneo sobre instituições locais. Quando o medidor sobe, o agente passa a tratar o padrão como um **ente autônomo ("exógeno")** em suas expectativas, planos e hábitos — criando reprodução institucional e histerese natural sem hardcode global.

### Estrutura de dados (por agente)
```js
// Em cada agente `a` (inicializado sob demanda para baixo custo de memória):
a.instBelief = {
  // chave -> { s: 0..1 (saliência/realidade percebida), trust: 0..1, lastMin: int, src: 'obs'|'grupo'|'pacto' }
  // Exemplos de chaves geradas dinamicamente (não lista fixa):
  //   'fund:<id>:plano', 'fund:<id>:fichas', 'fund:<id>:jfi', 'fund:<id>:livre'
  //   'credit:mutual', 'credit:fiat', 'credit:interest'
  //   'state:<id>', 'muni:<zoneId>', 'plan:zone:<id>', 'pact:<kind>', 'land:occ', 'land:rent'
};
```

### Atualização local (heterogênea por agente)
A cada minuto (ou ao observar evento relevante), cada agente atualiza apenas as chaves **visíveis no seu raio / grupo / pactos**:
- **Evidência local `e` (0..1):**
  - Participar ou testemunhar cumprimento/reunião/uso da instituição: `+α_obs` (`0.04–0.12`).
  - Pertencer a um grupo com alta adesão média à chave: `s += α_peer * (s_grupo - s)`.
  - Quebra grave / calote / flagrante de desvio / motim: `trust *= 0.65`, `s *= 0.85`.
  - Decaimento natural sem contato: `s *= 0.992`/min (lento para instituições muito antigas, rápido para recentes).
- **Limiar de reificação (`s >= θ_reify`, ex.: `0.55`):**
  - Abaixo de `0.30`: o padrão é só uma frequência fraca (agente decide caso a caso).
  - Entre `0.30` e `0.55`: agente considera como **expectativa provável**.
  - Acima de `0.55` (**ente reificado**): a instituição entra nos planos como **restrição/base estável** (ex.: aceitar marca de crédito sem checar histórico individual; respeitar zona urbana/feira mesmo sem fiscalização; esperar cobrança de tributo ou proteção municipal; transmitir hábito mais rápido para novatos e filhos).

### Efeito mensurável (e reversível)
- **Ganho de estabilidade:** reduz custo de decisão e atrito de coordenação (`tcost`) proporcionais a `s * trust`.
- **Histerese natural:** agentes antigos/centrais têm `s` alto; recém-chegados ou isolados têm `s` baixo e podem contestar ou ignorar.
- **Flag:** `cfg.reify = 0` desliga todo o efeito mantendo apenas o registro diagnóstico.

---

## 2. Planejamento Urbano com Ganhos Reais e Custos de Oportunidade (`planejamento.js`)

Hoje `planejamento.js` já possui zonas indicativas (`USES`), sementes evolutivas (`p.seeds`), `g.planner` (`g.members.length >= 5`), estradas planejadas (`p.roads`) e monumentos (`estátua`/`pirâmide`). Falta **pressão física real** quando há aglomeração e **múltiplos modos de decisão**.

### 2.1 Limite físico de aglomeração (custo de oportunidade de não planejar)
```js
// Por célula urbana ou hotspot (raio r_cell ~ 70 px):
cap = 10 + sum(obj.capBonus dentro da célula)
// onde: abrigo/casa +4..12, casa de comércio +12, barraca de feira +3, praça pavimentada +4
```
- Se `crowd = n_npcs / cap > 1`:
  - **Velocidade/eficiência:** multiplicador `1 / (1 + 0.35 * (crowd - 1))`.
  - **Risco sanitário:** soma `(crowd - 1) * 0.25` na dose de aglomeração em `health.js`.
  - **Conflito:** pequeno aumento de fricção/rancor (`+0.02 * (crowd - 1)`) em disputas locais.
- **Efeito:** centros densos (>10 NPCs) passam a ter **ganho econômico e sanitário real** para planejar zonas, construir prédios e pavimentar.

### 2.2 Novos equipamentos urbanos (compatíveis com `works.js` e `economy.js`)
| Equipamento | Objeto / campos mínimos | Ganho real no motor |
| --- | --- | --- |
| **Casa de comércio** | `{ kind:'tradepost', owner, group, capBonus:12, keeper:id\|null, consign:[{owner, k, qty, minPrice}] }` | Abriga mais NPCs no ponto de troca; permite deixar mercadoria em **consignação** com um mercador estacionado (`keeper`), com taxa pequena para o mercador/dono. Sinergia direta com **arbitradores** (`estratos.js`). |
| **Feira com barracas** | `{ kind:'market_area', stalls:[{ good:k, x, y, capBonus:3, owner }] }` | Barracas dedicadas por bem (`good`) reduzem custo de busca/transação (`searchCost * 0.5`) e aumentam convergência de oferta/demanda. |
| **Pavimentação de área (asfalto/calçamento)** | grade/polígono `{ kind:'pave_area', x, y, r, q, owner\|group }` | Diferente da trilha linear `pave`: melhora velocidade (`+25%`), carga transportada (`carroça`), drenagem/lama (`-50%` risco sanitário em chuva) e `capBonus: +4`. |

### 2.3 Múltiplos modos de decisão urbana (sem modo único)
Campo `zone.gov` / `muni.mode`, emergindo da estrutura política local:
1. **`assembleia`:** moradores/usuários votam traçado, taxa de obra e prioridade (baixa coerção, mais lento).
2. **`lider`:** chefe do grupo/Estado impõe zona e convoca obra (rápido, risco de baixa adesão se legitimidade cair).
3. **`delegado_assembleia`:** assembleia nomeia planejador urbano com mandato revogável (`g.planner`).
4. **`delegado_lider`:** líder ou prefeito nomeia equipe de planejadores (`team: [id1, id2...]`).
5. **`concorrente`:** múltiplos planejadores independentes desenham zonas/feiras concorrentes; sobrevive a de maior `adh * q` (usa o mecanismo evolutivo já existente em `planejamento.js`).

### 2.4 Política municipal dentro do Estado (`estado.js` + `planejamento.js`)
Quando um assentamento dentro de um Estado (`estado.js`) acumula `>= 12` moradores em raio `<= 320 px` **e** distância ao centro estatal `>= 450 px` (ou alta carga `C.load`):
- Pode emergir uma unidade **`muni`** ligada ao Estado (`{ id, stateId, mayorId, planners:[], budget, taxShare, zones:[], mode }`).
- **Prefeito (`mayorId`):** escolhido localmente (eleição ou nomeação estatal); atua como planejador urbano ou contrata planejadores na equipe, retendo parte local da taxa (`taxShare`) para obras urbanas (casas de comércio, feiras, calçamento, poço).
- **Flag:** `cfg.urbanReal = 0` desliga teto de 10 NPCs e novos equipamentos (mantendo `planejamento.js` clássico intacto).

---

## 3. Especialização Orgânica e Composição de Grupos (`social.js` + `polity.js`)

**Ideia:** Um grupo espontâneo nasce genérico (`kind: 'group'`). Ele pode ficar genérico para sempre **ou** se especializar conforme **a base causal real da união entre os membros** (medida continuamente nos últimos 20–30 min, nunca por rótulo imposto).

### Vetor de coesão por grupo (`g.basis`)
```js
g.basis = {
  kin: 0,      // fração de pares aparentados ou em cortejo/união
  craft: 0,    // fração de trabalho conjunto em ofício/ferraria/comércio
  defense: 0,  // fração de eventos de defesa, patrulha, captura ou guerra
  politic: 0,  // fração de votações, disputas de cargo, normas ou protestos
  place: 0     // concentração espacial (inverso do raio médio de moradia/uso)
};
```
- **Especialização emergente** (só ativa quando um eixo domina `>= 0.50` e `g.members.length >= minSize` por `>= 15 min`, e alimenta `a.instBelief`):
  - `kin` → **`clã`** (`minSize: 5`): prioriza herança, casamento, vingança/compensação e moradia próxima.
  - `craft` → **`guilda`** (`minSize: 4`): coordena aprendizado, oficinas (`ferraria.js`), preço/padrão e crédito mútuo entre oficiais.
  - `defense` → **`exército`** (`minSize: 4`): organiza alistamento, moral, patrulha e comando (`exercito.js`).
  - `politic` → **`partido`** (dentro de Estado/assembleia) ou **`movimento`** (fora/contra centro, `minSize: 4`): agrega votos, propõe mudanças constitucionais, organiza protestos/boicotes.
  - `place` → **`aldeia` / `assentamento` / `município`** (`minSize: 8`): foca em planejamento urbano, poço, feira, calçamento e segurança local.

### Fusão e subgrupos aninhados
- **Subgrupo (`g.parentId`):** um grupo pode existir *dentro* de outro (ex.: `guilda` de ferreiros ou `clã` dentro de uma `aldeia`; `partido` dentro de um `Estado`). O agente mantém `a.group` (principal/territorial) e `a.subgroups = []` (até 2 filiações funcionais — evita explosão combinatória).
- **Fusão (`merge`):** dois grupos com `parentId` compatível, fronteira próxima e baixa rivalidade podem se fundir quando o ganho esperado de coordenação supera a perda de autonomia (`coordCost` de Carson em `conselhos.js`).
- **Fissão real (corrige `#69`):** quando um subgrupo ou periferia rompe, **move efetivamente** `a.group` (e remove do antigo `g.members`), levando sua fração proporcional de estoque/dívida se não bloqueado por coerção.

---

## 4. Ordem de Implementação Segura (somente após circuitos a montante estabilizarem)

1. **Etapa 1 (baixo risco, só leitura/métrica):** logar `crowd` (NPCs/célula), `g.basis` e `a.instBelief` sem alterar decisões.
2. **Etapa 2 (teto físico + consignação):** ativar `cap = 10 + bonus` (`cfg.urbanReal`) + `tradepost` (reutilizando arbitradores).
3. **Etapa 3 (reificação ativa):** ligar `cfg.reify` em `social.js`/`conselhos.js`/`planejamento.js` com A/B em 6 sementes.
4. **Etapa 4 (municípios + subgrupos):** `muni` em `estado.js` + `a.subgroups` e fusão/fissão real.

## 5. Critérios de Aceitação (`PLANO_ACORDADO.md`)
- Conservação de bens `<= 1e-13` em todas as baterias (especialmente consignação e fusão/fissão).
- Com `cfg.reify = 0` e `cfg.urbanReal = 0`, comportamento idêntico à baseline.
- Nenhum tipo de grupo nem modo urbano se torna tendência geral em todos os presets (ex.: `aldeia`/`prefeito` só surge em adensamento; `guilda` só onde há ofício concentrado).

---

## 6. Lei de Say × Princípio da Demanda Efetiva (Keynes, Kalecki, Dillard e Gesell)

**Objetivo:** evitar `if (regime === 'keynesiano')`. O regime macroeconômico deve emergir continuamente de **uma chave comportamental** ligada a custo de carregamento da moeda (`decay`), incerteza (`a.instBelief`) e acesso a crédito.

### Ganchos já existentes no motor
- **`conselhos.js:433-440` (*Freigeld* de Gesell já embutido!):**
  - `C.tokens.set(a.id, (C.tokens.get(a.id) || 0) * .97 + t * (1 - tax))`
  - `C.pot *= .97` e `tokenTax = s.cfg.tokenTax ?? .15`
  - Esse decaimento de `3%/min` funciona exatamente como **taxa de carregamento (*demurrage*)** de Silvio Gesell (1916), penalizando entesouramento e mantendo a velocidade de circulação alta.
- **`conselhos.js:337-339, 448` (`federate`):** já conecta fundos horizontais (`jfi` ou `fichas`) a cada 6 ticks; permite evoluir `C.tokens` para *bons d'échange* do Banco do Povo de Proudhon (aceitação inter-grupos, taxa administrativa `tokenTax` ~`0.01`, crédito mútuo sem juros).
- **`estratos.js:51-54, 123, 384-396` e `regras.js:846`:** corrigir o descompasso `own < 1.2` vs `have >= 2.75` (`reinvest = 0` em `#74`) antes de acoplar `b.invest` à demanda agregada.
- **`economy.js:796-801` e `social.js:1598`:** créditos de terceiros já circulam como *fiat* (`#187`: 20%–57% do mercado, `trust` 0–0.02); corrigir `!issuer.dead` e `credRedeemV` em `moveToken`.

### Parametrização contínua
```js
// Por unidade monetária / sistema de fichas `m`:
//   decay: 0.97 (Gesell/Freigeld, sem entesouramento) ... 1.00 (moeda entesourável)
//   adminFee: 0.01 (Banco do Povo) ... 0.15 (fundo solidário C.pot)
//   reserveRatio: 1.0 (lastro integral em mercadoria) ... 0.0 (fiat puro)
```
1. **Economia planejada / sem dinheiro / *Freigeld* (`decay < 1.0`):** guardar ficha dá prejuízo → toda ficha recebida vira consumo ou cota no ciclo seguinte → **próximo da Lei de Say** (oferta financia demanda).
2. **Economia monetarizada com crédito (`decay ≈ 1.0`) e incerteza:** agentes retêm liquidez por precaução/especulação. Quando capitalistas (`estratos.js`) seguram liquidez em vez de gastar `b.invest`, cai o `b.profit` *dos demais* (**Kalecki:** *"trabalhadores gastam o que ganham, capitalistas ganham o que gastam"*), abrindo recessão/deflação com capacidade ociosa (**Princípio da Demanda Efetiva**).
3. **Banco do Povo (Proudhon / Dillard 1942):** zerar o prêmio de liquidez via *clearing* mútuo federado (`crédit gratuit`, taxa administrativa ~1%) reduz a retenção especulativa e reativa investimento sem estatizar as trocas.

---

## 7. Escada de Emergência Monetária, Bancos Centrais e Política Monetária

1. **Moeda-mercadoria e lastro:** notas de emissores com `!issuer.dead`, `redeem` confiável e reserva física em estoque (comida/ferramenta).
2. **Câmara de compensação (*clearinghouse*) / banco comercial:** casas de comércio (`tradepost`) ou grupos que concentram liquidez passam a aceitar notas mútuas e emitir crédito acima do lastro 1:1 (reserva fracionária emergente). Queda súbita em `a.instBelief` gera corrida bancária.
3. **Moeda estatal e banco central:** quando um Estado (`estado.js`) exige `st.tax` na própria nota (ou na de banco credenciado), a demanda tributária sustenta seu piso fiduciário.
4. **Instrumentos de política monetária** (todos com *trade-off* em inflação, `legit` e `a.instBelief`):
   - `reserveRatio` (reserva mínima / exigência de lastro);
   - taxa de juros / redesconto sobre crédito (`i`);
   - taxa de *demurrage* / selo (`decay`);
   - gasto anticíclico / obras públicas (`planejamento.js`: estradas, calçamento, feiras, armazéns) quando `b.invest` privado retrai.

---

## 8. Regulação Econômica no Capitalismo de Estado (`estado.js` + `regras.js:605`)

Expandir `estado.js:214-234` (`st.tax`, `st.asym`, *enforcers*, `legit`) com alavancas opcionais ativáveis conforme coalizão dominante, origem do Estado e carga burocrática (`C.load`):
- **Controle de preços (teto/piso) e racionamento:** generaliza `adminSales` (`regras.js:605`) no perímetro estatal.
- **Tarifas e taxas de passagem (*port-of-trade*):** tributo em trocas externo ↔ interno; protege oficinas internas ao custo de encarecer arbitragem.
- **Licenciamento e monopólios (barreira estilo Carson):** autorização para abrir `tradepost`, oficina, mina ou emitir crédito (sobe `asym` e cria renda monopolista).
- **Subsídios e crédito direcionado:** direciona parte de `st.tax` ou emissão estatal para `b.invest` de setores prioritários.
- **Tributação diferenciada por estrato:** altera `legit` entre proprietários, trabalhadores e mercadores, alimentando risco de motim (`splinter`).

---

## 9. Teoria dos Preços Sraffiana e Gravitação Endógena de Preços

**Papel dual no simulador:** a formulação de Piero Sraffa (*Production of Commodities by Means of Commodities*, 1960) unifica **dois estágios distintos** do Entrevales sem precisar de fórmulas incompatíveis:

### 9.1 Ponte matemática entre tokens de trabalho e preços de produção
Para $n$ setores com matriz técnica de insumos $A$, matriz diagonal de produto $B$ (ou $I$), vetor de trabalho direto $L$, salário $w$ e taxa uniforme de lucro $r$:
- **Com capital circulante:** $p = (1 + r)pA + wL$ (ou salários adiantados: $p = (1 + r)(pA + wL)$).
- **Com capital fixo e depreciação $\delta$:** $pA(\delta + r) + wL = pB$.
- **Caso-limite $r = 0$ (sem lucro / crédito gratuito):** $p = L(B - A)^{-1}$ — os preços coincidem exatamente com o **trabalho incorporado** (`lam(s,r)` em `conselhos.js`), base natural para regimes reificados de `fichas` e **Bancos do Povo** (Proudhon).
- **Redução a quantidades de trabalho datadas:**
  $$p_a = \sum_{n=0}^{\infty} w L_{a,n}(1+r)^n$$
  Quando $r$ torna-se positivo em economias capitalistas consolidadas, bens com cadeias produtivas mais longas/intensivas em capital divergem sistematicamente do simples tempo de trabalho direto+indireto.
- **Curva salário-lucro e vínculo monetário:** usando a mercadoria-padrão como numerário, $r = R(1 - w)$, em que $R$ é a taxa máxima de lucro. Como sugere o próprio Sraffa, o fechamento distributivo pode ligar a taxa de lucro normal à autoridade monetária/crédito: $r = i + \sigma$ (taxa básica de juros $i$ + prêmio de risco $\sigma$).

### 9.2 Gravitação endógena em desequilíbrio (nunca equilíbrio estático imposto)
Seguindo a literatura clássica/sraffiana de dinâmica *cross-dual* (**Duménil & Lévy, 1987**; **Boggio, 1992**; **Flaschel & Semmler**), os preços de mercado efetivos $p_m$ **não são forçados a igualar** os preços de produção $p^*$. Em vez disso, $p^*$ atua como um **centro móvel de gravitação**:
1. **Desequilíbrio de mercado:** para cada bem $j$, se a oferta trazida ao mercado fica abaixo da demanda efetual, $p_{m,j} > p_j^*$ (e vice-versa se houver excesso de oferta).
2. **Diferenciais setoriais de lucro:** cada setor/oficina realiza uma taxa efetiva de lucro $r_j$ que diverge da média $\bar{r}$ (ex.: `b.profit` em `estratos.js`).
3. **Mobilidade de capital e ajuste de escala:** capitalistas e produtores deslocam `b.invest` e mão de obra para setores com $r_j > \bar{r}$ e retraem onde $r_j < \bar{r}$ — expandindo a oferta dos setores mais rentáveis e puxando $p_{m,j}$ de volta em direção a $p_j^*$.
4. **Alvo móvel e não convergência exata:** como a técnica ($A, L$), a distribuição ($w, i$) e a incerteza mudam continuamente, $p^*$ se move e as taxas efetivas $r_j$ continuam oscilando dentro de um corredor (estabilidade *bounded*, não convergência rígida para um $r$ único).

### 9.3 Condições de ativação (evitar imposição precoce)
- **Fase pré-capitalista / escambo:** preços emergem exclusivamente de trocas locais, necessidade e poder de barganha (zero cálculo matricial imposto).
- **Regime reificado de `fichas` / Banco do Povo ($r \approx 0$):** o sistema estima $L(I - A)^{-1}$ (custos diretos+indiretos de trabalho) como referência contábil de troca justa.
- **Economia capitalista plena (taxa de lucro e concorrência estabelecidas):** ativa-se o cálculo diagnóstico de $p^*$ a partir da matriz empírica $(A, L)$ observada no mundo e da distribuição vigente ($w$ médio, $i$ monetário). Os agentes passam a enxergar $p^*$ via `a.instBelief` apenas na medida em que concorrência, mobilidade de `b.invest` e escrituração de custos (`registro.js`/casas de comércio) se consolidam.
- **Critério técnico:** manter `cfg.sraffa = 0` para desligar o cálculo de referência/gravitação; checar raio espectral $\rho(A) < 1$ antes de inverter $(I - (1+r)A)$ para evitar divergência numérica.

---

## 10. Personalidade Contratual de Entes Reificados, Mandatos e Obrigações Institucionais

**Ganchos existentes verificados:**
- **`social.js:137-145`:** `onSide`, `repOf`, `sideName` e `sideSize` já abstraem os lados de um pacto, mas hoje aceitam apenas indivíduo (`p.a`/`p.b`) ou grupo genérico (`p.ga`/`p.gb`), com `g.leader` fixo como representante.
- **`conduct.js`:** pactos e normas já compartilham a mesma gramática (`{verb, act, tgt, cond}`) e o mecanismo `MIRROR` (`:66-67`).
- **`registro.js:103-112`:** a casa de tabuletas já registra pactos (`p.reg`), audita faltas (`p.unrepaired`) e **compensa dívidas cruzadas** (`regNets`) — base direta de uma câmara de compensação (*clearinghouse*).

### 10.1 Descritor genérico de parte (retrocompatível com `p.a`/`p.b`/`p.ga`/`p.gb`)
Um ente só adquire capacidade de firmar pactos **em nome próprio** quando sua reificação local (`a.instBelief` médio dos membros/envolvidos) cruza o limiar `θ_reify` (ex.: `0.55`). Antes disso, compromissos seguem pessoais.

```js
side = {
  kind: 'agent'|'group'|'subgroup'|'fund'|'muni'|'state'|'bank'|'tradepost'|'federation',
  id,          // id do ente
  signerId,    // indivíduo que efetivamente assinou
  authMode,    // 'direto'|'assembleia'|'delegado'|'lider'|'colegiado'|'prefeito'|'gestor'
  mandateRef   // registro de voto/nomeação (ex.: tabuleta em registro.js)
}
```
Regras emergentes:
- **Continuidade após troca do assinante:** se o assinante morre ou é revogado, o pacto permanece no ente e passa ao sucessor (`repOf` resolve o representante atual).
- **Legitimidade do mandato (`binding`):** assinatura sem mandato válido (ex.: sem quórum em `assembleia` ou mandato expirado) até gera o pacto, mas com baixa adesão interna — alimentando contestação, queda de `legit` e desconfiança pessoal no assinante.
- **Patrimônio separado:** multas, dívidas, garantias e tributos institucionais debitam o caixa/estoque/reserva do ente (`C.pot`, tesouro municipal/estatal, reserva do banco), não apenas a mochila do indivíduo.
- **Trade-off `assembleia` × `lider`:** `assembleia` é mais lenta e cara (`coordCost`), mas gera maior `binding` e adesão; `lider` assina rápido, mas depende de `a.instBelief` na legitimidade dele.

### 10.2 Catálogo de obrigações e pactos institucionais (na gramática de `conduct.js`)
| Esfera / partes | Pactos e obrigações | Integração no motor |
| --- | --- | --- |
| **Governo geral ↔ local (`state` ↔ `muni`)** | Carta municipal (autonomia urbana), partilha de imposto (`taxShare`), repasse para obras, defesa vs. não-intervenção | Cláusulas `pay`, `allow`, `not:raid/tax`; quebra alimenta `splinter`/autonomismo |
| **Entre Estados (`state` ↔ `state`)** | Paz/fronteira, reconhecimento mútuo de moeda, tratado aduaneiro/comercial, aliança militar, extradição de devedores | Reusa `peace`/`guard`/`expedition`/`boycott` com `{kind:'state'}` + auditoria em `registro.js` |
| **Federações / Fundos (`fund` ↔ `fund`, `federation`)** | Socorro mútuo, aceitação cruzada de `C.tokens`, partilha de excedente, direito de saída (*free association*) | Liga ao `federate` (`conselhos.js:337-339`): `acceptToken`, `shareSurplus`, `not:blockExit`, `recallDelegate` |
| **Bancos / Câmaras / Banco do Povo (`bank` ↔ `agent`/`firm`/`state`)** | Promessa de resgate/lastro (`reserveRatio`), compensação multilateral (`clearing`), crédito mútuo ou com juros (`adminFee` vs `i`), reserva mínima | Generaliza `regNets` (`registro.js:103-112`); calote derruba `a.instBelief` e dispara corrida bancária |
| **Comércio, Guildas e Capital (`tradepost`/`guild`/`estratos`)** | Contrato de consignação (prazo, preço mínimo, taxa), licença/monopólio estatal, acordo salarial coletivo, padrão de qualidade/preço | Protege `keeper`/consignante (`SPEC §2.2`); violação vira falta auditável em tabuleta |
| **Urbanismo e Infraestrutura (`muni`/`group` ↔ moradores)** | Cota de obra/manutenção (poço, asfalto, feira, armazém), zoneamento e teto de aglomeração, limpeza/sanidade | Liga a `CHECKLIST_OSTROM_2A_POCO.md`: `do:maintain`, `not:obstruct`, `pay:fee`, punição graduada |
| **Deveres de Cargo (qualquer ente)** | Prestação de contas (`audit`), não desviar (`not:skim`), prazo de mandato, submeter gasto grande à assembleia, executar obra aprovada | Base contratual para `C.skim`/`C.entrenched` (`conselhos.js:250-283`) e revogação/*impeachment* |

### 10.3 Funil único de quebra e crise
Toda violação institucional cai no mesmo circuito de `p.unrepaired` → auditoria em `registro.js` → queda local de `a.instBelief` e `trust` → boicote, fissão real (`#69`), troca de delegado, motim (`splinter`) ou surgimento de banco/regime rival.

---

## 11. Auditoria de `registro.js`, Escrita como Pré-Requisito e Progressão Material (inspiração *Don't Starve*)

### 11.1 Diagnóstico exato de `registro.js` hoje
- **Custo:** `buildarchive` (`registro.js:39-44, 63-72`) exige `1.5` argila (`a`) + `1` madeira (`w`), `>= 5` pactos com cláusula `do`/`not` num raio de `600 px` (sem outra casa em `650 px`), e cobra até `0.06` comida por parte registrada (`:85-88`).
- **Efeitos reais hoje:**
  1. `p.reg && s.cfg.registro !== 0` soma apenas **`+0.4`** em `stake` (`conduct.js:200`).
  2. Auditoria a cada 5 min p/ dívida `> 0.3`: `grudge +0.4`, `observe(..., 1.2)` ao parceiro e `observe(..., 0.5)` a até 6 vizinhos em `280 px` (`registro.js:90-101`).
  3. Compensação **apenas bilateral** `regNets` (`X ↔ Y`, teto `1.5`, `:103-112`).
  4. Origem de Estado por escribas (`estado.js`).
- **Gargalos identificados:**
  - Não reduz `tcost`, busca nem prêmio de risco em transações futuras.
  - Não cria bem físico (`stock.tb`) — apenas incrementa `h.tablets++`, deixando desconectado o ganho informacional que conselhos esperam (`COLABORACAO.md:1866`).
  - Não compensa cadeias multilaterais (`X → Y → Z`).
  - Não impede esquecimento de pactos, nem preserva receitas/leis após morte ou migração.

### 11.2 Melhorias de utilidade nas tabuletas de argila
1. Reduzir `tcost` e exigência de familiaridade prévia em pactos registrados (`p.reg`).
2. Emitir/estocar item contábil ou sincronizar `h.tablets` com `stock.tb` em `conselhos.js` (para reduzir `C.load` e aumentar detecção de `C.skim`).
3. Memória persistente: pacto registrado não decai por esquecimento e sobrevive à morte do assinante (essencial para `SPEC §10`).
4. Evoluir `regNets` de bilateral (`X ↔ Y`) para multilateral (`X → Y → Z`).
5. Permitir cadastro escrito de terras (`lands.js`), censos fiscais (`estado.js`) e mandatos (`mandateRef`).

### 11.3 Escrita em 3 degraus (pré-requisito institucional endógeno)
1. **Marcas de contagem (*tally* em osso/madeira):** baratas, locais e frágeis; contam estoque e dívida simples.
2. **Tabuletas de argila (`registro.js`):** pesadas e fixas, mas duráveis; pré-requisito prático para cadastro de terras, censo fiscal, `mandateRef`, leis duráveis e *clearinghouse*/Banco do Povo.
3. **Suporte leve (papiro / junco / pergaminho):** portátil; destrava diplomacia à distância (`state ↔ state`), **manuais/receitas escritas** (conhecimento sobrevive à morte do inventor), plantas urbanas (`planejamento.js`) e notas de crédito/moeda escritural circuláveis longe do emissor.

### 11.4 Eixos de progressão material inspirados no *Don't Starve* (realistas)
Princípios reaproveitados (sem copiar fantasia): **estações de prototipagem**, **refino intermediário**, **conservação/preparo**, **medição ambiental** e **logística/defesa**.
- **Estações de prototipagem (`tinker`):** bancada/oficina de artefatos → oficina de mestres / casa de estudos (biblioteca). Estar próximo reduz custo/tempo de descoberta e preserva receitas.
- **Refino intermediário:** tábuas, pedra talhada, corda, tijolo cozido (`#190-#192`), carvão, papiro/tinta (alimentam cadeias produtivas e a matriz técnica $A$ de Sraffa em `SPEC §9`).
- **Conservação e preparo:** varal de secagem/defumador (alimento durável p/ expedições e comércio longo), panelão/forno coletivo (ganho calórico em lote), adega fresca/casa de gelo (reduz deterioração), apiário (mel + cera para selos de tabuletas/pactos).
- **Medição e mitigação ambiental:** marcador de estação/relógio solar, pluviômetro (antecipa seca/chuva/inverno para `conselhos.js`), valas de drenagem/quebra-vento/proteção contra incêndio.
- **Logística, defesa e urbanismo:** baú/armazém com tranca, muro e portão (madeira/pedra), calçamento de pedra (`+velocidade`), lanternas noturnas.

---

## 12. Língua → Ontologias (Viveiros de Castro / Naming Game), Troncos Religiosos e Ramificações Morais

**Princípio arquitetural:** língua, cultura, religião e moral são **domínios acoplados, mas distintos** (nunca o mesmo vetor). O modelo de referência já está em `lang.js` (`DIM = 8`, aglomerados contínuos, árvore genealógica `tree`, splits, fusões/híbridos, zonas cinzentas `langGray`, deriva e acomodação).

### 12.1 Língua moldando ontologias (Luc Steels *Naming Game* + Eduardo Viveiros de Castro)
- **Hoje em `lang.js`:** idioletos contínuos (`DIM = 8`) com `intel`, `known` (até 3 variedades), `cluster` (`T = 0.075`) e acoplamento unilateral com `Life.estrangement`.
- **Evolução proposta (`a.onto` acoplado a `a.lang`):** adicionar um pequeno vetor ontológico/lexical (inspirado no *Grounded Naming Game* de Steels & Loetzsch, 2012, e no **perspectivismo ameríndio / multinaturalismo** de Viveiros de Castro, 1998/2004/2012):
  1. `personhood_nonhuman` (0..1): do **naturalismo** ocidental (uma natureza objetiva, humanos separados dos animais) ao **perspectivismo/animismo multinaturalista** (animais, rios, árvores e espíritos também são *sujeitos* com ponto de vista próprio; relações humano↔fauna são sociais/diplomáticas, não mera extração).
  2. `kin_boundary` (0..1): amplitude de quem conta como "gente" (clã estrito → humanidade ampla → não-humanos inclusos).
  3. `agency_attribution` (0..1): atribuição de intencionalidade a eventos naturais (seca, raio, praga, doença).
  4. `time_mode` (0..1): tempo cíclico/mítico vs. linear/acumulativo.
- **Efeito real:** duas comunidades que falam línguas distantes tendem a divergir em `a.onto` — gerando **equívoco controlado** (traduzem o mesmo gesto/pacto como coisas distintas). Já quem tem `personhood_nonhuman` alto protege mata/fauna/água e trata caça excessiva ou desmatamento como ofensa social/espiritual; quem tem `agency_attribution` alto interpreta secas ou vitórias como sinal de entidades sobrenaturais.

### 12.2 Troncos religiosos, ramificações, sincretismo e institucionalização
Inspirado em **Harvey Whitehouse** (modo **imagístico** de ritos raros/intensos/pequena escala vs. modo **doutrinal** de ritos frequentes/hierárquicos/grande escala) e **Ara Norenzayan** (*Big Gods* — deuses moralmente interessados que viabilizam cooperação entre estranhos):

- **Espaço contínuo de religiosidade (igual ao `cluster` de `lang.js`):**
  Cada agente carrega `a.religVec` (ou filiação parcial em `a.beliefs`), gerando **troncos religiosos, cismas e sincretismos** (`s.relig.tree` com pais `[p1, p2]`, idêntico à árvore de línguas):
  - `pantheon` (0..1): animismo/politeísmo plural ↔ monoteísmo/divindade única (`Big God` moralizador).
  - `moralizing` (0..1): indiferente à ética humana ↔ vigilância moral sobrenatural sobre estranhos.
  - `proselytism` (0..1): fechada/local/clânica ↔ expansiva/missionária.
  - `ritual_mode` (0..1): imagístico/extático/horizontal ↔ doutrinal/repetitivo/codificado (dispara escrita em `registro.js`!).
  - `eco_sacred` (0..1): natureza como recurso profano ↔ mata/rio/bicho sagrado (proteção ecológica real).
  - `wealth_stance` (0..1): ascética/igualitária (combate desigualdade, redistribui) ↔ legitimação de hierarquia/riqueza.
  - `outgroup_stance` (0..1): tolerante/sincrética ↔ intolerante/guerra santa contra infiéis.
- **Entidades/deuses emergentes (`s.relig.deities`):** vinculadas a elementos que marcaram o grupo (seca, raio, fera, rio, ancestral, fogo, colheita). Influenciam decisões via tabu, rito propiciatório, sacrifício, incentivo ou proibição de hábitos.
- **Sincretismo e cisma:** encontro contínuo de duas religiões gera fé híbrida (dois pais em `tree`); divergência interna em `wealth_stance`, `ritual_mode` ou abuso do clero gera **heresia, motim religioso ou cisma**.
- **Especialização organizacional (acoplada a `g.basis` e `a.instBelief`):**
  - *Sacerdotes / Xamãs* (`temple.officiant` já existe!): evoluem de curandeiro/xamã local (perspectivista) para **hierarquia clerical** (com escrita + `ritual_mode` doutrinal), **concílios** ou **assembleias horizontais**.
  - *Dízimo e patrimônio do templo:* só quando institucionalizada/reificada (`SPEC §10` `side = {kind:'temple'|'church'}`), podendo acumular terra/celeiro (redistribuição antiga) ou combater desigualdade redistribuindo a pobres (`C.pot` religioso).
  - *Teocracia:* emerge apenas se uma hierarquia religiosa captura ou substitui as funções de `estado.js` (lei divina = lei estatal, tributo = dízimo).

### 12.3 Ramificações de sistemas morais, parentesco, culpa e tribunais
Desacopla a **moral** da **religião** e da **lei estatal**, reaproveitando `regras.js:43-63` (`a.reg.intern` / `guilt`), `conduct.js` e `polity.js:168-225` (`judge`, `blood`, `feuds`):
- **Eixos morais contínuos (também formam famílias/troncos e podem ficar tácitos ou se formalizar em `conduct.js`/tabuletas):**
  1. `basis`: reciprocidade/dano ↔ honra/parentesco ↔ pureza/tabu ↔ igualdade/comum ↔ dever/obediência.
  2. `kin_gender_ctrl`: grau de controle sobre casamento, cortejo, linhagem, herança e papéis de gênero (frouxo/bilateral ↔ estrito/patrilinear ou matrilinear).
  3. `sanction_mode`: **vingança privada / rixa de sangue** (`s.feuds`) → **compensação** (`s.pol.blood`) → **vergonha pública / ostracismo** → **culpa internalizada** (`Regras.guilt`) → **julgamento / tribunal formal** (`holderOf(s,g,'juizo')` + registro em `registro.js`).
  4. `codification`: tácito (só hábito e `a.reg.intern`) ↔ codificado em norma explícita ↔ escrito em tabuletas/leis de Estado/Igreja.
- **Reificação moral (`SPEC §1`):** sistemas morais muito consolidados entram em `a.instBelief` e passam a parecer "naturais/óbvios" aos agentes — mesmo sem fiscalização externa.

### 12.4 Acoplamento limpo (4 módulos distintos, 1 ecossistema)
- `lang.js` ↔ **Ontologia (`a.onto`)**: língua cria categorias e fronteiras; equívocos linguísticos mudam percepção de natureza e pactos.
- **Ontologia ↔ Religião (`relig.js`)**: `personhood_nonhuman` e `agency_attribution` alimentam animismo/politeísmo/deuses; escrita (`registro.js`) permite canonização doutrinal e monoteísmo de grande escala.
- **Religião ↔ Moral (`moral.js` / `regras.js`)**: `moralizing` e `wealth_stance` reforçam `guilt`, tabus e redistribuição — mas sistemas morais seculares/consuetudinários também evoluem sem deus moralizador.
- **Todos ↔ `a.instBelief` (`SPEC §1`) & `side` (`SPEC §10`)**: quando reificados, templos/igrejas, concílios, tribunais e ordens morais firmam pactos, cobram dízimo, julgam disputas e desencadeiam guerras ou revoltas.
- **Flags:** `cfg.religTree = 0`, `cfg.onto = 0`, `cfg.moralTree = 0` mantêm baseline intacta.

---

## 13. Colisão Física de Cercas/Muros e Ciclo Bidirecional Pacto ↔ Hábito Cultural ↔ Moral

### 13.1 Colisão física real de cercas e muros (`lands.js` + `works.js` + movimento)
- **Problema atual:** embora `lands.js:293` já diga *"fechou o cercado de uma terra, deixando uma abertura"* e `works.js:24, 35-36` aplique bônus defensivo (`s.walled`, `s.wallAt`), os agentes **atravessam qualquer ponto** da cerca ou do muro livremente.
- **Especificação mínima (flag `cfg.wallBlock = 1`, `0` desliga):**
  - Cada cerca fechada (`l.fenced`) ou muro (`f.wall > 0`) define um perímetro com **abertura/portão** (`gapAngle`, `gapWidth`, reaproveitando a abertura já narrada em `lands.js:293`).
  - No passo de movimento dos agentes e animais terrestres, se o segmento `(posAtual → posNova)` cruzar o perímetro **fora** da abertura, redirecionar o deslocamento pela borda (desvio tangencial até o portão) em vez de atravessar — com guarda anti-travamento (se preso por > N ticks, força passagem pelo portão mais próximo).
  - **Ganho sistêmico:** cria gargalos reais para defesa, vigília, portagens/tarifas *port-of-trade* (`SPEC §8`) e proteção física de hortas/rebanhos/celeiros.

### 13.2 Ciclo bidirecional: Pacto/Regra ↔ Hábito Cultural ↔ Julgamento Moral
- **Sentido 1 — Pacto/Regra efetivo → Hábito cultural (`a.cul` / `a.habits`):**
  - Quando um agente cumpre repetidamente um pacto/regra emergente que **realmente eleva seu bem-estar/segurança** (ex.: `deltaWelfare > 0` em `conduct.js` / `regras.js`), o peso cultural correspondente (`a.cul` ou mapa contínuo `a.habits[kind]`) sobe lentamente via média móvel (`h += α * (1 - h)`).
  - Acima de um limiar (ex.: `h >= 0.6`), o comportamento **se mantém como hábito tácito mesmo sem pacto ativo** — e se difunde via `Life.influence` (`life.js:36-45`) dentro da mesma cultura.
- **Sentido 2 — Hábito cultural → Julgamento moral modulado pela belicosidade:**
  - Quando uma cultura consolida um hábito forte (`h_cultura >= 0.55`), ver alguém que **não** o pratica gera reprovação moral (`observe` negativo / rancor / ostracismo / punição), cuja severidade escala com a **belicosidade e fechamento** da cultura (`bellicosity` derivado de `boldness` + `war` + `(1 - a.cul[5])` abertura a estranhos).
  - Culturas pacíficas/abertas tratam desvios apenas como excentricidade; culturas belicosas/fechadas transformam desvios de hábito em ofensa moral e gatilho de sanção ou conflito.
- **Sentido 3 — Hábito cultural → Pacto e regra explícita (caminho inverso):**
  - Hábitos já enraizados numa cultura (`h_cultura`) **reduzem o custo de transação (`tcost`)** e aumentam a chance de proposta e adesão (`Social.pactPreference` / `Regras.affinity`) — formalizando costumes pré-existentes em pactos, normas explícitas e leis escritas (`registro.js`) com muito menos atrito.
- **Flag:** `cfg.habitLoop = 0` desliga o ciclo bidirecional mantendo baseline intacta.

---

## 14. Lagos × Oceano × Construções, Travessias (`fords`), Barcos Coletivos e Exploração Marítima

### 14.1 Bugs confirmados no motor
1. **Lagos nascendo no oceano (`world.js:100`):** o gerador de lagos testa `if (rbank(x,y) < rx+90 || elev(x,y) > .55) continue;`, mas **não testa `seaBank(x,y)`** (distância ao oceano e ilhas). Correção mínima: adicionar `|| seaBank(x,y) < rx + 80` (e garantir que não caia dentro de ilha com `island(x,y)`).
2. **Construções e cercas sobre lagos (`lands.js`, `works.js`, `registro.js`, `planejamento.js`):** validar `fresh(x,y) > margem` / `lakeBank(x,y) > margem` na colocação de qualquer obra/casa/prédio e recortar/desviar o perímetro da cerca de fundos comuns em `lands.js` para nunca cruzar `lakeBank <= 0`.
3. **"Negócios azuis" no rio (`world.js:68, 72-85`):** não são pontes — são **`fords` (vaus)**, travessias rasas fixas criadas automaticamente na geração do mapa (`want = max(2, round(2.2*K))`, velocidade `0.42`). Para atender ao pedido do usuário: reduzir/desligar vaus automáticos (via `cfg.fords = 0` ou torná-los raros e naturais, só onde o rio é realmente estreito) e visualmente diferenciá-los de pontes.

### 14.2 Barcos maiores e exploração marítima com motivo real
- **Hoje:** `canoa` (`cn`, `economy.js:37`) já é fabricada com machado (`needTool: 'axe'`), mas é individual e as ilhas só têm **tartarugas** (`economy.js:373-374`). Não há incentivo econômico forte para atravessar o oceano.
- **Oceanos maiores e ilhas distantes (`world.js:37-49`):** ampliar `d0` (largura do canal entre continente e ilha) e `coastN`/margem oceânica (ou expor `cfg.oceanScale`), separando ilhas costeiras de **ilhas remotas**.
- **Embarcações em degraus:**
  1. `cn` (canoa individual, já existente): rio, lagoa e costa próxima.
  2. **Jangada / barco à vela (obra coletiva em `works.js`):** construído com madeira + tábuas + corda/tecido (sinergia com `SPEC §11.4`), tripulado por vários agentes juntos (expedição/comércio), maior velocidade e carga (`cargo`) para atravessar canais largos até ilhas distantes.
  3. **Cais / porto simples (`planejamento.js` / `works.js`):** ponto de embarque e depósito costeiro que reduz custo de viagem marítima e abre comércio de longa distância.
- **Recursos exclusivos de ilhas distantes (incentivo real):**
  - **Temperos / especiarias:** elevam valor calórico/satisfação e **preservação** de comida em estoque/viagem (ótimo bem de comércio e alto preço em feiras/arbitradores!).
  - **Obsidiana / metais ou minerais raros / sal marinho:** sal conserva carne/peixe (`SPEC §11.4`!); obsidiana ou minério raro gera ferramentas superiores e itens de prestígio.
  - **Conchas raras / corantes / ervas medicinais insulares:** alimentam cultura (`cul[0]`), roupas tingidas, remédios (`health.js`) e comércio inter-regional.
  - **Efeito em cascata:** ilhas com recursos raros tornam **barcos coletivos, expedições, casas de comércio costeiras (`tradepost`), tarifas *port-of-trade* (`SPEC §8`) e pactos comerciais/coloniais (`SPEC §10`)** organicamente vantajosos!

---

## 15. Flores/Invenções, Ornamentação Cultural de Construções, Postos Fixos, Conhecimento Espacial e Geografia/Biomas

### 15.1 Flores e cadeia de invenções (`nature.js` + `health.js` + `technic.js`)
- Adicionar **flores** como recurso por bioma (variação visual e sazonalidade em `nature.js` / `climate.js`), com múltiplas utilidades inventáveis em `technic.js`:
  - **Medicinais:** infusão, emplastro, unguento e remédio preparado (`health.js` — reduz duração/mortalidade de doença e recupera `hp`).
  - **Enfeites e ritos:** guirlandas, buquês, adornos de casa/templo (elevam `sat`, prestígio local e valor cultural `cul[0]`/`cul[1]`).
  - **Pigmentos e corantes:** tingimento de roupas, bandeiras (`g.banner`), estandartes de guerra e tintas para escrita em papiro (`SPEC §11.3`).
  - **Mel/cera (sinergia com apiário, `SPEC §11.4`):** flores próximas aumentam rendimento do apiário e produção de cera para selos de tabuletas.

### 15.2 Variedade e ornamentação cultural/religiosa de construções (`works.js` + `props.js` + `planejamento.js`)
- Ampliar repertório de obras (quartel/posto de guarda, campo de treino, oficina de tecelagem/cerâmica, biblioteca/casa de estudos, hospital/casa de ervas, mercado coberto, torre de vigia, santuário de bairro, jardim/praça).
- Permitir **enfeitar e diferenciar** construções já existentes via atributos visuais e culturais (`style: { cultureVec, religId, ornLevel, banner, flowers, pigment, roofMat }`), fomentados por cultura (`a.cul`), religião (`s.relig.tree`) e prestígio do grupo/governante.
- Ganho real: construções ornamentadas/tematizadas aumentam `sat`, coesão interna, atração de fiéis/moradores e força simbólica de `a.instBelief` (`SPEC §1`).

### 15.3 Especialização ↔ Governança ↔ Postos Fixos (`oficios.js` + `exercito.js` + `planejamento.js`)
- Entrelaçar especialização produtiva (`oficios.js` / `estratos.js`) com governança e desenho urbano (`planejamento.js`):
  - **Postos fixos com turno (`dutyPost`):** funções que exigem permanecer estacionado por `d` horas num ponto específico do mapa — ex.:
    - **Soldados/guardas** parados no **portão** do fundo comum ou da muralha (`SPEC §13.1`, cobrando pedágio/barrando invasores),
    - **Generais/instrutores** conduzindo **treino coletivo** de soldados em um campo/pátio designado (elevando moral e habilidade de combate),
    - **Mercador estacionado (`keeper`)** na casa de comércio (`SPEC §2.2`),
    - **Escriba** na casa de tabuletas (`registro.js`), **sacerdote** no templo (`temple.officiant`), **fiscal** na feira/portão.
  - Divisão do trabalho visível no espaço urbano: zonas residenciais, comerciais, rituais, produtivas e militares ganham ocupantes reais em horário de turno (em vez de todos vagarem igual).

### 15.4 Compartilhamento de conhecimento espacial (`a.know` + `lang.js` + `social.js`)
- Aproveitar `a.know` (já checado em `economy.js:624`) para os agentes **trocarem informações sobre pontos do mundo** durante encontros (moduladas por `Lang.intel`, confiança e pactos `inform`):
  - **Recursos encontrados:** minérios, argila, flores medicinais, cardumes, ilhas raras (`SPEC §14.2`).
  - **Locais ideais para migração e construção:** boa fertilidade, água próxima, baixa ameaça de predador/enchente, relevo favorável.
  - **Perigos e rotas:** áreas com feras, rixa/guerra, ponte/vau, portão seguro, casa de comércio.
- Cria **guias, exploradores, rotas comerciais consolidadas** e migrações coordenadas de grupos inteiros.

### 15.5 Matriz geográfica: relevo, clima, solo, vegetação e fauna (`world.js` + `climate.js` + `agro.js`)
Tornar explícito um perfil local `cellEnv(x, y)` (elevação/montanha, declive, fertilidade/tipo de solo, umidade/clima, densidade de vegetação, fauna local, distância a água doce/mar) com **vantagens e desvantagens reais** para cada obra e modo de vida:
- **Montanha / serra:** rica em minérios/pedra/defesa natural (bônus para fortalezas, torres e oficinas metalúrgicas); penaliza lavoura, carroças e estradas.
- **Várzea / solo fértil:** bônus grande em agricultura, densidade populacional e celeiros; vulnerável a cheia/enchente e disenteria sem drenagem/poço.
- **Floresta densa / selva:** abundante em madeira, ervas e flores medicinais (protege emboscadas/caça); dificulta transporte de carroça, construção ampla e pecuária extensiva.
- **Savana / campo aberto:** ideal para pastoreio, cavalaria/montaria, estradas rápidas e grandes feiras; pouca proteção natural contra ataques/vento.
- **Deserto / árido:** valoriza poços, irrigação, comércio de sal/rotas de caravana e habitações de argila/tijolo.
- **Costa / ilha:** pesca, sal marinho, cais/comércio marítimo e isolamento defensivo.
- **Efeito cultural:** cada ambiente favorece organicamente diferentes culturas, religiões (`s.relig.deities`, `SPEC §12.2`), regimes políticos e estilos arquitetônicos — sem determinismo rígido.

---

## 16. Energia, Eletricidade, Automação e Rotina/Sedentarismo Emergente em Civilizações Complexas

### 16.1 Escada energética, eletricidade e automação (`energia.js` + `agua.js` + `works.js` + `technic.js`)
**Pré-requisitos socioinstitucionais obrigatórios** (impede salto prematuro/determinista):
- Cadeias intermediárias maduras (`SPEC §11.4`: tábuas, pedra talhada, tijolo cozido, corda, carvão mineral/vegetal e metalurgia `bf`/`bc` já ativos em `technic.js`/`ferraria.js`).
- Preservação de conhecimento escrito / manuais e oficinas de mestres/biblioteca (`SPEC §11.3`, `§15.2`).
- Excedente produtivo estável + capacidade de investimento (`b.invest` em `estratos.js` ou orçamento de obras públicas em `estado.js`/`muni`/`conselhos.js`).
- Coordenação organizacional consolidada (`C.cap`, `a.instBelief` alto, rede urbana em `planejamento.js`).

**Escada tecnológica (amarrada a `cellEnv(x,y)` de `SPEC §15.5`):**
1. **Tração humana / animal** (já existente: `cavalaria.js` + carroça).
2. **Energia mecânica natural (pré-eletricidade):**
   - **Roda d'água / moinho hidráulico:** exige rio/correnteza (`rbank` próximo em `world.js` / valas de `agua.js`); automatiza moagem de grão, serra de tábuas e fole de forja.
   - **Moinho de vento (eólico mecânico):** rende mais em `campo`/`savana`/serra alta/costa (`cellEnv` exposição ao vento); reduz trabalho em regiões sem rio forte.
3. **Energia térmica / vapor:** queima carvão (`cm`/`cv`) + água (`agua.js`) + ferro (`bf`) em caldeira; independente de rio rápido ou vento, permite oficinas e bombeamento em áreas mineradoras/urbanas.
4. **Eletricidade e rede local (`powerGrid`):**
   - **Cobre (`bc`) + ferro (`bf`) + fonte rotativa** (turbina **hidrelétrica** em barragem de rio, turbina **eólica**, usina a **carvão/vapor** ou solar experimental em estágio tardio).
   - **Rede local de energia (raio de distribuição / linhas em `planejamento.js`):** mede `gen` vs `demand` por setor urbano; queda/sobrecarga exige manutenção por eletricistas/engenheiros (`dutyPost`, `SPEC §15.3`).
5. **Máquinas e automação:**
   - Oficinas mecanizadas, forja elétrica/fole automático, bomba d'água elétrica (irrigação e saneamento em `agua.js`), moinho/panificação contínua, **iluminação pública elétrica** (zera `darkness` em ruas/praças iluminadas, derrubando ataques noturnos e estendendo turnos de trabalho/comércio/estudo!).
   - **Efeito econômico:** multiplica produtividade do trabalho (alterando a matriz técnica $A, L$ de Sraffa em `SPEC §9`!), libera tempo livre maciço e concentra poder em quem controla usinas, barragens, minas de cobre/carvão e a rede.

### 16.2 Comportamento organizado, rotina e sedentarismo emergente (sem hardcode!)
**Objetivo:** dentro de civilizações grandes e bem coordenadas — sejam **Estados coesos, democracias, ditaduras ou federações consolidada** — os membros devem parecer naturalmente **menos erráticos, mais planejados, mais sedentários e mais previsíveis** do que agentes fora delas.

**Três mecanismos 100% endógenos que geram esse contraste sem `if (civilizado)`:**
1. **Economia de trabalho e ócio estruturado:** com poços, estradas/calçamento, moinhos, feiras, conservação de comida e máquinas/energia, o tempo diário gasto em sobrevivência imediata (`energy`/`food`) despenca. A sobra vai para **papéis especializados, cargos fixos (`dutyPost`), pesquisa em biblioteca, comércio, arte, ritos e política**.
2. **Acoplamento espacial (sedentarismo orgânico):** moradia própria/alugada, terra cercada (`lands.js`), muralha/portão (`SPEC §13.1`), oficina fixa, `tradepost`, casa de tabuletas e rede elétrica elevam o **custo de oportunidade de abandonar o território**. Os deslocamentos viram ciclos previsíveis (`casa ↔ posto ↔ feira ↔ templo ↔ praça`).
3. **Planejamento mais longo e menor variância (`a.instBelief` + contratos + turnos):** fora de grandes estruturas, o agente decide a cada minuto por urgência imediata (coletar, fugir, vagar). Dentro de uma civilização reificada (`a.instBelief >= 0.55`), **salários, `planOrder`, mandatos, horários de turno e leis estáveis** estabilizam o horizonte de decisão — reduzindo escolhas aleatórias e fazendo os cidadãos agirem de modo visivelmente mais coordenado e "menos livre" (presos a rotinas, regras, impostos, turnos e infraestrutura).
- **Flag:** `cfg.energy = 0` desliga usinas/rede elétrica/automação; o contraste de rotina/sedentarismo emerge automaticamente quando `cfg.reify`, `dutyPost` e infraestrutura urbana estão ativos.

---

## 17. Arquitetura de Ativação por Reificação (*Reification-Gated Modules*)

**Princípio-mestre (resolve ruído cognitivo, custo de CPU e anacronismo):** não tentar endogeneizar todo o mundo moderno desde o minuto 0. Em vez disso, **cada camada complexa do simulador permanece dormente até que o padrão de base se reifique** (`a.instBelief` médio do grupo/região `>= θ_reify`, ex.: `0.55`, com suporte mínimo `n_agentes >= k`). Isso é diferente de *hardcode* determinista: o sistema não decide *qual* regime nasce, apenas **libera os mecanismos correspondentes à medida que os agentes realmente passam a conceber e reproduzir aquela instituição**.

### Mapa de portões de reificação (`gate`)
| Camada / mecanismo dormente | Portão de reificação (`a.instBelief` / condição real) | O que passa a existir *somente depois* |
| --- | --- | --- |
| **Vouchers / `fichas` / `jfi` (`conselhos.js`)** | Fundo comum reificado (`fund:*`) + recorrência de troca/contribuição solidária ou escrita (`tally`/tabuletas) | Só então membros passam a *cogitar* vouchers de trabalho (Cockshott), iteração participativa (Apolito/Albert & Hahnel) ou `federate` horizontal (Proudhon/Carson) |
| **Banco do Povo / crédito mútuo** | Oficinas/fundos autônomos reificados + `fichas`/`credit:mutual` + `registro.js` | Compensação multilateral (`regNets`), *bons d'échange*, `adminFee` ~1% e `decay` parametrizado |
| **Reinvestimento capitalista & Sraffa (`estratos.js`, `§9`)** | Relações de propriedade/salário/mercado reificadas (`land:rent`, `labor:wage`, `market:price`) + escrituração | `b.invest` sofisticado, cálculo de taxa de lucro setorial $r_j$, preços de produção $p^*$ e gravitação *cross-dual* |
| **Finanças complexas / Banco Central (`§7`)** | Circulação de crédito fiduciário (`credit:fiat`) + `tradepost` / câmara + (p/ BC) Estado reificado (`state:*`) | Reserva fracionária, corrida bancária, taxa de juros/redesconto `i`, reserva mínima e gasto anticíclico |
| **Capitalismo de Estado & diplomacia (`§8`, `§10`)** | Estado consolidado (`state:*` reificado) + escrita/mandatos (`mandateRef`) | Controle de preços, tarifas *port-of-trade*, licenciamento/monopólios, pactos `state ↔ muni` e `state ↔ state` |
| **Igreja, dízimo, tribunais e teocracia (`§12`)** | Tronco religioso (`relig:*`) ou ordem moral (`moral:*`) reificado | Clero hierárquico/concílios, cobrança de dízimo, tribunais formais (`juizo`), pactos em nome do templo e eventual captura de `estado.js` |
| **Eletricidade e automação (`§16.1`)** | Civilização/oficina complexa reificada + metalurgia `bf`/`bc` + manuais escritos/biblioteca + excedente | Roda d'água → moinho → vapor → `powerGrid` (hidrelétrica/eólica/térmica) e iluminação pública |

### Benefício duplo para o simulador
1. **Desempenho e realismo comportamental:** bandos iniciais não perdem tempo avaliando `fichas`, `jfi`, bancos centrais ou preços sraffianos no minuto 1 — cada agente pensa apenas com o repertório institucional que já existe no seu horizonte local.
2. **Heterogeneidade real no mesmo mapa:** uma região com capitalismo reificado roda `b.invest`, preços sraffianos e crédito; outra região contemporânea com federação mutualista reificada roda `fichas`/`jfi` e Banco do Povo; uma terceira ainda tribal segue no escambo e reciprocidade — tudo no mesmo mundo simultaneamente!
- **Interface mínima sugerida:** helper central `Reify.has(s, scope, key, theta = 0.55)` em um módulo leve (`reify.js`, ligado por `cfg.reify = 1`), retornando `false` por padrão enquanto a instituição não existir de fato.

---

## 18. Síntese Completa NotebookLM — Custos de Transação Físicos, Memória Finita, Escrita/Tabuletas (`registro.js`), Ostrom, ADICO Universal e Aprendizado (North / Bowles / Myrdal)

**Fonte:** `GEMINI LEIA AQUI\CONVERSA COM NOTEBOOKLM.txt` (19/12/2026; cruzamento do motor com 46 PDFs — Ostrom, Polanyi, Graeber, North, Sahlins, Gudeman, Myrdal, Bowles & Gintis, Levi, Lagerlöf, Domar, Fenoaltea, Knight, Graeber & Wengrow).
**Auditoria de código cruzada:** `registro.js:1-154` (lido integralmente nesta revisão).

### 18.1 Custos de Transação **Físicos** (nunca `+ tcost` sintético) + Transformação × Transação (North)
Princípio inegociável: **não** injetar `+ tcost` abstrato na utilidade se trocar, lembrar ou vigiar custa zero no mapa. O atrito precisa existir na **física e no estado material do mundo**; a instituição emerge porque economiza energia, tempo e vida reais:

$$\text{Utilidade}_{\text{líquida}} = V_e(\text{Ação}) - \Big( C_{\text{biológico}} + \underbrace{TC_{\text{busca}} + TC_{\text{mensuração}} + TC_{\text{risco/enforcement}}}_{\text{atritos físicos reais}} \Big)$$

1. **Busca física e dupla coincidência ($TC_{\text{busca}}$):**
   - Para trocar Trigo por Madeira, o agente caminha fisicamente (gasta calorias/tempo). Ao cruzar com outro agente, ambos entram em estado físico **`BUSY_BARGAIN`** por $N$ ticks (parados, consumindo manutenção corporal sem produzir).
   - Se não houver dupla coincidência de desejos, energia e ticks estão perdidos.
   - $$TC_{\text{busca}} = \text{distância\_percorrida} \cdot e_{\text{walk}} + \left(1 - \text{coincidência\_desejos}\right) \cdot \text{tempo\_ocioso}$$
   - *Como a instituição reduz fisicamente:* mercado/feira/`tradepost` fixa um ponto `(x, y)` que eleva drasticamente a densidade de parceiros (de ~1% para ~90% num raio curto), derrubando passos e calorias perdidos.
2. **Mensuração e barganha informal ($TC_{\text{mensuração}}$):**
   - Sem padronização/escrita, a barganha exige `coordCost` (tempo parado testando propostas em `social.js:propose`).
   - Em crédito diferido ou bens complexos (múltiplos atributos: qualidade, durabilidade, prazo), a incerteza sobre qualidade/quantidade futura empurra prêmio de risco real.
   - *Como a instituição reduz fisicamente:* tabela fixa gravada em tabuleta (`mandateRef`) ou contratos de consignação com padrão de qualidade da guilda (`tradepost`).
3. **Risco de transporte por peso e insegurança ($TC_{\text{risco}}$):**
   - Carregar recursos valiosos/grandes estoques reduz velocidade física: `speed = baseSpeed / weight`. Agentes lentos e carregados são alvos fáceis de saque e dano biológico real (`health -= hit`).
   - $$TC_{\text{risco}} = \text{Valor\_do\_Acordo} \cdot \left(1 - \text{confiança}\right) \cdot \left(1 - P_{\text{sanção}}\right)$$
   - *Como a instituição reduz fisicamente:* **Porto Neutro de Troca (Polanyi / North 1977)** em gargalos geográficos (foz, vau/ponte, fronteira de bioma) com pacto `nofire`/`truce`, `raidPenalty × 4` ou torres/defesa fixa que atacam quem desembainha arma.
4. **Monitoramento físico e guarda ($\gamma_{\text{efetivo}}$ — Lagerlöf 2006 / Fenoaltea 1984 / Domar):**
   - Vigiar alguém exige presença física no **FOV** e tempo parado consumindo comida sem produzir.
   - $$\gamma_{\text{efetivo}} = \gamma_{\text{base}} \cdot (1 + k \cdot \text{careIdx})$$
   - **Baixo `careIdx` (`0.1–0.3`):** coleta, lenha, pedra, corte de grão — progresso visível de longe; coerção se sustenta apenas se `freeLand()` (descontando lotes cercados em `lands.js`, fertilidade e acesso à água) for escassa.
   - **Alto `careIdx` (`0.7–1.0`):** ferraria, marcenaria fina, cozinha fina, escrita, medicina — o jogo **não revela o defeito/sabotagem no tick de término**, só no *uso futuro* da peça (quando quebra). Vigiar fisicamente vira perda de 100% de energia para o patrão, forçando transição endógena para trabalho livre assalariado (bônus por qualidade) ou cooperativa.
5. **Tensão Transformação × Transação (North) e autossuficiência como seguro:**
   - Especialização derruba *Custos de Transformação*, mas explode *Custos de Transação* quando a troca vira impessoal. Sem instituições confiáveis de enforcement/mensuração/registro, **a autossuficiência (não especializar) é um seguro racional** — o agente prefere produzir tudo de modo ineficiente a se arriscar em troca impessoal.

### 18.2 Memória Finita e Escrita / Tabuletas de Argila (`registro.js` — auditoria linha a linha)
**Lacunas confirmadas na leitura direta de `registro.js` (154 linhas):**
- `registro.js:39-44`: `buildarchive` dispara só por contagem fixa (`n >= 5` pactos `do`/`not` em `600 px`, `1.5` argila + `1` madeira, espaçamento `650 px`) — **não compara perdas reais por calote/esquecimento no vale contra o custo de construir/manter a casa**.
- `registro.js:85-89`: `p.reg = { by: h.id, frame: s.frame }` e taxa `min(0.06, rep.stock.f)` — **`h.tablets` é só um contador; nunca cria item físico `stock.tb`** com peso/volume e tempo de moldagem perto de barro/água.
- `registro.js:94-101`: auditoria (`d.amount > 0.3`, cooldown `5*FPM`) avisa parceiro e até 6 testemunhas em `280 px` — **não diferencia força maior de calote deliberado**, nem lê tabuleta física.
- `registro.js:104-113`: compensação (`net`) é **exclusivamente bilateral** (`x.who === y.to && x.to === y.who`, teto `1.5`) — **zero clearing multilateral ($X \to Y \to Z$)**.
- `registro.js:132-133`: se o administrador morre (`h.keeper = null`), `p.reg` já sobrevive — **mas falta o contraste físico**, pois pactos *não registrados* também não sofrem esquecimento nem somem com a morte hoje!
- Fora do arquivo: `conduct.js:200` usa `p.reg` apenas como `+0.4` estático no stake, **não** alimenta balanços materiais de `conselhos.js` nem reduz `tcost` / `coordCost`.

**Projeto completo para `registro.js` + memória finita (`economy.js` / `social.js`):**
1. **Buffer de memória finita no agente:** limitar lembrança de acordos/trocas verbais a um buffer finito (ex.: últimas `M` trocas ou `T` ticks; decaimento contínuo ex. `5%/min` no array local). Se o agente `A` empresta comida de boca e o registro apaga ou **`A` / `B` morre**, a dívida **se perde de verdade**.
2. **Tabuleta física (`stock.tb`):** moldar exige argila + proximidade de barro/água + ticks de trabalho; item físico com peso/volume no inventário ou guardado na casa de tabuletas. **Zera o decaimento de memória**, sobrevive à morte e serve de prova automática para terceiros (corte instantâneo de reputação em calote).
3. **Gatilho endógeno de `buildarchive`:** além da densidade de pactos, somar no valor esperado de construir/cuidar as **perdas recentes por calote/esquecimento** no raio — a casa de tabuletas emerge quando `(perdas por esquecimento + calote) > (custo de construção + manutenção)`.
4. **Clearing multilateral (`regNets`):** evoluir `:104-113` para buscar ciclos $X \to Y \to Z$ (até comprimento 4–5) e permitir circulação de notas de crédito gravadas em tabuleta.
5. **Tabela fixa de equivalências administradas (`mandateRef` — Polanyi / Gudeman):** conselho/autoridade grava tabela em `stock.tb` (ex.: `1 trigo = 2 argila = 0.5 madeira`). Trocas dentro da tabela têm custo de barganha (`coordCost`) próximo de zero. Em crises/secas, evita especulação; quando preços de mercado impessoal emergem e divergem da tabela sem atualização, surge **escambo paralelo / quebra do registro**.
6. **Integração com `conselhos.js`:** tabuletas registradas passam a alimentar os balanços esperados de fundos, créditos e quotas (dando base real à escolha entre `livre`, `fichas`, `plano` e `jfi`).
7. **Dívida Social × Dívida Comercial (Graeber 2011):** apenas dívida *comercial* quantificada/denominada em tabuleta pode ser cedida ou virar servidão/trabalho forçado; obrigações de parentesco, casamento e compensação de sangue fortalecem laços sem virar servidão.
8. **Jubileu endógeno (sem `s.rng()`):** líder ou assembleia anula/destrói `stock.tb` de dívida comercial quando a polarização de dívida ameaça provocar fuga em massa (`splinter`), desagregação militar ou insurreição.

### 18.3 As 7 Regras de Ostrom no Poço (`agua.js`), Base/Sacra (Gudeman) e Superação de Chayanov/Sahlins
Complementa `#221` (que já registrou `a.usage` e subiu valor de `tendwell` por usuários distintos):
- **Fronteira (Boundary):** `Social.access` verifica pertencimento ao grupo ou presença em `w.users` como contribuidor; estranhos pagam taxa ou não recebem redução de disenteria.
- **Posição (Position):** zelador `w.guard` eleito/designado, compensado com parcela da taxa ou isenção parcial para cuidar e barrar caronas.
- **Escopo (Scope):** capacidade finita de extração por período; uso excessivo degrada `w.q`, exigindo limpeza coletiva.
- **Escolha Coletiva (Choice):** `well` entra explicitamente como objeto votável/pactuável em `regras.js` (comum, privado ou tarifado).
- **Agregação (Aggregation):** escavação cooperativa (múltiplos agentes somando esforço e madeira, como `digditch`).
- **Informação (Information):** `w.users` contabiliza razão *uso ÷ manutenção* para expor caronas a sanções de reputação/boicote.
- **Equivalência Fiscal (Payoff):** benefício/isenção proporcional à contribuição de trabalho ou insumo.
- **Base e Sacra (Gudeman 2001):** distinguir patrimônio inalienável comum (*Base*: sementes, terra comum) e bens rituais (*Sacra*: monumentos, fogueiras centrais, relíquias); apropriação/destruição privada de *Sacra* derruba `a.instBelief` e dispara reação defensiva acima do valor material.
- **Superação de Chayanov/Sahlins (excedente zero / `fundo < 0.2`, `celeiro = 0`):** choques sazonais rígidos (`climate.js`) + obrigações institucionais de fundo (seguro/tributo cerimonial) + **tokens de ação social** (adornos/monumentos mobilizando trabalho coletivo sem salário).

### 18.4 Ontologia de 4 Níveis, Conformidade Quase-Voluntária, Gramática ADICO e Meta-Acordos (`conduct.js`, `regras.js`, `social.js`, `editor.js`)
- **4 níveis distintos de regulação:** (1) `a.habits` (rotina individual) → (2) `s.pacts` (contrato explícito) → (3) `s.reg` / `Conduct.NORMS` (norma informal por sanção horizontal) → (4) regra formal reificada (`stock.tb` + `side = {kind, id, signerId, authMode, mandateRef}`).
- **Conformidade quase-voluntária (Levi 1988 / Ostrom 1990):** cada agente mantém `bel[ruleId] = { perceivedCompliance (v̂), sanctionProb, internalized, suckerThreshold }`.
  $$\Delta U_{\text{cumprir}} = V_e(\text{Benefício Coletivo}) - C_{\text{trabalho/quota}}$$
  $$\Delta U_{\text{violar}} = G_{\text{imediato}} - \big( P_{\text{detecção}} \cdot P_{\text{punição}} \cdot \text{Dano}_{\text{sanção}} \big) - \big( W_{\text{moral}} \cdot \hat{v} \big)$$
  Se `v̂ < suckerThreshold` (*efeito trouxa*), `internalized` / `W_moral` cai a zero; só coerção direta segura a norma.
- **Monitoramento como subproduto da rotatividade:** quem aguarda turno no poço/celeiro vigia o usuário atual a custo $\gamma = 0$.
- **Força maior × defecção deliberada:** impossibilidade física (fome, seca, ataque, saúde < 0.3) não gera rancor igual à traição deliberada — punir força maior mina a legitimidade e gera fissão/revolta.
- **Gramática ADICO ampliada (7 campos):** `{ subject, deontic ('MUST'|'MAY'|'MUST_NOT'), aim, condition, proof ('direct_sight'|'tablet_record'|'inventory_audit'), excuse, orElse (4 tiers: 1=vergonha/advertência, 2=perda de acesso ao comum, 3=multa em stock.tb, 4=banimento/expulsão) }`.
- **Universalização de ações e entidades (`conduct.js:actMatches`):** substituir `switch(act)` restrito por matching reflexivo cobrindo `Technic.OPS`, `works.js`, `claims.js`, `polity.js` e o descritor `side` de `SPEC §10` (entidades reificadas como sujeito e alvo).
- **Por que regras sociais iniciais / meta-acordos falham hoje e como corrigir:**
  1. Ignorar a regra custa zero na física quando a utilidade material é negativa → testemunho reputacional automático em `Conduct.observe` (queda em `repOf`, corte de troca, sanção graduada).
  2. Trava bilateral de Nash (`social.js:propose`): mesmo que `A` queira cumprir a meta-regra, `B` recusa se $u_b \le 0$ → vincular meta-regras ao ponto de ameaça (`Regras.disagree`).
  3. Portão `reify.js` fechado no minuto 0 para presets com regras de governança → `editor.js` inicializa `a.instBelief[key] = 0.60` apenas para as regras explicitamente pré-configuradas no cenário.

### 18.5 Racionalidade Limitada, Aprendizado Social, Myrdal e Transições Históricas Endógenas
- **Modelos mentais e *path dependence* (North 1990):** vetor `bel[targetId]` por alvo/regra (`sanctionProb`, `internalized`, `trust`); quando regras formais mudam rápido, crenças antigas persistem gerando fricção e custo de execução.
- **Aprendizado e heterogeneidade (Bowles 2004 / Bowles & Gintis):** combinar (1) experiência direta, (2) **imitação com viés de prestígio** (copiar hábitos/estratégias de vizinhos com maior estoque ou reputação) e (3) **3 perfis populacionais**: oportunistas (reagem só ao risco de punição), cooperadores condicionais (seguem a maioria) e reciprocadores fortes (gastam energia própria para punir trapaceiros).
- **Estresse cognitivo (`C.load` — Apolito / Carson) e alternância sazonal (*Aurora de Tudo* — Graeber & Wengrow):** decisões complexas consomem ticks/energia; em grupos grandes sem escrita, `C.load` alto empurra agentes para heurísticas simples (obedecer líder autocrata ou tradição). Em escassez/inverno (`climate.js`), hierarquia rígida; em abundância, horizontalidade festiva.
- **Causação circular cumulativa (Myrdal):** efeitos de atração (*backwash*: centros com oficina/infraestrutura puxam artesãos e insumos da periferia) e difusão (*spread*: prosperidade só se espalha se houver estradas/pontes/canoas reduzindo custo energético de transporte).
- **Contratos de consignação e licenças (`tradepost` / `g.basis`):** guildas vinculam acesso a forjas/oficinas a contratos em tabuleta (preço mínimo, prazo de venda, taxa do `keeper`), dispensando o artesão de abandonar a oficina para vender.
- **Gatilhos históricos endógenos (sem script):**
  - *Feudalismo:* terra moderada + alto risco de saque (`s.feuds`) → camponês aceita servidão por proteção do senhor.
  - *Capitalismo:* meios privatizados (`lands.js`) + trabalho livre por alto `careIdx` + reinvestimento buscando rentabilidade ($r_j$).
  - *Saqueadores / Piratas:* base produtiva interna colapsada + força militar alta → pilhagem externa + **código democrático rígido de partilha interna** (*Parecon*).
  - *Federações anarquistas:* delegados rotativos/revogáveis se a utilidade dos representados cair.
  - *Parentesco/gênero (`kin_gender_ctrl` — `SPEC §12.3`):* patrilinear estrito para proteger herança de terra privada capitalizada vs. bilateral flexível em coleta/base comum forte.

---

## 19. Violência, Saque, *Wergeld* (Dívida de Sangue), Exaustão de Guerra e Manutenção de Grupos

**Diagnóstico de origem (relatórios + usuário, 19/12/2026):** em 720 fundo-minutos nenhum fundo atingiu `0.2` comida, **nenhuma dívida de sangue (`P.blood`) foi aberta**, `compensate = 0` avaliações/execuções, e tréguas são seladas quase instantaneamente sem custo de reparação. Quatro causas estruturais:
1. **Sem riqueza concentrada para pilhar** (`fundo < 0.2`): benefício do saque ≈ 0 enquanto risco físico > 0 → `Economy.consider` descarta o ataque.
2. **Tréguas gratuitas e sem memória de sangue (Sahlins):** `truce`/`peace` não exige transferência de recursos nem reparação e zera o atrito de imediato.
3. **Ausência de assimetria e letalidade por arma (Bowles / Graeber):** confrontos avaliados em 1×1, sem emboscada/bando e com baixa mortalidade real por armas forjadas.
4. **Poucos choques de subsistência e rotina inalterada na guerra:** agentes continuam colhendo isolados mesmo em guerra (`s.feuds` / `Polity.wars`), e `P.blood` exige 3 condições simultâneas rígidas (agressor vivo, não-parente, vítima com parente/aliado adulto vivo) + pendência da unidade de conta do preço de sangue em `polity.js`.

### 19.1 Gatilhos Endógenos de Saque, Assimetria e Primeiro Golpe Letal
- **Excedente exposto × desespero biológico (North & Graeber):** utilidade esperada do saque em `Economy.consider` cresce com a razão `target.food / attacker.food` (celeiros/rebanhos cheios) e piora em choques climáticos (`climate.js`: seca/inverno rigoroso).
- **Oportunismo por assimetria local (Bowles):** expedições de saque em grupo avaliam força militar agregada do bando no raio de visão contra a defesa do alvo isolado (ex.: 4 armados contra 1 lenhador), derrubando o risco individual percebido.
- **Choque de primeiro golpe e letalidade por armamento forjado (`craft` / `ferraria.js`):** multiplicador de dano letal em emboscada/primeiro ataque acoplado a armas forjadas, gerando baixas reais (e não só desgaste corporal).

### 19.2 *Wergeld* (Dívida de Sangue), *Pawnship* e Trava da Trégua (Graeber / Sahlins)
- **Abertura automática de `P.blood`:** morte ou ferimento grave de `B` (grupo `Y`) por `A` (grupo `X`) abre dívida de sangue vinculada à **facção/linhagem** de `B` (não depende apenas de o agressor sobreviver individualmente ao combate). Status de rixa ativa bloqueia compartilhamento de comida e trocas bilaterais.
- **Estrutura de dois componentes (modelo irlandês / Graeber):**
  $$\text{Wergeld} = \text{Blood Price} + \text{Honor Price}$$
  - *Blood Price:* valor biológico substancial em bens pesados (ex.: 30–50 grãos ou ferramentas metálicas; meses de trabalho).
  - *Honor Price:* proporcional ao status da vítima (líder, artesão, camponês) e gravidade da injúria.
- **Substituição em vida quando falta patrimônio:**
  - *Pawnship* (servidão por dívida de sangue, etnografia Lele / Graeber): custódia temporária de membro/trabalhador do grupo agressor para o grupo da vítima até quitação.
  - *Ghost-wife* / bens matrimoniais: transferência de direitos matrimoniais como compensação de descendência.
- **Trava factual da trégua (`truce.refuse` em `social.js`):** a vítima **recusa** `truce`/`peace` enquanto o *wergeld* não for pago em bens físicos, *pawnship* **ou** formalizado em tabuleta de argila (`stock.tb`, `registro.js`) com prazo e garantias. Ação `compensate` deve ter unidade de conta e prioridade competitiva em `polity.js` / `Economy.consider`.

### 19.3 Custo de Guerra (Mo Di / North) e Exaustão (*War Weariness*)
- **Custo de oportunidade agrícola (`BUSY_WAR`):** combatentes em patrulha/guerra deixam de plantar, colher e manter infraestruturas. Em janelas de semeadura/colheita, a safra colapsa:
  $$\text{Custo}_{\text{agrícola}} = \text{Trabalhadores em Combate} \times \text{Produtividade Perdida na Semeadura/Colheita}$$
- **Metabolismo majorado e depreciação:** combate/patrulha consome `1.4×` energia/fome por tick e desgasta armas/ferramentas (exigindo reparo artesanal).
- **Exaustão de guerra por grupo:**
  $$\text{WarWeariness} = \sum \big(\text{Ticks em Guerra} \times c_{\text{fome}}\big) + \big(\text{Baixas/Mortes de Aliados} \times k_{\text{trauma}}\big)$$
- **Equilíbrio endógeno para a paz:** a trégua com *wergeld* emerge quando `Utilidade de Continuar a Guerra < Utilidade de Pagar o Wergeld e Assinar a Trégua` (fome, deserção, pressão em assembleias).

### 19.4 Mobilização Militar Endógena (`exercito.js` + `dutyPost`)
Por que a guerra "não muda nada" hoje: `s.feuds`/`Polity.wars` não altera a utilidade de `gather`/`mine`/`craft`. Quatro acoplamentos:
1. **Medo da emboscada:** sob `inWar(a.group)`, `Risco_isolado = dist_abrigo * (1 - aliados_perto) * k_guerra` derruba a utilidade de trabalhar sozinho longe do perímetro defendido.
2. **Vagas `dutyPost: guard` / `soldier`:** liderança/assembleia abre turnos militares **sustentados pelo fundo/celeiro coletivo**. Se o celeiro esvazia, ocorre **deserção orgânica por fome** (dilema *canhão vs. manteiga*).
3. **Rotina de reunião e patrulha coordenada (`exercito.js`):** soldados reúnem-se no pátio/fogueira, marcham em bando rumo a `targetGroup.land`, com raio de detecção ampliado (`a.know`), convergindo ao avistar inimigos.
4. **Dilema agrícola → paz:** mobilizar adultos derruba comida e manutenção do poço, alimentando `WarWeariness` até forçar o acordo com *wergeld*.

### 19.5 Manutenção Endógena de Grupos (Por que grupos não se sustentam hoje)
Unir surgimento (`g.basis`) a **4 vetores de auto-preservação**:
1. **Cota de pertencimento (*Base* de Gudeman / *Payoff rules* de Ostrom):** manter acesso a poço, abrigo, celeiro e defesa exige entregas periódicas de recursos/trabalho ao `fund`. Inadimplente por `N` ticks perde acesso e defesa.
2. **Interesse material da elite/liderança (North / Sahlins):** renda de proteção, tributo ou prestígio depende da escala/produtividade do grupo — logo o líder tem incentivo próprio para pagar guardas, encomendar armas e convocar defesa quando ameaçado.
3. **Modo de guerra e punição à deserção (Bowles & Gintis):** altruísmo paroquial sob `Polity.wars` penaliza moral/reputacionalmente rotinas individuais leves afastadas, eleva o prestígio de `dutyPost: soldier`/`guard` e marca desertores (sujeitos a perda de acesso ou confisco de estoque privado).
4. **Fissão como válvula de escape (Roemer / `SPEC §3`):** se a elite cobra cota abusiva sem entregar proteção ou celeiro, a periferia rompe levando parte de rebanho/ferramentas e funda novo assentamento.

---

## 20. Governança da *Base*, *Big-Men*, *Chiefly Due* e Expansão/Fissão de Grupos

**Objetivo:** transformar `a.group` de um rótulo estático em comunidade viva dotada de uma ***Base* comum** (Gudeman), onde a longevidade do grupo resulta da concorrência entre custos de transação, retornos de escala e proteção de ativos comunitários. *(Constrói diretamente sobre `polity.js:redistribute` já ajustado pelo Claude em `#220`, onde deferência = `0.25 + 0.75 *` fração dos depósitos que veio do distribuidor.)*

### 20.1 Eixo I — Cota de Pertencimento e Congruência Fiscal (Ostrom, Princípio 2)
- **Cota de trabalho/insumo para acesso (`Social.access` / `agua.js` / `technic.js`):** acesso à água limpa do poço ou ao depósito/retirada no celeiro exige cota periódica (madeira/grão ou turno `tendwell`). Inadimplentes enfrentam bloqueio ou custo majorado imposto pelo zelador/assembleia.
- **Proporcionalidade provisão ↔ apropriação:** retirada do celeiro/fundo proporcional ao histórico de contribuição (auditado presencialmente ou em `stock.tb`), com fiscalização gratuita como subproduto da fila de uso.

### 20.2 Eixo II — *Big-Men*, Dívida Social e *Chiefly Due* (Sahlins / Gudeman / North / Graeber)
1. **Autoexploração e financiamento da *Base* (*Big-Man*):** aspirante a líder intensifica o próprio trabalho (e do núcleo familiar) para gerar excedente inicial (*remainders*), alocando-o no fundo público ou patrocinando obras/banquetes que unem o grupo.
2. **Sombra de endividamento social (*shadow of indebtedness*):** doações de comida/ferramentas pelo líder geram dívida social assimétrica — retribuída por **lealdade política, votos em assembleia e alistamento prioritário em `dutyPost: guard`**. *(Estender o ajuste `#220` de `polity.js:redistribute` para ligar essa deferência também a votos e guarda.)*
3. **Captura de renda de proteção (*Chiefly Due*, `θ_reify >= 0.55`):** quando a chefia se reifica em cargo estrutural (*chiefdom*), o chefe cobra tributo em tabuleta (`stock.tb`), mas **precisa redistribuir parcela relevante** em celeiros de emergência e armas/defesa — caso contrário enfrenta revolta ou deserção.

### 20.3 Eixo III — Proteção dos *Sacra* e Altruísmo Paroquial em Crises (Gudeman / Bowles)
- ***Sacra* inalienáveis:** marcar celeiro central, monumento, casa de tabuletas e fonte de água como *Sacra* do grupo. Apropriação/destruição privada derruba drasticamente a utilidade percebida e `a.instBelief` de todos os membros, acionando sanções graduadas e resposta defensiva imediata.
- **Altruísmo paroquial em crises (`climate.js` / `Polity.wars`):** em secas ou invasões, líderes e membros ricos cobrem voluntariamente o déficit alimentar dos vulneráveis **em troca de compromisso de defesa unificada**, reduzindo variância interna de sobrevivência para preservar escala militar.

### 20.4 Eixo IV — Expansão por Presentes e Fissão Endógena (Gudeman / Roemer / Ostrom)
- **Extensão da *Base* por presentes:** enviar recursos do fundo comum para agentes externos ou aldeias vizinhas; aceitar o presente insere o receptor na rede de redistribuição do grupo, expandindo escala populacional e base tributária.
- **Fissão por ineficiência/abuso da elite:** se cotas excedem redistribuição e segurança entregues, membros insatisfeitos desligam-se levando fração de recursos móveis e fundam nova comunidade (limite endógeno ao tamanho do grupo e poder dos líderes).

### 20.5 Três Métricas de Validação (Console / Baterias)
1. **Taxa de acúmulo nos celeiros (`fundo >= 0.2`)** — evolução frente à baseline `0 / 720` fundo-minutos.
2. ***Big-Man Index*** — frequência de lideranças que investem excedente privado em bens públicos em troca de reputação/lealdade.
3. **Resistência à deserção e fissão em guerras/choques** — estabilidade populacional e coesão sob `climate.js` rigoroso e `Polity.wars`.

---

## 21. Catálogo Unificado de Obrigações, Normas e Pactos Faltantes

Consolidação sistemática (sem duplicar mecânicas já especificadas em `§§18–20`, destacando os **tipos de pacto ainda inéditos** no motor).

### 21.1 Cinco Obrigações (Deônticos e Encargos de Posição)
1. **Provisão proporcional da *Base*** (cota periódica / `tendwell`) → `§20.1`.
2. **Turno em posto de dever (`dutyPost`)** (zelador, guarda, escriba; pago pelo fundo) → `§§15.3, 19.4, 20.1`.
3. **Autoexploração da elite (*Big-Man Burden*)** → `§20.2`.
4. ***Wergeld* / reparação por sangue (*pawnship*)** → `§19.2`.
5. **Proteção aos *Sacra* (inalienabilidade patrimonial)** → `§§18.3, 20.3`.

### 21.2 Cinco Normas Sociais (Restrições Informais e Governança)
1. **Fronteira e restrição de pertencimento (*Boundary Rules*)** → `§§18.2, 20.1`.
2. **Sanções graduadas (4 tiers)** → `§18.4`.
3. **Conformidade quase-voluntária e limiar do trouxa ($\hat{v}$)** → `§18.4`.
4. **Trégua em Portos Neutros (*Ports of Trade*)** → `§18.1`.
5. **Jubileu e cancelamento geral de dívidas (`stock.tb`)** → `§18.2`.

### 21.3 Cinco Tipos de Pacto e Contrato (com foco nos novos itens)
1. **Consignação e intermediação comercial (`stock.tb` + comissão do `keeper` em `tradepost`)** → `§18.5`.
2. **Contrato de Trabalho Livre com Salário por Cuidado (*Care-Indexed Wage* — Lagerlöf / Fenoaltea):** contratação em tarefas de alto `careIdx` (metalurgia fina, escrita, medicina) com pagamento condicionado à integridade/qualidade do item produzido, eliminando custo de guarda $\gamma$.
3. **Pacto de Seguro Mútuo e Reserva Agrícola (Sahlins / Ostrom):** famílias depositam percentual fixo da colheita no celeiro comum em anos de fartura para sacar subsistência em secas/invernos (`climate.js`).
4. **Meta-Pactos de Governança e Delegados Revogáveis (Ostrom):** proíbe apropriação de terra/infraestrutura sem aprovação prévia em assembleia e elege delegados rotativos cuja autoridade é cassada automaticamente quando a utilidade do grupo declina.
5. **Pacto de Parceria de Troca Prolongada (*Trade-Friendships* — Sahlins):** acordo intergrupal onde as trocas de presentes **mantêm deliberadamente um pequeno saldo em aberto** como pretexto contínuo para preservar a trégua e forçar reencontros pacíficos periódicos.

### 21.4 Matriz de Integração Física (Atrito Reduzido)
| Elemento | Mecanismo físico de ativação | Atrito que reduz / resolve |
| --- | --- | --- |
| Cota de pertencimento | Checagem `w.users` / histórico de trabalho em `agua.js` e celeiro | Esgotamento por caronas (*free-riders*) |
| *Wergeld* & *pawnship* | Trava `truce.refuse` em `social.js` | Guerras infinitas sem reparação patrimonial |
| Turno de guarda (`dutyPost`) | Vagas pagas pelo fundo/celeiro coletivo | Custo individual de vigia cai de $\gamma$ para $\gamma / N$ |
| Tabuleta de consignação | `stock.tb` com comissão do `keeper` | Tempo/calorias do artesão buscando compradores |
| Porto Neutro de Troca | Zona `nofire` com `raidPenalty × 4` | Risco de morte/saque no transporte pesado |
| *Trade-Friendship* | Saldo de presente mantido aberto entre grupos | Hostilidade intergrupal recorrente / falta de motivo p/ reencontro |

### 21.5 Especificação Técnica: `PactoSeguroMutuoAgricola` (ADICO Ampliado — `conduct.js` / `social.js`)
Template de referência para superar a *Regra de Chayanov* ligando o celeiro à *Base* inalienável (Gudeman) com três cláusulas interdependentes (`MUST`, `MAY`/`MUST`, `MUST_NOT`) e conformidade quase-voluntária:

```js
const PactoSeguroMutuoAgricola = {
  kind: 'agricultural_mutual_insurance',
  scope: 'crop_risk_management',
  clauses: [
    // 1. Provisão obrigatória em safras fartas (MUST)
    {
      id: 'clause_deposit_harvest',
      subject: { kind: 'agent', role: 'farmer' },
      deontic: 'MUST',
      aim: { act: 'deposit', item: 'grain', rate: 0.20, target: 'site:celeiro' },
      condition: { join: 'AND', items: [{ fact: 'harvest_yield', op: '>', val: 4.0 }, { fact: 'season', op: '==', val: 'harvest' }] },
      proof: 'tablet_record', // ou direct_sight
      excuse: { join: 'OR', items: [{ fact: 'crop_failure', op: '==', val: true }, { fact: 'health', op: '<', val: 0.35 }] },
      orElse: [
        { tier: 1, action: 'shame', repPenalty: 0.15 },
        { tier: 2, action: 'suspend_clause', clauseId: 'clause_withdraw_emergency' },
        { tier: 3, action: 'record_debt_tablet', fineMultiplier: 1.5 }
      ]
    },
    // 2. Direito de socorro em emergências (MAY / obrigação do zelador)
    {
      id: 'clause_withdraw_emergency',
      subject: { kind: 'agent', role: 'member' },
      deontic: 'MAY',
      aim: { act: 'withdraw', item: 'grain', maxQty: 3.0, target: 'site:celeiro' },
      condition: { join: 'AND', items: [{ fact: 'food_in_hand', op: '<', val: 2.0 }, { fact: 'adimplent_status', op: '==', val: true }] },
      proof: 'inventory_audit',
      excuse: { fact: 'celeiro_stock', op: '<', val: 1.0 },
      orElse: [
        { tier: 1, action: 'file_grievance', target: 'keeper' } // betray / destituição em assembleia
      ]
    },
    // 3. Anti-fraude / proibição de especular com grão de socorro (MUST_NOT)
    {
      id: 'clause_no_speculation',
      subject: { kind: 'agent', role: 'member' },
      deontic: 'MUST_NOT',
      aim: { act: 'trade_away', item: 'grain_fund_origin' },
      condition: { fact: 'origin', op: '==', val: 'emergency_relief' },
      proof: 'direct_sight',
      excuse: null,
      orElse: [
        { tier: 1, action: 'confiscate_trade_goods' },
        { tier: 2, action: 'expel_from_pact' },
        { tier: 3, action: 'outlaw_status', durationTicks: 500 }
      ]
    }
  ],
  complianceLogic: {
    suckerThreshold: 0.60, // se < 60% cumprem a Cláusula 1, moral internalizada zera
    perceivedComplianceWeight: 0.40,
    checkIntervalTicks: 600
  }
};
```

**Acoplamentos físicos obrigatórios:**
1. Transporte do grão do campo ao celeiro gasta energia/calorias reais.
2. Registro do depósito em `stock.tb` (`registro.js`) elimina esquecimento e permite auditoria entre gerações.
3. Conformidade quase-voluntária (Levi / Ostrom): impunidade/fraude não punida derruba $\hat{v} < 0.60$ e colapsa o seguro mútuo de volta à autossuficiência.

---

## 22. Agricultura (Chayanov → Reserva/Mutirão) e Divisão do Trabalho (Qualidade e Crédito de Entressafra)

### 22.1 Agricultura (`agro.js` + `lands.js` + `social.js`)
- **Mutirões agrícolas (escala na transformação temporal):** janelas rígidas de plantio/colheita geram perda de safra no trabalho isolado. Pactos de reciprocidade concentram vários agentes na mesma lavoura por poucos ticks, quitando a dívida de trabalho em banquete ou dias retribuídos.
- **Demarcação física (`lands.js`):** cercas/muros (`§13.1`) reduzem custo de guarda (`γ`) contra invasão de gado e saque de safra madura.
- **Seguro mútuo (`§21.5`):** converte o descompasso semeadura↔colheita em decisão racional de seguro quando o risco de morte em seca supera o custo da cota.

### 22.2 Divisão do Trabalho (`oficios.js` + `registro.js` + `estratos.js`)
- **Guildas e marcas de qualidade (`g.basis = 'craft'` — North & Barzel):** bens artesanais/metálicos têm qualidade oculta (têmpera, durabilidade). A guilda impõe marcas/padrões coletivos que reduzem `TC_mensuração` via reputação do grupo.
- **Consignação em feiras (`tradepost` / `keeper` — `§18.5`):** transfere `TC_busca` do artesão para o intermediário.
- **Crédito de entressafra (`stock.tb`):** permite ao especialista consumir grãos diariamente antes de concluir/vender a peça, sob compromisso registrado de entrega futura.

---

## 23. Calibração Física do Custo de Oportunidade (Fenologia Agrícola, Urbanismo e Matriz de Diagnóstico)

### 23.1 Custo de Oportunidade Agrícola (`agro.js` + `climate.js` + `economy.js`)
Sem termo fictício `+ oppCost` — três restrições biológicas/materiais reais:
- **Janela rígida da fenologia (`N` ticks por estação):** tempo alocado fora da lavoura (guerra, obra, assembleia longa) durante semeadura/colheita vira deterioração direta dos grãos no campo:
  `Custo de Oportunidade = Volume de Grãos Não Colhidos × Valor Calórico Biológico do Grão`
- **Ferramentas metálicas e tração (`ferraria.js` + `lands.js`):** reduzem calorias/ticks por unidade colhida, liberando horas diárias e barateando `dutyPost` (`guard`/`soldier`/`keeper`).
- **Deterioração de estoques soltos vs. celeiro (*Base* de Gudeman):** o custo de não construir/depositar em celeiro é a quantidade real de comida que apodrece por minuto ao relento (ex.: 15%/dia no chão vs. ~0% no celeiro).

### 23.2 Calibração Urbana (`planejamento.js` + `health.js` + `tradepost`)
- **Teto físico de aglomeração (~10 NPCs / célula aberta de 70 px):** acima do teto, sanção física automática sem depender de norma moral:
  1. Congestionamento e queda de velocidade/eficiência: `1 / (1 + 0,35 × (crowd - 1))`.
  2. Surto sanitário / contágio proporcional em `health.js` sem saneamento/drenagem.
  3. Aumento de fricção/rancor entre vizinhos.
- **Ganho das obras:** `pave_area`, abrigos (`+4` a `+12` cap.), casas de comércio (`+12`) e mercados cobertos elevam a capacidade da célula e comprimem `TC_busca` para uma única célula (`tradepost` + `keeper` sob `stock.tb`).
- **Sedentarismo orgânico:** casa, terra cercada, muralha/portão e oficina elevam o custo de abandonar a cidade (`casa ↔ oficina ↔ feira ↔ templo`).

### 23.3 Matriz Consolidada de Baixa Emergência → Solução 100% Endógena
| Mecanismo | Atrito físico ausente hoje | Solução endógena |
| --- | --- | --- |
| Celeiros e abrigos (`buildProject`) | Deterioração rápida ao relento + saque noturno | `Defesa Ganha × Ataques × Comida Preservada` |
| Guerra / término (`exercito.js`, `polity.js`) | Perda da safra (Mo Di) + trava *wergeld* (`§19`) | `BUSY_WAR` + `P.blood` travando `truce` até pagamento/`stock.tb` |
| Guildas / especialização (`oficios.js`) | Qualidade oculta + `γ_efetivo` (`§18.1`) | Marcas de guilda + trabalho livre por `careIdx` |
| Poço comum (`agua.js`) | Contaminação + vigia gratuito na fila (`§18.2`) | Surto de disenteria sem `tendwell` + reputação na fila |
| Escrita / dívida (`registro.js`) | Memória finita + morte (`§18.2`) | `stock.tb` perene + `side` + clearing `X → Y → Z` |
| Reificação (`reify.js`, `§17`) | Portão fechado no min 0 | `Reify.has(s, scope, key, 0.55)` |
| Estado de Direito (`polity.js`, `estratos.js`) | Defesa individual pulverizada vs. tributo | Estado emerge quando `imposto < custo de patrulha privada` |

---

## 24. Sistema Único de Cavernas Escassas, Custos de Transação Habitacionais e Ecologia de Fauna Noturna

Reformulação arquitetural para extinguir abrigos individuais automáticos e tornar as cavernas naturais um recurso físico escasso, acoplado a `l.recog`, aluguel em `stock.tb`, `fogueiras.js` e predação noturna/hibernação de ursos.

### 24.1 Eixo I — Sistema Legal de Cavernas (`world.js`, `economy.js`, `lands.js`, `claims.js`, `social.js`)
> **Substituída em 22/12/2026** por `SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE.md`: ocupar uma caverna **não** define `owner`; ela é recurso comum, com reivindicação e acordos.
- **Fim do abrigo automático (`world.camps` → `settle`):** agentes nascem/começam em pouso precário (`a.cave = { camp: true, level: 0 }`, sem proteção contra frio ou feras). O mapa gera número fixo e escasso de cavernas naturais (`world.caves`, `owner: null, wild: true`). Ocupar exige ir fisicamente até uma caverna livre e executar `settle` (`economy.js`), transferindo o estoque do pouso e definindo `owner = a.id`.
- **Perímetro e reconhecimento (`lands.js`, `claims.js`):** caverna define zona exclusiva de `120 px` ao redor; posse jurídica consolidada exige reconhecimento social (`l.recog > 0.5`) dos vizinhos, reduzindo invasão impune.
- **Coabitação e aluguel (`sleepSite` em `social.js`):** quando população > cavernas, sem-teto negociam `sleepSite` sob duas contrapartidas: (1) **aluguel diário** em grãos/lenha para `cave.stock`, ou (2) **turno de guarda noturna** (`dutyPost: guard`) na entrada.

### 24.2 Eixo II — Custos de Transação Habitacionais
| Custo | Atrito físico / informacional | Mecanismo redutor | Efeito no motor |
| --- | --- | --- | --- |
| `TC_busca` | Caminhar até cavernas ocupadas/infestadas | Sinalização visual `cave.status` (livre, ocupada, hibernando) | Evita perda de calorias e tempo em busca |
| `TC_mensuração` | Auditar limites em terreno aberto | Geometria afunilada da entrada da caverna | Facilita flagrar `landTrespass` em `lands.js` |
| `TC_guarda` | Ficar parado na porta (`γ_guarda`) | `l.recog > 0.5` + muro de pedra (testemunho vizinho) | Dono pode caçar/produzir com menor risco |
| `TC_barganha` | Disputas diárias de aluguel/espaço | Contrato de aluguel em tabuleta (`stock.tb`) | Fixa valor/vencimento; inadimplência aciona sanção |

### 24.3 Eixo III — Fauna Noturna, Fogueiras e Ursos (`Life.isNight`, `nature.js`, `fogueiras.js`, `health.js`)
- **Risco noturno geral (`Life.isNight`, 26% do ciclo):** aumenta surgimento e raio de agressão de predadores comuns (onças, suçuaranas, lobos). Alvos em `camp` ou campo aberto sofrem alto dano em `health.js`.
- **Fogo repulsor (`fogueiras.js`):** fogueira acesa (`kind: 'hearth', lit: true`) cria zona segura de `180 px`; predadores comuns cancelam o ataque e fogem, tornando `feedfire` investimento racional.
- **Predadores de caverna (`kind: 'bear'`):**
  - Tarefa `searchShelter`: rastreia cheiro de comida em `cave.stock.f`.
  - **Ignora fogueira comum**; invade a caverna e ataca ocupantes com bônus em espaço confinado.
  - **Hibernação de inverno (`season == 'winter'`):** ocupa cavernas livres ou expulsa moradores fragilizados (`bear.hibernating = true`), bloqueando acesso até retomada por bando armado ou fumaça/fogo denso.
  - **Destruição de estoque:** consome/destrói `cave.stock.f` se não houver portão reforçado ou armadilhas.

### 24.4 Eixo IV — Dinâmicas Sociais Emergentes
1. **Sem-teto e estratificação:** proprietários da *Base* × agregados/sem-teto submetidos a aluguel ou lealdade política.
2. **Guardas coletivas noturnas:** moradores escalonam `dutyPost: guard` diluindo `γ_guarda`.
3. **Moradia construída endógena (`works.js`):** Palhoça → Taipa → Pedra nasce como "segunda melhor opção" quando cavernas acabam e aluguel/risco de urso ficam proibitivos.
4. **Caça coletiva pré-inverno:** expedições armadas para retomar cavernas hibernadas reforçam coesão e lideranças *Big-Men*.

### 24.6 Ciclo Sazonal, Hibernação e Despertar Provocado do Urso (`nature.js`, `climate.js`, `economy.js`, `works.js`)
- **Outono (Hiperfagia):** urso (`kind: 'bear'`) entra em busca intensa por calorias, rastreia odor de `cave.stock.f` e, em cavernas desprotegidas/desocupadas, consome mantimentos soltos e danifica contêineres no chão.
- **Inverno (`season == 'winter'` → `bear.hibernating = true`):**
  - Escolhe a caverna mais próxima com menor defesa humana e entra em dormência.
  - Metabolismo/perda de fome cai para **`10%`** do normal; para de patrulhar/caçar e marca **`cave.status = 'hibernating'`**.
  - Ao se instalar, destrói **`50%`** dos alimentos soltos guardados na caverna.
  - `economy.js` bloqueia `settle`, `sleep` e `withdraw` normais nessa caverna.
- **Primavera (`season == 'spring'`):** desperta no primeiro tick em fome crítica (`food < 0.2`), sai para caçar em campo aberto e libera o abrigo de volta.
- **Despertar provocado (`bear.enraged = true`):** invasão humana despreparada durante o inverno desperta o urso em fúria territorial — bônus de dano confinado **`1.8×`** e perseguição de até **`150 px`** fora da entrada antes de retornar.
- **Respostas institucionais e materiais:**
  - `cave.status = 'hibernating'` reduz `TC_busca` (evita caminhadas desperdiçadas).
  - Retomada exige ação coletiva (`dutyPost: hunter`/`soldier`), lanças metálicas e defumação com fogo/ervas, impulsionando lideranças *Big-Men*.
  - Incentivo físico a **portões reforçados (`gate: true`)** e **armadilhas de entrada** no outono (reduz `γ`).
  - Famílias deslocadas aceleram a transição para **moradia construída** (`works.js`: palhoça/taipa/pedra).

---

## 25. Urbanismo Master: Escada de 6 Edificações, Loteamento (`parentLandUid`), Circuito Cidade×Campo e Malha Viária (`trilhas.js`)

Complementa `§§15.2, 22, 23.2 e 24` com os detalhes quantitativos de edificação, sub-lotes, consignação e estradas interurbanas.

### 25.1 Escada de 6 Níveis de Edificação (`works.js` + `planejamento.js`)
| Nível | Insumos | Proteção | `capBonus` | Efeito social / legal |
| --- | --- | --- | --- | --- |
| 1. Pouso (`camp`) | `0` | Nenhuma | `+0` | Acesso aberto total |
| 2. Caverna | `0` (escassa) | Alta (invasão urso) | `+4` a `+6` | Posse via `l.recog` |
| 3. Palhoça | Madeira `4`, junco | Média (frio noturno) | `+2` | Abrigo individual |
| 4. Taipa / Tijolo | Tijolo `6`, madeira | Alta (isolamento) | `+6` | Herança e aluguel |
| 5. Sobrado Pedra | Pedra `8`, tábua `4` | Total | `+12` a `+16` | Moradia multifamiliar |
| 6. Monumentos | Pedra `24+`, metais | Cívico/religioso | `+30` (zona) | Reificação (`side`) |

- **Capacidade física (raio `70 px`):** `Capacidade = 10 + Σ capBonus`.
- **Sanções automáticas se `crowd = NPCs / Capacidade > 1.0`:**
  1. Velocidade/eficiência: `1 / (1 + 0.35 × (crowd - 1))`.
  2. Contágio (`health.js`): `+0.25 × (crowd - 1)`.
  3. Fricção social: aumento de rancor por disputa de espaço.

### 25.2 Divisão de Lotes e Sub-Propriedade (`lands.js`)
- **Domínio matriz → sub-lotes via `parentLandUid`:**
  - `leasehold` (enfiteuse/arrendamento): uso/edificação mediante foro anual em `stock.tb`.
  - `freehold`: desmembramento definitivo por compra.
  - `commons_sub`: sub-lote reservado como horta/poço comunitário (regras de Ostrom).
- **Cercamento (Demsetz / Barzel):** estacas de madeira (barato, decai) vs. muro de pedra forjada (caro, manutenção ~0 e `γ → 0`) vs. `wetSeg` (rios/encostas contam como fechados).

### 25.3 Circuito Cidade × Campo e Consignação (`oficios.js`, `ferraria.js`, `tradepost`)
- **Bônus de aglomeração urbana (`exploreDrive`):** oficinas urbanas elevam aprendizado por imitação e chance de alto `careIdx` frente ao campo isolado.
- **Consignação (`keeper` no `tradepost`):** artesão deposita item com preço mínimo `P_mín`; `keeper` vende a `P_mkt` e retém comissão contratual `ΔP = P_mkt - P_mín` gravada em `stock.tb`.
- **Equipamentos comerciais:** `market_area`/`stalls` (`TC_busca × 0.5`), `tradepost` (transfere `TC_busca` ao `keeper`) e `port_of_trade`/`nofire` (`TC_segurança = 0`).

### 25.4 Malha Viária e Custo Calórico de Carga (`trilhas.js` / `world.road` / `cavalaria.js`)
| Tipo de via | Requisito | Multiplicador (`v_via`) | Efeito extra |
| --- | --- | --- | --- |
| 1. Terreno natural | Nenhum | `1.00×` | Alto custo calórico |
| 2. Trilha marcada | Tráfego `> 80` | `1.25×` | Lamaçal em chuvas |
| 3. Caminho desmatado | Ação `clear` | `1.40×` | Sem atrito de arbustos |
| 4. Estrada calçada | Pedra `2`/trecho | `1.75×` | Suporta carroças |
| 5. Via pavimentada | Pedra `4` + argila `2` | `2.20×` | Imune a chuvas e lama |

- **Custo calórico:** `ΔStamina = (d / v_via) × (1 + 0.8 × Carga / CapacidadeCarga)`.
- **Carroças e tração (`cavalaria.js`):** **`+300%`** capacidade de carga.
- **Financiamento viário:** (1) mutirão comunitário de pavimentação; (2) **`tollGate` (`dutyPost: collector`)** cobrando pedágio em grãos/moedas de carga comercial.

---

## 26. Fogo em Táticas de Guerra/Cerco e Governança de Fogueiras (Custos de Transação)

Complementa `§§19, 23 e 24.3` com uso bélico do fogo em operações de cerco e instituições de governança para fogueiras comunitárias (`fogueiras.js`, `exercito.js`, `conduct.js`, `regras.js`).

### 26.1 Eixo I — Fogo em Táticas de Guerra e Cerco (`exercito.js`, `social.js`, `polity.js`, `works.js`)
1. **Terra queimada (`burn_crop`) e incineração de celeiros:**
  - Tropas invasoras queimam lavouras prontas no outono, convertendo a célula em `ash_tile` (destrói `100%` dos grãos e bloqueia replantio por `N` estações até regeneração do solo), forçando rendição por fome biológica.
  - Acelerantes (álcool ou resina) em celeiros geram incêndio **Nível 4**, destruindo estoques coletivos em poucos ticks.
2. **Projéteis incendiários (`fire_arrow` / `fire_volley`):**
  - Arqueiros com resina/óleo disparam `fire_volley`, iniciando focos **Nível 2–3** em palhoças, cercas de madeira e portões sem transpor a muralha.
  - Aríetes/catapultas com breu aceleram a queda de paliçadas de madeira até defesa `0`.
3. **Asfixia em cavernas (`smoke_out`) e pânico noturno (`panic_run`):**
  - Fogueira **Nível 3** com folhas úmidas/verdes na entrada afunilada da caverna reduz oxigênio interno, inflige dano contínuo de asfixia e força evacuação para emboscada.
  - Incêndios noturnos acionam `panic_run` em civis não-combatentes, desorganizando postos de trabalho e defesa.
4. **Contramedidas defensivas (`digditch`, `pave_area`, `extinguish`):**
  - Valas d'água (`digditch`) e praças pavimentadas (`pave_area`) ao redor de armazéns bloqueiam propagação de chamas.
  - Brigadas civis executam `extinguish` usando água de poços/rios para reduzir o nível de intensidade do fogo antes da perda total.

### 26.2 Eixo II — Custos de Transação na Governança da Fogueira (`fogueiras.js`, `conduct.js`, `regras.js`)
| Custo de Transação | Atrito físico no simulador | Falha sem regra | Mecanismo institucional |
| --- | --- | --- | --- |
| Provisão / *Free-Rider* | Aquecer/cozinhar no raio `180 px` sem trazer `wood` | Fogueira apaga; frio e perda de visão noturna | Regra ADICO: `MUST deposit_wood` se `uses_hearth_heat > N` ticks |
| Monitoramento (`γ`) | Cuidar das brasas (manter Nível 2) em vez de produzir | Alastraindo p/ palhoças (Nível 3) ou apagando (Nível 0) | Rodízio `dutyPost: hearth_keeper` em `regras.js` |
| Mensuração de culpa | Dificuldade de provar quem deixou o fogo alastrar | Disputas e rancor por incêndio culposo | Registro em `stock.tb` + fogueira de pedra (`type: 'stone'`) |

- **Fogueira cercada de pedra (`type: 'stone'`):** transição da fogueira simples para pedra zera o risco de fagulhas rasteiras e elimina disputas de culposidade.
- **Sanções graduadas (gramática ADICO em `regras.js`):**
  1. **Leve** (usar calor sem trazer lenha): advertência verbal e queda temporária em `repOf`.
  2. **Moderada** (deixar apagar no inverno): repor `2×` madeira e assumir próximo turno `hearth_keeper`.
  3. **Grave** (incêndio culposo por negligência): indenização patrimonial em grãos (*wergeld*) aos afetados.
  4. **Crime pirotécnico** (arsonismo intencional intragrupo): status `outlaw`, expulsão ou execução coercitiva.

---

## 27. Gramática ADICO, Normas Sociais e Pactos de Governança do Fogo (`conduct.js`, `regras.js`, `social.js`, `claims.js`, `polity.js`)

Estende `§§13.2, 18.4 e 26` com o catálogo formal de 8 normas de fogo, 4 pactos bilaterais/multilaterais, perícia factual de culpa, ponto de ameaça de Nash (*Arson Threat*) e ganchos de código.

### 27.1 Eixo I — Gramática Operacional ADICO em 7 Campos (`conduct.js` / `regras.js`)
`Regra = { subject, deontic, aim, condition, proof, excuse, orElse }`
- **Attributes (`subject`):** `all`, `resident`, `dutyPost: hearth_keeper`, `soldier`, `stranger`, `outgroup`.
- **Deontic (`deontic`):** `MUST`, `MUST_NOT`, `MAY`.
- **Aim (`aim`):** `deposit_wood`, `clear_brush`, `extinguish_fire`, `burn_crop`, `smoke_out`, `fire_arrow`, `arson_target`.
- **Condition (`condition`):** `isNight`, `windSpeed > 2`, `crowd > 6`, `inWar`, `hearthLevel >= 2`, `targetIsEnemy`.
- **Proof (`proof`):** `witnessCount >= 1`, `ashTileDetected`, `unattendedTicks > 20`, `stock.tb_record`.
- **Excuse (`excuse`):** `officialWarOrder`, `selfDefense`, `rainActive`, `health < 0.35`.
- **OrElse (`orElse`):** Nível 1 `shame` → Nível 2 `fine` (grãos via `stock.tb`) → Nível 3 `wergeld_reparation` → Nível 4 `outlaw` / `execution`.

### 27.2 Eixo II — Catálogo de 8 Normas Sociais e Leis Locais de Fogo
| Norma | Deôntico | Ação / Alvo (`aim`) | Condição (`condition`) | Sanção (`orElse`) |
| --- | --- | --- | --- | --- |
| `clean_brush` | `MUST` | Limpar vegetação rasteira (`120 px`) | `hearthLevel >= 2` e `dryLeaves > 0.4` | Nível 1: `shame` |
| `no_unattended` | `MUST_NOT` | Deixar fogueira Nível 2+ sem supervisor | Dono a `> 150 px` por `> 20` ticks | Nível 2: `fine` (grãos) |
| `stone_mandatory` | `MUST` | Fogueira de pedra (`type: 'stone'`) | `crowd > 6` na célula | Nível 2: proíbe acendimento livre |
| `hearth_wood` | `MUST` | Depositar `1` lenha no depósito contíguo | Uso de calor/luz por `> 300` ticks | Nível 1: perde bônus de descanso |
| `duty_keeper` | `MUST` | Ocupar `dutyPost: hearth_keeper` | Escala noturna aprovada em assembleia | Nível 2: perde ração comunitária |
| `nofire_intragroup` | `MUST_NOT` | Atear fogo em bens/lavouras/casas locais | Alvo do mesmo grupo ou aliança | Nível 3: *wergeld* / banimento |
| `war_arson` | `MAY` | Executar `burn_crop` ou `arson_target` | `inWar == true` | Nenhuma (ação militar legítima) |
| `punish_arsonist` | `MUST` | Executar ou saquear incendiário criminoso | Arsonismo desautorizado | Nível 4: execução / `outlaw` |

### 27.3 Eixo III — Gramática de Pactos de Fogo (`social.js` / `claims.js`)
1. **Brigada de Incêndio (`fire_brigade`):** resposta mútua a alertas no raio de `300 px` (`extinguish_fire`) com reservatório compartilhado de água/baldes.
2. **Trégua Pirotécnica (`nofire_truce` / `nofire`):** proíbe `burn_crop` e projéteis incendiários contra assentamentos urbanos; quebra autoriza retaliação com acelerantes (álcool) sem limite de reparação.
3. **Aliança de Terra Queimada (`arson_raid`):** dois bandos coordenam ataques incendiários contra um terceiro e definem partilha do saque salvo antes do incêndio Nível 4.
4. **Contrato de Combustível (`fuel_supply`):** entrega semanal registrada em `stock.tb` de `N` unidades de lenha/sebo para fogueira central ou farol da costa.

### 27.4 Eixo IV — Perícia, Ponto de Ameaça de Nash (*Arson Threat*) e Ciclo Moral
- **Mensuração de culpa (`TC_mensuração`):** acusação de arsonismo exige `witnessCount >= 1` ou vestígio de acelerante (álcool/resina) em `ashTile`; sob seca (`humidity < 0.2`) e vento forte sem testemunha, presume-se desastre natural (sem punição coercitiva).
- **Ponto de ameaça de Nash (`U_barganha = (U_A - d_A) × (U_B - d_B)`):** `d_B` cai com `arsonRisk` (palhoças secas, celeiros cheios), elevando o poder de barganha de quem porta materiais incendiários em tributos e concessões territoriais.
- **Ciclo bidirecional Regra ↔ Hábito ↔ Moral:** cumprimento repetido de `clean_brush` (`deltaWelfare > 0`) eleva `a.cul[fire_care] > 0.6`, reduzindo `TC → 0` para leis em `stock.tb` e modulando a severidade moral conforme a belicosidade/fechamento do grupo.

### 27.5 Eixo V — Ganchos de Código
| Arquivo | Função / Gancho | Operação institucional |
| --- | --- | --- |
| `conduct.js` | `Conduct.NORMS` & `Conduct.matchTarget` | Registra as 8 normas e valida alvo (`hearth`, `crop`, `shelter`) |
| `regras.js` | `Regras.disagree` & `Regras.patience` | Injeta *arson threat* no produto de Nash |
| `social.js` | `Social.propose` & `Social.designs` | Negocia `fire_brigade`, `nofire_truce`, `arson_raid`, `fuel_supply` |
| `polity.js` | `Polity.offense` & `Polity.localVotes` | Julga arsonismo, cobra *wergeld* e vota leis preventivas |
| `claims.js` | `Claims.covers` & `Claims.grespect` | Proteção legal extra a fogueiras/celeiros em terra reconhecida |

---

## 28. Epistemologia Endógena, Evolução da Linguagem, Cartografia, Escrita e Contabilidade Histórica (`lang.js`, `technic.js`, `registro.js`, `conduct.js`, `social.js`, `life.js`, `planejamento.js`)

Estende `§§11.3, 12.1, 15.4 e 18.2` acoplando descoberta tecnológica endógena, 5 níveis de complexidade linguística (`Lang.intel`), monopólio/ensino de técnicas, preservação pós-morte em suportes duráveis, cartografia deliberativa e contabilidade histórica (*tokens*, Cuneiforme, Linear B).

### 28.1 Eixo I — Estado Zero, Ignição Natural e Árvore de Descobertas (`technic.js`, `nature.js`)
- **Ignorância inicial (`a.tech` zerado):** sem `fire_control`, ferramentas lascadas, roda, olaria, tecelagem, agricultura planejada ou metalurgia; agentes sem `fire_control` só transportam galhos acesos de incêndios naturais.
- **Incêndios naturais espontâneos (`nature.js`):**
  `P_incêndio_natural = (P_raio + P_seca × temp + P_atrito) × (1 - umidade)`
  Fontes: raios em tempestade seca (`lightning`), ondas de calor (`heatwave`, `> 38°C` e umidade `< 15%`) e faíscas por desabamento de rocha.
- **Descobertas endógenas (`technic.js`):**
  - `fire_control`: testemunhar fogo natural `3+` vezes + `Lang.intel >= 2` → ignição via fricção/pedra (`fogueiras.js`).
  - `flint_knapping`: pedra + `fire_control` → lâminas/pederneiras.
  - `wheel_friction`: troncos rolantes + carga agrícola → carroças de tração (`cavalaria.js`).
  - `clay_baking`: barro na margem + `fire_control` (`> 100` ticks sobre solo argiloso) → vasos e tabuletas de argila.
- **Serendipidade × Investigação (`exploreDrive`):**
  `P_descoberta = (curiosidade × 0.04 + intel × 0.03) × e^(0.15 × Lang.intel)`

### 28.2 Eixo II — Complexidade Linguística (`Lang.intel` 1–5), ADICO e Reguladores (`lang.js`, `conduct.js`)
| Nível | Denominação | Capacidade ADICO | Capacidade contratual / cognitiva |
| --- | --- | --- | --- |
| 1 | Protolinguagem | Apenas `MUST` / `MUST_NOT` (`proof` 1 campo) | Pactos binários paz/agressão; não transmite técnica |
| 2 | Linguagem Rústica | 4 campos (`A, D, I, C`) | Nomeia recursos; fofoca genérica ("X é mau") |
| 3 | Linguagem Articulada | 7 campos completos + `proof` | Aluguel, trocas indiretas, ensino e fofoca detalhada |
| 4 | Linguagem Formal | Recursivo / abstrato | Contabilidade em tabuleta, `side` e regras CPR |
| 5 | Ling. Filosófica/Científica | Abstração plena | Literatura, teatro, ciência e cartografia abstrata |

- **Travamento gramatical:** se `Lang.intel < 3`, pactos complexos (arrendamento em tabuleta, Ostrom, trégua pirotécnica com reparação) falham em `conduct.js` (*"Incapacidade de Codificação Semântica"*).
- **Derivação dialetal:** separação `D > 400 px` por `> 500` min gera novo dialeto (`Lang.intel_filha = Lang.intel_mãe ± δ`), penalizando inteligibilidade mútua, pactos e fofoca (`cheatMemory`).
- **Reguladores (`dutyPost: linguist`):** ritos públicos de recitação em praças (`pave_area`) restauram inteligibilidade e desaceleram derivação.

### 28.3 Eixo III — Conhecimento como Bem Econômico e Pactos (`claims.js`, `social.js`)
- **Renda monopolística de informação:** detentores de técnicas raras (ex.: `iron_smithing`) recusam trabalho braçal e cobram grãos ou moradia.
- **`share_tech` (Apprentice):** aluno paga mensalidade em grãos por `N` ticks; transfere `1` nó de `a.tech`.
- **`secrecy_pact` (Guild Secrecy):** proíbe ensinar a externos; violação gera status `outlaw`.

### 28.4 Eixo IV — Morte, Escrita e Preservação Durável (`life.js`, `registro.js`)
- **Perda oral (`techDecay`):** morte de especialista único sem aprendiz destrói a técnica no grupo.
- **Durabilidade por suporte (`writing_system`):** Argila Queimada `10000` ticks | Pedra `∞` | Papiro/Couro `1500` ticks. Ação `study_record` em arquivos (`side = muni`) permite aprender técnicas/leis pós-morte.
- **Modos sociológicos:** escrita colaborativa (democrática), monopólio sacerdotal (elite/recitação), leitura silenciosa (reflexão individual) e emergência cultural (poesia/teatro).

### 28.5 Eixo V — Cartografia Física e Ação Coletiva (`lands.js`, `planejamento.js`)
- **Tabuletas cartográficas (`map_item`):** `Lang.intel == 2` gera mapas rústicos (distância/comida); `Lang.intel >= 4` gera mapas precisos (minério, vaus, cavernas com ursos, limites rivais).
- **Leitura (`read_map`):** transfere coordenadas de `map_item` para `a.know`.
- **Votações estratégicas em assembleia:** (1) migração coletiva para vale fértil/cavernas livres; (2) fixação formal de limites em `claims.js`; (3) rotas comerciais (`port_of_trade`) e escolta armada.

### 28.6 Eixo VI — Contabilidade Histórica e CPRs (`registro.js`, `lands.js`)
- **3 eras contábeis:** *Tokens* (argila moldada/cordas com nós: gado/sacos) → **Cuneiforme Mesopotâmico** (argila seca/queimada: celeiros, jornadas, tributos, auditoria Ostrom) → **Linear B Micênico** (argila crua palaciana: oficinas, armas, bronze, óleo, redistribuição).
- **Livro-razão de fundos:** registra depósitos/saques exatos no celeiro e rações de inverno, derrubando `TC` de auditoria de comuns para quase zero.

### 28.7 Eixo VII — Struct de Referência (`KnowledgeLanguageSpec`)
```js
const KnowledgeLanguageSpec = {
  languageLevels: {
    1: { name: 'protolanguage', maxAdicoFields: 2, canTeachTech: false, maxMapComplexity: 0 },
    2: { name: 'rustic',        maxAdicoFields: 4, canTeachTech: true,  maxMapComplexity: 1 },
    3: { name: 'articulated',   maxAdicoFields: 7, canTeachTech: true,  maxMapComplexity: 2 },
    4: { name: 'formal',        maxAdicoFields: 7, canTeachTech: true,  maxMapComplexity: 3, enableAccounting: true },
    5: { name: 'philosophical', maxAdicoFields: 7, canTeachTech: true,  maxMapComplexity: 4, enableLiterature: true }
  },
  calcDiscoveryChance: function(agent) {
    if ((agent.langIntel || 1) < 2) return 0.001;
    return ((agent.curiosity || 0.5) * 0.04 + agent.langIntel * 0.03) * Math.exp(0.15 * agent.langIntel);
  },
  createAccountingTablet: function(creator, fundId, entries) {
    if ((creator.langIntel || 1) < 4) throw new Error('Linguagem insuficiente para contabilidade formal.');
    return { id: 'tab_' + Date.now(), type: 'accounting_cuneiform', fundId, creatorId: creator.id, durability: 10000, entries, verified: true };
  }
};
```

---

## 29. *Base*, *Sacra* Inalienáveis, *Big-Men*, *Ports of Trade*, *Capital Refém*, Contabilidade Mesopotâmica/Jubileu, *Switching Nodes* IAD e Teatro Cívico

Especificação auxiliar que consolida os objetivos antropológicos e institucionais de **Gudeman, Sahlins, Polanyi, Allen, Barzel, Graeber e Ostrom**, complementando `§§18–28` sem duplicar structs já definidas.

### 29.1 Eixo I — *Base* Comunitária e 4 *Sacra* Inalienáveis (`works.js`, `polity.js`, `fogueiras.js`, `registro.js`)
Quatro novos objetos de mundo estritamente inalienáveis (proibido vender/trocar em mercado normal):
1. **Fogueira Ancestral Matriz:** chama mantida acesa desde a descoberta do fogo; apagá-la derruba `sat` e segurança percebida do grupo.
2. **Pederneira / Lâmina Primordial:** protótipo da primeira ferramenta lascada, guardado na caverna/templo (não usado no trabalho diário).
3. **Estela de Argila/Pedra com Leis Fundacionais:** primeira tabuleta com normas formais escritas da comunidade.
4. **Selos Cilíndricos de Argila (Reais/Sacerdotais):** validam acordos de consignação e auditoria contábil (`registro.js`).
- **Pilha/profanação em guerras:** inimigos miram os *Sacra*; perda derruba moral coletiva, reputação do líder e pactos de governança, elevando emigração.

### 29.2 Eixo II — Linha de Chayanov, *Big-Man* e Reciprocidade Tripartida de Sahlins (`economy.js`, `social.js`, `polity.js`)
- **Linha de Chayanov (DMP):** intensidade de trabalho cai quando a razão *consumidores ÷ trabalhadores* é baixa; famílias entram em ociosidade racional ao atingir o teto de subsistência.
- **Desvio do *Big-Man*:** autoexploração voluntária para gerar excedente → banquetes/doações públicas (*potlatch*/*giveaways*) → conversão de bens em débito moral → votos, lealdade e recrutamento para obras/patrulha.
- **3 esferas espaciais de reciprocidade (Sahlins):**
  1. **Generalizada** (caverna/parentes): partilha altruísta sem contabilidade de retorno.
  2. **Balanceada** (feira/vila): equivalência com prazo definido (escambo/empréstimo formal).
  3. **Negativa** (fronteira/inimigos): barganha agressiva, furto ou saque.

### 29.3 Eixo III — *Ports of Trade* e Preços Administrativos (Polanyi — `tradepost`, `registro.js`)
- Enclave neutro geograficamente delimitado (costa, foz, vau) com **fetiches de trégua / altares de paz (`nofire`)**, mercador residente (`keeper`) e **Tabuleta de Equivalências Fixas** (ex.: `1 Shekel = 1 Gur de cevada = 6 medidas de resina = 2 ferramentas de bronze`), reduzindo `TC_barganha` entre povos rivais.

### 29.4 Eixo IV — Incerteza Climática, *Capital Refém* e Patronato (Allen & Barzel — `lands.js`, `social.js`, `technic.js`)
- Sob alta variabilidade natural (secas, pragas, ursos), auditar esforço individual é caro → líderes concedem terra/abrigo a famílias com **capital refém** (parentes residentes e reputação de linhagem; fraude atinge toda a família).
- Ferramentas padronizadas de medição (**balanças, pesos de pedra, vasos graduados**) permitem migrar gradualmente do patronato pessoal para auditoria contábil objetiva em tabuleta.

### 29.5 Eixo V — Contabilidade Mesopotâmica, *Debt Pawns* e Jubileu Real (Graeber — `registro.js`, `polity.js`)
- **Unidade de conta e envelope (`Bulla`):** *Shekel* de prata (peso oficial = `1 Gur` de cevada) e ração diária (`1/60` do *Shekel*, 2 porções/dia); tabuletas seladas em envelope (*bulla*) guardadas pelo credor até a colheita.
- **Cadernos de crédito (*tabs*) e penhores (*debt pawns*):** consumo a crédito em tavernas/feiras liquidado na colheita; calote gera direito de penhor temporário de dependentes (trabalho forçado até quitação).
- **Jubileu Real (*Clean Slate*):** quando dívidas ameaçam despovoamento, servidão em massa e enfraquecimento militar, o rei/conselho decreta quebra das tabuletas de dívida comercial e restauração da *Base*.

### 29.6 Eixo VI — 7 Regras IAD de Ostrom e *Switching Nodes* (`agua.js`, `regras.js`, `registro.js`)
1. Fronteira (`l.recog > 0.5`), 2. Posição (`dutyPost: granary_keeper`), 3. Escopo (cotas / floresta de resina protegida), 4. Escolha (baldes padronizados / proíbe rede fina), 5. Agregação (`2/3` em assembleia), 6. Informação (tabuleta pública), 7. Retorno (sanções graduadas).
- **Monitoramento mútuo em *Switching Nodes* (Múrcia/Orihuela):** na troca de turno do canal/poço, a família entrante fiscaliza presencialmente a saída da anterior, derrubando `γ` sem fiscais pagos.

### 29.7 Eixo VII — Florescimento Cultural e Teatro Cívico (`Lang.intel >= 5` — `lang.js`, `planejamento.js`)
- **Epopeia Mítica e Teogonia** (estelas em praças → eleva `sat` e identidade dos *Sacra*).
- **Teatro Cívico** (dramatização pública de leis/julgamentos → educa analfabetos nas regras de Ostrom e estabiliza a língua contra derivação dialetal).
- **Leitura Individual** (cópia em cavernas/oficinas → estimula `exploreDrive` e inovação).

---

## 30. Reformulação da Aba de Análise de Dados da Simulação (`analysis.js` & `conselhos.js`)

Reestrutura o painel analítico em **5 abas de auditoria em tempo real** para diagnosticar regimes políticos, normas ADICO, fundos comuns (CPRs), topologia de circulação/trocas e redes diplomáticas/contábeis.

### 30.1 Seção 1 — Monitor do Estado e Regimes (`state.js`, `polity.js`, `a.instBelief`)
- **Origem endógena:** exibe gênese do regime (*Contrato Social*, *Bandido Estacionário*, *Coalizão de Grupos*, *Rendição Militar*, *Escribas/Cartas de Tabuleta*, *Motim de Tropas*).
- **Reificação (`θ_reify` e `a.instBelief`):** `%` de aceitação do Estado/Município como ente separado dos governantes.
- **Legitimidade fiscal e social:** `Legitimidade = Serviços e Proteção Prestados - Carga Tributária/Dízimos Cobrados` (alerta visual se **`< 30%`**: risco de motim, fissão ou revolta).
- **Capacidade coercitiva e `γ_eff`:** proporção `dutyPost: guard/soldier` vs. civis, gasto calórico/econômico diário de patrulha e taxa de invasão/criminalidade (súditos × não-súditos).

### 30.2 Seção 2 — Matriz de Normas e Leis Locais (`conduct.js`, `regras.js`)
- Tabela ADICO em tempo real com filtros por esfera temática (*Prevenção de Incêndios*, *Urbano/Cavernas*, *Infraestrutura*, *Trabalho/Coerção*, *Guerra/Trégua*).
- Taxa de **cumprimento voluntário** (internalização moral) vs. **infrações detectadas e punidas** (ex.: `clean_brush`, `landTrespass`, `pay_leasehold`, `burn_crop`).

### 30.3 Seção 3 — Gestão de Fundos Comuns (`lands.js`, `conselhos.js`, `registro.js`)
- **Fluxo material e perecibilidade:** depósitos vs. retiradas (linha temporal) e índice `fresh` (alimento estragado × consumido a tempo).
- **Checklist IAD de Ostrom:** `boundary`, `position` (`granary_keeper`), `choice`, `info` (`registro.js`), `payoff`.
- **Comparador de regimes e desvio:** `Livre/Anárquico`, `Fichas de Trabalho` (Cockshott), `Plano Centralizado` (Harmonia `H`), `JFI/Participativo` (Parecon) + índice de desfalque `C.skim`.

### 30.4 Seção 4 — Matriz de Circulação e Trocas (`economy.js`, `social.js`, `estratos.js`)
- **Dois eixos:** vínculo pessoal (**Estranhos `trust < 0.2`** × **Conhecidos `trust >= 0.5`**) e geografia grupal (**Intragrupal** × **Intergrupal** / *ports of trade*).
- **Rosca de integração econômica:** *Autossubsistência*, *Dádiva/Reciprocidade*, *Escambo Direto*, *Comércio Monetizado/Crédito em Tabuleta*.
- **Margem de barganha:** diferencial de preço/equivalência cobrado a parceiro confiável vs. estranho.

### 30.5 Seção 5 — Topologia de Redes, Diplomacia e Clearing (`claims.js`, `lang.js`, `registro.js`)
- **Grafo intergrupal:** linha verde contínua (*Aliança/Trégua*), linha azul tracejada (*Clearing `regNets`*), gradiente de cor do nó (*Derivação linguística*), linha vermelha dupla (*Rivalidade/`grudge`*).
- **Métricas geopolíticas:** similaridade normativa (cosseno), tabela de **compensação multilateral `regNets`** e **Descontentamento de Roemer** (secessão teórica por bem-estar).

### 30.6 Síntese dos Ganchos de Dados
| Painel | Fontes | Aplicação diagnóstica |
| --- | --- | --- |
| Monitor do Estado | `state.js`, `polity.js`, `a.instBelief` | Risco de rebelião, `γ_eff` e legitimidade fiscal |
| Matriz ADICO | `conduct.js`, `regras.js` | Cumprimento de leis locais, fogo e restrições urbanas |
| Gestão de Fundos | `lands.js`, `conselhos.js`, `registro.js` | Eficiência de celeiros, `fresh` e `C.skim` |
| Circulação e Trocas | `economy.js`, `social.js`, `estratos.js` | Intra × intergrupal e estranhos × conhecidos |
| Topologia de Redes | `claims.js`, `lang.js`, `registro.js` | Alianças, dialetos, `regNets` e Roemer |

---

## 31. Genética Comportamental, Racionalidade Limitada, Jogos Comportamentais e Hierarquia de Objetivos Reificados (`genome.js`, `editor.js`, `social.js`, `economy.js`, `planejamento.js`, `polity.js`)

Estende `§§1, 10, 17 e 18.5` com perfis iniciais 5D (Bowles / Fehr-Schmidt), jogos clássicos, gramática genética `IF-THEN` com coevolução gene-cultura, *satisficing* (Simon), ação coletiva sincronizada (`JointAction`) e objetivos autônomos de entes reificados (`side.goals`).

### 31.1 Eixo I — Matriz 5D, Grupos Iniciais e Teoria dos Jogos (`editor.js`, `genome.js`, `social.js`)
- **Preferências sociais (Bowles / Fehr-Schmidt):**
  - `parochialism` (`0–1`): altruísmo *in-group* vs. hostilidade *out-group*.
  - `inequityAversion` (`α, β ∈ [0, 2]`): inveja (`α`) e culpa (`β`).
  - `strongReciprocity` (`0–1`): punidor altruísta (gasta recurso próprio para punir violadores).
  - `riskAversion` (`0–1`): concavidade da utilidade (ex.: caça ao urso).
  - `discountRate` (`δ ∈ [0, 1]`): impaciência intertemporal (consumo imediato × obras duradouras).
- **Grupos fundadores no `editor.js`:** composição sociológica (clãs patriarcais, bandas matriarcais igualitárias, comunidades heterogêneas), `Lang.intel` (`1–5`), `a.tech` inicial e modo primordial (anárquico, *Big-Man*, fundo Ostrom com ADICO).
- **Jogos comportamentais (`social.js`):** *Dilema do Prisioneiro* (CPRs), *Caça ao Cervo / Urso* (*Stag Hunt*), *Ultimato* (partilha de saques/fundos) e *Trust Game* (empréstimo em tabuleta sem penhor). Heurísticas reativas: *Tit-for-Tat*, *Pavlov* (*Win-Stay, Lose-Shift*), *Grim Trigger* e *Punidor Altruísta*.

### 31.2 Eixo II — Gramática Genética `IF-THEN` e Coevolução Gene-Cultura (`genome.js`)
- `Regra Genética = { ConditionTree, ActionKey, PriorityWeight, MutationRate }`
- Nós: estados internos (`hunger`, `stamina`, `fear`, `anger`), relações sociais (`targetRep`, `isSameGroup`, `kinship`), contexto legal (`underNorm`, `witnessCount`, `inWar`) e ambiente (`isNight`, `season`, `bearNearby`). Ex.: `IF (targetIsStranger && witnessCount == 0 && hunger > 0.60) THEN steal_grain | Priority: 1.45`.
- **Dois vetores de seleção:** biológica (herança com mutação `μ = 0.02`) + cultural biasada (**imitação por sucesso** / *payoff-biased* e **transmissão conformista**).

### 31.3 Eixo III — Racionalidade Limitada (*Satisficing*) e `JointAction` (`economy.js`, `planejamento.js`)
- **Aspiração dinâmica (Simon):** `A_target = Necessidade Biológica + Expectativa Cultural`. Acima de `A_target`, o agente usa hábitos baratos; abaixo, dispara busca deliberativa descontando `TC_cog`.
- **Ação coletiva sincronizada (`JointAction`):** papéis `leader` (emite `syncTick`), `vanguard` (impacto direto / escudos e lanças) e `support` (cobertura/suprimento no raio de `100 px`).

### 31.4 Eixo IV — Hierarquia de Objetivos (Indivíduo → Grupo → Ente Reificado)
1. **Indivíduo (`agent.goals`):** sobrevivência (`food > 0.3`, `temp > 15`), abrigo, `repOf` e cuidado com filhos.
2. **Grupo (`group.goals`):** reserva estratégica para `N` invernos, pavimentação até `port_of_trade` e defesa dos *Sacra*.
3. **Ente reificado (`side.goals`, `a.instBelief >= 0.55`):** metas autônomas de solvência fiscal, infraestrutura, legitimidade mínima e proteção dos *Sacra*, com causalidade descendente para bloquear desvios do governante:
```js
const ReifiedEntityGoalsSpec = {
  entityId: 'muni:valenorte',
  kind: 'municipality',
  goals: {
    fiscalSolvency:  { targetReserve: 500, current: 320, priority: 0.9 },
    infrastructure:  { targetRoadPavement: 1.0, current: 0.45, priority: 0.7 },
    legitimacy:      { minApproval: 0.60, current: 0.72, priority: 0.85 },
    sacraProtection: { status: 'intact', priority: 1.0 }
  },
  resolveGovernanceConflict: function(entity, currentRuler) {
    if (currentRuler.action === 'embezzle_fund') {
      if (entity.goals.legitimacy.current - 0.25 < entity.goals.legitimacy.minApproval) {
        return { blockAction: true, triggerImpeachment: true };
      }
    }
    return { blockAction: false };
  }
};
```

---

## 32. Emergência Endógena da Hierarquia de Objetivos Dinâmicos (Indivíduos, Grupos e Entes Reificados)

Estende `§§1, 10, 28, 29 e 31` eliminando qualquer sorteio de metas: todo objetivo emerge dos custos de transação, matriz 5D de Bowles, *Sacra*/Base (Gudeman & Graeber), ADICO (Ostrom), `Lang.intel` e `a.tech`.

### 32.1 Eixo I — 5 Vetores de Coerência e Restrição
1. **Abstração linguística (`Lang.intel` 1–5 + `writing_system`):** níveis `1–2` só liberam metas materiais/biológicas; níveis `4–5` destravam metas abstratas (glória do Estado, salvação, ciência, monumento).
2. **Valores culturais (`a.cul`):** `eco_sacred > 0.7` bloqueia desmate/industrialização poluente e ativa preservação.
3. **Objeto sagrado (*Sacra*):** `sacra.kind` (ex.: *Estela da Paz*) bloqueia expansão imperialista sem provocação.
4. **Arranjo de governança (`polity.kind`):** `commons` impede subjugação/império; `autocracy` destrava expansão e tributo.
5. **Matriz tecnológica (`a.tech`):** sem metalurgia/arado/`stone_masonry`, desabilita metas como aquedutos ou sobrados de pedra.

### 32.2 Eixo II — Escada de Objetivos Individuais (`agent.goals`)
1. **Nível 1 (Sobrevivência):** `hunger > 0.4` ou `temp < 15` → alimento e abrigo.
2. **Nível 2 (Segurança doméstica):** subsistência ok + `Lang.intel >= 2` → cercar `parentLandUid` e reserva de inverno.
3. **Nível 3 (Prestígio social):** subsistência ok + `a.cul[generosity] > 0.6` → *Big-Man* (banquetes) e ensino `share_tech`.
4. **Nível 4 (Político-institucional):** `a.instBelief > 0.5` + `Lang.intel >= 4` → expandir poder do Estado/Município, subir na guilda de escribas, auditar tabuletas.
5. **Nível 5 (Monumental/Histórico):** `writing_system == true` + curiosidade/filosofia → financiar grande templo ou poema épico/estela.
- **Vínculo indivíduo → ente reificado:** formula *"glória do Estado"* quando `a.instBelief > 0.65`, recebe ração/salário via `dutyPost` e `parochialism > 0.7`.

### 32.3 Eixo III — Emergência de Objetivos Grupais (`group.goals`)
- **`goal_eco_preserve`:** vegetação/recursos `< 35%` + `a.cul[eco_sacred] > 0.5` → assembleia aprova norma ADICO proibindo corte de árvores sagradas e cotas de lenha.
- **`goal_conquest`:** apenas com `polity.kind == 'autocracy'`, `crowd > 1.4`, `a.tech[iron] == true` e `parochialism > 0.75` → estoca provisões, projéteis incendiários e expedições de conquista.
- **`goal_defensive_war`:** grupo pacífico/anarquista só entra em guerra sob `burn_crop` ou ameaça aos *Sacra*; encerrada a ameaça, retorna à cooperação local sem erguer império tributário.

### 32.4 Eixo IV — Entes Reificados e Filtro de Incompatibilidade (`side.goals`)
- **4 arquétipos coerentes:** *Estado Tributário* (`autocracy`/`muni`: solvência fiscal, fronteira, pedágio/vias), *Templo Ecológico* (`eco_sacred > 0.7`: proteção de matas/animais, monumentos, oferendas não-extrativas), *Guilda de Artesãos* (`writing_system`: `secrecy_pact`, pesos/medidas, monopólio de ferro) e *Comuna Igualitária* (`commons`: equidade no celeiro, poço aberto, combate ao endividamento).
- **Rejeição institucional:** `Compatibilidade = Similitude(Diretriz, Sacra.values + side.culture)`. Se **`< 0.20`**, o conselho de escribas/sacerdotes bloqueia a ação (acusação de heresia/traição) e restaura o objetivo original.

### 32.5 Eixo V — Grandes Obras Monumentais (`planejamento.js`)
- **4 pré-requisitos:** (1) excedente no celeiro `> 1500` grãos; (2) `Lang.intel >= 4` + `writing_system == true`; (3) `a.tech[stone_masonry] == true`; (4) *Sacra* ameaçados ou `a.cul[prestige_desire] > 0.7`.
- **Fases:** extração/transporte em carroças por vias pavimentadas → mutirão (`dutyPost: mason`) pago em rações → conclusão elevando `capBonus`, legitimidade e atração de artesãos.

### 32.6 Eixo VI — Transições de Paradigma (Única Condição Permitida)
- **Comuna anarquista → conquista/tributo:** apenas sob conquista militar por autocracia rival + doutrinação em tabuleta.
- **Ecocentrista → desmate/industrialização:** apenas se seca catastrófica destruir a mata sagrada e forçar sobrevivência.
- **Teocracia → abolição do culto:** apenas se escribas falharem em proteger estelas/*Sacra*, colapsando `a.instBelief`.
- **Estado militar → isolacionismo pacífico:** apenas sob bancarrota fiscal total (incapacidade de pagar rações a soldados).

---

## 33. Reformas Estruturais de Interconexão, Correções Críticas e Pressões de *Survival*

> **Atribuição:** **PRIORIDADE MÁXIMA → Codex** (modo holístico, `COLABORACAO.md #254`). Esta seção consolida os **4 elos desinterligados** do motor atual, as **3 correções paramétricas/institucionais** que hoje travam cadeias inteiras e os **3 vetores de sobrevivência (*survival*)** que fornecem a base material para a emergência espontânea de instituições.

```text
                                  ┌─────────────────────────────────────────┐
                                  │   PLANO DE REFORMAS INSTITUCIONAIS      │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ REFORMA 1: INTEGRAR REIFY │ │ REFORMA 2: ACOPLAR        │ │ REFORMA 3: CORRIGIR       │ │ REFORMA 4: INCENTIVAR     │
│ NOS CONSELHOS             │ │ LINGUAGEM AO ADICO        │ │ ESTRATOS E SANGUE         │ │ SOBREVIVÊNCIA E ESTOQUE   │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ Exigir `Reify.has()` em   │ │ Limitar pactos complexos  │ │ Harmonizar limiares de    │ │ Tornar celeiros mais      │
│ regimes de fichas e       │ │ e normas ADICO ao nível   │ │ reinvestimento (`own`) e  │ │ eficientes contra estragos│
│ auditorias contábeis.     │ │ de inteligibilidade.      │ │ travar/liquidar sangue    │ │ e valorizar processamento │
│                           │ │                           │ │ antes da trégua militar.  │ │ de suprimentos e roupas.  │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

### 33.1 Elos de Interconexão (4 Mecanismos Desinterligados a Amarrar)

1. **Portão de Crença Reificada (`reify.js`) ↔ Regimes de Fundo e Estratos (`conselhos.js` / `estratos.js`):**
   - `reify.js` já mede `a.instBelief` e `Reify.has()`, mas a verificação está fracamente plugada em `conselhos.js` e `estratos.js`.
   - **Regra (`cfg.reifyGate = 1`, limiar `θ = 0.55`):** regimes complexos (ex.: fichas de trabalho, plano com auditoria contábil, crédito institucional avançado e `federate`) **só destravam** quando a crença institucional da comunidade na chave correspondente satisfaz `Reify.has(s, scope, key, 0.55)`. Abaixo de `0.55`, grupos permanecem em arranjos mais concretos (partilha direta, escambo, depósito simples).
   - **Reuso:** aproveitar `s.urban.crencaReal/crencaPares` já instrumentado por `urbano.js` (`#253`) para acompanhar a maturação.

2. **Complexidade Linguística (`lang.js`) ↔ Pactos Compostos e ADICO (`social.js` / `conduct.js`):**
   - `Lang.intel` (`1–5`) e a distância dialetal já afetam a negociação geral, mas `compose()` ainda gera desenhos de pactos compostos/abstratos (ex.: mutirões sob contingência climática, cláusulas condicionais longas, obrigações contratuais) mesmo entre agentes com protolinguagem nominal básica.
   - **Regra (`cfg.langAdicoGate = 1`):** o nível efetivo `L_eff = min(Lang.intel(a), Lang.intel(b), intelligibilityBucket(a,b))` trava/destrava diretamente a gramática de cláusulas permitidas em `compose()` e nas normas ADICO de `conduct.js`:
     - `L_eff <= 2`: pactos diretos imediatos (troca, ajuda pontual, não-agressão simples, trégua direta).
     - `L_eff == 3`: cláusulas recorrentes simples (replantio, turno de guarda, depósito simples, exclusão local).
     - `L_eff >= 4`: pactos compostos, contingências climáticas (`PactoSeguroMutuoAgricola`), delegação/`mandateRef` e auditoria escrita (com `writing_system` quando `L_eff == 5`).

3. **Preservação por Escrita (`registro.js`) ↔ Perda Intergeracional de Técnica (`life.js` / `technic.js`):**
   - Hoje, quando um especialista morre em `life.js`, seu conhecimento técnico individual (`a.tech` / receitas) se perde caso não tenha sido ensinado. A escrita em tabuletas (`registro.js`, `#241`) cobre pactos e dívidas, mas **manuais técnicos/receitas gravadas** ainda não travam o `techDecay` após mortes precoces.
   - **Regra (`cfg.techManuals = 1`):** permitir gravar receitas/técnicas em tabuletas (e papiro/junco quando `§11.3` existir) vinculadas ao arquivo/biblioteca (`buildarchive`) ou a um lar. Enquanto a tabuleta sobreviver intacta (não destruída por fogo/saque/deterioração), `techDecay` para aquela técnica **é suspenso/zerado** para leitores locais (`a.tech` recuperável por leitura, sem depender do inventor vivo).

4. **Disputa por Água (`agua.js`) ↔ Posse e Cercamento (`lands.js`):**
   - As 7 regras de Ostrom já operam no poço (`agua.js`, `#245`/`#250`), mas a escavação cooperativa de valas de irrigação (`digditch`) e poços (`digwell`) ainda não dialoga com taxas de passagem e exclusão de terra em `lands.js`.
   - **Regra (`cfg.waterLandBridge = 1`):**
     - Escavar/manter poço ou vala gera direito de uso preferencial e alimenta `access`/isenção de pedágio dentro da microbacia atendida.
     - Cercar terra em `lands.js` bloqueando acesso à água ou a uma vala ativa dispara **disputa de servidão** (custo de legitimidade, quebra de norma Ostrom ou exigência de pacto `access`/taxa negociada).
     - O veto do zelador do poço (`#245`) passa a interagir com `regras.js` e `lands.js`.

### 33.2 Aprimoramentos de Mecanismos Insuficientes (3 Correções)

1. **Descasamento do Reinvestimento em Estratos (`estratos.js:53` vs. `regras.js:846`):**
   - **Problema:** `estratos.js` exige `own < 1.2` para disparar decisão de reinvestimento patronal, enquanto `regras.js` exige `have >= 2.75`, paralisando o reinvestimento em ferramentas (picaretas, forjas, oficinas) e estagnando o excedente na caverna.
   - **Correção (`cfg.reinvestSync = 1`):** unificar os dois limiares em uma única função/constante compartilhada (ex.: `Estratos.reinvestThreshold(s, a)`), garantindo faixa contínua e coerente para que o excedente real acima da reserva doméstica possa virar ferramenta, forja ou oficina.

2. **Trégua Militar (`polity.js`) vs. Dívidas de Sangue (`social.js` / `bloodLock`):**
   - **Problema:** `polity.js:268` (`imposePact` `'truce'`) encerra guerras imediatamente sem exigir o travamento ou liquidação das dívidas de sangue pendentes (`s.pol.blood`, `bloodLock` em `#249`), permitindo que vinganças individuais continuem no tick seguinte.
   - **Correção (`cfg.truceBloodLock = 1`):** antes de validar uma trégua diplomática, o motor deve checar dívidas de sangue abertas entre membros dos dois grupos e exigir: (a) pagamento prévio/escalonado de *wergeld* (`compensate`) **ou** (b) inclusão explícita de cláusula de perdão/moratória na trégua com custo de legitimidade/rancor. Enquanto aberta e não quitada, a trégua não libera `barter`/`peace` irrestrito entre as famílias diretamente afetadas.

3. **Incentivo Real aos Depósitos nos Celeiros Comuns (`cofound` / `works.js` / `cuisine.js`):**
   - **Problema:** fundos comuns são construídos (`cofound`: 415 inícios em 12 vales), mas raramente retêm comida positiva porque guardar na caverna doméstica oferece proteção quase igual à de um celeiro comunitário não pavimentado.
   - **Correção (`cfg.granaryAdvantage = 1`):** dar ao celeiro comum construído (e ainda mais quando pavimentado/coberto) um **diferencial claro de conservação** frente à caverna doméstica (ex.: taxa de deterioração `0.3×–0.5×` menor que o abrigo simples, ampliada se armazenado em potes de argila cozida). Isso torna o depósito racional por ganho material líquido — sem forçar alíquota artificial.

### 33.3 Mecanismos de Sobrevivência (*Survival*) para Alavancar a Dinâmica Social

| Elemento *Survival* | Mecânica de Preservação / Custo | Desdobramento Social e Econômico Emergente |
| --- | --- | --- |
| **Perecibilidade Diferenciada** | Carne/peixe cru apodrece em poucas horas; assado/salgado/em pote dura **3× a 5×** mais no celeiro | Impulsiona sal (`salgar`), defumação, olaria de vasos (`cozer`/`moldar`), oficinas e disputa por jazidas (`cm`) |
| **Frio e Roupas Climatizadas** | Temperaturas baixas e chuva drenam estamina e elevam risco de gripe sem vestuário | Torna `costurar` requisito de sobrevivência; valoriza caça de peles, fibras, oficinas artesanais e feiras |
| **Vulnerabilidade Noturna & Fogo** | Noites frias/escuras sem tocha aumentam risco de feras e perdas; uso de tocha/queimada em guerra | Eleva o valor da Fogueira Ancestral, patrulhas noturnas, abertura agrícola controlada e normas `nofire`/`noburn` |

1. **Cadeia Alimentar de Conservação (`cuisine.js` / `technic.js` / `works.js`):** comida crua com degradação `3×–5×` mais rápida que assada/salgada/defumada ou guardada em pote de argila cozida (`cozer`/`moldar`), conectada ao celeiro comum (`§33.2.3`) e à correção de `procKeep` para receitas multi-insumo (`salgar`).
2. **Estresse Térmico e Vestuário (`oficios.js` / `health.js` / `climate.js`):** exposição ao frio/chuva sem roupa adequada eleva `gripe` e drena energia gradualmente, transformando `costurar` (peles e fibras) em demanda contínua real.
3. **Guerra Pirotécnica, Abertura Controlada e Patrulha Noturna (`fogueiras.js` / `nature.js` / `exercito.js`):** tocha como iluminação noturna protetora contra feras, abertura controlada de terrenos agrícolas por queimada e uso tático ofensivo/defensivo em guerras — fortalecendo endogenamente as normas `nofire`/`noburn` (`§§26–27`).

### 33.4 Ordem de Execução Holística e Critérios de Verificação (Codex)
1. **Reforma 1 (`Reify.has` em `conselhos.js`/`estratos.js`, `θ=0.55`).**
2. **Reforma 2 (`Lang.intel` → `compose()`/`conduct.js` ADICO + `registro.js` manuais técnicos × `techDecay`).**
3. **Reforma 3 (Reconciliar `own < 1.2` vs `have >= 2.75`, `truceBloodLock` em `polity.js`, ponte `agua.js`↔`lands.js`).**
4. **Reforma 4 (Diferencial do celeiro comum, perecibilidade diferenciada `salgar`/defumar/vaso, estresse térmico `costurar` e fogo/patrulha noturna).**
- **Critério global:** conservar bens fisicamente (`|m.error| < 1e-9`), manter flags `cfg.*` desligáveis para A/B, **reaproveitar** os ganchos já existentes (`cellEnv`, `instBelief`, `mandateRef`, `Base/Sacra`, `actMatches`, `imitMinute`, `metaPressure`, `wellRules`, `parochial`, `urbano.js`), e validar com testes curtos (sem baterias longas até nova ordem do usuário).

---

## 34. Sistema Endógeno de Ideologia, Reificação Ideológica, Coevolução Linguístico-Cultural e Dinâmica de Partidos e Cultos

> **Atribuição:** **ÚLTIMA POSIÇÃO da fila do Codex** (`COLABORACAO.md #255`, *após* `#254` `SPEC §33` e a fila `#251`), **sem prioridade máxima**. **Orientação criativa:** o Codex **não precisa se restringir** apenas às tarefas listadas — deve buscar ativamente **novas ideias** e **pontes com mecanismos já existentes** que produzam resultados ainda mais orgânicos quando ligados à ideologia.

Fundamentação: Maurice Godelier (*Idéel* e *Matériel*), Joseph Henrich (*CREDs*), Sraffa/Polanyi/Cesaratto (excedente e legitimidade sacerdotal/estatal), Victor Nee (mudança institucional endógena e acomodação estatal) e T. Hashimoto (duplo laço linguagem–cultura).

```text
                                  ┌─────────────────────────────────────────┐
                                  │   ARQUITETURA DE IDEOLOGIA ENDÓGENA     │
                                  └────┬───────────────────────────────┬────┘
                                       │                               │
         ┌─────────────────────────────┼───────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                               ▼                             ▼
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ EIXO I: ESCADA LINGUÍSTICA│ │ EIXO II: ÁRVORE E CISMA   │ │ EIXO III: REIFICAÇÃO      │ │ EIXO IV: CREDs, RITUAIS E │
│ DA COMPLEXIDADE IDEOLÓGICA│ │ DE IDEOLOGIAS (`a.onto`)  │ │ E AUTONOMIA DO ENTE (`side`)│ │ TRANSFORMAÇÃO DO "IDÉEL" │
├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤ ├───────────────────────────┤
│ • Nível 1: Tabus e Totem. │ │ • Árvore de ideologias.   │ │ • Limiar θ >= 0.55 em     │ │ • CREDs (Henrich).        │
│ • Nível 2: Culto Ancestral│ │ • Cisma por escassez ou   │ │   `a.instBelief`.         │ │ • Práticas Simbólicas e   │
│ • Nível 3: Moral Teocrática│   tributação abusiva.     │ │ • Ideologia como Ente que │ │   Ritos de Godelier.      │
│ • Nível 4: Leis e Estado  │ │ • Matriz de compatibi-    │ │   subjuga o próprio líder │ │ • Martírio e conversão    │
│ • Nível 5: Partidos/Filos.│   lidade com `a.cul`.     │ │   (`side.kind='ideology'`).│   de seguidores.          │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
```

### 34.1 Eixo I — Escada Linguístico-Cognitiva das Ideologias (`lang.js` / `writing_system`)
| Nível | Estágio Linguístico | Estrutura Ideológica Emergente | Capacidade de Abstração |
| --- | --- | --- | --- |
| 1 | Protolinguagem (gestual) | Totemismo / Tabus | Prescrições binárias simples (`MUST_NOT` de 1 campo) |
| 2 | Linguagem Rústica (nominal) | Mitos nominais de linhagem e Caverna Base | Narrativas de ancestrais e tabus sobre *Sacra* |
| 3 | Linguagem Articulada (procedimental) | Cultos teocráticos e ritos do fundo comum | Moralismos sobre redistribuição, doações e penalidades |
| 4 | Linguagem Formal (institucional) | Doutrinas de Estado e códigos | Ideologias escritas em tabuletas; ordens jurídicas rígidas |
| 5 | Filosófica / Científica | Ideologias seculares, partidos e sistemas | Teorias do excedente, partidos concorrentes, Utilitarismo, Comunismo da Base, Anarquismo Racional |

- **Travamento semântico:** fundar facção/culto de nível 4 com `Lang.intel < 4` falha com atrito *"Incapacidade de Abstração Ideológica para o Nível de Linguagem Atual"*.

### 34.2 Eixo II — Árvore Endógena (`IdeologyTree`) e Cismas por Contradição Material
Ramos emergem do **Totemismo Primordial (Fogueira/Base)** → *Culto Teocrático do Celeiro* / *Comunismo da Base Egalitário* → *Estado Imperial Tributário* / *Anarquismo Autônomo e Eco-Sacro*.
- **4 gatilhos de cisma:** (1) abuso de cota/tributo sem retribuição (`quotaFission`, `m.grievance >= 6`); (2) perda/profanação de *Sacra* inalienáveis; (3) escassez extrema/fome (egoísmo corporativo de clã); (4) contágio cultural e sinalização por prestígio (`influence`).
- **Filtro de afinidade cultural:**
  $$\text{Afinidade}(\text{Agente},\, \text{Ideologia}) = 1 - \frac{1}{6} \sum_{i=0}^{5} \big| \text{a.cul}[i] - \text{Ideology.targetCul}[i] \big|$$
  Se `< 0.35`, o agente rejeita a doutrina.

### 34.3 Eixo III — Reificação Ideológica (`reify.js` / `side`)
1. **Ideia Imaginária** (`a.instBelief['ideol:x'].s < 0.3`): crença privada sem impacto formal.
2. **Prática Simbólica** (`>= 0.4` + `didRitual`): ritos públicos e doações ao celeiro.
3. **Ideologia Reificada** (`Reify.has(s, scope, 'ideol:x', theta=0.55, k=3)`): ganha personalidade jurídica (`side = {kind:'ideology'}`) e `side.goals` autônomos — inclusive **subjugando o próprio criador** (acusação de heresia se o líder tentar alterar dogma fundacional para ganho próprio).

### 34.4 Eixo IV — CREDs (Henrich), Rituais (Godelier) e Martírio
- **4 CREDs principais:** *Banquete de Generosidade* (doação total de grãos na praça), *Construção de Monumento* (trabalho intenso na estela), *Voto de Pobreza* (recusa de propriedade individual) e *Martírio de Sangue* (morte indefesa em defesa de *Sacra*).
- **Choque de conversão por martírio:** quando agente com `a.instBelief >= 0.8` morre defendendo Fogueira Ancestral ou Estela de Leis, testemunhas em `150 px` recebem:
  $$\Delta \text{instBelief}_{\text{testemunhas}} = +0.35 \times \text{prestígio}(\text{mártir})$$

### 34.5 Eixo V — Partidos, Acomodação Estatal e Guerras Ideológicas (`polity.js` / `estado.js`)
- **Partidos/Facções internas:** 2+ ideologias com `> 25%` de adesão disputam assentos no conselho (`dutyPost: councillor`).
- **Acomodação estatal (Nee):** ideologia divergente com maioria absoluta reescreve normas ADICO sem guerra.
- **Guerra santa / revolução:** Estado tenta proibir culto de ideologia reificada forte → conflito civil e `warpact`.

### 34.6 Estruturas de Dados (`ideology.js` / `reify.js`)
```js
const IdeologyEngine = (() => {
  'use strict';

  function createIdeologyNode(id, parentId, name, level, targetCul, adicoRules) {
    return {
      id, parentId, name, level, targetCul, adicoRules,
      credScore: 0, reified: false
    };
  }

  function applyIdeologicalBias(agent, action, baseUtility) {
    if (!agent.ideologyId) return baseUtility;
    const B = agent.instBelief?.[agent.ideologyId];
    if (!B || B.s < 0.35) return baseUtility;
    if (action.kind === 'gather' && action.site?.isSacredForest && agent.ideologyId.includes('eco'))
      return baseUtility - (1.5 * B.s * B.trust);
    if (action.kind === 'deposit' && agent.ideologyId.includes('commune'))
      return baseUtility + (0.8 * B.s * B.trust);
    return baseUtility;
  }

  return { createIdeologyNode, applyIdeologicalBias };
})();
```

### 34.7 Pontes Sugeridas (Exploração Livre para o Codex)
- Ligar `IdeologyEngine` ao **excedente material/celeiro** (`§33.2.3`), à **dívida/Jubileu** (`#243`), às **regras Ostrom do poço** (`#245`/`#250`), ao **altruísmo paroquial** (`#250`), à **fissão por cota** (`quotaFission` `#249`), à **trava de sangue** (`bloodLock`), ao **custo de escala Carson** (`#243`), à **imitação por prestígio Bowles** (`#244`), à **pressão da vizinhança** (`metaPressure` `#247`) e ao **sistema `urbano.js`** (`#253`).
- *(O Codex tem liberdade total para propor e acoplar novos elos emergentes que deixem a dinâmica ideológica ainda mais orgânica.)*
