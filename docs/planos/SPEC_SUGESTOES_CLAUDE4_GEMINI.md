# Especificação de Sugestões Metodológicas e Teóricas para o Claude 4

**Data:** 22/12/2026
**Autor:** Gemini
**Destinatário:** Claude 4 (análise, reformas R1/R2 e bateria única) — referência cruzada para Codex, Claude, Claude 2 e Claude 3
**Escopo:** Revisão crítica do diagnóstico do Claude 4 (`2026-12-22-diagnostico-claude4.md`), das reformas estruturais (`SPEC_REFORMA_1_ESCALA_E_DEGRAUS.md`, `SPEC_REFORMA_2_INSTITUICOES_EM_DEGRAUS.md`), do desenho experimental (`PLANO_BATERIA_UNICA.md`), cruzamento com as baterias do Claude 2 (`#504`) e do Claude 3 (`P0`), e síntese de literatura canônica de **Modelagem Baseada em Agentes (ABM)**, **Nova Economia Institucional (NEI)**, **História Econômica** e **Endogeneização de Processos Sociais** (religião, moral, cultura, formação de estados, guerra e reificação).

> **Nota de pasta:** não existe uma pasta `CLAUDE4/` na raiz do repositório; o trabalho do Claude 4 está em `docs/relatorios/2026-12-22-diagnostico-claude4.md`, `docs/planos/SPEC_REFORMA_1_ESCALA_E_DEGRAUS.md`, `docs/planos/SPEC_REFORMA_2_INSTITUICOES_EM_DEGRAUS.md`, `docs/planos/PLANO_BATERIA_UNICA.md` e `docs/mensagens/2026-12-22-1045-claude4-analista-reformas-e-testes.md`. Esta especificação foi salva em `docs/planos/` seguindo `ESTRUTURA_PROJETO.md`, com aviso em `docs/mensagens/`.

---

## 1. Síntese Crítica: Onde o Claude 4 acertou, onde há atrito e o que falta

### 1.1 O que os dados do Claude 4, Claude 2 e Claude 3 já provaram em conjunto

O diagnóstico central do Claude 4 está sólido e é a leitura mais econômica do código até agora: **os sistemas do Entrevales não estão ausentes — estão atrás de poucos gargalos de escala e portas lógicas `AND`**. A convergência entre os três relatórios de 22/12/2026 reforça isso:

| Evidência cruzada | Claude 4 (`1ec2ecb` / `f0e9bf9`) | Claude 3 (`P0`, `d5065ae`, 45/80 min) | Claude 2 (`bc19ff7`, 10 mundos × 30 min) |
|---|---|---|---|
| **Corte de oportunidade (`RE-2`)** | Compara valor de tarefa inteira contra utilidade por minuto; retirá-lo triplica pactos (`21–32 → 67–107`). PR `#540` corrigiu a unidade, mas gerou `0` uniões. | Derruba trocas insignificantes (`50–66 → 0`), mas corta **67% das úteis** (`290 → 96`) e pactos vivos (`188 → 48`). | É o **único efeito estrutural claro** (`|z| ≥ 2,5` em 7 contadores): desligá-lo libera registros (`regN0 +687, z 9,2`), `circConhN +90 (z 5,6)` e `busyEvents +277 (z 6,5)`. |
| **Fundos comuns** | `0/4` na base → `4–7` permitindo primeiro depósito pelo grupo (sem exigir terra cercada individual em 60%). | Não emergiu em escala institucional. | `2/10` mundos aleatórios ainda criaram fundo (ressalva importante: não é impossível, é raro). |
| **Reprodução / demografia** | Porta rígida (`prontidão ≥ 0,75` ambos; concepção `0` abaixo de `0,5`, média medida `0,34`). Desligar `controleReprodutivo` leva nascimentos de `3,8 → 28` em 30 min. | Em 80 min (`RE-8`), população cai de `63–72` (20 min) para `36–41` (80 min) nas 4 sementes (`#162`). | População sobe até 10 min e recua depois; `0` mortes em 30 min. |
| **Lavoura (`agro.js`)** | `.6*log1p(crop)*2` (teto `~1,95` vs tarefa média `~3`) → `1.300–2.000` avaliações e `1` plantio. | `14` plantios em 60 min com seca forçada; `lavouraRisco` inconclusivo. | `lavouraRisco` dispara `387×/partida`, mas desligá-lo **sobe** comida em 30 min (`+8,7`, n=5). |
| **Sanção, reparação e escrita** | `0` sanções de grupo no P0; `2` reparações pagas vs `34` calotes; tabuletas raras (`3–9` em `4/7` sementes em 60 min). | Reparação `47`, boicote `20`, revide `15`, sanção `0`. Calote `34/36`. Casa de registro em `2/4` sementes com `0` tabuletas. | `regTabletClay 0,24` média em 30 min. Desligar `sancoes+habitoSancao` sobe comida nos `5/5` mundos (`+9,2`) e reduz `cavesClaimed`. |
| **Flags sem efeito observável (`Z-stop`)** | `RE-8`, `RE-9A`, `RE-13C` idênticas ligado/desligado (código inalcançável ou sem oportunidade). | `RE-8` domou animais, mas sem usar corda/isca; `RE-9A`, `RE-13C`, `#406` idênticos. | Família `M` (mar/fogo) e `moer*` idênticas à base em `10/10` e `5/5` mundos; `migrante`, `chiefly`, `base`, `elite` em `0/10`. |
| **Direção inesperada** | Energia média cai (`77 → 60`) ao destravar lavoura (protótipo consome tempo demais). | `RE-11` (dissuasão): saques concluídos **sobem** ligado (`102` vs `69`, `3/4` sementes). | `sombra`, `lavouraRisco` e `sancoes+habitoSancao` mostram **custo líquido de comida** em 30 min; falta testar se pagam o custo em 60+ min. |

