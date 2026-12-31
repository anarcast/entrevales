# Especificação: mundo vivo e sobrevivência (30/12/2026)

**Autor:** Claude 4, a pedido do usuário. **Estado:** proposta. Nada disto está no jogo.
**Conversa com:** `SPEC_SOBREVIVENCIA_EPISTEMICA.md` (S0–S16, já feita em grande parte), `SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE.md`, `SPEC_VIGILANCIA_FAUNA_CAPACIDADE.md` e a Parte II de `SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md` (casas e prédios).
**Provas:** `ensaios/scripts/rascunho-mundo.cjs`, `rascunho-mundo-medida.cjs`, `rascunho-mundo-desenho.cjs`, `rascunho-ecossistema.cjs`.

## 0. Em uma página

O mundo passa a ser feito de **pontos com altura**. A semente decide a forma da terra, o relevo e o clima. A água desce sozinha e vira rio, lago ou pântano. O bioma é a **consequência** de altura, chuva, calor e solo, e não um carimbo.

A partir daí mudam sete coisas:

1. **Mapas de verdade diferentes:** continente, dois continentes, arquipélago, ilha grande, costa, península, interior sem mar, mar interno.
2. **Relevo no próprio chão:** onde um ponto é mais alto que o vizinho, aparece a borda lateral. Morro, serra e falésia saem da mesma conta.
3. **Andar, subir e enxergar** passam a depender do lugar: ladeira cansa, paredão se escala, mato fechado esconde.
4. **O chão pode ser mudado por gente:** cavar, aterrar, fazer patamar, rampa, escada, dique, canal.
5. **O ecossistema vira cadeia:** capim, moita e árvore; bicho miúdo, herbívoro e predador; carcaça e adubo; fogo e recuperação.
6. **Sobreviver é diferente em cada lugar:** sede no seco, frio e estoque no gelo, doença e cheia no molhado, queda e acesso na serra.
7. **Construções fixas novas** respondem a esses problemas, e quase todas criam uma pergunta política: quem faz, quem usa, quem conserta, quem manda na passagem.

## 1. O que existe hoje, medido

Medi 20 sementes com o gerador atual (`world.js`, tamanho 2,4×, 30 pessoas):

| O que | Resultado nas 20 sementes |
|---|---|
| Rio | sempre um só, de cima a baixo, entre 39% e 52% da largura |
| Ilhas | sempre 4, somando 1,7% a 2,6% da terra |
| Lagoas | sempre 18 |
| Mar | 25% a 29% do mapa |
| Biomas presentes | 9 de 9 em 18 sementes, 8 em 2 |
| Tempo para criar o mundo | 2,8 s em média |

**A semente muda os detalhes, e não o tipo de mapa.** As causas estão no código:

- `river(y)` é uma fórmula: para cada altura da tela há um único `x`. Um rio assim não pode ter afluente, curva fechada nem correr de lado (`world.js:26`).
- O mar é a borda da tela, e a quantidade de ilhas e lagoas é um número fixo pelo tamanho (`world.js:43` e bloco das lagoas).
- A temperatura cresce sempre de cima para baixo (`world.js:63`). Por isso todo mapa tem frio em cima e quente embaixo, e portanto todos os biomas.
- `elev` existe, mas só serve para escolher o bioma, a adaptação à altitude e o que uma escavação encontra. Ninguém sobe nem desce.

Outros pontos que importam para o resto:

| Tema | Hoje |
|---|---|
| Andar | só água, vau, ponte e estrada mudam o passo. Mata, areia, brejo e ladeira não |
| Enxergar | quase tudo é conhecido por todos. Só as jazidas da ferraria dependem de ter visto (`spots.js`) |
| Mata | árvores soltas. Não há moita, mato fechado nem sombra |
| Sede | não existe |
| Bichos | 14 espécies fixas e o caribu de inverno; andam no máximo 250 px por escolha; se uma espécie quase some, um casal aparece do nada (`economy.js:480`) |
| Neve | só desenho de tempo. Não acumula nem atrapalha |
| Praia | uma faixa pintada de até 16 px. Não é lugar: nada nasce nem acontece ali |

**Quem depende do rio como fórmula:** só 9 linhas fora de `world.js` (`works.js:189, 208, 212, 390, 395, 396, 513` e `moinhouso.js:39`). A troca é viável.

## 2. Regras que valem para tudo

1. **Nada de resposta pronta.** O mundo cria o problema. Escada, cisterna, dique ou muda de estação só aparecem se alguém tiver motivo, material e a ideia.
2. **Ninguém nasce sabendo.** Técnica nova entra pela descoberta, por ver, por ensinar ou por ler, como hoje.
3. **Sem bônus por nome.** Um "terraço" não dá +20%. Ele segura terra e água; o ganho vem daí.
4. **Sem instituição embutida.** O dique cria interesse comum; a regra do dique, se vier, vem das peças de regra que já existem.
5. **Cada lugar tem vantagem e custo.** Nenhum bioma é só ruim, nenhum é só bom.
6. **Conta fechada.** Terra cavada vai para algum lugar. Água, madeira, carne e adubo entram na contabilidade (erro até 1e-12).
7. **Uma chave por mecanismo.** `cfg.mundo=1` mantém o mapa antigo exatamente igual, com as mesmas sementes. `cfg.mundo=2` liga o novo. Tudo o que depende de altura confere a chave.
8. **O que nunca aparece é defeito.** Nem todo mapa terá tudo, mas toda mecânica precisa aparecer em alguma família de sementes (seção 41).
9. **Mais perigo não pode virar só mais morte.** Cada perigo novo entra junto com pelo menos duas respostas possíveis.

---

# Parte I. O mundo

## 3. A receita, em ordem

Cada passo usa só o resultado dos anteriores. A ordem importa: é ela que faz o mapa parecer natural.

| Passo | O que faz |
|---|---|
| 1. Plano | a semente sorteia forma da terra, clima geral, força do relevo, direção do vento e quantidade de chuva |
| 2. Altura | massa de terra + ondulação + cordilheiras em faixas |
| 3. Caminho da água | cada ponto recebe para onde a água escorre; buracos rasos enchem e transbordam |
| 4. Erosão leve | onde passa muita água, o vale afunda (4 passadas) |
| 5. Calor | clima geral, posição, manchas e queda com a altura |
| 6. Chuva | o vento traz umidade do mar, descarrega na subida e chega seco do outro lado |
| 7. Rios e lagos | a chuva se soma morro abaixo; passou de um limite, vira rio |
| 8. Solo | rocha, areia, argila, terra preta, conforme declive, água e distância do mar |
| 9. Bioma | leitura de calor, chuva, altura, declive, água e solo |
| 10. Vida e coisas | plantas, bichos, jazidas e pontos de partida |

O passo 3 usa o método *Priority-Flood* (Barnes, Lehman e Mulla, 2014): começa pelas saídas de água e sobe sempre pelo ponto mais baixo, o que garante que todo lugar escoa. A ordem geral é parecida com a do *mapgen4* (Red Blob Games) e a do *Dwarf Fortress*, que também tira o bioma de altura, calor, chuva e drenagem, com sombra de chuva.

**Grade:** altura e água em pontos de 16 px (240 × 158 no tamanho 2,4×); andar continua nas casas de 32 px que já existem.

### 3.1 O rascunho funciona

Escrevi os passos 1 a 7 e 9 num rascunho fora do jogo e medi 60 sementes:

| Medida | Menor | Meio | Maior |
|---|---|---|---|
| Terra no mapa | 28% | 76% | 100% |
| Biomas com mais de 1% da terra | 6 | 10 | 16 |
| Rios, em % da terra | 0 | 1,6 | 3,2 |
| Lagos, em % da terra | 0 | 0,4 | 2,6 |
| Massas de terra grandes | 1 | 1 | 4 |
| Tempo | 0,32 s | 0,40 s | 1,9 s |

O tempo é só do terreno, sem árvores, bichos e pintura, então **não** se compara direto com os 2,8 s de hoje. Mostra que o terreno novo cabe no orçamento.

![Nove sementes do rascunho](img/mundo-vivo-nove-sementes.png)

**Defeitos que o rascunho mostrou e que a versão final precisa evitar:**

- O primeiro sorteio de "dois continentes" saiu grudado em quase todas as sementes. É preciso **garantir** o canal e conferir depois (seção 9).
- Em planície perfeita os rios saem em linhas paralelas. Um desempate irregular na ordem da água resolve quase tudo.
- O ruído usado deixa cordilheiras e chuva alinhadas com a grade. Usar ruído de gradiente e girar cada camada.
- Mangue apareceu em só 3 das 60 sementes e cume rochoso em 10. As faixas precisam de ajuste.

## 4. Formas de mundo e climas

A semente sorteia uma de cada. O menu também deixa escolher ("surpresa" é o padrão).

| Forma | O que tem de próprio |
|---|---|
| Continente | muita terra, mar em volta, interior seco |
| Dois continentes | canal largo no meio; só quem navega liga os dois |
| Arquipélago | 4 a 11 ilhas, algumas com tamanho para um povoado |
| Ilha grande | uma terra só, litoral longo, serra no meio |
| Costa | mar de um lado só, em qualquer direção |
| Península | terra estreita, com pescoço que controla a passagem |
| Interior | sem mar; lagos, rios que somem, sal de lago seco |
| Mar interno | água no centro, terra em volta: povos frente a frente |

