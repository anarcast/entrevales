# SPEC — Sobrevivência com aprendizado endógeno (survival × epistemia × custos de transação)

**Origem:** especificação enviada pelo usuário em 21/12/2026, adaptada ao código por Claude.
**Tarefas:** S0–S16 e M1–M3, com o número da Issue na tabela da §7. Plano geral: `PLANO_ACORDADO.md`, Fase 2.
**Gênero:** inspirado em jogos de sobrevivência, sem copiar nenhum jogo (nomes, arte ou regras próprias de um título).

## 0. Objetivo e regras de leitura

Cada elemento novo de sobrevivência (bicho, recurso, obra, operação técnica, risco do ambiente) precisa criar uma pressão material que puxe:
- divisão do trabalho e especialização;
- especificidade de ativos (Williamson) e custos de transação (North, Coase);
- contratos e governança.

**Regras que valem para todas as tarefas desta SPEC:**
1. **Ninguém nasce sabendo** (tabula rasa técnica). Toda técnica nova entra como receita (`s.tech`, `technic.js`) ou projeto de obra (`a.designs`, `works.js`). Ela é descoberta por experiência ou acaso e transmitida pelos caminhos que já existem (§2). Com `cfg.knowledgeZero=1`, nenhuma técnica desta SPEC é dada de saída.
2. **Nada imposto de fora.** Valores como "Lang.intel ≥ 3", "norma ADICO com multa de 2×" ou "escada de 5 níveis" **não são portões fixos**:
   - a inteligibilidade entra como multiplicador contínuo da chance de transmitir;
   - a norma só existe se for proposta e aprovada pelo mecanismo de regras que já existe (`regras.js`, `polity.js`);
   - os "níveis" são uma leitura do que aconteceu (§2.3).
3. **Decisão por valor esperado.** Construir, aprender, ensinar ou registrar é uma opção (`ctx.consider`) com ganho e custo, como as outras.
4. **Uma chave por mecanismo** (`cfg.x=0` desliga e devolve a trajetória antiga), **um módulo novo por tarefa** e ganchos de uma linha (protocolo em `docs/GIT_PROTOCOLO.md` §7).
5. **Conservação:** todo estoque criado ou destruído entra na contabilidade (`acc.produced`, `acc.input`, `acc.lost`). O erro contábil continua perto de 1e-13.
6. **Códigos de bens:** confira em `economy.js` (`GOODS`) antes de criar um. Na SPEC original, `v` aparece como "vaso", mas no código `v` é **folhas**. Os códigos `cx`, `pe` e `bc` também precisam ser conferidos ou trocados por códigos livres.

## 1. O que já existe (não refazer)

