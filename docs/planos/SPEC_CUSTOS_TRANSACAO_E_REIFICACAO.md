# Custos de transação de verdade, propriedade reconhecida e dinheiro (Claude 4, 24/12/2026)

Pedido do usuário: que ajudar e repartir custe menos entre quem convive do que entre estranhos; que na troca essa diferença exista,
mas seja menor; que o custo **exista no mundo**, em vez de ser um número somado à conta; que instituições possam virar esse
padrão; que propriedade, regimes de fundo e tabuletas possam ser reificados; e que daí possa sair cartório e dinheiro.

Não repete a [Reforma 1](SPEC_REFORMA_1_ESCALA_E_DEGRAUS.md) nem a [Reforma 2](SPEC_REFORMA_2_INSTITUICOES_EM_DEGRAUS.md): usa as peças delas.
Tudo aqui é proposta. Nada foi mudado no motor.

## 1. Como está hoje

### 1.1 O custo é uma fórmula, e não distingue conhecido de estranho

Medição de `ensaios/scripts/ensaio-custos-transacao.cjs`, 4 mundos de 20 minutos, `main` em `646b088`:

| por par | parentes | mesmo grupo | um dos dois sem grupo | grupos diferentes |
|---|---|---|---|---|
| encontros | 1.244 | 520 | 945 | 689 |
| **custo calculado por oferta de pacto** | **0,148** | **0,143** | **0,146** | **0,147** |
| parte de conversar | 0,017 | 0,019 | 0,020 | 0,020 |
| pactos que valeriam a pena, barrados só pelo custo | 35% | 64% | 77% | 70% |
| pactos feitos por 100 encontros | 10,7 | 3,5 | 1,2 | 1,6 |
| trocas por 100 encontros | 5,3 | 9,4 | 8,8 | 9,4 |

- **O desenho pedido já aparece em parte**: pactos se concentram entre próximos e a troca é mais comum fora da família. Mas não por causa
  do custo, que é igual para todos: o que muda de um par para outro são a confiança e os laços. Dentro do mesmo grupo, sem parentesco, a troca já é tão comum quanto fora.
- Das 205 vezes em que alguém deu comida numa troca, em 43 (21%) a casa ficou com menos de 1,2 por pessoa, o ponto em que `dadiva.js` já
  considera que falta. A troca hoje não é só de excedente.
- Troca a crédito: 3 em 263. Propostas de pacto com um grupo: 79, só 5 com alguma opção boa.

- `Regras.txCost` (`regras.js`, 105 a 137) soma valores fixos por tipo de pacto. Só a parte de conversar olha para o quanto os dois se
  estranham, e ela pesa cerca de um oitavo do total. Medir depende dos bens; vigiar e cobrar não dependem de quem é o outro.
- Pacto já tido como normal ou tabuleta por perto reduzem o custo por **porcentagem**, sem que nada mude no que as pessoas fazem.
- Mesmo assim esse número decide muito: é ele que barra boa parte dos pactos que valeriam a pena.
- O que hoje separa conhecidos de estranhos é a **confiança** (`pactRel`), não o custo.
- **Pacto com um grupo** (`proposeGroup`) não passa por essa conta. Quem propõe gasta só a energia de convocar os seus
  (`Regras.coalition`), que depende do tamanho e não de com quem se trata, e que não entra na decisão. Troca e dádiva também ficam fora.
- Já existe custo real em volta: as duas pessoas ficam paradas conversando (`hold`), é preciso estar perto, quem mal se entende
  erra o combinado. Só que o tempo parado é igual para todos: 30 quadros na troca, 20 no pacto, 6 quando não há acordo.

### 1.2 Propriedade: quatro reconhecimentos que não se falam

| onde | o que mede de fato |
|---|---|
| `Social.owner` (coisas) | quem mais usou ou reivindicou |
| `l.recog` (terras, `lands.js`) | quantos vizinhos **recuam por medo da defesa** |
| `c.recog` (cavernas, `posse.js`) | confiança, prestígio e muro |
| `Claims.gowner` (grupos) | reivindicação do grupo e bandeira |