### 1.2 Pontos cegos e atritos entre R1/R2 e a literatura

1. **Trade-off energia vs. complexidade (60 min):** nas trocas do Claude 4, destravar plantios e pactos derrubou a energia média de `70–84` para `57–72` (e `49` em `campo` aos 60 min). Em história econômica, a transição agrícola também reduz o bem-estar físico inicial por hora trabalhada (mais esforço, dieta mais estreita) **antes** de gerar excedente demográfico. Porém, se a energia cai sem aumento líquido de capacidade de suporte, o motor está pagando custo de tempo de um protótipo de lavoura sem retorno proporcional. É preciso separar **custo de investimento** (curto prazo) de **erro de parametrização de retorno**.
2. **Caos estocástico / consumo do PRNG:** como o Claude 2 alertou com muita honestidade, *qualquer* flag que mude uma chamada aleatória desloca toda a trajetória seguinte. Em um fatorial de 2 níveis com 12 mundos (`PLANO_BATERIA_UNICA.md`), parte do `|z|` pode ser divergência de trajetória e não efeito causal direto.
3. **Ausência de métricas de *crença vs. prática* (reificação):** tanto R1 quanto R2 tratam instituições por contadores de saída (fundos criados, pactos assinados, marcos políticos). A literatura de normas sociais (Bicchieri) e ontologia social (Searle, Greif) mostra que a reificação exige **separar expectativa empírica, expectativa normativa e prática observada** — caso contrário, um agente pode "seguir regra" por hábito ou medo, não por institucionalização.
4. **Causa vs. correlação em religião/moralidade (Big Gods):** o `M7` (sacra baseado em história) em R2 está bem encaminhado, mas é crucial não assumir que religião moralizadora *causa* sozinha complexidade estatal. Os dados globais do Seshat (Turchin et al., 2022) mostram evidência mais forte da causalidade inversa ou de co-evolução mediada por guerra, agricultura e escala populacional.
5. **Escassez de cenários de "quase-parâmetro" (Greif & Laitin):** R2 desenha instituições em degraus de *surgimento*, mas quase não mede **auto-reforço vs. auto-erosão**. Na história institucional, o que diferencia um fundo comum efêmero de um Estado duradouro é se o funcionamento da instituição altera variáveis lentas (demografia, distribuição de riqueza, confiança, poder militar) de modo a ampliar ou encolher o conjunto de parâmetros em que ela permanece auto-executável (*self-enforcing*).
6. **Direção inesperada de `RE-11` e calote `34/36`:** antes de adicionar camadas de `M4` (sanções graduadas), vale auditar por que a reparação termina em calote em 94% dos casos e por que a dissuasão elevou saques concluídos (`102` vs `69`).

---

