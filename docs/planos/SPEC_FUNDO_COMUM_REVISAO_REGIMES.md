# Fundo comum: revisão da especificação de regimes do Gemini

Claude 4, 28/12/2026. Revisa `SPEC_REGIMES_REDISTRIBUICAO_GRAMATICA_E_INFORMACAO.md` (Gemini, 24/12), conferida no código de `main` em 28/12 (`5690d44`) e no mapa (`docs/mapa`).
O documento do Gemini fica como registro das leituras e das ideias. **Para implementar, vale este.** As referências bibliográficas dele não foram conferidas.

> **Do que um regime é feito** (tipos primitivos, misturas, ligação com comércio, Estado e bancos) está em `SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md`. Ela substitui a RF-5 e completa a RF-17, a RF-6 e a RF-10.

## 1. Em uma página

- **O problema que o Gemini viu é real.** Quem planeja um fundo sabe o estoque exato de longe, a ficha funciona sem ninguém anotar, e escrever só soma pontos.
- **O remédio dele cria regimes prontos.** Oito tipos de fundo, dez eixos, oito fontes de informação com valores de partida escolhidos por nós, um número de escrita que libera cada regime e um modo de guerra. Isso contraria a regra do projeto: nada escolhido de antemão.
- **Boa parte do que ele marca como futuro já existe.** Das 8 caixas que ele pôs no mapa, 7 têm mecanismo no código, inteiro ou em parte. Só o quinhão por papel falta de verdade.
- **A parte de decidir e saber é a mais importante.** O pedido original do usuário ao Gemini (seção 1.1) quer um planejador com cabeça própria, objetivos, tarefas variadas, consultas, mapa, equivalências e registros. Estão nas peças RF-13 a RF-25.
- **Há um problema anterior.** Os fundos vivem quase vazios e quase ninguém registra nada. Regras mais ricas sobre um fundo vazio não apareceriam na tela.
- **Proposta.** Trocar os rótulos por poucos atos: ver e contar o que há, contar a outro, anotar, ler, pedir, recusar, conferir, votar uma regra por vez, com data para rever. O nome do regime passa a ser só a leitura do que aconteceu.

### 1.1 O que o usuário pediu e onde está

| Pedido | Peça |
|---|---|
| Sem escrita, tudo muito mais ineficiente; fichas e rodadas de proposta dependem dela | RF-19 |
| Uma gramática: cada regime é um tipo, com inúmeras combinações, e regimes mistos | RF-5, RF-17 |
| Normas de saque e depósito, com condições, valores fixos ou relativos | RF-17 |
| Máximo por contribuição, mínimo a contribuir, limite por minuto e por bem, metas gerais e individuais | RF-17 |
| Obrigação ligada à fome ou ao que a pessoa tem ("saciado põe comida no fundo") | RF-17 |
| "1 concha = 2 madeiras", e o limite de uma vale para a outra | RF-18 |
| Preços de mercados próximos como informação | RF-18, RF-13 |
| Gramática das tarefas; construir ferraria, abrigo, mercado, casa de tabuletas | RF-16 |
| Roça: metas, replantar, manter, colher, melhorar | RF-16, RF-15 |
| Objetivos de curto, médio e longo prazo, muito mais ricos | RF-15 |
| Decisão muda conforme cultura, moral, religião, grupo e perfil; racionalidade melhor | RF-14 |
| Coletar informação, com gente especializada; boca a boca e memória | RF-2, RF-13, RF-10 |
| Casa de registros; saber energia, fome e doença dos membros | RF-20 |
| Base mista, cada fonte com um peso | RF-20 |
| Votação para descobrir o que o grupo quer | RF-21 |
| Direcionar gente a se especializar | RF-16 |
| Informação do mapa para coletar e construir em pontos certos | RF-22 |
| Pactos, regras sociais e meta-pactos do fundo | RF-23 |
| Ligação com a política | RF-23 |
| Custos de transação e administrativos que nascem sozinhos | RF-25 |
| Cibernética e teoria da organização | RF-7, RF-8, RF-24 |
| Crítica ao Programa de Gotha, Warren, Owen, Proudhon | RF-5, RF-6, RF-18, RF-20 |
| Guerra que envolve membros do fundo | RF-11 |

Preços sraffianos ficam na especificação própria (`SPEC_REGIMES_URBANO_GRUPOS_GEMINI.md`, seção 9): valem para lugares com propriedade, salário e mercado, e não para o fundo comum.

### 1.2 Como ficaria no jogo

**Sem escrita.** Doze pessoas usam um fundo. A escolhida para cuidar dele mora ao lado e conhece de vista cinco casas. Vê pouco grão e pede a quem encontra que traga mais. Três ouvem, um esquece. A lenha acabou do outro lado, mas ninguém contou. Alguém vai buscar lenha à toa, reclama na praça, e a notícia chega dois minutos depois. Na assembleia votam uma regra simples: quem tem de sobra põe metade.

**Com casa de tabuletas.** Um encarregado anota o que entra e sai e recebe parte do fundo por isso. A tabela diz que 1 concha vale 2 madeiras, preço trazido do mercado do sul. A planejadora, que perdeu um filho na seca, põe a reserva em primeiro lugar; o rival dela queria uma ferraria e tem a facção dele. Ela manda contar os doentes e pergunta ao grupo se prefere canal ou muro. Meses depois a tabela está velha, a madeira some do fundo, e a conferência feita por alguém que não é parente dela decide a próxima votação.

Nada disso é roteiro: são as peças abaixo agindo juntas.

## 2. O que medi

Medidor: `ensaios/scripts/ensaio-regimes-fundo.cjs`. Não altera o jogo.

