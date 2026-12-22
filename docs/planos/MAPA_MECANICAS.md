<!-- GERADO por ensaios/scripts/inventario-mecanicas.cjs; não editar à mão -->
# Mapa de todas as mecânicas

Cada linha é uma coisa que o jogo permite fazer, construir, combinar, votar ou sofrer, com o estado medido no censo. **ocorre (x/y)**: em x de y partidas da base; **só corrigido**: só com as trocas da Reforma 1 em memória; **só cenário**: só com a situação montada; **avaliada**: teve valor positivo e nunca foi escolhida; **sem valor**: sempre ≤ 0; **nunca**: nem chegou a ser opção. "Nunca" em poucas partidas curtas indica onde olhar, não prova impossibilidade; bens e aparelhos são lidos uma vez por minuto.

Para refazer: `node ensaios/scripts/inventario-mecanicas.cjs <pasta do censo> <base> <correções> docs/planos/MAPA_MECANICAS.md <pasta dos cenários>`.

## 0. Resumo

Base: 4 partidas (a1 30 min, campo 30 min, rio 30 min, terra 30 min). Correções em teste: 6 partidas (completo). Cenários: fome, guerra, letras, oficina, poder, roca, troca, vila.

| parte do mapa | itens | ocorre | só com as correções | só em cenário | avaliada e nunca escolhida | avaliada sem valor | nunca |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ações | 128 | 50 | 18 | 5 | 11 | 1 | 43 |
| Pactos | 89 | 17 | 23 | 3 | 23 | 4 | 19 |
| Verbos das cláusulas | 19 | 11 | 7 | 0 | 0 | 0 | 1 |
| Normas (costumes que podem virar regra) | 86 | 11 | 12 | 0 | 0 | 0 | 63 |
| Quem decide em cada domínio | 30 | 16 | 2 | 1 | 0 | 0 | 11 |
| Normas de lugar votadas | 11 | 0 | 6 | 0 | 0 | 0 | 5 |
| Regimes de fundo comum | 4 | 0 | 2 | 0 | 0 | 0 | 2 |
| Regimes de acesso a recurso | 6 | 4 | 1 | 0 | 0 | 0 | 1 |
| Origens de Estado | 7 | 0 | 2 | 1 | 0 | 0 | 4 |
| Regras sobre terra | 3 | 2 | 0 | 0 | 0 | 0 | 1 |
| Formas de terra | 3 | 2 | 1 | 0 | 0 | 0 | 0 |
| Especialização do grupo | 4 | 2 | 0 | 1 | 0 | 0 | 1 |
| Marcos políticos | 51 | 17 | 17 | 5 | 0 | 0 | 12 |
| Obras (ideia → começo → pronta) | 21 | 0 | 1 | 1 | 0 | 0 | 19 |
| Aparelhos | 11 | 1 | 0 | 2 | 0 | 0 | 8 |
| Construções com ação própria | 9 | 5 | 3 | 0 | 0 | 0 | 1 |
| Zonas e planejamento urbano | 5 | 0 | 1 | 0 | 0 | 0 | 4 |
| Operações técnicas | 34 | 7 | 1 | 3 | 0 | 0 | 23 |
| Bens básicos | 68 | 31 | 7 | 9 | 0 | 0 | 21 |
| Depósitos naturais | 29 | 13 | 3 | 4 | 0 | 0 | 9 |
| Animais domesticáveis | 5 | 1 | 1 | 0 | 0 | 0 | 3 |
| Culturas de roça | 6 | 1 | 1 | 1 | 0 | 0 | 3 |
| Doenças | 7 | 6 | 0 | 0 | 0 | 0 | 1 |
| Objetivos de cada pessoa | 7 | 5 | 1 | 0 | 0 | 0 | 1 |
| Cismas ideológicos | 4 | 0 | 0 | 0 | 0 | 0 | 4 |
| Crenças institucionais fortes (≥ 0,55) | 12 | 5 | 3 | 0 | 0 | 0 | 4 |
| **Total** | **659** | **207** | **113** | **36** | **34** | **5** | **264** |

Contadores de efeito: 451; ativos na base: 113; parados: 338, dos quais 66 voltaram com as correções e 22 só se moveram em cenário.

## 1. Tudo o que uma pessoa pode fazer (ações)

Números somados na base: vezes avaliada · com valor positivo · a menos de 0,5 da melhor · iniciada · terminada · maior valor.

| ação | nome | onde | avaliada | valor>0 | quase | iniciada | terminada | máx. | estado |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| `store` |  | (sem consider) | 0 | 0 | 0 | 3131 | 0 |  | ocorre (4/4) |
| `combatFlee` |  | (sem consider) | 0 | 0 | 0 | 1341 | 162 |  | ocorre (4/4) |
| `gather` | colher | economy.js | 32760 | 23954 | 16600 | 1139 | 1087 | 28.1 | ocorre (4/4) |
| `sleep` |  | (sem consider) | 0 | 0 | 0 | 1119 | 909 |  | ocorre (4/4) |
| `hunt` | caçar | economy.js | 27121 | 21111 | 7952 | 1056 | 685 | 55.2 | ocorre (4/4) |
| `extract` | tirar recursos | technic.js | 236461 | 60081 | 3967 | 757 | 689 | 48.6 | ocorre (4/4) |
| `court` |  | economy.js | 2724 | 1116 | 385 | 323 | 296 | 30.1 | ocorre (4/4) |
| `follow` |  | (sem consider) | 0 | 0 | 0 | 311 | 309 |  | ocorre (4/4) |
| `deliver` |  | (sem consider) | 0 | 0 | 0 | 255 | 0 |  | ocorre (4/4) |
| `clear` | desmatar | economy.js | 22602 | 18750 | 4933 | 228 | 220 | 12.1 | ocorre (4/4) |
| `digore` | extrair minério | ferraria.js | 1017 | 1013 | 493 | 222 | 179 | 3.8 | ocorre (4/4) |
| `craft` | fabricar | economy.js | 26305 | 21380 | 2403 | 183 | 175 | 3.3 | ocorre (4/4) |
| `cuidar` |  | redecuidado.js | 648 | 646 | 270 | 170 | 157 | 11.6 | ocorre (4/4) |
| `raid` | roubar | economy.js | 42231 | 17033 | 953 | 157 | 147 | 12.8 | ocorre (4/4) |
| `surto` |  | (sem consider) | 0 | 0 | 0 | 105 | 88 |  | ocorre (4/4) |
| `capture` | capturar | conselhos.js | 643 | 249 | 111 | 91 | 83 | 18.2 | ocorre (4/4) |
| `guard` | vigiar | bigman.js, claims.js, economy.js, estado.js, lands.js, vigia.js | 312 | 233 | 6 | 81 | 57 | 6.0 | ocorre (4/4) |
| `assault` | agredir | conduct.js | 967 | 114 | 9 | 58 | 94 | 2.2 | ocorre (4/4) |
| `claimland` | tomar terra | lands.js | 1046 | 872 | 144 | 55 | 55 | 17.0 | ocorre (4/4) |
| `settle` |  | economy.js | 3996 | 3884 | 219 | 47 | 46 | 2.2 | ocorre (4/4) |
| `tame` | domesticar | economy.js | 321 | 313 | 164 | 44 | 42 | 11.3 | ocorre (4/4) |
| `rest` | descansar | health.js | 10 | 10 | 0 | 43 | 43 | 0.1 | ocorre (4/4) |
| `tinker` | mexer em engenhos | technic.js | 4314 | 3952 | 247 | 37 | 35 | 3.5 | ocorre (4/4) |
| `cook` | cozinhar | cuisine.js | 813 | 804 | 135 | 31 | 25 | 6.2 | ocorre (4/4) |
| `claimself` |  | claims.js | 1771 | 1577 | 107 | 30 | 27 | 16.0 | ocorre (4/4) |
| `pause` |  | economy.js | 3210 | 3203 | 3210 | 10 | 9 | 1.9 | ocorre (3/4) |
| `shells` |  | economy.js | 5258 | 2551 | 96 | 10 | 10 | 1.9 | ocorre (4/4) |
| `process` | beneficiar materiais | moinho.js, technic.js | 1136 | 733 | 35 | 10 | 8 | 5.5 | ocorre (4/4) |
| `upgrade` |  | economy.js | 371 | 370 | 88 | 10 | 8 | 2.8 | ocorre (4/4) |
| `harvest` | colher plantações | agro.js, economy.js | 41 | 40 | 26 | 10 | 8 | 8.7 | ocorre (3/4) |
| `fletch` | fabricar flechas | cavalaria.js | 1066 | 1063 | 202 | 9 | 8 | 2.4 | ocorre (3/4) |
| `market` | ir ao mercado | polity.js | 466 | 393 | 31 | 9 | 8 | 20.3 | ocorre (3/4) |
| `compost` | compostar | agro.js | 8 | 8 | 8 | 8 | 8 | 8.9 | ocorre (4/4) |
| `buildsmithy` | erguer forjas | ferraria.js | 780 | 739 | 72 | 5 | 5 | 1.9 | ocorre (3/4) |
| `feedfire` | alimentar fogueiras | fogueiras.js | 180 | 66 | 16 | 5 | 5 | 2.7 | ocorre (2/4) |
| `plant` | plantar | agro.js, economy.js | 6222 | 5002 | 304 | 4 | 4 | 2.0 | ocorre (4/4) |
| `claimgroup` |  | claims.js | 861 | 726 | 23 | 4 | 4 | 7.3 | ocorre (2/4) |
| `compensate` | compensar | polity.js | 451 | 227 | 38 | 4 | 4 | 2.0 | ocorre (4/4) |
| `trainhorse` | treinar cavalos | cavalaria.js | 47 | 41 | 12 | 4 | 4 | 2.1 | ocorre (2/4) |
| `digwell` | cavar poços | agua.js | 501 | 477 | 38 | 3 | 3 | 1.8 | ocorre (2/4) |
| `install` | instalar armadilhas | technic.js | 21 | 4 | 4 | 3 | 2 | 7.1 | ocorre (1/4) |
| `buildgauge` |  | pluviometro.js | 147 | 147 | 7 | 2 | 2 | 1.3 | ocorre (1/4) |
| `landrule` | ditar regra de terra | lands.js | 137 | 127 | 13 | 2 | 2 | 1.9 | ocorre (1/4) |
| `fence` | cercar | economy.js | 203 | 95 | 29 | 1 | 1 | 8.1 | ocorre (1/4) |
| `smelt` | fundir minério | ferraria.js | 49 | 48 | 5 | 1 | 1 | 1.9 | ocorre (1/4) |
| `pedirSustento` |  | sustento.js | 304 | 44 | 3 | 1 | 1 | 1.4 | ocorre (1/4) |
| `mine` | extrair pedra | economy.js | 16380 | 27 | 13 | 1 | 1 | 0.9 | ocorre (1/4) |
| `pave` | calçar caminhos | polity.js | 13 | 13 | 7 | 1 | 1 | 2.2 | ocorre (1/4) |
| `buildarchive` | erguer casas de tabuletas | registro.js | 3 | 3 | 1 | 1 | 1 | 2.7 | ocorre (1/4) |
| `archive` | cuidar das tabuletas | registro.js | 3 | 3 | 2 | 1 | 1 | 4.4 | ocorre (1/4) |
| `leaves` |  | economy.js | 5363 | 3903 | 17 | 0 | 0 | 0.5 | **só corrigido** (5/6) |
| `buildfire` | acender fogueiras comuns | fogueiras.js | 1739 | 1599 | 80 | 0 | 0 | 1.3 | **só corrigido** (2/6) |
| `roam` | vagar | genome.js | 1100 | 670 | 9 | 0 | 0 | 0.9 | **só corrigido** (1/6) |
| `plantflag` |  | claims.js | 788 | 499 | 11 | 0 | 0 | 1.3 | **avaliada** |
| `burnoffer` |  | economy.js | 936 | 72 | 3 | 0 | 0 | 0.7 | **avaliada** |
| `plantTree` | replantar árvores | technic.js | 4564 | 69 | 8 | 0 | 0 | 1.9 | **só corrigido** (2/6) |
| `tendwell` | cuidar de poços | agua.js | 69 | 68 | 2 | 0 | 0 | 1.1 | **avaliada** |
| `apiary` |  | apiario.js | 339 | 60 | 0 | 0 | 0 | 0.4 | **avaliada** |
| `treat` | tratar doentes | health.js | 406 | 53 | 6 | 0 | 0 | 0.7 | **só corrigido** (2/6) |
| `writeManual` |  | registro.js | 51 | 49 | 0 | 0 | 0 | 1.1 | **avaliada** |
| `plan` | planejar obras | planejamento.js | 69 | 29 | 2 | 0 | 0 | 1.2 | **só corrigido** (2/6) |
| `migrate` | migrar | polity.js | 96 | 20 | 0 | 0 | 0 | 1.0 | **avaliada** |
| `digditch` | cavar valas | agua.js | 19 | 18 | 0 | 0 | 0 | 1.4 | **só corrigido** (1/6) |
| `forge` | forjar | ferraria.js | 16 | 16 | 0 | 0 | 0 | 1.8 | **só cenário** (oficina, roca) |
| `feast` | oferecer banquete | polity.js | 16 | 13 | 0 | 0 | 0 | 0.8 | **avaliada** |
| `fenceland` | cercar terra | lands.js | 72 | 10 | 0 | 0 | 0 | 1.3 | **só corrigido** (6/6) |
| `fertilize` | adubar | agro.js | 11 | 10 | 0 | 0 | 0 | 2.7 | **só corrigido** (5/6) |
| `writeCensus` |  | knowledge.js | 10 | 8 | 0 | 0 | 0 | 0.8 | **avaliada** |
| `buildmarker` |  | marcador.js | 8 | 8 | 0 | 0 | 0 | 1.1 | **avaliada** |
| `monument` | erguer monumentos | planejamento.js | 7 | 7 | 0 | 0 | 0 | 1.1 | **só cenário** (vila) |
| `burn` | atear fogo | economy.js, fogo-guerra.js | 195 | 6 | 0 | 0 | 0 | 0.3 | **só corrigido** (1/6) |
| `preservesacra` |  | sacra-circulacao.js | 6 | 6 | 0 | 0 | 0 | 1.1 | **avaliada** |
| `scout` |  | scout.js | 2591 | 1 | 0 | 0 | 0 | 0.1 | **avaliada** |
| `slaughter` | abater animais | economy.js | 1285 | 0 | 0 | 0 | 0 | -3.1 | **só corrigido** (1/6) |
| `construct` | construir obras | works.js | 131 | 0 | 0 | 0 | 0 | -0.3 | **sem valor** |
| `extinguish` | apagar incêndios | economy.js | 2 | 0 | 0 | 0 | 0 | -1.9 | **só corrigido** (1/6) |
| `aceiro` |  | aceiro.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `cleanditch` | limpar valas | agua.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `amansar` |  | caes.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `rotaCaribu` |  | caribu.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `flagrite` |  | claims.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `pullflag` |  | claims.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `stove` | montar fogão | cuisine.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `setpot` | pôr a panela no fogo | cuisine.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `isca` |  | domar.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `pastorear` |  | domar.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `fund` | retirar do fundo | economy.js | 0 | 0 | 0 | 0 | 0 |  | **só corrigido** (6/6) |
| `redeem` |  | economy.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `ritual` | comparecer às oferendas | economy.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `build` | construir | economy.js | 0 | 0 | 0 | 0 | 0 |  | **só corrigido** (1/6) |
| `muster` | convocar tropas | exercito.js | 0 | 0 | 0 | 0 | 0 |  | **só cenário** (guerra) |
| `march` | marchar | exercito.js | 0 | 0 | 0 | 0 | 0 |  | **só corrigido** (2/6) |
| `tendsmithy` | cuidar da forja | ferraria.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `relight` | reacender fogueiras | fogueiras.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `apprentice` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `writeMap` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `writePortableManual` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `writeTally` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `writeLedger` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `readMap` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `studyPortableManual` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `recite` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `mapCouncil` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `commonize` | tornar terra comum | lands.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `placebox` | pôr caixas | lands.js | 0 | 0 | 0 | 0 | 0 |  | **só corrigido** (6/6) |
| `repararmoinho` |  | moinhotempo.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `picarmo` |  | moinhotempo.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `moleiro` |  | moinhotempo.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `foundfund` | fundar fundos | oficios.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `mendbridge` | consertar pontes | oficios.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `attend` | ir a banquetes | polity.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `repay` | retribuir banquetes | polity.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `redistribute` | redistribuir do fundo | polity.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `duty` | cumprir turno em posto | postos.js, urbano.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `molhar` |  | pote.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `buscagua` |  | pote.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `studyManual` |  | registro.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `profanesacra` |  | sacra-circulacao.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `sedaGift` |  | seda.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `collect` | recolher armadilhas | technic.js | 0 | 0 | 0 | 0 | 0 |  | **só cenário** (oficina, vila) |
| `repair` | consertar | technic.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `found` | fundar obras coletivas | torre.js, works.js | 0 | 0 | 0 | 0 | 0 |  | **só corrigido** (4/6) |
| `lenhatorre` |  | torre.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `pavevia` |  | vias.js | 0 | 0 | 0 | 0 | 0 |  | **só cenário** (oficina) |
| `contribute` | contribuir com obras | works.js | 0 | 0 | 0 | 0 | 0 |  | **só corrigido** (4/6) |
| `adorn` | ornamentar obras | works.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `plaza` | visitar praças | works.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `rite` | ir aos ritos | works.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |

