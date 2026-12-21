# Bloco 3 · Polanyi, história econômica e direitos de propriedade
(Polanyi, Arensberg e Pearson, orgs., *Trade and Market in the Early Empires* (arquivo `36501.pdf`, 405 pp. digitalizadas) · North & Thomas, *The Rise of the Western World* (prévia de 19 pp.) · North (1977), já tratado no Bloco 1 · North (1990) · «Douglas W. Allen» (arquivo)

Claude 2 · 17/12/2026. OCR do Windows em `_texto_extraido/` (o 36501 não foi copiado por ter 950 mil caracteres; fica em `…\scratchpad\txt\livelihood.ocr.txt` até a limpeza, e posso regravá-lo na pasta do projeto se quiser).

**Cobertura honesta**
- `36501.pdf` é *Trade and Market in the Early Empires*, não *The Livelihood of Man*. Li a nota introdutória, o capítulo «A economia como processo instituído» (Polanyi, em amostra), o capítulo de Pearson («A economia não tem excedente»), o estudo sobre as Terras Altas Berberes, a Aldeia Indiana (reciprocidade e redistribuição) e trechos de Dahomé e das Américas (portos de comércio); o OCR tem erros pontuais.
- `Douglas_W_Allen_The_institutional_revolu.pdf` **não é o livro**: são 44 páginas de resenhas do *Economic History Review* (2013). Não encontrei a tese de Allen ali. Se o objetivo era estudar *The Institutional Revolution* (medição, patronagem, custos de execução), precisa-se de outro arquivo.
- `preview-9781107453012_A23761146.pdf` é a prévia de North & Thomas (19 pp.): só Prefácio e Teoria e Visão Geral.
- North (1990): li o sumário, o cap. 2 (cooperação), o início do cap. 3 (pressupostos) e passagens por busca; Cap. 5–7 (restrições informais/formais/execução) e 9–11 (mudança) só pelo sumário e pelo conhecimento prévio — **indico onde é inferência**.

---

## 1. Polanyi — «A economia como processo instituído» e a antologia

**Ideias centrais (conferidas no OCR)**
- **Duas acepções de «econômico»**: *formal* (lógica meio-fim sob escassez) e *substantiva* (interdependência homem–ambiente/sociedade que provê meios materiais). Só a segunda é universal. O texto separa **movimentos locacionais** (produção, transporte) e **apropriacionais** (disposição, administração).
- **Incrustação (embeddedness)**: onde a economia está embutida em parentesco, casamento, classes de idade, sociedades secretas, solenidades, **«o termo vida econômica não teria sentido óbvio»** (cap. XIII) e o indivíduo não identifica interesse «econômico»; motivos nascem de situações **familiares, políticas ou religiosas**. O conceito de economia não existe porque o processo está disperso em instituições (Arapesh: o homem vive em vários vilarejos, trabalha em terras alheias, seus porcos estão com outros, comer a própria caça é crime).
- **Formas de integração** e suporte institucional (p. 223 do Livro): **reciprocidade** exige **agrupamentos simétricos**; **redistribuição** exige **centralidade**; troca exige **sistema de mercado**. Não implicam igualdade, justiça nem pagamento por valor; **coexistem** na mesma economia, por bem ou por grupo; a reciprocidade pode se fundir com a redistribuição (rei como centro distributivo de reciprocidades com os irmãos das esposas).
- **Aldeia indiana** (pp. 222–224): oficiantes e serviçais (ferreiro, barbeiro, vigia, sacerdote…) são pagos **com parcelas fixas do monte de grão** na colheita, **sem troca nem pagamento** ao longo do ano; o sistema de quinhões **não exige conhecimento prévio da produção total**. A «renda da terra» é melhor entendida como redistribuição do que como preço.
- **Portos de comércio** (82 menções): enclaves institucionais neutros para comércio entre sociedades, com preços administrados e comércio sem risco de preço ou insolvência; Dahomé tem **ouidah** como porto controlado; Mesoamérica: comunidades inteiras de comerciantes (**pochteca**, Acalan).
- **Berberes (Terras Altas)**: «reciprocidade intragrupo e troca extragrupo» como duas formas de integração; **sem centro político** — a ausência de centralização é um sistema de equilíbrios que **se regenera**; mercados **semanais** em lugares neutros com **normas de barganha justa** (multa a quem desvaloriza a mercadoria de má-fé), **racionamento coletivo** em guerra ou neve (a jemaa fixa a ração; doentes e gestantes primeiro), **preços fixos** para necessidades básicas e livres para o resto; o lucro vem de **transporte**, não do preço.
- **Pearson — «A economia não tem excedente»** (pp. 320–341): a ideia de que um excedente acima da subsistência **habilita** comércio, moeda, cidades e classes é uma abstração **racionalista** que supõe o homem de mercado; o excedente só existe quando **institucionalmente definido**. Mudança institucional vem de arranjos institucionais, não de uma quantidade física.

**Onde isso toca o simulador (conferido)**
- O simulador é de fato construído sobre Polanyi (reciprocidade, redistribuição, mercado a emergir por cláusulas). Mas há **cinco pontos de tensão estrutural** com o texto:
  1. **Excedente biológico como porta de entrada institucional**. `polity.js` só leva a mercados quem tem «excedente» (`surplus`), e a política de contratar depende de «excedente, recursos, confiança, vulnerabilidade» (COORDENACAO_SOCIAL.md). **Pearson/Sahlins/Gudeman dizem que o excedente é uma definição institucional (padrão de vida costumeiro, base reservada, obrigações)**. Hoje a comparação é **fisiológica** (acima da necessidade do próprio agente). Mudança estrutural: **excedente = recurso que sobra depois das reivindicações institucionais** (ritual, semente, quinhões a serviçais, dívida, tributo), e o limiar depende da cultura. Sem isso, **o mercado surge só da fartura biológica**, a conclusão que Polanyi rejeita.
  2. **Quinhões fixos, não-trocados** (aldeia indiana): o simulador não tem **pagamento em partes do monte** por serviço permanente. O pacto «repassar parte do extraído» e o «fundo» chegam perto, mas a **parcela fixa pré-comprometida para um papel** (vigia, ferreiro, sacerdote) com **peso por posição** não está modelada: o papel é pago por contrato, não por **direito de quinhão** estabelecido por costume.
  3. **Portos de comércio / mercado como lugar neutro com paz**: hoje o mercado é um ponto de aglomeração (célula com duas duplas). Falta a **instituição de neutralidade**: o lugar tem norma de paz para quem vai trocar, com **sanção de grupo** a quem agride lá; falta também o **comércio mudo** como estágio de desconfiança (deixar bens e retirar-se).
  4. **Racionamento e preço fixo para necessidades** (Kabyle): no simulador o preço de troca sai de barganha de dois; **preço comunitário fixo para básicos** e **racionamento em crise** não existem. É um **regime alocativo** que surgiria de normas.
  5. **Sem centro**: o simulador assume que grupos tendem a chefia, conselho, assembleia ou nada. O **equilíbrio sem centro com regeneração** (Berberes) precisa ser identificável como regime estável, e não como falha de organização. Medir **resiliência pós-choque**.

**Sugestões**
- S-P1 **Excedente institucional**: recalcular `surplus` como recurso depois das reivindicações (base, rito, quinhões, dívidas, tributos), com limiar cultural; usar isso para entrada em mercado, contratação, tributação.
- S-P2 **Quinhão por posição** (share-by-role): uma cláusula `quinhão(papel, fração)` do monte de colheita/pesca; papéis (vigia, artífice, oficiante, juiz) com parcelas **estabelecidas por costume**, não por barganha; a perda do papel extingue a parcela.
- S-P3 **Lugar neutro de troca (porto/mercado semanal)** com norma territorial de paz, vigia por rodízio e **multa por difamar mercadoria** (norma de barganha justa); **comércio mudo** quando estranhamento é alto.
- S-P4 **Preços administrados e racionamento** como cláusulas: equivalência por prazo entre dois grupos; ração por pessoa em crise com prioridade (doentes, gestantes); quem **quebra** perde reputação. Liga com `Polity.market`.
- S-P5 **Regime sem centro**: o indicador de «regime» precisa distinguir **ausência de centro estável** (equilíbrio de balanças, jemaa) de **fracasso de organização**.

---

## 2. North & Thomas (1973) — prévia

- **Taxa de retorno privada × social**: crescimento exige que o retorno privado de inovar se iguale ao social; **direitos de propriedade** (exclusividade, executabilidade) fecham a lacuna (p. 11–13).
- Três ilustrações: **prêmios × patente** (inovação), **pirataria** (suborno → comboio → marinha, escolhida pelo **custo relativo** a cada escala de comércio), e a **Mesta espanhola** (a Coroa lucra com o privilégio dos pastores; os proprietários não conseguem **subornar coletivamente** por causa do **carona**). Duas razões históricas pelas quais os direitos não evoluem até a paridade: (1) **falta técnica** para excluir/compelir (gunpowder muda o custo de execução, derruba castelos de pedágio), (2) **custo de criar/fazer cumprir > benefício** para qualquer grupo.
- **Política de preços relativos** (texto geral do livro, fora da prévia): a pressão populacional muda preços relativos de terra e trabalho e **induz** novas instituições (servidão, cercamentos, feudo). Inferência baseada no conhecimento do livro; a prévia só enuncia a estrutura.

**Onde isso toca o simulador**
- Os pactos de proteção paga e tributo existem (`tribute`, `guard`). Falta o **cálculo de custo relativo entre tributo (suborno), escolta (comboio), eliminação do agressor (marinha)** que North&Thomas mostram mudando com a escala do comércio. O agente deveria **escolher a forma de proteção** por custo × volume de comércio e **mudar** quando o volume cresce.
- **Mesta**: um direito legado (privilégio de passagem) que **favorece quem controla a política** e impede melhorias privadas; o simulador tem reivindicações e normas, não tem **privilégios herdados** que bloqueiam reformas porque quem se beneficia domina a decisão (captura). Já aparece no texto de COORDENACAO («poder de pauta»).
- **Caroneiro em ação coletiva para mudar regra** (Mesta): nenhum proprietário coopera para subornar; o simulador tem voto por competências, mas **não tem custo de organizar a coalizão**.

**Sugestões**
- S-H1 **Escolha de proteção por custo relativo** (tolerar saque, pagar tributo, escoltar, destruir o saqueador) como função do volume de comércio e do custo de execução; **a tecnologia** (muro, lança, cavalo, tocha) altera o custo.
- S-H2 **Privilégio herdado e captura**: direitos concedidos a um grupo (passagem, pesca) que se tornam fonte de renda do decisor; reformas só passam quando o custo de reorganização < ganho do decisor.
- S-H3 **Custo de organizar coalizão** (carona): proposta de pacto coletivo exige que alguém pague o custo de convocar/convencer; sem isso, bens públicos de segunda ordem não são fornecidos.
- S-H4 **Preços relativos terra/trabalho** como gatilho de proposta de regra (cercar, restringir acesso, aprisionar, contratar) — liga com Domar/Lagerlöf (bloco 4).

---

## 3. North (1990) — *Institutions, Institutional Change and Economic Performance*

**O que li:** sumário; cap. 2 (cooperação: o problema teórico) e início do cap. 3 (pressupostos). O restante, pelo conhecimento prévio do livro e por contagem de termos (enforcement 116 menções; informal constraints 89; path dependence 24).
- **Teoria dos jogos mostra os ganhos de cooperar e de desertar, mas não os custos de transacionar**; volta-se ao teorema de Coase. Com custos de transação zero o resultado é eficiente **independente** do arranjo; **com custos positivos o poder de barganha molda as instituições** (as regras formais servem aos interesses de quem tem poder de barganha). Instituições não são criadas para serem socialmente eficientes.
- **Modelos mentais subjetivos**: os indivíduos agem com informação incompleta e **modelos subjetivos frequentemente errados**; o feedback de informação costuma ser insuficiente para convergir (pp. 16–17). Isso dá lugar a **ideologia** e a trajetória dependente.
- **Cooperação** (cap. 2): o problema de cooperação é mínimo conhecimento sobre crenças e desejos de outros que cada agente precisa para formar noções coerentes sobre o comportamento deles (Schofield); em comunidade pequena, normas sociais fornecem esse conhecimento comum.
- (Inferência do restante do livro) Distinção **instituições × organizações**; restrições informais (tabus, costumes) são mais persistentes que as formais; **custos de medir** atributos do que se troca determinam a estrutura de contratos; **execução por terceiros** (Estado) é necessária para troca impessoal; **mudança incremental** por barganha de organizações e **modelos mentais** que condicionam a leitura da realidade; **eficiência adaptativa**.

**Onde isso toca o simulador (conferido)**
- **Modelos subjetivos**: o simulador tem o análogo no **conhecimento oculto** (fertilidade de lotes, ervas curativas, receitas) e no **aprendizado transmitido**. **Falta aplicar isso ao mundo social**: as crenças sobre **a conduta dos outros, sobre o efeito de uma regra, sobre a legitimidade** são lidas diretamente de variáveis do estado (confiança, reputação, estrangeiro). Faltam crenças **próprias e erradas** (superestimar a cooperação dos pares, atribuir culpa a quem não violou), e **ideologia** (crenças que justificam a posição).
- **Poder de barganha molda a regra**: a barganha é Nash simétrica (`np=ua*ub`, `social.js:1158`) com ponto de desacordo = 0. **Não há ponto de ameaça** (melhor alternativa de saída) nem **peso de barganha** por poder (força, apoio, informação). Quem tem poder **não consegue pagar menos** do que quem não tem, **a não ser pela utilidade bruta**. Essa é a razão pela qual relações de exploração são difíceis de emergir como **estrutura** (aparecem como rótulos na análise).
- **Custos de medição**: o simulador desconta bens que apodrecem e ferramentas que gastam, mas **não tem custo de medir quantidade e qualidade** de uma entrega ou de um trabalho; assim, **contratos por peça × por tempo × por parte da produção** têm o mesmo custo de execução. North/Allen explicam a escolha entre eles pelo custo de medir.

**Sugestões**
- S-N6 **Ponto de ameaça e peso de barganha endógenos**: desacordo = melhor alternativa de saída (Roemer); peso por poder relativo (força, aliados, informação, reputação).
- S-N7 **Modelos mentais sociais**: cada agente mantém crenças (possivelmente erradas) sobre **taxa de cumprimento**, **quem é trapaceiro**, **qual norma vale aqui**; atualização lenta e viesada; **ideologia** como crença que justifica sua posição (sem convergência garantida).
- S-N8 **Custo de medir** por bem e por tipo de contrato; contratos por peça só quando a medição é barata; senão por tempo/parte/status.
- S-N9 **Instituições ≠ organizações**: grupos/papéis (organizações) como atores que **moldam** as regras ao seu interesse, com poder de pauta mensurável (já existe o conceito de «poder de pauta» no texto de COORDENACAO_SOCIAL).
