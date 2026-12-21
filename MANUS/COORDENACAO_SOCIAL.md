# Quem decide, quem contribui e quem pode cobrar em Entrevales

Estudo de 17/12/2026. A questão central é como uma mesma comunidade pode compartilhar alimentos, cobrar acesso a uma jazida, negociar com outra aldeia e contestar a pessoa que administra o fundo. A unidade de análise proposta é a relação entre pessoas em torno de uma atividade e de um recurso. Classificar uma aldeia inteira por um único regime esconderia essa coexistência.

## O que a rodada mostrou

Comparei três sementes de 30 minutos com os demais módulos congelados em uma cópia temporária. Contei cada id de pacto visto ao fim de pelo menos um minuto. Os pactos coletivos excluem imposições. Uma observação de mercado corresponde a uma célula classificada durante um minuto. Uma feira duradoura gera várias observações.

| Semente | Pactos coletivos antes → depois | Mercados em célula-minutos | Com menos de duas duplas recentes | População final |
|---|---:|---:|---:|---:|
| x | 2 → 2 | 6 → 6 | 0 → 0 | 58 → 58 |
| h2 | 1 → 1 | 8 → 7 | 1 → 0 | 64 → 64 |
| a1 | 2 → 2 | 7 → 7 | 2 → 0 | 61 → 64 |

O resultado mais seguro é a eliminação de falsos positivos segundo o novo critério. A quantidade de acordos coletivos permaneceu pequena. A diferença de população em a1 já apareceu ao mudar a votação. Em uma simulação com uma sequência aleatória compartilhada, alterar uma decisão também muda sorteios posteriores. Três sementes não permitem atribuir a diferença demográfica à governança.

### O que foi implementado

- Em `social.js`, o representante continua negociando. Cada grupo apura a mesma votação do pacote pelas competências envolvidas. Um tributo em troca de paz requer partilha e guerra. Em teste controlado com quatro eleitores e dois votos favoráveis, o chefe aprovou a paz e o conselho rejeitou o tributo. Um terceiro voto favorável permitiu o acordo. Após rejeição existe espaço para uma segunda proposta classificada pelos ganhos dos representantes.
- O socorro sob norma considera alimento em casa e em mãos, energia e memória de ajuda efetivamente recebida. A lembrança vale no máximo 0,15 ponto e cai pela metade em dez minutos. Uma emergência pode superar a preferência por quem já ajudou. Um favor não cria cobrança automática. Essa escolha só alterou a seleção em exemplos controlados nesta bateria.
- Em `polity.js`, a intensidade acumulada acima de 1,2 passa a exigir duas duplas diferentes na mesma célula nos últimos dez minutos. A→B e B→A contam como a mesma relação. O mercado perde o reconhecimento se uma dupla expira. A mudança também afeta destinos de viagem e atração de assentamentos. Duas duplas podem ser independentes. O critério identifica um ponto de encontro plausível, ainda sem demonstrar concorrência ou formação de preço.
- A distribuição combina ingredientes até 0,8 unidade por beneficiário. O reconhecimento por partilha acompanha a quantidade recebida. Uma tentativa vazia de retribuir o banquete não gera reputação. O teste repartiu 0,1 de fruta e 0,7 de grão para a primeira pessoa faminta, verificou que a segunda não concedeu deferência e repetiu a ação com fundo vazio.

Os limiares são hipóteses de modelagem. Os livros não prescrevem esses números.

## Leitura dos nove documentos

Varredura textual das 2.308 páginas dos arquivos, com leitura seletiva de passagens e comparação com o código. A numeração abaixo conta páginas do PDF a partir de 1. O arquivo 36501 exigiu OCR nas 405 páginas, com falhas de reconhecimento. Alguns documentos são excertos ou têm paginação dupla. As propostas na última coluna são interpretações para o simulador.

