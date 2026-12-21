# Bloco 2 · Antropologia econômica: reciprocidade, dívida, valor, base comum
(Sahlins, *Stone Age Economics* · Graeber, *Debt* · Graeber, *Toward an Anthropological Theory of Value* · Gudeman, *The Anthropology of Economy*)

Claude 2 · 17/12/2026. Texto em `_texto_extraido/04_*`. Páginas = PDF. O que descrevo do simulador foi conferido em `guide.js`, `social.js`, `polity.js`, `analysis.js` e `COORDENACAO_SOCIAL.md`.

**Cobertura honesta:** Sahlins li os caps. 2 e 3 (modo doméstico, intensificação) e as definições do cap. 5 (reciprocidade); o cap. 6 (diplomacia do comércio) li só pelo sumário e trechos. Graeber *Debt*: cap. 5 (comunismo, troca, hierarquia) e o trecho militar-moeda-escravidão (cap. 8); o resto por busca. Graeber *Value*: introdução e capítulos 1–3 por amostra. Gudeman: capítulo 1 (modelo das duas esferas).

---

## 1. Sahlins (1972)

### 1.1 Modo de produção doméstico (MPD) e subprodução (cap. 2, pp. 41–100)
- **Sub-uso de recursos e de trabalho** é regra nas economias organizadas por casa e parentesco: população real < capacidade calculável (tabela 2.1, caso swidden), caças que não matam o que poderiam, trabalho que sobra. «Subprodução» não é pobreza: é produção abaixo do possível, com **objetivos de subsistência finitos**.
- **Regra de Chayanov** (p. 87–90): a intensidade de trabalho por trabalhador **cai** com a capacidade relativa de trabalho da casa (consumidores/trabalhador); casas com razão alta trabalham mais por cabeça; casas com razão baixa folgam. Variação típica de 3× entre casas.
- **Os três elementos do MPD** — força de trabalho pequena diferenciada por sexo, tecnologia simples, objetivos finitos — se sustentam mutuamente: qualquer um que tente crescer **encontra resistência dos outros** (realimentação negativa). O padrão de vida costumeiro é fixado no nível que a **maioria** das casas atinge, o que **desperdiça a mão de obra das casas mais eficientes** (p. 88). Se o padrão fosse o das casas mais produtivas, a maioria fracassaria e haveria violência (ou, se houver parentesco extenso, distribuição permanente dos poucos aos muitos).
- **Fissão centrífuga**: o MPD tende a dispersar a comunidade; só o controle político (hierarquia e aliança) freia a fissão e eleva a intensidade de uso da terra (pp. 130–131). Cada organização política tem um **coeficiente de densidade populacional** (p. 131).
- **Pressão populacional** não é função direta de técnica e recursos: depende do **acesso** dos produtores aos meios de vida, ou seja, de regras de terra e relações entre grupos (cap. 3, p. 120–121). Pode haver «pressão sobre a terra» em densidades globais abaixo da capacidade técnica.

### 1.2 Intensificação pela política (cap. 3)
- **Economia da ordem política**: «sem festas não colheríamos todas as castanhas nem plantaríamos tantas árvores» (Wogeo). O chefe/líder **mobiliza** a produção doméstica para fins coletivos e é obrigado a ser generoso; sua riqueza material é «extorquida» por quem pede (Nambikwara, Lévi-Strauss) (pp. 133–134). A liderança é uma forma **superior de parentesco** (de reciprocidade e liberalidade).
- **Padrão «cauda de peixe»** nos sistemas de homem-grande (Kapauku, Melanésia): a distribuição de intensidade de trabalho se **polariza** — casas de seguidores/aspirantes a big-man trabalham muito acima da regra de Chayanov, outras vivem do esforço alheio (p. 117). A falta de autoridade custa produtividade (Lele, Douglas).
- **A crise de Tikopia** (pp. 128–129): furacões ⇒ no início há expansão de sociabilidade e generosidade (até fogões coletivos), depois **contração**: menos partilha, mais roubo (5× o normal), alimento escondido do parente; «o domicílio é uma fortaleza de interesse próprio». A moral continua, o comportamento desmonta: **colapso segmentar**. A generosidade se estende mais quando aparecem diferenças de riqueza e **enquanto o sistema suporta**; cai quando a escassez geral cresce.

