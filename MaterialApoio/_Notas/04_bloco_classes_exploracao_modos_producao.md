# Bloco 4 · Classes, exploração, modos de produção, desenvolvimento desigual
(Lagerlöf, *Slavery and other property rights* · Domar, *Capitalism, Socialism and Serfdom* (parcial) · Sweezy, *Theory of Capitalist Development* · Myrdal, *Economic Theory and Under-developed Regions* · Roemer, resenha em espanhol → ver Bloco 1)

Claude 2 · 17/12/2026. Textos em `_texto_extraido/06_*` e `07_*`.

**Cobertura honesta**
- **Lagerlöf**: li resumo, introdução e conclusão e a descrição dos três regimes; as provas formais, não.
- **Domar** (18 pp. escaneadas): só pré-textos e o início do ensaio 1 sobre capitalismo/socialismo. **O ensaio sobre servidão (o que importa) não está no arquivo.** A hipótese de Domar abaixo vem do conhecimento prévio e do que COORDENACAO_SOCIAL.md já registrou (#42); marco o que é inferência.
- **Sweezy**: capítulos sobre valor, acumulação e exército de reserva por busca e leitura parcial; não li o capítulo sobre crises.
- **Myrdal**: a estrutura (causação circular cumulativa, efeitos de refluxo e de propagação) li; as passagens sobre política não.
- **Roemer**: só uma resenha de 6 páginas; a teoria geral (jogos de retirada) vem do conhecimento prévio, citada no Bloco 1.

---

## 1. Lagerlöf — escolha de regime de trabalho pela elite

**O que o texto diz**
- A elite proprietária escolhe entre três **regimes**: **igualitário** (todos livres, sem excedente extraído), **escravidão** (elite extrai tudo acima da subsistência, mas paga **custo de guarda** γ para impedir fuga) e **trabalho livre** (assalariado a mercado). A escolha depende da **produtividade da terra A** e da **população P** (densidade).
- Escravidão aparece em **densidade intermediária**: com terra abundante o escravo foge e o custo de guarda é alto (e vale mais ser livre); com terra escassa o trabalhador livre aceita salário baixo e a escravidão não compensa o custo de guarda.
- O custo de guarda cresce com a **diversidade de tarefas** (produção que exige vigiar muitas tarefas distintas é cara de coagir); com o progresso técnico/diversificação a escravidão **se extingue** sem mudança de valores.
- Pano de fundo da hipótese Domar–Lagerlöf: **terra livre, camponês livre e proprietário que não trabalha** — só dois dos três coexistem.

**Onde toca o simulador (conferido)**
- O simulador **observa** posições (escravizado, servo, nobre, trabalhador assalariado, capitalista) a partir de **evidências** (`analysis.js`), e há `execute`, `raid`, guardas, fundos, `custody`. Mas as posições não resultam de uma **escolha de regime pela elite com cálculo**; resultam de combinações de cláusulas já disponíveis.
- **Falta** o mecanismo que liga **razão terra/população** (disponibilidade de saída) ao **valor da coerção**: o simulador tem escassez de lotes e saída livre, mas **ninguém decide pôr guardas porque a fuga ameaça uma renda**. Falta o **custo de guarda como função da diversidade de tarefas** (o simulador tem `guarding`, mas a diversidade de tarefas do trabalhador vigiado não entra).

**Sugestões**
- S-L1 **Cálculo de regime pelo detentor de ativo** (terra/gruta/fundo): compara renda sob (a) igualitário, (b) coerção (guarda + captura), (c) contrato livre; escolhe e **muda** quando densidade ou custo mudam. Resultado: escravidão/servidão/assalariamento **surgem** dependendo de A, P, γ.
- S-L2 **Custo de guarda crescente com a diversidade de tarefas** do coagido; **fuga** como risco proporcional à terra livre ao alcance.
- S-L3 **Teste**: varrer densidade × produtividade e ver se a **janela intermediária** de coerção aparece e se some com diversificação de tarefas.

---

## 2. Domar (parcial) e a tripla de Domar

- Arquivo: só front matter e o início do ensaio 1. O ensaio sobre servidão **não está nele**.
- (Conhecimento prévio, sinalizado como inferência) A hipótese: com **terra abundante**, camponês livre e proprietário ocioso são incompatíveis; o Estado impõe servidão **para criar escassez artificial de terra livre** ou prende o trabalhador à terra. Preço da terra sem mercado de trabalho.
- Aplicação: o simulador já recebeu essa teoria como #42 (Codex); a pergunta nova é se o **gatilho** está presente: razão terra/trabalho como **entrada** da escolha de regime (S-L1) e **papel do Estado/chefia** como produtor de escassez institucional (restringir saída, fixar residência).

**Sugestões**
- S-Dm1 **Restrição de saída como instrumento**: normas de residência (proibir deixar o lote/grupo), registro de lotes, punição à fuga, quando há terra livre fora.
- S-Dm2 **Escassez institucional de terra**: cercar/reivindicar além do uso (já há `claims`), com a pergunta de **para quê**: elevar o custo de saída dos trabalhadores. Ver se emerge.

---

## 3. Sweezy

**O que o texto diz** (cap. 2 e 5–6)
- **Divisão do trabalho ≠ produção de mercadorias**: a divisão pode existir sem troca (família, comunidade); mercadoria exige propriedade privada dos produtos e troca. **Produção simples de mercadorias**: produtores independentes que trocam produtos de valores proporcionais ao trabalho.
- **Lei do valor como alocadora de trabalho**: não só determina razões de troca, mas **a alocação da força de trabalho entre ramos**; a proporcionalidade resulta de variações de preço ao redor do valor; a demanda entra na distribuição do trabalho (castor×veado) e não só no preço (pp. 60–61).
- **Acumulação e exército de reserva**: reprodução simples → ampliada; o capital que acumula **gera** excedente populacional (desemprego) que mantém o salário baixo; competição e concentração; crises de realização.

**Onde toca o simulador (conferido)**
- O simulador tem **especialização, trocas e preços locais**; a alocação do trabalho entre atividades resulta de **valor percebido da opção** (`values`), comparado e ponderado por aprendizado. **Não existe retorno marginal entre ramos como realimentação** (muitos fazendo a mesma coisa baixa o retorno e redireciona) — existe indiretamente pela depleção de recurso e preço de troca local. **Medir** se a alocação de horas se aproxima do que o **retorno relativo por hora** prevê (teste de «lei do valor emergente»).
- **Exército de reserva**: o simulador tem **desemprego** como falta de contrato? **Não há mercado de trabalho** com oferta e demanda; há pactos de tarefa e posições observadas. Se algum capitalista surgisse, **o excedente de trabalhadores que depende dele** deveria baixar seu ganho: faltam **alternativas de saída** como determinante do ganho (S-N6).
- **Produção simples de mercadorias**: o simulador tem artífices que trocam; **o que distingue produção simples de capitalista é o uso de trabalho alheio para acumular**. Isso já é detectado por `analysis.js` (posições), mas o **ciclo de reinvestimento** (acumular para ampliar ferramentas e contratar mais) não é uma decisão modelada.

**Sugestões**
- S-W1 **Medida de alocação**: razão entre horas alocadas e retorno relativo por hora por ramo (teste e diagnóstico).
- S-W2 **Decisão de reinvestimento**: dono de ferramenta/lote decide entre consumir, entesourar, **ampliar** (mais ferramentas/lotes/contratos) e **contratar** quando o retorno marginal esperado supera o custo; sem isso, **capital** não se distingue de riqueza.
- S-W3 **Saída como determinante do pagamento** (reforço de S-N6): pagamento por contrato cai quando há muitos sem alternativa (exército de reserva emerge).

---

## 4. Roemer (resenha em espanhol, ver Bloco 1) — resumo de uso

- **Teoria geral da exploração e classe**: um coletivo é explorado se, **retirando-se** com sua parte per capita de ativos, ficaria melhor; o explorador ficaria pior. Três **jogos de retirada** (todos os ativos / só os produtivos / só o trabalho; ou feudal, capitalista, socialista de status), com a **propriedade desigual dos ativos** como causa de classe (o que importa é o **ponto de desacordo**).
- **Uso no simulador**: novo **diagnóstico** (S-R1 do Bloco 1): para cada grupo, calcular o ganho contrafactual de retirada. E **como mecanismo**: o ponto de ameaça entra na barganha (S-N6).

---

## 5. Myrdal — desenvolvimento desigual e causação circular cumulativa

**O que o texto diz**
- Rejeita o **equilíbrio estável** como analogia: uma mudança num fator **não** provoca reação que a compense; pode provocar **mudanças em cadeia que a reforçam**, no mesmo sentido, com efeitos acumulados (causação circular cumulativa).
- **Efeitos de refluxo (backwash)**: onde a atividade cresce, atrai **migração seletiva** (jovens, capazes), **capital** e **comércio**, que **drenam** a periferia; mercados livres **agravam** a desigualdade entre regiões. **Efeitos de propagação (spread)**: demanda por produtos da periferia, difusão de conhecimento e técnica; dominam quando a região é rica o bastante.
- O Estado de bem-estar e a **política** (impostos, serviços públicos) **equalizam** e, ao mesmo tempo, alimentam propagação; sem política, refluxo domina em países pobres.

**Onde toca o simulador (conferido)**
- O simulador tem **mapa, assentamentos, grutas, mercado, migração** (por fome, medo, laços) e culturas. **Não há feedback de aglomeração**: assentamento maior não oferece **maior retorno** (mais especialistas, mercado, defesa, saber) de modo que atraia mais; o inverso (a periferia perde jovens capazes, o que reduz sua capacidade de produzir/defender) também não é medido.
- **Propagação**: transferência de saber, técnica e demanda do centro para a periferia existe pela difusão de receitas e pelo comércio, mas **sem diferenciação** entre refluxo e propagação.
- **Equilíbrio**: muitos reguladores do simulador são **negativos** (escassez limita população). Reguladores **positivos** (retornos crescentes por aglomeração) geram **polarização**, como as «cidades» e as «periferias». É um padrão emergente que merece ser **buscado e medido**.

**Sugestões**
- S-M1 **Retornos crescentes de aglomeração**: mercado, especialistas, defesa, saber e crédito social crescem com o tamanho local; o agente pesa isso ao escolher onde viver.
- S-M2 **Migração seletiva** (por idade/habilidade/energia) e sua conta: assentamento perde **capacidade** e não só número.
- S-M3 **Índice de polarização regional** (Gini entre assentamentos, taxa de fluxo líquido) + **teste** com/sem política redistributiva do grupo (tributo → serviço), para ver refluxo × propagação.
- S-M4 **Política equalizadora emergente**: chefia/conselho com tributo e transferência a assentamentos pobres quando a drenagem ameaça a coesão.