| Obra e páginas | Ideia usada na análise | Como pôr à prova |
|---|---|---|
| Gunnar Myrdal, *Economic Theory and Under-developed Regions*, 37–41, 57 | A expansão de um centro pode atrair recursos das margens e também difundir oportunidades. | Em `settleMinute`, medir origem e destino de migrantes, tempo de viagem, ferramentas e alimento por pessoa. Uma estrada pode esvaziar uma aldeia ou tornar seu excedente vendável. |
| Polanyi, Arensberg e Pearson, orgs., *Trade and Market in the Early Empires*, 42, 220, 231, 271, 283–288, 378 | Comércio administrado, troca de presentes e negociação de preço podem coexistir. A redistribuição exige fluxos para um centro e de volta. | Separar transferências por pacto, equivalências administradas e ofertas concorrentes. Um porto de tributos pode ter grande volume sem descoberta de preços. |
| Douglass North, *Institutions, Institutional Change and Economic Performance*, 12, 23, 38, 48, 61 | Repetição, fiscalização e poder de barganha alteram os custos de contratar. | Comparar a troca entre conhecidos e estrangeiros com e sem testemunhas. Descontar custo de verificar qualidade, cobrar e viajar. |
| David Graeber, *Debt*, 21, 99–102, 153 | Ajuda, troca e hierarquia podem conviver. Quantificar e transferir uma dívida muda o vínculo. | Distinguir favor, dívida com prazo e obrigação de posição. Verificar se a morte do credor extingue ou transfere a exigência conforme o acordo. |
| Thomas Schelling, *Micromotives and Macrobehavior*, arquivo ACFr…, 4, 9–10, 17–18 | Cada escolha modifica o ambiente ao qual os demais respondem. Um equilíbrio pode ser ruim para todos. | Repetir o cenário invertendo ordem de agentes e distribuindo notícias com atraso. Separar efeito de vizinhança de preferência cultural. |
| David Graeber, *Toward an Anthropological Theory of Value*, 46–49, 136, 167 | A importância da ação depende da forma de reconhecimento e de seu público. | Comparar doação discreta, festa pública e distribuição de bens comuns. Medir confiança de quem recebeu, autoridade perante testemunhas e custo privado em separado. |
| Elinor Ostrom, *Governing the Commons*, 104, 110, 114–115, 201 | Delimitação de usuários, monitoramento, sanções graduais, recurso e organização em níveis distintos. | Simular usuários de dois grupos no mesmo fundo. Comparar decisões dos usuários locais com decisões dos representantes de ambos e medir conflitos de jurisdição. |
| Marshall Sahlins, *Stone Age Economics*, 203–204, 208–212 | Reciprocidades generalizada, equilibrada e negativa variam com a relação social. A concentração e repartição passam por um centro. | Comparar socorro sem prazo, restituição equivalente e apropriação oportunista por proximidade social, controlando distância física e estoque. |
| Stephen Gudeman, *The Anthropology of Economy*, 32, 42–43, 91–92, 106, 132 | A base comum sustenta relações e produção. Suas fronteiras com aquilo que circula por troca são negociáveis. | Distinguir semente para replantio, reserva de fome, bem cerimonial e excedente negociável, com possibilidade de converter o uso por decisão coletiva. |

## Agenda de experimentos por prioridade

### 1. Separar demanda, prática, expectativa e obrigação

Hoje `raided` pode registrar paz para vítimas e testemunhas. `diffuse` conta essas marcas junto com práticas. Uma agressão pode assim parecer adesão à paz. Também há diferença entre a paz entre grupos e a regra de evitar ataques no próprio grupo.

Registrar a oportunidade, quem presenciou, a resposta possível, o que foi escolhido e a consequência. Separar pedido de proteção, abstenção apesar de oportunidade real e custo aceito para defender terceiro. Contar apoio sobre oportunidades observáveis. Sem oportunidade o estado é desconhecido. O primeiro teste deve confrontar quatro vilas com o mesmo tamanho e frequências distintas de ameaça, cumprimento e intervenção. Mais ataques isoladamente não deveriam provar mais cumprimento.

### 2. Tornar regras mistas compreensíveis para os agentes

Uma cláusula precisa identificar quem obriga quem, ação, objeto, lugar, condição de ativação, prazo, exceções, prova, instância de recurso e reparação. Um pacto estabelece compromissos entre partes. Uma norma requer expectativa social e reação de terceiros. Uma rotina pode persistir sem ambos.

Exemplo de teste: uma família promete parte da colheita, o fundo exige contribuição e uma seca ameaça a semente. Antes da entrega, separar os bens já comprometidos. Distinguir impossibilidade, recusa, dispensa, cumprimento parcial e renegociação. Se a mesma transferência satisfaz duas cláusulas, descontar a quantidade física uma vez. Guardar as duas interpretações apenas quando os termos autorizarem. Medir fome evitada, dupla cobrança, reparações e perda de legitimidade.