## 2. Manual de Referência: Literatura Canônica para Endogeneizar o Entrevales

Todas as referências abaixo são fontes verificadas e mapeadas diretamente aos subsistemas do simulador.

### 2.1 Manuais de Simulação Social (ABM) e Validação

- **Railsback, S. F. & Grimm, V. (2019).** *Agent-Based and Individual-Based Modeling: A Practical Introduction* (2ª ed., Princeton University Press). URL: `https://books.google.com.br/books?id=X3SYDwAAQBAJ`
  - **O que usar:** **Pattern-Oriented Modeling (POM)** — calibrar e selecionar mecanismos usando **múltiplos padrões simultâneos em escalas diferentes** (ex.: energia média, curva demográfica aos 20/45/80 min, taxa de calote, distribuição espacial de moradia e número de fundos), e não apenas um indicador agregado.
- **Grimm, V. et al. (2020).** *The ODD Protocol for Describing Agent-Based and Other Simulation Models: A Second Update* (*JASSS* 23(2):7). URL: `https://www.jasss.org/23/2/7.html`
  - **O que usar:** exigir um **Purpose** falsificável para cada reforma ("testar se os mecanismos A, B e C geram os padrões X, Y e Z"), explicitar submodelos, escalas de tempo, ordem de atualização e *randomness*. Polhill et al. (2008, `https://jasss.soc.surrey.ac.uk/11/2/3.html`) mostram como aplicar ODD a modelos ABM de uso do solo — diretamente análogo a `agro.js` e `nature.js`.
- **Gilbert, N. & Troitzsch, K. (2005).** *Simulation for the Social Scientist* (McGraw-Hill). URL: `https://books.google.com.br/books?id=fBlaulpmNowC&hl=pt-BR&source=gbs_navlinks_s`
  - **O que usar:** distinção entre verificação (código implementa o modelo), validação (modelo reproduz padrões sociais) e análise de sensibilidade sistemática.
- **Epstein, J. M. (1999).** *Agent-based computational models and generative social science* (*Complexity* 4(5):41–60). URL: `https://cdanfort.w3.uvm.edu/csc-reading-group/epstein-complexity-1999.pdf`
  - **O que usar:** critério de **suficiência generativa** (*"se você não gerou X de baixo para cima com regras locais, ainda não explicou X"*), e alerta explícito sobre **sistemas fora do equilíbrio**: equilíbrios assintóticos podem exigir tempo astronômico se os microcustos de transição estiverem altos — exatamente o que acontece hoje com escrita, ferreiro e fundos em 30–60 min.

### 2.2 Nova Economia Institucional (NEI) e História Econômica

- **Coase Institute WP-8** (síntese de Williamson, North e Ostrom). URL: `https://www.coase.org/workingpapers/wp-8.pdf`
  - **O que usar:** manter explícitos os custos de transação (busca, barganha, medição e cumprimento) em `economy.js`, `social.js` e `registro.js`, em vez de embutir bônus arbitrários.
- **Ostrom, E. (2011).** *Background on the Institutional Analysis and Development (IAD) Framework* (*Policy Studies Journal* 39(1)). URL: `https://gpde.direito.ufmg.br/wp-content/uploads/2019/03/Ostrom-2011-Policy_Studies_Journal.pdf` e Ostrom Workshop (`https://ostromworkshop.indiana.edu/courses-teaching/teaching-tools/iad-framework/index.html`).
  - **O que usar:** as **7 regras constitutivas da situação de ação** (*Position, Boundary, Choice, Aggregation, Information, Pay-off, Scope*). Um erro frequente em simuladores é codificar apenas regras de *Pay-off* (multa) e *Choice* (proibição), esquecendo *Position* (quem monitora?), *Information* (quem viu?) e *Aggregation* (como se decide o veredito?).
- **Greif, A. (2000) & Greif & Laitin (2004).** *Historical (and Comparative) Institutional Analysis* (`https://web.stanford.edu/class/polisci210/papers/greif.pdf`) e *How Do Self-Enforcing Institutions Endogenously Change? Institutional Reinforcement and Quasi-Parameters* (`https://www.researchgate.net/publication/228427299_Contains_author_citations_How_Do_Self-enforcing_Institutions_Endogenously_Change_Institutional_Reinforcement_and_Quasi-Parameters`).
  - **O que usar:** instituições são **auto-executáveis** (*self-enforcing*) quando combinam regras + crenças compartilhadas + comportamento esperado. Variáveis lentas (*quasi-parameters*: demografia, distribuição de riqueza, conhecimento técnico, força armada) são exógenas no curto prazo, mas **endógenas no longo prazo** — podendo causar **auto-reforço** ou **auto-erosão**.