### 1.3 Reciprocidade e distância social (cap. 5, pp. 193–197)
- **Três polos**: **generalizada** (ajuda sem prazo nem contabilidade; sinal pragmático: fluxo unilateral sustentado), **balanceada** (troca direta equivalente em prazo curto; sinal: não tolera fluxo unilateral), **negativa** (tentar ganhar sem dar, impunemente: regateio, barganha, trapaça, roubo, violência).
- **Distância de parentesco** inclina a reciprocidade: perto ⇒ generalizada; longe ⇒ equivalência e depois astúcia. «Equivalência é compulsória na proporção da distância». Vários tipos de distância (genealógica, segmentária, residencial).
- Em generalizada o fluxo material é **sustentado pela relação social**; em balanceada a **relação social depende do fluxo material**.
- **Reciprocidade condicional à necessidade**: quando e quanto se retribui depende do que o doador precisará e do que o receptor pode.

**Onde isso toca o simulador (conferido)**
- O simulador tem os ingredientes (laços `ties`, confiança, estranhamento, socorro condicionado, pactos de troca), mas **o modo de reciprocidade não é uma variável da relação**: cada pacto sai de uma barganha de Nash entre dois com utilidade `confiança×benefício + laço + solidariedade×ajuda − custo` (`social.js:1012-1021`). Uma ajuda entre irmãos e uma troca entre estranhos passam pelo mesmo cálculo com pesos diferentes; **não há mudança de regime de contabilidade** (contar ou não contar; tolerar fluxo unilateral ou não).
- **Sub-uso/Chayanov**: o esforço do agente é um gene (`effort`) e a decisão é o valor das opções comparadas; a satisfação alta «melhora um pouco a disposição para trabalhar». **Não existe nível de vida costumeiro** nem relação trabalho×dependentes por casa. Nada impede que a casa mais produtiva «puxe» a média; portanto **não emerge** o achatamento por pressão social nem o sub-uso institucional. E o efeito oposto (intensificação por liderança/festa) existe só indiretamente (banquetes, dívidas de prestígio).
- **Tikopia / colapso segmentar**: o simulador tem escassez e roubo, mas **a generosidade não responde de modo não-monótono ao estresse** (expande no início, contrai na crise). Isso é um fenômeno emergente verificável: coletar curva partilha×escassez.
- **Fissão centrífuga**: os grupos se dissolvem por estranhamento/distância; o freio político (chefia que retém população) depende da deferência. Falta **ligar densidade e coesão a retenção política**.

**Sugestões**
- S-A1 **Padrão de vida costumeiro** (objetivo finito de subsistência) por casa/grupo, aprendido da média local e mantido por pressão social; esforço cai quando atingido (Chayanov), sobe com a razão consumidores/trabalhadores e com **pressão política** (dívida de festa, big-man).
- S-A2 **Modo de reciprocidade como estado da díade** com três regimes (generalizado/balanceado/negativo), escolhido por distância social (laços, parentesco, estranhamento) e **por necessidade**; contabilidade só no regime balanceado; transição de regime quando o fluxo foge da tolerância.
- S-A3 **Curva de generosidade em crise** (expansão → contração, roubo e esconder alimento) como indicador de teste e como mecanismo: partilha ∝ capacidade do sistema de sustentá-la.
- S-A4 **Big-man** como posição emergente: quem acumula crédito social por mobilizar e distribuir; seguidores trabalham acima do padrão; custo: generosidade obrigatória (riqueza «extorquida»). Medir bifurcação de intensidade (cauda de peixe).
- S-A5 **Fissão × centralização** como equilíbrio: coeficiente de densidade que o grupo retém, em função de liderança, aliança e normas de residência.

---

## 2. Graeber (2011) — *Debt: The First 5,000 Years*