Pagar a taxa do dono, respeitar a regra dele ou assinar um pacto de reconhecimento não aumenta nenhum dos quatro. Nenhum tem chave de
crença. Nos 4 mundos medidos, nenhuma das 27 terras demarcadas tinha reconhecimento de 0,5 ou mais ao fim.

### 1.3 A reificação já não é só crença

O número guardado é uma crença (`a.instBelief[chave]`), mas ele **já sobe por atos**: usar o fundo, cumprir pacto, manter uma proibição,
pagar imposto, receber salário, guardar marca alheia, usar a casa de tabuletas, ir a ritos. Também passa pelos laços e de mãe para filho, e
cai com calote. Falta:

- **hábito**: `a.habito` existe e não alimenta nada disso;
- **pactos firmados**: só o cumprimento conta; assinar e testemunhar não contam;
- **propriedade**, **regime do fundo** (o critério votado) e **sistema de contas**: não têm chave própria;
- **aceitar a norma de um dono**: não conta.

## 2. O que a leitura diz

Entre parênteses, o que foi lido: **T** = o texto; **R** = só resumo ou comentário.

1. **Reciprocidade e redistribuição podem ser as formas mais baratas**, não as irracionais. North (1977, T) responde a Polanyi assim: onde
   ninguém faz valer acordos entre as partes, a dádiva recorrente é a solução de menor custo; mudanças no custo é que explicam a
   passagem de uma forma a outra.
2. **A distância social muda a forma da troca.** Sahlins (cap. 5, T): partilha aberta na casa e na linhagem, equivalência na aldeia e na tribo,
   barganha ou logro fora. A própria moral tem esse alcance.
3. **Conhecer sai de graça para quem convive.** North (1990, cap. 4 a 6, T): repetição e cultura comum barateiam o trato; longe disso é preciso
   medir, vigiar e fazer cumprir. Posner (1980, R): informação cara explica dádivas, parentesco e preços de costume.
4. **Uma troca na hora acaba ali; ajuda e partilha dependem do que o outro fará depois.** É minha síntese dos itens acima e a peça central
   desta proposta: explica por que o estranhamento encarece muito a reciprocidade e pouco o escambo.
5. **Partilha não é troca com prazo.** Peterson e Woodburn (R): entre caçadores, muita partilha acontece porque alguém **pede**, e
   dar hoje não cria direito amanhã. Gudeman (T): fazer a conta exata pode destruir a relação.
6. **As duas formas competem.** Kranton (1996, R): quanto mais gente se vira com reciprocidade, mais difícil achar parceiro no mercado; e um
   mercado grande enfraquece a punição de quem falha com os amigos.
7. **Entre estranhos, a segurança tem de ser construída**: parceiro fixo de comércio (Sahlins, T); lugar protegido e equivalência fixa (Polanyi, T);
   objeto sobre o qual se jura (Graeber, 2005, T em parte); o grupo que responde pelos seus (Greif, R).
8. **Poder não é direito.** Cohen e o marxismo analítico (R) separam o controle efetivo da propriedade reconhecida. Hoje `l.recog` mede o
   primeiro e se chama reconhecimento.
9. **Regra real é regra praticada e esperada.** Guala e Hindriks (R): instituições são regras em equilíbrio. Hodgson e Knudsen (2004, R):
   o hábito sustenta convenções em modelos de agentes. Apoia o pedido de incluir hábitos e pactos.
10. **Posse vira propriedade por acordo entre vizinhos.** Krier (2009, R): a convenção simples nasce da posse; sistemas complexos pedem mais.
    Bowles e Choi (R): o que é fácil de demarcar e defender vira propriedade antes.
11. **Registro pode ajudar ou prejudicar.** Platteau (R): titular a terra muitas vezes aumentou incerteza e conflito, sobretudo para os
    mais fracos. O cartório não pode ser só vantagem.
12. **Dinheiro pode vir das contas de quem recolhe e distribui.** Hudson (R) e Graeber (*Debt*, T): templos e palácios fixaram equivalências
    para administrar; a marca de um emissor forte circula porque quita o que se deve a ele. Não é o único caminho.