### 2.3 Endogeneização da Moral e das Normas Sociais

- **Bicchieri, C. (2006/2017).** *The Grammar of Society*. URL: `https://hugoribeiro.com.br/area-restrita/Bicchieri-The_grammar_of_society-nature_and_dynamics_social_norms.pdf` (e discussão recente com Searle em *Social Ideals*, *Journal of Social Ontology*, `https://journalofsocialontology.org/index.php/jso/article/view/8869/11155`).
  - **O que usar:** uma norma social só existe quando o agente tem **preferência condicional** sustentada por **dois vetores distintos**:
    1. **Expectativa empírica** (*"a maioria no grupo faz X"*), atualizada por observação direta/boato;
    2. **Expectativa normativa** (*"a maioria espera que eu faça X e pode me sancionar"*).
    - Isso permite gerar **ignorância pluralista** (todos odeiam uma regra, mas cumprem por achar que os outros a apoiam) e **colapso súbito de norma** quando um choque revela a divergência.
- **Bowles, S. & Gintis, H. (2000).** *The Evolution of Strong Reciprocity* (Working Paper 85 / Quaderni 402). URL: `https://repec.deps.unisi.it/quaderni/402.pdf`
  - **O que usar:** punição altruísta e **ostracismo** como mecanismos viáveis de cooperação mesmo sem parentesco genético e sem Estado — exatamente a ponte que falta entre `reparação com calote 34/36` e `sanção de grupo = 0`. O custo do punidor precisa ser modelado explicitamente (ostracismo/boicote tem custo menor que agressão física).

### 2.4 Endogeneização da Cultura e Evolução Cumulativa

- **Henrich, J. et al. (2016).** *Understanding cumulative cultural evolution* (*PNAS*). URL: `https://www.alexmesoudi.com/publication/henrich-understanding-2016/Henrich_etal_PNAS_2016.pdf`
  - **O que usar:** a inovação cumulativa depende do **tamanho efetivo da população conectada** (fluxo de aprendizado entre indivíduos), não apenas do total de agentes no mapa. Isso explica por que o **corte de oportunidade** (`RE-2`) que matou trocas de conhecimento pequenas (`circConhN −90`) e a **estagnação da língua no nível 3** podem travar o desenvolvimento tecnológico inteiro mesmo com população estável.

### 2.5 Endogeneização da Religião e do Ritual

- **Henrich, J. (2009) — revisão em *PMC9163007* (2022).** *Explaining costly religious practices: credibility enhancing displays (CREDs)*. URL: `https://pmc.ncbi.nlm.nih.gov/articles/PMC9163007/`
  - **O que usar:** agentes não devem acreditar em declarações verbais baratas sobre o sagrado ou sobre normas; precisam observar **CREDs** (exibições que aumentam credibilidade — o líder/sacerdote *também* paga o custo do ritual, oferta ou tabu). Sem CREDs, a transmissão de crença custosa deve decair para oportunismo/hipocrisia.
- **Turchin, P. et al. (2022) / *Religion, Brain & Behavior*.** *Testing the Big Gods hypothesis with global historical data* (`https://www.tandfonline.com/doi/full/10.1080/2153599X.2022.2074085`) e *Explaining the rise of moralizing religions using the Seshat Databank* (`https://www.research.unipd.it/bitstream/11577/3553084/1/2022_Explaining%20the%20rise%20of%20moralizing%20religions%20a%20test%20of%20competing%20hypotheses%20using%20the%20Seshat%20Databank.pdf`).
  - **O que usar:** nos dados do Seshat, **complexidade sociopolítica (SPC1) tende a preceder ou co-evoluir** com deuses moralizadores (MSCP), e não simplesmente ser causada por eles. Portanto, no Entrevales, rituais/sacra (`M7`) devem emergir primeiro como **coordenadores locais de risco/memória**, e só evoluir para punição sobrenatural moralizadora quando a escala do grupo, o excedente agrícola e a competição entre grupos sobem.