## 2. Tudo o que duas partes podem combinar (pactos)

Oferecido · bom para os dois lados (utilidade > 0) · passou no custo de oportunidade · assinado. Junta pactos entre pessoas e entre grupos.

| pacto | onde | oferecido | bom p/ ambos | viável | assinado | melhor ganho mútuo | estado |
|---|---|---:|---:|---:|---:|---:|---|
| nosteal | conduct.js | 1314 | 584 | 59 | 20 | 0.80 | ocorre (4/4) |
| replant | conduct.js | 750 | 300 | 28 | 17 | 1.74 | ocorre (4/4) |
| aid | social.js | 976 | 428 | 40 | 11 | 2.83 | ocorre (4/4) |
| share | social.js | 947 | 310 | 28 | 9 | 2.44 | ocorre (4/4) |
| boycott | social.js | 1953 | 649 | 62 | 5 | 0.27 | ocorre (3/4) |
| defense | conduct.js | 1314 | 466 | 53 | 5 | 0.40 | ocorre (2/4) |
| access | social.js | 83 | 77 | 8 | 5 | 1.08 | ocorre (2/4) |
| inform | social.js | 1350 | 501 | 49 | 4 | 0.38 | ocorre (2/4) |
| sustento | (composto) | 24 | 19 | 6 | 4 | 1.16 | ocorre (2/4) |
| exclude | social.js | 45 | 43 | 7 | 2 | 0.39 | ocorre (1/4) |
| guardian | conduct.js | 1054 | 305 | 29 | 1 | 1.28 | ocorre (1/4) |
| guard | social.js | 1275 | 194 | 8 | 1 | 1.28 | ocorre (1/4) |
| brigade | social.js | 493 | 168 | 14 | 1 | 0.26 | ocorre (1/4) |
| nofire | social.js | 96 | 72 | 1 | 1 | 0.47 | ocorre (1/4) |
| mutualraid | conduct.js | 1323 | 27 | 5 | 1 | 0.13 | ocorre (1/4) |
| sustento mútuo | (composto) | 24 | 19 | 7 | 1 | 1.16 | ocorre (1/4) |
| revenge | conduct.js | 57 | 14 | 4 | 1 | 0.75 | ocorre (1/4) |
| peace | social.js | 1420 | 442 | 47 | 0 | 0.41 | **só corrigido** (4/6) |
| tribute | social.js | 108 | 55 | 0 | 0 | 1.06 | **só corrigido** (5/6) |
| exchange | social.js | 54 | 41 | 1 | 0 | 0.62 | **só corrigido** (2/6) |
| fishrush | conduct.js | 147 | 36 | 2 | 0 | 0.14 | **avaliada** |
| hit | conduct.js | 55 | 11 | 4 | 0 | 0.73 | **avaliada** |
| third | social.js | 309 | 10 | 0 | 0 | 0.09 | **avaliada** |
| vassal | social.js | 19 | 9 | 1 | 0 | 0.06 | **avaliada** |
| admission | social.js | 19 | 8 | 0 | 0 | 0.08 | **só corrigido** (2/6) |
| recognize | social.js | 9 | 8 | 0 | 0 | 1.14 | **só corrigido** (6/6) |
| fishtruce | conduct.js | 120 | 7 | 0 | 0 | 0.57 | **avaliada** |
| burnpact | conduct.js | 42 | 6 | 0 | 0 | 0.02 | **avaliada** |
| pledge | social.js | 16 | 6 | 0 | 0 | 0.38 | **só corrigido** (1/6) |
| lend | social.js | 7 | 6 | 1 | 0 | 0.63 | **só corrigido** (1/6) |
| territory | social.js | 5 | 5 | 0 | 0 | 0.11 | **só corrigido** (1/6) |
| gcession | (composto) | 5 | 5 | 0 | 0 | 0.04 | **avaliada** |
| custody | social.js | 16 | 4 | 0 | 0 | 0.04 | **avaliada** |
| grecognize | claims.js | 105 | 3 | 0 | 0 | 0.02 | **avaliada** |
| union | social.js | 8 | 3 | 0 | 0 | 0.07 | **avaliada** |
| commonuse | social.js | 9 | 2 | 0 | 0 | 0.05 | **avaliada** |
| reserve | claims.js | 2 | 2 | 0 | 0 | 0.09 | **avaliada** |
| socorro e informação | social.js | 2 | 2 | 0 | 0 | 0.36 | **só corrigido** (3/6) |
| paz e socorro | social.js | 2 | 2 | 0 | 0 | 0.11 | **só corrigido** (1/6) |
| partilha e paz | social.js | 2 | 2 | 0 | 0 | 0.02 | **só corrigido** (1/6) |
| sanctionRaid | social.js | 2 | 2 | 0 | 0 | 0.07 | **avaliada** |
| seekAid | (composto) | 2 | 2 | 0 | 0 | 0.00 | **avaliada** |
| seekPeace | (composto) | 2 | 2 | 0 | 0 | 0.00 | **avaliada** |
| seekGuard | (composto) | 2 | 2 | 0 | 0 | 0.00 | **avaliada** |
| seekOutgroup | (composto) | 2 | 2 | 0 | 0 | 0.00 | **avaliada** |
| seekBoycott | (composto) | 2 | 2 | 0 | 0 | 0.00 | **avaliada** |
| arsonCheater | (composto) | 2 | 2 | 0 | 0 | 0.43 | **só corrigido** (5/6) |
| seekArsonCheater | (composto) | 2 | 2 | 0 | 0 | 0.00 | **avaliada** |
| banquete combinado | (composto) | 2 | 2 | 0 | 0 | 0.27 | **só corrigido** (6/6) |
| fuel | social.js | 8 | 1 | 0 | 0 | 0.07 | **avaliada** |
| warpact | social.js | 5 | 1 | 0 | 0 | 0.03 | **avaliada** |
| commonland | social.js | 5 | 1 | 0 | 0 | 0.03 | **avaliada** |
| gopen | (composto) | 5 | 1 | 0 | 0 | 0.01 | **avaliada** |
| mutirão condicional | (composto) | 2 | 1 | 0 | 0 | 0.21 | **só corrigido** (3/6) |
| trégua de ofício | (composto) | 1 | 1 | 0 | 0 | 0.31 | **só corrigido** (6/6) |
| rede de ofícios | (composto) | 1 | 1 | 0 | 0 | 0.24 | **só corrigido** (6/6) |
| duel | conduct.js | 1355 | 0 | 0 | 0 | -0.61 | **sem valor** |
| guseswap | claims.js | 105 | 0 | 0 | 0 | -0.06 | **sem valor** |
| outgroup | social.js | 2 | 0 | 0 | 0 | -0.60 | **sem valor** |
| execution | social.js | 2 | 0 | 0 | 0 | -1.15 | **sem valor** |
| mandate | claims.js | 0 | 0 | 0 | 0 |  | **nunca** |
| flagtruce | claims.js | 0 | 0 | 0 | 0 |  | **nunca** |
| flagswap | claims.js | 0 | 0 | 0 | 0 |  | **nunca** |
| glicense | claims.js | 0 | 0 | 0 | 0 |  | **nunca** |
| fundpeace | conduct.js | 0 | 0 | 0 | 0 |  | **só cenário** (vila) |
| fundloot | conduct.js | 0 | 0 | 0 | 0 |  | **nunca** |
| expedition | conduct.js | 0 | 0 | 0 | 0 |  | **nunca** |
| fireTruce | fogo-guerra.js | 0 | 0 | 0 | 0 |  | **só cenário** (guerra, letras) |
| fund | social.js | 0 | 0 | 0 | 0 |  | **nunca** |
| commons | social.js | 0 | 0 | 0 | 0 |  | **nunca** |
| cofound | social.js | 0 | 0 | 0 | 0 |  | **só corrigido** (6/6) |
| gathering | social.js | 0 | 0 | 0 | 0 |  | **só corrigido** (5/6) |
| vigia da roça | social.js | 0 | 0 | 0 | 0 |  | **nunca** |
| trégua de pesca | social.js | 0 | 0 | 0 | 0 |  | **nunca** |
| amizade comercial | social.js | 0 | 0 | 0 | 0 |  | **nunca** |
| alliance | social.js | 0 | 0 | 0 | 0 |  | **nunca** |
| cuidado combinado | (composto) | 0 | 0 | 0 | 0 |  | **só corrigido** (2/6) |
| gterritory | (composto) | 0 | 0 | 0 | 0 |  | **nunca** |
| ofícios complementares | (composto) | 0 | 0 | 0 | 0 |  | **só corrigido** (4/6) |
| vigília por ofício | (composto) | 0 | 0 | 0 | 0 |  | **nunca** |
| seekFireTruce | (composto) | 0 | 0 | 0 | 0 |  | **nunca** |
| arsonRaid | (composto) | 0 | 0 | 0 | 0 |  | **só corrigido** (3/6) |
| seekArsonRaid | (composto) | 0 | 0 | 0 | 0 |  | **nunca** |
| arsonClaim | (composto) | 0 | 0 | 0 | 0 |  | **só corrigido** (2/6) |
| seekArsonClaim | (composto) | 0 | 0 | 0 | 0 |  | **nunca** |
| arsonFund | (composto) | 0 | 0 | 0 | 0 |  | **só corrigido** (2/6) |
| seekArsonFund | (composto) | 0 | 0 | 0 | 0 |  | **nunca** |
| arsonUse | (composto) | 0 | 0 | 0 | 0 |  | **só cenário** (guerra) |
| seekArsonUse | (composto) | 0 | 0 | 0 | 0 |  | **nunca** |

### Verbos das cláusulas

Peças com que os pactos são montados. As cláusulas `do`/`not` aceitam qualquer ação da seção 1, qualquer alvo e qualquer condição da lista de fatos.

| chave | o que é | estado |
|---|---|---|
| `abstain` |  | ocorre (1/4) |
| `adopt` |  | **só corrigido** (2/6) |
| `aid` |  | ocorre (4/4) |
| `boycott` |  | ocorre (3/4) |
| `brigade` |  | ocorre (1/4) |
| `build` |  | **só corrigido** (6/6) |
| `care` |  | ocorre (2/4) |
| `deposit` |  | **só corrigido** (2/6) |
| `exclusive` |  | **só corrigido** (1/6) |
| `give` |  | ocorre (4/4) |
| `grant` |  | ocorre (4/4) |
| `lend` |  | **só corrigido** (1/6) |
| `noburn` |  | ocorre (1/4) |
| `peace` |  | **só corrigido** (6/6) |
| `protect` |  | ocorre (1/4) |
| `report` |  | ocorre (2/4) |
| `ritual` |  | **só corrigido** (5/6) |
| `share` |  | ocorre (2/4) |
| `wed` |  | **nunca** |

## 3. Regras, normas e governo

### Normas (costumes que podem virar regra)

