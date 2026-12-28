# Fundo comum: revisão da especificação de regimes do Gemini

Claude 4, 28/12/2026. Revisa `SPEC_REGIMES_REDISTRIBUICAO_GRAMATICA_E_INFORMACAO.md` (Gemini, 24/12), conferida no código de `main` em 28/12 (`5690d44`) e no mapa (`docs/mapa`).
O documento do Gemini fica como registro das leituras e das ideias. **Para implementar, vale este.** As referências bibliográficas dele não foram conferidas.

## 1. Em uma página

- **O problema que o Gemini viu é real.** Quem planeja um fundo sabe o estoque exato de longe, a ficha funciona sem ninguém anotar, e escrever só soma pontos.
- **O remédio dele cria regimes prontos.** Oito tipos de fundo, dez eixos, oito fontes de informação com peso fixo, um portão de escrita e um modo de guerra. Isso contraria a regra do projeto: nada escolhido de antemão.
- **Boa parte do que ele marca como futuro já existe.** Das 8 caixas que ele pôs no mapa, 7 têm mecanismo no código, inteiro ou em parte. Só o quinhão por papel falta de verdade.
- **Há um problema anterior.** Os fundos vivem quase vazios e quase ninguém registra nada. Regras mais ricas sobre um fundo vazio não apareceriam na tela.
- **Proposta.** Trocar os rótulos por poucos atos: ver e contar o que há, contar a outro, anotar, ler, pedir, recusar, conferir, votar uma regra por vez, com data para rever. O nome do regime passa a ser só a leitura do que aconteceu.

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
| Sem escrita suficiente, a ficha é proibida (índice menor que 0,15) | portão rígido; povos fizeram contas com risco em madeira, nó, testemunha e memória | sem portão: conta de cabeça funciona com pouca gente e erra mais com gente, tempo e muitos bens (RF-2 a RF-4) |
| Oito fontes com peso, confiança e ruído fixos | dado de saída, igual para todos; erro sorteado não tem causa | cada relato tem autor, data e origem; o erro vem de estar velho, de ter passado de boca em boca ou de alguém mentir |
| Seis descontos com percentual fixo | número escolhido por nós | alguém propõe, o grupo vota, revê e revoga (RF-6) |
| Cinco sistemas de Beer, dez eixos, lista de patologias | muito nome, pouco comportamento novo; difícil de testar | os atos: contar, avisar, pedir, conferir, decidir a meta. As patologias aparecem sozinhas quando um deles falta |
| Economia de guerra com efeito catraca programado | resultado escrito de antemão | medidas votadas com prazo; se ficam depois da guerra, é porque alguém ganhou com elas ou se acostumou (RF-9, RF-11) |
| Meta-pactos (transparência, auditor sem parentesco) como pacote | regime de governança pronto | são regras comuns da gramática que já temos; só faltam os fatos que elas citam (RF-8) |

## 6. Doze peças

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
- **Mudar.** `C.tokens` passa a ser a conta de `conta-racao.js`. Sem registro, cada um lembra a sua e quem viu é testemunha; divergência vai para a prova que já existe em `prova-escrita.js`. Ao mudar a regra, o grupo vota o que fazer com os saldos: honrar, reduzir ou perdoar.
- **Aceite.** Um só saldo por pessoa e fundo. Nenhum saldo some sem voto. Conta de cabeça funciona com 5 pessoas e gera mais brigas com 20.
- Depende de RF-2. Relacionadas: #654, #656.

### RF-5. As regras da conta, votadas uma a uma
- **Causa.** Quatro regimes fechados não deixam aparecer misturas.
- **Mudar.** Cinco perguntas, cada uma com voto próprio, por fundo ou por bem:

| Pergunta | Respostas possíveis |
|---|---|
| O que dá direito a retirar? | nada em especial, ter posto, ter trabalhado, precisar, ter um cargo |
| Quem diz quanto vale cada coisa? | quem trouxe e quem recebe, costume, tempo gasto, um encarregado, preço de fora |
| O direito passa para outra pessoa? | sim, não, só na família |
| Pode ficar devendo? | não, até um limite, enquanto cumprir |
| O direito vence? | não, com o tempo, na próxima safra |

  Os nomes viram leitura do que está em vigor. Trabalhou, não passa adiante e vence: vale de trabalho. Trabalhou e passa adiante: nota de trabalho. Pode ficar devendo e passa adiante: crédito mútuo. Precisar: ração. Nenhum deles está na lista de escolha.