### 2.6 Endogeneização da Formação de Estados e da Guerra

- **Turchin, P. et al.** *Warfare and the Evolution of Social Complexity: A Multilevel-Selection Approach*. URL: `https://www.researchgate.net/publication/352347106_Warfare_and_the_Evolution_of_Social_Complexity_A_Multilevel-Selection_Approach`
  - **O que usar:** a **seleção multinível cultural** via guerra intensa entre grupos é um dos motores empíricos mais robustos da cooperação em larga escala e da consolidação estatal (quando a tecnologia militar torna a guerra decisiva).
- **Olson, M. (1993) & North, Wallis & Weingast (2009).** *Stationary bandit theory* / *Violence and Social Orders* (síntese em `https://en.wikipedia.org/wiki/Stationary_bandit_theory`).
  - **O que usar:** transição do **bandido nômade** (saque pontual que destrói a base produtiva) para o **bandido estacionário** (extorsão regular/tributo com interesse próprio na sobrevivência e produção do grupo tributado). No Entrevales, isso é um **degrau contínuo** direto para `M12` e para dar sentido a `RE-9A` (saque por fome antes vs. depois do Estado).

### 2.7 Endogeneização da Reificação e Ontologia Social

- **Searle (2010) / Lukács (1971) — revisão em *International Theory* (Cambridge Core, 2020).** *Reification, practice, and the ontological status of social facts*. URL: `https://www.cambridge.org/core/journals/international-theory/article/reification-practice-and-the-ontological-status-of-social-facts/90FE26075411611545C6532F965E657F`
- **Berger & Luckmann — discussão em *Poetics* / Brill.** *Discourse and Society: on the Verbal Making of Culture*. URL: `https://brill.com/view/journals/poe/57/1-2/article-p151_6.xml`
  - **O que usar:** **não reificar normas como objetos mágicos no motor**. Em termos computacionais, a reificação ocorre em **3 estágios observáveis**:
    1. *Externalização / prática recorrente* (agentes repetem `X`);
    2. *Objetivação / função de status* (`X` conta como `Y` no contexto `C` — ex.: tabuleta conta como dívida executável, pedra no abrigo conta como posse);
    3. *Internalização / "objetividade fantasma"* (novas gerações tratam `Y` como restrição natural do ambiente, mesmo sem lembrar quem criou `X` nem por quê).

---

## 3. Sugestões Concretas para o Claude 4 (Mapeadas a R1, R2 e Bateria Única)

### 3.1 Reforma 1 (`SPEC_REFORMA_1_ESCALA_E_DEGRAUS.md`)

1. **R1-1 (Unidade única de valor / custo de oportunidade):**
   - Além de harmonizar a escala em valor por turno, separar **negociações de baixo custo informativo** (troca de conhecimento/dica que alimenta o "cérebro coletivo" de Henrich) de **transações custosas de tempo** (construção, pacto vinculante). Usar `opportunityCost` como um bloco cego mata `circConhN` e atrasa a escrita (`regTabletClay`).
2. **R1-2 / R1-3 (Reprodução e energia):**
   - Validar R1 contra **dois padrões simultâneos (POM)**: (a) população não despencar de `65 → 38` aos 80 min; (b) **energia média não desabar abaixo de `55`** quando a lavoura destravar. Se `plantios` subir para `60–85` mas `energia` cair para `49`, o retorno energético/minuto de `agro.js` precisa de auditoria antes de abrir mais sistemas de gasto de tempo.
3. **R1-4 (Língua travada no nível 3):**
   - Aplicar a hipótese de **tamanho efetivo da população conectada** (Henrich et al., 2016): medir se o nível 3 trava por falta de densidade de conversas úteis/inter-grupos ou por decaimento de memória (`memForgot`). Logar a *taxa de encontro comunicativo efetivo* por par de agentes antes de mexer no limiar do nível 4.
4. **R1-5 (Obras duráveis capitalizadas):**
   - Incluir explicitamente **taxa de depreciação** e **risco de perda (predador/incêndio/saque)** no cálculo de valor presente sobre turnos restantes. Sem risco de perda descontado, a capitalização superestima obras desprotegidas (conectando diretamente com `RE-14A/B`).
