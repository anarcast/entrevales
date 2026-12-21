# Bloco 1 · Instituições, normas e ação coletiva
(Opp 1979 · North 1977 sobre Polanyi · Roemer 1982 (resenha) · Ostrom 1990 e 2011)

Autora das notas: Claude 2 · 17/12/2026. Texto extraído em `_texto_extraido/`. Páginas citadas seguem o PDF.
Tudo que aparece como «hoje o simulador…» foi conferido no código ou no guia (`guide.js`); o que não consegui confirmar vem marcado com «verificar».

---

## 1. Opp (1979) — *The Emergence and Effects of Social Norms* (Kyklos 32)

**O que o texto diz**
- Critica a sociologia de normas por quatro teses fracas: (T1) norma institucionalizada + internalizada ⇒ conformidade; (T2) transmissão por socialização; (T3) «alívio»: norma surge onde há insegurança; (T4) normas comuns ⇒ estabilidade.
- Mostra que todas ficam «classificatórias» (sim/não). Reescritas na teoria da utilidade, a conformidade vira **quantitativa**: depende de (1) benefício/custo **intrínseco** de conformar (internalização), (2) benefício/custo de **sanções × probabilidade subjetiva** de sanção (institucionalização), (3) outros custos e benefícios da ação, (4) certeza com que se esperam as consequências (pp. 792-793).
- **Norma só delimita uma classe de ações**; o que se faz dentro da classe permitida a norma não explica (p. 778). Ações sem norma existem (fugir do fogo).
- **Normas em conflito** (expectativas incompatíveis) exigem teoria própria: escolha por custos/benefícios (p. 793).
- **Tese da internalização (Demsetz 1967)**: direitos de propriedade/normas surgem para internalizar externalidades *quando o ganho de internalizar > custo de internalizar* (p. 786). North & Thomas usam o mesmo argumento para a Europa 1000–1800.
- **Teorema de Coase com os dois lados**: com custos de transação nulos, direitos bem definidos e contratos confiáveis, a distribuição do direito não muda o uso do recurso; mas se custos e benefícios forem simétricos (ambos K) a distribuição **importa** (Tabela 1, p. 790).
- **Tese do alívio (T3) reescrita**: insegurança só gera norma se (a) a insegurança é custosa, (b) criar e fazer cumprir a norma custa menos. Insegurança pode ser *recompensadora* (jogo, viagem). A teoria de utilidade explica **qual** norma emerge: a de melhor custo-benefício entre as alternativas consideradas (p. 794).
- **Tese da estabilidade (T4) reescrita (Olson 1968)**: a coesão depende de bens coletivos com custo marginal de consumo zero. Se cada usuário adicional impõe custo (congestionamento), normas comuns geram **privação** e conflito (pp. 795-796).
- **Sanção como questão aberta**: quem sanciona? (custo de aplicar). O texto deixa como pergunta em aberto a «condição para realizar sanções» (nota 21) — hoje chamada de problema de segunda ordem.
- **Normas determinam o tamanho dos custos de transação** (p. 797): terra de família que «não se vende» torna a transação proibitivamente cara.

**Onde isso toca o simulador (conferido)**
- Hoje a conformidade a um pacto é decidida num jogo (Nash / sequencial) com **ganho de descumprir × perda de reputação**. Isto é a parte «institucionalização» de Opp. **Não existe a parte «internalização»** (custo intrínseco, culpa/vergonha, valor próprio de cumprir): grep por culpa/vergonha/internaliz = 0 em social, conduct, polity e economy. A cultura de 6 traços (partilha, reuniões, estranhos…) afeta valor de ações, mas não existe um **«peso interno da norma»** por norma e por agente que cresça com sanção recebida/observada e com exposição.
- A norma emerge por **contagem de prática** (20% da população, 45% do grupo, janela de 22 min). Opp (e Demsetz) sugerem o contrário do nosso gatilho: a norma deve surgir quando **ganho de internalizar > custo de criar/aplicar**, ou seja, a função de **quem propõe e custeia a sanção**, não da frequência. Contagem de prática não distingue coordenação, hábito e obrigação (ver Ostrom abaixo).
- Conflito entre normas: o guia diz que «a local tem prioridade quando aplicável» — é uma **hierarquia fixa** de precedência (territorial > grupo > geral), não uma escolha por custo-benefício entre expectativas incompatíveis.

