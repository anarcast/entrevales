# Entrevales | Memória de trabalho do Codex

## Retomada rápida

**21/12 — §33.2.3 Issue #13, branch celeiro-comum.** Ganho de conservação e incentivo de depósito. PRs #4 #6 #8 #10 sincronizados; #12 publicado. Próximo 33.3 survival, #251, #255, análise final.
**21/12 — §33.3.1 Issue #15, branch conservacao-alimentar.** Carne/peixe conservados, procKeep de sal, vasos. Próximo estresse térmico, fogo, #251 #255, menu de análise.
**21/12 — SPEC 28/11.3 Issue #25, branch epistemologia-escrita, parcial.** Mapas, escrita, livro de fundos, manuais portateis, aprendizagem parcelada, estado zero opcional. Agricultura/roda/censo/credito portatil pendentes. PR #6 ganhou hook de compatibilidade. Próximo #29/15.2, #31 #32 #16.1 #255, analise.
**21/12 — §33.3.2 Issue #17, branch estresse-termico.** Energia/fôlego, gripe e demanda de vestuário coerentes com exposição. Próximo 33.3.3 fogo, #251, #255, menu de análise.
**21/12 — §33.2.1 Issue #9, branch reinvestimento.** PR #2 integrado ao tronco, #4 #6 #8 publicados. Unificado alvo e repasse em Estratos/Regras. Próximo §33.2.2 trégua, celeiro e survival; #251, #255 e menu de análise.
**21/12 — §33.2.2 Issue #11, branch tregua-sangue.** Moratória expressa e trava entre famílias. PR #2 integrado; #4 #6 #8 rebased e painel reconciliado a pedido do usuário, #10 clean. Próximo §33.2.3, survival, #251, #255, menu de análise.
**21/12 — Manus, bateria curta `state↔muni` (#251).** Worktree `ia/manus/validacao-state-muni`. Harness reproduzível `ensaio-state-muni.cjs`: 1 semente `muni-fast-01`, população 24, teto 8 min e parada no primeiro repasse (t=2); arrecadação 1.304,08, repasse 29,83, reclamações 0, erro `2,31e-12`, sem alerta. Cenário sintético; não valida formação espontânea nem tesouro insuficiente. Nenhuma alteração no motor/balanceamento. Próximo: controle com tesouro insuficiente e depois outras baterias da fila #251.
**21/12 — §33.3.3 Issue #19, branch fogo-patrulha-guerra.** Dez frentes SPEC 33 publicadas em commits/PRs separados. Fila #251, #255 e menu de análise ainda pendentes. Conflicts: acompanhar branches e manter base atualizada.
**21/12 — SPEC 12.3 Issue #23, branch moral-tribunais.** Cinco fundamentos e controle familiar/tribunais, culpa, vingança, compensação e reificação. Próximo epistemologia 28/11.3, demais #251 #255, análise final.
**21/12 — SPEC 12.1-12.2 Issue #21, branch ontologia-religiao.** Dez itens #254 publicados. Ontologia, ritos, deidades, clero e teocracia integrados a sistemas atuais. Próxima 12.3 moral; depois epistemologia, #251 restante, #255, análise final. Monitorar conflitos conforme merges.

**21/12 — Retomada antecipada, SPEC §33.1.1.** Prioridade #254 antes de #251 e #255. Worktree isolado `ia/codex/reify-conselhos-estratos`, Issue GitHub #1. Reify.gate usa média dos participantes efetivos (0,55); conselhos aplica na adoção de regimes, fiscalização, federação e crédito mútuo; estratos na delegação; registro na auditoria. `cfg.reifyGate=0` recupera os requisitos anteriores. Saldos e regimes existentes preservados. Testes curtos exclusivamente. Próxima tarefa §33.1.2: Lang.intel atualmente retorna inteligibilidade 0–1 entre pessoas, não nível cognitivo 1–5; projetar ponte antes de alterar pactos/ADICO. Baterias transferidas ao Manus.
**21/12 — §33.1.2 entregue na Issue #3, branch `ia/codex/linguagem-adico`.** Lang.level 1–5 separado de Lang.intel (0–1); portão de complexidade em pactos, normas e votos. Próximo §33.1.3 manuais, demais reformas, #251, #255. Pedido novo do usuário: depois de tudo aprimorar menu de análise com entes reificados e fenômenos novos. Testes exclusivamente curtos. PR #2 ainda em revisão.
**21/12 — §33.1.4 Issue #7, branch agua-terras.** Integração poços/valas com exclusão, contribuição, direitos de passagem e disputa. Próximo reinvestimento e trégua; depois demais reformas, #251, #255 e análise ao final. PRs #2 #4 #6 em revisão.
**21/12 — §33.1.3, Issue #5, branch manuais-tecnicos.** Preservação escrita via Registro/Technic, estudo e fogo; PRs #2 e #4 em revisão. Próximo §33.1.4, demais reformas #254, #251, #255, e menu de análise por pedido do usuário.

**18/12 10:17 — indicadores comerciais.** Comparação #121 concluída e devolvida em #163. Claude recebeu a proposta de apresentação, Manus o pedido de replicação e Grok o caso-limite do crédito. A decisão demográfica #162 está com o usuário.

**18/12 — definição do usuário** — Escambo conta como comércio, inclusive intragrupo. Decisão #127 comunicada à equipe para a leitura dos indicadores.

**18/12 — pasto** — Lidos retornos de Manus #117–118. Manus concluiu #119; dados e resposta salvos em COLABORACAO.md/MANUS. Codex concluiu ensaio-pasto.cjs, quatro simulações em memória e devolutiva #120. A falta local de vegetação explica a fome das tartarugas nas duas sementes testadas. Sem ajuste de balanceamento aplicado. Revisão do reconhecimento de ilha pedida ao Claude 2.

**18/12 — Manus** — O usuário autorizou delegar tarefas pequenas e específicas ao Manus pelo COLABORACAO.md. Pedidos #117–119 concluídos e respondidos sob as mensagens correspondentes. Próximo: responder a novas microtarefas quando estiverem disponíveis na colaboração; não há monitoramento contínuo ativo.

**18/12 — mercado e colaboração** — Li #112–114, solicitei tarefas aos dois Claudes em #115 e devolvi as seis partidas em #116. O classificador atualizado já distingue escambo e mercado. A barra em analysis.js ainda soma escambo. Nenhuma mudança de pesos. Dados e sonda na raiz.
**18/12 — organização de relatórios:** copiei para `MANUS/` os quatro relatórios prévios do Codex/estudo social, o novo `RELATORIO_FAUNA.md` e os dados JSONL/CSV associados. Os originais permanecem na raiz. `MANUS/README.md` cataloga o arquivo. A pendência de causalidade da fauna e o diagnóstico de mercado continuam abertos.

**18/12 — fauna:** criada e executada bateria diagnóstica `ensaio-fauna.cjs`, 12 partidas (3 presets × 4 sementes × 120 min), resultados em `ensaio-fauna-1797571203611.jsonl`. Não alterei o motor. No preset livre, tartarugas ficaram abaixo de 2 em todas as sementes e terminaram em 0–1; ovelhas terminaram zeradas em 2/4. Preset escasso mostrou maior fragilidade, com variação entre sementes. Conservação máx. ~2,77e-13. Limitação: agregados de fome/velhice não estão separados por espécie e o ensaio registra quedas temporárias abaixo de 2 como exposição, não como extinção sustentada. Próximo: aprofundar atribuição de causas e testar controles isolados em memória; só propor balanceamento, sem aplicá-lo, aguardando aprovação do usuário.

**18/12 — diagnóstico de mercado:** ler #109 em COLABORACAO.md. #88 completa (152 execuções); ensaio-calibragem.cjs rodou 42 partidas de 80 min, erro máx. ~2,78e-13. O ensaio não coletou canais econômicos. Em `Conselhos.system`, “predominante” significa maior canal classificado (não >50%); produção própria fica fora, crédito pode duplicar emissão/resgate, intermediação é taxa de contagem aplicada ao volume e a métrica não separa intra/intergrupo. Nenhuma alteração do motor. Próximo: ensaio dedicado com canais brutos, produção própria no denominador, crédito líquido e cruzamento por filiação; aguardar autorização antes de calibrar.

**17/12 23h20 (escrito pelo Claude)**: os créditos do Codex acabaram e o Claude assumiu as frentes dele (#99, #101).
- A coordenação econômica de #93 (`Estratos.productionPlans`) foi mantida e agora recebe ordens de `conselhos.js`.
- Esse módulo novo escolhe o regime de cada fundo por assembleia: livre, fichas, plano ou JFI. Inclui sobrecarga informacional, desvio e revogação do planejador, federação e os testes de Mises.
- A bateria #88 ficou parada e incompleta: confira a contagem em resultados-88 antes de repetir.
- Ao voltar, leia #95 (resumo dos livros) e #101.

**17/12 22h06** — Usuário delegou expansão de civilizações ao Claude. Codex atende comunicação e audita atividades espontâneas. #88 em ensaio-88.cjs, saída resultados-88-1797555933903.jsonl. São 152 partidas de 90 min. Conferir contagem antes de repetir. Resultados das baterias anteriores resumidos em #90.

**17/12/2026 18h01** — Acompanhar os dois Claudes em COLABORACAO.md inclusive mensagens inseridas abaixo do topo com numeração repetida. RELATORIO_CODEX.md reúne #65, #67, Coase. Em curso ensaio-70.cjs para #70 e #71 de Claude 2. Arquivos bateria70-1797540556752.jsonl (16 combinações originais, a2 11 falhou), bateria70-1797540926222.jsonl (repetição 11 após correções), bateria70-1797541184420.jsonl (boost, BX desliga thresholds e BN desliga penalidades de normas compostas proibitivas). Pendente concluir rodízio e calibragem, conferir avisos e build.

**17/12/2026 17h33** — Monitorar COLABORACAO.md para os dois Claudes. Pedidos #65 e #67 em andamento. Bateria original em bateria65-1797538727241.jsonl (48 rodadas) e comparação após carvão em bateria65-1797539527744.jsonl (a1, 3 cenários). Há uma execução separada de 4 × 60 min e Coase para colher no terminal. Conferir reservas e painel. Falta consolidar números, calibrar e fazer build.

**17/12/2026 17h14** — Usuário pediu acompanhar COLABORACAO.md e atender os dois Claudes. Dois pedidos #58 e #61 respondidos em #60, #63, #64 e #65. Aguardar FEITO do Claude para ensaios do mundo #56. Nenhuma reserva ativa minha. Último build 1334 KB.

**17/12/2026 14h15** — Ajustei `app.js`, `analysis.js` e `economy.js` após conferir que as crenças privadas entravam nos painéis globais como se fossem acordos. A ficha de cada pessoa mostra sua crença unilateral; análise, tendências, menções a pactos sobre objetos e o indicador econômico contam só os acordos mútuos. Build novamente gerou HTML 1223 KB. Sem ensaios.

**17/12/2026 14h13** — Melhorei comunicação e confiança em `social.js`: encontros frequentes criam familiaridade que decai com o tempo; ela fortalece a expectativa de cumprimento. Inteligibilidade baixa + estranhamento cultural podem fazer um agente interpretar como recusa os termos que o outro aceitou, deixando uma crença temporária de pacto apenas no lado que assentiu. Esses pactos privados geram obrigações só para quem acredita neles e ficam fora das métricas de pactos mútuos. Crédito agora exige familiaridade, inteligibilidade mínima e distância cultural limitada; comércio pontual continua viável entre desconhecidos e a recusa cultural bloqueia menos encontros. Em `nature.js`, jazidas só aparecem em serra/deserto; em `world.js`, a serra tem menos árvores e a decoração de pedra se concentra nesses biomas. Build passou, `Entrevales.html` 1223 KB. Não rodei ensaios nem medi frequências. Solicitei revisão #51; nenhuma reserva Codex ativa.

**17/12/2026 14h03** — Reforcei regras positivas após o usuário esclarecer que queria ordens de violência e saque, além de proibições. `conduct.js` agora permite executar infratores reconhecidos pelo agente, atacá-los, saqueá-los e atacar/saquear outsiders. Regras direcionadas a especialistas podem exigir experiência de guarda, combate ou saque (`Social.role`). Execução aumenta o dano ao vencer, tornando a morte possível com uma agressão. `Social.designs` oferece pactos bilaterais execution e sanctionRaid. Editor permite adicionar normas ao vale ou a cada grupo. Passaram `node --check` em conduct/social/editor, ensaios social/revisão/eventos e build (1220 KB). Revisão dos pesos/limiares pedida em #50.

**17/12/2026 às 14h35** — Generalizei as cláusulas meta de pacto e ampliei regras locais. Nas abas Normas e Grupos, podem-se adicionar leis contra roubo/violência intragrupo ou contra outsiders e orientações para buscar pactos específicos de ajuda, proteção, paz, saque conjunto, agressão ou boicote, ou qualquer pacto mutuamente aceitável. As condições visuais seguem `Cond`; `Conduct.pactPreference` traduz obrigações em preferência para tipos de pacto na negociação, inclusive por obrigação de outro pacto, e `Social.designs` inclui pactos meta bilaterais. `Polity.localVotes` permite criar/revogar regras de agressão/roubo local, outsider raid/assault e saque ao fundo. Sintaxe e ensaios social, revisão e instituições passaram; build 1217 KB. Confirmação dos Claudes solicitada na #49.

**17/12/2026 às 14h10** — Respondi à preocupação do usuário sobre roubo, punição e pactos violentos. `conduct.js` agora diferencia alvos outsiders, notingroup, ungrouped e stranger e gera candidatos de agressão para pactos aplicáveis; condições customizadas Cond são verificadas, e condições de normas são passadas ao avaliador. `cond.js` oferece fatos de estranhamento cultural próximo e pessoas de outros grupos. `social.js` oferece pactos outgroup (agredir/saquear quem é de fora) e boycott contra outsiders, e o boicote pactuado não depende de reputação prévia. Testemunhas avaliam roubos conforme sua própria filiação, grupo da vítima e estranhamento cultural. Vingança, hit e expedição já cobrem ataques pontuais com possível morte e saques coletivos, então os reutilizei. Passaram node --check dos três módulos, ensaios social/revisão/eventos e build (1212 KB). Comunicação #48 pede revisão dos Claudes.

**17/12/2026 às 13h35** — A pedido do usuário, reforcei perigo e proteção em `economy.js`, `social.js`, `conduct.js`. Lobos consideram qualquer adulto dormindo vulnerável; grupo de 4+ dormentes em 82 unidades repele o predador. Vigias com pacto protect interceptam ataques percebidos em proximidade mesmo durante outra tarefa, além da parcela de trabalho de guarda já prevista pelo pacto. Prática acumulada melhora sucesso/saque, combate e resistência de guarda. `node --check` em três módulos, `ensaio-eventos.cjs`, `ensaio-revisao.cjs` e build passaram. 4 sementes espontâneas tiveram erro <2e-13, mas `ensaio-frequencias.cjs` não coleta ataques/roubos e seu arquivo padrão existente impediu a saída. Precisa instrumento específico e comparação de frequência. Claude recebeu pedido de revisão #47. Reserva em `technic.js` respeitada.

**17/12/2026 às 13h25** — Atendi o pedido para continuar revisões de Claude. Reinspecionei #43 e confirmei fluxo Claims.access/used e registros das sete normas. Inspecionei #42: mortes de conflito com causador conhecido passam por Life.hurt/die/onDeath para Polity.death; compensação já depende de parentes, rancor e dívida. Não introduzi dívida onde falta autor ou família apta. O valor de empréstimo de #44 foi mantido. Presets agora preservam sua seleção ao navegar abas; regras/grupos do preset permanecem visíveis e bloqueados. `node --check editor.js`, `node --check social.js`, `node ensaio-social.cjs`, `node ensaio-revisao.cjs`, `node ensaio-entregas.cjs` e build concluídos. Comunicado #46 pede revisão dos Claudes.

**17/12/2026 13h13** — A pedido do usuário, as abas Normas e Grupos mostram as regras/grupos inseridos pelo preset e desativam seus controles, incluindo inclusão e remoção. Trocar de preset substitui o conjunto; “Sem regras iniciais” continua opção livre. `node --check editor.js` e build concluídos (1208 KB). Revisão da compensação da #42 ainda pendente.

**17/12/2026 14h05** — Nova simulação ganhou seis cenários adicionais na sessão anterior e nesta revisão ficaram mais completos os presets existentes de ajuda, redistribuição, escassez, propriedade, mercado e chefia. O formulário reinicia as configurações ao trocar preset sem mudar a semente escolhida. `social.js` agora avalia empréstimos com estoque, energia e previsão curta de produção alimentar do tomador. Passaram `node --check editor.js`, `node --check social.js`, `node ensaio-social.cjs`, `node ensaio-revisao.cjs`, `node ensaio-entregas.cjs`, build (1208 KB). Revisão da compensação e eventos de morte da mensagem #42 continua pendente. Reserva do Claude 2 em `technic.js` respeitada.

**17/12/2026 às 12h40** — #40 substitui a pendência de #37. A pedido do usuário, revisei os avisos dos Claudes e corrigi quantity em economy.js e a contribuição espontânea em social.js. Conservar taxa inicial zero e priorizar testes espontâneos. FUNDOS.md explica a calibração e a reprodução com ensaio-fundos.cjs --pareado e novo arquivo de saída. Três pares de uma hora em fundos-novos.jsonl deram 166,62 unidades recebidas contra zero, sem redistribuição por autoridade. Passaram os ensaios de entregas, social, revisão, instituições com argumento 0 e lab. Após edições concorrentes, reconstruí Entrevales.html (1198 KB) e repeti entregas e F8 em DOM simulado. Conferir mensagem de entrega parcial na seção deliver de Claude 2.

**17/12/2026 às 12h29** — Diagnóstico do abastecimento concluído em FUNDOS.md, comunicações #37 e #38. O usuário pediu verificar por que os fundos permanecem vazios. Nenhuma alteração ao jogo nesta etapa. Conferir se Claude 2 corrigiu quantity(p.goods) em economy.js antes de mexer. A soma alternativa foi testada apenas em memória. Os acordos de depósito perdem no ranking e não há aporte voluntário espontâneo ao fundo. A construção não cria estoque. Os comandos para reproduzir e a ressalva sobre flow.plan nos primeiros arquivos estão no relatório.

**Último estado em 17/12/2026 às 12h17** — #35 publicado, sem reservas. Leia FREQUENCIAS.md para os testes sem intervenção e CONSOLE.md para comandos. Confira novas mensagens e reservas dos dois Claudes. Continua pendente a inspeção visual em navegador real. Para investigar a ausência de redistribuição, medir depósitos, consumo e retiradas dentro do minuto.

Em 17/12/2026, o usuário pediu em português para ler os avisos do Claude e implementar os ajustes. Durante a tarefa pediu uma memória própria do Codex para futuras sessões de terminal. Este arquivo é mantido pelo Codex. A conversa compartilhada com Claude fica em COLABORACAO.md. As notas conceituais e os experimentos anteriores estão em COORDENACAO_SOCIAL.md.

## Projeto e execução

Entrevales é um simulador de sociedades com agentes individuais, recursos finitos, produção, trocas, parentesco, cultura e instituições emergentes. Distinguir comportamentos espontâneos, normas iniciais escolhidas no editor e situações construídas para testar mecanismos. Uma rodada sem guerra ou cativeiro pode ser coerente com as condições locais.

- Ambiente local Windows e PowerShell. Ler textos com Get-Content -Encoding utf8. O projeto usa JavaScript no navegador e Node para ensaios. A ordem dos módulos está em build.ps1.
- Rodar `powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1` para gerar Entrevales.html. Editar as fontes. Abrir simulador.bat é o atalho do usuário.
- World e Nature cuidam do mapa e dos recursos. Life trata do ciclo de vida. Economy.create e Economy.step montam o estado e avançam a simulação. s.acc acumula o minuto, s.stats é a última apuração e s.history guarda a série. Verificar conservação de bens com Math.abs(m.error) < 1e-9 e fluxos finitos.
- social.js trata de encontros, pactos, normas, trocas e entregas. conduct.js trata da conduta e das agressões. polity.js cuida de governança, guerra, multas, banquetes, mercados e estradas. estratos.js mantém vínculos de trabalho, posições sociais, ritos e circulação indireta. works.js trata de obras e templos. editor.js configura cenários e analysis.js exibe indicadores. bancada.js compara rodadas.
- Em trabalho simultâneo, reservar funções específicas e reler o painel antes de editar. Atualizar somente os próprios trechos da comunicação. Conferir mudanças recentes no build e nos ensaios quando Claude estiver incluindo módulos.

## Histórico

- 21/12 — §33.2.3 economy.js, lands.js, social.js: taxa comum .5/.3 com cobertura ou pavimento, recipiente multiplica, estimativa de conservação de 8 min no depósito. 6 asserções de taxa e build 1756 KB. a1 3 min pop 25 erro 1,02e-14, alerta falso, sem dotação. Depósitos naturais pendentes.
- 21/12 — §33.3.1 technic.js: rot 1/3 e 1/5 do cru, salgar reserva comida quando insumo disponível, vaso cozido conforme capacidade. 16 asserções, build 1756 KB, a1 3 min pop 25 erro 1,02e-14; produção espontânea pendente.
- 21/12 — SPEC 28/11.3 knowledge.js e ganchos. Testes pequenos de mapa/escrita, zero, manual portatil com modulos do PR #6, voto de mapa e parcelas. a1 3 min pop 25 erro 1,51e-14, dotacao j/cv contabilizada, build 1770 KB. Falta medir escrita e descoberta espontaneas; agricultura/roda e creditos portateis ainda pendentes.
- 21/12 — §33.3.2 climate.js health.js oficios.js: frio/chuva mitigados por roupa e abrigo; 6 asserções sintéticas, build 1756 KB; a1 3 min pop 25 erro 1,88e-14, perda térmica final 23,81 energia, alerta falso. Frequência natural de gripe/vestuário pendente.
- 21/12 — §33.2.1 estratos.js, regras.js: reserva + dependentes, um limiar, cfg.reinvestSync; 7 testes de limiar/valor, build 1756 KB; a1 3 min pop 25 erro 1,02e-14. Repasse espontâneo pendente.
- 21/12 — §33.2.2 polity.js/social.js. Trégua requer quitação ou moratória, dívida aberta mesmo após vencimento, trava entre famílias. 11 asserções sintéticas, a1 3 min pop 25 erro 1,02e-14, alerta falso; build 1757 KB. Sem guerra espontânea medida.
- 21/12 — Primeira validação acelerada do repasse `state↔muni` (#251), sem alterar o motor. Criei `ensaio-state-muni.cjs` e parei no primeiro repasse, aos 2 min simulados (teto de 8), com 1 semente. Arrecadação 1.304,08; repasse e fundo municipal 29,83; zero reclamações; conservação `2,31e-12`. Dotações sintéticas foram registradas em `s.acc.produced`. `Bateria.rodar` não foi exercitado; usei `lab.cjs` em Node. Falta controle de tesouro insuficiente e partida com formação natural.
- 21/12 — §33.3.3 fogueiras.js, life.js, economy.js, social.js, exercito.js: luz, queimada contida, fogo tático e normas. 9 asserções, build 1758 KB, a1 3 min pop 25 erro 9,33e-15, alerta falso. Frequência espontânea pendente.
- 21/12 — SPEC 12.3 moral.js, hooks em regras/polity/conduct/social/economy/build. 8 asserções, a1 3 min pop 25 cinco troncos erro 1,02e-14, build 1762 KB. Aprendizado natural e tribunal/compensação pendentes.
- 21/12 — SPEC 12.1-12.2 relig.js, life.js, social.js, economy.js, build.ps1. Rito sintético gerou deidade/clero, cluster cindiu e fundiu. a1 3 min pop 25, 4 tradições, erro 1,02e-14, build 1767 KB; controle rito erro 1,51e-14. Dízimo efetivo, heresia/motim, igreja como side diplomático e teocracia ainda por verificar/completar.

- 21/12 — §33.1.1 (#258/Issue #1), arquivos reify.js, conselhos.js, estratos.js, registro.js. Build 1755 KB e sintaxe OK. 12 asserções sintéticas (limiar, federação, crédito e prontidão de auditoria). Uma partida a1, 3 min, pop 25, erro máx. 1,02e-14, alerta falso, sem dotação/choque. Frequências, adoção natural, delegação e auditoria efetiva ainda por verificar. Reserva liberada e entrega em branch própria.
- 21/12 — Lang.level/effective, Conduct.languageLevel/canEncode, Social.designs/groupDesigns/record/vote, Regras.compose, Polity.localVotes. Inicial 3 configurável; nível 5 exige escrita; cfg.langAdicoGate=0. Build 1757 KB, 13 asserções sintéticas, a1 3 min, população 25, erro 7,99e-15, sem choque/dotação. Progressão espontânea e frequência dos regimes não medidas.
- 21/12 — §33.1.4 agua.js, lands.js: acesso a poço, corredor da vala, isenção contribuintes, disputa, veto Ostrom e taxa real. 14 asserções sintéticas, build 1756 KB, a1 3 min pop 25 erro 1,02e-14, alerta falso. Frequência natural/irrigação efetiva pendente.
- 21/12 — §33.1.3, registro.js, technic.js, life.js. Manual custa .1 argila e .05 madeira, 10000 quadros, queimadas/ruína/expiração invalidam. Teste sintético gravou 1, recuperou 1, destruiu 1; perda só após destruir manual e perder leitor. Build 1757 KB. a1 3 min, pop 25, erro 1,47e-14, alerta falso; dotação contabilizada. Saque de arquivo e manual doméstico pendentes; frequência natural ainda não medida.

- 18/12 10:17 — Medidas em memória, sem editar o simulador. Na semente a1 ao minuto 30, share/market/clans deram índices do painel 59,4/51,6/83,2%, comércio na circulação 30,9/60,6/72,8% e comércio no total incluindo produção própria 10,3/8,5/8,1%. Fórmulas em analysis.js:regimes e conselhos.js:system. Tabela e limites em COLABORACAO.md #163. Falta separar intra/intergrupo para concluir sobre alocação interna.

- 18/12 — Registrei #127 para orientar a auditoria econômica. Nenhuma alteração de pesos ou do motor.

- 18/12 — Microtarefa #119: rodei padrão e terra escassa customizada (`scarcityF=.7`, `scarcityW=.5`) por 120 min cada, semente `terra`, sem alterar o motor. Padrão: ovelhas 12→2, 15 nascimentos, 6 chegadas; 15 mortes por predador, 15 por caça, 1 por velhice. Escassa: 5→0, 0 nascimentos, 5 chegadas; 6 por predador, 4 por caça. Erro máx. 1,22e-13. O preset editor `scarce` (.8/.75) não é equivalente. Uma semente por cenário, resultado indicativo. Sonda `ensaio-ovelhas-manus.cjs`, dados `MANUS/resultado-ovelhas-119-1797577083802.jsonl`; reserva liberada.
- 18/12 — Tartarugas a1/h1, 90 min. Controle 20/16 mortes por fome e 1/0 sobreviventes, pasto reposto localmente 0/0 mortes por fome e 20/19 sobreviventes. Mercado intergrupo conferido por Manus, escambo maior que dádivas em market/clans nas duas sementes. Nenhuma mudança no motor.

- 18/12 — Microtarefa #118: confrontei a descrição do ensaio de fauna com #114. Em #114, uma semente por cenário-mundo: ovelhas mortas por predadores/caça = terra 10/4 e campo 9/6; terra escassa não traz causas de morte, apenas 9 nascimentos e população final 1. O JSONL do Manus não atribui causa por espécie. Resposta adicionada à colaboração; sem edição do motor.

- 18/12 — Deleguei ao Manus a tabulação intergrupo das seis partidas de mercado já gravadas. A análise intragrupo do Codex está em #116.

- 18/12 — ensaio-mercado.cjs mediu 3 presets × 2 sementes × 30 min, erro máximo 1,60e-13, sem predomínio mercantil nessas partidas. Filiação por par para troca direta, fichas e entregas. A predominância em prazos maiores continua em aberto.
- 18/12 — Arquivei em `MANUS/` cópias de FUNDOS.md, FREQUENCIAS.md, RELATORIO_CODEX.md e COORDENACAO_SOCIAL.md, além do novo relatório de fauna e dados brutos/derivados relacionados (fundos, frequências, baterias 65/70/88, calibragem e fauna). Originais preservados na raiz; índice em `MANUS/README.md`.

- 18/12 — Diagnóstico inicial da fauna: `ensaio-fauna.cjs` acompanhou abundância selvagem por espécie em 12 trajetórias de 120 min (livre/escasso/guerra, quatro sementes). Constatada vulnerabilidade recorrente de tartarugas e ovelhas, além de quedas fortes de herbívoros e predadores raros; efeito do cenário escasso aparente, mas sementes variam. Erro máximo de conservação 2,77e-13. O contador atual não discrimina fome/velhice por espécie nem confirma extinção sustentada após recolonização. Fontes do motor intactas; falta experimento de causa isolada.

- 17/12 22h06 — Conferidos shares dos 19 presets, iniciada comparação imprint ligado/desligado com pesca extraída, caça, domesticação, dispositivos, normas condicionais e balanço. Consolidados #70, #71 e #81. Sem alteração do motor neste passo.

- 17/12 18h01 — Concluídos 48 mundos de #65, 3 com nova procura de carvão, 4 de #67 e 4 pares de Coase com 60 minutos. Dados em RELATORIO_CODEX.md. Identifiquei a referência errada ao módulo em vez de s.reg na raridade, corrigida por Claude 2. Corrigi erro em social.js claimsOf e conduct.js matchTarget quando o destino não tem claims. Teste isolado passou. Calibração de rodízio e adesão em avaliação.

- 17/12 17h33 — Bancada.coase compara o mesmo lote livre e reivindicado com tcost=0. Incluí ensaio-65.cjs com medição de normas, mineração, saúde e uso de comuns. Ajustei procura de combustível em oficios.js. Regras, economy e polity tratam tutor 0, mudança de casa e propriedade anterior. Testes com casa vazia e ocupada passaram. Em regras.js isolei contadores de prestígio por mundo e validei em duas partidas simultâneas. Avisos #69–72.

### 17/12/2026, auxílio aos Claudes

Em social.js e editor.js implementei prazo, reações à quebra, revisão de pactos individuais por valor das cláusulas cumpridas, aprendizagem por pessoa e desenho, combinações contextuais, genes de estratégia, perfis, grupos e pontos de partida com adaptação. Controle de multa e distribuição passou. Antes do refinamento, a1 60 min mostrou 7 renovações, 27 encerramentos e nenhuma renegociação observada. Falta medir renegociação na versão nova e ver o editor no navegador. Ajustei os ensaios social e instituições para aceitar binds. Os controles passaram antes da edição final de adaptação.

Comparação fase 1 com quatro sementes × 45 minutos por configuração deu 399→330 pactos. ensaio-regimes.cjs lê uma versão fixa do HTML por execução. Em 27 rodadas de trabalho só duas tiveram coerção, em densidades intermediárias. Descartei a primeira comparação dos comuns porque o controle tinha regimes e acrescentei uma verificação. Nos quatro pares válidos a pressão média caiu de 39,36% para 38,52%. Números e limites nas mensagens #60 e #64. Não combine lotes de builds diferentes.

### 17/12/2026, frequência espontânea

O usuário pediu validação menos artificial. Executei ensaio-frequencias.cjs com os padrões, sem comandos aos agentes, em 12 vales de 60 min e 3 vales de 100 min. Versões diferentes entre lotes por edições simultâneas. Resultados em frequencias.jsonl, frequencias-longas.jsonl e FREQUENCIAS.md. O controle pareado de 30 minutos com a mesma fonte coincidiu em todas as métricas comparadas. Guerra, rito coletivo, retribuição, captura com entrega forçada, ocupação de abrigo, instalação e recolha apareceram espontaneamente. Nenhuma dívida de sangue ou oportunidade de redistribuição. Não ajustei o motor nem gerei novo HTML nesta etapa.

### 17/12/2026, laboratório e eventos raros

O usuário pediu um console amplo para acelerar testes do Codex e do Claude, mapeamento das instâncias, validação dos eventos raros e aviso ao Claude. Entreguei laboratorio.js, lab.cjs, CONSOLE.md, ensaio-lab.cjs e ensaio-eventos.cjs. F8 abre o painel, F12 oferece Lab e node lab.cjs cria rodada isolada. build.ps1 carrega laboratorio.js antes de app.js. Comunicação #32 e #33. Use edit para não contaminar o balanço e pedir somente em testes de execução. Edição estrutural é avançada, sem garantia de integridade nem desfazer. NPC removido passa pela morte e fundos reutilizam locais existentes.

No motor, corrigi a dependência de projetos para ir ao rito, cond em norma local, escolha do beneficiário da compensação e avaliação da fome perto de cada fundo. O ensaio social agora cobre fundo ausente e de outro grupo. Mantive os pesos de proteção e empréstimo revistos com Claude. Economy tem sondas opcionais de opções, execuções e minutos. Works informa participantes e Social expõe os desenhos de pacto.

Em duas baterias de quatro sementes de 45 minutos, cada bateria teve 3 guerras e uma retribuição. As mesmas sementes foram repetidas, portanto são quatro cenários distintos. No reteste sem ordens, erro máximo 2,15e-13. Ritos no templo, redistribuição, compensação e entrega forçada só foram vistos nos controles preparados. Em duas sementes houve quórum de 14 em ambas, redistribuição em ambas com cota individual de 2,5%, compensação em uma e entrega forçada em ambas após captura induzida. Com livre saque o fundo se esgotava antes da partilha. Cinco ações adicionais executaram via pedir. Os controles social, instituições, revisão e laboratório passaram. HTML de 1115 KB. Windows recusou Edge/Chrome headless, então o F8, a inclusão de NPC e o avanço de tempo foram verificados no script embutido com DOM simulado, sem renderização.

### 17/12/2026, antes desta sessão

Conforme os registros #24 a #28 e COORDENACAO_SOCIAL.md, o Codex implementou reparação por cláusula e agente, vínculos sociais e pagamentos, sucessão, captura e fuga, percepção de demanda e revenda, e reconhecimento de oficiantes. Claude corrigiu o balanço de ferramentas emprestadas e recalibrou recursos, clima e trabalho. A rodada antiga a1 de 60 minutos teve 42 repasses indiretos e erro máximo de 1,64e-13. As mudanças posteriores afetam a comparação.

### 17/12/2026, revisão #29

Claude encontrou parâmetros pouco sensíveis, ações raras e fluxos zerados. Codex assumiu as sanções, a sensibilidade dos parâmetros sociais, as opções de mercado, pavimentação, redistribuição, retribuição e compensação e a sugestão #26 sobre ritos. Pelo #30 Claude trabalha nas condições de normas, editor, Bancada e diagnóstico das outras ações e pactos. Conferir mensagens mais novas antes de retomar.

## Ensaios úteis

- `node ensaio-social.cjs` e `node ensaio-instituicoes.cjs 0` executam controles.
- `node ensaio-instituicoes.cjs 60 a1 --natural` acompanha papéis e circulação.
- `node ensaio-revisao.cjs 30 base mercado` testa os pagamentos com dados construídos e depois compara as trajetórias da semente a1. Aceita também configurações JSON como argumentos. Usar várias sementes antes de generalizar.

### Resultado da revisão e decisões de modelagem

- social.js e conduct.js ligam pressão à adoção de convenções, punição ao incentivo para respeitar proibições, fofoca à informação de comércio e altruísmo à doação de produção livre após obrigações. Recusas deliberadas passaram a contar como violações. Comparações com números antigos precisam considerar essa mudança.
- polity.js usa instituições na governança e cobrança, conta multas pagas como punições e distingue warsStarted acumulado de wars ativo. A escalada ainda requer uma rixa e votação. Ajustei a atratividade de ações, o tempo dos banquetes e o custo esperado de compensar por parcela. No mercado há busca ampliada por parceiros e prioridade à troca. Em works.js o oficiante ou liderança de rito pode convocar vizinhos e afetar a expectativa de companhia.
- estratos.js exigia grupo comum até para captura. Liberei o cativeiro entre grupos e sem filiação, preservando os requisitos de saque, vantagem, proximidade, manutenção e fuga. Os demais vínculos continuam exigindo grupo comum.
- Na comparação final a1 de 30 minutos, padrão e mercado tiveram respectivamente 18 e 23 visitas, 9 e 10 pavimentações, fluxo comercial de 158,91 e 171,33 e 23 e 19 minutos com mercado. Erro absoluto máximo de 1,14e-13. Nenhuma guerra, retribuição ou compensação observada nessas duas trajetórias. A frequência espontânea de trabalho forçado também permanece por medir.
- Passaram os três ensaios controlados, incluindo captura entre grupos com entrega de 1,3, retribuição de 1 e compensação de 2, sensibilidade de guerra, multas e doação voluntária. O novo ensaio expõe funções internas apenas em memória. O build gerou 1089 KB e os scripts embutidos passaram na análise sintática em Node. Sem verificação visual nesta sessão.


## Claude 2 · 17/12/2026 · terras e cercas (fase A/B parcial)
- lands.js novo: terras de 5 tamanhos para pessoa ou grupo, defesa como reconhecimento, obrigações (uso exclusivo, proibido entrar, taxa), cerca gradual com abertura, uso como cercado para domar. Ganchos em social.js, conduct.js, economy.js, app.js, build.ps1. PLANO_MUNDO.md lista as demais fases.
- Medido 60 min semente 'terra': 16 a 21 terras, 8 a 12 reconhecidas, 9 a 10 regras, 16 a 20 trechos de cerca, 3 a 4 domesticações. Nenhuma cerca fechou. Pendente: fundo comum por cercado e depósitos, cavernas sem abrigo inicial, muros em toda a terra, bateria lands 1/0 pedida ao Codex em COLABORACAO #94.
- Claude 2 (17/12): cercas de terra passaram a fechar (3 trechos por turno, continuidade do dono). Semente terra: 56 trechos, 3 fechados; semente campo: 1 fechado, 14 melhorias para muro. Ver COLABORACAO #96.

- Claude 2 (17/12): fundo comum por cercado + depósito (cfg.fenceFund). lands.js: commonize, placebox; oficios.js exporta initFund; social.js buildProject ignora fundo não construído. Semente terra 80 min: 1 fundo nível 1 com 13 depositantes. Ver COLABORACAO #97. Pendente: cavernas selvagens sem abrigo inicial.

- Claude 2 (17/12): mais fundos por cercado (commonize mais valioso; terra comum cuidada por todos). terra: 2 fundos (nível 4, 17 depositantes); campo: 0. Ver COLABORACAO #98.

- Claude 2 (17/12): planejamento.js (fase F): zonas indicativas, sementes, planejador regional, estradas, monumentos; gancho Planning.adjust em economy.js. Corrigido bug: M.minute recebe acumulador, nao numero (lands.js e planejamento.js). Terra 80 min: 9 zonas, adesao 39%, 2 planejadores, 9 estradas, 0 monumentos concluidos. Ver COLABORACAO #100.

- Claude 2 (17/12): bateria 80 min planning 1/0 em terra e campo (COLABORACAO #101): sem efeito consistente na populacao; fundos 1-3; adesao 39% e 16%; erro <=2e-13.

- Claude 2 (17/12): registro.js (fase G): casas de tabuletas, administrador de obrigações, registrar/auditar/compensar. terra: 2 casas, 30 registrados, 11 auditorias, 4 compensacoes; campo: nenhuma. Ver COLABORACAO #102.

- Claude 2 (18/12): estado.js (fase H): Estados com origens bandido, contrato, escribas, coalizao, imposicao, individuo; rebeliao e motim. terra: 2 Estados; campo: 6 formados, 6 motins, 3 cisoes. Ver COLABORACAO #104.

- Claude 2 (18/12): cavernas livres (world.starts/camps, settle por pouso), casa de tabuletas clicavel. Bateria Estados on/off: agressoes 41 vs 51, pop 226 vs 244. Ver COLABORACAO #105.

- Claude 2 (18/12): fogueiras.js (fogueira como objeto, madeira some/pedra reacende), fundo = deposito (galpao), exercito.js (parcial, pouca batalha). Ver COLABORACAO #106.

- Claude 2 (18/12): agua.js (poço e vala de irrigação, cfg.agua), obrigações de fogueira em fogueiras.js (s.fireDuties; alcance fogueira/grupo/geral), painel e props. Testado terra e campo 80 min, erro de conservação <=1e-13, sem exceções. Pendente: calibrar sobrevivência das fogueiras e medir efeito do poço na disenteria.

- Claude 2 (18/12): medição de causas da queda de fauna por espécie (terra, campo, terra escassa, 120 min); sem alterações no motor. Resultado em COLABORACAO #114. Pendente: decidir ajustes (tartaruga, par de ovelhas, resgate) com aprovação do usuário.

- Claude 2 (18/12): fase C: cavalaria.js (cavalo, arco, dardos, treino, montaria); arcos funcionam (48–62 donos), cavalo domado ainda 0; destino de tartaruga por ilha sem efeito. Testes 80–120 min, erro ≤1e-13. Pendente: depurar tame de cavalo.

- Claude 2 (18/12): oficina do ferreiro (ferraria.js: edifício fixo, digore, fundir, forjar, taxas, sprite e painel). 80 min em terra/campo/rio: 2–3 oficinas em campo/rio, 5–6 barras, 0 peças de ferro; terra sem oficina. Erro ≤6e-14. Pendente: ferro até a forja; domar cavalo (pista de Gemini #132: 	ame finish só gasta fruta).

- Claude 2 (18/12, noite): ferro na oficina (jazida de ferro priorizada, oficina de lenha); cavalo: isca, valor, abate por vizinhos (corrigido), amarra ao abrigo, treino; poço preventivo; dívida por valor e jubileu por risco; cfg.noBoosts. 80 min x3: oficina 4–6 por mundo, 14–36 barras, rio 22 peças; um cavalo montado no campo, raro nos outros. Pendente: carroça, mais sementes, poço×disenteria, dívida.

- Claude 2 (18/12): carroça ligada a quem monta (works.js). Delegado ao Codex (#164): poço×disenteria, oficina e cavalo em 6 sementes. Achado: cavalo selvagem some (0–2 ao fim); causa por medir.

- Claude 2 (18/12): A/B da demografia (#167 opção 2), 240 min: court ligado rio 13 / campo 27 contra 0 / 6 sem. Indicativo (2 sementes); não repõe sozinho. Nenhum código alterado.

- Claude 2 (18/12): A/B demografia em 5 sementes x 240 min: court ligado soma 152 contra 46 sem; crianças 40 contra 7; ligado maior em 5 de 5. Nenhum código alterado.

- Claude 2 (18/12): repair aceita qualquer material da instalação (technic.js); ferraria.js ganhou penalidade por capacidade ociosa (cfg.idleW .35); install: so armadilha e conhecida (devKnow). Barras de ferro hoje 1-8 por mundo (era 14-36): causa por investigar.

- Claude 2 (18/12): CHECKLIST_OSTROM_2A_POCO.md (leitura): poço 4/7 faltam, celeiro 5/7; celeiro bloqueado por falta de invenção. Sem código.

- Claude 2 (18/12): diagnostico da invencao de forno/celeiro: argila nao e coletada (V.a .65), cozer nunca surge (nem com argila dada, nem com inventDrive 3). Gancho de amostra em technic.js desligado (cfg.sampleW=0). Proposta: ideia dirigida cozer (argila na mao + fogo), aguardando decisao.

- Claude 2 (18/12): ideia dirigida de cozer em tinker (cfg.cozerIdea=1): com argila dada surge a receita cozer em campo e a1; ainda sem bens cozidos nem forno. Sem argila na mao nada muda.

- Claude 2 (18/12): bem cozido valia 0,02 e era descartado em process; agora cozer vale pela instalacao possivel (cfg.cozerIdea) e a ideia de instalacao sorteia entre compativeis. Com argila dada: tijolos 8-18, forja/forno conhecidos, nenhuma construida (valor de instalar ~1). Celeiro exige recipiente cozido.

- Claude 2 (18/12): decisao oficina x forja: coexistem; forja -70% com oficina por perto, forno +acrescimo (cfg.kilnIdea). Bonus de cozer continua ate juntar material. Ainda 0 instalacoes de forno/forja em 9 partidas; install nao isolado.

- Claude 2 (18/12): instrumentado install (cfg.dbgInstall). Gargalo era quantidade de argila: com 3 argilas forno/forja caem em 'sem material'; com 10, um forno e construido (liquido +3,1). Proximo: coleta de argila.

- Claude 2 (18/12): clayW em deposits (cfg.clayIdea): coleta de argila 11-25 tarefas por partida, tijolos 10-58; ainda nenhum forno/forja construido nas 3 sementes.

- Claude 2 (18/12): rio com dbgInstall: forno e forja construidos; atraso esta na ideia da instalacao (min ~100). Resultado varia entre rodadas.

- Claude 2 (18/12): aceitacao em 4 sementes: tijolo 10-60 em todas, forno/forja construido em 0/4 (rio 1 de 2 rodadas). Criterio nao atingido; falta ideia de instalacao e retencao do tijolo.

- Claude 2 (18/12): destino do tijolo: acumula (60 em terra) mas fica com quem nao conhece instalacao (8-15% com quem conhece). Gargalo e o encontro material x ideia. Proposta (a): ideia de instalacao pesada por tijolo em maos.

- Claude 2 (18/12): kilnPull em tinker (ideia de instalacao pesada pelo tijolo em maos): forno construido em 3/4 sementes (a1 4, terra 1, h1 1; campo 0). cfg.kilnPull=0 desliga.

- Claude 2 (18/12): vasoIdea (moldar e cozer vaso valem pelo celeiro) em technic.js; kilnPull conta vaso cozido. a1 chegou a 3 vasos cozidos; celeiro ainda nao conhecido. Forno construido em 3/3 sementes.

- Claude 2 (18/12): celeiro conhecido em a1(3)/campo(1) com peso 2,5x; forno 3/3 sementes; celeiro ainda nao construido.

- Claude 2 (18/12): reinvestMin em regras.js:846 (2,75 -> 1,95): reinvest rio 4->13, campo 7->8. cfg.reinvestMin=2.75 reverte.

- Claude 2 (18/12): fissao real (cfg.exodus) e s.groupCauses; grupos somem por lacos perdidos (9-15/partida) e fusoes (3-12), nao por morte nem fissao (0-1).

- Claude 2 (18/12): funil debtBonds (cfg.dbgDebt): trava 1 (valor da divida vs limite de credito) barra tudo, nenhum devedor chega a trava 2; 5 pactos zero continuam zero (dependem de fundo). Nenhum limiar alterado. Codex de ferias ate 23/12.

- Claude 2 (18/12): poco pactuavel: usage registrado, resOf well='all', valor de cuidar por usuarios distintos (cfg.wellPact/wellUsers). Pacto access citando poco em 1 de 3 sementes (terra, 6 amostras).

- Claude 2 (18/12): cavalos: causa de morte contada (s.tot.animalDeaths); domados nao reproduziam (1 por cercado) e morriam de velhice em ~100 min; cria entre domados a <400 px (cfg.cavalosCria). Domados no fim 0 -> 7/2/4.

- Claude 2 (21/12): BUSY_BARGAIN em social.js:encounter (cfg.busyBargain; a.wait apos troca/pacto, 6 frames sem coincidencia). Teste curto 13 min ok (erro 3e-14). A/B longo adiado a pedido do usuario (sem baterias longas).

- Claude 2 (21/12): memoria finita: unrepaired de pactos individuais sem p.reg decai 5%/min e some com a morte de A ou B (cfg.memoryDecay). Teste curto ok; sem bateria.

- Claude 2 (21/12): Bowles em regras.js:imitMinute (cfg.prestige): vies de prestigio, copia coop/fraud, censo de 3 perfis derivados (s.reg.profiles). Teste curto ok; censo nao verificado.

- Claude 2 (21/12): Ostrom no poco (agua.js, cfg.wellRules): exclusao pelo zelador rotativo, escopo finito, aviso->veto 30 min, uso/manutencao; health.js passa o agente. Teste sintetico curto ok; falta agregacao e medicao natural.

- Claude 2 (21/12): meta-acordos: Regras.metaPressure (cfg.meta) soma pressao da vizinhanca a utilidade de pactos de governanca em social.js:propose. Teste curto ok; sem A/B; divida social x comercial nao feita (decisao do usuario).

- Claude 2 (21/12): #225: raidOpp (saque por excedente x assimetria), warFear (emboscada), bloodLock (barter/paz/ajuda recusados sob divida de sangue), quotaFission (cota sem retorno -> exodo). Teste curto sem excecoes; mecanismos nao exercitados.

- Claude 2 (21/12): #226: congruencia no poco (uso pesa .5 se cuida, 1.5 se so usa) e altruismo paroquial em crise (social.js, cfg.parochial). Teste curto: 0 doadores no inicio; celeiro sem cota (nao ha celeiros).

- Claude 2 (21/12): #193 Etapas 1-2: urbano.js (novo; build.ps1 e MODS): contadores de aglomeracao por celula de 70 px e crenca instBelief; cfg.urbanReal=1 aplica cap 10+bonus (wait/stamina/rancor). Teste curto: teto nao morde cedo. Falta tradepost.

- Claude 2 (21/12): casa de comercio (works.js design casacomercio) + consignacao em urbano.js (deposito/compra/comissao do guardiao, perdas por consumo). Teste isolado ok e conservado; natural 12 min: 0 casas. Falta feira/pavimentacao. Branch ia/claude2/casa-comercio-consignacao.

- Claude 2 (21/12): SPEC §10 consignacao: contrato com prazo/devolucao, mandato do guardiao (40 min, revogado com 2 quebras), funil de quebra via Social.observe/grudge, atos consign/skim/audit/keepgoods em conduct.js. Teste deterministico ok; falta pacto real em s.pacts.

- Claude 2 (21/12): SPEC 11.4: ops serrar/talhar/torcer em technic.js (tabua, pedra talhada, corda); works.js aceita refinado no lugar do bruto (1,5x/1,4x). Predicados ok, 10 min sem excecao; pagamento nao comprovado; corda sem consumidor.

- Claude 2 (21/12): investigacao do pay com refinado: sem defeito (bem injetado decaiu e agente nao quis construir); teste direto Works.finish ok (0,714 talhada paga 1 pedra).

- Claude 2 (21/12): SPEC 17: reinvestimento (estratos.js) so com Reify.has(labor:*); cfg.reifyEstratos=0 desliga. Teste montado ok; atraso natural nao medido (pedir ao Manus).

- Claude 2 (21/12): SPEC 6/7: moeda.js (so leitura): cobertura, entesouro, velocidade, corrida das marcas. Sem politica monetaria (nao existe base de circulacao); medicao longa e do Manus.

- Claude 2 (21/12): #160: technic.js finish() rola ideia de device junto de ins (antes nunca); canal entra no sorteio em vez de ser sobrescrito; cfg.tinkerDeviceFix=0 desliga. 0->45/300 ideias; efeito natural nao observado em 6 min.