| chave | o que é | estado |
|---|---|---|
| `aid` | Socorrer o vizinho sem comida com 0 das reservas | **só corrigido** (1/6) |
| `brigade` | Acudir juntos aos incêndios num raio de 300 px | **nunca** |
| `give` | Partilhar 0 da produção com o vizinho mais pobre | **só corrigido** (2/6) |
| `deposit` | Destinar 0 da produção ao fundo comum | **só corrigido** (6/6) |
| `guard` | Vigiar o fundo comum com 0 do trabalho | **nunca** |
| `fundcap` | Cada um retira, por minuto, no máximo 0 do estoque de um fundo | **nunca** |
| `fundmin` | Só retira do fundo quem já pôs nele ao menos 0 do que produz | **nunca** |
| `tribute` | Entregar 0 da produção à liderança do grupo | **só corrigido** (1/6) |
| `rent` | Quem usa recurso reivindicado por outro repassa 0 do que extrai | **nunca** |
| `respect` | Não usar recursos protegidos por outra pessoa · espelho: `trespass` | ocorre (1/4) |
| `boycott` | Recusar acordos com quem trapaceia e barrá-los nos fundos · espelho: `pardon` | ocorre (3/4) |
| `report` | Contar aos outros quem descumpriu acordos | ocorre (2/4) |
| `honor` | Aceitar e honrar marcas de crédito | **nunca** |
| `build` | Ajudar a construir o fundo comum e o abrigo coletivo | **nunca** |
| `ritual` | Reunir-se ao entardecer e oferecer conchas | **só corrigido** (4/6) |
| `burn` | Queimar oferendas no fogo ao anoitecer | **nunca** |
| `nofire` | Não atear fogo à mata · espelho: `setfire` | **só corrigido** (2/6) |
| `care` | Dar 0 da comida a quem cria os filhos que tem com você | **nunca** |
| `exclusive` | Quem está unido não se deita com outros · espelho: `open` | **nunca** |
| `endogamy` | Não se unir a gente de fora do grupo · espelho: `exogamy` | ocorre (4/4) |
| `peace` | Não atacar gente do próprio grupo · espelho: `assaultKin` | **só corrigido** (2/6) |
| `fine` | Multar quem descumpre o combinado; quem flagra fica com a multa | **nunca** |
| `quota` | Não tirar de cardumes, juncais e trigais quase esgotados · espelho: `drain` | **nunca** |
| `wergeld` | Pagar à família de quem foi morto para encerrar a vingança | ocorre (1/4) |
| `secret` | Ensinar o ofício só a parentes e aprendizes · espelho: `teach` | **nunca** |
| `feast` | Quem tem fartura oferece banquete aos vizinhos | **nunca** |
| `market` | Não brigar no lugar das trocas · espelho: `brawl` | **nunca** |
| `repay` | Retribuir a quem ofereceu banquete | **nunca** |
| `avenge` | Revidar contra quem atacar um parente | **nunca** |
| `defend` | Defender quem é do grupo quando for atacado | **nunca** |
| `noassault` | Não agredir gente do próprio grupo · espelho: `assaultKin` | ocorre (2/4) |
| `nosteal` | Não roubar abrigos nem pessoas do próprio grupo · espelho: `raidKin` | ocorre (4/4) |
| `nooutgroupraid` | Não saquear pessoas de fora do grupo · espelho: `raidOutsiders` | **nunca** |
| `nooutgroupassault` | Não agredir pessoas de fora do grupo · espelho: `fightOutsiders` | **só corrigido** (6/6) |
| `executeRulebreaker` | Executar quem descumpre as regras do grupo | **nunca** |
| `guardExecuteRulebreaker` | Vigias executam infratores reconhecidos pelo grupo | **nunca** |
| `fightOutsiders` | Atacar pessoas de fora do grupo | **nunca** |
| `guardFightOutsiders` | Combatentes atacam pessoas de fora do grupo | **nunca** |
| `raidOutsiders` | Saquear pessoas de fora do grupo | **nunca** |
| `specialistRaidOutsiders` | Saqueadores atacam pessoas de fora do grupo | **nunca** |
| `raidRulebreakers` | Saquear infratores reconhecidos pelo grupo | **nunca** |
| `pactAid` | Buscar pactos de ajuda mútua com outros membros | **nunca** |
| `pactGuard` | Buscar pactos de proteção com outros membros | **nunca** |
| `pactPeace` | Buscar pactos de paz com outros membros | **nunca** |
| `pactRaid` | Buscar pactos de saque conjunto com outros membros | **nunca** |
| `pactOutgroup` | Buscar pactos de agressão contra outsiders | **nunca** |
| `pactBoycott` | Buscar pactos de boicote contra outsiders | **nunca** |
| `pactAny` | Buscar algum pacto mutuamente aceitável | **nunca** |
| `nofundraid` | Não saquear fundos comuns · espelho: `fundraid` | **só corrigido** (6/6) |
| `replant` | Quem derruba árvore planta outra | **nunca** |
| `lowfish` | Não pescar em cardume quase esgotado · espelho: `fishlow` | ocorre (1/4) |
| `trespass` | Usar recursos protegidos por outra pessoa | **nunca** |
| `open` | Quem está unido também se deita com outros | **nunca** |
| `exogamy` | Unir-se a gente de fora do grupo | **nunca** |
| `pardon` | Aceitar acordos com quem trapaceou | ocorre (1/4) |
| `teach` | Ensinar o ofício a qualquer um | **só corrigido** (2/6) |
| `composed` | Norma composta | **só corrigido** (3/6) |
| `noburnkin` | Não atear fogo a bens e lavouras do próprio grupo · espelho: `burnkin` | **nunca** |
| `noburndry` | Não atear fogo em tempo de seca · espelho: `burndry` | **nunca** |
| `feedhearth` | Alimentar a fogueira comum à noite | **nunca** |
| `nounattended` | Não acender fogueira sem ninguém acordado por perto · espelho: `unattended` | **nunca** |
| `nostoneless` | Não acender fogueira sem pedra para cercá-la · espelho: `stoneless` | **nunca** |
| `cleanbrush` | Limpar o mato seco ao redor em tempo de seca | **nunca** |
| `dutykeeper` | Quem está junto de fogueira acesa à noite a alimenta | **nunca** |
| `keephearth` | Reacender a fogueira comum quando se apaga à noite | **nunca** |
| `assaultKin` | Agredir gente do próprio grupo | **nunca** |
| `raidKin` | Roubar abrigos e pessoas do próprio grupo | **nunca** |
| `fundraid` | Saquear fundos comuns | **nunca** |
| `fishlow` | Pescar em cardume quase esgotado | ocorre (1/4) |
| `drain` | Tirar de cardumes, juncais e trigais quase esgotados | ocorre (2/4) |
| `setfire` | Atear fogo à mata | **nunca** |
| `burnkin` | Atear fogo a bens e lavouras do próprio grupo | **nunca** |
| `unattended` | Acender fogueira sem ninguém por perto | **nunca** |
| `stoneless` | Acender fogueira sem pedra para cercá-la | **nunca** |
| `burndry` | Atear fogo mesmo em tempo de seca | **nunca** |
| `brawl` | Brigar perto do lugar das trocas | **nunca** |
| `gclaim` | Reivindicar para o grupo o que se encontra e se usa | **nunca** |
| `noclaimself` | Não reivindicar recursos só para si · espelho: `claimself` | **nunca** |
| `nogclaim` | Ninguém reivindica em nome do grupo por conta própria · espelho: `gclaim` | **só corrigido** (1/6) |
| `grespect` | Não usar o que outro grupo reivindica · espelho: `guse` | **nunca** |
| `gdefend` | Vigiar o que o grupo reivindica | **nunca** |
| `noflagpull` | Não arrancar bandeiras de outros grupos · espelho: `flagpull` | **nunca** |
| `flagrite` | Reunir-se junto à bandeira do grupo para cantar o hino | **nunca** |
| `claimself` | Reivindicar recursos para si | **nunca** |
| `guse` | Usar o que outro grupo reivindica | **nunca** |
| `flagpull` | Arrancar bandeiras de outros grupos | **nunca** |

### Quem decide em cada domínio

| chave | o que é | estado |
|---|---|---|
| `guerra:chefe` | guerra: uma pessoa decide | **só cenário** (poder) |
| `guerra:conselho` | guerra: um conselho decide | **nunca** |
| `guerra:assembleia` | guerra: todos votam | **nunca** |
| `guerra:consenso` | guerra: só por consenso | ocorre (3/4) |
| `guerra:ninguem` | guerra: ninguém se destaca | ocorre (4/4) |
| `fala:chefe` | falar pelo grupo: uma pessoa decide | ocorre (1/4) |
| `fala:conselho` | falar pelo grupo: um conselho decide | **nunca** |
| `fala:assembleia` | falar pelo grupo: todos votam | **nunca** |
| `fala:consenso` | falar pelo grupo: só por consenso | ocorre (3/4) |
| `fala:ninguem` | falar pelo grupo: ninguém se destaca | ocorre (4/4) |
| `partilha:chefe` | partilha: uma pessoa decide | **só corrigido** (6/6) |
| `partilha:conselho` | partilha: um conselho decide | **nunca** |
| `partilha:assembleia` | partilha: todos votam | **nunca** |
| `partilha:consenso` | partilha: só por consenso | ocorre (3/4) |
| `partilha:ninguem` | partilha: ninguém se destaca | ocorre (4/4) |
| `juizo:chefe` | julgar disputas: uma pessoa decide | ocorre (2/4) |
| `juizo:conselho` | julgar disputas: um conselho decide | **nunca** |
| `juizo:assembleia` | julgar disputas: todos votam | **nunca** |
| `juizo:consenso` | julgar disputas: só por consenso | ocorre (3/4) |
| `juizo:ninguem` | julgar disputas: ninguém se destaca | ocorre (4/4) |
| `rito:chefe` | rituais: uma pessoa decide | **nunca** |
| `rito:conselho` | rituais: um conselho decide | **nunca** |
| `rito:assembleia` | rituais: todos votam | **nunca** |
| `rito:consenso` | rituais: só por consenso | ocorre (3/4) |
| `rito:ninguem` | rituais: ninguém se destaca | ocorre (4/4) |
| `oficio:chefe` | ofícios: uma pessoa decide | ocorre (4/4) |
| `oficio:conselho` | ofícios: um conselho decide | ocorre (4/4) |
| `oficio:assembleia` | ofícios: todos votam | **só corrigido** (2/6) |
| `oficio:consenso` | ofícios: só por consenso | ocorre (3/4) |
| `oficio:ninguem` | ofícios: ninguém se destaca | ocorre (4/4) |

### Normas de lugar votadas

| chave | o que é | estado |
|---|---|---|
| `peace` | Não brigar perto do fundo | **só corrigido** (2/6) |
| `market` | Trocar em paz perto do fundo | **nunca** |
| `nofire` | Não atear fogo perto do fundo | **só corrigido** (2/6) |
| `fine` | Quem descumpre algo perto do fundo paga multa | **nunca** |
| `share` | Quem come no fundo divide com quem está lá | **nunca** |
| `ritual` | Reunir-se no fundo ao entardecer | **só corrigido** (4/6) |
| `noassault` | Não agredir quem frequenta o fundo | **nunca** |
| `nosteal` | Não roubar quem frequenta o fundo | **só corrigido** (4/6) |
| `nooutgroupraid` | Não saquear outsiders perto do fundo | **nunca** |
| `nooutgroupassault` | Não agredir outsiders perto do fundo | **só corrigido** (6/6) |
| `nofundraid` | Não saquear o fundo comum | **só corrigido** (6/6) |

### Regimes de fundo comum

| chave | o que é | estado |
|---|---|---|
| `livre` | acesso livre | **só corrigido** (6/6) |
| `fichas` | fichas de trabalho | **nunca** |
| `plano` | planejador central | **só corrigido** (1/6) |
| `jfi` | iteração participativa | **nunca** |

### Regimes de acesso a recurso

| chave | o que é | estado |
|---|---|---|
| `rodizio` | rodízio | ocorre (4/4) |
| `quota` | cota por pessoa | ocorre (2/4) |
| `temporada` | temporada de colheita | ocorre (4/4) |
| `tecnologia` | limite de ferramenta | **nunca** |
| `taxa` | taxa de uso | **só corrigido** (1/6) |
| `fronteira` | fronteira de usuários | ocorre (4/4) |

### Origens de Estado

| chave | o que é | estado |
|---|---|---|
| `bandido` | bandido estacionário | **nunca** |
| `contrato` | contrato social | **só cenário** (guerra, poder) |
| `escribas` | Estado de escribas | **nunca** |
| `coalizao` | coalizão de grupos | **só corrigido** (2/6) |
| `imposicao` | imposição de um grupo | **nunca** |
| `individuo` | indivíduo erguido por vários grupos | **nunca** |
| `motim` | motim de policiais | **só corrigido** (1/6) |

### Regras sobre terra

| chave | o que é | estado |
|---|---|---|
| `excl` | uso exclusivo | ocorre (1/4) |
| `noEntry` | proibido entrar | ocorre (1/4) |
| `fee` | taxa de passagem | **nunca** |

### Formas de terra

| chave | o que é | estado |
|---|---|---|
| `individual` | terra de uma pessoa | ocorre (4/4) |
| `grupo` | terra de um grupo | **só corrigido** (6/6) |
| `comum` | terra aberta a todos | ocorre (1/4) |

### Especialização do grupo

| chave | o que é | estado |
|---|---|---|
| `kin` | clã | ocorre (4/4) |
| `craft` | guilda | **só cenário** (roca) |
| `defense` | exército | **nunca** |
| `place` | aldeia | ocorre (4/4) |

### Marcos políticos

| chave | o que é | estado |
|---|---|---|
| `chefia` | Chefia | ocorre (4/4) |
| `chefia_multipla` | Chefe de vários domínios | **só cenário** (poder) |
| `chefe_guerra` | Chefe de guerra | **só cenário** (poder) |
| `conselho` | Conselho | ocorre (4/4) |
| `assembleia` | Assembleia ou consenso | ocorre (3/4) |
| `acefalo` | Grupo sem chefes | ocorre (4/4) |
| `lider_entre_grupos` | Liderança entre grupos | **só corrigido** (2/6) |
| `poder_concentrado` | Poder concentrado | ocorre (4/4) |
| `proto_estado` | Proto-Estado (leitura) | **nunca** |
| `estado` | Estado | **só corrigido** (2/6) |
| `estado_policia` | Estado com policiais | **só corrigido** (2/6) |
| `estado_multigrupo` | Estado sobre vários grupos | **só corrigido** (2/6) |
| `imposto` | Cobrança regular | **só corrigido** (2/6) |
| `estado_crise` | Estado em crise | **só corrigido** (2/6) |
| `estado_queda` | Queda de Estado | **só corrigido** (1/6) |
| `guerra` | Guerra entre grupos | **só corrigido** (3/6) |
| `exercito` | Exército | **só corrigido** (3/6) |
| `tributo_grupos` | Tributo entre grupos | **só corrigido** (5/6) |
| `escribas` | Registro por escrito | **nunca** |
| `multas` | Multas | ocorre (3/4) |
| `wergeld` | Compensação de sangue | ocorre (3/4) |
| `normas_locais` | Normas votadas para lugares | **só corrigido** (6/6) |
| `normas_emergentes` | Normas emergentes | ocorre (4/4) |
| `normas_espelho` | Obrigação contrária a uma proibição | ocorre (3/4) |
| `mercado` | Lugar de trocas | ocorre (3/4) |
| `moeda` | Meio de troca | **nunca** |
| `credito` | Crédito | **só corrigido** (2/6) |
| `propriedade` | Propriedade reconhecida | **só corrigido** (6/6) |
| `canal_saque` | Predomínio: apropriação | ocorre (4/4) |
| `trabalho_pago` | Trabalho pago | ocorre (4/4) |
| `renda` | Renda de uso | ocorre (4/4) |
| `trabalho_forcado` | Trabalho forçado | ocorre (4/4) |
| `fundo` | Fundo comum construído | **só corrigido** (6/6) |
| `templo` | Templo | **só corrigido** (1/6) |
| `bandeira` | Bandeira de grupo | **nunca** |
| `federacao` | Federação de fundos | **nunca** |
| `planejador_firme` | Planejador entrincheirado | **nunca** |
| `estado_bandido` | Estado por bandido | **nunca** |
| `estado_contrato` | Estado por contrato | **só cenário** (guerra, poder) |
| `estado_escribas` | Estado por escribas | **nunca** |
| `estado_coalizao` | Estado por coalizao | **só corrigido** (2/6) |
| `estado_imposicao` | Estado por imposicao | **nunca** |
| `estado_individuo` | Estado por individuo | **nunca** |
| `estado_motim` | Estado por motim | **só corrigido** (1/6) |
| `canal_reciprocidade` | Reciprocidade | ocorre (1/4) |
| `canal_redistribuicao` | Redistribuição | **só cenário** (letras, poder, vila) |
| `canal_mercado` | Troca e crédito | ocorre (4/4) |
| `canal_assalariamento` | Trabalho pago | **só cenário** (guerra) |
| `canal_senhorial` | Renda de uso | **nunca** |
| `canal_escravista` | Trabalho forçado | **nunca** |
| `canal_saque` | Apropriação | ocorre (4/4) |