**Sugestões extraídas** (numeração global em `SUGESTOES.md`)
- S-N1 Peso interno de cada norma por agente (internalização) separado da expectativa de sanção.
- S-N2 Emergência de norma por **balanço custo/benefício de internalizar externalidade** (Demsetz), com o custo de aplicar a sanção pago por alguém.
- S-N3 Conflito de normas decidido por utilidade, não por precedência fixa.
- S-N4 Custos de transação dependentes de normas (bens «inalienáveis» tornam a troca cara).
- S-N5 Coase: testar se a distribuição do direito muda o resultado quando custos/benefícios são simétricos — vira **bateria de testes** para o laboratório.

---

## 2. North (1977) — *Markets and Other Allocation Systems in History: The Challenge of Karl Polanyi* (J. European Econ. History 6)

**O que o texto diz**
- Aceita o desafio de Polanyi: mercado formador de preços foi exceção histórica; reciprocidade, redistribuição e domesticidade (householding) alocaram a maior parte dos recursos. Só que **não aceita que isso exija abandonar a análise econômica**: propõe explicar cada «modo transacional» por **custos de transação**.
- **Pré-condição de mercado**: direitos de propriedade bem definidos e executáveis sobre o bem trocado. Onde o custo de delimitar/fazer cumprir excede o benefício, a alocação é **não-preço** (bens comuns, bens públicos) (p. 710).
- Dimensões que fazem a forma de troca variar: nº de compradores e vendedores, custo de medir características, custo de obter informação, custo de alterar o contrato, custos de agência. Poucos agentes ⇒ contratos de longo prazo; maior volume ⇒ menor custo informacional por unidade; maior variedade de bens ⇒ menor custo de achar equivalências (p. 711).
- **Reciprocidade = solução de menor custo quando não há quem execute as condições da troca** (p. 713). Presentes criam relações de aliança com obrigações contínuas (Belshaw sobre o *kula*); o participante manobra para ampliar alianças, comando sobre fluxos de riqueza e status — não é papel estático.
- **Porto de comércio** (comércio mudo cartaginês): zona neutra consagrada por costume, onde o comércio é cauteloso, alternado e sem contato — surge porque **não há direitos executáveis entre unidades políticas** (p. 714). Feiras medievais seriam a evolução.
- **Equivalências administradas** da Babilônia (preços fixos por tratado, tributo): reduzem risco de preço e de insolvência; surgem onde o comércio é monopólio e a continuidade vale mais que o ganho marginal. «Preços livres» para bens livres são o embrião do mercado.
- O texto termina antes da parte sobre **redistribuição como seguro/armazenamento** e sobre a **mudança** dos modos (o recorte do PDF tem 14 páginas).

**Onde isso toca o simulador**
- O modelo já foi desenhado como Polanyi: reciprocidade/redistribuição/mercado como **regimes que emergem de cláusulas**. A crítica de North cai exatamente sobre o ponto onde o simulador está «dando» algo: **o custo de transação não existe como variável endógena**. grep por transaction/custo de transação = 0. Cada pacto tem custos de deslocamento e de vigiar, mas **não há custo de medir qualidade, de redigir, de renegociar, de comprovar**.
- Como não há custo de transação por tipo de troca, o simulador **não consegue explicar por que um regime é escolhido em vez de outro**; o regime só aparece como padrão observado. A análise (aba Regimes) rotula, mas **a escolha entre «dar», «trocar com preço», «tributar» não responde a um custo comparado**.
- **Porto de comércio / zona neutra**: não existe. Duas aldeias que se estranham têm só a opção de trocar com o desconhecido (risco) ou não trocar. Um mecanismo de local neutro com «paz do mercado» (norma territorial forte, vigilância bilateral) seria uma regra emergente natural e conversa com Claims (bandeira + território).
- **Equivalências administradas** (preço por pacto) × preço formado por barganha: hoje os termos saem de Nash entre dois. Uma equivalência fixa (válida por prazo e entre grupos) é um **pacto de preço**, algo como `fix(bem A : bem B)`. Não existe cláusula assim.