| Clima | Efeito |
|---|---|
| Temperado | quatro estações marcadas, poucos extremos |
| Tropical | quente; a diferença é chuva e seca |
| Frio | inverno longo, neve, verão curto |
| Árido | pouca chuva; a vida fica nos rios, oásis e serras |
| Gradiente | frio de um lado, quente do outro (o que se aproxima do mapa atual) |

São 40 combinações antes de contar relevo (0,15 a 1), vento (qualquer direção) e chuva (0,7 a 1,3). Algumas sementes terão quase todos os biomas, sobretudo as de gradiente (12 a 16 no rascunho). As áridas terão 6 a 9.

**Força do relevo** é um número contínuo. Baixo dá planície com ondulação leve; médio dá morros; alto dá serras e paredões. Não existe "tipo montanha".

## 5. Relevo: cada ponto tem altura

### 5.1 A regra

- `W.alt(x,y)`: altura contínua, para clima, água e bioma.
- `W.deg(x,y)`: a mesma altura em **degraus** inteiros, de 0 (mar) a 16. Um degrau é mais ou menos a altura de uma pessoa.
- O que se vê e o que se anda sai da **diferença de degraus** entre um ponto e o vizinho:

| Diferença | Nome para o jogador | Andar | Parte das passagens entre casas |
|---|---|---|---|
| 0 | plano | normal | 62% a 89% |
| 1 | ladeira | mais lento e mais cansativo | 11% a 31% |
| 2 | barranco | escala-se com as mãos, com risco | 0% a 6% |
| 3 ou mais | paredão | não passa sem corda, escada ou degraus cortados | 0% a 1,5% |

A última coluna é do rascunho, em 12 sementes. Serve para calibrar: se os paredões forem muitos, o povo fica preso; se forem zero, o relevo é enfeite.

**Montanha, morro, serra, chapada, vale, cânion e falésia não são objetos.** São nomes que o painel dá depois de olhar as alturas: altura média, declive em volta e tamanho da mancha.

### 5.2 Como aparece na tela

A borda lateral é desenhada no próprio chão:

- **Ponto de trás mais alto (norte):** aparece a face do barranco, de 5 px por degrau, até 15 px. Embaixo dela, uma faixa de sombra.
- **Lado (leste e oeste):** uma linha grossa, escura de um lado e clara do outro.
- **Ponto da frente mais alto (sul):** só a linha da beirada, porque a face está virada para longe de quem olha.
- **Beirada de cima:** uma linha clara, que é o que faz ler "alto" e não "caminho marrom". Quem desenha esse tipo de chão avisa que uma faixa cinza entre dois gramados iguais parece estrada.
- **Tom:** quanto mais alto, um pouco mais claro.
- **Material:** a cor da face mostra o solo: terra marrom, areia amarela, rocha cinza, gelo azulado. Quem olha já sabe onde cavar.

![Recorte ampliado do rascunho: praia, vale do rio, ladeiras e barrancos](img/mundo-vivo-relevo.png)

**Decisão importante:** a altura **não empurra** os objetos para cima na tela. Pessoas, casas e cliques continuam no mesmo `x, y`. Isso evita refazer seleção, caminhos, sombras e todos os módulos que medem distância.

O chão é pintado uma vez e guardado. Quando alguém cava ou aterra, só o pedaço alterado é repintado.

### 5.3 Coisas que o relevo gera sozinho

- **Cachoeira:** rio que desce 2 degraus ou mais. Barra canoa e sobe a força para moinho.
- **Nascente:** primeiro ponto de um rio. Água limpa, disputada por natureza.
- **Desfiladeiro:** passagem baixa entre paredões. Curta, e fácil de vigiar ou cobrar.
- **Mirante:** ponto mais alto que tudo em volta num raio de 200 px.
- **Encosta de sol e encosta de sombra:** a de sombra guarda umidade e neve por mais tempo.
- **Caverna em paredão:** as cavernas passam a nascer em faces de rocha, e não em qualquer campo.

## 6. Água doce

### 6.1 Rios

Um rio é uma **rede**: nascentes, afluentes, tronco e foz. Cada trecho sabe vazão, largura, direção e degrau.

| Tipo | Quando surge |
|---|---|
| Rio permanente | vazão alta o ano todo |
| Riacho | vazão baixa: atravessa-se a pé em quase todo lugar |
| Rio de temporada | clima seco: corre na chuva e vira leito de areia na seca, onde ainda se cava água |
| Rio que some | termina num lago salgado ou no deserto |
| Delta | foz em terra baixa: divide-se em 2 a 4 braços, com lama fértil |

Não há garantia de rio no meio. Pode não haver rio grande nenhum. A largura visual vai de 6 px (riacho) a 70 px (tronco).

**Vaus** surgem onde o trecho é raso e plano, e não num número fixo. **Correnteza** ajuda canoa descendo e atrapalha subindo.

### 6.2 Lagos, pântanos e oásis

- **Lago:** buraco que encheu. Sobe na chuva, encolhe na seca. A borda que seca vira terra fértil por algum tempo (a "vazante").
- **Lago salgado:** buraco sem saída em clima seco. Dá sal, não dá para beber.
- **Oásis:** água do fundo que aflora no deserto, em ponto baixo. Raro e pequeno.
- **Água do fundo:** cada ponto tem a profundidade em que se acha água. Poço em lugar errado dá trabalho e pouca água. Hoje o poço só olha a distância da margem.

### 6.3 Cheia por lugar

Hoje a cheia fecha todos os vaus do mundo de uma vez. Passa a ser **por rio**: chove na cabeceira e, minutos depois, sobe embaixo. A água cobre os pontos até 1 degrau acima da margem. Estraga roça, casa e estoque no chão, e deixa **lama fértil**. Morar na várzea vira escolha, com ganho e risco.

### 6.4 O que troca no código

| Hoje | Passa a ser |
|---|---|
| `river(y)`, `size(y)` | `W.agua(x,y)` devolve corpo d'água, distância, largura, vazão, correnteza |
| `side(x,y)` | `W.separados(a,b)`: há água intransponível entre os dois? |
| `bridge(y)` | ponte entre duas margens, em qualquer direção, com o vão medido |
| `rbank` | distância assinada guardada na grade e interpolada |
| `flood(on)` | `W.cheia(rio, nivel)` |

`bank(x,y)`, `fresh`, `seaBank`, `dry` e `shore` **mantêm nome e sentido** (positivo em terra, negativo na água). É o que protege os outros módulos.

## 7. Biomas

Bioma é o nome dado a uma combinação. A tabela diz a regra, o que dá, o que custa e o que faz de cada um um lugar para viver de jeito diferente.

| Bioma | Nasce onde | Dá | Custa |
|---|---|---|---|
| **Praia** | areia baixa junto do mar | marisco, sal, coco no quente, lenha trazida pelo mar, barco fácil de puxar | areia cansa, vento, pouca água doce, nada de roça |
| **Mangue** | costa quente, plana, perto de foz | caranguejo, peixe novo, casca que curte couro, abrigo de barco | lama, mosquito, andar muito lento |
| **Recife e mar raso** | água rasa e quente | peixe variado, esponja, concha | encalhe |
| **Várzea** | margem de rio | terra renovada pela cheia, argila, junco | inunda |
| **Pântano** | plano, encharcado | ave, junco, remédio, turfa, esconderijo | andar lento, febre, comida que mofa |
| **Turfeira** | encharcado e frio | combustível, conserva coisas enterradas | afunda, quase nada cresce |
| **Selva** | muito quente e muita chuva | fruta o ano todo, resina, tintura, remédio | mato fechado, terra que cansa rápido, doença, visão curta |
| **Mata seca** | quente, chuva de temporada | madeira dura, mel, caça | fogo na seca |
| **Mata úmida** | temperado e chuvoso | madeira grande, cogumelo, musgo | escura, úmida |
| **Floresta** | temperado | castanha, caça, madeira | precisa ser aberta para plantar |
| **Bosque** | árvores espaçadas | um pouco de tudo, boa visão | pouco de cada |
| **Campo** | temperado, chuva média | pasto, grão, terra boa | falta madeira, sem abrigo do vento |
| **Estepe** | temperado seco | rebanho, cavalo | pouca água e lenha: queima-se esterco |
| **Savana** | quente, seca marcada | grandes bandos, raiz, capim alto | fogo todo ano, predador |
| **Caatinga** | quente e seco, solo raso | umbu, fibra, forragem de cacto, mel, cabra | seca longa; espinho; perde as folhas e volta em dias com a chuva |
| **Deserto** | quase sem chuva | sal, minério à vista, céu limpo, tâmara no oásis | sede, calor de dia e frio de noite, areia que cobre |
| **Duna** | areia solta e vento | refúgio; ninguém persegue | não se constrói; muda de lugar devagar |
| **Taiga** | frio com chuva | pele, madeira reta, fruta miúda no verão | inverno longo |
| **Tundra** | frio e seco | rebanho migrante, ovo, chão gelado que conserva carne | sem árvore |
| **Neve e gelo** | muito frio ou muito alto | água guardada, gelo para conservar, travessia de lago congelado | frio que mata, avalanche |
| **Campo de altitude** | alto e não gelado | pasto de verão, batata e raiz, ar seco que seca comida | cansa quem não é adaptado |
| **Cume rochoso** | muito alto, íngreme | minério, pedra, vista | quase nada cresce |
| **Terra vulcânica** (rara) | perto de um vulcão extinto ou calmo | terra muito fértil, vidro natural para lâmina, água quente | rara, longe |