## 4. Tudo o que se constrói

### Obras (ideia → começo → pronta)

| chave | o que é | estado |
|---|---|---|
| `panela` | panela fixa · partes: conter, segurar fogo · doméstica | **nunca** |
| `fornalha` | fornalha · partes: segurar fogo, vedar · doméstica | **nunca** |
| `decantador` | decantador · partes: conter, filtrar · doméstica | **nunca** |
| `poco` | poço · partes: conduzir água · doméstica | **nunca** |
| `portao` | portão reforçado · partes: fechar, ancorar · doméstica | **nunca** |
| `armadilha` | armadilha de entrada · partes: prender, ancorar · doméstica | **nunca** |
| `silo` | silo elevado · partes: abrigar, elevar · doméstica | **nunca** |
| `carroca` | carroça com rodas · partes: girar · doméstica | **nunca** |
| `escavacao` | escavação · partes: · doméstica | **nunca** |
| `muro` | muro · partes: barrar, sustentar · coletiva | **nunca** |
| `ponte` | ponte · partes: sustentar, ancorar · coletiva | **nunca** |
| `templo` | templo · partes: elevar, abrigar · coletiva | **só corrigido** (1/6) |
| `praca` | praça · partes: cobrir, pavimentar · coletiva | **nunca** |
| `casacomercio` | casa de comércio · partes: abrigar, elevar · coletiva | **só cenário** (vila) |
| `moinho` | moinho · partes: girar, esmagar · coletiva | **nunca** |
| `torre` | torre de vigia · partes: avistar, segurar fogo · coletiva | **nunca** |
| `cais` | cais · partes: sustentar, ancorar · coletiva | **nunca** |
| `palhoca` | palhoça · partes: abrigar · doméstica | **nunca** |
| `taipa` | casa de taipa · partes: vedar, abrigar · doméstica · exige palhoca | **nunca** |
| `sobrado` | sobrado de pedra · partes: elevar, abrigar · doméstica · exige taipa | **nunca** |
| `monumento` | monumento · partes: elevar, abrigar · doméstica · exige sobrado | **nunca** |

### Aparelhos

| chave | o que é | estado |
|---|---|---|
| `forja` | forja | **nunca** |
| `altoforno` | alto-forno | **nunca** |
| `armadilha` | armadilha | ocorre (1/4) |
| `covo` | jiqui | **nunca** |
| `cerco` | cerco de pesca | **só cenário** (oficina, vila) |
| `forno` | forno | **só cenário** (letras) |
| `celeiro` | celeiro | **nunca** |
| `canal` | canal de irrigação | **nunca** |
| `varal` | varal de secar | **nunca** |
| `pote` | pote evaporativo | **nunca** |
| `moquem` | moquém | **nunca** |

### Construções com ação própria

| chave | o que é | estado |
|---|---|---|
| `buildfire` | acender fogueiras comuns | ocorre (4/4) |
| `buildsmithy` | erguer forjas | ocorre (3/4) |
| `buildarchive` | erguer casas de tabuletas | ocorre (1/4) |
| `buildgauge` | gaugeBuilt | ocorre (1/4) |
| `buildmarker` | markerBuilt | **nunca** |
| `digwell` | cavar poços | ocorre (2/4) |
| `digditch` | cavar valas | **só corrigido** (1/6) |
| `placebox` | pôr caixas | **só corrigido** (6/6) |
| `fenceland` | cercar terra | **só corrigido** (6/6) |

### Zonas e planejamento urbano

| chave | o que é | estado |
|---|---|---|
| `moradia` | zona de moradia | **nunca** |
| `comércio` | zona de comércio | **nunca** |
| `ritual` | zona de ritual | **nunca** |
| `oficina` | zona de oficina | **nunca** |
| `lavoura` | zona de lavoura | **só corrigido** (2/6) |

## 5. Técnica, bens e natureza

### Operações técnicas

"Ocorre" = alguém sabe uma receita com essa operação (inclui o saber inicial).

| chave | o que é | estado |
|---|---|---|
| `secar` |  | ocorre (4/4) |
| `defumar` |  | **só corrigido** (2/6) |
| `assar` |  | ocorre (4/4) |
| `cozer` |  | ocorre (1/4) |
| `carbonizar` |  | ocorre (1/4) |
| `fundir` |  | **nunca** |
| `fiar` |  | **nunca** |
| `tecer` |  | **nunca** |
| `calafetar` |  | **nunca** |
| `selar` |  | **nunca** |
| `curtir` |  | **só cenário** (guerra, roca, troca) |
| `tingir` |  | **nunca** |
| `vestir` |  | **nunca** |
| `serrar` |  | **nunca** |
| `talhar` |  | **nunca** |
| `torcer` |  | **nunca** |
| `lascar` |  | **nunca** |
| `moldar` |  | ocorre (4/4) |
| `trancar` |  | ocorre (4/4) |
| `encabar` |  | **nunca** |
| `salgar` |  | **nunca** |
| `fermentar` |  | **nunca** |
| `destilar` |  | **nunca** |
| `moer` |  | **só cenário** (roca, vila) |
| `enfeitar` |  | **nunca** |
| `amarrar` |  | ocorre (4/4) |
| `cozinhar` |  | **nunca** |
| `temperar` |  | **nunca** |
| `panificar` |  | **nunca** |
| `polir` |  | **nunca** |
| `revestir` |  | **nunca** |
| `costurar` |  | **só cenário** (oficina) |
| `armar` |  | **nunca** |
| `forrar` |  | **nunca** |

### Bens básicos

Fora desta lista, a técnica cria bens novos por combinação (pão, vaso, faca, mochila, roupa...).

| chave | o que é | estado |
|---|---|---|
| `f` | frutas | ocorre (4/4) |
| `g` | grãos | ocorre (1/4) |
| `m` | carne | ocorre (4/4) |
| `w` | madeira | ocorre (4/4) |
| `s` | pedra | ocorre (2/4) |
| `kw` | machado de madeira | ocorre (4/4) |
| `ks` | machado de pedra | ocorre (2/4) |
| `pw` | picareta de madeira | ocorre (2/4) |
| `ps` | picareta de pedra | ocorre (1/4) |
| `hw` | enxada de madeira | **só corrigido** (4/6) |
| `hs` | enxada de pedra | **só corrigido** (1/6) |
| `lw` | lança de madeira | **só corrigido** (3/6) |
| `ls` | lança de pedra | **só cenário** (guerra) |
| `tc` | tocha | ocorre (2/4) |
| `ar` | arco e flechas | ocorre (4/4) |
| `dd` | dardos | ocorre (4/4) |
| `c` | conchas | ocorre (4/4) |
| `v` | folhas | **só corrigido** (5/6) |
| `p` | peixe | ocorre (4/4) |
| `a` | argila | ocorre (3/4) |
| `j` | junco | ocorre (2/4) |
| `o` | minério de cobre | ocorre (4/4) |
| `l` | sal | **só cenário** (troca) |
| `r` | raízes | ocorre (4/4) |
| `u` | cogumelos | **só corrigido** (2/6) |
| `n` | castanhas | ocorre (4/4) |
| `q` | temperos | **nunca** |
| `z` | ervas medicinais | **nunca** |
| `y` | feijão | ocorre (4/4) |
| `t` | tâmaras | ocorre (4/4) |
| `i` | mel | ocorre (1/4) |
| `e` | ovos | **só corrigido** (4/6) |
| `h` | leite | **nunca** |
| `cr` | carroça | **nunca** |
| `ad` | adubo | ocorre (4/4) |
| `fe` | minério de ferro | ocorre (4/4) |
| `ag` | minério de prata | ocorre (4/4) |
| `au` | pepitas de ouro | ocorre (4/4) |
| `cm` | carvão mineral | **só cenário** (guerra, oficina, roca) |
| `cv` | carvão vegetal | **só cenário** (letras, oficina, roca) |
| `bc` | cobre | **só cenário** (oficina) |
| `bf` | ferro | ocorre (1/4) |
| `bp` | prata | **só cenário** (roca) |
| `bo` | ouro | **nunca** |
| `al` | algodão | **só corrigido** (2/6) |
| `la` | lã | **nunca** |
| `pe` | pele crua | ocorre (4/4) |
| `cc` | couro curtido | **nunca** |
| `tu` | urucum | **só cenário** (oficina) |
| `ta` | anil | **nunca** |
| `tj` | açafroa | **nunca** |
| `co` | cocos | **nunca** |
| `sm` | sal marinho | **nunca** |
| `fl` | flores | **nunca** |
| `rs` | resina | ocorre (4/4) |
| `ce` | cera | ocorre (1/4) |
| `pp` | própolis | ocorre (1/4) |
| `pu` | púrpura | **nunca** |
| `es` | especiarias | **nunca** |
| `kf` | machado de ferro | **só cenário** (oficina, roca) |
| `pf` | picareta de ferro | **nunca** |
| `hf` | enxada de ferro | **nunca** |
| `lf` | lança de ferro | **nunca** |
| `ac` | couraça de couro | **só cenário** (guerra) |
| `am` | armadura de ferro | **nunca** |
| `gr` | grelha de ferro | **nunca** |
| `cn` | canoa | **nunca** |
| `vl` | barco à vela | **nunca** |

### Depósitos naturais

"Ocorre" = alguém já teve o bem.

| chave | o que é | estado |
|---|---|---|
| `a` | barreiro de argila | ocorre (3/4) |
| `j` | juncal | ocorre (2/4) |
| `p` | cardume | ocorre (4/4) |
| `o` | veio de cobre | ocorre (4/4) |
| `fe` | veio de ferro | ocorre (4/4) |
| `ag` | veio de prata | ocorre (4/4) |
| `au` | aluvião de ouro | ocorre (4/4) |
| `cm` | afloramento de carvão | **só cenário** (guerra, oficina, roca) |
| `al` | algodoal | **só corrigido** (2/6) |
| `tu` | urucuzeiros | **só cenário** (oficina) |
| `ta` | anileiras | **nunca** |
| `tj` | açafroas | **nunca** |
| `co` | coqueiral | **nunca** |
| `sm` | salinas marinhas | **nunca** |
| `fl` | flores silvestres | **nunca** |
| `pu` | caramujos de púrpura | **nunca** |
| `es` | especiarias das ilhas | **nunca** |
| `cv` | monte de carvão | **só cenário** (letras, oficina, roca) |
| `l` | salina | **só cenário** (troca) |
| `g` | trigal selvagem | ocorre (1/4) |
| `r` | roçado de raízes | ocorre (4/4) |
| `u` | cogumelos | **só corrigido** (2/6) |
| `n` | castanheiras | ocorre (4/4) |
| `q` | pimenteiras e ervas aromáticas | **nunca** |
| `z` | ervas medicinais | **nunca** |
| `y` | feijão selvagem | ocorre (4/4) |
| `t` | tamareiras | ocorre (4/4) |
| `i` | colmeias | ocorre (1/4) |
| `e` | ninhal | **só corrigido** (4/6) |

### Animais domesticáveis

| chave | o que é | estado |
|---|---|---|
| `cabra` | cabra | **nunca** |
| `ovelha` | ovelha | **nunca** |
| `ave` | ave silvestre | **só corrigido** (3/6) |
| `cavalo` | cavalo | ocorre (4/4) |
| `boi` | boi selvagem | **nunca** |

### Culturas de roça

| chave | o que é | estado |
|---|---|---|
| `g` | trigo | **só corrigido** (5/6) |
| `y` | feijão | **só cenário** (roca) |
| `r` | mandioca | **nunca** |
| `f` | horta de frutas | ocorre (4/4) |
| `q` | pimenta | **nunca** |
| `z` | ervas | **nunca** |

### Doenças

| chave | o que é | estado |
|---|---|---|
| `infeccao` | ferida infeccionada | ocorre (4/4) |
| `disenteria` | disenteria | ocorre (4/4) |
| `febre` | febre do pântano | ocorre (2/4) |
| `gripe` | gripe | ocorre (4/4) |
| `veneno` | envenenamento | ocorre (4/4) |
| `vermes` | verminose | ocorre (4/4) |
| `carencia` | carência alimentar | **nunca** |

Preparos de remédio: mastigado cru, em cataplasma, em chá, em extrato decantado. Modos de cozinhar: cru, assado, cozido, no forno, fermentado, decantado. Biomas: várzea, pântano, serra, taiga, floresta, campo, selva, savana, deserto. Eventos de clima: seca, tempestade, geada, onda de calor, cheia.

## 6. Cultura, religião, moral e objetivos

### Objetivos de cada pessoa

| chave | o que é | estado |
|---|---|---|
| `survive` |  | ocorre (4/4) |
| `subsistence` |  | ocorre (4/4) |
| `share` |  | ocorre (4/4) |
| `rite` |  | ocorre (4/4) |
| `protectSacra` |  | **só corrigido** (3/6) |
| `publicWork` |  | **nunca** |
| `exchange` |  | ocorre (4/4) |