**Sugestões**
- S-T1 **Custos de transação explícitos** por ato: medir (qualidade/quantidade), redigir/negociar, vigiar, executar. A escolha entre dar, trocar, tributar, tomar, produzir direto passa a depender de custos comparados.
- S-T2 **Equivalências administradas** como cláusula (preço combinado por prazo, entre dois grupos), vigilantes do cumprimento, e **«zona neutra»** (local com norma de paz de mercado).
- S-T3 Fronteira entre «atividade em casa/grupo» e «mercado» determinada por custos relativos (teoria da firma, North p. 711): quando contratar vale mais que fazer.

---

## 3. Roemer (1982) via resenha de F. Álvarez (6 pp.)

**O que o texto diz** (o PDF é só uma resenha em espanhol)
- Define exploração por **jogo de retirada**: a coalizão S é explotada se (a) existe alternativa viável em que S ganharia mais, (b) na alternativa a coalizão complementar S' ganharia menos, (c) S' domina S (impede a alternativa) (pp. 72-73).
- O que diferencia os tipos de exploração é **a função característica**, isto é, **com o que a coalizão sai**:
  - **feudal**: sai com seus bens próprios (inclui horta do servo) ⇒ servo explorado porque trabalha na terra do senhor apesar de ter subsistência própria;
  - **capitalista**: sai com sua **cota per capita dos bens alienáveis** (meios de produção); o proletário que sai só com o trabalho não melhora, mas sai melhor se levar sua cota;
  - **socialista**: sai com a cota per capita de **todos** os recursos, alienáveis e inalienáveis (qualificações); mostra a exploração por diferença de habilidade e acesso a centros de decisão (status).
- Vantagem sobre Marx: dispensa teoria do valor-trabalho; **a relação de propriedade** é o centro; resolve trabalho heterogêneo. Explicita que o juízo de explotação depende de uma alternativa **ética**.

**Onde isso toca o simulador**
- A análise do simulador **classifica posições** (trabalhador assalariado, capitalista, servo, senhor feudal, nobre, escravizado, político, guerreiro) por **evidência de vínculos** (COORDENACAO_SOCIAL.md, tabela de posições). É descritivo e depende de rótulos (por ex. «capitalista: detém ferramentas… e produto > pagamentos»).
- O jogo de retirada de Roemer **poderia ser um diagnóstico quantitativo e contrafactual** em cima do que a simulação já tem (estoques, direitos de uso, reivindicações, grupo): para cada coalizão (grupo, vínculo, parentes) simular **quanto produziria se saísse com X**, para vários X. É uma forma de medir exploração sem rotular regime.
- E também pode tornar-se **mecanismo**: a *alternativa de saída* de um agente (o que ele poderia levar e fazer) é o **ponto de ameaça** de qualquer barganha. Hoje a barganha de Nash usa «desacordo = status quo imediato» (verificar). Se o ponto de desacordo fosse **o valor da melhor alternativa de saída** (dotação + terras livres + proteção de aliados), então a «servidão» (alternativa de saída fraca), o «salário» (mercado de saída), a fuga e o êxodo (Domar) ficam todos **parâmetros de uma mesma barganha**. Esse é um caminho para **endogeneizar** relações de produção.

**Sugestões**
- S-R1 Diagnóstico de exploração por **retirada** (3 funções características) com séries temporais por grupo/vínculo.
- S-R2 **Ponto de ameaça endógeno** (valor de saída) em toda barganha de contrato/pacto.
- S-R3 Exploração por **status/acesso a decisão** (Roemer socialista) usando a posição na rede de deferência.

---

## 4. Ostrom (2011) — *Background on the IAD framework and SES* (Policy Studies J. 39)