### 2.1 Três lógicas morais (cap. 5, pp. 94–125)
- **Comunismo cotidiano** («de cada um segundo a capacidade, a cada um segundo a necessidade»): vale entre quem não se vê como inimigo, quando a **necessidade é grande** ou o **custo é pequeno** (pedir fogo, indicações; num pequeno grupo igualitário, pedir comida a qualquer membro é quase impossível de recusar). **Não se fazem contas** e seria ofensivo fazê-las; baseia-se numa **presunção de eternidade** (a sociedade continuará; metades de aldeia enterram os mortos da outra). Nem tudo é compartilhado: o que é muito valioso (gado Nuer) fica fora.
- **Troca**: equivalência, contas, e a possibilidade de **cancelar a relação** quando as contas fecham — implica autonomia: «ambos livres para ir embora». Pode ser cooperativa ou competitiva (desafio e réplica, honra).
- **Hierarquia**: relações de desigualdade onde **o precedente vira costume**; presentes ao superior são devidos; dar a quem está muito acima/abaixo muda a natureza do ato. Reis não gostam de troca (implica equivalência). (Seção sobre hierarquia lida em amostra.)
- A moral comunista aparece até no comércio: comerciantes de bairro pobre são quase nunca do mesmo grupo dos fregueses, porque o parente cobraria desconto/crédito; ricos pagam mais no bazar javanês.

### 2.2 Dívida, crédito, moeda
- **Crédito antes da moeda**: sistemas de crédito (templos mesopotâmicos, tabs de aldeia) precedem a moeda cunhada; a moeda aparece em contexto militar e entre estranhos.
- **Complexo militar-cunhagem-escravidão** (pp. 229–231): exércitos precisam de soldo, a mineração usa escravos de guerra, o Estado cobra **impostos na própria moeda**, o que cria **demanda por moeda** e mercados em volta do exército. A moeda **não causa** a crise de dívida; é usada como **solução** (Roma: abolição da servidão por dívida em 326 a.C. e a primeira cunhagem em 338 a.C.).
- **Crise de dívida e êxodo**: o endividamento agrícola gera servidão por dívida; o povo ameaça **sair** (a «secessão da plebe»); a elite escolhe entre **transformar o povo em trabalhadores presos** ou **proteger a dívida e manter camponeses livres que servem de soldados**. Escolha feita a contragosto, sob pressão.
- **Economias humanas**: moeda como unidade para contabilizar **pessoas** e obrigações (preço de sangue, preço da noiva), não bens.
- **Idade Média**: o dinheiro «sumiu» porque faltou o meio militar para extraí-lo; os livros jurídicos mostram **crédito sofisticado** (garantias, hipotecas, juros compostos). Doações perpétuas a mosteiros viram **empréstimos a 15%** cujo juro financia o fim dedicado.
- **Jogo de dádivas**: presentes como desafio (cap. 5): dar demais humilha; dar de menos desonra; «escolher alguém do seu tamanho».

**Onde isso toca o simulador (conferido)**
- O simulador tem **marcas de crédito** (promessa de comida emitida por quem recebeu algo sem ter o que dar), dívidas de sangue e de prestígio, **servidão e escravidão como posições observadas**, e moeda emergindo por aceitação entre compradores. **Falta**: (a) **unidade de conta** em que dívidas, multas, preço de sangue e tributos são **denominados**, mas aqui são «bens» concretos; (b) o **elo imposto→demanda de moeda** (Estado/chefe/grupo cobra pagamento em um bem determinado, o que cria demanda por esse bem em quem não o tem); (c) **servidão por dívida** com garantia (a pessoa/filho como caução, trabalho como juros), a ameaça de **êxodo** e a **decisão da elite** entre prender e proteger; (d) **perdão de dívidas** como evento político emergente (jubileu), quando a dívida ameaça o grupo (ou o contingente militar).
- As três lógicas morais: o simulador mistura **tudo na barganha de Nash** (par maximiza produto de utilidades). **Não há uma relação que funcione sem contas** (comunismo) nem uma em que **o precedente vira obrigação** (hierarquia). A «norma de socorro» e a «reciprocidade generalizada» ficam parecidas com um contrato barato. Marcas de crédito fecham contas; **laços sem contas** teriam de existir como categoria.
- **Escolher entre equivalência e dependência**: a regra «quem pode cancelar a relação?» ao quitar está ausente — pagar tudo deveria dar liberdade de sair; dívida não quitada prende. É um **mecanismo** que gera servidão e liberdade por saldo.