### Cismas ideológicos

| chave | o que é | estado |
|---|---|---|
| `quota` | Comunidade da Base | **nunca** |
| `sacra` | Culto da Fogueira | **nunca** |
| `famine` | Comunidade da Partilha | **nunca** |
| `prestige` | Tradição dos Ancestrais | **nunca** |

Eixos contínuos (não são eventos; cada pessoa tem um valor): cultura (valoriza conchas; valoriza oferendas ao fogo; gosta de se reunir; valoriza a partilha; valoriza uniões exclusivas; aceita estranhos); religião (pantheon, moralizing, proselytism, ritual_mode, eco_sacred, wealth_stance, outgroup_stance); ontologia (personhood_nonhuman, kin_boundary, agency_attribution, time_mode); moral (reciprocity, honor, purity, equality, obedience, kin_gender_ctrl, sanction_mode, codification).

### Crenças institucionais fortes (≥ 0,55)

| chave | o que é | estado |
|---|---|---|
| `credit` | crença do tipo credit:* | **só corrigido** (1/6) |
| `fund` | crença do tipo fund:* | **só corrigido** (6/6) |
| `group` | crença do tipo group:* | ocorre (4/4) |
| `house` | crença do tipo house:* | ocorre (1/4) |
| `labor` | crença do tipo labor:* | ocorre (4/4) |
| `moral` | crença do tipo moral:* | **nunca** |
| `muni` | crença do tipo muni:* | **nunca** |
| `pact` | crença do tipo pact:* | ocorre (4/4) |
| `relig` | crença do tipo relig:* | **nunca** |
| `rule` | crença do tipo rule:* | ocorre (3/4) |
| `sacra` | crença do tipo sacra:* | **nunca** |
| `state` | crença do tipo state:* | **só corrigido** (1/6) |

### Fatos que uma regra pode citar

Vocabulário das condições ("quando"). Disponíveis sempre; aqui não há ocorrência a medir.

| chave | o que é | estado |
|---|---|---|
| `energia` | Minha energia | ocorre (4/4) |
| `saude` | Minha saúde | ocorre (4/4) |
| `comida` | Minha comida (mão e caverna) | ocorre (4/4) |
| `bem` | Quanto tenho de | ocorre (4/4) |
| `vizinhoPobre` | Comida do vizinho mais pobre | ocorre (4/4) |
| `famintos` | Vizinhos com fome | ocorre (4/4) |
| `fundo` | Comida no meu fundo | ocorre (4/4) |
| `temFundo` | Existe fundo do meu grupo ou vizinhança | ocorre (4/4) |
| `distancia` | Distância até | ocorre (4/4) |
| `perto` | Quantos há por perto de | ocorre (4/4) |
| `cardume` | Estoque do recurso mais próximo (%) | ocorre (4/4) |
| `noite` | É noite | ocorre (4/4) |
| `seca` | Secura do lugar onde estou (0 a 1,5) | ocorre (4/4) |
| `gente120` | Pessoas acordadas a menos de 120 px (sem contar a si) | ocorre (4/4) |
| `pedra` | Pedra que carrego e guardo no abrigo | ocorre (4/4) |
| `fogueira120` | Há fogueira acesa a menos de 120 px | ocorre (4/4) |
| `estacao` | Estação do ano | ocorre (4/4) |
| `incendio` | Há incêndio no vale | ocorre (4/4) |
| `guerra` | Meu grupo está em guerra | ocorre (4/4) |
| `ataque` | Um parente ou alguém do grupo foi atacado há pouco | ocorre (4/4) |
| `idade` | Minha idade (anos) | ocorre (4/4) |
| `filhos` | Filhos vivos | ocorre (4/4) |
| `gravida` | Estou grávida ou amamentando | ocorre (4/4) |
| `doente` | Estou doente | ocorre (4/4) |
| `grupo` | Tamanho do meu grupo | ocorre (4/4) |
| `semGrupo` | Não tenho grupo | ocorre (4/4) |
| `foraGrupo` | Há alguém de outro grupo por perto | ocorre (4/4) |
| `estranhamento` | Estranhamento cultural das pessoas próximas | ocorre (4/4) |
| `status` | Meu prestígio (%) | ocorre (4/4) |
| `oficio` | Meu ofício é | ocorre (4/4) |
| `papel` | Meu papel é | ocorre (4/4) |
| `parceiroOficio` | Há por perto alguém cujo ofício é | ocorre (4/4) |
| `populacao` | População do vale | ocorre (4/4) |
| `tempo` | Minutos desde o início | ocorre (4/4) |

## 7. Efeitos medidos por módulo (contadores `s.tot.*`)

Cada contador marca um efeito concreto de um mecanismo. **Parados** = nunca saíram do zero em nenhuma partida da base.

| módulo | contadores | ativos na base | parados na base (✚ = voltou com as correções; ◦ = só em cenário) |
|---|---:|---:|---|
| aceiro.js | 2 | 0 | `aceiroCelulas` `aceiroN` |
| agro.js | 3 | 0 | `mutiraoDias`✚ `mutiraoParaDono`✚ `safraAtrasoPerda`✚ |
| agua.js | 13 | 1 | `watBuilders`✚ `watBuilt`✚ `watCells`✚ `watClean` `watDitchLost` `watDitchMin`✚ `watDitches`✚ `watExcl` `watSegs`✚ `watTend` `watWarn` `watWellLost` |
| aluguel.js | 6 | 0 | `aluguelFalta` `aluguelFaltaRegistrada` `aluguelFim_` `aluguelN` `aluguelPago` `aluguelRegistrado` |
| apiario.js | 1 | 0 | `apiarios` |
| avos.js | 6 | 0 | `avosFerramenta` `avosFim` `avosMin`✚ `avosN`✚ `avosRacao` `avosTerra`✚ |
| barcocoletivo.js | 2 | 0 | `barcoCarga` `barcoEmprestado` |
| base.js | 2 | 0 | `baseDados` `baseUnioes` |
| bigman.js | 2 | 0 | `bigmanGuarda` `bigmanPago` |
| caes.js | 6 | 0 | `caes` `caoAviso` `caoCarne` `caoEncontros` `caoFugiu` `caoMordidas` |
| campanha.js | 4 | 0 | `armDeserted` `campFome` `campPatio`✚ `campRacao` |
| caribu.js | 6 | 3 | `rotaGravada` `rotaPerdida` `rotaViagem` |
| casamento.js | 2 | 2 | nenhum |
| causal.js | 4 | 0 | `causaConfirmada` `causaNegada` `causaRancor` `causaVista` |
| cavalaria.js | 7 | 5 | `horCartMin` `horFletch_` |
| cera.js | 3 | 2 | `colmeiasMortas`✚ |
| chiefly.js | 3 | 0 | `chiefDesercao` `chiefDevolvido` `chiefTributo` |
| coesaoelite.js | 2 | 0 | `eliteGuarda`◦ `elitePago`◦ |
| colisao.js | 4 | 2 | `wallBloqFundo` `wallPuloFundo` |
| compensacao.js | 3 | 0 | `compensacoes` `compensacoes3` `compensado` |
| conduct.js | 6 | 0 | `adicoExcused` `adicoFine` `adicoOrElse` `adicoUnproven` `sacraReact`✚ `sacraViol`✚ |
| conselhos.js | 1 | 0 | `conselhoSeca` |
| consignacao.js | 11 | 0 | `consigComissao` `consigDeposito`✚ `consigDevolvido` `consigFalta` `consigFim_` `consigUnidades`✚ `consigVenda` `mercadorCompra` `mercadorFim` `mercadorGanho` `mercadorVenda` |
| coordenacao.js | 1 | 0 | `coordPerda`✚ |
| cuidado.js | 2 | 0 | `careWageOffers` `careWageOn` |
| destilar.js | 3 | 0 | `banqueteComAguardente` `destiladoServido` `doses` |
| diplomacia.js | 4 | 0 | `dipAjuda` `dipAlianca` `dipAnexacao` `dipTributo` |
| dividavoto.js | 1 | 0 | `votosPorDivida` |
| domar.js | 4 | 0 | `estacas`◦ `iscas` `pastorTurnos` `pisoteio` |
| economy.js | 12 | 8 | `brigadeActs` `safraPerdida`✚ `safraPerdidaLotes`✚ `warAmbushCuts`✚ |
| entes.js | 1 | 0 | `regNetEntes` |
| entressafra.js | 6 | 0 | `safraCalote`✚ `safraEmprestado`✚ `safraN`✚ `safraPago`✚ `safraPerdido`✚ `safraRegistrado` |
| escala.js | 1 | 0 | `escalaPerda`✚ |
| escritura.js | 3 | 0 | `escHerdadas` `escPaga` `escPerdidas` |
| espec.js | 3 | 0 | `especMorreu` `especNasceu` `espec_` |
| especefeitos.js | 2 | 0 | `especEnsino` `especLaco` |
| estado.js | 35 | 1 | `cartaFalta` `cartaFirmada` `cartaRompida` `estCreditoDado`◦ `estCreditoPago`◦ `estCreditoPerdoado` `estDiffTax`✚ `estExpS`✚ `estExpanded` `estExposed` `estFell`✚ `estFormed`✚ `estFormed_` `estLicencaNegada` `estLicencaRecolhida` `estLicencaVendida` `estMutiny`✚ `estOverthrown` `estPrice`◦ `estPriceUnits`◦ `estSecession` `estSplit`✚ `estSuccession` `estTaxUnits`✚ `estToll`✚ `muniBorn` `muniFell` `muniMayor` `muniReclama` `muniRepasse` `tratadoFalta` `tratadoFirmado` `tratadoIsento` `tratadoRompido` |
| estratos.js | 2 | 1 | `guardaFurto` |
| exercito.js | 13 | 0 | `armDead`◦ `armDeserted` `armEnd_` `armEnded`✚ `armFormed`✚ `armLoot`✚ `armMarch`✚ `armMarchSteps`◦ `armMen`✚ `armMen_min`✚ `armSuccession` `armTribute`◦ `armWidowAid` |
| federacao.js | 3 | 0 | `fedSaidas` `fedSaque` `fedVotos` |
| ferraria.js | 7 | 3 | `ferForged`◦ `ferLost` `ferTaxa`◦ `ferTend` |
| flechasfogo.js | 2 | 0 | `flechaFogo` `flechaResina` |
| flores.js | 2 | 2 | nenhum |
| fogo.js | 1 | 0 | `fireBlocked` |
| fogueiras.js | 24 | 12 | `fireAtFund` `fireBuilt_` `fireBuilt_stone` `fireDuty_` `fireOut` `fireRelit` `fireSanc_crime`✚ `fireSanc_grave` `fireSanc_leve` `fireSpark`◦ `fireSparkAvoided` `fireWergeld` |
| fumaca.js | 3 | 0 | `fumacaDano` `fumacaDose`◦ `fumacaFuga` |
| geada.js | 3 | 2 | `geadaMortes` |
| habito.js | 3 | 2 | `habitoLaco`✚ |
| incendio.js | 5 | 0 | `arsonCase`✚ `arsonFined`✚ `arsonRefused` `arsonTried`✚ `arsonUnproven` |
| lands.js | 18 | 7 | `landBox`✚ `landBreach` `landCommons` `landEnclosed`✚ `landFeeN` `landFeeUnits` `landFund`✚ `landGroup`◦ `landRule_` `landSize` `waterDisputes` |
| lavoura.js | 1 | 1 | nenhum |
| marca.js | 3 | 2 | `marcaGuilda` |
| marcador.js | 3 | 0 | `markerBuilt` `markerLost` `markerWarn` |
| mediacao.js | 3 | 0 | `mediacaoOk` `mediacaoTaxa` `mediacaoTent` |
| migrante.js | 3 | 2 | `migrNaturalizado` |
| moagem.js | 3 | 0 | `dorDente` `moagemEsforco` `moagemMoido` |
| mobilizacao.js | 4 | 0 | `mobilConfisco` `mobilDesertor` `mobilIgnorou`◦ `mobilPrestigio`✚ |
| mofo.js | 2 | 1 | `roedorPerda`◦ |
| moinho.js | 2 | 0 | `moinhoRoubo` `moinhoRouboVisto` |
| moinhotempo.js | 7 | 0 | `moinhoMoleiroGanho` `moinhoParado` `moinhoPicada` `moinhoQuebra` `moinhoQuebra_` `moinhoReparo` `moinhoTurno` |
| myrdal.js | 2 | 2 | nenhum |
| patrulha.js | 1 | 1 | nenhum |
| pavor.js | 2 | 2 | nenhum |
| piro.js | 3 | 0 | `piroDivida`✚ `piroSoma`◦ `piroValor`✚ |
| planejamento.js | 8 | 0 | `planAppointed`✚ `planGroupZones` `planMonumentSize` `planMonuments` `planRoads` `planZone_` `planZones`✚ `planZonesDropped` |
| pluviometro.js | 5 | 1 | `gaugeFalse` `gaugeHit`✚ `gaugeLost` `gaugeWarn`✚ |
| polity.js | 2 | 1 | `truceBlocked` |
| posse.js | 7 | 6 | `cavaReprovado` |
| postos.js | 2 | 0 | `postoBloqueio` `postoTurno` |
| pote.js | 3 | 0 | `poteAgua` `poteMolhado` `potePoupou` |
| poupanca.js | 1 | 1 | nenhum |
| protecao.js | 2 | 0 | `landGuardFire` `landGuardRaid` |
| queimadura.js | 7 | 0 | `burnHealed`✚ `burns`✚ `cropBurnedYield` `cropsBurned` `granaryBurned`✚ `granaryBurnedAmt`✚ `panic`◦ |
| redecuidado.js | 3 | 0 | `cuidado` `cuidado4`✚ `cuidadoRacao` |
| registro.js | 21 | 5 | `manualDestroyed` `manualExpired` `manualRead` `manualWritten` `regAudits` `regFees` `regJubileeUnits` `regJubilees` `regM` `regN` `regNetEntesN` `regNetMulti` `regNetUnits` `regNets` `regTakeover` `regWergeldFalta` |
| regras.js | 1 | 1 | nenhum |
| reparacao.js | 2 | 1 | `via_` |
| reserva.js | 4 | 0 | `reservaDeposito`✚ `reservaNegado`✚ `reservaPerda`✚ `reservaSaque`◦ |
| resina.js | 1 | 1 | nenhum |
| sacra.js | 3 | 1 | `sacraFogo` `sacraFogoReacao` |
| scout.js | 2 | 0 | `scoutCells` `scouts` |
| seguro.js | 4 | 1 | `seguroPago` `seguroPremio` `seguroSinistros` |
| social.js | 14 | 11 | `casaHerdada` `votoParcial` `votoSemParcial` |
| sombra.js | 1 | 1 | nenhum |
| spots.js | 2 | 2 | nenhum |
| subgrupos.js | 3 | 3 | nenhum |
| sublotes.js | 8 | 1 | `subComum` `subFalta` `subFim_` `subForo` `subPreco` `subRegistrado` `subVenda` |
| sustento.js | 3 | 3 | nenhum |
| technic.js | 1 | 0 | `igniteAccel` |
| terraestado.js | 1 | 0 | `terraEstado` |
| torre.js | 3 | 0 | `torreAviso` `torreFalhou` `torreLenha` |
| tributo.js | 5 | 0 | `aliancaDesfeita` `aliancaFirmada` `tributoExigido` `tributoPago` `tributoRecusado` |
| urbano.js | 15 | 3 | `consBreach` `consDep` `consFechada` `consFee` `consLost` `consReturn` `consRevezamento`◦ `consSale` `dutyMin` `dutyTurnos` `dutyVago` `urbanOverMin`✚ |
| urso.js | 3 | 1 | `ursoBarrado` `ursoComidaDestruida` |
| ursofome.js | 3 | 2 | `ursoFuria` |
| vias.js | 1 | 0 | `roadPaved`◦ |
| vigia.js | 5 | 3 | `vigiaEspantou` `vigiaFalhou` |
| works.js | 3 | 0 | `lotMin` `obraMolhada` `siloN` |