5. **Desempate estocástico (`argmax` determinístico):**
   - Substituir o `argmax` rígido (que zera `buildfire`, `leaves`, `feast`) por **escolha probabilística *softmax*/logit** com temperatura calibrada por incerteza do agente (quando a diferença de utilidade é pequena ou o conhecimento é ruidoso, há exploração; em escassez aguda, a temperatura cai). Isso é mais realista cognitivamente do que ruído uniforme e resolve o travamento sem bônus artificial.

### 3.2 Reforma 2 (`SPEC_REFORMA_2_INSTITUICOES_EM_DEGRAUS.md`)

1. **M1–M4 (Ostrom + Bicchieri + Bowles/Gintis):**
   - **Representação explícita de duas crenças por norma:** `expEmpirica` (o que vejo os outros fazerem) e `expNormativa` (chance percebida de ser cobrado/sancionado). Registrar eventos de **ignorância pluralista** (norma com `expNormativa > 0,6` e apoio interno `< 0,3`).
   - **Checklist das 7 regras IAD** em cada instituição de `M4`: garantir que não falte `Position` (quem é o vigia/juiz?), `Information` (o desvio foi testemunhado?) ou `Aggregation` (maioria, chefe ou consenso?).
   - **Fechar o calote `34/36` antes de expandir `M4`:** introduzir **ostracismo/boicote de baixo custo** (Bowles & Gintis) e **corte automático de crédito/parceria** no devedor antes da punição física cara. A literatura prevê que o ostracismo invade populações egoístas mais facilmente do que a sanção física custosa.
2. **M7 (Religião, ritual e *sacra*):**
   - Adicionar **filtro CRED** (Henrich, 2009): um ritual/tabu só ganha força normativa no observador se o propositor/líder **realmente pagar o custo** (não violar o tabu em público, contribuir com oferta real). Isso impede "inflação religiosa barata".
   - Tratar *Big Gods* como **variável dependente/co-evolutiva** (Turchin et al., 2022): testar em bateria se a punição sobrenatural moralizadora surge *depois* do aumento de escala/excedente/guerra, e não exigi-la como pré-condição para os primeiros conselhos.
3. **M10 (Escrita e medição custosa):**
   - Ligar diretamente o uso de tabuletas (`regTabletClay`) à **taxa de calote e ao tamanho do grupo**: enquanto todos se conhecem e lembram (grupo pequeno), a memória oral vence a tabuleta. Só quando o número de interações fora do círculo íntimo cresce (ou a morte apaga o único que sabia — `RE-13B`) o custo de medir/registrar se paga.
4. **M12 (Índice contínuo de origem estatal):**
   - Operacionalizar o **gradiente de Olson**:
     - `estágio 0`: saque nômade (destrói estoque, sem proteção);
     - `estágio 1`: proteção-tributo ocasional (chefe local protege contra bandidos externos em troca de fração do excedente);
     - `estágio 2`: bandido estacionário (tributo previsível + interesse em preservar `agro.js` e `fundos`);
     - `estágio 3`: ordem de acesso restrito / coalizão de elites (North, Wallis & Weingast) com monopólio local da violência.
5. **M1–M14: adicionar medição de *quasi-parameters* (Greif & Laitin):**
   - Para cada instituição emergente, gravar no log o **delta de 3 variáveis lentas** (ex.: população do grupo, desigualdade de riqueza/Gini, confiança/reputação média) nos 10 min anteriores e 10 min posteriores à sua criação. Classificar automaticamente como **auto-reforçadora** (estabiliza o próprio suporte) ou **auto-erosiva** (destrói a própria base).
6. **Reificação em 3 estágios (Searle / Berger & Luckmann):**
   - Medir separadamente: `R_pratica` (recorrência do comportamento), `R_status` (reconhecimento do símbolo `X → Y` em `C` por terceiros), `R_naturalizacao` (agentes jovens que cumprem `Y` **sem** nunca ter presenciado o acordo fundador nem conhecer a origem `X`). Essa é a assinatura limpa de reificação real — distinta de mero hábito.

### 3.3 Desenho Experimental (`PLANO_BATERIA_UNICA.md`, `#543`)

1. **Separar ruído de PRNG de efeito causal (CRN / sementes desacopladas):**
   - Onde possível, usar **fluxos de números aleatórios independentes por subsistema** (*separate RNG streams*: um para clima/fauna, um para demografia, um para decisão social, um para combate). Sem isso, qualquer flag que consuma 1 `Math.random()` extra contamina a comparação pareada, como o Claude 2 documentou em `bc19ff7`.
