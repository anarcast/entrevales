# SPEC v2 — Gramática Geral dos Regimes de Redistribuição, Base Informacional Mista, Cibernética (VSM), Tickets de Trabalho, Economia de Guerra e NIE

> **Nota do Claude 4 (28/12):** autoria do Gemini, 24/12, texto mantido como estava. Para implementar, vale `SPEC_FUNDO_COMUM_REVISAO_REGIMES.md`, que confere cada proposta com o código.

**Data:** 24/12/2026  
**Versão:** 2.0 (substitui e expande profundamente a v1 de 24/12/2026)  
**Autor:** Gemini  
**Escopo:** Evolução arquitetural de `conselhos.js` integrada a `registro.js`, `knowledge.js`, `conduct.js`, `cond.js`, `social.js`, `estratos.js`, `agro.js`, `works.js`, `spots.js`, `lang.js`, `moral.js`, `relig.js`, `ideology.js`, `reify.js`, `polity.js`, `campanha.js`, `combate.js` e `diplomacia.js`.  
**Estado:** Especificação de desenho (nenhum `.js` alterado por este documento).

---

## 1. Diagnóstico do estado atual no código

Auditoria direta nos arquivos atuais do simulador:

1. **Regimes rígidos e rótulo único (`conselhos.js:24`):** `REG = ['livre', 'fichas', 'plano', 'jfi']` não compõe dimensões independentes (ainda que `cfg.regimePorBem !== 0` já permita rodar regimes diferentes por bem em `conselhos.js:42–47, 270–334`).
2. **Escrita não é pré-requisito estrutural:** `fichas` e `jfi` operam integralmente mesmo sem escrita, sem casa de tabuletas (`registro.js`) e sem livros contábeis (`knowledge.js`). Hoje a escrita é apenas um bônus aditivo em `C.cap` (`conselhos.js:110–116`).
3. **Planejador impessoal e cego à importância:** `harmony(s, f, C, K)` (`conselhos.js:128–145`) calcula:
   $$H[k] = 1 - \frac{1}{\max(0.05, O/T)}, \quad O = \text{estoque} + \text{inflow}, \quad T = 3\cdot\text{draw} + 0.5$$
   Não recebe `P` como parâmetro, ignora utilidade, fome, doença, guerra e horizonte temporal. Trocar o planejador muda apenas o desvio `C.skim` (`conselhos.js:359–360`).
4. **Espaço de decisão estreito:** `runPlan` (`conselhos.js:340–387`) apenas divide `1/3` e `2/3` dos trabalhadores entre `k1` e `k2` (`a.planOrder`, consumido em `estratos.js:414–415`) e raciona `0.3 * estoque / N * household` (`conselhos.js:638`). Não define normas, equivalências, deduções sociais, metas agrícolas, obras, especialização nem coleta de informação.
5. **Onisciência implícita:** o planejador e os algoritmos `fichas`/`jfi` leem diretamente `f.stock`, `C.draw`, `C.inflow` e `a.rate` do estado global, sem base informacional mista, sem custo de medição e sem distorção estratégica.
6. **Guerra acoplada superficialmente ao fundo:** `campanha.js` já modela `effort = 1.4` em marcha/combate, ponto de reunião no fundo (`patio`), ração militar (`LEVA = 1.2` acima de `RESERVA = 0.5` por membro que ficou), deserção por fome (`campFome`) e cansaço (`w.cansaco[side]` com peso `.3` no voto de paz em `polity.js`). Porém, o regime de redistribuição em `conselhos.js` **não reage estruturalmente** à mobilização, baixas, feridos (`combate.js`), requisições, poder emergencial nem à histerese pós-guerra.

---

## 2. Mapa de referências teóricas e lições de desenho

### 2.1 Cibernética Organizacional e Teoria da Organização