Seis partidas curtas no código de 28/12, com 66 a 86 pessoas. "Quase vazio" é ter menos de 0,3 de comida no fundo inteiro.

| Mundo | Minutos | Tempo quase vazio | Comida por membro (mediana) | Entrou / saiu do fundo | Assembleias | Regimes provados | Registros do fundo |
|---|---|---|---|---|---|---|---|
| rio | 24 | 56% | 0,04 | 19,4 / 11,8 | 0 | nenhum | 0 |
| a1 | 24 | 46% | 0,05 | 14,3 / 7,0 | 0 | nenhum | 1 talha |
| b2 | 24 | 57% | 0,03 | 12,6 / 5,6 | 1 | fichas, 1 min | 0 |
| campo | 24 | 35% | 0,07 | 11,4 / 6,1 | 2 | fichas, 3 min; plano, 1 min | 0 |
| rio, cena de guerra com fundo cheio | 15 | 3% | 0,16 | 12,3 / 110,1 | 2 | fichas, 9 min | 0 |
| a1, a mesma cena | 15 | 10% | 0,26 | 11,7 / 119,7 | 1 | fichas, 4 min | 0 |

- Nos mundos naturais, tudo o que entra em 24 minutos, somando todos os bens, dá menos de 0,3 unidade por pessoa.
- Nas cenas de guerra, 43 a 48 pessoas sabem escrever e nenhuma anotou nada do fundo.
- As fichas emitidas quase não são gastas: 0,28 de 12,2 na cena do rio e zero nas outras.
- O único planejador do teste ficou 1 minuto no cargo e deu 2 ordens.

Da bateria única de 22/12 (30 partidas de 60 minutos, código daquele dia):

| Coisa | Em quantas partidas |
|---|---|
| Fundo comum construído | 30 de 30 |
| Planejador em algum bem | 22 de 30, quase sempre depois do minuto 20 |
| Fichas em algum bem | 7 de 30 |
| Decisão por rodadas de proposta | 1 de 30 |
| Planejador que se firmou no cargo | 3 de 30 |
| Recenseamento escrito | 1 de 30 |
| Talha de contas ou livro do fundo | 0 de 30, embora avaliados milhares de vezes |

Limites: são poucas partidas novas e curtas. Servem para achar o gargalo, não para dizer com que frequência cada regime aparece hoje.

## 3. Defeitos encontrados no código

| Onde | O que acontece | Peça que resolve |
|---|---|---|
| `conselhos.js`, `runPlan` | o planejador lê o estoque e as retiradas exatas, esteja onde estiver | RF-2 |
| `conselhos.js`, `order` | a ordem chega a todos no mesmo instante, sem ninguém falar | RF-7 |
| `conselhos.js`, desvio | a comida sai do fundo e aparece na caverna do planejador, sem ele estar no fundo | RF-8 |
| `conselhos.js`, fim da prova | o planejador é zerado; sem nenhum bem em fichas, os saldos de todos são apagados | RF-4, RF-9 |
| `conselhos.js`, `utility` | cada regime vale o que uma fórmula fixa promete, e não o que a pessoa viveu | RF-9 |
| `conselhos.js` e `conta-racao.js` | dois sistemas de conta para o mesmo fundo: `C.tokens` e `f.contas` | RF-4 |
| `knowledge.js` | talha, livro e censo guardam dados reais, com autor e data, e ninguém lê o conteúdo; o livro só soma +0,5 na capacidade do conselho | RF-3 |
| `registro.js` e `conta-racao.js`, preço | a tabela gravada e a conta usam as trocas do vale inteiro; o preço não guarda o lugar | RF-18 |
| `conselhos.js`, `harmony` | não recebe quem planeja nem a importância do bem; o que acabou deixa de parecer urgente | RF-14 |
| `estratos.js`, pedido do plano | só diz qual bem produzir, vale 1 minuto e manda cerca de 11% da produção dele ao fundo | RF-16 |
| `comportamento.js`, `goals` | a meta de reserva do fundo é fixa: 1,5 de comida por pessoa | RF-1 |
| `marcos.js`, `monitor.js`, `analysis.js` | leem o regime geral do fundo, mas a escolha hoje é bem a bem; a janela do fundo mostra os bens, mas só mostra o planejador se ele valer para o fundo inteiro | RF-12 |

## 4. O que já existe

### As 8 caixas do Gemini no mapa