13. **O Estado também pode baratear artificialmente o trato anônimo** e com isso enfraquecer redes locais (Carson, T).

### Onde o pedido precisa de um ajuste

- **Entre grupos também há dádiva.** Ela abre a porta e mantém a paz; depois vem o comércio. O esperado é presente **e** troca, com a troca maior.
- **Dentro do grupo nem tudo é barato.** Partilhar entre 6 é fácil; entre 40 aparece quem recebe sem dar. O tamanho encarece repartir, e é aí
  que regimes e tabuletas passam a valer a pena.
- **Obedecer por medo não é reconhecer.** Pode virar reconhecimento com o tempo, mas devagar.

## 3. O mecanismo central: cinco atos

O custo de um trato passa a ser a soma de coisas que alguém **faz**, com tempo, caminhada e comida:

| ato | o que acontece no mundo | o que o encurta naturalmente |
|---|---|---|
| **achar** | andar até quem tem ou quer | morar perto, encontros frequentes |
| **falar** | rodadas de conversa até os dois entenderem | mesma língua, costume já conhecido, poucas cláusulas |
| **conferir** | parar e examinar o que recebeu | bem fácil de medir, medida comum, confiança |
| **acompanhar** | saber se o outro cumpriu | vê-lo no dia a dia, amigos em comum que contam |
| **cobrar** | ir até lá, chamar gente, mediar, brigar ou desistir | conhecidos em comum que envergonham quem falha |

### 3.1 Por que a diferença aparece sozinha

| forma | atos que pesam | com estranho |
|---|---|---|
| troca na hora | falar um pouco, conferir uma vez | um pouco mais cara |
| ajuda mútua | falar, **acompanhar por muito tempo**, cobrar | muito mais cara |
| repartir por um fundo | falar em grupo, **acompanhar muita gente**, decidir | muito mais cara, e cresce com o número de pessoas |
| ajuda sem contas | quase nenhum, enquanto todos se veem | quase impossível: não dá para saber quem abusa |

**Proibição de projeto.** O cálculo do custo não pode multiplicar nada por "mesmo grupo", "mesma cultura" ou "tipo de pacto". Só pode ler o que
torna cada ato mais curto ou mais longo: distância, entendimento da fala, quanto as duas pessoas se viram, conhecidos em comum, o que há
para medir e quantas vezes o outro ainda terá de cumprir.

### 3.2 Módulo `custos.js`

Unidade: **quadros da própria pessoa**, convertidos em valor pela mesma escala que `Oportunidade` já usa (valor da atividade interrompida
dividido pela duração). Chave `cfg.custosReais`; 0 = partida idêntica à atual.

```text
falar      = rodadas × 6 quadros. Cada cláusula ainda não entendida passa numa rodada com chance igual ao entendimento (Lang.intel).
             Cláusula que os dois já praticaram não precisa de explicação. Acabou a paciência → sem acordo, tempo perdido.
conferir   = tempo de exame do bem × quantidade. A pessoa escolhe conferir ou não: compara o tempo com a perda que espera.
acompanhar = Σ das vezes que o outro ainda terá de cumprir × (1 − chance de eu ficar sabendo de graça) × ida e volta para ver.
             chance de saber de graça = parte dos últimos 10 min em que o vi, somada à dos conhecidos em comum que o veem.
             Quem não vai ver segue no escuro: aceita o risco em vez de pagar o tempo.
cobrar     = minha estimativa de falha × a saída mais barata entre falar, chamar conhecidos, mediador, força e desistir.
```

Regras para quem implementar:

- **Estimativa e realidade são coisas separadas.** A pessoa decide pela estimativa; depois os atos acontecem e custam o que custarem.
- **Não contar duas vezes.** A chance de calote já desconta o ganho em `pactRel`; aqui entra só o tempo de acompanhar e cobrar. O tempo de
  conversa substitui a parte de `Oportunidade.threshold` que hoje usa duração fixa. A perda de energia `8*tx` sai: o tempo já custa.