### 3. Investigar comércio e moeda em etapas

Em `marketMinute`, participação de bens duráveis nas trocas ainda funciona como sinal de aceitação. Um machado cobiçado para trabalhar pode parecer moeda. A informação sobre aceitação também alcança todos ao mesmo tempo. Medir cadeias A→B→C em que B recebeu um bem e o repassou sem uso próprio. Comparar acumulação final, revenda, pagamento a terceiros e quitação de obrigação. Limitar a expectativa de aceitação à experiência, a testemunhas ou a notícias.

Comparar duas duplas isoladas, uma cadeia de intermediários, um ponto de tributo com equivalência fixa e uma feira com compradores concorrentes. Variar janela de 5, 10 e 20 minutos, deslocar a grade meia célula e juntar locais apenas se houver rota. Medir quantos parceiros alternativos existem por produto, recusas, dispersão de preços líquidos de transporte e persistência depois de retirar o comerciante principal.

### 4. Distinguir redistribuição de extração

Hoje `repay` ainda classifica a retribuição do banquete em `flows.tribute`. Em `allow`, a contribuição é calculada por bem. Quem constrói o fundo com madeira pode não ter direito de sacar comida. Uma distribuição autorizada por liderança usa outro caminho. Esses dois caminhos precisam explicitar quando há dispensa legítima de cota.

Registrar entrada por origem, trabalho, responsável pela alocação, saída por família e reserva final. Comparar regimes de necessidade, contribuição, rodízio e privilégio político sob a mesma quebra de safra. Permitir critérios combinados, por exemplo reservar semente, garantir um mínimo de emergência e ratear só o restante pela contribuição. Acompanhar dias de fome, concentração, saldo retido pelo centro, contribuição posterior e saída dos contribuintes. Uma festa custeada pelo fundo não deve render o mesmo prestígio privado de uma festa paga pela família anfitriã.

### 5. Política interna, diplomacia e captura

O porta-voz ainda controla a pauta. `proposeGroup` exclui propostas que contrariem o interesse privado de um dos representantes antes de ouvir os membros. `Polity.tally` trata ausência de autoridade destacada como maioria simples e aceita empate na assembleia. O consenso usa 80%. Tornar essas convenções visíveis nos relatos.

Testar iniciativa de uma minoria contribuinte, mandato revogável e conselho com conflito de interesse. Comparar voto sobre o pacote inteiro com voto separado sobre cessão de passagem, proteção e pagamento. Medir quantas propostas populares não chegam à pauta, perdas da minoria vencida e deserções após aprovação. Entre grupos, começar com um recurso compartilhado e permitir mediador escolhido pelos dois lados, garantia material e arbitragem limitada ao objeto. Observar se a autoridade sobre a ponte se estende a outros assuntos ou se desaparece após o conflito.

### 6. Verificar se o padrão é emergente

Repetir cada intervenção com as mesmas sementes e controles sem o mecanismo. Usar 30 ou mais sementes como primeira bateria exploratória, guardar a versão dos arquivos e reportar mediana, intervalo e trajetórias extremas. Variar tamanho de população, escassez, custo de deslocamento e mistura cultural separadamente. Remover uma ponte, um mediador ou a maior reserva depois da estabilização. Medir recuperação, reversão e dependência de um único agente. Não ajustar parâmetros para que surja um regime específico.

## Como repetir

### Atualização sobre dominação, política e moeda

As mudanças abaixo são posteriores à primeira bateria deste documento e substituem os diagnósticos de aceitação global, retribuição contabilizada como tributo e registro automático de paz em `Social.raided`.

**Dominação.** A posição descreve o vínculo observado em cada minuto. As categorias podem coexistir e desaparecer. Um agente só sustenta um contrato principal como dependente. O contratante busca pessoas do mesmo grupo em alcance das moradias. A possibilidade de contratar depende de excedente, recursos, confiança, vulnerabilidade e ameaça. A remuneração sai do estoque do contratante. A produção segue pela fila de entrega e concorre com outras obrigações. Um vínculo pode acabar por perda de recursos, distância, ruptura do grupo, atrasos, morte ou fuga.

