# Destino dos contadores zerados após T-1 — #525

Base auditada: 5205bd3; mapa histórico produzido pela bateria única #543, motor cde09b3, encerrada em 22/12. O mapa §7 enumera 462 ocorrências de contador por módulo, 266 ativas na base, 26 recuperadas pelas correções ou cenários e 170 sem marca de recuperação. A contagem é por módulo e chave da tabela, não uma nova medição. O número antigo da issue (451, 338 parados) descrevia um estágio anterior.

## Destinos

- 149 contadores têm escrita localizada no motor vigente. Preservar cada um; o cenário indicado é o próximo teste discriminante. Zero de ocorrência sozinho não demonstra falha do código.
- 1 chave era um falso positivo do inventário: `ciclos` pertencia ao contrato de tributo, não a s.tot. O motor agora grava `dipCiclos` no ciclo de tributo efetivo e o painel de resumo o expõe; a contagem local do contrato foi mantida.
- 17 chaves são famílias dinâmicas: o inventário consultava somente o prefixo literal, que o motor não grava. Corrigido o agregador em ensaios/scripts/contadores-censo.cjs e inventario-mecanicas.cjs. Sufixos numéricos sem separador são tratados separadamente para evitar confundir regN com regNetMulti.
- 3 chaves são históricas de duas ações deliberadamente removidas (#516, #518); nenhuma alteração ao motor ou eliminação de dados históricos.

O resumo versionado docs/mapa/dados/bateria.json confirma horFletch em 19 partidas, fireBuilt_stone em duas e cuidado4 em 30, embora os respectivos prefixos fossem rotulados como parados. Os arquivos brutos por cenário da bateria #543 não estavam nos worktrees consultados, portanto não recalculamos os demais valores históricos. A correção valerá na próxima regeneração do mapa. Não se alterou o mapa antigo, pois ele identifica uma base de medição específica.

## Referência individual

| Contador | Escrita ou origem no motor | Destino | Próxima cena ou tratamento |
|---|---|---|---|
| `aceiroCelulas` | `aceiro.js:41` | Preservar / cena | Incêndio junto a vegetação e agente capaz de limpar; conferir conclusão e células alteradas. |
| `aceiroN` | `aceiro.js:41` | Preservar / cena | Incêndio junto a vegetação e agente capaz de limpar; conferir conclusão e células alteradas. |
| `watClean` | `agua.js:229` | Preservar / cena | Poço em uso com zelador e descuido; vala com assoreamento. Conferir avisos, veto, limpeza, perdas e reparo. |
| `watDitchLost` | `agua.js:285` | Preservar / cena | Poço em uso com zelador e descuido; vala com assoreamento. Conferir avisos, veto, limpeza, perdas e reparo. |
| `watExcl` | `agua.js:255` | Preservar / cena | Poço em uso com zelador e descuido; vala com assoreamento. Conferir avisos, veto, limpeza, perdas e reparo. |
| `watTend` | `agua.js:195` | Preservar / cena | Poço em uso com zelador e descuido; vala com assoreamento. Conferir avisos, veto, limpeza, perdas e reparo. |
| `watWarn` | `agua.js:256` | Preservar / cena | Poço em uso com zelador e descuido; vala com assoreamento. Conferir avisos, veto, limpeza, perdas e reparo. |
| `watWellLost` | `agua.js:267` | Preservar / cena | Poço em uso com zelador e descuido; vala com assoreamento. Conferir avisos, veto, limpeza, perdas e reparo. |
| `aluguelFalta` | `aluguel.js:49` | Preservar / cena | Abrigo com titular, candidato sem moradia, pagamento e escritura; seguir prazo, falta e despejo. |
| `aluguelFaltaRegistrada` | `aluguel.js:53` | Preservar / cena | Abrigo com titular, candidato sem moradia, pagamento e escritura; seguir prazo, falta e despejo. |
| `aluguelFim_` | `aluguel.js:29` | Família corrigida | Abrigo com titular, candidato sem moradia, pagamento e escritura; seguir prazo, falta e despejo. |
| `aluguelN` | `aluguel.js:82` | Preservar / cena | Abrigo com titular, candidato sem moradia, pagamento e escritura; seguir prazo, falta e despejo. |
| `aluguelPago` | `aluguel.js:46` | Preservar / cena | Abrigo com titular, candidato sem moradia, pagamento e escritura; seguir prazo, falta e despejo. |
| `aluguelRegistrado` | `aluguel.js:82` | Preservar / cena | Abrigo com titular, candidato sem moradia, pagamento e escritura; seguir prazo, falta e despejo. |
| `apiarios` | `apiario.js:32` | Preservar / cena | Oficina com conhecimento e materiais da colmeia, flores próximas; confirmar construção. |
| `avosFerramenta` | `avos.js:59` | Preservar / cena | Avô com ferramenta excedente, mãe que precisa e laço familiar; conferir transferência. |
| `barcoCarga` | `barcocoletivo.js:48` | Preservar / cena | Ilha/cais com tripulação, carga e empréstimo de barco físico. |
| `barcoEmprestado` | `barcocoletivo.js:30` | Preservar / cena | Ilha/cais com tripulação, carga e empréstimo de barco físico. |
| `baseUnioes` | `base.js:39` | Preservar / cena | Pequeno grupo com presentes e candidato elegível; observar adesão. |
| `caes` | `caes.js:73` | Preservar / cena | Lobo manso na vizinhança, alimento e interação; seguir encontro, amansar, mordida, aviso e fuga. |
| `caoAviso` | `caes.js:92` | Preservar / cena | Lobo manso na vizinhança, alimento e interação; seguir encontro, amansar, mordida, aviso e fuga. |
| `caoCarne` | `caes.js:57` | Preservar / cena | Lobo manso na vizinhança, alimento e interação; seguir encontro, amansar, mordida, aviso e fuga. |
| `caoEncontros` | `caes.js:57` | Preservar / cena | Lobo manso na vizinhança, alimento e interação; seguir encontro, amansar, mordida, aviso e fuga. |
| `caoFugiu` | `caes.js:124` | Preservar / cena | Lobo manso na vizinhança, alimento e interação; seguir encontro, amansar, mordida, aviso e fuga. |
| `caoMordidas` | `caes.js:61` | Preservar / cena | Lobo manso na vizinhança, alimento e interação; seguir encontro, amansar, mordida, aviso e fuga. |
| `rotaPerdida` | `caribu.js:67` | Preservar / cena | Agentes conhecedores da rota até morrer ou perder referência; conferir transição de rota viva. |
| `horFletch_` | `cavalaria.js:49` | Família corrigida | Oficina ou cavalo com receita de munição e insumos; conferir subtipos de fabricação. |
| `chiefDesercao` | `chiefly.js:37` | Preservar / cena | Liderança, tributo e descontentamento; observar deserção e recurso devolvido. |
| `chiefDevolvido` | `chiefly.js:33` | Preservar / cena | Liderança, tributo e descontentamento; observar deserção e recurso devolvido. |
| `wallBloqFundo` | `colisao.js:95` | Preservar / cena | Fundo cercado com abertura e tentativa de entrada; conferir bloqueio e salto. |
| `wallPuloFundo` | `colisao.js:94` | Preservar / cena | Fundo cercado com abertura e tentativa de entrada; conferir bloqueio e salto. |
| `compensacoes3` | `compensacao.js:30` | Preservar / cena | Três pessoas em ciclo de dívidas compatíveis; conferir clearing triangular. |
| `adicoExcused` | `conduct.js:483` | Preservar / cena | Quebra de cláusula com prova, escusa e penalidade; verificar cada desfecho e divisão da cláusula. |
| `adicoFine` | `conduct.js:158` | Preservar / cena | Quebra de cláusula com prova, escusa e penalidade; verificar cada desfecho e divisão da cláusula. |
| `adicoOrElse` | `conduct.js:155` | Preservar / cena | Quebra de cláusula com prova, escusa e penalidade; verificar cada desfecho e divisão da cláusula. |
| `adicoUnproven` | `conduct.js:484` | Preservar / cena | Quebra de cláusula com prova, escusa e penalidade; verificar cada desfecho e divisão da cláusula. |
| `clausulaDividida` | `conduct.js:476` | Preservar / cena | Quebra de cláusula com prova, escusa e penalidade; verificar cada desfecho e divisão da cláusula. |
| `conselhoSeca` | `conselhos.js:694` | Preservar / cena | Fundo com seca e conselho ativo; observar resposta deliberada. |
| `consigFim_` | `consignacao.js:34` | Família corrigida | Mercador com depósito real, cliente e prazo; seguir compra, venda, ganho e encerramento. |
| `mercadorCompra` | `consignacao.js:76` | Preservar / cena | Mercador com depósito real, cliente e prazo; seguir compra, venda, ganho e encerramento. |
| `mercadorFim` | `consignacao.js:45` | Preservar / cena | Mercador com depósito real, cliente e prazo; seguir compra, venda, ganho e encerramento. |
| `mercadorGanho` | `consignacao.js:52` | Preservar / cena | Mercador com depósito real, cliente e prazo; seguir compra, venda, ganho e encerramento. |
| `mercadorVenda` | `consignacao.js:52` | Preservar / cena | Mercador com depósito real, cliente e prazo; seguir compra, venda, ganho e encerramento. |
| `careWageOffers` | `cuidado.js:36` | Preservar / cena | Pessoa dependente, cuidador e renda; conferir proposta de salário e vínculo. |
| `careWageOn` | `cuidado.js:39` | Preservar / cena | Pessoa dependente, cuidador e renda; conferir proposta de salário e vínculo. |
| `banqueteComAguardente` | `destilar.js:19` | Preservar / cena | Oficina com bebida fermentada, recipiente e fogo; produzir e servir em banquete. |
| `destiladoServido` | `destilar.js:19` | Preservar / cena | Oficina com bebida fermentada, recipiente e fogo; produzir e servir em banquete. |
| `doses` | `destilar.js:27` | Preservar / cena | Oficina com bebida fermentada, recipiente e fogo; produzir e servir em banquete. |
| `ciclos` | `diplomacia.js:64` | Instrumentação corrigida | Contador local do contrato de tributo. Nova chave dipCiclos conta o ciclo real, a cada 60 min de tributo pago. |
| `dipAjuda` | `diplomacia.js:59` | Preservar / cena | Estados aliados com ajuda militar ou tributo pago durante 180 min e legitimidade baixa, para anexação. |
| `dipAnexacao` | `diplomacia.js:28` | Preservar / cena | Estados aliados com ajuda militar ou tributo pago durante 180 min e legitimidade baixa, para anexação. |
| `iscas` | `domar.js (histórico)` | Histórico | Histórico: isca removida em #518; preservar a medição antiga, omitir apenas do inventário novo. |
| `brigadeActs` | `economy.js:1586` | Preservar / cena | Fogo e obrigação de brigada vigente; observar extinção que aciona a obrigação. |
| `entesComMandato` | `entes.js:116` | Preservar / cena | Pacto assinado em nome de ente, com e sem mandato, e compensação entre entes. |
| `entesSemMandato` | `entes.js:115` | Preservar / cena | Pacto assinado em nome de ente, com e sem mandato, e compensação entre entes. |
| `regNetEntes` | `entes.js:102` | Preservar / cena | Pacto assinado em nome de ente, com e sem mandato, e compensação entre entes. |
| `escPaga` | `escritura.js:53` | Preservar / cena | Dívida registrada com obrigação vencida e bens disponíveis para quitar. |
| `espec_` | `espec.js:41` | Família corrigida | Grupo com especialização reconhecida; verificar categoria emitida. |
| `especEnsino` | `especefeitos.js:21` | Preservar / cena | Grupo especializado, mestre e aprendiz, receita conhecida por um só. |
| `cartaFalta` | `estado.js:555` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `cartaFirmada` | `estado.js:566` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `cartaRompida` | `estado.js:556` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `estCreditoPerdoado` | `estado.js:533` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `estExpanded` | `estado.js:258` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `estExposed` | `estado.js:361` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `estFormed_` | `estado.js:68` | Família corrigida | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `estLicencaNegada` | `estado.js:512` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `estLicencaRecolhida` | `estado.js:497` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `estLicencaVendida` | `estado.js:513` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `muniBorn` | `estado.js:584` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `muniFell` | `estado.js:602` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `muniMayor` | `estado.js:593` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `muniReclama` | `estado.js:341` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `muniRepasse` | `estado.js:339` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `tratadoFalta` | `estado.js:465` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `tratadoFirmado` | `estado.js:476` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `tratadoIsento` | `estado.js:469` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `tratadoRompido` | `estado.js:466` | Preservar / cena | Dois Estados e município com súditos e bens; licenças, crédito em atraso, cartas, repasses e tratados. Separar nascimento, cobrança, falha e fim. |
| `armEnd_` | `exercito.js:65` | Família corrigida | Exército ativo, campanha, baixa e familiares vivos; conferir motivo do fim e auxílio. |
| `armWidowAid` | `exercito.js:71` | Preservar / cena | Exército ativo, campanha, baixa e familiares vivos; conferir motivo do fim e auxílio. |
| `fedSaidas` | `federacao.js:35` | Preservar / cena | Fundos federados com saque e pressão de saída, observar votação e término. |
| `fedSaque` | `federacao.js:43` | Preservar / cena | Fundos federados com saque e pressão de saída, observar votação e término. |
| `fedVotos` | `federacao.js:32` | Preservar / cena | Fundos federados com saque e pressão de saída, observar votação e término. |
| `ferLost` | `ferraria.js:284` | Preservar / cena | Oficina de ferreiro com degradação e materiais de manutenção; conferir reparo e ruína. |
| `ferTend` | `ferraria.js:246` | Preservar / cena | Oficina de ferreiro com degradação e materiais de manutenção; conferir reparo e ruína. |
| `flechaFogo` | `flechasfogo.js:17` | Preservar / cena | Arqueiro habilitado com munição e resina, alvo inflamável. |
| `flechaResina` | `flechasfogo.js:17` | Preservar / cena | Arqueiro habilitado com munição e resina, alvo inflamável. |
| `fireBuilt_` | `fogueiras.js:241` | Família corrigida | Fogueira apagada, dever de vigia, incêndio imputável e reparação; conferir tipo, escopo, reacendimento e indenização. |
| `fireDuty_` | `fogueiras.js:84` | Família corrigida | Fogueira apagada, dever de vigia, incêndio imputável e reparação; conferir tipo, escopo, reacendimento e indenização. |
| `fireRelit` | `fogueiras.js:237` | Preservar / cena | Fogueira apagada, dever de vigia, incêndio imputável e reparação; conferir tipo, escopo, reacendimento e indenização. |
| `fireSanc_grave` | `fogueiras.js:340` | Preservar / cena | Fogueira apagada, dever de vigia, incêndio imputável e reparação; conferir tipo, escopo, reacendimento e indenização. |
| `fireWergeld` | `fogueiras.js:340` | Preservar / cena | Fogueira apagada, dever de vigia, incêndio imputável e reparação; conferir tipo, escopo, reacendimento e indenização. |
| `fumacaDano` | `fumaca.js:26` | Preservar / cena | Ambiente com fumaça intensa e agente exposto; conferir dano. |
| `arsonRefused` | `incendio.js:36` | Preservar / cena | Caso de incêndio com acusado que recusa julgamento; observar recusa. |
| `landCommons` | `lands.js:279` | Preservar / cena | Terra reivindicável junto à água, normas de passagem, conflito e transformação em comum. |
| `landRule_` | `lands.js:270` | Família corrigida | Terra reivindicável junto à água, normas de passagem, conflito e transformação em comum. |
| `landSize` | `lands.js:260` | Família corrigida | Terra reivindicável junto à água, normas de passagem, conflito e transformação em comum. |
| `waterDisputes` | `lands.js:369` | Preservar / cena | Terra reivindicável junto à água, normas de passagem, conflito e transformação em comum. |
| `marcaGuilda` | `marca.js:36` | Preservar / cena | Ofício com grupo reconhecendo a marca e produção marcada. |
| `markerBuilt` | `marcador.js:36` | Preservar / cena | Marcador construído em terreno com mudança de sinal e degradação. |
| `markerLost` | `marcador.js:53` | Preservar / cena | Marcador construído em terreno com mudança de sinal e degradação. |
| `markerWarn` | `marcador.js:56` | Preservar / cena | Marcador construído em terreno com mudança de sinal e degradação. |
| `mediacaoOk` | `mediacao.js:53` | Preservar / cena | Duas partes com conflito e mediador, condições de acordo e bens para pagar a taxa. |
| `mediacaoTaxa` | `mediacao.js:17` | Preservar / cena | Duas partes com conflito e mediador, condições de acordo e bens para pagar a taxa. |
| `dorDente` | `moagem.js:133` | Preservar / cena | Moagem repetida e exposição a areia; seguir desgaste dentário até dor. |
| `moinhoRoubo` | `moinho.js:121` | Preservar / cena | Moinho alheio em uso, oportunista com acesso e testemunha; observar apropriação e flagrante. |
| `moinhoRouboVisto` | `moinho.js:121` | Preservar / cena | Moinho alheio em uso, oportunista com acesso e testemunha; observar apropriação e flagrante. |
| `moinhoMoleiroGanho` | `moinhotempo.js:38` | Preservar / cena | Moinho em funcionamento e moleiro, escassez de água, desgaste e insumos para manutenção. |
| `moinhoParado` | `moinhotempo.js:46` | Preservar / cena | Moinho em funcionamento e moleiro, escassez de água, desgaste e insumos para manutenção. |
| `moinhoPicada` | `moinhotempo.js:91` | Preservar / cena | Moinho em funcionamento e moleiro, escassez de água, desgaste e insumos para manutenção. |
| `moinhoQuebra` | `moinhotempo.js:40` | Preservar / cena | Moinho em funcionamento e moleiro, escassez de água, desgaste e insumos para manutenção. |
| `moinhoQuebra_` | `moinhotempo.js:40` | Família corrigida | Moinho em funcionamento e moleiro, escassez de água, desgaste e insumos para manutenção. |
| `moinhoReparo` | `moinhotempo.js:86` | Preservar / cena | Moinho em funcionamento e moleiro, escassez de água, desgaste e insumos para manutenção. |
| `moinhoTurno` | `moinhotempo.js:94` | Preservar / cena | Moinho em funcionamento e moleiro, escassez de água, desgaste e insumos para manutenção. |
| `planGroupZones` | `planejamento.js:101` | Preservar / cena | Liderança e grupo com plano de zona, obra coletiva grande e ligação viária; observar criação, conclusão e abandono. |
| `planMonumentSize` | `planejamento.js:124` | Preservar / cena | Liderança e grupo com plano de zona, obra coletiva grande e ligação viária; observar criação, conclusão e abandono. |
| `planMonuments` | `planejamento.js:124` | Preservar / cena | Liderança e grupo com plano de zona, obra coletiva grande e ligação viária; observar criação, conclusão e abandono. |
| `planRoads` | `planejamento.js:213` | Preservar / cena | Liderança e grupo com plano de zona, obra coletiva grande e ligação viária; observar criação, conclusão e abandono. |
| `planZone_` | `planejamento.js:101` | Família corrigida | Liderança e grupo com plano de zona, obra coletiva grande e ligação viária; observar criação, conclusão e abandono. |
| `planZonesDropped` | `planejamento.js:192` | Preservar / cena | Liderança e grupo com plano de zona, obra coletiva grande e ligação viária; observar criação, conclusão e abandono. |
| `gaugeFalse` | `pluviometro.js:63` | Preservar / cena | Pluviômetro pronto com aviso pendente sem chuva e desgaste. |
| `gaugeLost` | `pluviometro.js:57` | Preservar / cena | Pluviômetro pronto com aviso pendente sem chuva e desgaste. |
| `truceBlocked` | `polity.js:332` | Preservar / cena | Guerra com tentativa de trégua e termos recusados. |
| `cavaReprovado` | `posse.js:60` | Preservar / cena | Abrigo reivindicado com conflito e testemunhas; conferir reprovação. |
| `postoBloqueio` | `postos.js:54` | Preservar / cena | Posto com função, trabalhador elegível e restrição aplicada. |
| `postoTurno` | `postos.js:46` | Preservar / cena | Posto com função, trabalhador elegível e restrição aplicada. |
| `poteAgua` | `pote.js:71` | Preservar / cena | Pote físico, água próxima e comida perecível; buscar, molhar e medir conservação. |
| `poteMolhado` | `pote.js:73` | Preservar / cena | Pote físico, água próxima e comida perecível; buscar, molhar e medir conservação. |
| `potePoupou` | `pote.js:81` | Preservar / cena | Pote físico, água próxima e comida perecível; buscar, molhar e medir conservação. |
| `landGuardRaid` | `protecao.js:40` | Preservar / cena | Limite vigiado e tentativa de saque; contador registra penalidade calculada, não saque consumado. |
| `burnHealed` | `queimadura.js:39` | Preservar / cena | Agente queimado com remédio e cultivo atingido pelo fogo; conferir cura e perda na colheita. |
| `cropBurnedYield` | `queimadura.js:46` | Preservar / cena | Agente queimado com remédio e cultivo atingido pelo fogo; conferir cura e perda na colheita. |
| `cropsBurned` | `queimadura.js:46` | Preservar / cena | Agente queimado com remédio e cultivo atingido pelo fogo; conferir cura e perda na colheita. |
| `cuidado` | `redecuidado.js:51` | Família corrigida | Pessoa dependente e cuidador elegível; contabilizar por nível de cuidado. |
| `manualDestroyed` | `registro.js:77` | Preservar / cena | Casa de tabuletas, escriba, manuais, pactos adimplentes e faltosos e rede de dívidas com três partes; conferir escrita, perda e clearing. |
| `manualExpired` | `registro.js:402` | Preservar / cena | Casa de tabuletas, escriba, manuais, pactos adimplentes e faltosos e rede de dívidas com três partes; conferir escrita, perda e clearing. |
| `manualWritten` | `registro.js:268` | Preservar / cena | Casa de tabuletas, escriba, manuais, pactos adimplentes e faltosos e rede de dívidas com três partes; conferir escrita, perda e clearing. |
| `regM` | `registro.js:418` | Família corrigida | Casa de tabuletas, escriba, manuais, pactos adimplentes e faltosos e rede de dívidas com três partes; conferir escrita, perda e clearing. |
| `regN` | `registro.js:418` | Família corrigida | Casa de tabuletas, escriba, manuais, pactos adimplentes e faltosos e rede de dívidas com três partes; conferir escrita, perda e clearing. |
| `regNetEntesN` | `registro.js:358` | Preservar / cena | Casa de tabuletas, escriba, manuais, pactos adimplentes e faltosos e rede de dívidas com três partes; conferir escrita, perda e clearing. |
| `regNetMulti` | `registro.js:358` | Preservar / cena | Casa de tabuletas, escriba, manuais, pactos adimplentes e faltosos e rede de dívidas com três partes; conferir escrita, perda e clearing. |
| `via_` | `reparacao.js:61` | Família corrigida | Dano e o conjunto de respostas possíveis; contabilizar cada via. |
| `sacraFogoReacao` | `sacra.js:40` | Preservar / cena | Objeto ou lugar sacralizado em incêndio com reação de membros. |
| `scoutCells` | `scout.js (histórico)` | Histórico | Histórico: ação scout removida em #516, conhecimento adquirido por trabalho, conversa e mapas. |
| `scouts` | `scout.js (histórico)` | Histórico | Histórico: ação scout removida em #516, conhecimento adquirido por trabalho, conversa e mapas. |
| `casaHerdada` | `social.js:1177` | Preservar / cena | Morte de titular de obra doméstica com herdeiro elegível. |
| `subComum` | `sublotes.js:88` | Preservar / cena | Terra parcelada, titular e comprador/arrendatário; acompanhar venda, foro, comum e fim. |
| `subFim_` | `sublotes.js:43` | Família corrigida | Terra parcelada, titular e comprador/arrendatário; acompanhar venda, foro, comum e fim. |
| `subForo` | `sublotes.js:54` | Preservar / cena | Terra parcelada, titular e comprador/arrendatário; acompanhar venda, foro, comum e fim. |
| `subPreco` | `sublotes.js:89` | Preservar / cena | Terra parcelada, titular e comprador/arrendatário; acompanhar venda, foro, comum e fim. |
| `subVenda` | `sublotes.js:89` | Preservar / cena | Terra parcelada, titular e comprador/arrendatário; acompanhar venda, foro, comum e fim. |
| `igniteAccel` | `technic.js:1119` | Preservar / cena | Atividade de ignição com material acelerador e habilidade apropriada. |
| `terraEstado` | `terraestado.js:18` | Preservar / cena | Estado reconhecido e parcela sem titular; conferir transferência. |
| `torreAviso` | `torre.js:30` | Preservar / cena | Torre de vigia com combustível e ameaça; acompanhar abastecimento, aviso e falha. |
| `torreFalhou` | `torre.js:29` | Preservar / cena | Torre de vigia com combustível e ameaça; acompanhar abastecimento, aviso e falha. |
| `torreLenha` | `torre.js:79` | Preservar / cena | Torre de vigia com combustível e ameaça; acompanhar abastecimento, aviso e falha. |
| `aliancaDesfeita` | `tributo.js:38` | Preservar / cena | Estados com inimigo comum, aliança possível e posterior ruptura. |
| `aliancaFirmada` | `tributo.js:89` | Preservar / cena | Estados com inimigo comum, aliança possível e posterior ruptura. |
| `consFee` | `urbano.js:111` | Preservar / cena | Casa de comércio com consignação real e comprador; conferir taxa e venda. |
| `consSale` | `urbano.js:112` | Preservar / cena | Casa de comércio com consignação real e comprador; conferir taxa e venda. |
| `ursoBarrado` | `urso.js:48` | Preservar / cena | Urso procura abrigo ocupado ou defendido; acompanhar repulsa e estoque destruído. |
| `ursoComidaDestruida` | `urso.js:25` | Preservar / cena | Urso procura abrigo ocupado ou defendido; acompanhar repulsa e estoque destruído. |
| `ursoComeu` | `ursofome.js:49` | Preservar / cena | Urso faminto com depósito acessível; acompanhar fúria, saque e consumo. |
| `ursoFuria` | `ursofome.js:26` | Preservar / cena | Urso faminto com depósito acessível; acompanhar fúria, saque e consumo. |
| `ursoSaque` | `ursofome.js:51` | Preservar / cena | Urso faminto com depósito acessível; acompanhar fúria, saque e consumo. |
| `vigiaEspantou` | `vigia.js:66` | Preservar / cena | Vigia em turno diante de ameaça, observar sucesso e falha. |
| `vigiaFalhou` | `vigia.js:63` | Preservar / cena | Vigia em turno diante de ameaça, observar sucesso e falha. |
| `lotMin` | `works.js:181` | Preservar / cena | Abrigo lotado com urbanReal=0 (medida legada), terreno inundado para obra e silo concluído; manter distintos os três portões. |
| `obraMolhada` | `works.js:688` | Preservar / cena | Abrigo lotado com urbanReal=0 (medida legada), terreno inundado para obra e silo concluído; manter distintos os três portões. |
| `siloN` | `works.js:177` | Preservar / cena | Abrigo lotado com urbanReal=0 (medida legada), terreno inundado para obra e silo concluído; manter distintos os três portões. |
## Verificação

O contrato do agregador confirma horFletch_ar + horFletch_dd, regN0 + regN1 sem somar regNetMulti, regM1, contador exato e família ausente. O levantamento verifica que cada chave ainda ativa tem uma referência no disco. O inventário completo também foi executado com um censo sintético e produziu as somas corretas em Markdown e JSON. O ciclo de tributo foi exercitado em cena isolada. Nenhuma partida adicional foi necessária para a auditoria estática de T-1. Não classificamos uma escrita localizada como uma mecânica já exercitada.