- **Os dois lados pagam os seus próprios atos**, em vez da divisão fixa 58/42.
- **Pacto entre grupos paga os mesmos atos**: alguém vai, fala, volta, conta aos outros e acompanha. Quem faz isso gasta o próprio tempo.

### 3.3 Aprender o custo

Cada pessoa guarda uma lembrança curta do tempo e da perda que teve, por **pessoa**, por **povo do outro** e por **tipo de trato**
(até 48, com esquecimento). A estimativa usa a lembrança mais próxima que tiver; sem nenhuma, usa só o que percebe na hora. Contar aos
outros espalha a lembrança com peso menor. O povo do outro é só etiqueta de lembrança, nunca um fator. Por isso o preconceito pode surgir,
errar e ser desfeito por boas experiências.

Peças já prontas: `a.experience`, `contactHistory`, `familiarity`, `Causal`, `Regras.learn`, `Valor`, `Oportunidade`.

### 3.4 Só o excedente vai para a troca

Nada proíbe trocar o necessário. As últimas porções valem mais porque faltariam: o valor delas cresce com os dias de comida da casa, com a
incerteza da próxima coleta e com o que já está comprometido (semente, rito, pacto, fundo). `Regras.reserve` já calcula parte disso, mas só
aumenta o valor em 20%. Estranho não garante comida amanhã; vizinho que ajuda garante. Essa diferença entra pela lembrança de 3.3.

Em fome, a reserva pode ser vendida por desespero. Deve acontecer e ser visível.

## 4. Instituições que mudam os custos

Regra: cada instituição diz **qual ato encurta** e **qual ato novo cria**. Nenhuma dá "desconto de X%". A atual redução de 60% por tabuleta
(`Escritura.cover`) vira isto: ler o registro no lugar de ir ver e discutir.

| instituição | barateia | encurta | cria |
|---|---|---|---|
| lugar e dia de mercado | troca | achar | ir até lá, guardar a paz |
| parceiro fixo de comércio | troca entre povos | falar, cobrar | visitas e presentes |
| juramento sobre um objeto | acordo entre estranhos | cobrar | rito e custo do objeto; só vale para quem crê |
| grupo que responde pelos seus | troca e crédito entre povos | acompanhar, cobrar | pagar pelo erro de outro; vigiar os seus |
| medida e equivalência comuns | troca, imposto, fundo | conferir, falar | manter e fiscalizar a medida |
| direito reconhecido | troca, aluguel, obra | cobrar, guardar | cumprir deveres de dono |
| cartório | compra, herança, garantia | falar, cobrar | viagem, barro, taxa, risco de fraude |
| pedir em vez de esperar | ajuda sem contas | achar quem precisa | recusar custa a relação |
| refeição comum e rodízio de visitas | ajuda, partilha | acompanhar | tempo de encontro, lugar |
| regime do fundo aceito | redistribuição | falar, decidir | seguir a regra quando ela desagrada |
| tabuleta de contas do fundo | redistribuição grande | acompanhar | escriba, barro, ida à casa |
| dinheiro | troca | achar (coincidência), falar (preço) | depender do emissor |

Uma instituição também pode **encarecer**: Estado que cobra em cada porta, escriba que favorece os seus, taxa alta de cartório.

A inversão pedida fica possível: com direito reconhecido, mercado e dinheiro, trocar pode ficar mais barato que ajudar até dentro do grupo. O
caminho contrário também: refeição comum, regime aceito e tabuleta deixam a partilha chegar a muita gente.

## 5. Reificação: prática, compromisso e expectativa

Um número só por chave, como hoje. Mudam as fontes, e o painel passa a mostrar **de onde veio** cada parte.

| fonte | hoje | proposta |
|---|---|---|
| usar e cumprir | sim | continua a mais forte |
| hábito | não | quem repete a prática esquece mais devagar e sobe um pouco por minuto, conforme a parcela do tempo (`a.habito`) |
| firmar pacto | não | conta uma vez para quem assina e menos para quem vê; nunca mais do que cumprir |
| muitos pactos iguais à volta | não | a pessoa percebe a prática nos vizinhos que vê, não uma média do mapa |
| aceitar a norma de um dono | não | ver seção 6 |
| laços, mãe e filho, ritos | sim | continua |
| quebra | sim | assinar e não cumprir derruba mais do que nunca ter assinado |