## 8. Chaves de configuração (`cfg.*`): 325

`aceiro` (aceiro) · `acolhimento` (life, migrante) · `adico` (conduct) · `adicoExcuse` (conduct) · `adminFee` (conselhos) · `agua` (agua, lands) · `altruism` (health, social) · `aluguel` (aluguel) · `ambienteObra` (works) · `apiario` (apiario, flores) · `arsonNash` (regras) · `arsonTrial` (incendio) · `avos` (avos) · `avosBens` (avos) · `barcoCarga` (barcocoletivo) · `barcoComum` (barcocoletivo) · `barcoVela` (barcocoletivo, economy) · `base` (base) · `batchProcessing` (technic) · `bearHunger` (ursofome) · `bigman` (bigman) · `bloodLock` (social) · `boycottMate` (social) · `bridges` (world) · `bridgeWear` (oficios) · `burnInjury` (economy, fogo-guerra) · `buscaParceiro` (casamento) · `busyBargain` (social) · `caes` (caes) · `cais` (works) · `campanha` (campanha) · `careWage` (cuidado) · `caribu` (caribu) · `carryRisk` (economy) · `carta` (estado) · `casaClima` (works) · `casamentoHeranca` (casamento) · `causal` (causal) · `causalPactos` (social) · `cavalos` (cavalaria) · `cavalosCria` (economy) · `cera` (cera) · `chiefly` (chiefly) · `clayIdea` (technic) · `climate` (climate, editor) · `collective` (economy, editor) · `commons` (regras) · `compensacao` (compensacao) · `compose` (social) · `composeBoost` (regras) · `conformity` (cuisine, life) · `conselhoSeca` (conselhos) · `consigItinerante` (consignacao) · `consignacao` (consignacao) · `contribution` (editor) · `controleReprodutivo` (reproducao) · `cookKeep` (economy) · `cookMeal` (economy) · `cookNight` (economy) · `cookPlan` (economy) · `coordCusto` (coordenacao) · `coSleep` (social) · `coSleepTie` (social) · `councilBounded` (conselhos) · `councilRecords` (conselhos) · `councils` (conselhos) · `court` (economy) · `courtSeek` (economy) · `courtTrack` (economy) · `cozerIdea` (technic) · `credito` (estado) · `creds` (creds) · `cuisine` (cuisine) · `dbgDebt` (regras) · `dbgInstall` (technic) · `debtbond` (regras) · `descoberta` (descoberta, saber) · `destilar` (destilar, technic) · `diplomacia` (diplomacia) · `disease` (editor, health) · `dissuasao` (dissuasao) · `disutility` (social) · `diversity` (economy, life) · `dividaVoto` (dividavoto) · `docile` (editor, nature) · `domarCorda` (domar) · `domarIsca` (domar) · `drift` (life, works) · `dutyPost` (urbano) · `ecology` (agro, economy) · `elite` (coesaoelite, elite) · `entressafra` (entressafra) · `epistemology` (knowledge, life) · `escala` (escala) · `escritaFacil` (registro) · `escritura` (escritura) · `espec` (espec, especefeitos) · `especEfeitos` (especefeitos) · `estado` (estado) · `evolve` (analysis, editor) · `exercito` (campanha, exercito) · `exodus` (regras) · `explore` (social) · `exploreDrive` (economy) · `famineRaid` (economy) · `fastStrike` (ataque-rapido) · `feastFundCredit` (polity) · `fecundity` (life) · `fedSaida` (federacao) · `fedTokens` (conselhos) · `fenceFund` (lands, oficios) · `ferraria` (ferraria) · `fertility` (editor, nature) · `fireLevels` (fogo) · `firePacts` (fogo-guerra, social) · `fireSanctions` (fogueiras) · `fireSkill` (technic) · `fireSpread` (climate, fogo-guerra) · `fireTactics` (economy, exercito) · `flechaFogo` (flechasfogo) · `floresMel` (flores) · `floresSazonal` (flores) · `fogSpark` (fogueiras) · `fogueiras` (cuisine, fogueiras) · `fords` (world) · `frameworks` (regras) · `fumaca` (fumaca, social) · `fundOff` (lands) · `fundRules` (editor, social) · `funds` (editor, world) · `geada` (geada) · `gossip` (editor, polity) · `granaryAdvantage` (economy, lands) · `groupLandGuard` (protecao) · `groups` (analysis, editor) · `growth` (editor, technic) · `guardaBem` (estratos) · `habitLoop` (regras) · `habito` (habito) · `habitoSancao` (habito) · `hearthRepel` (fogueiras) · `heresia` (relig) · `hibernation` (urso) · `hiddenFlaw` (estratos) · `hunting` (economy) · `ideology` (ideology-tree, ideology) · `ideologyLanguageGate` (language-ideology) · `idleW` (ferraria) · `imitation` (regras) · `imprint` (editor, regras) · `innovation` (agro, caes) · `institutions` (editor, polity) · `kilnIdea` (technic) · `kilnPull` (technic) · `knowledgeZero` (descoberta, knowledge) · `knowShare` (social) · `lactMin` (life) · `lands` (agua, lands) · `langAdicoGate` (conduct, knowledge) · `langDrift` (editor, lang) · `langStartLevel` (lang) · `languages` (editor, lang) · `lavouraRisco` (agro, lavoura) · `learning` (economy, editor) · `leverage` (regras) · `licenca` (estado) · `liquidez` (estratos) · `loadEnergy` (economy) · `loadSlow` (economy) · `lodging` (urbano) · `lotacao` (works) · `mapSize` (editor, world) · `marca` (marca, social) · `marcador` (marcador) · `margemAgua` (works) · `mediacao` (mediacao) · `memoryDecay` (social) · `mendTestFirst` (oficios) · `meta` (regras) · `migrante` (migrante) · `migranteTruce` (migrante) · `minoria` (social) · `modoGuerra` (mobilizacao) · `moeda` (moeda) · `moerFarinha` (technic) · `mofo` (mofo) · `moinhoPosse` (moinho) · `moinhoTempo` (moinhotempo) · `monitor` (estratos) · `moralTree` (moral) · `mortality` (life) · `mutirao` (agro) · `myrdal` (myrdal) · `nightDanger` (life, oficios) · `noBoosts` (regras) · `obrasFuncao` (works) · `ocean` (world) · `oceanScale` (world) · `onto` (relig) · `opportunityCost` (conduct, oportunidade) · `ornSimbolo` (works) · `pactoContexto` (social) · `parochial` (social) · `patrolVote` (patrulha) · `pavor` (pavor) · `peaceOpportunity` (social) · `pisoteio` (domar) · `planAggregate` (conselhos) · `planLag` (conselhos) · `planning` (planejamento) · `pluvio` (pluviometro) · `population` (analysis, app) · `portao` (urso, works) · `portChoke` (polity) · `ports` (polity) · `posseCaverna` (posse) · `postos` (postos) · `pote` (pote) · `poupanca` (poupanca) · `poupancaW` (poupanca) · `preservationChain` (technic) · `pressure` (conduct, editor) · `prestige` (regras) · `priceCtl` (estado) · `primeiroGolpe` (economy) · `prodG` (agro, economy) · `prodK` (economy) · `prodS` (economy, technic) · `productionPlans` (estratos) · `profiles` (editor, genome) · `protection` (editor) · `proteinNeed` (economy) · `punishment` (conduct, editor) · `pyramid` (economy, editor) · `pyramidKids` (economy) · `quotaFission` (regras, reproducao) · `racaoCurada` (racao) · `raidOpp` (economy, editor) · `ration` (regras) · `rawLore` (cuisine) · `reactiveCombat` (combate, economy) · `reciprocity` (editor) · `redeCuidado` (redecuidado) · `regEntes` (entes) · `registro` (conduct, escritura) · `regWergeld` (registro) · `reify` (conselhos, registro) · `reifyEstratos` (estratos) · `reifyGate` (conselhos, registro) · `reifyReform` (reify, relig) · `reinvestMin` (estratos, regras) · `reinvestSync` (estratos, regras) · `religTree` (relig) · `reparacao` (reparacao) · `reserva` (reserva) · `resina` (resina) · `rho` (analysis, economy) · `ripeDecay` (agro) · `roadLadder` (vias) · `routineStats` (reify) · `sacra` (sacra-circulacao, sacra) · `sacraCirculacao` (sacra-circulacao, sacra) · `sampleW` (technic) · `sancoes` (polity) · `scarcityF` (editor, nature) · `scarcityS` (editor, nature) · `scarcityW` (editor, world) · `scout` (scout) · `seda` (seda, social) · `seed` (analysis, app) · `seguro` (seguro) · `sequelas` (life, pcd) · `shame` (regras) · `sides` (sides) · `silo` (works) · `smithyFunding` (ferraria) · `sombra` (sombra) · `spawns` (editor, oficios) · `specialization` (economy) · `spoilage` (lands, pote) · `spots` (spots) · `subgrupos` (subgrupos) · `sublotes` (sublotes) · `sustento` (sustento) · `tax` (regras) · `taxaMoagem` (moinho, works) · `tcost` (regras) · `techManuals` (knowledge, registro) · `terms` (analysis, editor) · `terraEstado` (terraestado) · `thermalStress` (climate, health) · `thresholds` (regras) · `thrive` (regras) · `tinkerDeviceFix` (technic) · `tokenDecay` (conselhos) · `tokenTax` (conselhos) · `toll` (estado) · `torre` (torre) · `tradeFriendship` (social) · `trail` (editor, polity) · `tratado` (estado) · `trialBoost` (regras) · `trials` (regras) · `tributo` (tributo) · `truceBloodLock` (polity, social) · `urbanReal` (urbano) · `utility` (social) · `varal` (technic) · `vasoIdea` (technic) · `velhice` (social, velhice) · `vigiaBens` (vigia) · `vigiaMutua` (social) · `votoSeparado` (social) · `wallBlock` (colisao) · `war` (conduct, editor) · `warFear` (economy) · `warFireReform` (conduct, economy) · `warVote` (polity) · `watchR` (estratos) · `waterLandBridge` (agua, lands) · `wellPact` (agua) · `wellRules` (agua) · `wellUsers` (agua) · `wergeldFogo` (piro) · `wild` (editor, nature)

## 9. Módulos