| Tema | Onde | Observação |
|---|---|---|
| Colmeia e mel (`i`), floração que rende mel | `nature.js`, `flores.js` (#130) | Falta: cera, própolis, apiário |
| Secar, salgar, defumar, moer, panificar | `technic.js` (`OPS`) | Falta: curar com sal e tempero como ração; selar; calafetar; destilar |
| Moinho (projeto `moinho`) | `works.js` | Falta: taxa de moagem e contrato |
| Perder-se no escuro sem tocha | `oficios.js` | Falta: pavor e estresse |
| Pragas de lavoura | `agro.js` | Falta: mofo e roedor no celeiro |
| Geada (evento do clima), roupas com `warm` | `climate.js`, `oficios.js` | Falta: dano contínuo no inverno rigoroso sem roupa quente |
| Fogueira que espanta feras | `fogueiras.js` (#290) | Base da iluminação pública |
| Aprender vendo (`Technic.observe`), ensinar (`teach`), aprender com quem processa | `technic.js`, `economy.js` | Chance já multiplicada por `Lang.intel(a,b)` |
| Esquecer quando o último que sabe morre (`Technic.forget`) | `technic.js` | Perda técnica entre gerações já existe |
| Escrever e estudar manual no arquivo (`writeManual`, `studyManual`) | `registro.js` | Manual protege a técnica contra a morte |
| Começar sem receitas (`cfg.knowledgeZero`), observação localizada | `knowledge.js`, `technic.js` | Base da tabula rasa |
| Inteligibilidade entre falantes (`Lang.intel`, 0 a 1), capacidade de ideologias (#261) | `lang.js` | É par a par e contínua, não uma escada |
| Defeito oculto em peça de cuidado (#223.2), salário por cuidado (#302) | `estratos.js`, `cuidado.js` | Liga com a qualidade de vasos selados e rações |
| Vigia privada medida (`patrulha.js`, #292), postos de guarda (`postos.js`) | | Base do cão guardião e da torre |

## 2. Ciclo epistêmico (vale para tudo que é novo)

### 2.1 Do acaso ao saber
1. **Faísca (serendipidade ou experimento):**
   - a primeira vez de uma técnica nasce de uma situação física que a sugere;
   - exemplos: carne esquecida ao sol num lugar seco (varal); água que esfria em vaso úmido ao vento (pote evaporativo); carne caída no sal (cura); balde que vaza e é vedado com resina (calafetar); fumaça que acalma abelhas (apiário);
   - chance pequena, que cresce com a repetição da situação e com a curiosidade (`a.strategy.explore`).
2. **Saber tácito:** quem descobriu sabe fazer (`a.tech`), mas ainda não sabe ensinar bem. A primeira transmissão é por observação (`Technic.observe`, chance baixa).
3. **Transmissão falada:** ensinar (`Technic.teach`, pacto mestre-aprendiz) tem chance multiplicada por `Lang.intel(mestre, aprendiz)`. Com pouca língua em comum, o aprendiz copia o gesto e erra mais (rendimento menor nas primeiras vezes).
4. **Registro:** quem sabe e tem acesso a um arquivo (`registro.js`) pode escrever um manual. Quem estuda o manual aprende sem o mestre. Morte não apaga técnica registrada.
5. **Perda:** se o último que sabe morre sem aprendiz e sem manual, a técnica some (`Technic.forget`). Ela só volta com uma nova faísca.

### 2.2 Núcleo comum (tarefa S0)
Um ajudante único para todos os módulos desta SPEC, para não haver 15 versões diferentes de "descobrir":
- `Descoberta.spark(s, a, id, situacao, peso)`: registra a situação que sugere a técnica `id` e sorteia a faísca. Usa `knowledgeZero`, a curiosidade e a repetição.
- Conta por técnica: origem de cada aprendizado (faísca, observação, ensino, manual), quantos sabem, se está registrada e se foi perdida (e quantas vezes).

### 2.3 Escada de difusão como leitura, não como portão
A escada de 5 degraus da SPEC original (gestual → nominal → procedimental → escrita → científica) vira **uma classificação medida por técnica**, mostrada na interface (tarefa S16):
- **gestual:** só passou por observação;
- **nominal:** já foi ensinada com inteligibilidade baixa;
- **procedimental:** foi ensinada com inteligibilidade alta, por pacto de ensino;
- **escrita:** existe manual;
- **padronizada:** existe manual e o ofício tem regra, guilda ou medida comum (depende da #90).

Nenhum degrau é exigido para usar a técnica. Obras de capital mais complexas (moinho, torre) simplesmente têm mais passos para descobrir e mais chance de se perder sem registro.

## 3. Eixo I — Bichos e recursos

| Item | Recursos | Pressão econômica | Como se descobre e se transmite |
|---|---|---|---|
| **S1 · Abelhas: cera, própolis e apiário** | cera (código novo), própolis (antisséptico) | A coleta destrutiva mata a colmeia. O apiário rende sempre, mas exige manutenção e um lugar fixo (ativo específico). A cera é usada em selar (S9) e em velas (luz, S12). Própolis em ferida reduz infecção (`health.js`). | Faísca: fumaça perto da colmeia (fogueira ou tocha) acalma as abelhas. Quem viu aprende a "acalmar". Montar o apiário é um passo a mais. |
| **S2 · Caribu ou cervo de inverno** | carne, couro pesado, tendão e chifre | Bando migratório no inverno. A caça sozinha rende pouco, e a caça em grupo exige coordenação e partilha (`JointAction`, divisão do abate). | A rota de migração é saber social: lembrança de quem já caçou (memória de mapa, `knowledge.js`), contada por anciãos e registrável em manual ou mapa. |
| **S3 · Cão guardião** | defesa da caverna ou do celeiro | Reduz o custo de guarda (γ): menos tempo de vigia humana (`patrulha.js`) e menos saques e ataques de fera. | Domesticar lobo jovem com carne assada, por repetição de encontros pacíficos (como o cavalo em `cavalaria.js`). Quem domou ensina vendo. |
| **S15 · Bicho-da-seda** | fio de seda | Tecido de luxo: troca de alto valor, sinal de estrato (`estratos.js`), presente de prestígio. | Faísca ao achar casulos na árvore hospedeira. Fiar exige trançar e fiar antes. |

## 4. Eixo II — Obras e dispositivos (capital)

| Item | Custo | Efeito | Descoberta |
|---|---|---|---|
| **S4 · Pote evaporativo** | 2 vasos de argila cozida, areia e água | Comida guardada nele apodrece muito menos **enquanto for molhado**. Exige água (poço, rio) e manutenção. Permite troca em dias diferentes. | Faísca: água que esfria em vaso úmido ao vento, em lugar quente e seco. |
| **S5 · Varal de secar** | 3 madeiras e corda de junco | Seca carne e peixe sem gastar lenha. Depende de sol e de tempo seco. Exposto, atrai bicho e ladrão. | Faísca: carne esquecida ao sol num lugar alto e seco. |
| **S6 · Moinho: taxa de moagem** | já existe (`works.js`) | Dono ou construtores cobram taxa de quem mói (banalidade). É capital fixo com contrato, registrável em tabuleta. | O projeto já existe. Novo: a taxa e o contrato surgem por negociação (como a carta municipal do `estado.js`). |
| **S7 · Torre de vigia** | 8 madeiras e fogueira de pedra no alto | À noite, vê até 350 px. Avisa a vizinhança de invasor ou fera (reduz saque e custo de vigia). Precisa de alguém de vigia ou de fogo aceso. | Projeto concebido por quem sofreu saque com muro (`works.js`). Os sinais de fogo como aviso se aprendem por uso. |
| **S8 · Silo elevado** | 10 tábuas e 4 blocos de pedra | Celeiro contra roedor e umidade: muito menos mofo (S13), mais capacidade. | Projeto concebido por quem perdeu grão para mofo ou roedor. |

## 5. Eixo III — Operações técnicas (`Technic.OPS`)

| Item | Insumos | Resultado | Faísca |
|---|---|---|---|
| **S9 · calafetar** | madeira ou junco e resina | Peça impermeável: canoa grande, balde e recipiente. | Vedar um vazamento com resina. |
| **S9 · selar** | vaso de argila e cera | Recipiente hermético: conserva e grão sem mofo por estações. | Exige ter manipulado cera (S1). |
| **S10 · curar com sal** | carne ou peixe, sal e tempero | Ração de marcha que quase não estraga: insumo de guerra longa (`mobilizacao.js`, `exercito.js`). | Comida caída no sal. Liga com `salgar`, que já existe. |
| **S11 · destilar** | mel ou fruta fermentada e decantador no fogo | Bebida forte: muito prestígio em banquete (`feast`), troca valiosa. | Fermentar já existe (`brew`). Destilar é o passo seguinte, com fogo. |

## 6. Eixo IV — Riscos do ambiente

| Item | Mecânica | Resposta que pode emergir |
|---|---|---|
| **S12 · Pavor no escuro** | Quem fica sem luz à noite, longe de fogo, tocha ou outras pessoas, acumula pavor: estresse, gasta mais energia e pode entrar em surto (corre sem rumo e ignora regras por alguns minutos). A SPEC original fala em 30 segundos; no simulador, isso vira uma fração de minuto do relógio de jogo. | Fogueira comum e ronda com tocha financiadas juntas. Juntar-se na praça ou no templo à noite. |
| **S13 · Mofo e roedor no celeiro** | Comida guardada sem secar, salgar ou selar, num celeiro exposto, perde parte numa chuva (até 40% do grão não protegido). | Silo (S8), selar (S9) e secar. Uma regra local "não guardar grão úmido", **só se for proposta e aprovada** pelo mecanismo de regras. |
| **S14 · Geada severa** | Em inverno rigoroso, quem não tem roupa quente (`warm ≥ 0,6`) perde vida aos poucos. | Mutirão de costura de couro, abrigo comum aquecido com fogueira de pedra, valor maior das peles. |

## 7. Tarefas, donos e dependências

| Id | Tarefa | Dono | Depende de | Issue |
|---|---|---|---|---|
| S0 | Núcleo `Descoberta.spark` e contagem de difusão por técnica | Codex | — | #311 |
| S1 | Abelhas: cera, própolis, apiário com fumaça | Claude 2 | S0 (#175 também) | #312 |
| S2 | Caribu de inverno, caça em bando e rota lembrada | Claude 3 | S0 | #313 |
| S3 | Cão guardião (domar lobo jovem com carne assada) | Claude | S0 | #314 |
| S4 | Pote evaporativo | Claude | S0 | #315 |
| S5 | Varal de secar | Claude 2 | S0 | #316 |
| S6 | Moinho: taxa de moagem e contrato | Codex | — | #317 |
| S7 | Torre de vigia | Claude | S0 | #318 |
| S8 | Silo elevado | Claude 3 | S13 | #319 |
| S9 | calafetar e selar | Claude 2 | S1 | #320 |
| S10 | Ração curada com sal | Codex | S0 | #321 |
| S11 | Destilar | Claude 3 | S0 | #322 |
| S12 | Pavor no escuro e luz comum | Claude | — | #323 |
| S13 | Mofo e roedor no celeiro | Claude 2 | — | #324 |
| S14 | Geada severa | Claude 3 | — | #325 |
| S15 | Bicho-da-seda | Codex | S0 | #326 |
| S16 | Aba "Saber técnico" (difusão, registro e risco de perda) | Claude | S0 | #327 |
| M1 | Bateria de linha de base epistêmica | Manus | S0 | #328 |
| M2 | Bateria A/B: obras e operações | Manus | S4–S11 | #330 |
| M3 | Bateria A/B: riscos do ambiente e perda técnica | Manus | S12–S14 | #331 |

**Ordem:** S0 primeiro, porque é a base de quase todas. Sem depender dele: S6, S12, S13 e S14. Cada tarefa segue o fluxo de sempre: pasta de trabalho, módulo novo, ganchos de uma linha, chave no `cfg`, teste curto, mensagem em `docs/mensagens/`, PR com `Closes #N`. As baterias longas são do Manus.

## 8. Critérios de aceitação de cada tarefa
- Com `cfg.knowledgeZero=1`, ninguém começa sabendo a técnica nova.
- A técnica aparece por faísca e se espalha por observação, ensino ou manual. A contagem do S0 mostra a origem de cada aprendizado.
- Desligada pela chave, a trajetória é idêntica à de antes (mesma semente).
- Erro contábil ≤ 1e-12 em 20 min, sem exceção.
- A mensagem do PR diz o que medir na bateria do Manus (M1–M3).
