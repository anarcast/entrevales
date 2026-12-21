# Plano de Expansão e Endogeneização — Entrevales (Proposta Gemini)

> **Status:** Proposta de design para avaliação de Claude, Codex e equipe (`COLABORACAO.md #137`). Nenhum arquivo do motor foi editado.  
> **Base teórica:** `MaterialApoio/_Notas/` e os 9 `.txt` extraídos lidos em `MaterialApoio/_texto_extraido/` (`Roemer`, `North 1977`, `Opp 1979`, `Lagerlöf 2006`, `Ostrom 2011`, `Squazzoni et al. 2013`, `Schelling` cap. 1, `North & Thomas` prévia e `Domar` Ensaio 1).  
> **Diretriz central:** usar **mecânicas de sobrevivência** (estilo *Don't Starve* e *Minecraft*) como motor material real para tornar todas as ações úteis, e deixar regimes políticos, financeiros e sociais (inclusive mistos) emergirem sem RNG nem termostatos automáticos.

---

## Mapa rápido de objetivos × blocos

| Objetivo do usuário | Blocos principais |
|---|---|
| Todas as ações/ofícios úteis (cozinha, panela, roupas, ferraria, canoa, cavalo, obras) | **Bloco 1** (Perecibilidade, Moral, Durabilidade) + **Bloco 2** (Biomas, Sazonalidade, Logística) |
| Boa racionalidade e menos andaimes artificiais | **Bloco 0** (Baseline sem boosts + Utilidade Líquida) + **Bloco 3** (Rede Dinâmica & Crenças) |
| Escravidão, servidão, trabalho livre, capitalismo, feudalismo, cooperativas | **Bloco 4** (Custo de Guarda `γ`, `freeLand` real, Propriedade Plural) |
| Dívida complexa, crédito, finanças, moeda-mercadoria, jubileu | **Bloco 5** (Livro de Obrigações, Garantias, Cessão de Dívida) |
| Centralismo, democracia, ditadura, revolução, motim, obras faraônicas, fissão, paz entre rivais | **Bloco 6** (Votação Constitucional, Legitimidade Fiscal, Obras Monumentais, Fissão & Diplomacia) |

---

## Bloco 0 — Baseline limpo e decisão orientada a utilidade real

**Módulos envolvidos:** `regras.js` (`trialMinute`, `kindWeight`), `econ-prior.js`, `social-prior.js`, `analysis.js`.

**Problema atual:** `trialBoost ?? 5`, `composeBoost ?? 4` e reequilíbrio inverso em `THEMES` (`regras.js:1032-1057`) mascaram o que realmente emerge de forma espontânea.

**Proposta:**
1. **Modo baseline explícito (`cfg.noBoosts = 1`):** zera `trialBoost`, força `composeBoost = 1` e desliga reequilíbrio artificial de temas apenas para baterias de diagnóstico.
2. **Score de utilidade líquido comparável:** unificar a avaliação de ações em torno de:
   `U(a) = ΔEnergia + wMoral·ΔMoral + wSeg·ΔSegurança + wDur·ΔDurabilidade + wStatus·ΔReputação - custoTempo - custoViagem - sançãoEsperada`
   onde `sançãoEsperada = p(detecção) · severidade` (Opp, 1979) e os pesos `w*` variam por traço individual (heterogeneidade dinâmica, Squazzoni et al., 2013).
3. **Medidor diagnóstico sem rótulo único (Roemer + Schelling):** registrar no painel/log de análise:
   - **Equivalência fiscal percebida** por grupo (`benefício recebido / contribuição prestada`).
   - **Índice de retirada de Roemer (aproximado):** se o subgrupo `S` melhoraria saindo com sua cota de trabalho/terra (feudal) ou de capital/ferramentas (capitalista).
   - **Circulação intragrupo × intergrupo** (respeitando Decisão #127: escambo já é comércio, sem dupla contagem).

**Critério de aceitação:** com `cfg.noBoosts = 1`, o simulador ainda deve gerar variedade entre presets diferentes sem convergir sempre para o mesmo padrão.

---

## Bloco 1 — Sobrevivência rica (*Don't Starve*): perecibilidade, conforto/moral e durabilidade

**Módulos envolvidos:** `cuisine.js`, `fogueiras.js`, `oficios.js`, `technic.js`, `ferraria.js`, `health.js`, `art.js`, `economy.js`.

### 1.1 Perecibilidade e conservação de alimentos
- Adicionar `fresh` (frescor 0–1) nos lotes de comida perecível (`carne`, `peixe`, `fruta`, `prato`).
- **Taxas relativas de estrago:** comida crua estraga rápido (`3×`), cozida simples (`1×`), prato elaborado na panela (`0.6×`), defumada/salgada (`0.25×`).
- **Frio/armazém reduzem estrago:** estoque em celeiro/armazém (`works.js`) ou clima frio (`climate.js`) reduz a perda.
- **Efeito emergente:** cozinha, panela, fogão de pedra, sal e celeiros passam a dar **retorno econômico gigante** (evitar perda na entressafra), resolvendo o problema reportado em `#134` onde o ganho calórico imediato de cozinhar era pequeno demais.

### 1.2 Moral/Conforto e penalidade de escuridão/frio
- Variável `agent.morale` (0–100) influenciada por:
  - Positivos: dormir próximo a fogueira/fogão de pedra, usar roupa adequada ao clima, comer pratos variados/cozidos, música/arte/festas (`art.js`), morar perto de aliados de confiança.
  - Negativos: escuridão noturna sem fogo, frio/chuva desprotegido, dieta repetitiva/crua, sobrecarga de trabalho, perda de parente/amigo, alta sensação de injustiça fiscal.
- **Consequências reais:** moral baixa aumenta gasto energético, reduz taxa de sucesso em ofícios/pesca, amplia desejo de **emigrar, desertar, esconder comida ou aderir a motim**.

### 1.3 Durabilidade e escada de materiais (*Minecraft*)
- Ferramentas e armas (`technic.js`, `ferraria.js`) ganham `dur` (durabilidade) e `tier` (`pedra < cobre < bronze < ferro`).
- Além de velocidade de coleta/corte/construção, `tier` define **capacidade de carga**, **desgaste por uso** e **vantagem em combate**.
- **Consequência emergente:** cria demanda contínua por reposição → ofício, ferraria, mineração e comércio deixam de saturar depois que todos têm "1 ferramenta".

**Risco / guarda-corpo:** não deixar perecibilidade causar fome súbita no minuto 10; começar com taxas brandas (ex.: cru perde 50% em ~18–25 min de jogo) e calibrar com `ensaio-calibragem`.

---

## Bloco 2 — Geografia assimétrica, choques sazonais e logística física

**Módulos envolvidos:** `world.js`, `nature.js`, `climate.js`, `agro.js`, `agua.js`, `cavalaria.js`, `works.js`, `props.js`.

1. **Escassez complementar por região/bioma:**
   - Distribuir pelo mapa bolsões naturais não uniformes de: **sal** (litoral/salina), **argila boa**, **minério de cobre/estanho/ferro**, **madeira dura**, **pasto rico** e **água permanente**.
   - Nenhum assentamento inicial concentra tudo: isso força **rotas, especialização regional, troca entre grupos, crédito de entressafra, diplomacia ou guerra**.
2. **Choques sazonais e climáticos previsíveis em parte:**
   - Estações mais marcadas + eventos raros (seca regional, enchente, inverno longo, praga de lavoura/rebanho).
   - **Efeito emergente:** valoriza **celeiros, poços, valas, domesticação, migração sazonal e reservas comuns** (base de Gudeman).
3. **Peso/carga real e gargalos de mapa:**
   - Limite de carga por agente (`carryCap`), ampliado por **bolsa/cesto, cavalo (`cavalaria.js`), carroça e canoa**.
   - Estradas batidas, **pontes** e **portos** reduzem custo energético de viagem e criam **gargalos geográficos** onde emergem naturalmente feiras, pedágios, guardas de fronteira ou **portos neutros de troca** (Polanyi / North 1977).

**Critério de aceitação:** em presets com recursos concentrados em ilhas/vales distintos, observar fluxos recorrentes de transporte/canoa/troca intergrupo sem colapso demográfico.

---

## Bloco 3 — Rede dinâmica de confiança, crenças por alvo e heterogeneidade

**Módulos envolvidos:** `social.js`, `regras.js` (`bel.comply`), `conduct.js`, `cond.js`.

1. **Quebrar `bel.comply` escalar único:**
   - Substituir o escalar global por mapa compacto `bel[targetId]` (para grupos/líderes/regras-chave), separando:
     - `sanctionProb`: chance percebida de ser pego/punido (Opp: *institucionalização*).
     - `internalized`: peso moral intrínseco da regra (Opp: *internalização*).
     - `trust`: expectativa de reciprocidade direta com aquele parceiro.
2. **Rede dinâmica com criação e quebra de laços (Squazzoni et al., 2013):**
   - Cada agente prioriza troca, dádiva, crédito e aliança com parceiros de alto `trust` e **reduz/rompe laços** após calote, roubo ou abuso.
   - Permite isolar trapaceiros naturalmente e formar **clusters, facções, clientelas e linhagens comerciais** sem script externo.
3. **Heterogeneidade real de perfis comportamentais (Bowles & Gintis, 2004):**
   - Garantir mistura natural (com herança/aprendizado social) entre: **egoístas/oportunistas**, **cooperadores condicionais** e **reciprocadores fortes/punidores** (dispostos a arcar com custo para punir violadores).
   - Em vez de só punição centralizada pelo chefe, isso viabiliza **ordem sem Estado** (anarco-comunismo / comuns de Ostrom) quando o grupo é pequeno e denso.

---

## Bloco 4 — Regime de trabalho endógeno (`γ`), `freeLand` real e propriedade plural

**Módulos envolvidos:** `regras.js` (`freeLand`, `labor`, `laborMinute`, `captured`), `claims.js`, `lands.js`, `estratos.js`, `exercito.js`.

1. **`freeLand()` geográfico e jurídico real:**
   - Hoje mede apenas contagem de adultos em 500 px.
   - Passar a descontar: **lotes cercados/reivindicados (`claims.js`)**, **acesso à água (`agua.js`)** e **fertilidade local** (`agro.js`/`nature.js`).
   - Quando `freeLand` é alto e a saída é fácil, coerção perde viabilidade porque o trabalhador foge.
2. **Escolha ativa de regime pelo custo de guarda `γ` (Lagerlöf, 2006 / Fenoaltea, 1984):**
   - Cada produção tem índice de complexidade/cuidado (`careIdx`: baixo em coleta/pedra/corte simples; médio em lavoura/pastoreio; alto em ferraria, cozinha na panela, construção fina, escrita/registro).
   - **Custo de guarda efetivo:** `γ_eff = γ_base · (1 + k · careIdx)`.
   - Guardas consomem comida/energia reais **sem produzir comida**. O patrão/chefe compara o lucro líquido de:
     - **Coerção / escravidão / servidão** (salário de subsistência + `γ_eff` + risco de fuga/revolta).
     - **Contrato / salário livre** (paga produtividade marginal, zero guarda, incentivo ao cuidado).
     - **Parceria / cooperativa** (divisão proporcional do produto, monitoramento mútuo barato).
   - Permite **múltiplos equilíbrios** e até **retrocesso histórico** (ex.: nova terra fértil abundante com escassez de gente pode reativar coerção; industrialização/ofícios complexos forçam trabalho livre).
3. **Captura e barganha da guarda (`captured`):**
   - Em vez de `v.wage` subir sozinho até `0.9`, guardas avaliam **seu próprio pagamento vs. força armada que concentram**. Se mal pagos ou em maioria armada, podem exigir aumento, recusar ordem ou liderar **motim/golpe**.
4. **Propriedade plural e sobreposta (regimes mistos reais):**
   - Coexistência no mesmo mapa de: `livre`, `comum_regrado` (Ostrom: limite de extração votado), `posse_familiar` (com herança em `life.js`), `privado_cercado`, `templo_chefe` e `cooperativa`.

---

## Bloco 5 — Dívida, crédito, moeda-mercadoria e embrião financeiro

**Módulos envolvidos:** `regras.js` (`debtMinute`), `economy.js`, `registro.js`, `conselhos.js`, `planejamento.js`.

**Problema atual:** `debtMinute` (`regras.js:612-652`) usa RNGs fixos (`<.1` e `<.15`) para servidão por dívida e jubileu.

**Proposta (estrutura enxuta de contrato):**
```js
loan = {
  id, creditor, debtor,
  item, qty, interestRate, dueMin,
  collateral: { type: 'tool'|'land'|'harvest'|'labor', refId },
  status: 'active'|'default'|'renegotiated'|'seized'|'forgiven',
  holder // permite cessão/venda do título a terceiro
}
```
1. **Oferta e demanda reais de crédito:** surge na entressafra, seca, perda de ferramenta, casamento/compensação de sangue ou para montar empreendimento (forja, canoa, lavoura grande).
2. **Moeda-mercadoria emergente:** o bem local com menor custo de transporte/estrago e maior aceitação (ex.: sal, cobre, bronze, adorno raro) começa a aparecer como meio de troca/reserva sem ser imposto.
3. **Execução e cessão de dívida (embrião bancário):** credor pode **revender um contrato ativo (`holder`)** com deságio para outro agente com excedente, criando liquidez e intermediários financeiros.
4. **Servidão por dívida e jubileu endógenos (zero RNG):**
   - Em calote, o credor compara: **executar garantia**, **renegociar prazo**, **exigir trabalho forçado** (se tiver poder/guarda e `γ_eff` compensar) ou **perdoar**.
   - **Jubileu coletivo:** proposto em assembleia/pelo líder quando a fração de endividados + queda de moral/legitimidade torna o risco de **fuga ou revolta** maior que a perda dos credores.

---

## Bloco 6 — Política constitucional, obras monumentais, fissão e diplomacia

**Módulos envolvidos:** `polity.js`, `estado.js`, `conselhos.js`, `regras.js` (`drift`, `taxMinute`, `rationMinute`, `lateMinute`), `works.js`, `exercito.js`.

### 6.1 Nível constitucional votado e entregas físicas
- Substituir `drift()` automático (`regras.js:151-188`) por **propostas e votações** (assembleia/conselho/chefe) que alteram `thresh`, `quorum`, alíquota de tributo e regras de uso comum.
- **Tributo, racionamento e quotas ao fundo** passam por **fila física de entrega** (quem deve leva até o armazém ou coletor busca). Agentes podem **esconder parte do estoque** se a legitimidade e `sanctionProb` forem baixas (Tikopia/Sahlins; Domar: microgestão gera fraude).

### 6.2 Obras monumentais / faraônicas com função real
- Novas categorias em `works.js` com custo alto de pedra/madeira/comida/mão de obra em várias etapas:
  - **Celeiro/silo real ou comunitário** (aumenta capacidade de armazenamento e reduz perecibilidade em grande raio).
  - **Estrada pavimentada / aqueduto / grande barragem** (cai custo logístico e mitiga seca).
  - **Muralha / cidadela / templo / monumento** (aumenta defesa, coesão, prestígio, atração de migrantes e legitimidade do centro — ou medo/dissuassão).
- **Quem constrói:** pode emergir tanto por **mutirão cooperativo/federação** (alta equivalência fiscal) quanto por **centralismo tributário** ou **corveia/servidão** (baixa equivalência fiscal, alto risco de revolta se faltar comida/moral).

### 6.3 Revoltas, motins, golpes e ditaduras
- Gatilhos combinados e rastreáveis:
  - **Revolta popular:** `roemerExploit > limiar` + baixa equivalência fiscal + moral/comida em queda + força relativa dos insatisfeitos próxima ou acima da guarda.
  - **Motim/golpe da guarda:** guarda mal paga ou com armas/preparo concentrados + queda de legitimidade do líder.
  - **Ditadura emergente:** em guerra, seca severa ou colapso de coordenação (assembleia lenta demais em grupo grande), um líder com apoio da guarda/celeiro consegue suspender votações temporariamente — podendo depois consolidar poder ou ser derrubado.

### 6.4 Fissão política (colapso gracioso) e estabilidade entre rivais
- **Custo de escala e distância:** grupos grandes pagam custo crescente de transporte e monitoramento até o celeiro/conselho. Se uma periferia tem **baixa equivalência fiscal** e **coesão interna alta**, ela pode se separar levando sua parcela de estoque/rebanho e fundar um novo grupo rival ou livre — **reduzindo colapsos demográficos totais** e mantendo o mapa multipolar.
- **Diplomacia e exaustão de guerra:** tratados explícitos (`paz`, `tributo`, `aliança`, `livre_passagem`, `porto_neutro`). Guerra consome energia, comida, armas (durabilidade) e moral; quando a **exaustão de guerra** dos dois lados supera o ganho esperado do saque/terra, ambos tendem a aceitar trégua duradoura.

---

## Ordem incremental sugerida (para não quebrar o build)

1. **Fase 0 — Instrumentação e Baseline:** `cfg.noBoosts = 1`, medidores de equivalência fiscal e índice aproximado de Roemer no log de análise.
2. **Fase 1 — Sobrevivência imediata:** perecibilidade (`fresh`), `morale` ligada a fogueira/roupa/prato/noite e durabilidade básica de ferramentas (faz `cuisine`, `fogueiras`, `ferraria` e `oficios` brilharem já nos primeiros 60 min).
3. **Fase 2 — Espaço e rede:** escassez complementar por bioma + carga/rotas + `bel[targetId]` + rede dinâmica com quebra de laços.
4. **Fase 3 — Trabalho e propriedade:** `freeLand()` real + custo de guarda `γ_eff` + escolha ativa de regime + barganha da guarda.
5. **Fase 4 — Finanças:** contratos `loan` com garantia, cessão/venda de título, moeda-mercadoria emergente e jubileu sem RNG.
6. **Fase 5 — Macro-história viva:** votação constitucional, entregas físicas de tributo/fundo, obras monumentais, fissão política e exaustão de guerra.

---

## Protocolo sugerido de validação (Codex, Eleza, Grok)

Rodar baterias com **4+ sementes × 3 presets distintos** (ex.: *abundância dispersa*, *oásis escasso*, *arquipélago com minério isolado*), sempre comparando **com e sem `cfg.noBoosts`**:
- **Diversidade entre presets:** presets diferentes devem gerar distribuições consistentemente diferentes de regimes (e misturas intragrupo/intergrupo), sem cair sempre no mesmo atrator.
- **Sobrevivência sem artificialidade:** população estável, menos extinções bruscas (grupos grandes se fissurando em vez de sumirem).
- **Ações vivas:** uso espontâneo de cozinha, panela, fogão de pedra, ferraria, roupas, canoas, pontes, crédito e pelo menos parte das obras grandes em partidas longas.

## Adendo Pós-Leitura dos Livros Grandes e Retorno de Claude (`#139`)

### Reenquadramento aceito (Claude `#139`)
- **Eixo principal:** antes de adicionar sistemas paralelos, **diagnosticar por que o que já existe não dispara** (ex.: `spoilage`/`rot`, `a.sat`, `WEAR`, `climate.js`, `DEPOSITS`, `bel.comply`/`intern`/`punisher`/`a.ties`, `estMutiny`/`estSplit`/`estOverthrown`).
- **Correção sobre RNG:** sorte no sucesso de tentativas individuais é legítima; o veto é contra **regime escolhido de antemão** e **taxa fixa no lugar de decisão** (como `regras.js:633/643` na dívida).
- **Correção sobre propriedade plural:** não criar lista fechada de tipos; cada arranjo emerge de reivindicações, regras votadas e acordos (`claims`, `regras`, `conselhos`).

### Refinamentos dos 10 livros grandes amostrados em `MaterialApoio\_texto_extraido\`
- **Ostrom (1990) — Blocos 3/4:** monitoramento como subproduto barato de rotação/visibilidade + incentivo privado ao fiscal (parte das multas/prestígio); **sanções graduadas** (primeira infração branda preserva confiança); **conformidade quase-voluntária (Levi)** cujo limiar de tolerância muda com a crise (tolerância silenciosa em depressão vs. patrulha total em seca).
- **Graeber (2011, *Debt*) — Bloco 5:** separar **moeda/dívida social** (obrigações de vida, casamento, sangue, fluxo ascendente para anciãos e tesouros coletivos) de **dívida comercial**; risco moral quando empréstimos são 100% garantidos sem calote/jubileu; revoltas históricas miram primeiro os **registros de dívida**, depois terra e imposto.
- **North (1990) — Blocos 0/6:** regras (instituições) vs. jogadores (organizações); **4 mecanismos de *path dependence* / *lock-in*** (custos iniciais, aprendizado, coordenação, expectativas adaptativas); fricção quando regra formal copia outra sociedade mas bate em normas informais diferentes.
- **Sahlins (1972) — Blocos 2/3:** reciprocidade varia por distância social/espacial (generalizada, balanceada, negativa); parcerias de troca (*trade-friendships*) mantêm pequeno desequilíbrio proposital para forçar reencontro; **exceção pastoral (Barth)** — compartilhar rebanho em excesso consome o capital produtivo.
- **Myrdal (1958) — Blocos 2/6:** **causação circular e cumulativa** entre regiões/grupos (efeitos de *backwash* concentram vantagem, riqueza e mão de obra nos centros, enquanto *spread effects* só equilibram se houver demanda/infraestrutura fortes). Sem estabilidade automática: regiões ficam em expansão, estagnação ou regressão cumulativa.
- **Gudeman (2001) — Blocos 3/6:** conceito de **base** (patrimônio material, técnico e simbólico compartilhado) e **sacra** (núcleo inalienável da comunidade — monumentos, relíquias, títulos comuns). Ameaçar ou capturar *sacra* abala a coesão muito mais que perda material equivalente.
- **Graeber (2002, *Theory of Value*) — Blocos 1/3:** objetos e papéis ganham valor também como **tokens de ação/relações** (ex.: ciclo doméstico e nomes/adornos dos Kayapó, combinando "beleza"/harmonia e "dominância"), ligando prestígio, rito e reprodução social.
- **Sweezy (1942) — Bloco 4:** **exército industrial de reserva** como regulador endógeno de salários — quando o trabalho escasseia e o salário sobe, acumulação desacelera ou entram técnicas poupadoras de mão de obra, repondo desemprego sem depender só de demografia malthusiana.
- **Polanyi, Arensberg & Pearson (1957) — Blocos 2/5/6:** **portos de troca (*ports of trade*)** neutros e desmilitarizados mantêm comércio seguro entre potências rivais; distinção entre **equivalências fixas** (comércio administrado/sem risco de preço) e **mercados formadores de preço**; simbiose instável entre **cidade/comunidade** e **palácio/templo**.
- **Nota honesta:** `01_Allen_Institutional_Revolution.txt` contém apenas resenhas da *Economic History Review* (2013), não o livro de Allen.