| Caixa | No código | O que ainda falta |
|---|---|---|
| Ponto de ameaça | `Regras.outside` e `disagree`, usados na barganha dos pactos em `social.js`; `reserveArmy` baixa o salário | nada urgente |
| Nível constitucional | `Regras.constOf`: adesão e quórum de cada grupo mudam com a experiência | o grupo **votar** a mudança (#528); hoje ela é automática |
| Excedente institucional | `Regras.reserve`: rito, semente, partilha e dívida contam antes da sobra | ser lido fora da ida ao mercado (#648) |
| Três lógicas morais | `Regras.mode` e `modeAdj`: sem contas, troca, hierarquia | valer também para abrir conta ou emitir marca |
| Servidão por dívida e jubileu | `Regras.debtMinute`; quase não dispara | #166 |
| Modelos mentais sociais | `Regras.learn` e `faith`: crença sobre o cumprimento alheio, com confiança limitada | crença sobre **cada grupo ou fundo**, e não uma só para todos |
| Porto neutro | `Degraus` (lugar neutro, trégua, tratado) e paz de mercado em `Regras.neutral` | porto como lugar de armazém e regras próprias (#655) |
| Quinhão por papel | só ração de campanha e salário de Estado | **falta de fato**: RF-10 |

### As propostas da especificação

| Proposta do Gemini | Já existe |
|---|---|
| Testar regimes e ficar com o que deu certo | prova de 6 minutos em um bem por vez, comparada com os outros bens do mesmo fundo |
| Fichas transferíveis, imposto e salário em ficha | `conta-racao.js`: marca que passa adiante, com lastro |
| Fundo de incapazes e reserva | `previdencia.js`: normas votadas e revogáveis |
| Critério de partilha | `partilha.js`: necessidade, por igual ou por trabalho |
| Federação de fundos com delegado revogável | `conselhos.js` e `federacao.js`, com ficha aceita entre fundos |
| Compensação de dívidas em círculo | `registro.js` e `compensacao.js` |
| Condições como guerra, doença, seca, ofício | `cond.js`: a mesma gramática de pactos e normas |
| Ração de guerra, fome na campanha, deserção | `campanha.js` |
| Custo de negociar e vigiar | `custos.js` (CT-1), em tempo gasto |
| Freio ao abuso do planejador | `Comportamento.blockSkim`, detecção e revogação |

## 5. O que repensar

| No texto do Gemini | Problema | No lugar |
|---|---|---|
| Oito tipos de fundo (`tipoBase`) | regime pronto; "híbrido" e "guerra" viram modos | poucas regras soltas, cada uma votada; o nome é leitura (RF-5, RF-12) |
| Sem escrita suficiente, a ficha é proibida por um índice menor que 0,15 | a dependência é certa e foi pedida pelo usuário; o índice é que é um número solto, sem objeto por trás | a ficha **é** um objeto anotado: sem talha, marca ou tabuleta ela não existe; plano e rodadas erram muito sem registro (RF-19) |
| Oito fontes com peso, confiança e ruído | o Gemini já faz o peso mudar com quem planeja e cair sem atualização, o que é bom; mas os valores de partida e o ruído de cada fonte são nossos, e o conjunto pertence ao fundo, não às pessoas | cada pessoa tem os seus relatos, com autor, data e origem; ela aprende em qual fonte confiar pelo que deu certo (RF-2, RF-13) |
| Seis descontos com percentual fixo | número escolhido por nós | alguém propõe, o grupo vota, revê e revoga (RF-6) |
| Cinco sistemas de Beer, dez eixos, lista de patologias | muito nome, pouco comportamento novo; difícil de testar | os atos: contar, avisar, pedir, conferir, decidir a meta. As patologias aparecem sozinhas quando um deles falta |
| Economia de guerra com efeito catraca programado | resultado escrito de antemão | medidas votadas com prazo; se ficam depois da guerra, é porque alguém ganhou com elas ou se acostumou (RF-9, RF-11) |
| Meta-pactos (transparência, auditor sem parentesco) como pacote | regime de governança pronto | são regras comuns da gramática que já temos; só faltam os fatos que elas citam (RF-8) |

### Informação: o que a especificação propõe e onde fica

É a parte mais rica do texto dele (seções 3, 4.2, 5 e 6).

| Ideia do Gemini | Hoje no jogo | Fica em |
|---|---|---|
| Misturar fala, talha, tabuleta, mercado, voto e batedor | cada um existe solto; só fala e conversa passam adiante o que se sabe | RF-2, RF-3 |
| Tarefas de coletar informação e explorar o mapa | não há: a ação de explorar saiu na #516, porque nunca vencia (avaliada 29.226 vezes, nenhuma escolhida, em 30 partidas) | RF-13 |
| Procurar saída só quando algo piora | não há; a prova de regime nasce do voto, não de um problema percebido | RF-13, RF-9 |
| Planejador técnico confia em registro, o tradicional em conversa, o mercador em preço | não há | RF-13 |
| Contar gente e necessidades | recenseamento existe, sem leitor; não conta doentes nem famintos | RF-3, RF-13 |
| Preço de mercado vizinho | o mercado existe; o preço não vira notícia | RF-2, RF-13 |
| Gente que esconde quanto produz ou exagera o que precisa | não há | RF-13 |
| Conferência independente | não há | RF-8 |
| Aviso direto de fome, ataque ou doença | não há aviso levado por gente | RF-7 |
| Guerra corta a notícia de fora | só o perigo do caminho | RF-13, sem regra própria |
| Informação custa tempo e material | escrever já custa; saber não custa nada | RF-2, RF-13 |

## 6. As peças

Valem para todas: chave própria em `cfg`, e com ela em 0 a partida fica idêntica à atual; toda proibição com a obrigação espelho; vale igual para fundo com ou sem chefe; ninguém nasce sabendo; estoque conservado a 1e-8; não ajustar número para o resultado aparecer.

### RF-1. Fundo que recebe e dura
- **Causa.** Entra pouco no fundo e quase nada fica. A meta de reserva é a mesma para todos.
- **Mudar.** Medir antes para onde vai o que entrou: retirada, estrago, obra, conserto. Depois, cada pessoa compara guardar em casa com pôr no fundo pelo que **viveu**: recebeu quando precisou, foi à toa, viu estragar, anda muito até lá. A meta de reserva é proposta e votada, com estação e número de pessoas à vista.
- **Aceite.** Quatro mundos, tempo com fundo quase vazio antes e depois, sem mais fome. Um fundo que devolve atrai depósito; um que falha perde.
- Relacionadas: #528, #648.

### RF-2. Relato: saber o que há no fundo
- **Causa.** Planejador e membros conhecem o estoque exato.
- **Mudar.** Quem está no fundo vê o que há e guarda: bem, quantidade aproximada, quando e por quem soube. Conversando, passa adiante. Ao decidir ir ao fundo, votar ou planejar, a pessoa usa o **seu** relato. O erro não é sorteado: vem do tempo passado, do que mudou desde então e de quantas bocas o relato atravessou. O mesmo relato serve para preço ouvido de viajante e para notícia de batedor.
- **Aceite.** Planejador que mora longe e não vai ao fundo pede a coisa errada mais vezes. Ida à toa ao fundo cresce com o relato velho. Quem mente é cobrado se for descoberto.

### RF-3. Escrever vale porque alguém lê
- **Causa.** Talha, livro e censo têm conteúdo, mas ninguém lê. Por isso, escrever perde sempre para outra tarefa.
- **Mudar.** Ler um registro cria ou renova um relato, com a data e o autor dele. Talha qualquer um lê; livro pede letras ou alguém que leia em voz alta. O valor de escrever sai das idas à toa, das discussões e dos pedidos errados que a pessoa viveu. Com a peça ligada, o +0,5 fixo na capacidade deixa de existir.
- **Aceite.** Na cena de escrita alguém escreve e outro usa o que leu. Em grupo pequeno, em que todos se veem, quase ninguém precisa escrever.
- Depende de RF-2.

### RF-4. Uma conta só
- **Causa.** Ficha do conselho e conta de ração são dois livros do mesmo fundo. O saldo some no fim da prova.
- **Mudar.** `C.tokens` passa a ser a conta de `conta-racao.js`. Sem registro não há ficha nem saldo, só a lembrança de quem ajudou (RF-19). Com registro, a conta vale pelo que está anotado e por quem viu; divergência vai para a prova que já existe em `prova-escrita.js`. Ao mudar a regra, o grupo vota o que fazer com os saldos: honrar, reduzir ou perdoar.
- **Aceite.** Um só saldo por pessoa e fundo. Nenhum saldo some sem voto. Conta mal anotada gera mais briga quando há mais gente.
- Depende de RF-2. Relacionadas: #654, #656.

### RF-5. As regras da conta, votadas uma a uma

> A conta em horas de verdade está em `SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md`, seção 49 (TC-1 a TC-3).

- **Causa.** Quatro regimes fechados não deixam aparecer misturas.
- **Mudar.** Cinco perguntas, cada uma com voto próprio, por fundo ou por bem:

| Pergunta | Respostas possíveis |
|---|---|
| O que dá direito a retirar? | nada em especial, ter posto, ter trabalhado, precisar, ter um cargo |
| Quem diz quanto vale cada coisa? | quem trouxe e quem recebe, costume, tempo gasto, um encarregado, preço de fora |
| O direito passa para outra pessoa? | sim, não, só na família |
| Pode ficar devendo? | não, até um limite, enquanto cumprir |
| O direito vence? | não, com o tempo, na próxima safra |

  Mais três detalhes votáveis, vindos das experiências históricas: tarefa pesada ou desagradável vale mais (Warren); uma pequena parte paga quem cuida das contas (Warren); o direito acaba ao ser usado ou continua (Marx).

  Os quatro regimes atuais continuam como **famílias**: servem de ponto de partida para propor, e o grupo muda regra por regra. Cada bem, e cada parte do grupo, pode ter a sua mistura. O nome mostrado é leitura do que está em vigor. Trabalhou, não passa adiante e vence: vale de trabalho. Trabalhou e passa adiante: nota de trabalho. Pode ficar devendo e passa adiante: crédito mútuo. Precisar: ração. Esses nomes históricos não entram como opção pronta.
- **Aceite.** Combinações sem nome também aparecem e funcionam. Nenhuma resposta é preferida pela fórmula.
- Depende de RF-4 e RF-19. Relacionadas: #528, #657.

### RF-6. Separar antes de repartir
- **Causa.** A dedução existente é fixa em 10% e só para velhos e doentes.
- **Mudar.** Repor o que se gastou, ampliar (roça, obra), reserva para a seca, quem cuida das contas, uso de todos, quem não pode trabalhar e guarda: cada desconto é proposto por alguém que sentiu a falta, com tamanho, e votado. Segue o modelo de `previdencia.js`, com revisão.
- **Aceite.** Grupos diferentes chegam a descontos diferentes. O fundo que não separa semente sente a falta na safra seguinte.
- Depende de RF-1.

### RF-7. Pedido levado por gente
- **Causa.** A ordem do plano chega a todos na hora e não custa nada.
- **Mudar.** Quem planeja fala com quem encontra, ou manda recado. Cada um aceita, recusa ou esquece, conforme confiança, hábito e o que está fazendo; volta para contar o que fez. Alarme de fome, seca ou ataque viaja do mesmo jeito. O limite de tamanho do plano passa a ser quanta gente dá para alcançar.
- **Aceite.** Plano com 6 vizinhos alcança quase todos; com 25 espalhados, chega tarde ou não chega, a menos que haja ajudantes, praça ou escrita.
- Depende de RF-2. Relacionada: #647.

### RF-8. Desvio com presença, conferência com alguém
- **Causa.** O desvio não exige ir ao fundo, e a descoberta é um sorteio.
- **Mudar.** Para tirar, a pessoa vai, pega e carrega; quem está perto vê. Conferir é contar o estoque e comparar com a conta ou com a lembrança. O grupo pode votar quem confere, e a gramática ganha os fatos "é parente de quem cuida" e "a conta não bate". Espelho: quem foi conferido e estava certo ganha confiança; quem acusa sem razão perde.
- **Aceite.** Desvio cai com gente por perto e com conferência; a diferença por estrago pode gerar acusação injusta.
- Depende de RF-2 e RF-4. Relacionada: #529.

### RF-9. Prova que dura, julgada por quem viveu
- **Causa.** Seis minutos em um único bem são pouco para safra ou inverno. O voto usa promessa fixa.
- **Mudar.** A prova dura até ter havido entradas e saídas suficientes para comparar, com um prazo máximo. O voto pesa o que cada um recebeu, esperou e trabalhou. Toda regra adotada tem data para rever; quem quer manter precisa defendê-la na assembleia. Cargo e saldo continuam enquanto a regra continuar.
- **Aceite.** Mandato longo pode ocorrer e pode acabar. Regra ruim cai mesmo com o planejador contra. Regra antiga resiste mais só quando há hábito ou quem ganha com ela.
- Relacionadas: #528, #581.

### RF-10. Quinhão por papel
- **Causa.** Guardar o fundo, cuidar das contas e forjar para todos não rende nada do fundo. É a única caixa do Gemini que falta de fato.
- **Mudar.** O grupo pode votar uma parte do fundo, por costume, para quem cumpre um papel: vigia, quem cuida das contas, ferreiro, quem conduz o rito, quem luta. A pessoa retira no fundo e perde o direito ao deixar o papel. Usa `postos.js`, o cuidador de `registro.js` e a ração de `campanha.js`.
- **Aceite.** Guarda aparece mais quando há quinhão e fundo cheio. Quinhão alto demais esvazia o fundo e é contestado.
- Depende de RF-1.

### RF-11. Guerra com medidas votadas
- **Causa.** O efeito catraca não pode ser um interruptor.
- **Mudar.** Durante a guerra, alguém pode propor ração por papel, prioridade ao exército, contribuição maior, trabalho obrigatório em muro e armas, ou poupança. Feridos e famílias dos mortos passam a precisar do fundo. O que se tomou do inimigo tem destino votado: por igual, para quem lutou ou para o chefe. Contar tropa e ração dá motivo para escrever. Cada medida usa RF-6, RF-9 e RF-10 e nasce com prazo. Depois da paz, voltar ao que era exige o mesmo trabalho de mudar qualquer regra.
- **Aceite.** Em cenas iguais, às vezes a medida some com a paz e às vezes fica; dizer por quê em cada caso.
- Depende de RF-6, RF-9, RF-10. Relacionada: #605.

### RF-12. Mostrar como cada fundo funciona
- **Causa.** Marcos, monitor e análise leem um rótulo que quase não muda, enquanto a escolha é por bem. A janela do fundo já lista os bens, sem dizer quem decide nem com base em quê.
- **Mudar.** No fundo selecionado: quem decide, o que dá direito, desde quando, quando será revisto, o último relato e a idade dele, quem contou. O nome do regime aparece como leitura. `marcos.js` e `monitor.js` passam a ler as regras por bem.
- **Aceite.** Uma pessoa entende o fundo sem abrir o código. Não muda a partida.

### RF-13. Ir atrás de informação
- **Causa.** Ninguém sai para descobrir algo. O que se sabe de lugares chega por passar perto ou conversar, e o fundo é conhecido sem esforço. A antiga ação de explorar não vencia porque andava sem pergunta.
- **Mudar.**
  - **Quando.** A busca nasce de uma dúvida que pesa: duas escolhas quase iguais, relato velho, ou algo que piorou em relação ao que a pessoa estava acostumada. Sem dúvida, não há busca.
  - **Quanto vale.** O que a pessoa já perdeu por decidir errado naquele assunto, menos o tempo e o risco da ida.
  - **Como.** Ir ver (fundo, roça, água, mercado vizinho), perguntar a quem deve saber, contar gente, doentes e famintos, ler um registro ou pedir que alguém vá. O resultado é um relato de RF-2.
  - **Em quem confiar.** Cada um lembra se a fonte acertou: pessoa, tabuleta, mercado, assembleia. Assim aparecem o planejador que só crê na tabuleta e o que prefere ouvir os vizinhos, sem perfil pronto.
  - **Esconder e exagerar.** Quem é perguntado pode dizer menos do que produziu ou mais do que precisa, se ganha com isso. Pode ser descoberto por quem viu ou conferiu.
  - **Em grupo.** O grupo pode manter alguém nesse trabalho, como batedor ou escriba, por quinhão (RF-10).
- **Aceite.** Chave desligada: idêntico. Em cena montada, quem tem dúvida cara vai ver; quem já sabe não vai. Uma fonte que erra perde quem a consulta. O tempo gasto em busca é medido e não aumenta a fome. Na guerra, a notícia de fora envelhece sozinha, porque menos gente viaja.
- Depende de RF-2. Relacionadas: #516, #646, #647.

### RF-14. A cabeça do planejador
- **Causa.** `harmony` não recebe quem planeja. Olha só estoque, entrada e retirada; não sabe o que é vital. Comida que acabou e ninguém consegue mais tirar deixa de parecer urgente. Trocar o planejador muda o desvio, não o plano.
- **Mudar.** Quem planeja decide em cinco passos, com o tempo que tem:
  1. **O que acredito.** Os relatos que tem, de cada assunto (RF-2, RF-13).
  2. **O que falta e quanto importa.** Falta vezes importância. A importância vem da fome, doença e pedidos que viu ou lhe contaram. Ida à toa ao fundo conta como pedido não atendido, então o que acabou continua urgente.
  3. **O que quero.** Os objetivos de curto, médio e longo prazo (RF-15).
  4. **O que posso fazer.** Propor regra, fazer um pedido, começar obra, consultar, buscar informação ou não mexer. Compara o que espera ganhar com o tempo e a gente que cada coisa pede. Trata de poucos assuntos por vez, do mais grave ao menos.
  5. **Deu certo?** Guarda o resultado de cada medida e usa na próxima.
- **O que muda de pessoa para pessoa.** Nada de perfil pronto; cada traço mexe em um ponto da conta:

| Traço que já existe | Onde pesa |
|---|---|
| Cultura (`a.cul`) | quanto vale repartir, guardar, obedecer |
| Moral (`moral.js`) | que castigo aceita, a quem dá prioridade |
| Religião e ideologia | objetivos como rito, obra pública, igualdade, expansão |
| Grupo, parentes e facção | de quem é a necessidade que enxerga primeiro |
| Horizonte e medo da fome (`Valor`) | curto ou longo prazo |
| Ofício e vivência | que solução lhe ocorre e que fonte ouve |
| Interesse próprio | o que esconde, o que desvia, o quanto quer ficar no cargo |

- **Aceite.** Mesmo fundo e mesmo momento: dois planejadores diferentes fazem planos diferentes, e dá para dizer qual traço causou. O mesmo planejador com notícia diferente também muda. Bem vital que acabou não perde a vez para um supérfluo muito retirado.
- Depende de RF-2.

### RF-15. Objetivos do fundo: curto, médio e longo prazo
- **Causa.** O plano vale um minuto e trata só de produzir dois bens.
- **Mudar.** Objetivo é: assunto, quanto, até quando, quem propôs e por quê. Nasce de uma falta vivida ou de uma crença. O planejador propõe e a assembleia pode aceitar, trocar ou recusar. Um objetivo atingido cede a vez ao seguinte. Os dez assuntos da especificação do Gemini ficam, cada um ligado ao que o faz nascer e ao que já se pode fazer:

| Assunto | Nasce de | Atos que já existem |
|---|---|---|
| Reserva de comida | fome na seca ou no inverno | roça, depósito, silo |
| Obras e caminhos | carregar demais, chuva, lotação | obras, promessa, patrocínio, vias |
| Escrita e memória | contas que não bateram | casa de tabuletas, aprender letras |
| Roça | safra fraca, solo cansado | plantar, adubar, cercar, canal |
| Troca | falta de algo que o vizinho tem | mercado, mercador, marca |
| Ofícios | peça que ninguém sabe fazer | aprendiz, manual, ferraria |
| Cuidado | doentes, velhos, órfãos | cuidar, poço, previdência |
| Defesa | saque ou ataque | muro, vigia, armas |
| Confiança | desvio, briga, acusação | conferir, reparar, rever regra |
| Terras novas | jazida esgotada, gente demais | explorar, abrir outro fundo |

- **Aceite.** Longo prazo perde a vez quando há fome e volta depois. Objetivo sem ninguém que o defenda some. Os assuntos escolhidos variam entre mundos.
- Depende de RF-1, RF-14. Relacionada: #528.

### RF-16. Pedidos de todo tipo
- **Causa.** Só existe "produza este bem". O pedido aumenta um pouco o valor do bem por 1 minuto e manda cerca de 11% da produção dele ao fundo.
- **Mudar.** RF-7 diz como o pedido viaja; aqui está o que ele pode dizer:

| Parte | Possibilidades |
|---|---|
| Quem | uma pessoa, quem tem tal ofício, quem quiser, um depois do outro em rodízio |
| O quê | produzir, trazer, plantar, replantar, adubar, cuidar da roça, colher, construir, consertar, cuidar de alguém, vigiar, ir ver, contar, conferir, aprender, ensinar |
| Quanto, onde, até quando | uma quantidade, um lugar, um prazo ou "até bastar" |
| Se | qualquer condição de `cond.js`: "se não estiver doente", "se for seca" |
| Em troca de | nada, prestígio, parte do fundo, conta, dispensa de outra obrigação |
| Como se combina | cada um por si, um depois do outro (roça, moinho, pão), todos juntos (muro) |
| Força | pedir, oferecer algo, obrigar; obrigar só com regra aceita e sanção em degraus |

  O pedido não cria ação nova: muda o valor de ações que já existem para quem o ouviu e aceitou. Quem ensina e quem aprende pode ser escolhido para formar escriba, batedor ou ferreiro.
- **Aceite.** Uma cadeia de três pessoas funciona e para quando uma falta. Pedido desagradável sem troca é mais recusado. Metas individuais e do grupo convivem.
- Depende de RF-7, RF-14. Relacionada: #530.

### RF-17. Regras de pôr e tirar
- **Causa.** O racionamento é fixo: 30% do estoque dividido pelos membros. O planejador não cria nenhuma norma.
- **Mudar.** Uma frase só, com a gramática que já existe em `cond.js` e `conduct.js`: **quem · pode, deve ou não pode · pôr ou tirar · o quê · quanto · em quanto tempo · quando · senão**.

  O **quanto** pode ser: um número; parte do que pus; parte do que tenho; parte do que há no fundo; por boca da casa; o que falta para uma meta minha ou do grupo; o equivalente em outro bem.

  Exemplos possíveis, nenhum dado de saída:
  - Quem está saciado e tem mais de 3 de comida deve pôr metade do que passa disso.
  - Ninguém pode tirar mais de 1 concha por minuto, ou o equivalente em outros bens.
  - Quem não pôs nada na safra tira no máximo o que precisa para o dia.
  - Quem foi ferido em combate pode tirar o dobro até sarar.
  - Quem tem semente guardada deve replantar o lote que colheu.

  Faltam poucos fatos em `cond.js`: quanto pus, quanto tirei, meu saldo, estou no exército, estou ferido, há registro do fundo, sou parente de quem cuida. A sanção vai em degraus: aviso, cota menor, multa em trabalho, afastamento por um tempo.
- **Aceite.** A mesma frase serve para fundo com e sem planejador. Toda proibição tem a obrigação espelho. O texto na tela é português comum.
- Depende de RF-5. Relacionadas: #528, #529.

### RF-18. Quanto vale cada coisa: tabela de equivalência

> O formato da linha, a origem escrita e os seis caminhos por onde uma tabela muda a outra estão em `SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md`, seção 52 (TC-8 e TC-9). Vale o que está lá.

- **Causa.** A casa de tabuletas já grava uma tabela de preços (`registro.js`, `engrave`), e quem troca a menos de 650 px a consulta. Mas ela usa todas as trocas do vale, sem saber em que lugar ocorreram, e o fundo não a usa para limitar retirada.
- **Mudar.**
  - Cada linha, como "1 concha = 2 madeiras", tem origem e data: mercado de tal lugar, tempo de trabalho, costume, voto ou escolha do encarregado.
  - Preço passa a guardar o lugar da troca. A casa só conhece o que alguém trouxe.
  - Regra com "ou o equivalente" soma tudo na mesma medida: quem tirou 1 madeira já usou metade do limite de 1 concha.
  - As fichas levam o tempo de trabalho para a tabela, e a tabela serve às fichas.
  - Sem escrita, há só costume para dois ou três bens muito trocados.
- **Aceite.** Tabela velha tem consequência: o que ficou barato some do fundo e o que ficou caro encalha, como nas bolsas de trabalho de Owen. Ninguém programa esse resultado.
- Depende de RF-3, RF-17. Relacionada: #656.

### RF-19. Sem escrita, quase nada disso funciona
- **Causa.** Hoje ficha, plano e rodadas funcionam iguais com ou sem escrita. O pedido do usuário é claro: ficha e rodadas de proposta devem depender da escrita.
- **Mudar.** A dependência é material, e não um número que libera o regime. Ficha é um objeto ou uma linha escrita. Sem madeira riscada, marca de barro ou tabuleta, **não há ficha**: há só a lembrança de quem ajudou, que já existe.

| O grupo tem | Fichas | Plano | Rodadas de proposta |
|---|---|---|---|
| Só fala e memória | não existem | poucas pessoas e bens, os que ele vê; erra muito | uma conversa entre poucos, sobre um bem |
| Talha de madeira | vale simples entre quem deu e quem recebeu; dura pouco e se perde | conta de um ou dois bens | igual, com a conta do que cada um ofereceu |
| Tabuleta e quem saiba ler | conta de cada membro, com data | muitos bens; meta por pessoa | cabe mais gente; dá para comparar uma rodada com a outra |
| Casa de tabuletas com encarregado | passam entre pessoas e entre fundos | equivalência, mapa, recenseamento, conferência | preços guardados de uma vez para outra |

  Fora a ficha, que precisa do objeto, os limites da tabela não são portões. Cada rodada pede juntar as propostas de todos em todos os bens; sem anotar, a maior parte se esquece e o resultado sai errado. Registro que queima, se perde ou perde o encarregado derruba o regime.
- **Aceite.** Duas cenas iguais, com e sem escrita: a diferença de erro, tempo gasto e comida perdida é grande e medida. Grupo que perde a casa de tabuletas volta atrás.
- Vem antes de RF-5. Depende de RF-3.

### RF-20. Casa de registros do fundo, com base mista
- **Causa.** A casa de tabuletas guarda pactos e uma tabela de preços; nada sobre o fundo é consultado.
- **Mudar.** A mesma casa ganha estantes, sem prédio novo no começo (como ela pode crescer até virar casa de administração está em `SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md`, seção 35, peça CO-13): contas; gente (quantos são, quem passa fome, quem está doente, quem não pode trabalhar); equivalências; mapa; obras e pedidos; guerra. E um **mural** de ofertas e procuras, como na loja de Warren.
  - A base do fundo é uma mistura. Para cada assunto, quem decide junta o que ouviu, a talha, a tabuleta, o mercado, a consulta e quem foi ver. O peso de cada fonte é da pessoa e do assunto, e muda conforme a fonte acerta ou erra. Na tela aparece, por exemplo: "contas: 6 partes de tabuleta, 4 de conversa".
  - Manter custa argila, tempo de encarregado e viagem. Sem atualização, a estante envelhece e as pessoas voltam à conversa.
- **Aceite.** Grupos parecidos terminam com misturas diferentes. Confiar só na tabuleta ajuda na média e erra feio quando o lugar muda e ninguém escreve.
- Depende de RF-3, RF-13.

### RF-21. Consultar o grupo
- **Causa.** O voto só escolhe regra ou regime. Não serve para saber o que as pessoas querem.
- **Mudar.** Quem decide e sabe pouco pode perguntar: "o que mais falta?", "comida ou obra?", "quem está sem semente?". Cada um responde pela sua necessidade, cultura e jeito, e pode exagerar. Quem não estava não é ouvido. A resposta é um relato, não uma ordem. O grupo pode votar uma regra que obrigue a consultar antes de aumentar a contribuição.
- **Aceite.** Consulta acontece mais quando a dúvida é grande e há gente perto. Ignorar o resultado custa confiança.
- Depende de RF-13.

### RF-22. Mapa do fundo
- **Causa.** Cada pessoa guarda o que sabe de terra (`a.know`), jazida (`a.spots`) e caminho (`mapMemory`). O conselho com mapa existe em `knowledge.js` e não aconteceu em nenhuma das 30 partidas.
- **Mudar.** Quem planeja junta o que os outros viram, com data e autor, e usa para três decisões: onde buscar, onde construir e para onde expandir. Pode pedir que alguém vá ver um lugar vazio no mapa. Quem achou um lugar bom pode esconder.
- **Aceite.** Coleta e obra vão para pontos escolhidos por algo que alguém viu. Jazida esgotada no mapa velho gera viagem perdida.
- Depende de RF-13, RF-16.

### RF-23. A política do fundo
- **Causa.** O planejador é escolhido por prestígio e laço, sem dizer o que fará. Os cargos do grupo (`polity.js`: ofício e partilha) e o do fundo não se falam, e a ordem do fundo passa na frente sem disputa.
- **Mudar.**
  - Quem quer o cargo mostra os objetivos que defende. Cada um vota pelo que precisa, pela confiança, pelo grupo, pela facção e pela moral.
  - Cargo do grupo e cargo do fundo podem ser da mesma pessoa, de duas que se ajudam ou de duas que brigam. Obedece-se a quem se reconhece mais (`reify.js`).
  - Pactos só sobre o fundo: "eu ponho grão e você guarda", "nossos dois fundos se socorrem".
  - Regras sobre como fazer regras: contas abertas a todos, quem confere não é parente de quem cuida, prazo do cargo, rodízio, como se tira alguém, o que exige consulta. Usam a mesma gramática e valem só se votadas.
  - Chefe, Estado ou templo pode tomar o fundo, e os membros podem tirar o que é seu e sair.
- **Aceite.** Trocar de planejador por divergência de objetivo acontece, e não só por flagrante. Dois cargos em conflito têm consequência visível.
- Depende de RF-14, RF-15. Relacionada: #528.

### RF-24. Quando o fundo não dá conta
- **Causa.** A sobrecarga é uma divisão entre gente e uma capacidade somada por pontos (`C.load`).
- **Mudar.** Não dar conta passa a ser o que se vê: pedidos que não chegaram, relatos velhos, contas que não batem. Aos poucos isso substitui `C.cap`. Há quatro saídas, que alguém pode propor: guardar mais folga; dividir o fundo ou entregar um bem a cada parte; pôr mais escrita e encarregados; criar uma equipe por assunto, como seca ou obra. O aviso urgente de RF-7 pula a fila.
- **O que deve aparecer sozinho**, sem ser programado: chefe que manda em tudo e atrasa tudo; ninguém confere e o desvio cresce; crise sem fim em que só se pensa no hoje; fome que ninguém contou a quem decide; cada um por si quando a regra não é reconhecida.
- **Aceite.** Fundos do mesmo tamanho resolvem de jeitos diferentes. Nenhuma saída é preferida.
- Depende de RF-7, RF-20.

### RF-25. O que cada regime poupa e o que ele custa
- **Causa.** O valor de um regime vem de uma fórmula. Não se sabe quanto tempo ele economiza.
- **Mudar.** Contar em tempo, por pessoa e por fundo: procurar com quem trocar, discutir preço, medir, vigiar, cobrar, reunir, andar à toa, levar pedido, anotar. `custos.js` já mede parte. Quem vota lembra do próprio tempo e da própria comida, e é só isso que pesa na prova (RF-9). Também entra o medo de investir no que depende dos outros: oficina, moinho, canal.
- **Aceite.** Nenhum regime recebe bônus. Um relatório mostra de onde veio a vantagem, por exemplo "menos 40 minutos discutindo preço, mais 25 anotando". Em grupo pequeno, muitas vezes não vale a pena ter regime.
- Relacionadas: #646, #647.

## 7. Ordem e divisão sugerida

| Etapa | O que o jogo ganha | Peças | Sugestão |
|---|---|---|---|
| 1. Ter o que administrar | fundo que recebe e dura; ver como funciona | RF-1, RF-12, RF-25 | Claude 1; Claude 4 |
| 2. Saber | cada um sabe pouco, pergunta, vai ver | RF-2, RF-13, RF-21 | Codex; Claude 4 |
| 3. Anotar | registro lido por alguém; ficha depende dele | RF-3, RF-19, RF-20, RF-4 | Codex; Claude 2 |
| 4. Decidir | planejador com cabeça própria e objetivos | RF-14, RF-15, RF-22 | Claude 1 |
| 5. Combinar e pedir | regras de pôr e tirar, equivalência, tarefas | RF-5, RF-17, RF-18, RF-7, RF-16 | Claude 2; Claude 3 |
| 6. Conferir e disputar | desvio, conferência, cargo, revisão, descontos, quinhão | RF-8, RF-9, RF-6, RF-10, RF-23, RF-24 | Claude 3; Claude 1 |
| 7. Guerra | medidas com prazo | RF-11 | Claude 2 |

Cada etapa já muda algo visível sozinha. As etapas 1 e 2 podem começar juntas. RF-14 pode ser feita logo depois de RF-2, com os três ou quatro objetivos mais simples, e crescer depois. `conselhos.js` fica com uma IA por vez.

## 8. O que não entra

- Índice de escrita como número que libera regime; pesos e percentuais iguais para todos. Os pesos existem, mas são de cada pessoa e aprendidos.
- Tipos de fundo, cinco sistemas e dez eixos como estruturas do código. O que eles fazem está em RF-7, RF-8, RF-14, RF-15 e RF-24.
- Plano com cálculo completo de todos os bens. `harmony` já serve de comparação em teste.
- Um módulo novo para cada autor citado.

## 9. O que mudou no mapa

- As 8 caixas e 16 ligações do Gemini entraram, corrigidas: o que já existe aparece como existente e aponta para o módulo certo; o que falta aponta para a tarefa aberta.
- Caixas novas: relato do estoque, conta única do fundo, regras da conta, separar antes de repartir, pedido levado por gente, conferência do fundo, regra com data para rever, ir atrás de informação, cabeça do planejador, objetivos, tipos de pedido, regras de pôr e tirar, equivalência, ficha com suporte, casa de registros, consulta, mapa do fundo, política do fundo, fundo que não dá conta e custo de cada regime.
- Os caminhos **economia planejada**, **mutualismo** e **civilização redistributiva** passam a sair das mesmas peças: a diferença entre eles vira o que o grupo votou sobre a conta.
- `hereditarias.js`, `velas.js` e `poses.js` ganharam sistema.