**Ida e volta, sem disparar.** O hábito encurta a conversa (cláusula conhecida não se explica) e a conversa curta facilita o hábito. Isso se
alimenta sozinho; por isso o ganho satura, o hábito some quando para de ser praticado e o tempo gasto é real.

Chaves novas: `prop:<tipo>` (coisas desse tipo têm dono), `regime:<critério>` e `regime:<fundo>`, `contas:<casa>`, `unidade:<bem ou marca>`.

- **Regime de fundo.** Sobe quando a partilha seguiu o critério votado e foi vista; cai quando quem guarda desvia. Aceito, dispensa
  nova discussão a cada partilha; quem muda de grupo leva a ideia consigo; e fica mais difícil de trocar, mesmo quando deixou de servir.
- **Sistema de contas.** Sobe quando a conta escrita resolveu uma dúvida; cai com erro ou favorecimento. Vale para fundo sem chefe,
  templo, Estado ou mercador. O que muda é quem controla a conta.

## 6. Propriedade reconhecida

### 6.1 Separar força de direito

`direito.js` junta os quatro reconhecimentos em duas medidas, para terra, casa ou caverna, animal, obra e fundo (não para cada árvore):

- **força**: o que hoje é `l.recog`, gente que recua por medo;
- **direito**: quem age como se a coisa fosse do dono **sem precisar temer**. Guardado por observador, só para quem convive com ela.

| o que aumenta o direito | peso |
|---|---|
| ver o dono usar, cuidar e trabalhar ali por muito tempo | fraco e contínuo |
| marca, cerca, marco | fraco |
| evitar a coisa sem ninguém vigiando | médio |
| pedir licença, pagar a taxa, cumprir a norma dele | médio |
| assinar pacto de reconhecimento ou de acesso | forte, uma vez |
| testemunho, herança ou venda diante de outros | forte, uma vez |
| título lido no cartório por quem confia naquela casa | forte |
| obedecer por medo | muito fraco |

Cai com abandono, contestação, dever não cumprido e título falso descoberto.

**O que o direito muda.** Só força: o dono precisa gastar tempo guardando e, quando sai, perde. Com direito: guarda menos, pode alugar, emprestar,
vender, deixar de herança e dar em garantia. Os outros entram menos **por conta própria**. Alcance limitado: vale para quem reconhece. Dois
povos podem reconhecer donos diferentes para o mesmo lugar, e daí sai conflito.

### 6.2 Normas do dono

Quem reivindica pode propor condições: já existe para terra (`landrule`: taxa, entrada, uso). Estender para casa, animal, poço, ponte, moinho,
depósito e fundo. Cada norma vem com o espelho dela:

| o dono pede | o dono pode oferecer ou dever |
|---|---|
| não entrar | passagem, abrigo no frio ou perigo |
| pagar para usar | conservar o que se usa |
| não colher | deixar as sobras depois da colheita |
| avisar antes | responder ao pedido |
| parte do que se produz | ajuda na fome |

Cada pessoa compara aceitar, ir a outro lugar, desobedecer ou contestar, com os custos da seção 3. **O aceite é um ato contado**: pagar,
pedir licença, cumprir sem vigia ou assinar. Norma que devolve algo tende a ser aceita; a abusiva pode ser obedecida por medo e, nesse caso,
quase não cria direito. O dono aprende e pode afrouxar ou apertar. Se nada é aceito, a reivindicação continua sendo só força.

### 6.3 Cartório, em degraus

Só com escrita (língua 5 e casa de tabuletas), estendendo `registro.js`. Antes dela valem testemunhas e marcos.

1. **Testemunha**: vizinhos que viram o acordo. Morre com eles.
2. **Marco**: pedra ou sinal no limite. Diz que há dono, não quem.
3. **Tabuleta em casa**: qualquer um que escreve faz; a outra parte pode duvidar.
4. **Título na casa de tabuletas**: coisa, limite, dono, normas, testemunhas e data; uma cópia com o dono. Custa barro, viagem, tempo e, se o
   encarregado quiser, taxa.