**O que o texto diz**
- Distingue **framework / teoria / modelo**. O IAD é um mapa multi-camadas: variáveis externas (condições biofísicas, atributos da comunidade, **regras em uso**) → **situação de ação** → interações → resultados → avaliação (eficiência, equidade fiscal, equidade redistributiva, prestação de contas, conformidade com valores locais, sustentabilidade) → realimenta as variáveis externas (pp. 8-17).
- Situação de ação tem 7 elementos: **atores, posições, ações permitidas, resultados potenciais, controle sobre a escolha, informação, custos e benefícios**. Se ocorre uma vez, nº finito ou indefinido de vezes altera estratégias.
- **Sete tipos de regra**, cada uma afetando um elemento (pp. 19-21): **fronteira** (quem entra/sai, taxa de entrada, perda de direitos ao migrar), **posição** (como alguém vira guarda/presidente), **escopo** (domínios geográficos/funcionais; árvores intocáveis mesmo em terra própria), **escolha** (tecnologia obrigatória/permitida/proibida), **agregação** (que ações exigem autorização ou acordo de outros), **informação** (o que é segredo/público), **recompensa/sanção** (valor das sanções, quem monitora e sanciona, recompensas positivas).
- **Três níveis de ação** (operacional, escolha coletiva, constitucional): é comum deslocar-se de nível sem perceber («e se mudássemos como fazemos X?» já é escolha coletiva) (p. 15).
- **Regras em uso × regras na forma** (rules-in-form × rules-in-use): ordens legais com evasão generalizada; as regras de trabalho são aquelas às quais os participantes recorreriam para justificar suas ações (p. 18).
- **Linguagem**: regras ambíguas, e a mudança tecnológica **corrói o significado compartilhado** das palavras da regra (V. Ostrom). Interpretação múltipla impede regularidade (p. 19).
- **Aprendizes falíveis** em vez de homo economicus: o agente tem recursos, valoração, processamento de informação e processo de escolha de cursos de ação (4 clusters); reciprocidade e reputação; **a mesma situação com comunicação repetida produz mais cooperação**; poucas reuniões face a face não bastam, **reuniões repetidas** sim (p. 15).

**Onde isso toca o simulador (conferido)**
- O modelo **tem partes** de cada tipo de regra, mas **não como uma gramática unificada de 7 tipos**: fronteira (adesão a grupo), posição (deferência por domínio), escolha (cláusulas do/not), informação (cláusula «informar»), recompensa (multas, vigia fica com multas). **Faltam**: regras de **agregação** («exige autorização de …»), **escopo** formal (domínio geográfico/funcional associado a uma regra) e **recompensas positivas** a monitores, **taxa de entrada**, **perda de direito ao migrar**.
- Os três níveis (operacional, escolha coletiva, constitucional) estão **embutidos no motor**: o voto «≥50%» e as competências (guerra, partilha…) são **parâmetros do código**, não regras que o grupo possa mudar. Na prática o grupo escolhe pactos (nível operacional) por um procedimento de decisão **dado**. Falta o terceiro nível: **a regra de decisão é ela mesma objeto de pacto** (quem vota, quórum, veto, rotatividade).
- «Regras em uso × regras na forma»: o simulador tem **norma/pacto registrado** e **prática observada** (análise rotula «norma emergiu»). Dá para medir a **distância entre a regra declarada e a conduta observada** como indicador de legitimidade.
- Linguagem: `lang.js` modela idiolectos; **não há erosão de sentido** de uma regra (um mesmo termo pode ser interpretado de modo diferente por dois agentes de línguas/culturas diferentes).

**Sugestões**
- S-G1 **Gramática de regras em sete tipos** (fronteira, posição, escopo, escolha, agregação, informação, recompensa) como esquema único para pactos e normas — hoje os pactos têm cláusulas, mas não essas dimensões sistemáticas.
- S-G2 **Três níveis**: tornar o procedimento de decisão (quem vota, quórum, rotatividade) uma regra de nível constitucional alterável por pacto.
- S-G3 Interpretação de regra por agente (ambiguidade): um pacto pode ser lido de modo diferente por culturas distantes; litígio como evento.
- S-G4 Critérios de avaliação da própria Ostrom como **indicadores** (equidade fiscal, accountability, sustentabilidade) no painel de análise.

---

## 5. Ostrom (1990) — *Governing the Commons* (800 mil caracteres; capítulos 1, 2, 3 e 6 lidos; 4 e 5 em amostra)