**Sugestões**
- S-D1 **Três modos relacionais** (comunista sem contas · troca com contas · hierárquica com precedente→costume); o modo é propriedade da díade e muda por **gatilhos**: contas explícitas fecham a relação (autonomia), assimetria persistente cria precedente.
- S-D2 **Catraca do costume** (precedent ratchet): fluxo unilateral repetido cria expectativa no receptor e obrigação percebida no doador; base de tributo, privilégio e deferência (liga com a deferência de `polity.js`).
- S-D3 **Unidade de conta e imposto→moeda**: pactos, multas, preço de sangue e tributo denominados em bem escolhido por quem cobra; a demanda derivada faz do bem meio de pagamento.
- S-D4 **Servidão por dívida**: garantia (pessoa/lote/ferramenta), juros em trabalho, **ameaça de êxodo** com custo de saída; elite escolhe prender (exige guardas, ver Domar/Lagerlöf) ou perdoar/proteger (preserva soldados e camponeses).
- S-D5 **Perdão de dívidas** como norma emergente quando a taxa de endividamento ultrapassa limiar e há risco de fuga/guerra.
- S-D6 **Economia humana**: unidade para **pessoas** (preço de sangue, de noiva/união): o simulador já tem dívidas de sangue e uniões; falta equivalência regulada.
- S-D7 **Jogo de dádivas competitivo** (honra/desafio): retribuir «um pouco além», não além do possível; humilhar por excesso reduz prestígio. Liga com banquetes e prestígio.

---

## 3. Graeber (2001) — *Toward an Anthropological Theory of Value*

**O que li e como entendi**
- «Valor» é **como as ações se tornam significativas para o ator ao serem incorporadas numa totalidade social**, ainda que a totalidade só exista na imaginação do ator (pp. 13–14). Valor é **importância das ações** e não só preço de coisas.
- Crítica a Appadurai e à ideia de que tudo é mercadoria: distingue **valor** (ação), **valores** (ideais) e **valor de troca** (quantidade). Presentes são também cálculo, mas o que se acumula é **capital simbólico** (Bourdieu): honra, generosidade.
- **Foco no holofote**: nas grandes trocas cerimoniais (moka dos Melpa) o que fica na sombra é a **produção** (porcos criados pelas mulheres, trabalho de muitos) apropriada e **significada** pelo homem que doa. **Quem tem o direito de definir o significado da própria produção** é uma questão política, não natural (Strathern, p. 73).
- **Moeda e adorno** (cap. «Beads and Money»): moedas primitivas (contas, conchas, ouro) são quase sempre **objetos de adorno** — algo que **representa a capacidade de criar pessoas e de afetar outras**; wampum iroquês cria paz e «ressuscita nomes» (cap. 5).
- **Criatividade social**: o valor máximo é **a produção de pessoas e relações**; trabalho e troca são meios.

**Onde isso toca o simulador**
- O simulador já tem **conchas** (adorno), prestígio e banquetes. Mas o **valor das conchas** é um traço de cultura individual (quanto cada um as valoriza), **sem função de reconhecimento público**. Em Graeber, o que torna um objeto «moeda» ou «valioso» é seu **papel em atos que criam relações** (casamento, paz, compensação de morte), não só a liquidez.
- **Apropriação do significado**: quem produz (pesca, caça, roça) vs. quem **exibe e distribui** e leva o prestígio. `polity.js` e `social.js` registram prestígio de quem dá; **não há conflito sobre quem recebe o crédito**, nem o custo de ficar na sombra. Seria um mecanismo de **divisão sexual/etária do trabalho com prestígio assimétrico**, emergente.