5. **Movimento**: venda, herança, divisão, garantia de dívida e baixa.
6. **Disputa**: ler o título encurta a discussão para quem confia naquela casa.

O que pode dar errado, e deve poder acontecer: duas casas com títulos opostos; encarregado que registra em favor de aliado; terra de uso
comum registrada como de um só; título velho depois da morte; quem não escreve ou não pode pagar perde um direito que o costume lhe dava.
O título é **prova**, não cria direito sozinho. O controle da casa (grupo, templo, Estado, particular) é o que decide a quem serve.

## 7. Ajuda e partilha: o que falta

- **Pedir.** Hoje quase toda ajuda depende de alguém notar a fome do outro; só existe o pedido de sustento entre pais separados (`sustento.js`). Acrescentar `pedir`:
  quem precisa vai a quem acredita que tem. Recusar a quem se vê todo dia custa a relação; recusar a estranho custa pouco. O próprio custo de
  achar muda de lado. Quem pede demais sem precisar é percebido por quem convive.
- **Sem contas, mas não cego.** No modo de ajuda aberta ninguém soma dívidas. O que se percebe é abuso claro e repetido, por observação.
- **Refeição comum e rodízio de visitas**: um lugar e hora em que todos se veem. Encurta acompanhar para tudo o mais.
- **Lista de quem precisa** (com escrita): tabuleta do fundo, útil quando o grupo é grande demais para todos se conhecerem.
- **Crescimento**: com mais gente, a parte que ninguém vê aumenta sozinha. Daí saem as saídas possíveis: dividir o grupo, regime votado,
  escriba, chefe que reparte ou mais troca. O código não escolhe.

## 8. Contas, crédito e dinheiro

Quatro coisas diferentes, que podem se ligar ou não:

| coisa | pergunta que responde |
|---|---|
| **conta** | quanto cada um pôs e tirou? |
| **crédito** | quem deve a quem, e quando paga? |
| **marca** | quem segura este objeto tem direito a quê? |
| **dinheiro** | o que quase todos aceitam sem conhecer quem emitiu? |

### 8.1 Unidade de conta
Quem administra bens diferentes (fundo, templo, chefe, Estado, mercador) precisa somá-los. Cada casa escolhe a sua referência: o bem que mais
entra e sai. `Registro` já grava equivalências e `ContasRacao.price` já converte. Falta a referência **ter nome, ser usada fora da casa e poder ser
reificada** (`unidade:`): multas, tributo, aluguel e dívidas passam a ser ditos nela. Isso encurta a conversa sobre preço.

### 8.2 Quatro caminhos até o dinheiro
1. **Dominação.** Estado ou senhor cobra tributo na própria marca e paga guardas e escribas com ela. Quem deve tributo precisa da marca e entrega
   bens para obtê-la. A aceitação vem da cobrança.
2. **Fundo comum.** A marca do fundo vale ração. Aceita entre quem confia no fundo e chega perto dele.
3. **Crédito mercantil.** Marca de um mercador conhecido passa de mão em mão, com desconto por distância e fama.
4. **Bem durável** que todos querem. Já existe em parte (`Estratos.views`).

Nenhum é preferido. Em todos, a pessoa aceita a marca pelo que **lembra**: conseguiu passar adiante? quitou algo com ela? Hoje parte dessa
aceitação é constante em `ContasRacao.factor` (por exemplo 1 para o fundo, 0,9 para o grupo). O fator deve partir baixo e subir com o uso.
Pode terminar mal: emissor cai, emite demais ou deixa de receber em tributo, e a marca perde valor.

### 8.3 Crédito ligado ao comércio, sem confundir
- **Continuam separados**: troca na hora sem crédito; empréstimo por ajuda sem compra. Cada um com o seu fluxo na análise.
- **Compra a prazo**: na troca, o que falta pode virar dívida se quem vende acredita que consegue acompanhar e cobrar (seção 3).
- **Mercador que leva mercadoria em confiança** e paga na volta: liga `consignacao.js` à dívida.
- **Dívida contra dívida**: na casa de tabuletas ou no mercado, quem deve e tem a receber compensa. Já existe em ciclo dentro de `registro.js`;
  falta valer entre povos quando o grupo responde pelos seus.