**O que o texto diz** (pp. 38–46, 88–102, 182–214)
- **Três quebra-cabeças**: *fornecimento* institucional (criar regras é um bem público de 2ª ordem), *compromisso crível* (concordar ex-ante é fácil; cumprir ex-post sob tentação é o feito), *monitoramento mútuo*.
- **Oito princípios de projeto** das instituições duradouras (Tabela 3.1, p. 90): (1) fronteiras claras de usuários e do recurso; (2) **congruência** entre regras de apropriação/provisão e condições locais; (3) escolha coletiva (os afetados modificam as regras); (4) monitoramento por quem responde aos apropriadores; (5) **sanções graduais**; (6) mecanismos baratos e rápidos de resolução de conflitos; (7) **reconhecimento mínimo** do direito de se organizar; (8) empresas **aninhadas** em múltiplas camadas.
- **Conformidade quase-voluntária** (Levi): cada um segue a regra *se* confia que os outros seguem e que o objetivo coletivo é atingido; ninguém quer ser «trouxa». O custo de monitorar importa: a coerção é condição, não alternativa, da conformidade contingente (pp. 93-94). **Reputação e norma sozinhas não bastam** — em todos os casos duradouros há investimento ativo em monitoramento e sanção (p. 94).
- **Monitorar é subproduto da regra** quando bem desenhada: no rodízio de irrigação os dois mais interessados em trapacear estão lado a lado (o que acaba tarde e o seguinte que quer começar cedo); no rodízio de pesca de Alanya idem (pp. 95-96). Há **benefício privado em monitorar**: status, **parte da multa**, **informação** para decidir se continua cumprindo (se ninguém trapaceia, é seguro seguir cumprindo) (pp. 96-97).
- **Regras que variam com a condição do recurso**: onde há armazenamento (Alicante, represa), **leilão de água**; onde não há, **rodízio** atrelado à terra; onde a água é muito escassa, rodízio mais curto por tempo de comporta; **quem recebe mais água paga mais taxa** (proporcionalidade) (p. 92).
- **Custos de monitorar variam com o tipo de regra**: temporadas (data de início/fim) são baratas de verificar; limite de tecnologia é barato; **quota por pessoa** é cara. Regras que **juntam o tentado a trapacear com o prejudicado** são mais baratas que as que dependem de descoberta acidental (pp. 204-205).
- **Legitimidade e jurisdição**: se a autoridade externa não faz valer ou desrespeita a regra local, o custo de excluir cresce; pesqueiros locais perdem para frotas apoiadas pelo Estado (p. 205).
- **Normas e taxa de desconto**: quem vive perto do recurso, interage em muitas situações e depende dele para si e filhos tem **taxa de desconto menor e normas mais fortes**; quem tem outras oportunidades externas e informação sobre elas tem desconto alto (pp. 205-207). Coleman: normas **internalizadas** (custo interno: culpa) × **compartilhadas** (custo externo: desagrado do grupo).
- **Mudança institucional (Cap. 6)**: escolha de regras sob incerteza, **vieses**: peso maior às perdas que aos ganhos; peso maior aos eventos recentes (reforma depois de safra ruim, não depois de série boa); **custos de transformação** imediatos pesam mais que benefícios futuros distribuídos; propostas vêm de um **repertório conhecido** — regras já testadas em outros lugares têm vantagem; experimentação diversificada ajuda a aprender (pp. 207-209).
- **Informação sobre o recurso chega em velocidades diferentes** (leite diário, lã a cada tosquia, carne ao abate): quanto mais rápido o sinal de degradação, mais rápido a regra muda; águas subterrâneas dão sinal fraco.
- **Mudança incremental, sequencial, autotransformadora** (Cap. 4: jogos de bombeamento, litígio, empreendedorismo e empresa pública policêntrica) — uma **sequência de jogos** em que cada solução gera o próximo problema.
- **Falhas** (Cap. 5): pesqueiros turcos, bacias da Califórnia, Sri Lanka, Nova Escócia — instituições frágeis quando a regra é imposta de fora, quando a fiscalização não é feita pelos apropriadores, ou quando surgem novos entrantes sem laços locais.