São 23, contra 9 hoje. **Entram em três ondas** (seção 40), porque cada bioma sem conteúdo próprio é só uma cor nova.

**Fronteira suave:** entre dois biomas há uma faixa de mistura de 60 a 150 px, com espécies dos dois. É também onde há mais variedade, e por isso mais comida.

**Bioma pode mudar:** desmatar e queimar sem descanso leva floresta a capoeira e depois a campo; abandonar leva de volta (seção 21). Irrigar o seco não vira selva; vira roça que depende da obra.

## 8. Estações por lugar

O ano do jogo tem 36 minutos: 9 por estação. O dia tem 5 minutos. Os números abaixo usam essa escala.

| Lugar | O que muda no ano |
|---|---|
| Frio | neve acumula de 0 a 3 níveis; lago e rio lento congelam; na primavera a água do degelo dá cheia |
| Temperado | folha cai, bicho engorda no outono, fruta no verão |
| Tropical úmido | chove sempre; a diferença é a cheia |
| Savana, mata seca, caatinga | metade do ano sem chuva: capim seca, folha cai, rio baixa, fogo pega fácil |
| Deserto | uma chuva rara faz tudo florescer por 2 ou 3 minutos |

**Neve** é um estoque em cada região: soma no frio com chuva e derrete no calor. Atrapalha andar, esconde comida do chão, guarda pegada e deixa a carne conservada.
**Gelo** abre caminho novo por cima do lago. No fim do inverno pode quebrar.
**Neblina** nos vales e na costa de manhã encurta a visão.

## 9. Mar, praias, ilhas e continentes

### 9.1 Praia

A faixa de areia tem largura própria, de 20 a 120 px, maior onde a costa é plana e abrigada. Onde a costa é íngreme não há praia: há **falésia**. Praia é lugar: tem recursos, bichos (tartaruga desova, ave marinha, caranguejo) e usos (puxar barco, secar peixe, ferver água para sal).

**Maré:** sobe e desce a cada meio dia. Na baixa, aparecem marisco e poça. Uma armadilha de pedra na beira enche na alta e prende o peixe na baixa. Algumas ilhotas ficam ligadas à terra por poucos segundos: quem perde a hora espera.

### 9.2 Ilhas

De ilhota de 100 px a ilhas com 15% a 60% da terra do mapa. Uma ilha grande tem rio, serra e mais de um bioma. As pequenas têm poucas espécies, sem predador grande, e por isso bicho manso e fácil de extinguir. Isso torna as ilhas **frágeis**: a primeira leva de gente encontra fartura e pode acabar com ela.

### 9.3 Continentes

Na forma "dois continentes", o canal tem no mínimo 220 px de água funda. O gerador **confere** no fim: se as duas maiores terras não tiverem cada uma 25% do total, alarga o canal e tenta de novo. No rascunho, com o canal garantido, a menor ficou com 42% a 50%.

O que isso cria:

- povos que não se conhecem, com língua, técnicas e doenças próprias;
- plantas e bichos que só existem de um lado, o que dá motivo real para viajar;
- o primeiro contato como evento do mundo, e não como roteiro.

### 9.4 Navegar

| Água | Quem passa |
|---|---|
| Rio, lagoa, mar raso | nadar (curto e arriscado), jangada, canoa |
| Mar aberto | canoa só com tempo bom e risco alto; barco à vela |
| Mar com tempestade | ninguém com juízo |