**Sugestões**
- S-V1 **Função cerimonial de bens de adorno**: conchas/contas passam a ser exigidas em compensações (sangue), uniões e pactos de paz (a «moeda de pessoas»), o que as torna meio de pagamento por uso institucional (e não por liquidez).
- S-V2 **Crédito pela produção**: separar quem produz de quem exibe/distribui; o prestígio vai a quem **define o significado** (doador público) e a produtora pode ser invisibilizada — ou reivindicar. Ligar a normas de gênero (`patriarchy` em Análise).
- S-V3 **Criação de pessoas** (nomes, adoção, ritos de passagem) como destino de riqueza (liga com `claims.js` e ritos).

---

## 4. Gudeman (2001) — *The Anthropology of Economy*

**O que o texto diz** (cap. 1, pp. 5–20)
- **Duas esferas** que coexistem, se entrelaçam e se opõem: **comunidade** (a *base* e as relações valem por si mesmas; projetos coletivos precedem o interesse próprio; previsibilidade) e **mercado** (comércio e acumulação; atores separados, interações de curto prazo, ganho). Ambas sustentam-se: nenhum mercado existe sem acordos comunitários (língua, formas de interação) e nenhuma comunidade escapa ao mercado.
- **A base**: patrimônio comum de recursos (terra, sementes, saber, casas, relações) que é **mantido e reinvestido**, sem fim externo (verbo reflexivo: «mantenerse»). A produção da comunidade alimenta a si mesma (C–M–C′: troca para obter o que mantém a base) enquanto o mercado busca D–M–D′ (mais dinheiro).
- **Quatro domínios de valor**: base, relações sociais, comércio, **acumulação** (tributos, dízimos, monopólio, arbitragem; riqueza em recursos, relações, bens ou capital). A acumulação pode ser de linhagem (gado, mulheres), do Estado (impostos) ou da corporação.
- **Formas mistas**: *trading partnership* (relação duradoura com lucro), dilema do comerciante local (lucro × relações), casas-empresa que usam trabalho familiar não pago (**sem custo contábil**), mercado que **extrai excedente** da economia comunitária (agricultura de subsistência que subsidia cultivo de renda); tributo implantado sobre a comunidade (Inca).
- **Comensuração**: pessoas usam várias medidas incompatíveis (terra, trabalho, dinheiro) para decidir; o excedente de uma casa depende do que ela conta como custo.

**Onde isso toca o simulador**
- O simulador tem **fundos comuns** e **reivindicações** (base), mas o **fundo é um depósito de bens** retirável; **a base como patrimônio reproduzido** (sementes de reserva, solo, saber, abrigo) não é uma categoria distinta de «estoque». Falta a decisão de **quanto da produção volta à base** (sementes, adubo, cerimônia) antes de qualquer excedente.
- Casa-empresa com **trabalho familiar sem custo**: o simulador conta trabalho como custo de oportunidade (energia), sem diferença entre **trabalho dentro de relação sem contas** e **trabalho contratado**. Isso é parte do que gera exploração/servidão doméstica emergente (mulheres e crianças).
- **Comensuração**: todos os agentes usam as mesmas unidades de valor (`V` por bem). Cada agente deveria ter **seus próprios critérios** (aprendidos) e discordar sobre equivalências; fonte de mal-entendidos e de ganhos de troca.

**Sugestões**
- S-B1 **Base como categoria**: o que cada casa/grupo reserva para reprodução (semente, solo, ferramentas, saber, ritos) é compromisso primeiro; só o resto é «excedente negociável». Pearson (Polanyi, bloco 3) critica o mesmo ponto: o excedente é **institucionalmente definido**.
- S-B2 **Trabalho sem contas × trabalho com contas**: o custo contabilizado do trabalho depende do modo da relação (S-D1).
- S-B3 **Comensuração por agente**: tabela de equivalências própria, aprendida; e **acordos de equivalência** (preços administrados) como instituição.
- S-B4 **Duas esferas e entrada do mercado**: bens entram na esfera de troca por decisão (coletiva ou individual) e podem **voltar** à base (conversão de uso), com normas que protegem a base da conversão.