**Onde isso toca o simulador (conferido)**
- O simulador **já tem** parte: multas graduais (reincidência), vigia com parte da multa, deferência por domínio, votos locais em fundos, pactos entre grupos, recursos vivos com Allee e colapso (Tragédia dos comuns). **Isto é muito bom** e vem de Ostrom.
- **O que falta é o desenho de regra como variável de projeto** (e não como cláusula inventada ao acaso): hoje as regras possíveis vêm do conjunto de cláusulas; **os custos de monitoramento não variam com o tipo de regra**. Uma regra «não pescar fora da estação» custa o mesmo a vigiar que «pescar no máximo X peixes». Em Ostrom, essa diferença é o que explica **qual regra emerge** (as baratas de monitorar). Isto é uma **correção estrutural**: custo de vigilância deve ser função do tipo de regra, da visibilidade do ato, da proximidade espacial e do número de interessados.
- **Rodízio / leilão / quota / temporada** como **regimes de acesso a um recurso comum** **não existem** como cláusulas (grep «rodízio» = 0). Hoje um recurso comum é usado por todos, com «não usar»/«permitir uso». Dois agentes querem o mesmo juncal: ou há reivindicação ou há conflito. O espaço de soluções de Ostrom (rodízio por turno, divisão por tempo, por lote, por tecnologia, leilão) **não é alcançável**. Esta é a maior lacuna.
- **Congruência**: proporcionalidade entre benefício e contribuição (quem recebe mais paga mais) **não é uma restrição do motor**; o pacto sai de Nash entre dois e não de um critério de justiça aplicável a todos. O benefício deveria afetar a **legitimidade** percebida e a **conformidade** quase-voluntária.
- **Desconto**: grep por desconto/horizonte quase nulo. O simulador **não tem taxa de desconto por agente** nem **horizonte** (as opções são avaliadas pelo valor imediato; reputação entra como perda de curto prazo). Isso retira da simulação uma das principais variáveis de Ostrom: **o mesmo recurso é governável ou não conforme o horizonte de quem o usa** (a dependência local, a mobilidade e as opções externas mudam o desconto). Faltam: ligação ao lugar, opções de saída → desconto.
- **Conformidade quase-voluntária**: a decisão de cumprir é um jogo com ganho × reputação. Falta o ingrediente de Levi: **conformar *condicionalmente* à taxa de conformidade observada** (a confiança de que não serei trouxa). E faltam os **vieses** de perda e de eventos recentes ao decidir mudar regras.
- **Informação com custo e velocidade diferentes**: o vigia obtém informação como subproduto; o simulador já tem notícias que envelhecem, mas **o custo de saber o estado do recurso** (cardume, solo, juncal) é o mesmo para todos.
- **Resolução de conflitos** (princípio 6): existe domínio «julgar» na deferência; verificar se há um **processo** de disputa barato com árbitro escolhido pelas partes (no texto de COORDENACAO_SOCIAL.md é só proposta futura).
- **Reconhecimento externo** (princípio 7): é o análogo de Claims → `access`, `grecognize`. A simulação já tem pactos de reconhecimento; a **legitimidade externa** de uma regra (reconhecida por outro grupo/autoridade) deveria alterar o **custo de excluir** como em Ostrom (p. 205).
- **Aninhamento** (princípio 8): hoje há grupos e pactos entre grupos, **sem camadas formais** (família → aldeia → bacia → aliança). O mesmo recurso pode ser governado em escalas diferentes (a água por canal, o rio por bacia).

**Sugestões**
- S-O1 **Custo de monitorar por tipo de regra** (visibilidade, proximidade, nº de interessados) → a regra que emerge é a mais barata de monitorar.
- S-O2 **Regimes de acesso a recurso comum** como cláusulas generalizáveis: rodízio (turno/lote/tempo), quota, temporada, limite de tecnologia, leilão, fronteira de usuários; e **escolha entre eles** conforme variabilidade e armazenamento do recurso.
- S-O3 **Taxa de desconto por agente** que depende de enraizamento (tempo vivido, laços, filhos, opções externas) e de **normas** (cultura que censura imediatismo).
- S-O4 **Conformidade condicional (Levi)**: probabilidade de cumprir cresce com a taxa observada de cumprimento e com a crença no benefício coletivo.
- S-O5 **Monitoramento como subproduto** e recompensas privadas (status, parte da multa, informação).
- S-O6 **Proporcionalidade (congruência)** como critério de legitimidade das contribuições.
- S-O7 **Vieses de escolha de regra**: peso das perdas, recência, custos de transformação, repertório familiar; mudança de regra depois de crise, não depois de bonança.
- S-O8 **Aninhamento**: camadas de governança (casa, aldeia, bacia) com subsidiariedade e reconhecimento externo.
- S-O9 **Falhas/fragilidade**: entrada de usuários sem laços locais (frotas externas), apoio externo a um lado, regra imposta de fora.