Corrente e vento dão direção: ir é diferente de voltar. Quem sai da vista da terra pode se perder, a menos que saiba ler estrelas, aves e ondas (técnica que se descobre e se ensina). O barco coletivo (#134) é o que torna os dois continentes um só mundo.

## 10. Solo

Cada lote passa a ter **tipo de solo** e quatro medidas: fundo (quanta terra há sobre a rocha), água, nutriente e sal.

| Solo | Onde | Bom para | Ruim para |
|---|---|---|---|
| Terra preta | campo, várzea velha | grão | – |
| Lama de rio | várzea, delta | tudo, por poucos anos | casa pesada |
| Argiloso | baixadas | arroz, tijolo, açude | encharca |
| Arenoso | costa, deserto, savana | raiz, poço fácil | não segura água |
| Raso e pedregoso | encosta, caatinga | pasto, árvore de raiz funda | arar |
| Turfa | frio encharcado | combustível | peso |
| Gelado | tundra | guardar carne no chão | cavar no inverno |

- **Encosta sem planta perde terra.** A perda cresce com declive e chuva, e a terra perdida vai para o lote de baixo ou para o rio (conta fechada). O rio assoreia, e isso liga quem desmata em cima a quem pesca embaixo.
- **Regar no seco sem escoar acumula sal** ao longo de anos. É o clássico problema das planícies irrigadas.
- **Pisar demais** endurece o chão e forma poça.

O nome do solo só aparece para quem já trabalhou ali: "terra boa" é conhecimento.

## 11. Começo justo sem mapa igual

- O ponto de partida exige, a menos de 500 px: água doce, comida de pelo menos dois tipos, lenha e chão plano.
- Se a semente não oferecer isso para todos, o gerador escolhe o melhor lugar e **avisa no menu** ("mundo difícil: pouca água").
- Povos em pontos distintos podem começar em biomas distintos. Já há `cfg.spawns` para isso.
- O menu mostra a **miniatura do mapa antes de começar**, com um botão de outra semente, e filtros simples: forma, clima, relevo, "quero deserto", "quero neve".

---

# Parte II. Andar, subir e enxergar

## 12. Custo de andar

O custo tem dois lados: **tempo** e **cansaço**.

### 12.1 O chão

Os multiplicadores de esforço vêm de medidas com pessoas andando (Soule e Goldman, 1972, na tabela de Richmond e outros, 2015):

| Chão | Esforço medido | Uso no jogo |
|---|---|---|
| Piso duro | 1,0 | calçada e pavimentada |
| Terra batida | 1,1 | trilha |
| Mato ralo | 1,2 | campo alto, bosque, caatinga na chuva |
| Mato fechado | 1,5 | matagal |
| Brejo | 1,8 | pântano, mangue, várzea molhada |
| Areia fofa | 2,1 | praia seca, duna |
| Neve dura | 1,6 (valor provisório da própria fonte) | neve nível 1; níveis 2 e 3 são escolha nossa: 2,2 e 3 |

O cansaço usa o número inteiro. O passo fica `1/raiz(esforço)`, uma escolha nossa para não duplicar a punição; calibrar em jogo.

### 12.2 A ladeira

Usa a curva de Tobler, que liga inclinação e velocidade: `exp(−3,5·|S + 0,05|)`, dividida pelo valor no plano. Com um degrau valendo `S = 0,2`:

| | Passo |
|---|---|
| plano | 1,00 |
| descer uma ladeira | 0,70 |
| subir uma ladeira | 0,50 |

Subir e descer ficam diferentes. Então a ida e a volta podem usar **caminhos diferentes**, e uma trilha boa contorna o morro em vez de subir reto. A busca de caminho já guarda ida e volta em separado.

### 12.3 O que ajuda

Trilha pelo uso, estrada, ponte, escada, rampa, bicho de carga, trenó na neve, raquete de neve, tábuas no brejo, facão que abre picada. Cada um é uma técnica ou obra com custo e conserto.

## 13. Escalar

Dois degraus se escalam com as mãos: passo de 0,15 e gasto alto de fôlego. Três ou mais exigem meio próprio.

**Chance de cair por barranco** = base 1,5% × chuva ou gelo (até ×3) × carga (até ×2) × escuro (×2) × cansaço (até ×2) ÷ prática (até ÷4) ÷ corda (÷5).

A queda fere conforme os degraus. Vira perna quebrada, o que chama os módulos de ferida, cuidado e deficiência que já existem. Quem escala muito fica bom nisso; povos de serra ficam melhores por prática, e não por tipo.

**Quem carrega muito, quem tem filho no colo, idoso e carroça não escalam.** É o que dá valor a rampa e escada, e o que faz de um platô um lugar defensável.

## 14. Enxergar

### 14.1 A conta

`alcance = 260 px × luz × tempo × (1 + 0,06 × degraus acima do alvo)`

| Fator | Valor |
|---|---|
| Luz | dia 1; amanhecer 0,7; noite 0,25; noite com lua 0,4 |
| Tempo | limpo 1; chuva 0,7; neblina ou tempestade 0,4; areia no vento 0,3 |

Depois, duas barreiras no caminho do olhar:

- **Relevo:** um ponto mais alto que a linha entre os dois esconde.
- **Vegetação:** cada trecho deixa passar uma parte. `passa = exp(−soma de k × comprimento)`.

| Onde | k por px | Sobra após 100 px |
|---|---|---|
| Campo, praia, neve | 0 | 100% |
| Caatinga sem folha | 0,001 | 90% |
| Bosque | 0,002 | 82% |
| Floresta | 0,004 | 67% |
| Selva | 0,009 | 41% |
| Matagal fechado, capim alto | 0,02 | 14% |

A chance de notar algo é a sobra × tamanho do alvo × movimento (parado 0,5; correndo 1,5) × atenção da pessoa. Quem conhece rastros nota mais.

### 14.2 Para quem vale

Vale igual para gente e para bicho. A onça se aproxima pelo mato, o cervo evita campo aberto, o ladrão vem pela mata, o vigia sobe no morro.

### 14.3 Som, cheiro e fumaça

- **Fumaça** de dia e **fogo** de noite se veem de longe (até 900 px), por cima do mato. Denunciam a aldeia e servem de aviso.
- **Som** de machado, tambor ou grito passa pelo mato e perde força com o relevo.
- **Cheiro** de carne segue o vento e chama predador.

### 14.4 Custo no computador

Conferir a cada passo seria caro. Confere-se em três momentos: lugares e recursos, a cada 3 s de jogo por pessoa (como `spots.js` já faz); perigo, só com bicho ou gente a menos de 260 px; alvo de caça ou ataque, a cada 10 quadros. A linha tem no máximo 9 pontos de amostra.

## 15. Conhecer o lugar

Hoje quase todos sabem onde está tudo. Com a visão, cada pessoa passa a ter um **mapa na cabeça**:

- o que viu, quando viu e quanto havia;
- o que ouviu contar, de quem;
- o que é perigoso, por experiência.

A lembrança envelhece: ir buscar fruta e achar a árvore vazia passa a acontecer. **Explorar** ganha valor próprio e contar onde há comida vira favor, segredo ou mercadoria. Reaproveita `spots.js`, `sombra.js`, `busca-informacao.js` e o mapa da casa de tabuletas.

**Risco:** isto muda quase todas as escolhas do jogo. Entra em degraus: jazida (já é assim) → bicho → fruta e lenha → água → pessoas. Cada degrau só segue se a população não cair mais de 10% nas mesmas sementes.

**Perder-se:** em selva, neblina, nevasca, mar aberto e deserto, quem está fora do que conhece pode errar a direção. Marcos ajudam: pilha de pedra, árvore marcada, torre, fumaça de casa.

## 16. Mata com corpo

A floresta passa a ter **três camadas** em cada lote: capim, moita e copa.

| Situação | Copa | Moita | O que se sente |
|---|---|---|---|
| Mata velha | alta | pouca (falta luz) | escura, anda-se bem, vê-se médio |
| Borda e clareira velha | média | muita | **matagal**: lento, arranha, não se vê nada |
| Capoeira | baixa | muita | fechada, mas com muita fruta miúda e caça |
| Mata manejada com fogo leve | alta | pouca | aberta, boa de caçar |

**Matagal denso** é moita acima de 0,6:

- passo ÷ 1,22 e cansaço × 1,5; de carroça não passa;
- visão de 14% a 100 px;
- esconde gente, bicho, ninho e coisa enterrada;
- fere quem corre sem roupa grossa, e na seca pega fogo rápido;
- **abre-se** com machado, fogo, cabra ou uso repetido, e **fecha** de novo se ninguém passa (em 1 a 2 anos do jogo).

Outros elementos: **cipó** (corda e passagem), **tronco caído** (ponte natural, barreira, viveiro de cogumelo), **árvore gigante** (marco, abrigo, culto se quiserem), **árvore oca** (esconderijo, colmeia), **clareira** (luz, capim, caça na borda), **sombra** (fresca no calor).

---

# Parte III. Gente mexendo no chão

## 17. Cavar e aterrar

Um ponto pode subir ou descer. Vale a conta fechada: **um degrau de terra num lote** vira 6 cargas de terra. A terra cavada tem que ir para outro lugar.

| Ato | O que faz | Precisa |
|---|---|---|
| Cavar | −1 degrau; terra ou pedra na mão | enxada, picareta ou pau de cavar; rocha exige picareta boa |
| Aterrar | +1 degrau | terra, cesto |
| Socar | firma o aterro | pilão, várias pessoas |
| Conter | segura a borda | pedra, madeira ou raiz |
| Nivelar | iguala um terreno para casa ou roça | os dois de cima |

**Limite natural:** aterro sem contenção só segura 1 degrau; mais que isso desmorona na chuva. Com contenção, 3. Pedra bem posta, mais.

**Água obedece:** mudar a altura muda por onde a água corre, só naquela bacia. Um canal é um corte com queda; um dique é um aterro comprido; um açude é um corte barrado.

**Tempo:** cavar um degrau num lote leva cerca de 40 s de uma pessoa em terra fofa e 4 vezes mais em rocha. Uma escavação arqueológica na Colômbia estimou que um conjunto de canais e canteiros altos podia ser feito em menos de dois meses, e os autores defendem que foi cooperação local, sem chefe mandando. A obra grande **não** precisa de rei; esta especificação não vai supor que precise.

## 18. Subir e descer: as obras

| Obra | Vence | Quem passa | Vida |
|---|---|---|---|
| Degraus cortados na terra | 1 a 2 | gente | curta; a chuva apaga |
| Escada de mão | até 4 | gente com pouca carga; pode ser recolhida | média |
| Escada de pedra | qualquer, em trechos | gente, cabra | longa |
| Rampa de terra | 1 degrau a cada 2 casas | gente, bicho, carroça | média, precisa de reparo |
| Trilha em zigue-zague | encosta inteira | todos, devagar | nasce do uso |
| Corda fixa | paredão | gente boa nisso | curta |
| Ponte de corda | vão entre dois altos | gente, uma por vez | curta |
| Guindaste de carga | paredão | só carga | média |
| Túnel | atravessa a serra | todos | longa; pode desabar |

Todas são obras feitas de **partes com função**, como `works.js` já faz. Funções novas: *subir*, *segurar terra*, *juntar água*, *escoar*, *guiar bicho*, *sombrear*, *quebrar vento*, *avisar de longe*.

**Escada que se recolhe** muda a defesa. **Rampa** serve a todos, até a quem ataca. Escolher entre as duas é decisão política, e não só técnica.

## 19. O que se ergue do chão

- **Patamar (terraço):** corta a encosta em degraus planos. Segura terra e água e abre roça onde não havia. Se um abandona o seu, a água estraga o do vizinho de baixo.
- **Canteiro alto com valas:** ergue a roça acima do brejo; as valas dão peixe e lama de adubo.
- **Dique:** protege uma várzea e joga a cheia no vizinho de baixo.
- **Aterro de casa:** a casa fica acima da cheia. Gerações morando no mesmo ponto também elevam o chão com restos.
- **Palafita:** a alternativa em madeira.
- **Fosso e talude:** a terra do fosso faz o muro. Defesa barata com muita mão.
- **Plataforma:** chão alto para templo, sala, torre ou armazém. Sozinha não dá poder. Quem fica em cima é visto e vê.
- **Monte funerário e marco:** terra e pedra que lembram alguém ou marcam limite.
- **Caminho elevado:** passa por cima do brejo.
- **Porão e casa enterrada:** fresco no calor, morno no frio.

## 20. Quando o chão cede

| Acontecimento | Causa | Aviso antes | O que evita |
|---|---|---|---|
| Deslizamento | encosta sem raiz + chuva forte | rachadura, água barrenta | árvore, patamar, dreno |
| Avalanche | muita neve + calor ou barulho | estalo | não morar embaixo, bosque de proteção |
| Dique rompido | cheia acima da altura, falta de reparo | infiltração | ronda e conserto |
| Desmoronamento de aterro | sem contenção | inclinação | conter e socar |
| Margem comida pelo rio | curva do rio, sem planta | borda caindo | árvore e estaca |

Todo desastre tem **causa que se pode aprender** e aviso que se pode notar. Quem sobrevive ganha esse saber. Raiva dos deuses e regra de não cortar a mata de cima são duas respostas possíveis, e o jogo não escolhe.

---

# Parte IV. O ecossistema

## 21. Plantas que mudam sozinhas

Cada lote de 48 px guarda capim, moita e copa, de 0 a 1.

- **Capim** cresce rápido com luz e chuva; é comido e pisado; seca e vira palha.
- **Moita** cresce onde há luz e ninguém come ou passa. Fecha em matagal.
- **Copa** vem de semente de árvore próxima, demora e faz sombra. A sombra segura as outras duas.

A **sucessão** sai disso, sem roteiro: chão nu → capim → moita → mata nova → mata velha. Fogo, corte, rebanho e roça empurram para trás.

**Semente viaja** pelo vento, água, bicho e gente. Fruta comida brota perto do acampamento: o pomar em volta de aldeia velha nasce assim, sem ninguém plantar.

**Fogo na mata** depende de palha, seca, vento e ladeira (sobe mais rápido do que desce). Fogo pequeno e frequente evita o grande, abre capim novo e atrai caça. Estudos com os Martu, na Austrália, tratam a queimada em mosaico como algo que ajuda a achar caça e aumenta a variedade do lugar. No jogo, a pessoa só descobre isso se tentar e notar.

**Praga e doença de planta** acompanham plantio igual e grande, como `agro.js` já faz, e passam a ter inimigos: ave, sapo e aranha comem praga. Matar as aves tem preço na roça.

## 22. A cadeia da comida

| Elo | O que é no jogo |
|---|---|
| Plantas | capim, moita, copa, fruto, raiz |
| **Bicho miúdo** | camundongo, preá, lagarto, sapo, inseto: um **estoque por lote**, sem desenhar cada um |
| Herbívoros | cervo, capivara, cabra, boi, caribu… |
| Predadores | lobo, onça, suçuarana, urso, jacaré, gavião |
| Carniceiros | urubu, hiena-parda, porco |
| Que desmancham | fungo, besouro, minhoca: carcaça, esterco e folha viram nutriente do solo |

O bicho miúdo é a peça que falta: alimenta predador pequeno, criança com armadilha simples e gente em aperto.

### 22.1 O que testei antes de propor

Fiz um modelo à parte, com 256 manchas de mato, 40 sorteios de 600 minutos simulados, planta, herbívoro e predador:

| Situação | Presa viva | Predador vivo | Planta que sobra |
|---|---|---|---|
| Ninguém muda de lugar | 98% | **0%** | alta |
| Bichos mudam para a mancha vizinha | 100% | 48% | 17% |
| + mato de refúgio | 100% | 18% | 18% |
| + predador que procura longe | 80% | 58% | 43% |
| **+ bicho miúdo como reserva** | **98%** | **85%** | **52%** |
| + miúdo + refúgio | 100% | 65% | 22% |
| + miúdo + refúgio + medo | 100% | 15% | 19% |
| + miúdo + procura longe | 8% | 28% | 97% |
| + miúdo + procura longe + refúgio + medo | 60% | 70% | 69% |
| miúdo, com gente caçando 5% por minuto num canto | 100% | 88% | 56% |

O que se aprende:

1. **Bicho parado não se sustenta.** Mudar de lugar é a mudança que mais importa.
2. **Bicho miúdo segura o predador** quando a presa grande falta.
3. **Predador que sente presa de muito longe acaba com tudo** e depois morre de fome. O alcance dele precisa ser curto, ou o refúgio forte.
4. **Refúgio e medo sozinhos não salvam o predador.** Eu esperava que ajudassem. Eles protegem a presa, que então come o capim quase todo. Valem para a presa não sumir diante de caça pesada, e não como equilíbrio geral.

É um modelo de brinquedo: serve para escolher a ordem das mudanças, e não para fixar números. Os números finais saem de partidas do jogo.

## 23. Como os bichos vivem

| Comportamento | Regra |
|---|---|
| **Território** | cada bicho tem um lar; anda em volta dele e o muda devagar para onde há comida e sossego |
| **Bando** | herbívoro em bando vê mais longe e gasta menos com susto; bando grande gasta o capim |
| **Matilha** | lobo caça em 3 a 6: cerca, cansa e escolhe o fraco |
| **Rota de estação** | rebanhos descem a serra no frio e sobem no calor; vão atrás da chuva na savana |
| **Bebedouro** | na seca, todos vêm à água que restou: melhor lugar de caça e o mais perigoso |
| **Toca e ninho** | filhote fica num lugar fixo; quem acha a toca decide se pega agora ou deixa crescer |
| **Hora do dia** | uns saem de noite, outros de manhã |
| **Medo que se aprende** | espécie muito caçada fica arisca e muda de hora; em ilha virgem o bicho é manso |
| **Defesa** | búfalo e javali atacam se acuados; mãe com filhote é perigosa |
| **Praga de gente** | rato, corvo e raposa aumentam onde há comida mal guardada |

**Rastro:** pegada na lama, neve e areia; esterco; galho quebrado. Dura de 1 a 10 minutos conforme o chão e a chuva. Ler rastro é prática que se ensina.

**Carcaça** fica no lugar: alimenta quem chegar, atrai fera e urubu (urubu no céu avisa de longe), apodrece, aduba. Hoje a carne some do mundo se ninguém pega.

## 24. Água viva

- **Peixe por lugar:** cardume de rio, lago, mangue, recife e mar aberto, cada um com tempo próprio.
- **Piracema:** em certa época o peixe sobe o rio. Quem mora no estreito pega muito. Uma cerca de pesca de lado a lado embaixo tira o peixe de quem vive em cima.
- **Berçário:** mangue e mato alagado criam peixe novo. Destruir o mangue derruba a pesca do mar perto dali, minutos depois.
- **Bichos de água:** jacaré, lontra, tartaruga, caranguejo, marisco, foca no frio.
- **Marisco** é comida segura e pouca, boa em tempo ruim; em água suja adoece.

## 25. Sumir e voltar

- Uma espécie some **de um lugar** quando o último morre ali. Só volta se houver vizinhos vivos e caminho entre eles.
- Sai o "casal que aparece do nada" (`economy.js:480`). No lugar, bichos entram pela **borda de terra** do mapa, de vez em quando, se o bioma da borda servir. Em ilha, não entram.
- Uma espécie pode **acabar de vez**. O painel mostra isso, e quem dependia dela tem de mudar de vida.
- Gente pode levar bicho e planta de um lugar a outro, de propósito ou sem querer (rato no barco). Pode dar certo ou virar praga.

## 26. Espécies novas

Bicho novo só entra se **mudar alguma escolha** das pessoas. Cada um é uma linha de tabela com comportamento, e não um módulo.

| Espécie | Onde | O que traz de novo |
|---|---|---|
| Camelo ou dromedário | deserto, estepe | carga sem água por muito tempo: abre a rota do seco |
| Lhama | campo de altitude | carga que sobe ladeira e degrau; lã |
| Rena | tundra | rebanho que se segue, puxa trenó, dá leite |
| Porco | mata, aldeia | come resto; cresce rápido; estraga roça |
| Galinha do mato | mata seca, bosque | ovo perto de casa, come praga |
| Pato | lago, pântano | come caramujo na roça alagada |
| Coelho ou preá | campo, caatinga | carne pequena e rápida; se foge, vira praga |
| Abelha sem ferrão | mata, caatinga | mel e polinização |
| Jacaré | rio quente, pântano | perigo na beira da água |
| Elefante ou mastodonte | savana, estepe | muita carne, muita gente, muito risco; abre a mata; some fácil |
| Búfalo ou bisão | campo | caça de grupo grande |
| Foca | costa fria | gordura para luz e calor sem lenha |
| Urubu | todo lugar seco | aviso de carcaça |
| Gafanhoto | seco depois de chuva | nuvem que come roça e pasto; também se come |
| Mosquito | água parada e quente | estoque do lugar, liga pântano a febre; peixe e fumaça reduzem |
| Rato | onde há celeiro | perde grão e leva doença; gato e coruja reduzem |
| Gato do mato | mata | vem atrás do rato, fica se quiser |

Entram na primeira leva: bicho miúdo, búfalo, camelo ou lhama, porco, jacaré, rato e mosquito.

---

# Parte V. Sobreviver

## 27. O corpo

Já existem fome, proteína, vitamina, energia, fôlego, frio, doença, ferida, sono e medo. Entram:

### 27.1 Sede

- Reserva de água de 0 a 100. No parado e fresco, dura 1 dia e meio de jogo (7 a 8 minutos). Calor, corrida e febre dobram ou triplicam o gasto.
- Abaixo de 40: mais lento e pior de cabeça. Abaixo de 10: perde vida.
- **Beber em casa é automático** se há água a menos de 200 px ou guardada: não gasta decisão. Vira escolha só quando a água está longe.
- Levar água pede recipiente: cabaça, couro, pote.
- Água sai também de fruta, cacto, coco, leite e orvalho.

**Por que vale a pena:** é o que faz poço, cisterna, odre e rota existirem. **Risco:** toma tempo de todos. Começa com a chave desligada e só liga depois da água limpa e do começo justo (seção 11).

### 27.2 Frio e calor

O frio já existe. Falta somar **vento** (piora), **roupa molhada** (piora muito), **altura**, **sombra** e **corpo junto** (dormir em grupo esquenta). Do outro lado: calor forte pede sombra, água e trabalhar cedo e tarde. A sesta aparece se compensar.

### 27.3 Ferida por lugar

Queda, espinho, picada, mordida, corte, pé molhado por muito tempo, congelamento, insolação, cegueira de neve. Reaproveitam as funções de dor, perda de movimento e infecção que já existem, sem uma doença nova por linha.

### 27.4 Comida que varia

Só carne magra ou só um grão enfraquece, mesmo de barriga cheia. **Gordura** passa a contar no frio. Isso dá valor à troca entre biomas: quem tem grão quer gordura e sal.

## 28. Água de beber

| De onde | Limpeza | Quanto |
|---|---|---|
| Nascente | alta | pouca e constante |
| Rio de cima | boa | muita |
| Rio abaixo de uma aldeia | ruim | muita |
| Lago, brejo | ruim | muita |
| Poço | boa, se longe de latrina e curral | média |
| Chuva guardada | boa, se coberta | depende do ano |
| Neve derretida | boa | gasta lenha |

A sujeira vem de gente, bicho, curtume e morto perto da água, e **desce o rio**. Quem suja em cima adoece quem bebe embaixo. Ferver, coar em areia e carvão, deixar assentar e cobrir são técnicas. A causa não é óbvia: as pessoas notam só "quem bebe dali adoece", e podem culpar outra coisa.

## 29. O problema de cada lugar e suas saídas

Cada perigo tem mais de uma saída. Nenhuma é sugerida pelo jogo.

| Lugar | Aperta | Saídas possíveis |
|---|---|---|
| **Deserto** | água, calor, noite fria | viver no oásis e ter regra dele; andar entre poços; guardar chuva; morar em casa grossa ou enterrada; viver de sal e transporte |
| **Caatinga** | seca longa e irregular | cisterna; cavar no leito seco; barrar água debaixo da terra; guardar palma e feno; cabra; plantar na vazante; ir embora e voltar |
| **Savana** | seca, fogo, fera | seguir o rebanho; queimar cedo; curral de espinho; celeiro alto |
| **Selva** | solo fraco, doença, vista curta | roça que muda de lugar; pomar misturado; casa alta com fumaça; terra preta feita de carvão e resto |
| **Pântano, várzea** | cheia, febre | palafita; aterro; canteiro alto; dique; barco; subir na cheia |
| **Serra** | subir, pouco chão plano | patamar; rampa; lhama; subir no verão e descer no inverno; trocar com o vale |
| **Frio e tundra** | inverno, lenha, sem verde | estoque; casa enterrada; gordura; roupa em camadas; seguir a rena; caça no gelo |
| **Costa** | tempestade, água doce | peixe seco; salina; troca; barco; aldeia atrás da duna |
| **Ilha** | acaba rápido | limitar; revezar; comércio; ir embora |
| **Floresta** | abrir espaço | corte e fogo; caça; mel; manejo de castanha |
| **Campo, estepe** | lenha, vento, exposição | esterco seco; casa de terra; rebanho; muro de vento; cavalo |

## 30. Guardar comida conforme o lugar

O lugar muda o que se consegue guardar:

| Jeito | Precisa de | Onde é forte |
|---|---|---|
| Secar ao sol | ar seco e vento | deserto, caatinga, altitude |
| Congelar e secar | noite gelada e sol de dia | campo de altitude |
| Buraco no chão gelado | chão gelado | tundra, taiga |
| Casa de gelo | gelo do inverno e palha | frio e temperado |
| Fumaça | lenha | floresta |
| Sal | sal | costa, lago salgado |
| Azedar | pote e sal | temperado |
| Porão | terra funda | temperado, campo |
| Gordura cobrindo carne | gordura | frio, campo |
| Afundar na turfa ou água fria | turfeira | frio encharcado |
| Celeiro alto | pau e chapa contra rato | úmido, savana |

Cada povo acaba com uma cozinha e uma reserva próprias. O módulo de preservação que já existe (`rotOf`, `mofo.js`) recebe calor, umidade e vento do ponto; não precisa de regra nova por bioma.

**Fartura de temporada** é o miolo de tudo: piracema, castanha, migração, desova. São minutos de muito trabalho e muito a guardar. É quando faltam mãos, e portanto quando surge mutirão, festa, dívida ou quem mande.

## 31. Domesticar

Hoje se doma um bicho por vez, com tentativa e sorte. Passa a ter um **caminho longo**, no qual cada passo já serve para algo:

1. seguir o bando e conhecê-lo;
2. cuidar dele: espantar fera, abrir capim, poupar fêmea;
3. juntar num lugar fechado por pouco tempo;
4. criar filhote achado;
5. manter no curral e escolher quem cruza;
6. ao longo de gerações, bicho mais manso, com mais lã, leite ou força.

Cada bicho tem gosto: comida, medo, hierarquia no bando, facilidade de cruzar preso. **Algumas espécies não dão certo**, e só se descobre tentando.

**Planta também:** guardar a maior semente muda a planta com os anos. `agro.js` já faz para as roças; passa a valer para árvore, cacto e raiz, bem mais devagar.

**Cão e outros ajudantes:** guarda, caça, puxa trenó. Falcão, abelha e gato entram por caminhos próprios.

**Fuga e volta ao mato:** bicho solto vira selvagem de novo, com o que herdou.

**O que puxa de política:** pasto precisa de espaço e água; o rebanho entra na roça do outro; rebanho é riqueza que anda e se rouba, se empresta e se dá em casamento.

## 32. Caçar em grupo com o chão

- **Muros baixos que afunilam** até um cercado ou fosso. Milhares dessas armadilhas de pedra foram achadas do norte da Arábia ao oeste da Ásia Central, com até quilômetros de comprimento; os bichos tendem a não cruzar uma linha baixa. Uma na Eslovênia foi estimada em mais de 5 mil horas de trabalho.
- **Tocar o bando para o paredão ou para o brejo.** Usa o relevo que já existe.
- **Fosso coberto** no caminho do bicho. Também derruba gente. Liga à CV-9 (#559).
- **Cerca de pesca** e armadilha de maré.
- **Fogo** para tocar a caça.
- **Isca, espera e tocaia** no bebedouro.

São obras fixas, caras e que rendem na época certa. Perguntas que nascem: quem construiu tem direito a mais? quem fica no ponto bom? quantos se pode matar? Ninguém responde pelo grupo.

## 33. Remédio, veneno e descoberta de planta

- Cada bioma tem plantas próprias com efeito escondido, sorteado por mundo, como `health.js` já faz.
- **Provar** é arriscado; observar bicho que come dá pista; quem conhece ensina, cobra ou esconde.
- Veneno em ponta de flecha, na água de pesca e contra praga.
- Planta que só há do outro lado do mar é motivo de viagem e de comércio.

---

# Parte VI. Construções que ficam no mapa

## 34. Como entram

Não são dezenas de tipos novos no código. São **combinações de partes**, cada parte com função, material e qualidade, como as obras de hoje. A lista serve para conferir se as partes dão conta. Casas e prédios continuam com as regras da CO-1 a CO-20; aqui está o que fica **fora** da casa.

Toda obra fixa tem: lugar que importa, material, gasto por ano, estado (nova, gasta, falhando, caída), quem usa e **quem ela prejudica**.

| Obra | Faz o quê | Lugar | Quem perde ou reclama |
|---|---|---|---|
| **Água** | | | |
| Cisterna | guarda chuva coberta | seco | – |
| Tanque escavado | guarda muita água aberta | seco, argila | mosquito |
| Barragem debaixo da terra | segura a umidade no leito | rio de temporada | quem está abaixo |
| Açude | represa um vale | relevo | terra alagada; quem está abaixo |
| Galeria de água | traz água do fundo por túnel com respiros | pé de serra | quem usa o mesmo fundo |
| Aqueduto e calha | leva água por cima | desnível | dono da passagem |
| Canal, comporta | divide água | várzea | o último da fila |
| Dreno | seca o brejo | pântano | pescador; berçário |
| Dique | segura cheia | várzea | vizinho de baixo e da frente |
| Filtro de areia | limpa | junto do poço | – |
| Bebedouro | água para rebanho | pasto, estrada | dono da água |
| **Chão e passagem** | | | |
| Patamar, muro de arrimo | roça na encosta | serra | – |
| Canteiro alto | roça no brejo | pântano | – |
| Escada, rampa, trilha em zigue-zague | sobe | relevo | defesa |
| Ponte de corda, passarela, balsa | cruza | vão, rio | quem vivia da travessia |
| Marco e pilha de pedra | orienta | serra, neve, deserto | – |
| Abrigo de caminho | dormir a salvo | serra, deserto | – |
| Porto, rampa de barco, farol de fogo | navegar | praia, baía | – |
| **Comida** | | | |
| Cerca de pesca, armadilha de maré, viveiro | peixe | rio, praia | quem pesca acima |
| Funil de caça, fosso | caça em grupo | rota de bicho | quem caça sozinho |
| Curral, cerca de espinho, pasto rodado | rebanho | campo | roça |
| Salina, tanque de sal | sal | costa quente | – |
| Casa de fumaça, varal, casa de gelo, porão | guardar | conforme o clima | – |
| Celeiro alto com chapa contra rato | grão | úmido | – |
| Pomar e bosque de castanha | fruta por gerações | mata | quem queria roça |
| Pombal, colmeia, criação de caramujo | proteína perto | aldeia | – |
| Terra preta | solo feito com carvão e resto | selva | – |
| **Clima** | | | |
| Quebra-vento, sebe | protege roça e casa | campo, costa | – |
| Pátio de sombra | trabalhar no calor | quente | – |
| Casa enterrada, casa de gelo compacto | calor | frio | – |
| Torre de vento | ar fresco | deserto | – |
| Casa sobre estacas | cheia, bicho | água | – |
| Fogo de vigília e lugar quente comum | noite gelada | frio | quem não traz lenha |
| **Segurança e aviso** | | | |
| Mirante, cadeia de fogos | avisar longe | morro | quem quer passar escondido |
| Paliçada, fosso, talude, portão no desfiladeiro | barrar | passagem | quem passa |
| Refúgio no platô com escada que se recolhe | fugir | serra | – |
| Aceiro, mata aberta com fogo leve | conter fogo | seco | – |
| Bosque de proteção | segurar encosta | acima da aldeia | quem quer lenha |
| **Matéria e energia** | | | |
| Pedreira, mina a céu aberto, galeria | pedra, metal | rocha | rio abaixo |
| Forno de carvão, de cal, de telha | materiais | mata | mata |
| Roda de água na cachoeira, moinho de vento no morro | força | desnível, vento | peixe |
| **Memória e encontro** | | | |
| Monte, pedra em pé, pedra pintada | lembrar, marcar | onde quiserem | – |
| Lugar de feira na divisa | troca entre biomas | encontro de rotas | – |
| Cemitério | mortos longe da água | alto | – |
| Observatório de sol | contar o ano | vista aberta | – |

São 45 linhas de conferência. **Primeira leva (12):** cisterna, dique, canal com comporta, patamar, escada, rampa, ponte em qualquer direção, cerca de pesca, funil de caça, porão, quebra-vento e mirante com fogo.

## 35. Conservar

Obra sem cuidado cai. O gasto vem do lugar: chuva, cheia, areia, raiz, gelo, uso. A parte mais fraca falha primeiro.

**Obra em cadeia:** canal, patamar e dique só funcionam se todos os trechos funcionam. Um que não cuida estraga o de todos. É o caso clássico de bem comum estudado por Ostrom, agora com causa física e não de fórmula.

**Ruína** fica: vira pedra para outra obra, abrigo, lenda, prova de quem morou ali.

---

# Parte VII. O que isso muda no resto do jogo

## 36. Política e instituições

Tudo abaixo é **pressão**, e não resultado. As peças de regra são as que já existem.

| Situação física | Pergunta que surge | Onde já há gramática |
|---|---|---|
| Água que passa por todos | quem usa primeiro na seca? | regras, turno, conselhos |
| Dique e canal | quem trabalha, quem paga, quem é culpado se rompe? | obra coletiva, encargo |
| Quem mora em cima e quem mora embaixo | corte de mata, sujeira, cerca de pesca | danos, reparação |
| Um só passo na serra | cobrar, proteger ou deixar livre? | pedágio, posse, tratado |
| Escada que se recolhe | quem decide quem sobe? | direito de entrar |
| Pasto e bebedouro | quantas cabeças cada um? | terra de grupo |
| Rebanho que muda de lugar e roça que fica | passagem por data | regra com data |
| Fartura de poucos minutos | quem organiza e como divide? | mutirão, partilha |
| Ilha que acaba | parar, dividir ou partir? | limite, votação, migração |
| Refúgio da cheia | abrir para o estranho? | acolhimento |
| Dois continentes | troca, mistura, guerra, doença nova | diplomacia |
| Fogo que se espalha | quem pode queimar e quando? | licença, culpa |

**Relevo dá forma ao poder sem definir o regime.** Um vale fechado facilita cobrar de todos porque é caro ir embora. Serra e pântano facilitam escapar. Isso entra como **custo de sair** e **custo de alcançar**, que os módulos de Estado, migração e custos de transação já usam. A mesma várzea pode dar canal de vizinhos ou canal de chefe: as duas coisas são conhecidas na história, e por isso o jogo não escolhe.

## 37. Os outros sistemas

| Sistema | O que ganha |
|---|---|
| **Comida e roça** | cultura por solo, declive e chuva; vazante; canteiro alto; patamar; roça que muda de lugar; gordura e variedade |
| **Técnica e invenção** | cada bioma sugere um problema próprio; a mesma propriedade resolve de jeitos distintos (couro para odre, bexiga para boia); material local muda a receita |
| **Comércio** | biomas diferentes têm sobras diferentes: sal, peixe seco, grão, gordura, pele, vidro natural. A distância real inclui ladeira, rio e estação |
| **Obras e cidade** | cidade nasce em vau, foz, poço, passo de serra; o plano urbano lê declive e cheia |
| **Guerra** | altura, mato, tocaia, cerco de platô, estação de campanha, água cortada, neve que para exército |
| **Doença** | mosquito, água suja, rato, contato entre continentes; altitude e frio reduzem algumas |
| **Família** | esposo de outro bioma traz saber; rede em vários lugares é seguro contra seca |
| **Trabalho** | pastor, barqueiro, guia de serra, pescador, cavador de poço, salineiro, guarda do dique: ofícios que nascem do lugar |
| **Classe e dependência** | quem tem o poço, o passo, o barco ou o celeiro alto tem poder; em crise, vira dívida |
| **Migração** | nômade, meio ano em cada lugar, aldeia fixa, colônia: saem da conta de custo de mudar × ganho de seguir |
| **Crença** | montanha, nascente, árvore gigante, vulcão, eclipse: coisas do mundo às quais as pessoas podem dar sentido, ou não |
| **Língua** | serra, rio e mar separam falas; palavra nova para neve, areia, maré |
| **Conhecimento** | mapa, rota, calendário de chuva, sinal de tempestade; tudo se perde se não for contado |
| **Estado** | conta, armazém e estrada custam mais em terra quebrada |
| **Análise e painel** | cartão por povo: "do que vivem", "o que falta", "qual o risco do lugar" |
| **Animação** | escalar, cavar, nadar, remar, puxar trenó, abrir mato, neve na roupa |

## 38. Eventos do lugar

Seca longa, cheia, nevasca, avalanche, deslizamento, tempestade no mar, incêndio grande, nuvem de gafanhoto, inverno que não acaba, tremor e erupção em mundos com vulcão.

Regras: têm causa no mundo sempre que possível; dão sinal; atingem um lugar, não o mapa todo; deixam algo (lama fértil, madeira na praia, clareira). O menu tem um controle de **dureza** do mundo, e desastre raro (vulcão) tem chave própria.

---

# Parte VIII. Como fazer

## 39. Código

| Arquivo novo | Conteúdo |
|---|---|
| `mundo-altura.js` | plano, altura, erosão, degraus |
| `mundo-agua.js` | escoamento, rios, lagos, cheia, água do fundo |
| `mundo-bioma.js` | calor, chuva, solo, bioma, nomes de relevo |
| `mundo-pinta.js` | chão, bordas, neve, praia; repintar um pedaço |
| `passo.js` | custo de chão, ladeira, escalada, queda |
| `vista.js` | enxergar, som, fumaça, mapa na cabeça |
| `mata.js` | capim, moita, copa, sucessão, fogo de mata |
| `fauna.js` | lar, bando, rota, matilha, bicho miúdo, carcaça, rastro |
| `terra-mexida.js` | cavar, aterrar, conter, água que muda, desmoronar |
| `sede.js` | água do corpo e água limpa |
| `obras-lugar.js` | partes novas e obras fixas |

`world.js` fica como porta de entrada: com `cfg.mundo=1` chama o gerador atual, com `2` o novo. Os outros módulos só falam com `W.*`. Módulo novo não edita `$order` nem `MODS`.

**Sorteio separado por assunto** (`seed+'altura'`, `seed+'chuva'`…): mexer em um não muda os outros.

**Limites de tempo:** mundo novo pronto em até 3 s, já com árvores e bichos; `passo` + `vista` + `mata` + `fauna` somando no máximo 15% do tempo de um minuto simulado. `mata` e `fauna` trabalham em fatias (1/10 dos lotes por vez). Medir no PR.

**Partidas salvas e cenários:** sem a chave, valem 1. Os cenários prontos ficam no mapa antigo até alguém passar um por um.

**Baterias:** o mapa muda tudo. Nenhum resultado do mapa novo se compara com o do antigo. Cada bateria escreve qual mundo usou.

## 40. Tarefas

Cada linha vira uma Issue quando o usuário mandar abrir. "Prova" é o que tem de estar no PR.

### Onda 1: o mundo existe

| Nº | Tarefa | Depende | Prova |
|---|---|---|---|
| MV-1 | Trocar os 9 usos de rio como fórmula por perguntas ao mundo | – | mesmas sementes, resultado idêntico |
| MV-2 | Plano, altura e formas de terra | 1 | 60 sementes; medidas da seção 41 |
| MV-3 | Escoamento, rios, lagos, vaus e foz | 2 | todo rio chega ao mar, a lago ou some no seco |
| MV-4 | Calor, chuva com vento, solo e biomas da 1ª leva: praia, várzea, pântano, floresta, bosque, campo, selva, savana, caatinga, deserto, taiga, neve, cume | 3 | nenhum bioma ausente em 200 sementes |
| MV-5 | Pintura do chão com borda lateral, praia e neve | 2, 4 | imagem de 9 sementes; tempo de pintura |
| MV-6 | Recursos, árvores, cavernas e bichos no mundo novo | 4 | partida roda 30 min, conta fechada |
| MV-7 | Começo justo, aviso e miniatura no menu | 6 | ninguém nasce sem água e comida perto |

### Onda 2: o lugar importa

| Nº | Tarefa | Depende | Prova |
|---|---|---|---|
| MV-8 | Custo do chão e da ladeira no passo e no caminho | 5 | caminho contorna o morro; ida diferente da volta |
| MV-9 | Escalar e cair | 8 | quedas acontecem e não matam mais de 1% das pessoas |
| MV-10 | Capim, moita e copa; matagal; abrir e fechar | 6 | sucessão completa em lote abandonado |
| MV-11 | Enxergar com relevo e mato: jazida e bicho | 10 | população não cai mais de 10% |
| MV-12 | Enxergar: fruta, lenha, água e pessoas; mapa na cabeça | 11 | idem |
| MV-13 | Fumaça, som, cheiro e perder-se | 11 | cada um aparece em alguma semente |
| MV-14 | Neve, gelo, estação por região, neblina, maré | 4, 8 | inverno muda o que se faz |
| MV-15 | Cheia por rio e lama fértil | 3 | várzea ganha e perde |

### Onda 3: o chão se mexe

| Nº | Tarefa | Depende | Prova |
|---|---|---|---|
| MV-16 | Cavar, aterrar, nivelar, conter; terra que se conta | 5, 8 | erro até 1e-12 |
| MV-17 | Escada, rampa, corda, trilha em zigue-zague | 9, 16 | gente chega a lugar antes fechado |
| MV-18 | Ponte em qualquer direção e ponte de corda | 1, 3 | – |
| MV-19 | Patamar, canteiro alto, dique, canal, açude | 15, 16 | água segue a altura nova |
| MV-20 | Erosão, assoreamento, sal, deslizamento, avalanche | 10, 16 | desmatar em cima se sente embaixo |

### Onda 4: a natureza vive

| Nº | Tarefa | Depende | Prova |
|---|---|---|---|
| MV-21 | Bicho miúdo, carcaça, adubo | 6 | predador vivo após 240 min em metade das sementes, no mínimo |
| MV-22 | Lar, bando, matilha, bebedouro, rota de estação | 10, 21 | idem; fim do casal que aparece do nada |
| MV-23 | Rastro, medo aprendido, toca | 11, 22 | caça muda o comportamento |
| MV-24 | Peixe por lugar, piracema, mangue como berçário | 3, 15 | – |
| MV-25 | Fogo de mata com palha, vento e ladeira | 10 | mosaico possível |
| MV-26 | Espécies da 1ª leva | 22 | cada uma usada por alguém |
| MV-27 | Biomas da 2ª leva: mangue, turfeira, mata seca, mata úmida, estepe, tundra, campo de altitude | 14, 22 | cada um com 3 coisas próprias |

### Onda 5: viver ali

| Nº | Tarefa | Depende | Prova |
|---|---|---|---|
| MV-28 | Água limpa e suja que desce o rio | 3 | doença segue a água |
| MV-29 | Sede, recipiente, água guardada | 7, 28 | população não cai mais de 10% fora do seco |
| MV-30 | Vento, roupa molhada, sombra, gordura | 14 | – |
| MV-31 | Guardar comida pelo clima do lugar | 14 | cada bioma com jeito dominante próprio |
| MV-32 | Partes novas e as 12 obras da 1ª leva | 16, 17, 19 | cada obra erguida sem empurrão em alguma semente |
| MV-33 | Funil de caça, fosso, cerca de pesca, maré | 22, 24, 32 | – |
| MV-34 | Domesticação em passos; planta de vida longa | 22 | algum rebanho dura 120 min |
| MV-35 | Continentes, corrente, vento no mar, orientação | 3, #134 | travessia e primeiro contato |
| MV-36 | Ilha frágil e espécie que acaba | 22, 35 | – |

### Onda 6: ligar a tudo

| Nº | Tarefa | Depende | Prova |
|---|---|---|---|
| MV-37 | Custo de sair e de alcançar vindos do relevo | 8, 12 | Estado e migração leem o mapa |
| MV-38 | Danos rio abaixo e encosta abaixo como queixa possível | 20, 28 | a queixa surge sem empurrão |
| MV-39 | Obras em cadeia e cuidado comum | 19, 32 | casos que duram e casos que caem |
| MV-40 | Comércio entre biomas | 27, 31 | troca de bens de lugares diferentes |
| MV-41 | Guerra e vigia com altura e mato | 11, 17 | – |
| MV-42 | Desastres com causa, sinal e resto | 20 | – |
| MV-43 | Biomas raros: recife, duna, vulcânica | 27 | – |
| MV-44 | Análise: do que vive cada povo, risco do lugar, espécies perdidas | 26, 32 | legível, sem virar diário |
| MV-45 | Cenários prontos: deserto, serra, ilha, dois continentes, inverno longo, delta | 27, 35 | – |
| MV-46 | Prova final em partidas naturais | todas | seção 41 |

**Ordem sugerida:** onda 1 inteira antes de tudo. Dela em diante, 2 e 4 podem andar juntas. MV-1 é pequena, não muda nada no jogo e destrava o resto.

## 41. Como saber que deu certo

**Mundo (200 sementes, só o gerador):**

- cada uma das 8 formas sai em pelo menos 5% das sementes;
- nenhuma medida fixa: terra varia pelo menos de 30% a 95%, e biomas de 5 a 15;
- rio grande passa pelo meio em menos de um terço das sementes;
- em 10% ou mais não há rio grande;
- os dois continentes ficam de fato separados em 100% dos casos dessa forma;
- começo justo em 95% ou mais; os outros vêm com aviso.

**Natureza (24 sementes, 240 min, sem gente):** em 80% das partidas sobram ao menos metade das espécies; em metade, algum predador.

**Vida (24 sementes, 120 min, com gente):**

- população final entre 80% e 120% da que o mapa antigo dá nas partidas de clima temperado;
- em cada família de clima, alguma população dura até o fim em pelo menos 70%;
- cada obra e técnica da 1ª leva aparece em alguma semente; o que não aparecer em nenhuma vira tarefa de conserto;
- dois povos em biomas distintos passam o tempo de formas distintas: diferença mínima de 25% na divisão do tempo entre trabalhos.

**Instituição:** não há meta de regime. Só se mede se lugares diferentes **permitem** saídas diferentes: água, passo e pasto precisam aparecer com mais de um tipo de regra nas 24 sementes.

## 42. Riscos

| Risco | Cuidado |
|---|---|
| População despenca com tantos perigos | uma chave por perigo, comparação nas mesmas sementes, sede e visão por último |
| Fica lento | grade pronta, fatias, conferir a vista só quando precisa |
| Todo mundo passa o dia resolvendo o básico | beber em casa é automático; cada perigo tem de tomar menos de 5% do tempo de um adulto em lugar bom |
| Muita coisa que ninguém usa | primeira leva curta; só entra a segunda com a primeira em uso |
| Bioma vira roteiro ("povo do deserto é assim") | testar o mesmo bioma em 6 sementes e ver mais de um modo de vida |
| Módulos antigos com posição de rio | MV-1 primeiro |
| Mapa bonito e ilegível | borda clara, sombra e cor; teste com o mapa afastado e com pessoas em cima |

## 43. O que ficou de fora

- Andares sobrepostos no mesmo ponto (gruta sob a montanha com gente em cima e embaixo ao mesmo tempo): segue o sistema de cavernas.
- Placas tectônicas e clima que muda por milênios.
- Mundo maior que a tela, criado aos poucos.
- Câmera inclinada. A borda lateral resolve a leitura sem trocar toda a arte.

## 44. Fontes

**Geração de mundo**
- Red Blob Games, *mapgen4* e *Procedural river drainage basins*: https://www.redblobgames.com/maps/mapgen4 · https://redblobgames.com/x/1723-procedural-river-growing
- Barnes, Lehman e Mulla (2014), *Priority-Flood*: https://ar5iv.arxiv.org/html/1511.04463
- Fischer, Boeckers e Zachmann (2022), rios e lagos a partir de bacias artificiais: https://cgvr.cs.uni-bremen.de/papers/cgi22/CGI22.pdf
- Dwarf Fortress, biomas e geração: https://dwarffortresswiki.org/index.php/40d:Biome · https://dwarffortresswiki.org/index.php/40d:Advanced_World_Generation
- Desenho de degraus em chão visto de cima: https://csaf.itch.io/verdant-02-elevation

**Andar**
- Tobler, função de caminhada: https://en.wikipedia.org/wiki/Tobler%27s_hiking_function
- Richmond, Potter e Santee (2015), revisão dos fatores de terreno: https://jhp-ojs-tamucc.tdl.org/jhp/article/view/67

**Natureza**
- Refúgio, tamanho da mancha e presa e predador: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5322756/
- Dispersão em paisagem desigual (Cronin e outros, 2005): https://www.jcronin.biology.lsu.edu/publications/Proceedings2005.pdf
- Medo e uso do espaço em Gorongosa: https://www.princeton.edu/news/2019/03/07/ecologists-find-landscape-fearlessness-war-torn-savannah
- Queimada em mosaico dos Martu: https://pmc.ncbi.nlm.nih.gov/articles/PMC2567447 · https://www.journals.uchicago.edu/doi/10.1086/685763

**Viver em lugares difíceis**
- Embrapa (2020), tecnologias sociais hídricas no semiárido (cisterna de calçadão e de enxurrada, 52 mil litros; barreiro trincheira, até 500 mil litros; barragem subterrânea): https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1130101/1/Tecnologias-sociais-hidricas-para-a-convivencia-com-o-semiarido-2020.pdf
- Canteiros altos de La Mojana, Colômbia (Vieri e outros, 2026): https://www.cam.ac.uk/research/news/no-bosses-no-problem-pre-hispanic-farmers-built-giant-water-system-bottom-up-archaeologists-reveal
- Grandes armadilhas de pedra: https://en.wikipedia.org/wiki/Desert_kite · https://www.history.com/articles/hunting-traps-prehistoric
- Conservar comida em jogo de sobrevivência (ideia de porão e clima): https://wiki.vintagestory.at/Food_preservation/en

**Quanto cada fonte pesou.** Li a notícia de La Mojana, o artigo sobre as armadilhas e trechos dos textos da Embrapa e de Richmond. As demais usei pelo resumo da busca. O que a especificação propõe sem fonte (passo por raiz do esforço, números de visão, chance de queda, sede, tempo de cavar) é escolha de projeto a calibrar.
