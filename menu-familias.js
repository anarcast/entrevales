/* Catalogo das extensoes: as familias agrupam controles reais do motor.
   Desligar executa somente chaves que encerram o mecanismo descrito. */
const MenuFamilias=(()=>{
  'use strict';
  const groups=[
    ['decisao','Decisão, trabalho e esforço','Desliga a avaliação explícita de projetos e os custos cognitivos dos hábitos. As atividades básicas conservam seus próprios critérios.',
      'valorProjeto comportamento31',
      'utility=Utilidade dos bens|disutility=Custo do esforço|crowding=Congestionamento|rho=Reprodução do trabalho|comportamento31=Preferências e hábitos|valorProjeto=Valor de projetos|horizonteSeguranca=Horizonte conforme segurança|projetoAberto=Retomar projetos iniciados|escolhaRuido=Variação das escolhas|exploreDrive=Impulso de explorar|opportunityTempo=Tempo de oportunidade|opportunityCost=Custo de oportunidade|loadSlow=Lentidão por carga|loadEnergy=Energia gasta com carga|guardarCarga=Escolha de guardar bens|materialObra=Valor dos materiais da obra'],
    ['lavoura','Lavoura, solo e colheita','Desliga o mutirão agrícola e a escolha de roças; o plantio individual ainda obedece às condições do mapa.',
      'roca mutirao',
      'roca=Roças com vários lotes|rocaK=Escala de trabalho da roça|rocaSac=Limite de sacos da roça|mutirao=Mutirão de colheita|lavouraRisco=Riscos e urgência da lavoura|ripeDecay=Perda de safra madura'],
    ['agua','Água e irrigação','Desliga a construção e manutenção de poços e valas e a medição de chuva.',
      'agua pluvio',
      'agua=Poços e valas|valorAgua=Valor de projetos de água|waterLandBridge=Direitos de água nas terras|wellRules=Regras de uso do poço|wellUsers=Usuários e desgaste do poço|wellPact=Pactos de água|pluvio=Pluviômetros'],
    ['comida','Alimentação e preparação','Desliga planejamento adicional de refeições, conservação em cadeia e moagem com custo corporal.',
      'cookPlan preservationChain moerEsforco moerDor moerAreia graoCru graoDente graoValor moerDia',
      'proteinNeed=Necessidade de proteína|rawLore=Saber de alimentos crus|cookPlan=Planejar refeições|cookNight=Cozinhar de noite|cookMeal=Preparar antes de comer|cookKeep=Reservar ingredientes|moerEsforco=Esforço de moer|moerDor=Dor de moer|moerAreia=Areia e desgaste dos dentes|graoCru=Perda digestiva do grão cru|graoDente=Efeito dos dentes no grão cru|graoValor=Valor do grão cru|moerDia=Moagem em leva diária|moerFarinha=Conservação de farinha|preservationChain=Cadeias de conservação|varal=Secagem no varal|pote=Vasos e conservação|mofo=Mofo nos estoques|racaoCurada=Ração preparada|destilar=Destilação'],
    ['animais','Animais, criação e colheitas silvestres','Desliga cães, cavalos, apiários e os recursos de domesticação acrescentados por estes mecanismos.',
      'caes cavalos apiario domarCorda caribu seda',
      'caes=Cães|cavalos=Montaria e cavalaria|cavalosCria=Criação de cavalos|domarCorda=Domar com corda|pisoteio=Pisoteio de lavoura|posseAnimal=Propriedade de animais|apiario=Apiários|cera=Cera de abelha|ceraFumaca=Uso de fumaça na apicultura|floresMel=Flores e mel|floresSazonal=Sazonalidade das flores|caribu=Caribus migratórios|seda=Seda|resina=Resina'],
    ['cavernas','Cavernas, abrigos e feras','Desliga exploração, entrada em níveis, mineração, riscos e fechamento de cavernas, bem como invasões e armadilhas de ursos.',
      'explorarCavernas dentroCaverna recursosCavernas riscosCaverna armadilhaUrso tamparCavernas ursoInvasao',
      'cavernasEscassas=Cavernas escassas|cavernaPosse=Posse física de abrigos|cavePreparationValue=Valor de preparar abrigo|cavernas=Quantidade de cavernas|cavernasFundas=Número fixo de cavernas profundas|cavernasProfundas=Proporção de profundas|explorarCavernas=Explorar em níveis|dentroCaverna=Entrar na caverna|recursosCavernas=Mineração subterrânea|riscosCaverna=Riscos no fundo|armadilhaUrso=Armadilha de urso|tamparCavernas=Tampar cavernas|ursoInvasao=Invasão de ursos|hibernation=Hibernação de ursos|bearHunger=Fome e saque de ursos|posseCaverna=Reconhecimento do abrigo|portao=Portão e armadilhas da entrada|lodging=Hóspedes e pernoite|aluguel=Aluguel de abrigo'],
    ['obras','Obras, moradia e força motriz','Desliga as extensões de invenção de obras, força motriz, depósitos coletivos de capital e reparo de ferrarias.',
      'obrasNovas forcaMotriz capitalColetivo ferraria silo',
      'lugares=Ficha dos lugares|estantes=Estantes dos cômodos|obrasNovas=Novos desenhos de obras|obrasFuncao=Materiais por função|ambienteObra=Terreno no trabalho de construção|casaClima=Proteção climática das casas|obraSemFundo=Construção sem fundo|margemAgua=Obras afastadas da água|ornSimbolo=Enfeites e símbolos em obras|silo=Silos|capitalColetivo=Capital coletivo|ferraria=Ferrarias|smithyFunding=Financiamento de ferrarias|valorFerraria=Valor esperado da ferraria|idleW=Valor de trabalho ocioso|forcaMotriz=Força animal, água e vento|moinhoTempo=Vazão e desgaste do moinho|moinhoIdeia=Descoberta do moinho|moinhoPosse=Posse do moinho|taxaMoagem=Taxa de moagem|mendTestFirst=Conferir antes de reparar'],
    ['vias','Caminhos, barcos e circulação','Desliga estradas em degraus, barcos coletivos e a construção de cais.',
      'roadLadder barcoComum barcoVela cais',
      'roadLadder=Vias de terra e pavimentação|barcoComum=Barcos coletivos|barcoVela=Barcos à vela|barcoCarga=Carga transportada por barco|cais=Cais e embarque|bridgeWear=Desgaste de pontes|bridges=Pontes iniciais|fords=Vaus iniciais|partidaNaAgua=Posicionamento de fundadores na água|vizinhanca=Vizinhanças e assentamentos|lugarFim=Lugares com fim e fama|mostraLugar=Ver por dentro dos lugares|planning=Planejamento de lugares|zonaLida=Ler zonas construídas|sombra=Buscar sombra e atalhos|sombraArmadilha=Armadilhas em sombra'],
    ['saude','Saúde, clima e envelhecimento','Desliga doenças como obrigação de cuidado, sequelas, sintomas térmicos e medo aprendido.',
      'doentes sequelas thermalStress pavor',
      'doentes=Obrigações com doentes|enfermidade=Efeitos de enfermidade|thermalStress=Estresse térmico|geada=Geadas|sequelas=Sequelas de ferimentos|velhice=Efeitos da velhice|pavor=Medo e fuga|burnInjury=Ferimentos por queimadura'],
    ['familia','Família, reprodução e cuidado','Desliga redes de cuidado, sustento, previdência e ajuda de avós adicionais.',
      'redeCuidado sustento previdencia avos',
      'pyramidKids=Proporção inicial de crianças|lactMin=Duração da amamentação|casamentoHeranca=Herança por casamento|buscaParceiro=Busca de parceiro|court=Cortejo|courtSeek=Procurar para cortejar|courtTrack=Seguir pessoa cortejada|coSleep=Dormir junto|coSleepTie=Laço para dormir junto|acolhimento=Acolhimento|avos=Avós e ajuda à família|avosBens=Bens transmitidos por avós|contasIdade=Contas por idade|redeCuidado=Rede de cuidado|careWage=Remuneração por cuidado|sustento=Sustento dos filhos|previdencia=Previdência|reproSemPortao=Reprodução sem limiar fixo'],
    ['fogo','Fogo, incêndios e fumaça','Desliga fogueiras construídas, aceiros e as extensões de incêndio e sanção por fogo.',
      'fogueiras aceiro fireLevels fumaca fireSanctions warFireReform',
      'fogueiras=Fogueiras|fogoAncestral=Fogueira ancestral com continuidade|valorFogueira=Valor de fazer fogueira|fogSpark=Faísca por minuto|hearthRepel=Repelir feras com fogo|fireTactics=Uso tático do fogo|fireLevels=Intensidade de incêndio|aceiro=Aceiros|fumaca=Fumaça em abrigos|fireSanctions=Sanções por incêndio|arsonTrial=Julgamento por incêndio|arsonNash=Ameaça de incêndio em negociação|warFireReform=Incêndio em guerra|firePacts=Pactos sobre fogo|wergeldFogo=Reparação por morte no fogo|flechaFogo=Flechas incendiárias|fireSkill=Saber acender fogo|velas=Velas e luz'],
    ['combate','Caça, agressão e defesa','Desliga combate reativo, disparos reais e os golpes rápidos. A violência básica continua sujeita às demais regras.',
      'reactiveCombat armasDistancia fastStrike',
      'reactiveCombat=Reação imediata ao ataque|animCombate=Animações de combate|armasDistancia=Arcos e dardos reais|armasCorpo=Alcance físico de mão e lança|miraMovimento=Mira antecipada pelo movimento observado|fastStrike=Golpe rápido|golpeEsforco=Esforço de golpes seguidos|cacaMansa=Reação à presa mansa|fugaFolga=Distância para encerrar fuga|raidOpp=Oportunidade de saque|primeiroGolpe=Primeiro golpe numa agressão|carryRisk=Risco por carga durante fuga'],
    ['guerra','Guerra, patrulha e diplomacia','Desliga exércitos, campanhas, mobilização e diplomacia organizada.',
      'exercito campanha modoGuerra diplomacia',
      'exercito=Exércitos|animExercito=Animações de exércitos|animMarcas=Marcas de acontecimentos e sons locais|campanha=Campanhas militares|modoGuerra=Mobilização de guerra|diplomacia=Diplomacia|warFear=Medo de guerra|warVote=Voto sobre guerra|patrolVote=Voto de patrulha|truceBloodLock=Trégua e dívida de sangue|bloodLock=Dívida de sangue|ports=Portos de comércio|portChoke=Bloqueio de porto|sancoes=Sanções entre povos|groupLandGuard=Guarda de terras do grupo|vigiaMutua=Vigília mútua|vigiaBens=Vigiar bens|torre=Torres de vigia|protection=Protecao mutua inicial'],
    ['terras','Terra, direito e cercas','Desliga terras delimitadas, reconhecimento jurídico, escrituração de título e sublotes.',
      'lands direito cartorio sublotes',
      'lands=Terras delimitadas|direito=Direito reconhecido|cartorio=Cartório de títulos|cartorioGarantias=Garantias de dívida no cartório|sublotes=Compra e arrendamento de sublotes|quinhao=Quinhões de terra|terraEstado=Terra sob Estado|wallBlock=Colisão em cercas e muros|desvioCerca=Desviar de cercas|fenceFund=Fundar fundo junto a cercado|granaryAdvantage=Vantagem de celeiro|guardaBem=Guarda conforme bens|urbanReal=Limite físico de aglomeração|lotacao=Efeitos de superlotação'],
    ['troca','Troca, mercado e mercadores','Desliga consignação, vendedores itinerantes, dívidas de marco comercial e vínculos de troca adicionais.',
      'consignacao consigItinerante marca',
      'consignacao=Consignação comercial|consigItinerante=Mercadores itinerantes|marca=Marcas de comércio|marcador=Marca de bens|tradeFriendship=Vínculos por troca|liquidez=Liquidez para investir|myrdal=Acumulação regional|priceCtl=Controle de preços|licenca=Licenças comerciais|toll=Pedágio|postos=Postos de trabalho|dutyPost=Turno em posto|dutyEstoque=Estoques de posto|monCusto=Custo de fiscalização|measureShared=Medição compartilhada'],
    ['credito','Crédito, poupança e dívida','Desliga empréstimo de entressafra, reparação, seguro e poupança organizada.',
      'entressafra reparacao seguro poupanca credito',
      'entressafra=Crédito de entressafra|credito=Crédito do Estado|creds=Créditos|reparacao=Reparação de danos|reparacaoEncontro=Encontrar para reparar|reparacaoParcela=Pagamento parcelado|compensacao=Compensação|seguro=Seguro mútuo|poupanca=Poupança|poupancaW=Peso da poupança|debtbond=Servidão por dívida|hereditarias=Dívidas hereditárias|hereditariasFreq=Frequência de dívidas hereditárias|escritura=Dívidas escritas|regWergeld=Registro da reparação de sangue'],
    ['fundos','Fundos comuns, conselhos e contas','Desliga os conselhos de produção, contas de ração e reservas mútuas organizadas.',
      'councils contaRacaoReforma contaFundo reserva',
      'councils=Conselhos econômicos|planAggregate=Planejamento com dados agregados|planLag=Atraso dos dados do plano|relatoFundo=Relatos individuais de estoque|buscaInfo=Busca de informação por dúvida|regimePorBem=Regime por tipo de bem|councilRecords=Registros de conselhos|councilBounded=Limites da decisão coletiva|conselhoSeca=Conselhos durante seca|tokenDecay=Retenção das fichas por período|tokenTax=Tributo em fichas|adminFee=Taxa administrativa|fedTokens=Fichas entre federações|fundoDesgaste=Desgaste do fundo|fundoFila=Fila do fundo|fundoGrupo=Fundos de grupo|valorDeposito=Valor de construir depósito|valorColetiva=Valor de obra coletiva|contaRacaoReforma=Reforma de contas de ração|contaFundo=Conta do fundo|racaoConta=Ração por conta|marcaRacao=Marca de ração|aceitaMarcaPropria=Aceitar própria marca|moeda=Unidade e moeda|unidadeConta=Unidade de conta e aceitação aprendida|ration=Racionamento|reserva=Reserva comum|commons=Uso comum|partilhaVoto=Voto sobre partilha|contribution=Contribuicao inicial ao fundo'],
    ['capital','Trabalho contratado, investimento e elites','Desliga especialização de ofício, patrocínio, formação de elites e reinvestimento coordenado.',
      'espec patrocinio elite reinvestSync',
      'espec=Especialização de ofício|especEfeitos=Efeitos de especialização|patrocinio=Patrocínio|patrocinioFunda=Patrocinar fundação de obra|elite=Elites econômicas|reinvestMin=Limiar de reinvestimento|reinvestSync=Reinvestimento coordenado|productionPlans=Planos de produção|canalTrabalho=Canal de trabalho contratado|monitor=Fiscalização do trabalho|watchR=Raio de observação do trabalho|hiddenFlaw=Defeito oculto|reifyEstratos=Reificação dos estratos|reifyUso=Reificação do uso econômico|escala=Escala institucional'],
    ['pactos','Pactos, normas e sanções','Desliga normas ADICO, meta-pactos, composição, reparações graduadas e imitação explícita de normas.',
      'adico meta compose sancaoGrad habitLoop',
      'adico=Gramática ADICO|adicoExcuse=Justificar exceções|langAdicoGate=Requisito de fala para ADICO|clausulaUnica=Cláusula contada uma vez|meta=Meta-pactos|pactoContexto=Pactos pelo contexto|causalPactos=Pactos por causas conhecidas|compose=Compor cláusulas|sancaoGrad=Sanção gradual|danoRegra=Regra sobre danos|livroDanos=Livro de danos|habito=Hábitos|habitoSancao=Sanção por hábito|habitLoop=Ciclo de hábitos|shame=Vergonha pública|thresholds=Limiares de adesão|imprint=Peso dos costumes iniciais|imitation=Imitar vizinhos|prestige=Prestígio na imitação|memoryDecay=Esquecer obrigações verbais|emendas=Emendas de pacto|trials=Experimentação de normas|trialBoost=Peso de experimentação|composeBoost=Peso de composição|noBoosts=Sem impulsos de normas|frameworks=Quadros de normas|thrive=Aprender com prosperidade'],
    ['custos','Conversas, coordenação e negociação','Desliga custos reais de combinar, custo de fala e tempo ocupado negociando; volta aos cálculos básicos.',
      'custosReais falaCusto busyBargain coordCusto',
      'custosReais=Tempo e atos de combinar|custosTroca=Atos de troca e reserva familiar|painelCustos=Quadro de custos, circulação e direito|falaCusto=Custo do entendimento|busyBargain=Tempo ocupado em negociação|coordCusto=Custo de coordenação|tcost=Peso de custos de transação|leverage=Alternativas de negociação|peaceOpportunity=Oportunidade de paz|promessa=Prometer e cumprir|promessaFala=Prometer por conversa|causal=Memória de causas'],
    ['governo','Governo, liderança e instituições','Desliga a emergência de Estado, chefias e tributos próprios destes mecanismos.',
      'estado chiefly bigman tributo',
      'estado=Emergência de Estado|estadoIndice=Índice de formação do Estado|escribasSubditos=Escribas e súditos|estadoProprio=Estado com objetivos próprios|chiefly=Chefias|bigman=Liderança por prestígio|tributo=Tributo|tax=Taxas|tratado=Tratados|carta=Cartas estatais|votoSeparado=Voto por domínio|dividaVoto=Dívidas e voto|fedSaida=Saída de federação|minoria=Minorias|regEntes=Representação de entes|entesMandato=Mandato de representante|sides=Lados institucionais|objetivoAcao=Objetivos por ação|objetivosEV=Objetivos por valor esperado'],
    ['escrita','Escrita, registros e epistemologia','Desliga casas de tabuletas, escrita em degraus, tabuletas avulsas e manuais.',
      'registro escritaDegraus tabuletaAvulsa techManuals',
      'registro=Casas de tabuletas|escritaDegraus=Descoberta gradual da escrita|tabuletaAvulsa=Tabuletas em casa|escritaFacil=Facilidade de escrever|techManuals=Manuais técnicos|knowledgeZero=Saberes técnicos iniciais vazios|epistemology=Limites do conhecimento|escritaRelatos=Leitura de registros e relatos|registrosFundo=Estantes e fontes mistas do fundo|consultaFundo=Consulta aos membros do fundo|knowShare=Partilhar conhecimento|sampleW=Peso da amostragem|descoberta=Descobertas situadas|spots=Saber sobre lugares|explore=Exploração do mapa'],
    ['tecnica','Invenção e combinação de materiais','Desliga ideias adicionais de cerâmica, instalações e processamento em lotes.',
      'clayIdea cozerIdea vasoIdea kilnIdea kilnPull batchProcessing',
      'clayIdea=Ideias com argila|cozerIdea=Ideias de cozer argila|vasoIdea=Ideias de recipientes|kilnPull=Interesse em instalações|kilnIdea=Ideia de forno|tinkerDeviceFix=Escolha entre instalações possíveis|batchProcessing=Processar lotes'],
    ['crenca','Crença, moral e religião','Desliga a reificação e as extensões de moral, religião e árvores de crença.',
      'reify moralTree religTree onto',
      'reify=Reificação|reifyGate=Exigir crença para instituição|reifyReform=Reforma de reificação|reifyPratica=Reificação por prática e compromisso|reifyRegimes=Reificação de regimes e contas|reifyConfianca=Confiança na reificação|moralTree=Árvore moral|religTree=Árvore religiosa|onto=Ontologias|ritoConteudo=Conteúdo dos ritos|heresiaReal=Heresia de fato|sacra=Objetos sagrados|sacraCirculacao=Circulação do sagrado|sacraHist=História de objetos sagrados'],
    ['ideologia','Ideologia e facções','Desliga ideologias, facções e objetivos ideológicos próprios.',
      'ideology ideologicalFactions',
      'ideology=Ideologias|ideologicalFactions=Facções ideológicas|ideologyLanguageGate=Requisito de língua para ideologia|ideolAto=Ideologia em atos|subgrupos=Subgrupos'],
    ['solidariedade','Solidariedade, migração e conflitos sociais','Desliga dádivas adicionais, acolhimento de migrantes, mediação e saída por conflitos.',
      'dadiva migrante mediacao exodus parochial',
      'dadiva=Dádivas|migrante=Migração e acolhida|migranteTruce=Trégua com migrantes|mediacao=Mediação de conflitos|exodus=Êxodo|quotaFission=Fissão por quotas|parochial=Altruísmo paroquial|boycottMate=Boicote de parceiros|dissuasao=Dissuasão de violações|degraus=Degraus de instituições|degrausAltos=Degraus institucionais altos|base=Base comum de recursos|feastFundCredit=Crédito por banquete|reciprocity=Reciprocidade inicial'],
    ['medidas','Medições e diagnóstico','Desliga os coletores opcionais, sem retirar o funcionamento dos mecanismos que observam.',
      'panorama routineStats',
      'panorama=Panorama de mecânicas|routineStats=Medir rotinas']
  ];
  const numbers={
    rocaK:[.75,0,3,.05],rocaSac:[14,1,50,1],ripeDecay:[.06,0,1,.01],pyramidKids:[.45,0,1,.01],
    proteinNeed:[1,0,3,.1],exploreDrive:[1,0,3,.1],escolhaRuido:[1,0,3,.1],warFear:[1,0,3,.1],
    planLag:[0,0,30,1],tokenDecay:[.97,0,1,.01],tokenTax:[.15,0,1,.01],adminFee:[.01,0,1,.01],
    tcost:[1,0,3,.1],coordCusto:[1,0,3,.1],busyBargain:[1,0,3,.1],leverage:[1,0,3,.1],
    reinvestMin:[null,0,10,.05],watchR:[280,20,1000,10],idleW:[.35,0,2,.05],fogSpark:[.003,0,.1,.001],
    hereditariasFreq:[1,0,5,.1],lactMin:[2,0,30,.5],coSleepTie:[.3,0,1,.01],
    poupancaW:[.5,0,2,.05],memoryDecay:[1,0,3,.1],trialBoost:[5,0,15,.1],composeBoost:[4,0,15,.1],
    imprint:[1,0,3,.1],prestige:[1,0,3,.1],sampleW:[0,0,3,.1],bridges:[0,0,10,1],fords:[null,0,20,1],
    cavernasFundas:[null,0,20,1],cavernas:[1,.2,3,.1],cavernasProfundas:[1,0,5,.1],
    wellUsers:[1,0,3,.1],raidOpp:[1,0,3,.1],bridgeWear:[1,0,3,.1],feastFundCredit:[1,0,3,.1],
    fireLevels:[1,0,3,.1],arsonTrial:[1,0,3,.1],clayIdea:[1,0,3,.1],cozerIdea:[1,0,3,.1],
    vasoIdea:[1,0,3,.1],kilnPull:[1,0,3,.1],kilnIdea:[1,0,3,.1],careWage:[1,0,3,.1],contribution:[0,0,1,.05],reciprocity:[0,0,1,.05],protection:[0,0,1,.05]
  };
  const zero=new Set(['adicoExcuse','coSleep','planAggregate','knowledgeZero','cavernaPosse','cavernasEscassas','armasCorpo','noBoosts']);
  const bool=new Set(['fenceFund','planAggregate','noBoosts']);
  const internal={profiles:'Perfis de partida',groups:'Grupos de partida',spawns:'Pontos de partida',terms:'Normas de partida',
    fundRules:'Mapa de regras por fundo',fundOff:'Controle experimental de fundos',dbgDebt:'Diagnóstico interno',dbgInstall:'Diagnóstico interno',
    length:'Propriedade de lista no panorama',slice:'Método de lista no panorama'};
  const families=groups.map(([id,name,warning,off,entries])=>({id,name,warning,off:off.split(' '),entries:entries.split('|').map(e=>e.split('='))}));
  families.find(f=>f.id==='fundos').entries.push(['conselhosEscrita','Contas e propostas com suporte escrito']);
  const fields=[],seen=new Set();
  for(const family of families)for(const [key,name] of family.entries){
    if(seen.has(key))continue;seen.add(key);
    const n=numbers[key],numeric=!bool.has(key);
    fields.push({key,name,tab:'avancado',family:family.id,advanced:true,help:'',...(n?{type:n[0]==null?'optional':'number',default:n[0],min:n[1],max:n[2],step:n[3],unit:''}:{type:'toggle',default:zero.has(key)?numeric?0:false:numeric?1:true,numeric,strictBoolean:!numeric,unit:'?'})});
  }
  function disable(cfg,id){
    const f=families.find(f=>f.id===id);if(!f)return;
    for(const key of f.off){const d=CatalogoMenu.byKey(key);if(d)cfg[key]=d.type==='toggle'&&!d.numeric?false:0}
  }
  function reset(cfg,id){
    const f=families.find(f=>f.id===id);if(!f)return;
    for(const key of new Set([...f.entries.map(e=>e[0]),...f.off])){const d=CatalogoMenu.byKey(key);if(d?.default!=null)cfg[key]=d.default;else delete cfg[key]}
  }
  return {families,fields,internal,disable,reset};
})();