| Posição observada | Evidência usada pelo modelo |
|---|---|
| Trabalhador assalariado | Contrato com detentor de capital, pagamento e produção entregue após pelo menos duas rodadas |
| Capitalista | Detém ferramentas ou instalações e recebe produto cujo valor estimado supera o custo dos pagamentos em pelo menos um vínculo |
| Guerreiro | Guarda paga com serviço realizado e vínculo persistente |
| Servo | Entrega produto a quem controla recursos em troca de acesso e sustento |
| Senhor feudal | Controla recursos, recebe serviço servil e dispõe de guarda ou autoridade política persistente |
| Nobre | Reúne herança material, controle de recursos, renda recente e posição de autoridade |
| Pessoa escravizada | Capturada após saque presencial bem-sucedido, sujeita a extração sem remuneração e restrição de saída até a fuga ou perda de controle |
| Político | Mantém autoridade em fala, julgamento ou partilha, ou representa o grupo em pacto negociado por pelo menos três apurações |

São aproximações analíticas. Uma reivindicação sobre um recurso pode contar como controle territorial, e o excedente capitalista usa valores subjetivos do contratante. A simulação não estabelece propriedade jurídica de pessoas nem supõe uma sequência histórica obrigatória. O papel de oficiante depende de participação repetida em rituais. As posições ficam na ficha do agente e na análise social.

**Moeda.** Cada pessoa conserva até 48 observações de circulação. A difusão transmite a identidade da transação original, com perda de confiança por distância social, idioma e confiabilidade da fonte. A estimativa combina compradores diferentes, frequência, durabilidade e repasses. Observações perdem metade do peso após nove minutos e expiram aos 24. O preço de uso é comparado ao valor da revenda. Só se marca uma aquisição indireta quando a troca teria falhado pelo critério de utilidade sem esse acréscimo. O repasse precisa ocorrer em até 12 minutos com outra pessoa. A detecção agregada exige dois intermediários e dois destinatários distintos em 20 minutos. Lotes fungíveis são acompanhados por aproximação de estoque e última origem, sem identificação física de cada unidade.

**Normas.** Uma regra inicial de transferência começa com quatro observações equivalentes a apoio de 65%. Esse peso relativo diminui conforme aparecem oportunidades de cumprimento. Normas equivalentes deixam de cobrar em duplicidade. A aplicação territorial tem prioridade sobre a do próprio grupo, seguida da adesão a outro grupo e da regra geral. A memória de adesão influencia a permanência no grupo. Uma agressão testemunhada em `Social.raided` aumenta temporariamente o interesse por paz. Testemunho deixou de valer como voto de cumprimento nessa função.

**Poder de pauta.** Na versão anterior a esta atualização, nos cenários padrão x, h2 e a1 de 30 minutos, 38/160, 1/8 e 32/177 variantes que passariam pela apuração coletiva foram bloqueadas pelo interesse dos representantes. São variantes de termos, inclusive percentuais diferentes do mesmo acordo. A barreira não predominou e foi preservada.

**Verificação.** Execute `node ensaio-instituicoes.cjs 0` para os casos controlados ou `node ensaio-instituicoes.cjs 15 x h2 a1` para comparar grupos com e sem obrigações iniciais. Os campos de posições somam pessoas-minuto, não indivíduos distintos. Os testes controlados utilizam condições construídas para testar possibilidades raras, inclusive captura, fuga e sucessão. Não são estimativas de frequência.

**Rodada longa.** Para repetir use `node ensaio-instituicoes.cjs 60 a1 --natural`. Com 48 agentes iniciais e grupos espontâneos, houve 248 trocas diretas de bens, 113 aquisições motivadas por revenda e 42 repasses indiretos. O indicador de meio de troca ficou ativo em 23 das 60 apurações. Surgiram posições de político, guerreiro, trabalhador assalariado e capitalista. Cativeiro, servidão, senhorio e nobreza foram verificados apenas em condições controladas. Erro contábil máximo de 1,64 × 10⁻¹³. O resultado descreve uma trajetória.

### Ensaios sociais gerais

Na pasta do projeto, `node ensaio-social.cjs` executa os casos controlados. `node ensaio-social.cjs 30 --padrao` roda as três sementes com a configuração atual. `node ensaio-social.cjs 30 --pares` liga e desliga a evolução de normas. `node ensaio-social.cjs 15` inclui escassez e diversidade alteradas. Os números históricos acima dependem da versão dos demais módulos. O arquivo de testes executa as fontes do disco e não recupera versões anteriores.