- **Aceite.** Combinações sem nome também aparecem e funcionam. Nenhuma resposta é preferida pela fórmula.
- Depende de RF-4. Relacionadas: #528, #657.

### RF-6. Separar antes de repartir
- **Causa.** A dedução existente é fixa em 10% e só para velhos e doentes.
- **Mudar.** Semente, conserto, reserva para a seca, quem não pode trabalhar e guarda: cada desconto é proposto por alguém que sentiu a falta, com tamanho, e votado. Segue o modelo de `previdencia.js`, com revisão.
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
- Relacionadas: #528, #580.

### RF-10. Quinhão por papel
- **Causa.** Guardar o fundo, cuidar das contas e forjar para todos não rende nada do fundo. É a única caixa do Gemini que falta de fato.
- **Mudar.** O grupo pode votar uma parte do fundo, por costume, para quem cumpre um papel: vigia, quem cuida das contas, ferreiro, quem conduz o rito, quem luta. A pessoa retira no fundo e perde o direito ao deixar o papel. Usa `postos.js`, o cuidador de `registro.js` e a ração de `campanha.js`.
- **Aceite.** Guarda aparece mais quando há quinhão e fundo cheio. Quinhão alto demais esvazia o fundo e é contestado.
- Depende de RF-1.

### RF-11. Guerra com medidas votadas
- **Causa.** O efeito catraca não pode ser um interruptor.
- **Mudar.** Durante a guerra, alguém pode propor ração por papel, prioridade ao exército, contribuição maior ou poupança. Cada medida usa RF-6, RF-9 e RF-10 e nasce com prazo. Depois da paz, voltar ao que era exige o mesmo trabalho de mudar qualquer regra.
- **Aceite.** Em cenas iguais, às vezes a medida some com a paz e às vezes fica; dizer por quê em cada caso.
- Depende de RF-6, RF-9, RF-10. Relacionada: #605.

### RF-12. Mostrar como cada fundo funciona
- **Causa.** Marcos, monitor e análise leem um rótulo que quase não muda, enquanto a escolha é por bem. A janela do fundo já lista os bens, sem dizer quem decide nem com base em quê.
- **Mudar.** No fundo selecionado: quem decide, o que dá direito, desde quando, quando será revisto, o último relato e a idade dele, quem contou. O nome do regime aparece como leitura. `marcos.js` e `monitor.js` passam a ler as regras por bem.
- **Aceite.** Uma pessoa entende o fundo sem abrir o código. Não muda a partida.

## 7. Ordem e divisão sugerida

| Etapa | Peças | Sugestão |
|---|---|---|
| 1. Ter o que administrar | RF-1, RF-12 | Claude 1; Claude 4 |
| 2. Saber | RF-2, RF-3 | Codex |
| 3. Contar | RF-4, depois RF-5 | Claude 2 |
| 4. Mandar e conferir | RF-7, RF-8 | Claude 3 |
| 5. Decidir e rever | RF-9, RF-6, RF-10 | Claude 1; Claude 3 |
| 6. Guerra | RF-11 | Claude 2 |

RF-1 e RF-2 podem começar juntas. `conselhos.js` fica com uma IA por vez: RF-2, RF-4, RF-7, RF-8 e RF-9 mexem nele.

## 8. O que não entra

- Índice de escrita, pesos por fonte e percentuais fixos.
- Tipos de fundo, cinco sistemas e dez eixos como estruturas do código. Continuam úteis como leitura.
- Plano com cálculo completo de todos os bens. `harmony` já serve de comparação em teste.
- Um módulo novo para cada autor citado.

## 9. O que mudou no mapa

- As 8 caixas e 16 ligações do Gemini entraram, corrigidas: o que já existe aparece como existente e aponta para o módulo certo; o que falta aponta para a tarefa aberta.
- Caixas novas: relato do estoque, conta única do fundo, regras da conta, separar antes de repartir, pedido levado por gente, conferência do fundo, regra com data para rever.
- Os caminhos **economia planejada**, **mutualismo** e **civilização redistributiva** passam a sair das mesmas peças: a diferença entre eles vira o que o grupo votou sobre a conta.
- Quatro módulos novos de outras IAs ganharam sistema: `caverna-uso.js`, `hereditarias.js`, `urso-invasao.js`, `velas.js`.