- **Garantia**: animal, ferramenta ou terra com **direito** reconhecido (seção 6), com registro quando houver. Liga com a #166.
- Quem controla crédito, terra e trabalho ao mesmo tempo pode prender o outro na dívida. Medir, não supor.

## 9. Tarefas

Um PR por tarefa. Todas com chave `cfg.*`; com 0, partida idêntica à atual. Módulo novo se registra sozinho (`EntrevalesMods`).

| tarefa | o que é | para | depende de |
|---|---|---|---|
| CT-1 (#645) | custos.js: o custo de um trato vira tempo de cinco atos, estimado e lembrado por cada pessoa | Claude 1 | pode começar já |
| CT-2 (#646) | Conversa em rodadas: combinar leva o tempo de se entender | Claude 3 | CT-1 |
| CT-3 (#647) | Acompanhar e cobrar como atos: ver de graça quem está perto, ir atrás de quem está longe | Claude 2 | CT-1 |
| CT-4 (#648) | Troca, dádiva e pacto entre grupos pagam os mesmos atos, e só o excedente vai para a troca | Claude 3 | CT-1 |
| CT-5 (#649) | Ajuda sem contas: pedir, refeição comum e rodízio de visitas | Claude 2 | CT-3 |
| CT-6 (#650) | Reificação também por hábito e por pactos firmados | Claude 3 | pode começar já |
| CT-7 (#651) | direito.js: separar força de direito e reificar a propriedade reconhecida | Claude 1 | pode começar já |
| CT-8 (#652) | Normas do dono, com deveres, e o aceite contando para o direito | Claude 3 | CT-7 |
| CT-9 (#653) | Cartório em degraus: testemunha, marco, tabuleta, título, transferência e disputa | Codex | CT-7 |
| CT-10 (#654) | Regime do fundo e sistema de contas podem ser reificados | Claude 1 | CT-6 |
| CT-11 (#655) | Segurança entre estranhos: parceiro de comércio, juramento, paz do mercado e grupo que responde pelos seus | Claude 3 | CT-3, CT-4 |
| CT-12 (#656) | Unidade de conta e marca aceita: caminhos até o dinheiro | Codex | CT-10 |
| CT-13 (#657) | Crédito ligado ao comércio, sem virar a mesma coisa | Claude 2 | CT-4, CT-7 |
| CT-14 (#658) | Mostrar no jogo: onde cada forma domina e quanto custa combinar | Codex | CT-4, CT-6, CT-7 |
| CT-15 (#659) | Prova final: 8 mundos ligado × desligado e mundos montados | Claude 4 | CT-2, CT-3, CT-4, CT-9, CT-12, CT-13 |

Começam já, em paralelo: CT-1, CT-6 e CT-7. O texto completo de cada uma, com o que mudar e o aceite, está na Issue.

## 10. Como saber se funcionou

Bateria única, a mesma para todas as tarefas: 8 mundos, 30 min, chaves 0 e 1, pelo mesmo script da seção 1.

| pergunta | sinal esperado | se falhar |
|---|---|---|
| O custo distingue conhecidos de estranhos? | tempo gasto por pacto de ajuda maior entre estranhos em 7 de 8 mundos | ver qual ato não varia |
| A diferença é menor na troca? | razão estranho ÷ conhecido da troca menor que a da ajuda em 7 de 8 | idem |
| É causa ou rótulo? | dar a todos a mesma língua e juntar as casas **reduz** a diferença | há fator escondido por grupo: corrigir |
| Só excedente? | quem troca comida quase nunca fica abaixo da reserva, salvo fome | rever 3.4 |
| Instituição inverte? | mundo montado com direito, mercado e medida: a troca sobe **também dentro** do grupo | dizer qual ato não encurtou |
| Partilha escala? | grupo de 30 com regime e tabuleta reparte com menos tempo por pessoa que sem | idem |
| Direito é diferente de força? | dono com direito guarda menos e perde menos quando sai | rever pesos da seção 6 |
| Dinheiro nasce por mais de um caminho? | cenários separados de tributo, fundo e mercador; nenhum obrigatório | dizer o portão |

Regras da prova: não ajustar números para o sinal aparecer; se não aparecer, apontar o ato que impede. População, energia e contabilidade
(erro até 1e-8) não podem piorar. Os mundos montados dizem se é **possível**; só as partidas naturais dizem se é **frequente**.

## 11. Limites desta leitura

- Kranton, Greif, Landa, Bowles e Choi, Bardhan, Platteau, Hodgson e Knudsen, Krier, Guala e Hindriks, Peterson, Woodburn, Posner, Ensminger, Hudson, Humphrey e
  Hugh-Jones, Wengrow e Cohen foram consultados **só em resumos ou comentários**. As partes sobre os Tiv e o Congo em Graeber (2005) também.
- Knight (1933), na pasta de apoio, é imagem sem texto e não foi lido.
- A origem do dinheiro e da escrita nas contas de templos é uma tese forte, mas discutida. Por isso os quatro caminhos.
- Pesos e tempos deste texto são pontos de partida meus, não medidas da literatura.
- A medição da seção 1 tem 4 mundos de 20 minutos: basta para ver que o custo não distingue ninguém, não para médias finas.

## 12. Fontes novas

- Kranton, *Reciprocal Exchange* (1996): https://ideas.repec.org/a/aea/aecrev/v86y1996i4p830-51.html
- Greif, responsabilidade comunitária: https://chicagounbound.uchicago.edu/cjil/vol5/iss1/10
- Landa, intermediários e identidade: https://chicagounbound.uchicago.edu/jls/vol10/iss2/8/
- Posner, *A Theory of Primitive Society*: https://chicagounbound.uchicago.edu/journal_articles/3372
- Hodgson e Knudsen, hábito em agentes: https://ideas.repec.org/a/eee/jeborg/v54y2004i1p19-47.html
- Guala e Hindriks, *A Unified Social Ontology*: https://air.unimi.it/handle/2434/247125
- Krier, origem da propriedade: https://repository.law.umich.edu/pub_law_archive/691
- Bowles e Choi, propriedade e agricultura: https://pmc.ncbi.nlm.nih.gov/articles/PMC3670368
- Allen, custo de transação como custo de manter direitos: https://papers.ssrn.com/abstract=3854075
- Platteau, registro de terras: https://ideas.repec.org/a/bla/devchg/v27y1996i1p29-86.html
- Kudurru (registro de terra em pedra e argila): https://en.wikipedia.org/wiki/Kudurru
- Graeber, *Fetishism as Social Creativity*: https://theanarchistlibrary.org/library/david-graeber-fetishism-as-social-creativity
- Peterson, *Demand Sharing*: https://openresearch-repository.anu.edu.au/entities/publication/76fcaa3e-5fc7-432f-81a7-587d094458f3
- Humphrey e Hugh-Jones, *Barter, Exchange and Value*: https://ideas.repec.org/b/cup/cbooks/9780521406826.html
- Ensminger, *Making a Market*: https://assets.cambridge.org/97805214/20600/excerpt/9780521420600_excerpt.pdf
- Fiske, modelos de relação: https://iep.utm.edu/r-models/
- Hudson, contas de palácio e dinheiro: https://michael-hudson.com/2018/04/palatial-credit-origins-of-money-and-interest/
- Schmandt-Besserat, das fichas à escrita: https://sites.utexas.edu/dsb/tokens/from-accounting-to-writing/
- Wengrow, selos e origem das mercadorias: https://www.journals.uchicago.edu/doi/10.1086/523676
- Marxismo analítico (panorama): https://plato.stanford.edu/archives/win2023/entries/marxism-analytical/
- Bardhan, contratos interligados: https://ideas.repec.org/a/eee/pubeco/v20y1983i2p167-191.html