| Autor / Obra | Conceitos centrais | Tradução direta no Entrevales |
|---|---|---|
| **Stafford Beer**, *Brain of the Firm* / *Viable System Model (VSM)* ([Wikipedia VSM](https://en.wikipedia.org/wiki/Viable_system_model), [Espinosa / ResearchGate](https://www.researchgate.net/publication/377863476_The_Viable_System_Model_An_Introduction_to_Theory_and_Practice), [Preprints VSM](https://www.preprints.org/manuscript/202611.3182), [VSM Core](https://github.com/viable-systems/vsm-core)) | Sub-sistemas **S1–S5 + S3***, Lei da Variedade Requisitada de Ashby (atenuadores e amplificadores), **canal algedônico** (*bypass* direto à cúpula em crise), **homeostato S3–S4** (tensão presente vs. futuro), recursão e patologias organizacionais (hipertrofia de S3, S2 ineficaz, S3* ausente, canal algedônico mudo, *split personality*). | Transforma `conselhos.js` de um loop simples em uma arquitetura viável com canais mensuráveis de variedade, auditoria independente (`S3*`), alertas diretos de fome/guerra e falhas emergentes quando um canal quebra. |
| **Jay R. Galbraith (1974)**, *Organization Design: An Information Processing View* ([PDF oficial](https://jaygalbraith.com/wp-content/uploads/2024/03/infoprocess1974.pdf)) | Quanto maior a incerteza da tarefa, maior a informação exigida durante a execução. Estratégias: (1) **reduzir a necessidade de informação** (folga/estoques-tampão, tarefas autossuficientes) ou (2) **aumentar a capacidade de processamento** (sistemas verticais de informação e relações laterais: contato direto, forças-tarefa, papéis de ligação). | Explica por que o fundo oscila entre criar estoques-tampão (`reserva`), descentralizar em grupos autossuficientes (`escopoBens` / sub-fundos), investir em escribas/registros verticais ou criar conselhos setoriais laterais. |
| **Richard Cyert & James March (1963)**, *A Behavioral Theory of the Firm* ([ResearchGate review](https://www.researchgate.net/publication/373189043_60th_birthday_of_'A_Behavioral_Theory_of_the_Firm'_a_review_of_the_relational_concepts_and_recommendations_for_future_research), [Sage PDF](https://cmn-cdn-001.sagepub.com/books/titles/226891/att_sb1_5029.pdf)) | Coalizão política de objetivos conflitantes, **quase-resolução de conflitos**, **atenção sequencial a objetivos**, **níveis de aspiração** (*satisficing* em vez de otimização), **busca problemística** (só procura alternativa quando fica abaixo da aspiração) e **folga organizacional** (*slack*). | O planejador não otimiza uma função global estática: gerencia uma coalizão, atende metas em sequência conforme cada uma cai abaixo da aspiração e só reforma o regime quando há déficit percebido. |
| **James D. Thompson (1967)** & **Henry Mintzberg (1995)** ([UFRGS PDF](https://lume.ufrgs.br/bitstream/handle/10183/126285/000972239.pdf?sequence=1), [MIT CCS](http://ccs.mit.edu/papers/CCSWP174.html)) | Interdependência *pooled* (compartilhada), *sequential* (em cadeia: campo → moinho → pão) e *reciprocal* (mútua: ferreiro ↔ agricultor). Mecanismos de coordenação correspondentes: padronização, planos/cronogramas e ajuste mútuo. | Tarefas de tipo diferente exigem coordenação diferente: coleta simples funciona com cotas padronizadas; obras complexas e cadeias agroindustriais exigem planos sequenciais; crises exigem ajuste mútuo. |
| **James C. Scott (1998)**, *Seeing Like a State* ([Wikipedia](https://en.wikipedia.org/wiki/Seeing_Like_a_State), [LW review](https://www.lwilko.com/library/works/scott-seeing-like-a-state)) | **Legibilidade** cadastral (padronizar medidas, censos e mapas para tributar/conscrever) vs. ***mētis*** (conhecimento prático local, não-codificável). Risco do "alto modernismo": impor planos simplificados ignorando conhecimento local. | Quanto mais o planejador atribui peso a tabelas abstratas e zero peso a relatos locais/orais, maior a eficiência fiscal/administrativa em média — mas maior o erro catastrófico sob choques ecológicos locais. |
| **Aurora Apolito**, *The Problem of Scale* ([C4SS](https://c4ss.org/content/52970)) | Explosão combinatória da coordenação horizontal com $N$; escalabilidade exige protocolos cibernéticos, delegação ou federação. | Sustenta endogenamente a pressão para migrar de `assembleia` direta para `delegado`/`planejador`/`conselho_setorial` conforme a população cresce. |

### 2.2 Cálculo Econômico, Planejamento e Escassez

| Autor / Obra | Conceitos centrais | Tradução direta no Entrevales |
|---|---|---|
| **Fábio Barbieri** (USP) ([Teses USP](https://teses.usp.br/teses/disponiveis/12/12138/tde-15042009-165427/pt-br.html)) | Separação entre cálculo contábil estático e descoberta dinâmica de conhecimento disperso sob incerteza. | Justifica erros de planejamento, aprendizado iterativo e o valor dos sinais de preço de mercados próximos. |
| **Oskar Lange (1936–38)**, *On the Economic Theory of Socialism* ([UCLA PDF](https://competitionandappropriation.econ.ucla.edu/wp-content/uploads/sites/95/2018/06/LangeEcTheorySocI.pdf)) | Preços paramétricos ajustados por tentativa-e-erro (*tâtonnement*) e separação entre renda do trabalho e dividendo social. | Permite regimes `plano`/`hibrido` importarem razões de preços de mercados próximos e distribuírem excedente como dividendo social. |
| **János Kornai**, *Economics of Shortage* ([MASEconomics](https://maseconomics.com/soviet-planning-and-transition-economies/)) | Restrição orçamentária branda, acúmulo defensivo (*hoarding*), subnotificação de capacidade produtiva e supernotificação de necessidade. | Assimetria estratégica endógena em `C.intelState` quando não há auditoria independente (`S3*`). |
| **Leonid Hurwicz & F. A. Hayek (1945)** ([SciSpace](https://scispace.com/pdf/friedrich-von-hayek-and-mechanism-design-b41u2iy7w6.pdf)) | Eficiência informacional (volume de mensagens) e compatibilidade de incentivos. | Compara custo de comunicação de cada regime e mede distorção de relatos sob diferentes regras de recompensa/punição. |

### 2.3 Tradições de Tickets / Notas de Trabalho

| Autor / Experimento | Mecanismo central | O que entra como regra / risco no Entrevales |
|---|---|---|
| **Karl Marx (1875)**, *Crítica ao Programa de Gotha* ([Marxists.org](https://www.marxists.org/archive/marx/works/1875/gotha/), [Wikipedia](https://en.wikipedia.org/wiki/Critique_of_the_Gotha_Programme), [Tsushima](https://www.marxists.org/subject/japan/tsushima/labor-certificates.htm)) | **Certificados de trabalho não-circulantes** (não são moeda; são destruídos no resgate contra bens de consumo). **Deduções sociais obrigatórias** do produto total *antes* da distribuição individual: (1) reposição de meios gastos, (2) expansão da produção, (3) fundo de reserva/seguro contra acidentes e calamidades, (4) custos gerais de administração, (5) satisfação coletiva (saúde, educação, cuidado), (6) fundo para incapacitados ao trabalho. Distingue fase inferior (*segundo o trabalho*) de fase superior (*segundo a necessidade*). | Cria a conta explícita de **deduções em `fichas`** (`deducoes = { reposicao, expansao, reserva, admin, coletivo, incapazes }`) e a trava opcional `circulacao: 'destrutiva' | 'transferivel'`. |
| **Josiah Warren (1827–1846)**, *Cincinnati Time Store* & *Equitable Commerce* ([Wikipedia](https://en.wikipedia.org/wiki/Cincinnati_Time_Store), [Storia Economica PDF](https://www.storiaeconomica.it/pdf/2021.1-2.147.pdf)) | ***"Cost the limit of price"***: notas de trabalho (*labor notes*) expressas em horas, **ajustadas por intensidade e desagrado (*repugnance*)** da tarefa. Lastro prático em bem de referência (ex.: *12 libras de milho = 1 hora*). **Taxa operacional mínima** cobrindo tempo do lojista/escriba (7% → 4% no experimento real) e **mural de ofertas/demandas**. Limite teórico: dificuldade de tornar objetiva a equivalência entre tipos subjetivamente distintos de esforço. | Variante `fichas_warren`: preço limitado ao custo em trabalho + fator `repugnance` por tarefa + lastro físico de referência (`numeraire: 'grao'|'concha'`) + mural de trocas na casa de tabuletas. |
| **Robert Owen (1832–1833)**, *National Equitable Labour Exchange* ([Wikipedia](https://en.wikipedia.org/wiki/Robert_Owen), [análise histórica](https://carlosferraz.blog/part-vi-the-leftists/i-utopian-planned-scientistic-socialism/utopian-socialism-robert-owen-failures-and-his-influence-in-the-cooperative-movement/)) | Emissão de cédulas em horas de trabalho avaliadas por avaliadores da bolsa; colapsou em cerca de um ano por problemas práticos de avaliação, incentivos, conflitos internos e adoção restrita. | Lição de risco endógeno: se `fichas` emite notas acima do valor de mercado externo ou sem ajuste de demanda, bens desejados são drenados e o estoque encalha com bens de baixa procura (efeito *drain & glut*). |
| **Pierre-Joseph Proudhon (1848–1849)**, *Banque du Peuple* / *Bank of Exchange* ([ResearchGate PDF](https://www.researchgate.net/publication/373768132_PROUDHON'S_THEORY_OF_CONSTITUTED_VALUE_FROM_LABOR_VALUE_TO_VALUE_FOR_THE_WORKER_AND_THE_BANK_OF_THE_PEOPLE), [Marxists.org](https://www.marxists.org/reference/subject/economics/proudhon/1927/the-solution-of-the-social-problem-excerpts.html)) | **Crédito mútuo sem juros** via *Bon de circulation* (ordem de entrega recíproca lastreada na aceitação mútua e em títulos/produtos presentes ou futuros, não em ouro) + taxa operacional mínima + *Sindicato Geral de Produção e Consumo* publicando tabela comparativa. | Variante `credito_mutuo`: saldo individual pode ficar temporariamente **negativo** até um teto de confiança coletiva, liquidado por entregas futuras e compensação multilateral na casa de tabuletas. |
| **Cockshott & Cottrell** ([WFU PDF](https://users.wfu.edu/cottrell/socialism_book/new_socialism.pdf)) & **Parecon (Albert & Hahnel)** | Tempo de trabalho socialmente necessário (`lam`), algoritmo *harmony*, imposto sobre consumo, depreciação de fichas; no Parecon, preços indicativos iterativos (`jfi`) e avaliação por esforço/sacrifício. | Mantém as variantes `fichas_cockshott` e `jfi_parecon`, agora estritamente subordinadas à escrita e acopladas às casas de tabuletas. |

### 2.4 Nova Economia Institucional (NIE) e Burocracia Histórica

| Autor / Obra | Conceitos centrais | Tradução direta no Entrevales |
|---|---|---|
| **Ronald Coase (1937)**, *The Nature of the Firm* ([FRASER PDF](https://fraser.stlouisfed.org/files/docs/publications/frbdal_ei/frbdal_ei_2003_no3.pdf)) | Comparação marginal entre custo de usar o mecanismo de preços e custo de organizar via autoridade/comando. | Define a fronteira dinâmica entre mercado aberto, fundo comum híbrido e comando planejado. |
| **Oliver Williamson (1975/1985/1991/2009)** ([Nobel Lecture PDF](https://www.nobelprize.org/uploads/2018/06/williamson_lecture.pdf), [SciELO PDF](https://www.scielo.br/j/neco/a/RNCX3qfCHYpxNn4mvQr6Sgs/?lang=en&format=pdf)) | **Especificidade de ativo** (localização, ferramenta dedicada, conhecimento), frequência, incerteza, opportunismo, *transformação fundamental* e risco de *hold-up*. | Transações com ativos específicos (ferraria, moinho, lavoura irrigada, abrigo fortificado) favorecem governança `plano`/híbrida; bens padronizados e frequentes favorecem `mercado`/`fichas`. |
| **Claude Ménard (2004)**, *The Economics of Hybrid Organizations* ([PDF](https://cdn.docs.univr.it/documenti/OccorrenzaIns/matdid/matdid425733.pdf), [Organizations & Markets](https://organizationsandmarkets.com/wp-content/uploads/2009/09/menard-hybrid-organisations.pdf)) | Três regularidades das formas híbridas: ***pooling*** (recursos conjuntos e seleção de parceiros), ***contracting*** (contratos incompletos e reciprocidade) e ***competing*** (competição residual interna exigindo árbitros e sistemas de informação compartilhados). | Base exata para o regime **`hibrido`**: permite agentes que *compartilham* reserva/ferraria/tabuletas enquanto *competem* parcialmente fora do fundo. |
| **Yoram Barzel & Douglas W. Allen (2023)**, *Economic Analysis of Property Rights* ([dokumen.pub](https://dokumen.pub/download/economic-analysis-of-property-rights-3nbsped-9781009374736-9781009374712-9781009374729-1009374737.html), [ResearchGate](https://www.researchgate.net/publication/329169497_Yoram_Barzel_and_the_Economics_of_Institutions)) | **Custos de medição** de atributos de bens e **direitos econômicos vs. direitos legais** (parte do valor não medido fica em "domínio público" e é capturado). | Sem medição escrita (peso, qualidade, desgaste, teor de umidade), cada depósito/saque gera captura de atributo (ex.: depositar grão inferior e sacar o melhor). |
| **Avner Greif (2006)**, *Institutions and the Path to the Modern Economy* ([Cambridge](https://www.cambridge.org/core/books/institutions-and-the-path-to-the-modern-economy/privateorder-contract-enforcement-institutions-the-maghribi-traders-coalition/B0A1A7BE9634E2E2073F53E81CFFFFBD), [TOC](https://web.stanford.edu/~avner/Greif_Instutions/GreifBookT.html)) | Instituições de execução privada baseadas em coalizão/reputação (comerciantes Maghribi) e proteção contra a *"grabbing hand"* do estado (guildas). | Permite coalizões de verificação oral e reputacional antes da escrita, e tensão entre guildas/membros e planejador abusivo (`C.skim`). |
| **Douglass North (1990)** & **North, Wallis, Weingast (2009)** ([North PDF](http://epistemh.pbworks.com/f/8.%20Institutions__Institutional_Change_and_Economic_Performance.pdf), [Stanford SCID PDF](https://kingcenter.stanford.edu/sites/g/files/sbiybj16611/files/media/file/382wp_0.pdf)) | Distinção instituição vs. organização, **eficiência adaptativa**, **compromissos críveis**, dependência de trajetória e transição de **Estado Natural** (acesso pessoal/faccional) para **Ordem de Acesso Aberto** (regras impessoais). | Explica por que um planejador impessoal e transparente (metas e tabuletas públicas) aumenta confiança e investimento de longo prazo, enquanto favorecimento faccional prende o fundo em equilíbrio de baixa eficiência. |
| **Elinor Ostrom (1990/2005/2009)** ([Nobel Lecture PDF](https://www.nobelprize.org/uploads/2018/06/ostrom_lecture.pdf), [Ostrom PolyGov PDF](https://web.pdx.edu/~nwallace/EHP/OstromPolyGov.pdf)) | **IAD Framework** (arena de ação + 7 tipos de regras: *boundary, position, choice, aggregation, information, payoff, scope*), **5 feixes de direitos** (*access, withdrawal, management, exclusion, alienation*), **8 princípios de design**, sanções graduadas e **policentricidade**. | Mapeia diretamente a gramática de regras de fundo, sanções graduadas (em vez de expulsão/multa única) e fundos aninhados/federados. |
| **Magnus Widell**, *Ur III Economy and Bureaucracy* ([ResearchGate](https://www.researchgate.net/publication/344180132_Ur_III_Economy_and_Bureaucracy_The_Neo-Sumerian_Cuneiform_Tablets_in_the_Hood_Museum_of_Art_Dartmouth_College_I)) | Tabuletas cuneiformes seladas como registro de obrigação, redistribuição e quitação/baixa. | Âncora histórica direta para o ciclo de vida das tabuletas em `registro.js`. |

### 2.5 Guerra, Crise e Centralização

| Autor / Obra | Conceitos centrais | Tradução direta no Entrevales |
|---|---|---|
| **Robert Higgs (1987)**, *Crisis and Leviathan* ([Independent Review](https://www.independent.org/tir/2025-spring/extensions-and-expansions-of-the-ratchet-effect/), [Mises](https://mises.org/mises-wire/ratchet-effect-why-its-so-hard-shrink-government)) | **Efeito catraca (*ratchet effect*):** durante guerras/crises, o poder central expande (controles, requisições, impostos, racionamento); ao fim da crise, parte dessa expansão **não recua**. | Gera histerese institucional real: um fundo que centraliza para sobreviver à guerra pode sair dela com quórum maior, racionamento permanente ou mandato estendido. |
| **Charles Tilly (1985)** & **Mancur Olson (1993)** ([ResearchGate ref](https://www.researchgate.net/publication/349482774_Liberal_Institutionalism_in_South_Sudan_Explaining_the_Inability_to_Build_Lasting_Peace_and_an_Empirical_State)) | *"War makes states"* e distinção **bandido itinerante (*roving*) vs. estacionário (*stationary*)**. | Um líder extrativo com horizonte longo (e guerra externa crônica) racionalmente preserva e desenvolve a base produtiva do fundo para garantir tributo/recrutamento futuro. |

---

## 3. Base Informacional e Institucional Mista e Ponderada (`C.infoBase`)

Em vez de um único campo `suporte: 'oral' | 'tabuleta_argila'`, a infraestrutura que sustenta o regime é uma **composição mista e ponderada** de fontes simultâneas. Cada fonte $s \in \mathcal{S}$ presente ou acessível ao fundo tem seu próprio estado dinâmico e contribui com um **peso normalizado** $\omega_s \in [0, 1]$ ($\sum_s \omega_s = 1$) para cada função institucional (contabilidade, equivalência, censo, auditoria, planejamento espacial):

```js
C.infoBase = {
  fontes: {
    oral: { ativo: true, peso: 0.35, confianca: 0.42, frescor: 0.70, ruido: 0.40, alcance: 180, custoMin: 0 },
    tally_madeira: { ativo: true, peso: 0.15, confianca: 0.55, frescor: 0.60, ruido: 0.25, custoMin: 0.02, validade: 600 },
    tabuleta_argila: { ativo: true, peso: 0.25, confianca: 0.88, frescor: 0.85, ruido: 0.06, custoMin: 0.05, validade: 10000, dist: 210 },
    casa_registros: { ativo: false, peso: 0.00, confianca: 0.00, frescor: 0.00, ruido: 0.02, custoMin: 0.12 },
    mercado_proximo: { ativo: true, peso: 0.15, confianca: 0.72, frescor: 0.90, ruido: 0.12, dist: 340 },
    voto_plebiscito: { ativo: true, peso: 0.10, confianca: 0.65, frescor: 0.50, ruido: 0.18, ultimoFrame: 1200 },
    batedor_mapa: { ativo: false, peso: 0.00, confianca: 0.00, frescor: 0.00, ruido: 0.15 },
    auditoria_pares: { ativo: true, peso: 0.00, confianca: 0.60, frescor: 0.80, ruido: 0.20 }
  },
  // Pesos podem variar por função institucional!
  pesosPorFuncao: {
    contabilidade: { oral: 0.20, tally_madeira: 0.20, tabuleta_argila: 0.60, casa_registros: 0.00 },
    equivalencia:  { tabuleta_argila: 0.50, mercado_proximo: 0.35, voto_plebiscito: 0.15 },
    censoSaude:    { oral: 0.50, voto_plebiscito: 0.30, casa_registros: 0.20 },
    auditoria:     { auditoria_pares: 0.35, tabuleta_argila: 0.65, casa_registros: 0.00 },
    mapaRecursos:  { oral: 0.30, batedor_mapa: 0.70 }
  }
}
```

### 3.1 Como os pesos funcionam na prática
1. **Disponibilidade física e distância:** cada prédio ou canal (`tabuleta_argila` via `registro.js`, `casa_registros`, `mercado_proximo` via `tradepost`/`casacomercio`) tem um alcance efetivo e decaimento por distância/tempo de viagem.
2. **Alocação de peso pelo planejador/conselho (Scott — legibilidade vs. *mētis*):**
   - Um planejador tecnocrático/disciplinado eleva o peso de `casa_registros` e `tabuleta_argila` (alta legibilidade).
   - Um planejador tradicional/comunitário preserva peso alto em `oral` e `voto_plebiscito` (*mētis* local).
   - Um planejador mercantil eleva `mercado_proximo` na função `equivalencia`.
3. **Valor efetivo de qualquer grandeza estimada:**
   $$\hat{x} = \sum_{s \in \mathcal{S}_f} \omega_{f,s} \cdot \hat{x}_s, \qquad \text{Conf}(\hat{x}) = \sum_{s \in \mathcal{S}_f} \omega_{f,s} \cdot c_s \cdot \text{frescor}_s \cdot (1 - \text{ruido}_s)$$
   Assim, um fundo em transição **não precisa pular abruptamente** de "sem escrita" para "escrita plena": ele pode operar com `50% oral + 30% madeira + 20% tabuleta`, com qualidade intermediária, e evoluir organicamente à medida que constroem casas de tabuletas ou recrutam escribas.
4. **Custo total de manutenção da base:** cada fonte tem um custo real (argila, madeira, tempo de escriba, tempo de mensageiro/batedor, tempo de assembleia no plebiscito). Se o fundo entra em crise ou perde escribas, o peso da fonte decai automaticamente por falta de atualização (`frescor → 0`), e a base volta a depender de `oral` e `auditoria_pares`.
5. **Dependência estrutural de escrita (portão contínuo):**
   - Chamando $W = \omega_{\text{contab,tabuleta}} \cdot c_{\text{tab}} + \omega_{\text{contab,reg}} \cdot c_{\text{reg}} + 0.35 \cdot \omega_{\text{contab,tally}} \cdot c_{\text{tally}}$ (índice contínuo de escrituração $W \in [0, 1]$):
     - **$W < 0.15$:** `fichas` e `credito_mutuo` **bloqueados**; `jfi` limitado a grupos minúsculos ($N \le 5$) com alto erro; `plano` só emite ordens globais de 1–2 bens vitais.
     - **$0.15 \le W < 0.45$:** `fichas` rudimentar (sem compensação inter-fundos, erro de contagem); `plano` mantém saldo básico e poucas regras.
     - **$W \ge 0.45$:** operação plena de `fichas` (com exportação de `lam` para a casa de tabuletas), `credito_mutuo` (com limite de saldo negativo), `jfi` (com histórico de preços indicativos) e `plano` completo (cesta equivalente, metas individuais, censo e auditoria).

---

## 4. Gramática Geral dos Regimes de Redistribuição (`C.spec`)

Um regime deixa de ser um rótulo fechado e passa a ser um **perfil institucional composto** de 9 eixos ortogonais (permitindo combinações híbridas à la Ménard, inclusive diferentes por classe de bem):

```js
C.spec = {
  tipoBase: 'livre' | 'fichas_cockshott' | 'fichas_warren' | 'credito_mutuo' | 'plano' | 'jfi' | 'economia_guerra' | 'hibrido',
  infoBaseRef: C.infoBase,          // base mista ponderada (§3)
  direitosOstrom: {                 // 5 feixes (Schlager & Ostrom 1992)
    acesso: 'aberto' | 'membro' | 'licenca',
    retirada: 'livre' | 'cota' | 'ficha' | 'ordem',
    gestao: 'assembleia' | 'delegado' | 'planejador' | 'conselho_setorial',
    exclusao: 'nenhuma' | 'quorum' | 'planejador',
    alienacao: false
  },
  equivalencia: {
    modo: 'nenhuma' | 'fisica' | 'trabalho_lam' | 'trabalho_warren' | 'mercado' | 'tabela_planejada' | 'indicativo_jfi' | 'mista',
    numeraire: 'concha' | 'grao' | 'hora_trabalho' | null,
    pesosFonte: { tabuleta: 0.5, mercado: 0.35, voto: 0.15 },
    tabela: { /* ex.: { concha: 1, madeira: 0.5 } => 1 concha = 2 madeiras */ },
    atualizacao: 'fixa' | 'periodica' | 'evento' | 'iterativa',
    transparencia: 'publica' | 'restrita' // restrita eleva opacidade e risco de skim
  },
  deducoes: {                       // Marx (Crítica ao Programa de Gotha)
    reposicao: 0.05,                // repor ferramentas/semente gastos
    expansao: 0.05,                 // ampliar roça/obras/capacidade
    reserva: 0.10,                  // seguro contra seca, doença e guerra
    admin: 0.02,                    // custo de escribas, mensageiros, contabilidade
    coletivo: 0.05,                 // bens públicos (poço, escola/oficina, templo)
    incapazes: 0.05                 // doentes, idosos, crianças, feridos de guerra
  },
  deposito: {
    regras: [ /* regras normativas (§4.1) */ ],
    metasGerais: { /* bem: alvo */ },
    metasIndividuais: { /* agentId: { bem: alvo, prazo, cond } */ }
  },
  retirada: {
    regras: [ /* regras normativas (§4.1) */ ],
    tetoPorMinutoBem: { /* bem: maxUnid */ },
    cestaEquivalenteMax: null,      // ex.: 1 concha/min => 1 madeira consome 50%
    fatorCrise: 1                   // seca, epidemia ou mobilização de guerra
  },
  alocacao: {
    modo: 'nenhuma' | 'ordem_direta' | 'incentivo_ficha' | 'iterativa_jfi' | 'mural_warren' | 'meta_dominio',
    interdependencia: 'pooled' | 'sequential' | 'reciprocal', // Thompson (1967)
    dominios: ['comida', 'agro', 'construcao', 'informacao', 'especializacao', 'defesa', 'saude']
  },
  governanca: {
    autoridade: 'assembleia' | 'delegado' | 'planejador' | 'conselho_setorial' | 'triunvirato_guerra',
    quorum: 0.55,
    mandatoMin: null,
    sancoes: 'graduadas' | 'fixa' | 'expulsao', // Ostrom princípio #5
    auditoria: 'nenhuma' | 'pares' | 'tabuleta' | 'casa_registros' | 'escriba_externo',
    consultaVoto: true
  },
  escopoBens: { /* overrides por categoria ou bem específico */ }
}
```

### 4.1 Gramática de Normas de Saque e Depósito (estendendo `cond.js` + `conduct.js`)
Forma canônica: `{ lado, bem, modo, valor, ref, cond, penalidade, escopo, nivelOstrom }`
- `abs`: teto/piso absoluto (`max 1 concha/min`).
- `rel_contrib`: razão sobre a contribuição acumulada (`saque <= 0.8 * deposito`).
- `rel_estoque`: sobre estoque pessoal (`se saciado e estoque_comida > 3, depositar 50% do excedente`).
- `rel_fome_saude`: condicionado a `energy`, `hunger`, `sick`, `wounded` (feridos de guerra).
- `rel_guerra`: condicionado a alistamento (`a.army != null`), família de combatente ou estado de sítio.
- `cesta_equiv`: cota agregada na unidade de conta da tabela (`1 concha = 2 madeiras` ⇒ sacar `1 madeira` consome **50%** do teto do minuto).
- `meta_ind` / `meta_grupo`: meta individual por agente ou por papel/especialidade/grupo.
- **Sanções graduadas (Ostrom #5):** 1ª infração = advertência/perda pequena de prestígio; 2ª = redução temporária de cota; 3ª = multa em ficha/trabalho; reincidência = exclusão temporária do fundo.

### 4.2 Gramática Unificada de Tarefas (`TaskDirective`)
```js
{
  kind: 'produzir' | 'construir' | 'agro' | 'coletar_info' | 'explorar_mapa' | 'especializar' | 'auditar' | 'defesa' | 'suprimento_guerra' | 'cuidado',
  target: string,                 // bem, obra, lote agrícola, ponto do mapa, tema de info, ofício
  site: { x, y } | null,
  goalQty: number | null,
  until: frame,
  priority: 0..1,
  horizon: 'curto' | 'medio' | 'longo',
  coordMode: 'padronizado' | 'plano_sequencial' | 'ajuste_mutuo', // Thompson/Mintzberg
  enforcement: 'sugestao' | 'incentivo' | 'mandato' | 'corveia_guerra',
  repugnance: number,             // fator de desagrado/intensidade (Warren)
  reward: { tipo: 'ficha'|'cota'|'prestigio'|'credito'|null, valor: number },
  by: plannerId,
  fund: fundId
}
```

### 4.3 Variantes de Tickets / Notas de Trabalho
| Variante | Circulação | Equivalência | Deduções sociais | Falha/patologia emergente |
|---|---|---|---|---|
| **`fichas_cockshott`** | **Destrutiva** (baixada na retirada; Marx/Cockshott) | Valor-trabalho `lam(s, k)` exportado à casa de tabuletas | Ativas (6 rubricas de Gotha) | Sem escrita ($W < 0.45$) colapsa em erro de contagem; sem ajuste de demanda acumula estoque morto. |
| **`fichas_warren`** | **Endossável localmente** (nota de promessa de trabalho) | Horas ajustadas por **`repugnance`** + numeraire físico (ex.: `grão`) | Apenas taxa operacional mínima (ex.: `0.04–0.07`) | Disputa subjetiva sobre o fator `repugnance` entre ofícios; atrito com preços externos. |
| **`credito_mutuo` (Proudhon)** | **Compensação multilateral** (`Bon de circulation`) | Tabela comparativa pública na casa de tabuletas | Taxa operacional mínima + fundo de inadimplência | Sem auditoria escrita ou confiança, devedores excedem o teto negativo e quebram a câmara de compensação. |
| **Falha tipo Owen (1832)** | Qualquer ficha com preço rígido | Equivalência rígida desconectada do mercado próximo | — | Se o mercado externo paga mais por um bem escasso, ele é **drenado** do fundo e sobram bens de baixa demanda (*drain & glut*). |

---

## 5. Arquitetura Cibernética (Stafford Beer VSM) e Teoria da Organização

### 5.1 Mapeamento completo VSM → Módulos do Entrevales

| Subsistema VSM | Função cibernética | Implementação concreta |
|---|---|---|
| **S1 — Operações** | Unidades produtivas primárias | Agentes, lotes agrícolas (`agro.js`), ferrarias (`ferraria.js`), obras (`works.js`), grupos de coleta e destacamentos militares (`campanha.js`). |
| **S2 — Coordenação (anti-oscilação)** | Evitar congestionamento, disputas e ciclos de escassez/excesso entre S1 | Tabelas de equivalência, rodízios de uso (`regras.js`), calendário agrícola, mural de ofertas (Warren) e teto de cesta equivalente. |
| **S3 — Controle Interno ("Aqui e Agora")** | Alocar recursos, cobrar metas e otimizar sinergias entre S1 | Planejador operacional (`runPlan`), fiscalização de metas individuais e distribuição de `TaskDirective`. |
| **S3* — Auditoria Independente** | Checar diretamente S1 **sem passar pelo filtro hierárquico de S3** | Escribas/auditores independentes, conferência física de estoques vs. tabuletas e visitas a roças/abrigos (`kind: 'auditar'`). |
| **S4 — Inteligência ("Lá Fora e Amanhã")** | Monitorar ambiente externo, clima, mercados, guerras e planejar médio/longo prazo | Exploradores de mapa (`spots.js`), coleta de preços de mercado, avaliação de risco de seca/guerra e formulação dos objetivos de longo prazo (§6). |
| **S5 — Política & Identidade** | Fechar o homeostato S3–S4, definir valores, constituição e limites legítimos | Assembleia/conselho constitucional, meta-pactos, cultura, moral (`moral.js`), religião (`relig.js`), ideologia (`ideology.js`) e regras de revogação. |
| **Canal Algedônico (*pain/pleasure*)** | ***Bypass* direto de S1 para S5/S3** quando um limiar crítico é cruzado | Dispara instantaneamente em: fome aguda (`hungryShare > 0.35`), epidemia, ataque/raide detectado (`combate.js`), deserção em massa (`campFome`), desvio grave ou esgotamento de estoque vital. |

### 5.2 Lei da Variedade Requisitada de Ashby (calculável)
- **Variedade Ambiental ($V_E$):** cresce com $N$ (membros), número de bens ativos, volatilidade climática (`dryRisk`), presença de guerra e heterogeneidade cultural/faccional.
- **Variedade Gerencial ($V_M$):** soma da capacidade dos canais de **atenuação** (equivalências, cestas, regras padronizadas, tarefas autossuficientes, classificação de prioridades) e **amplificação** (escrita $W$, mensageiros, especialistas em informação, delegação setorial).
- **Condição de viabilidade:** sempre que $V_E > V_M$, aumenta o erro operacional, a latência de resposta e o risco de **colapso informacional**. O fundo reage (estratégias de **Galbraith 1974**) por uma de 4 vias:
  1. Aumentar **folga (*slack*)** — elevar dedução de reserva.
  2. Criar **unidades autossuficientes** — subdividir o fundo ou delegar bens locais (`escopoBens`).
  3. Investir em **sistemas verticais** — construir casa de tabuletas/registros e treinar escribas.
  4. Criar **relações laterais** — conselhos setoriais, forças-tarefa temporárias (ex.: força-tarefa de seca ou de guerra).

### 5.3 Patologias Cibernéticas Emergentes (não enxertadas!)
1. **Hipertrofia de S3 (Micromanagement):** planejador emite ordens individuais demais sem S2/escrita suficiente → explode `C.load`, derruba autonomia e produtividade.
2. **S3* Ausente:** sem auditoria independente, S1 subnotifica capacidade (Kornai) e S3 pode desviar (`C.skim`) sem detecção.
3. **Homeostato S3–S4 Quebrado:** crises contínuas fazem S3 canibalizar o orçamento de S4 (curto prazo devora investimento em infraestrutura, escrita e pesquisa agrícola).
4. **Canal Algedônico Mudo:** se o planejador desativa plebiscitos e tem pouca escuta oral, sinais de fome/exaustão chegam tarde demais (revolta ou morte evitável).
5. **Esquizofrenia S2 / *Free-for-All*:** quando regras não são reificadas (`reify.js`), cada S1 ignora a coordenação e compete pelo estoque comum.

### 5.4 Comportamento Organizacional (Cyert & March 1963)
- **Atenção sequencial a objetivos:** em vez de somar tudo num escalar mágico, o planejador ordena os objetivos em **níveis de aspiração**. Objetivos abaixo da aspiração capturam atenção primeiro; objetivos acima da aspiração liberam recursos para os próximos.
- **Busca problemística:** o planejador não reforma `C.spec` enquanto o desempenho percebido está acima da aspiração; só dispara reforma (ou convoca plebiscito / muda pesos) quando há déficit persistente.
- **Folga organizacional (*slack*):** excedentes em tempos bons amortecem conflitos entre facções; em secas/guerras, a queda da folga expõe conflitos latentes.

---

## 6. Objetivos de Longo Prazo e Desenvolvimento do Fundo (10 Eixos)

O planejador opera em 3 horizontes (**curto:** 3–6 min; **médio:** 10–25 min; **longo:** 25+ min). Para o **longo prazo**, passa a manter metas explícitas e mensuráveis em 10 eixos de desenvolvimento:

| Eixo | Meta concreta de desenvolvimento | Exemplos de `TaskDirective` | Métrica de aspiração |
|---|---|---|---|
| **1. Segurança alimentar e reserva** | Atingir estoque de entressafra resistente a seca e inverno | `agro`, `produzir`, elevar `deducoes.reserva` | Meses de autonomia alimentar |
| **2. Infraestrutura física e logística** | Construir estradas, pontes, armazéns, poços, moinhos e abrigos | `construir` (ex.: `obra:moinho`, `obra:abrigo`) | Cobertura / custo de deslocamento |
| **3. Escrita e memória administrativa** | Elevar índice de escrituração $W$ com casa de tabuletas/registros e escribas | `construir` (`obra:tabuletas`), `especializar` (escriba) | Índice $W \in [0, 1]$ |
| **4. Transformação agrícola** | Expandir área cultivada, replantio contínuo, irrigação, adubação e melhoria de lotes | `agro` (plantar, replantar, manter, melhorar, colher) | Produtividade por lote / safra |
| **5. Integração comercial e mercados** | Estabelecer posto de troca/mercado e sincronizar equivalências externas | `construir` (`obra:mercado`), `coletar_info` (preços) | Volume de trocas / desvio de preço |
| **6. Especialização e capital humano** | Formar ferreiros, construtores, curandeiros, escribas e batedores | `especializar`, incentivos de ficha/prestígio | Diversidade e nível de ofícios |
| **7. Saúde, cuidado e demografia** | Reduzir mortalidade, atender doentes/feridos/idosos e sustentar crescimento | `cuidado`, elevar `deducoes.incapazes` e `coletivo` | `sickShare`, energia média, taxa de natalidade |
| **8. Defesa e capacidade militar** | Fortificações, armas/lanças, armadura, reserva estratégica de campanha | `defesa`, `construir` (`muro`/`torre`), `produzir` (lanças) | Razão de poder vs. grupos hostis |
| **9. Resiliência institucional e legitimidade** | Reduzir `skim`, manter transparência de tabuletas e estabilidade política | `auditar`, plebiscitos, meta-pactos | Confiança, adesão, baixa corrupção |
| **10. Expansão e conhecimento territorial** | Mapear jazidas, solos férteis, água e rotas via exploradores | `explorar_mapa`, fundar sub-fundo/colônia | % do mapa conhecido em `C.intelState` |

Cada planejador `P` atribui pesos diferentes a esses 10 eixos segundo **cultura (`P.cul`), moral (`moral.js`), religião (`relig.js`), ideologia (`ideology.js`), grupo/facção (`P.group`) e perfil (`discipline, curiosity, risk, solidarity`)**.

---

## 7. Guerra, Raides, Mobilização e Economia de Crise (`campanha.js` + `combate.js`)

Integrando diretamente as mecânicas já verificadas em `campanha.js` e `combate.js`:

### 7.1 Choques reais da guerra sobre o regime
1. **Drenagem de mão de obra e aumento de gasto:** alistados consomem **1,4× comida** (`Campanha.effort`), desgastam lanças na marcha (`0.02`) e deixam de produzir (já medido em `w.cansaco[side]`).
2. **Drenagem do fundo (pátio militar):** quando `army.patio == f.id`, o exército retira até `LEVA = 1.2` de comida por soldado acima de `RESERVA = 0.5` por civil que ficou — disparando **sinal algedônico** se o estoque cair abaixo da segurança.
3. **Feridos e baixas (`combate.js`):** sobreviventes com `hp <= 25` e mortos elevam `sickShare`/carga de `deducoes.incapazes` e exigem realocação para `cuidado`.
4. **Risco de deserção por fome (`campFome`):** soldados com `energy <= 35` e comida `<= 0.1` desertam, reduzindo o poder do grupo e pressionando o voto de paz em `polity.js`.
5. **Choque de informação:** rotas comerciais e batedores ficam interrompidos; `confianca` de `mercado_proximo` cai e o erro de `C.intelState` sobe.

### 7.2 Transição para `economia_guerra` (poder emergencial)
Quando há guerra ativa e o sinal algedônico dispara, o conselho/planejador pode ativar (por voto ou decreto emergencial) um **perfil de economia de guerra**:
- **Racionamento escalonado:** prioridade militar/produção de armas/curativos > trabalhadores essenciais > demais civis (sempre condicionado a cultura/moral).
- **Deduções extraordinárias:** eleva `deducoes.reserva` e cria `deducoes.defesa` (requisição de alimentos e madeira para campanha e fortificação).
- **Corveia/mandato de defesa:** `TaskDirective` com `enforcement: 'corveia_guerra'` para fabricar lanças, construir muros/torres ou transportar suprimentos ao pátio.
- **Tributo, espólios e dívida de guerra:** saques capturados entram no fundo sob regra específica (repartição igualitária, cota de combatentes ou retenção pelo líder); derrotas podem impor tributo registrado em tabuletas (`registro.js`).

### 7.3 Efeito catraca e histerese pós-guerra (Higgs 1987 / Olson / Tilly)
Ao terminar a guerra (tratado de paz em `diplomacia.js` / `polity.js`), o retorno ao regime anterior **não é instantâneo nem garantido**:
- Se o planejador ganhou prestígio, consolidou `casa_registros` ou elevou `quorum` durante a emergência, parte da centralização (ex.: teto de saque, auditoria estatal, dedução de reserva/defesa) **permanece ativa** (*ratchet effect*).
- A reversão exige mobilização política explícita (voto constitucional ou meta-pacto de revogação).
- A guerra também pode **acelerar a escrita**: manter contas de tropas, rações de campanha e tributos torna a casa de tabuletas mais valiosa (ecoando **Tilly** e a burocracia militar de **Ur III**).

---

## 8. Nova Economia Institucional (NIE) — Custos Endógenos

Nenhum bônus mágico é enxertado: cada regime vence ou perde porque altera custos reais medidos na simulação:

| Dimensão NIE | Autor | Custo real no simulador | Como o regime reduz | Como falha / aumenta o custo |
|---|---|---|---|---|
| **Busca e negociação** | Coase (1937) | Tempo perdido encontrando parceiro e regateando preço | Tabela de equivalências pública, mural de Warren, `fichas`/`jfi` | Sem escrita, equivalências decaem por ruído e geram disputas. |
| **Medição de atributos** | Barzel & Allen (2023) | Perda por qualidade heterogênea, fraude ou erro de contagem | Padronização em tabuletas, aferição por escriba, numeraire físico | Sem medição, agentes depositam bem pior e sacam o melhor. |
| **Especificidade e *hold-up*** | Williamson (1985/1991) | Risco de abandono em ativos específicos (ferraria, moinho, irrigação, muro) | Contratos de longo prazo, `pooling` híbrido (Ménard) ou comando `plano` | Mercado puro subinveste em ativos específicos de alto custo fixo. |
| **Produção em equipe (*metering*)** | Alchian & Demsetz (1972) | Carona (*free-riding*) em tarefas coletivas (obra, caça, defesa) | Metas individuais registradas, auditoria `S3*`, fichas por produção | Sem `metering`, todos trabalham menos e culpam o grupo. |
| **Agência e *grabbing hand*** | Greif (2006), Kornai | Desvio do planejador (`C.skim`), viés faccional, subnotificação | Transparência de tabuletas, auditoria independente, rodízio/revogação | Guerra e baixa escrita ampliam assimetria e captura de poder. |
| **Compromisso crível e eficiência adaptativa** | North (1990), NWW (2009) | Medo de expropriação desestimula investimento de longo prazo | Regras impessoais, meta-pactos constitucionais, proteção a produtores | Favorecimento pessoal (*estado natural*) reduz acumulação. |
| **Deliberação e escala** | Apolito, Ostrom (2005) | Tempo gasto em assembleias com $N$ crescente | Delegação, conselhos setoriais, federação policêntrica | Centralização excessiva gera erro local (*mētis* perdida, Scott). |

---

## 9. Pactos, Meta-Pactos e Camada Constitucional (Ostrom)

Integração com `social.js`, `conduct.js`, `cond.js` e `reify.js`:

- **Nível operacional:** regras de depósito/saque, prioridade a doentes/feridos, replantio obrigatório, teto de cesta equivalente, partilha de espólios de guerra.
- **Nível coletivo:** criação/reforma de `C.spec`, alteração de `deducoes`, mudança dos pesos de `C.infoBase`, convocação de plebiscito informacional e escolha da variante de `fichas` (`cockshott` vs. `warren` vs. `credito_mutuo`).
- **Nível constitucional (meta-pactos):**
  - *Transparência obrigatória:* planejador deve manter tabela e balanço escritos na casa de tabuletas.
  - *Separação S3 / S3\*:* auditor não pode ser parente/aliado direto do planejador.
  - *Mandato, rodízio e revogação:* gatilho automático por queda de energia, `skim` comprovado ou recusa em desmobilizar pós-guerra (*anti-ratchet*).
  - *Federação contábil policêntrica:* dois ou mais fundos com escrita alta ($W \ge 0.45$) compartilham câmara de compensação em fichas/tabuletas e tabelas de equivalência.

---

## 10. Plano de Implementação Incremental (com flags isoladas)

| Fase | Flag | Escopo mínimo verificável |
|---|---|---|
| **Fase 0** | `cfg.redistInfoBase` | Criar `C.infoBase` mista e ponderada (`oral`, `tally_madeira`, `tabuleta_argila`, `casa_registros`, `mercado_proximo`, `voto_plebiscito`, `batedor_mapa`, `auditoria_pares`) e índice contínuo de escrituração $W$. Portão de escrita para `fichas`, `credito_mutuo`, `jfi` e `plano`. |
| **Fase 1** | `cfg.redistGramatica` | Refatorar os 4 regimes atuais como protótipos de `C.spec` (9 eixos + `deducoes` de Gotha + 5 direitos de Ostrom). Implementar tabela de equivalências mista e teto por `cesta_equiv`. |
| **Fase 2** | `cfg.redistTickets` | Adicionar `fichas_cockshott` (destrutiva + 6 deduções), `fichas_warren` (`repugnance` + numeraire + mural) e `credito_mutuo` (saldo negativo + compensação na tabuleta). Exportar `lam` / `C.price` para `registro.js`. |
| **Fase 3** | `cfg.redistVSM` | Implementar `C.intelState`, `U_P(x)` dependente do planejador `P`, atenção sequencial (Cyert & March), **10 eixos de longo prazo**, `TaskDirective` unificado (`agro`, `construir`, `especializar`, `coletar_info`, `explorar_mapa`, `auditar`, `cuidado`), canal algedônico e auditoria `S3*`. |
| **Fase 4** | `cfg.redistGuerra` | Acoplar `campanha.js` e `combate.js`: choque de ração/baixas/feridos no fundo, `economia_guerra` (corveia, racionamento militar, tributo/espólios) e **efeito catraca (Higgs)** com histerese pós-guerra. |
| **Fase 5** | `cfg.redistMetaPactos` | Habilitar pactos/meta-pactos constitucionais (transparência, separação S3/S3*, revogação, *anti-ratchet*, federação contábil) + bateria A/B pareada. |

---

## 11. Critérios de Aceite Gerais

1. **Conservação material exata:** erro contábil $\le 10^{-13}$ em todos os regimes, variantes híbridas, deduções, tributos e espólios.
2. **Retrocompatibilidade:** com todas as flags novas em `0`, o comportamento de `conselhos.js` permanece idêntico ao atual.
3. **Degradação realista sem escrita:** com $W < 0.15$, `fichas` e `credito_mutuo` ficam bloqueados; `jfi` falha em grupos grandes; `plano` só executa regras simples e com alto ruído. Com base mista (`oral + madeira + tabuleta`), a precisão cresce monotonicamente com $W$.
4. **Diferenciação real de planejadores:** dois agentes `P` com perfis/culturas/ideologias distintos no mesmo fundo geram pesos de `C.infoBase`, deduções, metas de longo prazo e `TaskDirective` mensuravelmente diferentes.
5. **Efeito cibernético e de escala:** sem `S3*`, crescem subnotificação e `C.skim`; com `canal algedônico` ativo, crises de fome/guerra disparam resposta mais rápida.
6. **Dinâmica de tickets verificável:** `fichas_warren` diferencia tarefas por `repugnance`; `credito_mutuo` reduz parada por falta de liquidez quando há confiança escrita; preços rígidos descolados do mercado próximo reproduzem o fenômeno *drain & glut* (Owen).
7. **Economia de guerra e catraca:** guerras prolongadas em `campanha.js` pressionam `RESERVA`, elevam `economia_guerra` e deixam histerese mensurável pós-paz quando não há meta-pacto *anti-ratchet*.