| módulo | linhas | o que faz |
|---|---:|---|
| aceiro.js | 53 | Aceiro (SPEC §26.1, Issue #72): faixa de terra limpa entre o incêndio e o abrigo. Quem vê fogo vivo a menos de 260 px do próprio abrigo, estando a <420 px dele, pode abrir um aceiro: três cé |
| agro.js | 311 | Agricultura. Cada lote tem fertilidade mineral escondida (Nature), nitrogênio, matéria orgânica e uma carga de pragas por cultura. Seis culturas vêm de plantas silvestres: grãos, feijão, raí |
| agua.js | 239 | Redes de água simples, feitas por quem precisa delas. Nada nasce pronto. poço cavado por quem vive num lugar cheio de gente (a água suja dá disenteria; health.js lê s.wellNear). Rende mais p |
| aluguel.js | 90 | Aluguel de moradia (SPEC §24.2 TC_barganha e §24.4, Issue #88). Quem mora apertado (lotação da própria caverna >1,05 ou frio forte) e conhece alguém de confiança que tem casa (palhoça, taipa |
| analysis.js | 1036 | Painel de observação. Os cálculos abaixo só leem os minutos registrados e o estado atual dos pactos. |
| apiario.js | 41 | Apicultura: manejo de colmeia (SPEC §11.4/§15.1, #175 parcial). Tarefa `apiary`: quem tem madeira (>=1) e uma colmeia silvestre (depósito res 'i' sem dono) a menos de 380 px monta um apiário |
| app.js | 1024 | Aplicação: laço de tempo, câmera, desenho do vale, painéis e controles. |
| art.js | 108 |  |
| ataque-rapido.js | 21 | #439: reduzir a execucao do golpe depois de terminar o deslocamento. |
| avos.js | 69 | Avós e criação cooperativa (SPEC Demografia D6, Issue #267; Hrdy e Hawkes, barganha de Pollak). O pacto de avós nasce da conveniência de cada lado, sem número por regime: uma mãe com filho p |
| bancada.js | 148 | Bancada de testes: roda várias simulações sem desenhar e resume os resultados. Uso no console: Bancada.fila([{over:{scarcityF:.8},seed:'s1',mins:30,label:'escassez'}],'chave') e depois Banca |
| barcocoletivo.js | 54 | Barco de uso comum (#134, parte). Canoa e barco à vela ficam na caverna de um dono; quem tem laço forte com ele (>=.6) ou é do mesmo grupo e mora a menos de 320 px do abrigo do barco também  |
| base.js | 48 | Extensão da Base por presentes (SPEC §20.4, #103; Gudeman). Quem distribui o fundo do grupo (polity.js 'redistribute') e vê, a menos de 200 px do fundo, um estranho com fome (energia <55, se |
| bateria.js | 211 | Bateria: roda muitas partidas em paralelo, sem desenhar, em Web Workers. Cada worker recebe só os módulos do motor (recortados do próprio HTML) e roda as partidas que lhe cabem num laço aper |
| bigman.js | 56 | Big-Man e sombra da dívida social (SPEC §20.2, Issue #101). Quem recebe da partilha do fundo fica devendo deferência a quem deu (polity.js, redistribute: addDefer(b,a,'partilha')). Essa defe |
| caes.js | 130 | Cão guardião (SPEC Sobrevivência S3, Issue #314). Lobo jovem amansado por encontros pacíficos com carne assada. AMANSAR (tarefa 'amansar'): oferecer .3 de carne assada a um lobo jovem, de di |
| campanha.js | 60 | O custo de fazer guerra (SPEC §19.3 e §19.4, Issues #108 e #109). O exército, o alistamento e a marcha são de exercito.js; o voto é de polity.js. ESFORÇO: reunir-se, marchar e lutar em campa |
| caribu.js | 102 | Caribu de inverno (SPEC Sobrevivência S2, Issue #313). No inverno (Climate, 4ª estação) um bando atravessa o vale por uma rota fixa do mundo e vai embora no fim. Cada caribu é duro (um caçad |
| casamento.js | 62 | Residência e herança pelo casamento (SPEC Demografia §4/D3, #264). Hoje, quando o dono da caverna morre, quem herda é o coabitante adulto mais velho (life.js die), e a terra (s.lands[].owner |
| causal.js | 79 | Dano indireto e memória de causa e efeito (SPEC Custos Indiretos, Eixos I, II e IV; RE-10A, Issue #383). Quem está a até 150 px de um dano vê a causa: 'lavoura' (colheita ou fogo que leva a  |
| cavalaria.js | 107 | Cavalaria: cavalos domados podem ser treinados e servir de montaria e de tração. treino tarefa 'trainhorse' junto ao cercado: comida e tempo sobem o treino (0 a 1). Quanto mais bravo o caval |
| cera.js | 28 | Cera e própolis da colmeia; coleta destrutiva (SPEC Sobrevivência S1, #312, parcial). Ao tirar mel de uma colmeia (technic.js extract, res 'i'), sai também cera (ce, .3 por unidade de mel) e |
| chiefly.js | 45 | Chiefly Due: tributo do chefe reificado e redistribuição obrigatória (SPEC §20.2.3, #102; Sahlins, Gudeman). Só há chefia quando o grupo trata o grupo como ente real: Reify.has(s, g.id, 'gro |
| claims.js | 429 | Domínio de grupo: reivindicar para o grupo, bandeiras, hinos e ritos de passagem. Nada aqui cria "território" pronto. Há só três coisas simples: 1. uma reivindicação de grupo sobre um objeto |
| climate.js | 153 | Clima: estações, tempo regional e eventos extremos. O vale é dividido em regiões. Cada uma tem temperatura e chuva que dependem do bioma, da estação e de uma anomalia que persiste por alguns |
| coesaoelite.js | 54 | elite.js — Interesse material da elite na coesão do grupo (SPEC §19.5.2, #110). O líder de um grupo (g.leader) vive de renda de proteção e prestígio que crescem com a escala do grupo: stake  |
| colisao.js | 80 | Colisão física de cercas e muros de terra (SPEC §13.1, Issue #136). Um passo de caminhada que atravessa um trecho erguido (altura >=1) da cerca de uma terra (lands.js: l.fence.h, elipse de r |
| combate.js | 217 | #444: reacao ao ataque percebido, perseguicao e decisao a cada golpe. |
| compensacao.js | 38 | Câmara de compensação mútua (Issue #176, Proudhon). Marcas que se devem em círculo se anulam: A tem marca de B e B tem marca de A (ou A→B→C→A) abatem o menor valor, sem juro e sem entrega de |
| cond.js | 139 | Condições: uma gramática simples para o "quando" das normas e cláusulas. Uma condição é uma lista de testes ligados por E (todas) ou OU (qualquer): {join:'all'/'any', items:[{f:'fato', arg:' |
| conduct.js | 673 | Conduta: uma gramática geral de obrigações e proibições sobre qualquer ação. Uma cláusula de conduta é {verb, act, tgt, cond, window}: verb 'do' (deve fazer) ou 'not' (não deve fazer) act qu |
| conselhos.js | 664 | Conselhos: como os membros de um fundo comum coordenam produção e retirada. Nada é imposto. A cada poucos minutos os membros de um fundo podem fazer assembleia e cada um vota no regime que l |
| consignacao.js | 143 | Consignação no posto de troca (SPEC §25.3 e §18.3, Issue #126). Um produtor com sobra de um bem (acima da reserva de Regras.reserve e de 4) perto de um mercado (s.pol.markets, que nascem das |
| coordenacao.js | 33 | Custo de escala (Carson, #177): perda informacional e de coordenação crescente em fundos grandes. Um fundo comum em que depositaram mais de 8 pessoas vivas (a.ledger[f.id].sum>0) perde, por  |
| creds.js | 77 | CREDs públicos: generosidade, monumento, pobreza ascética e martírio. |
| cuidado.js | 45 | Salário por cuidado (Care-Indexed Wage, SPEC §21.3 item 2, Issue #99). Ponto de partida, em estratos.js (#223.2): peça que pede cuidado (ferramenta, roupa) entregue por quem trabalha por sal |
| cuisine.js | 409 | Culinária aberta. Um prato é qualquer combinação de um a quatro ingredientes com um modo de preparo (cru, assado no fogo, cozido na panela, no forno da fornalha, fermentado ou decantado no d |
| descoberta.js | 113 | Descoberta situada e indicadores de difusão das técnicas. |
| destilar.js | 32 | Destilar (SPEC Sobrevivência S11, Issue #322). A operação 'destilar' mora na técnica (technic.js): bebida fermentada + vaso aguentando o fogo -> aguardente (achada por experimento, como as d |
| diplomacia.js | 71 | Escada entre Estados: tratado → aliança → tributo → anexação (SPEC Pactos inter-Estados, #182). O tratado aduaneiro e a trégua já existem (estado.js treatyToll); aqui entram os degraus acima |
| dissuasao.js | 53 | Agressão endógena: medo da reação no começo, lei depois (RE-11, Issue #385; docs/planos/SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md). Duas linhas em Social.raidCost (social.js) chamam este módulo; r |
| dividavoto.js | 21 | Sombra da dívida social no voto (SPEC §20.2 big-man; Issue #101, parte do voto). Quem deve favores (a.debtTo: banquete, comida recebida) ao líder do grupo e ia votar contra ele às vezes muda |
| domar.js | 109 | Domar em três estágios: isca, corda e pasto (SPEC Reforma Estrutural, Eixo 5.4 / RE-8, #380; substitui o caminho do #162). ISCA (kind 'isca'): deixar comida (.5 de fruta ou grão, lançada em  |
| economy.js | 1918 | Economia em tempo contínuo. Economy.advance(s) avança um subpasso fixo de 0,5 s simulado; 120 subpassos formam um minuto. Cada agente decide sozinho quando termina o que estava fazendo. A al |
| editor.js | 508 |  |
| elite.js | 24 | Interesse material da elite na coesão (SPEC §19.5, Issue #110). Quem é porta-voz de um grupo ganha com ele na proporção de quantos o seguem (deferência medida, a.defer): quanto maior o séqui |
| entes.js | 107 | Lados de pacto que são entes reificados (SPEC §10, parte genérica; Issue #146). Um pacto pode trazer p.ea / p.eb = {kind, id, signerId, authMode, mandateRef} no lugar de (ou junto com) p.a/p |
| entressafra.js | 80 | Entressafra: crédito de comida a quem espera a colheita (SPEC §22.2, Issue #95). Quem plantou e ainda não colheu (lavoura própria com crescimento <1) e está com pouca comida (<2) pede adiant |
| escala.js | 19 | Custo de escala (Carson; Issue #177). Quanto maior o número de súditos, mais informação o centro perde: o que o Estado consegue de fato cobrar encolhe. Capacidade = 15 + 3 por agente de coer |
| escritura.js | 60 | O que a tabuleta muda no pacto (SPEC §11.2, itens 1 e 3; Issue #142). A casa e o registro são de registro.js. COMBINAR PERTO DE UMA CASA DE TABULETAS: quem mora ao alcance de uma casa com ad |
| espec.js | 57 | Especialização emergente de grupos (SPEC grupos, Issue #181, etapa de leitura). Cada grupo ganha g.basis, cinco frações lidas do que os membros fazem, sem escolher o tipo de grupo: kin (fraç |
| especefeitos.js | 31 | Efeitos da especialização emergente (Issue #181). Espec (espec.js) só rotula o grupo pelo que os membros já fazem; aqui cada rótulo reforça de leve isso mesmo, a cada 10 min: guilda — um mem |
| estado.js | 564 | Estados: centros de poder que emergem de origens diferentes e se mantêm (ou caem) por serviço e legitimidade. Nada nasce pronto. A cada poucos minutos o módulo olha o que já aconteceu e, se  |
| estratos.js | 541 | Evidência individual de circulação. Uma notícia conserva a identidade e a data do negócio original, inclusive quando chega por várias pessoas. |
| exercito.js | 163 | Exércitos: quando um grupo está em guerra, parte dos seus combatentes se alista, reúne-se, marcha unida contra o outro grupo e se dispersa quando a guerra acaba, a moral cai ou o pouco que s |
| federacao.js | 49 | Saída livre das federações de fundos (SPEC §10.2, "direito de saída"; Issue #182, parte das federações). Antes um fundo federado só se separava se mudasse de regime. Agora, a cada 6 min, os  |
| ferraria.js | 238 | Oficina do ferreiro: um edifício fixo no mapa, não um aparelho da caverna. Quem tem minério, conhece a fundição ou quer peças de metal a constrói (madeira, pedra e argila) perto da caverna o |
| flechasfogo.js | 23 | Flechas incendiárias contra obra de defesa (SPEC §26.3, #64). Quem ataca (saque) uma caverna ou fundo defendido por muro/portão/armadilhas (s.wallAt>0), tem arco (toolTier bow>0) e leva resi |
| flores.js | 41 | Floração sazonal e sinergia com o apiário (SPEC §15.1/§11.4, #130, parcial). Não há recurso "flor" separado: florescem os depósitos vivos de plantas que dão flor (ervas z, pimenteiras/aromát |
| fogo-guerra.js | 346 | Issue #455: alvos, acordos e focos de incêndio durante conflitos. |
| fogo.js | 47 | Níveis de fogo e barreiras (aceiros) (SPEC §26, Issue #63). O fogo de árvores já existia (life.js: ignite/fires, com secura por região em s.dryAt). Aqui: 1. Nível 0–4 de cada foco (0 = apaga |
| fogueiras.js | 320 | Fogueiras: objetos próprios, construídos em qualquer lugar, que precisam ser alimentados para continuar acesas. Um fundo comum NÃO é definido por fogueira (é depósito); uma fogueira pode ou  |
| fumaca.js | 38 | Fumaça em abrigo e fuga em pânico (SPEC §26.1, #69, parte civil). Fogo de mata (s.fires com burning>0) a menos de 90 px de uma caverna ou acampamento com gente dentro (a menos de 45 px) ench |
| geada.js | 40 | Geada severa (SPEC Sobrevivência S14, Issue #325). Em inverno rigoroso (evento de geada na região, ou inverno com temperatura abaixo de .3), quem não tem proteção contra o frio perde vida ao |
| genome.js | 426 | Genoma e programa de comportamento. Cada pessoa tem um genoma: um punhado de "hashes" em hexadecimal, um para cada tipo de informação. corpo apetite, esforço, vigor, libido, talento do corpo |
| guide.js | 120 |  |
| habito.js | 65 | Hábito cultural consolidado e reprovação do desvio (SPEC §13.2 sentido 2, #138, parcial). O hábito é derivado do que as pessoas FAZEM, sem lista prévia: a cada minuto cada adulto soma a tare |
| health.js | 286 | Saúde: doenças com causas diferentes e uma medicina que se aprende pela experiência. Causas: feridas que infeccionam, comida crua ou estragada, água parada e lugares cheios, mosquitos dos lu |
| ideology-tree.js | 51 | Árvore endógena de ideologias e cismas culturais (SPEC §34.2). |
| ideology.js | 76 | Objetivos emergentes de necessidades, valores, tecnologia e instituicoes observadas. |
| incendio.js | 43 | Julgamento de incêndio criminoso (SPEC §27.4–27.5, Issue #58). Antes, quem ateava fogo onde não devia só sofria rancor e má fama (Social.arson); nunca era julgado nem multado. Agora, logo de |
| knowledge.js | 129 | Conhecimento: observacao localizada, suportes contabeis e mapas. cfg.knowledgeZero=1 inicia sem receitas; cfg.epistemology=0 desliga a extensao. |
| laboratorio.js | 412 | Laboratório local. O mesmo núcleo serve ao navegador e ao Node. |
| lands.js | 444 | Terras: áreas reivindicadas de qualquer tamanho, por uma pessoa ou por um grupo. Uma terra é um círculo (centro, raio) que alguém marca a partir do que usa. Nada nela é "propriedade" por dec |
| lang.js | 203 | Línguas: cada pessoa fala um idioleto, um ponto contínuo num espaço de traços (sons, palavras, gramática). Não há línguas discretas no motor: "línguas" são aglomerados de idioletos próximos, |
| language-ideology.js | 21 | Aplica a escada semântica da linguagem às metas ideológicas individuais. |
| lavoura.js | 62 | Risco da lavoura, cerca antes de plantar e colheita urgente (SPEC Reforma Estrutural, Eixo 4 / RE-4, #376). Perda esperada de plantar sem cerca: p = clamp(.08 + .22·min(2,animais que comem l |
| life.js | 369 | Vida: tempo do dia, cultura, corpo, idade, reprodução, desenvolvimento, morte, fogo e satisfação. Nada aqui decide instituições: só fornece os fatos biológicos e materiais sobre os quais os  |
| marca.js | 44 | Qualidade oculta na troca e marca de guilda (SPEC §22.2, Issue #90; Akerlof, North, Barzel). DEFEITO OCULTO: ferramenta e peça unitária têm desgaste que não se vê. Quem fabrica mal já entreg |
| marcador.js | 63 | Marcador de estação / relógio solar (SPEC §11.4, medição ambiental; Issue #145). Quem já passou frio forte (memória a.coldMem, que sobe a cada minuto em que a.chill >2 e esquece devagar) con |
| marcos.js | 188 | Marcos políticos: quando surgem autoridade, Estados, justiça, mercados e regimes de coordenação. Este módulo só observa: não decide nada nem favorece nenhum arranjo. A cada minuto ele olha o |
| mediacao.js | 61 | Mediação de disputas entre terceiros (SPEC Arbitragem e defesa privada/mútua, #179, parcial). A cada 4 min, para cada par de adultos a <350 px um do outro com rancor mútuo (cada um guarda ≥1 |
| migrante.js | 45 | Custos de entrada do migrante e acolhimento (SPEC Demografia §6, D9, #270). Estranho = adulto sem grupo ou de grupo diferente do dono da caverna mais próxima (<400 px) cujo estranhamento cul |
| moagem.js | 64 | Custos de moer à mão, sem moinho (SPEC Moinho e força motriz, Parte 1 / MO-1, #400). Quatro custos, cada um com flag própria (cfg.* = 0 desliga) e valor baixo; quem não mói grão não sente na |
| mobilizacao.js | 59 | Mobilizacao: modo de guerra e punição à deserção (SPEC §19.5, vetor 3; Bowles & Gintis, altruísmo paroquial; Issue #115). Enquanto o grupo está em guerra (Polity.wars), quem serve (está num  |
| moeda.js | 57 | Medidor da escada monetária (SPEC §6 e §7). SÓ LEITURA: não escolhe regime, não muda decisão nem usa s.rng. As "marcas" de crédito (s.tokens: promessa de comida emitida por alguém e entregue |
| mofo.js | 35 | Mofo e roedor no celeiro (SPEC Sobrevivência S13, #324). Grão guardado (g trigo, y feijão) em caverna ou fundo EXPOSTO perde parte quando chove, e um pouco para roedor quando o estoque é gra |
| moinho.js | 138 | Moinho: serviço negociado, pago em parte da farinha produzida. O direito de receber vem dos construtores vivos da obra. |
| moinhotempo.js | 106 | O moinho no tempo: vazão, cheia, desgaste e moleiro (SPEC Moinho, Parte 3; MO-3, Issue #402). VAZÃO a chuva da região move a roda: pouca água, moagem lenta; abaixo de .25 a roda para. Evento |
| monitor.js | 67 | SPEC §30.1 e §30.3 (Issue #52): aba "Monitor do Estado e fundos" da análise. Só leitura: não usa s.rng nem muda nada da simulação. Junta, num lugar, o que estado.js, reify.js, conselhos.js,  |
| moral.js | 81 | Moral: fundamentos, controle de parentesco e resposta a transgressoes. A religiao pode influenciar os valores, mas experiencia, convencoes e tribunais tambem os fazem mudar. |
| myrdal.js | 26 | Myrdal: efeitos de difusão e de sucção entre povoados (Issue #119). Um povoado menor ao lado de um bem maior e mais próspero (até 700 px) recebe parte da diferença se há caminho gasto entre  |
| nature.js | 298 | Natureza: lotes com fertilidade oculta, jazidas, depósitos de cada bioma e animais. Tudo é gerado a partir da semente para que cenários com a mesma semente sejam comparáveis. Os estoques viv |
| oficios.js | 314 | Ofícios: o que vem do chão e das mãos. · Fundos comuns fundados do zero: ninguém recebe um lugar pronto. Quem vive perto de vizinhos pode marcar um lugar (centro das cavernas próximas) e cha |
| oportunidade.js | 41 | RE-2 (#374): alternativas de subsistencia e consequencias observadas. |
| patrulha.js | 37 | Imposto contra patrulha privada (SPEC §23.3, Issue #92). Cada pessoa sem Estado guarda a própria caverna, fundo ou terra (tarefas 'guard' e 'duty') e sofre saques e agressões (a.victimized). |
| pavor.js | 61 | Pavor no escuro (SPEC Sobrevivência S12, Issue #323). QUEM SENTE: à noite, quem está fora do abrigo, sem tocha, longe de fogueira acesa (75 px) e sem ninguém a 70 px. A cada 10 passos o pavo |
| pcd.js | 55 | Sequelas permanentes de trauma grave. Ferida aguda e recuperação de HP continuam no motor; a sequela não desaparece com a cicatrização. |
| piro.js | 27 | Wergeld pirotécnico (SPEC §26.3, Issue #67): quem causa incêndio que atinge bem alheio (social.js: fireHarm) fica com uma dívida de indenização para a vítima, no mesmo livro das dívidas de s |
| planejamento.js | 235 | Planejamento: zonas indicativas, planejadores, estradas planejadas e monumentos. Nada aqui é posse nem obrigação: uma zona é só uma indicação ("aqui moradia, ali comércio") desenhada por alg |
| pluviometro.js | 75 | Pluviômetro: medir a chuva para antever a seca (SPEC §11.4, medição ambiental). Quem já passou por seca (memória a.dryMem, que sobe a cada minuto em região em seca e esquece devagar) constró |
| polity.js | 848 | Instituições que podem emergir, sem que nenhuma delas esteja escrita como regra pronta. Ostrom: quem flagra cobra multas graduadas e fica com elas; tolerância com quem passa fome; expulsão a |
| posse.js | 71 | Posse da caverna (SPEC §25.1, Issue #77): c.recog (0 a 1) é o quanto a vizinhança trata a caverna como de quem a ocupa, como l.recog nas terras (lands.js). Sobe com a confiança dos vizinhos  |
| postos.js | 59 | Postos: funções que exigem ficar parado num ponto durante um turno (SPEC §15.3, dutyPost). Posto de portão: o fundo comum cercado por muro (f.wall>0) tem um portão. Um morador que depende do |
| pote.js | 99 | Pote evaporativo (SPEC Sobrevivência S4, Issue #315). Dois vasos de argila cozida, um dentro do outro, com areia molhada no meio. FÍSICA: a água evapora e esfria a comida guardada no abrigo. |
| poupanca.js | 49 | Investir em técnica pelo trabalho que ela poupa (SPEC Inovação Técnico-Institucional, Eixo V / RE-13C, #395). O valor de instalar algo durável soma, ao valor que já tinha, o trabalho que a p |
| props.js | 476 | Sprites adicionais em pixel art: animais, jazidas, plantações, cercas, melhorias e ícones. |
| protecao.js | 52 | Proteção a fogueiras e celeiros em terra reconhecida de um grupo (SPEC §27.5, Issue #59). Nada aqui cria território. A terra conta como reconhecida para um grupo G só onde já há sinal no mun |
| queimadura.js | 63 | Fogo que fere (SPEC §26.1, #66): queimadura, pânico, terra queimada e incêndio de celeiro. - Queimadura: quem fica a <30 px de uma árvore em chamas pode se queimar (chance .25/min): hp, feri |
| racao.js | 56 | Ração curada: carne ou peixe, sal e tempero. Conservação em Technic e autonomia de campanha medida pelo alimento que os soldados carregam. |
| redecuidado.js | 71 | Rede de cuidado de quem não dá conta sozinho (SPEC Demografia D8, Issue #269). Precisa de cuidado quem tem sequela ou velhice pesada sem apoio (Life.careNeed) e está com pouca comida ou feri |
| registro.js | 356 | Registro: casas de tabuletas de argila e quem cuida delas (administradores de obrigações). Nada é papel dado: uma casa de tabuletas é uma obra (argila e madeira) que alguém ergue onde há mui |
| regras.js | 1448 | Regras: mecanismos institucionais tirados do material de apoio (ver MaterialApoio/_Notas/SUGESTOES.md e PLANO_SUGESTOES.md). Este módulo não impõe nenhuma instituição pronta. Ele dá ao resto |
| reify.js | 221 | Reificação institucional (SPEC §1 e §17 do Gemini; #193, #197, #212). Cada pessoa guarda, em a.instBelief[chave] = {s, trust, last, old}, o quanto trata uma instituição como coisa real: s so |
| relig.js | 188 | Ontologia e religiao: aprendizado pelo contato, experiencia local e ritual. Os vetores sao independentes da cultura e da lingua; nao sao tipos predefinidos. |
| reparacao.js | 92 | Reparação por roubo, agressão e lavoura pisada, e escolha da resposta pelo valor esperado (RE-12B, Issue #390; docs/planos/SPEC_PLURALIDADE_ENDOGENA_OSTROM.md, vias 1 a 3 e seção 2). Hoje só |
| reproducao.js | 91 | Decisões reprodutivas limitadas pela reserva doméstica e pela exposição. Lotação pode motivar votação local de endogamia ou fissão. |
| reserva.js | 56 | Reserva agrícola mútua (SPEC §21.3, #98). Quem tem laço forte (≥.45) com outros dois ou mais forma, sem que ninguém mande, uma reserva comum de grão: na fartura (colheita boa, clima favoráve |
| resina.js | 19 | Resina de árvore e a operação calafetar (SPEC Sobrevivência S9, #320, parcial). Ao derrubar/cortar uma árvore de madeira (economy.js gather, r='w'), sai um pouco de resina (rs): .035 por uni |
| saber.js | 60 | Aba "Saber técnico" da análise (SPEC Sobrevivência S16, Issue #327). Só leitura: usa a contagem do S0 (Descoberta.summary) e não muda nada na simulação. Para cada técnica mostra: - quantos v |
| sacra-circulacao.js | 141 | SPEC §29: objetos fundacionais, perdas e acesso ao comércio registrado. |
| sacra.js | 53 | Sacra inalienáveis (SPEC §20.3, Issue #106; Gudeman). Poços, obras coletivas prontas (celeiro, praça, monumento) e casas de tabuletas são chaves de a.instBelief (Conduct.sacraKey): quem os t |
| scout.js | 54 | Tarefa de exploração (scout), ligada ao traço `strategy.explore` (PLANO_MUNDO Fase E, #171). Quem tem explore > .5 (ou curiosidade alta) pode sair de casa só para ver o que há além do que co |
| seda.js | 95 | Seda: casulos em árvores hospedeiras, fiação aprendida e bens de luxo. |
| seguro.js | 60 | Seguro de disputa pago antecipado (SPEC Arbitragem e defesa privada/mútua, #179, parte). Quem teme ser roubado (a.threat+a.danger > .4) e tem comida de sobra (>=3) contrata um SEGURADOR: adu |
| sides.js | 72 | Sides: descritor genérico de parte de um pacto (SPEC §10.1), retrocompatível com p.a/p.b/p.ga/p.gb. side = {kind:'agent'/'group'/'muni'/'state', id, signerId, authMode, mandateRef, binding}  |
| social.js | 2877 | Instituições. Nenhuma instituição é primitiva: só há uma gramática de cláusulas (dar, depositar, socorrer, proteger, abster-se, conceder uso, repassar parte do que se extrai, informar, boico |
| sombra.js | 35 | Sombra ecológica da pesca (SPEC Reforma Estrutural, Eixo 3 / RE-3, #375). Perto do limiar de Allee do cardume (nature.js allee), o valor de pescar cai de forma contínua com o quadrado da fol |
| sondagem.js | 14 | Distribuição explícita de reservas iniciais por perfil, utilizada na sondagem de saque. As dotações entram antes da medição do estoque inicial. |
| spots.js | 53 | Spots: conhecimento espacial de jazidas, trocado em encontros (SPEC §15.4, a.know/informação sobre pontos do mundo). Cada adulto guarda a.spots (jazida → quando viu). Vê a jazida quando pass |
| sprites.js | 335 | Atlas procedural em pixels. A origem de cada desenho é o ponto de contato com o chão. |
| subgrupos.js | 40 | Subgrupos aninhados (Issue #181). A fusão e a divisão de grupos já saem dos laços (social.js); aqui só se guarda o aninhamento: o grupo absorvido continua sendo lembrado como subgrupo (paren |
| sublotes.js | 104 | Sub-lotes (SPEC §25.2, Issue #78): o dono de uma terra grande (média ou maior) que não a usa toda cede um pedaço dela a quem não tem terra. O sub-lote é uma terra de verdade (s.lands, com pa |
| sustento.js | 84 | Pacto de sustento a quem gesta, amamenta ou cria (SPEC Demografia §1, D2, Issue #263). A cláusula 'care' já existia, mas só dentro de uma união exclusiva. Aqui o pai e a mãe de uma mesma cri |
| technic.js | 1095 | Técnica: uma gramática de transformações, não uma lista de invenções. Todo bem é um vetor de propriedades físicas: E energia alimentar · H umidade · D dureza · S gume · F fibra · P plasticid |
| terraestado.js | 33 | Domínio do Estado sobre terra vaga (Issue #178: posse plural). Terra de dono individual morto some (lands.js). Se o local está dentro da região de um Estado vivo, ela passa ao governo dele e |
| torre.js | 97 | Torre de vigia (SPEC Sobrevivência S7, Issue #318). Obra coletiva (8 madeiras e 3 pedras) com braseiro no alto. VISTA: à noite, com lenha no braseiro, enxerga até 350 px. Sem lenha não avisa |
| tributo.js | 97 | Tributo e aliança defensiva entre Estados (Issue #182, um passo; SPEC §10.2 state↔state). Nada é regime escolhido: cada governante pesa o que lhe convém. - A cada 3 minutos, para cada par de |
| urbano.js | 158 | Urbano: limite físico de aglomeração em espaço aberto (SPEC #193 Etapas 1–2). contagem (sempre, só leitura) por célula de 70 px: quantos estão fora de abrigo; s.urban = {cellMax, cellsOver,  |
| urso.js | 54 | Hibernação do urso e caverna bloqueada (SPEC §24.6, #81). No inverno (s.climate.season===3) cada urso vivo, selvagem e solto (sem pen), a <650 px de uma caverna desabitada (sem dono vivo ou  |
| ursofome.js | 61 | Fome de outono, sono econômico e fúria do urso (SPEC §24.6, Issue #80). Complementa urso.js (#81, Claude 2), que já faz a hibernação em caverna desabitada, a perda de 50% da comida solta e o |
| velhice.js | 33 | Senescência tardia: redução física gradual e reconhecimento de saber transmitido. O estoque de conhecimento técnico e linguístico permanece. |
| vias.js | 48 | Via pavimentada, o 5º degrau da malha viária (SPEC §25.4, Issue #74). A escada já existia em parte: terreno (0), trilha aberta pelo uso (1, world.js) e calçada de pedra (2, ação 'pave' de po |
| vigia.js | 128 | Vigilância de qualquer bem, com turnos que surgem do cansaço (RE-14A, Issue #398; SPEC_VIGILANCIA_FAUNA_CAPACIDADE.md, Eixo I, com SPEC_ADAPTACAO_REFORMA.md). Estende a tarefa 'guard' que já |
| works.js | 721 | Obras: o que se constrói além de abrigos e fundos. Domésticas (uma pessoa, junto ao abrigo): panela fixa, fornalha, decantador, poço, carroça com rodas, escavação. Coletivas (muitas mãos, ma |
| world.js | 643 |  |