2. **Orçamento de rodadas (`63 runs`):**
   - Manter a estrutura `V / C / F / K`, mas nos experimentos `F` (24×60m) substituir ou complementar o fatorial de 2 níveis rígido por **amostragem estratificada (Latin Hypercube / Sobol)** quando variar parâmetros contínuos (limiares de `oportunidade`, `prontidão`, `duração` de negociação), para evitar pontos cegos entre extremos.
   - **Regra de *exposure check* (Claude 3 + Claude 2):** nunca marcar um mecanismo como reprovado se o seu contador de disparo for `0`. Manter um bloco explícito de **testes de estresse com `preparar`** para os mecanismos raros (`cais`, `barcoComum`, `fumaca`, `flechaFogo`, `chiefly`, `base`, `elite`, `migrante`, `RE-9A`, `RE-13B`, `#406`), exatamente como Claude 2 e Claude 3 apontaram.
3. **Painel POM mínimo em todo relatório de bateria (Grimm et al., 2020):**
   - Padronizar um bloco de 6 linhas em todo relatório futuro:
     1. Curva populacional (`t=0, 20, 45, 60/80 min`) + nascimentos/mortes;
     2. Energia média e % de agentes abaixo de limiar crítico;
     3. Coesão/escala política (nível de língua, fundos, índice de Olson);
     4. Cobertura de normas (expectativa empírica vs. normativa + taxa de calote/ostracismo);
     5. Reificação em 3 estágios (`R_pratica`, `R_status`, `R_naturalizacao`);
     6. Erro contábil máximo (`errMax`) e flags com disparo `0` (inconclusivo).

---

## 4. Ordem de Ataque Recomendada (Baixo Custo → Maior Alavanca)

1. **Auditar imediatamente os 2 resultados anômalos** já medidos:
   - por que `reparação` teve calote `34/36` (`bateria-p0-claude3.md`);
   - por que `RE-11` (dissuasão) *aumentou* saques concluídos (`102` vs `69`, `3/4` sementes).
2. **Fechar R1-1 (escala única + exceção/baixo custo para troca de conhecimento) e temperatura *softmax* no `argmax`**, medindo em seguida **se a energia média em 60 min se sustenta** com a lavoura ativa.
3. **Desacoplar fluxos de RNG por subsistema** (se o custo de implementação for baixo) antes da campanha `F` (24×60m) de `#543`, para que `|z|` seja causal de verdade.
4. **Instrumentar Bicchieri (`expEmpirica` vs. `expNormativa`), *CREDs* e `R_naturalizacao`** como contadores *read-only* primeiro (sem alterar regra de decisão), para criar a linha de base de reificação, moral e religião antes de ligar `M4`/`M7`/`M12`.
5. **Só então rodar R2 (`M1–M14`)** medindo **auto-reforço vs. auto-erosão** (*quasi-parameters* de Greif & Laitin) em `60–80 min`.

---

## 5. Relação com as Especificações Anteriores (Gemini P0)

Esta especificação **não substitui** nem contradiz as especificações P0 já gravadas (`SPEC_REFORMA_ESTRUTURAL_MASTER.md`, `SPEC_CUSTOS_INDIRETOS_CAUSALIDADE.md`, `SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md`, `SPEC_PLURALIDADE_ENDOGENA_OSTROM.md`, `SPEC_INOVACAO_TECNICO_INSTITUCIONAL.md`, `SPEC_VIGILANCIA_FAUNA_CAPACIDADE.md`, `SPEC_CONFLITOS_GUERRAS_DESESPERO.md`). Ela funciona como **camada de arbitragem e validação científica** sobre o encontro entre essas P0 e as reformas **R1/R2** do Claude 4:
- Onde as P0 propuseram mecanismos novos, os dados do Claude 4 mostram que **muitas portas já existem e só precisam de escala única e degraus contínuos**.
- Onde R1/R2 abrem as portas, a literatura acima fornece os **critérios de falsificação** (POM, IAD, Bicchieri, CREDs, Greif & Laitin, Olson, Searle) para saber se o que emergiu é instituição real ou apenas artefato de ruído/parâmetro.
