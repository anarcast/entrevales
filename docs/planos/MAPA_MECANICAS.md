<!-- GERADO por ensaios/scripts/inventario-mecanicas.cjs; não editar à mão -->
# Mapa de todas as mecânicas

Cada linha é uma coisa que o jogo permite fazer, construir, combinar, votar ou sofrer, com o estado medido no censo. **ocorre (x/y)**: em x de y partidas da base; **só corrigido**: só com as trocas da Reforma 1 em memória; **só cenário**: só com a situação montada; **avaliada**: teve valor positivo e nunca foi escolhida; **sem valor**: sempre ≤ 0; **nunca**: nem chegou a ser opção. "Nunca" em poucas partidas curtas indica onde olhar, não prova impossibilidade; bens e aparelhos são lidos uma vez por minuto.

Para refazer: `node ensaios/scripts/inventario-mecanicas.cjs <pasta do censo> <base> <correções> docs/planos/MAPA_MECANICAS.md <pasta dos cenários>`.

## 0. Resumo

Base: 30 partidas (rio 60 min, rio 60 min, campo 60 min, campo 60 min, terra 60 min, terra 60 min, a1 60 min, a1 60 min, rio 60 min, rio 60 min, campo 60 min, campo 60 min, terra 60 min, terra 60 min, a1 60 min, a1 60 min, rio 60 min, rio 60 min, campo 60 min, campo 60 min, terra 60 min, terra 60 min, a1 60 min, a1 60 min, rio 60 min, terra 60 min, campo 60 min, a1 60 min, rio 60 min, campo 60 min). Correções em teste: 0 partidas (). Cenários: C-escrita-desliga-campo, C-escrita-desliga-terra, C-escrita-liga-campo, C-escrita-liga-terra, C-fomeestado-liga-campo, C-fomeestado-liga-terra, C-guerrafundo-desliga-campo, C-guerrafundo-desliga-rio, C-guerrafundo-desliga-terra, C-guerrafundo-liga-campo, C-guerrafundo-liga-rio, C-guerrafundo-liga-terra, C-mercador-liga-campo, C-mercador-liga-terra, C-noite-liga-campo, C-noite-liga-terra, C-oficina-liga-campo, C-oficina-liga-terra, C-pesca-liga-campo, C-pesca-liga-terra, C-poder-liga-campo, C-poder-liga-terra, C-porto-liga-campo, C-porto-liga-terra, C-safra-liga-campo, C-safra-liga-terra, C-safra-semMoinho-campo, C-safra-semMoinho-terra, C-safra-semNada-campo, C-safra-semNada-terra, C-vila-liga-campo, C-vila-liga-terra.

| parte do mapa | itens | ocorre | só com as correções | só em cenário | avaliada e nunca escolhida | avaliada sem valor | nunca |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ações | 128 | 81 | 0 | 3 | 23 | 1 | 20 |
| Pactos | 91 | 54 | 0 | 2 | 30 | 4 | 1 |
| Verbos das cláusulas | 19 | 18 | 0 | 0 | 0 | 0 | 1 |
| Normas (costumes que podem virar regra) | 86 | 37 | 0 | 1 | 0 | 0 | 48 |
| Quem decide em cada domínio | 30 | 22 | 0 | 1 | 0 | 0 | 7 |
| Normas de lugar votadas | 11 | 9 | 0 | 1 | 0 | 0 | 1 |
| Regimes de fundo comum | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| Regimes de acesso a recurso | 6 | 6 | 0 | 0 | 0 | 0 | 0 |
| Origens de Estado | 7 | 4 | 0 | 2 | 0 | 0 | 1 |
| Regras sobre terra | 3 | 3 | 0 | 0 | 0 | 0 | 0 |
| Formas de terra | 3 | 2 | 0 | 0 | 0 | 0 | 1 |
| Especialização do grupo | 4 | 3 | 0 | 1 | 0 | 0 | 0 |
| Marcos políticos | 51 | 42 | 0 | 2 | 0 | 0 | 7 |
| Obras (ideia → começo → pronta) | 21 | 2 | 0 | 2 | 0 | 0 | 17 |
| Aparelhos | 11 | 3 | 0 | 1 | 0 | 0 | 7 |
| Construções com ação própria | 9 | 8 | 0 | 0 | 0 | 0 | 1 |
| Zonas e planejamento urbano | 5 | 2 | 0 | 1 | 0 | 0 | 2 |
| Operações técnicas | 34 | 12 | 0 | 1 | 0 | 0 | 21 |
| Bens básicos | 68 | 38 | 0 | 6 | 0 | 0 | 24 |
| Depósitos naturais | 29 | 17 | 0 | 2 | 0 | 0 | 10 |
| Animais domesticáveis | 5 | 2 | 0 | 0 | 0 | 0 | 3 |
| Culturas de roça | 6 | 3 | 0 | 0 | 0 | 0 | 3 |
| Doenças | 7 | 6 | 0 | 0 | 0 | 0 | 1 |
| Objetivos de cada pessoa | 7 | 7 | 0 | 0 | 0 | 0 | 0 |
| Cismas ideológicos | 4 | 0 | 0 | 0 | 0 | 0 | 4 |
| Crenças institucionais fortes (≥ 0,55) | 16 | 9 | 0 | 2 | 0 | 0 | 5 |
| **Total** | **665** | **394** | **0** | **28** | **53** | **5** | **185** |

Contadores de efeito: 462; ativos na base: 266; parados: 196, dos quais 0 voltaram com as correções e 26 só se moveram em cenário.

## 1. Tudo o que uma pessoa pode fazer (ações)

Números somados na base: vezes avaliada · com valor positivo · a menos de 0,5 da melhor · iniciada · terminada · maior valor.

| ação | nome | onde | avaliada | valor>0 | quase | iniciada | terminada | máx. | estado |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| `store` |  | (sem consider) | 0 | 0 | 0 | 40554 | 0 |  | ocorre (30/30) |
| `sleep` |  | (sem consider) | 0 | 0 | 0 | 16794 | 14732 |  | ocorre (30/30) |
| `deliver` |  | (sem consider) | 0 | 0 | 0 | 16706 | 0 |  | ocorre (30/30) |
| `combatFlee` |  | (sem consider) | 0 | 0 | 0 | 15448 | 1575 |  | ocorre (30/30) |
| `hunt` | caçar | economy.js | 421719 | 346021 | 150099 | 11596 | 5417 | 62.8 | ocorre (30/30) |
| `harvest` | colher plantações | agro.js, economy.js | 53138 | 50356 | 21592 | 8495 | 8073 | 100.3 | ocorre (30/30) |
| `follow` |  | (sem consider) | 0 | 0 | 0 | 7732 | 7610 |  | ocorre (30/30) |
| `extract` | tirar recursos | technic.js | 3334101 | 1030053 | 60659 | 7221 | 6749 | 53.5 | ocorre (30/30) |
| `gather` | colher | economy.js | 470694 | 367699 | 248294 | 6500 | 6325 | 60.9 | ocorre (30/30) |
| `court` |  | economy.js | 37955 | 15106 | 5267 | 4571 | 4335 | 100.8 | ocorre (30/30) |
| `tinker` | mexer em engenhos | technic.js | 58229 | 52710 | 7163 | 2681 | 2604 | 5.5 | ocorre (30/30) |
| `plant` | plantar | agro.js, economy.js | 143406 | 121500 | 21326 | 2537 | 2432 | 55.8 | ocorre (30/30) |
| `cuidar` |  | redecuidado.js | 13630 | 13606 | 3802 | 2238 | 2141 | 25.7 | ocorre (30/30) |
| `contribute` | contribuir com obras | works.js | 67388 | 28565 | 4724 | 2104 | 2009 | 24.4 | ocorre (30/30) |
| `compost` | compostar | agro.js | 5257 | 4929 | 2429 | 2088 | 2023 | 80.0 | ocorre (30/30) |
| `clear` | desmatar | economy.js | 341112 | 292565 | 108117 | 1826 | 1756 | 80.0 | ocorre (30/30) |
| `fund` | retirar do fundo | economy.js | 663230 | 145210 | 5675 | 1692 | 1615 | 36.3 | ocorre (30/30) |
| `craft` | fabricar | economy.js | 656280 | 481578 | 46383 | 1573 | 1521 | 15.5 | ocorre (30/30) |
| `digore` | extrair minério | ferraria.js | 19684 | 19244 | 3563 | 1384 | 1295 | 3.4 | ocorre (30/30) |
| `rest` | descansar | health.js | 1836 | 1836 | 9 | 1060 | 1045 | 1.0 | ocorre (29/30) |
| `guard` | vigiar | bigman.js, claims.js, economy.js, estado.js, lands.js, vigia.js | 21414 | 13314 | 147 | 949 | 224 | 37.5 | ocorre (30/30) |
| `market` | ir ao mercado | polity.js | 31732 | 28042 | 5472 | 839 | 761 | 24.2 | ocorre (30/30) |
| `surto` |  | (sem consider) | 0 | 0 | 0 | 745 | 684 |  | ocorre (18/30) |
| `tame` | domesticar | economy.js | 10712 | 10042 | 5386 | 730 | 694 | 45.3 | ocorre (30/30) |
| `placebox` | pôr caixas | fundogrupo.js, lands.js | 17348 | 9409 | 1137 | 683 | 637 | 60.0 | ocorre (30/30) |
| `raid` | roubar | economy.js | 962465 | 262934 | 3402 | 522 | 488 | 27.5 | ocorre (30/30) |
| `process` | beneficiar materiais | moinho.js, technic.js | 26076 | 19859 | 2517 | 495 | 483 | 21.9 | ocorre (24/30) |
| `fertilize` | adubar | agro.js | 3575 | 3303 | 540 | 383 | 367 | 55.3 | ocorre (30/30) |
| `claimland` | tomar terra | lands.js | 9622 | 8238 | 725 | 315 | 309 | 40.6 | ocorre (30/30) |
| `settle` |  | economy.js | 56270 | 53343 | 1713 | 270 | 260 | 3.6 | ocorre (30/30) |
| `found` | fundar obras coletivas | torre.js, works.js | 9059 | 5721 | 516 | 268 | 245 | 10.7 | ocorre (30/30) |
| `fence` | cercar | economy.js | 50275 | 26001 | 6572 | 259 | 255 | 37.9 | ocorre (30/30) |
| `assault` | agredir | conduct.js | 9234 | 2304 | 150 | 256 | 374 | 3.6 | ocorre (27/30) |
| `archive` | cuidar das tabuletas | registro.js | 1137 | 1120 | 378 | 247 | 231 | 6.6 | ocorre (29/30) |
| `buildarchive` | erguer casas de tabuletas | registro.js | 2507 | 2389 | 384 | 159 | 151 | 25.6 | ocorre (29/30) |
| `fenceland` | cercar terra | lands.js | 19409 | 5583 | 226 | 125 | 106 | 42.3 | ocorre (16/30) |
| `cook` | cozinhar | cuisine.js | 7694 | 6982 | 1073 | 123 | 115 | 8.5 | ocorre (27/30) |
| `shells` |  | economy.js | 76812 | 41135 | 818 | 109 | 106 | 2.1 | ocorre (28/30) |
| `pave` | calçar caminhos | polity.js | 10600 | 10443 | 1113 | 103 | 101 | 3.5 | ocorre (23/30) |
| `capture` | capturar | conselhos.js | 2023 | 668 | 158 | 97 | 95 | 18.1 | ocorre (17/30) |
| `collect` | recolher armadilhas | technic.js | 673 | 620 | 244 | 97 | 89 | 84.1 | ocorre (5/30) |
| `upgrade` |  | economy.js | 3502 | 3495 | 766 | 91 | 90 | 6.9 | ocorre (28/30) |
| `claimgroup` |  | claims.js | 15229 | 14187 | 340 | 85 | 79 | 23.2 | ocorre (27/30) |
| `build` | construir | economy.js | 8953 | 3249 | 99 | 82 | 82 | 64.9 | ocorre (22/30) |
| `pause` |  | economy.js | 46458 | 46207 | 46458 | 70 | 65 | 1.9 | ocorre (25/30) |
| `slaughter` | abater animais | economy.js | 41013 | 692 | 451 | 59 | 59 | 31.3 | ocorre (17/30) |
| `claimself` |  | claims.js | 17968 | 16048 | 351 | 55 | 52 | 20.3 | ocorre (15/30) |
| `feedfire` | alimentar fogueiras | fogueiras.js | 4968 | 2900 | 169 | 42 | 42 | 3.0 | ocorre (18/30) |
| `install` | instalar armadilhas | technic.js | 6064 | 180 | 69 | 42 | 37 | 56.7 | ocorre (14/30) |
| `rite` | ir aos ritos | works.js | 5195 | 3595 | 171 | 41 | 38 | 4.8 | ocorre (16/30) |
| `monument` | erguer monumentos | planejamento.js | 8007 | 6873 | 608 | 37 | 36 | 1.8 | ocorre (12/30) |
| `fletch` | fabricar flechas | cavalaria.js | 20709 | 20143 | 1073 | 36 | 35 | 2.7 | ocorre (22/30) |
| `trainhorse` | treinar cavalos | cavalaria.js | 1817 | 1571 | 189 | 36 | 36 | 2.2 | ocorre (18/30) |
| `buildsmithy` | erguer forjas | ferraria.js | 9962 | 9006 | 465 | 25 | 23 | 2.8 | ocorre (15/30) |
| `digwell` | cavar poços | agua.js | 11400 | 10530 | 291 | 18 | 17 | 2.9 | ocorre (13/30) |
| `plantTree` | replantar árvores | technic.js | 61716 | 1206 | 140 | 15 | 15 | 3.4 | ocorre (11/30) |
| `redistribute` | redistribuir do fundo | polity.js | 1623 | 1355 | 141 | 14 | 13 | 4.6 | ocorre (10/30) |
| `burn` | atear fogo | economy.js, fogo-guerra.js | 5505 | 1327 | 34 | 14 | 11 | 4.8 | ocorre (5/30) |
| `march` | marchar | exercito.js | 948 | 928 | 86 | 13 | 12 | 2.7 | ocorre (3/30) |
| `treat` | tratar doentes | health.js | 9121 | 708 | 40 | 12 | 11 | 4.8 | ocorre (6/30) |
| `landrule` | ditar regra de terra | lands.js | 3613 | 3044 | 72 | 11 | 10 | 2.2 | ocorre (6/30) |
| `rotaCaribu` |  | caribu.js | 368 | 78 | 11 | 11 | 11 | 51.9 | ocorre (8/30) |
| `construct` | construir obras | works.js | 9623 | 7460 | 520 | 8 | 8 | 1.8 | ocorre (8/30) |
| `smelt` | fundir minério | ferraria.js | 807 | 799 | 32 | 8 | 7 | 2.0 | ocorre (6/30) |
| `muster` | convocar tropas | exercito.js | 173 | 164 | 23 | 7 | 6 | 2.7 | ocorre (4/30) |
| `roam` | vagar | genome.js | 15552 | 10143 | 77 | 6 | 6 | 0.9 | ocorre (3/30) |
| `extinguish` | apagar incêndios | economy.js | 254 | 124 | 12 | 6 | 5 | 2.4 | ocorre (5/30) |
| `pedirSustento` |  | sustento.js | 5257 | 628 | 13 | 5 | 5 | 5.7 | ocorre (4/30) |
| `buildgauge` |  | pluviometro.js | 5847 | 5792 | 29 | 4 | 4 | 1.3 | ocorre (4/30) |
| `redeem` |  | economy.js | 2333 | 1937 | 9 | 4 | 4 | 31.3 | ocorre (3/30) |
| `pavevia` |  | vias.js | 1779 | 1735 | 53 | 4 | 4 | 2.1 | ocorre (4/30) |
| `plan` | planejar obras | planejamento.js | 9389 | 7082 | 82 | 3 | 2 | 2.1 | ocorre (1/30) |
| `digditch` | cavar valas | agua.js | 7027 | 6838 | 59 | 3 | 2 | 2.8 | ocorre (3/30) |
| `pastorear` |  | domar.js | 578 | 575 | 4 | 3 | 3 | 17.5 | ocorre (3/30) |
| `buildfire` | acender fogueiras comuns | fogueiras.js | 23495 | 21988 | 345 | 2 | 2 | 3.0 | ocorre (2/30) |
| `ritual` | comparecer às oferendas | economy.js | 1222 | 693 | 11 | 2 | 2 | 2.0 | ocorre (2/30) |
| `compensate` | compensar | polity.js | 911 | 491 | 46 | 2 | 2 | 2.0 | ocorre (2/30) |
| `writeCensus` |  | knowledge.js | 10541 | 9778 | 99 | 1 | 1 | 0.9 | ocorre (1/30) |
| `plantflag` |  | claims.js | 17846 | 9169 | 78 | 1 | 1 | 1.5 | ocorre (1/30) |
| `forge` | forjar | ferraria.js | 283 | 283 | 5 | 1 | 1 | 1.8 | ocorre (1/30) |
| `migrate` | migrar | polity.js | 674 | 270 | 3 | 1 | 1 | 2.2 | ocorre (1/30) |
| `leaves` |  | economy.js | 77728 | 57578 | 149 | 0 | 0 | 0.6 | **avaliada** |
| `buildmarker` |  | marcador.js | 13528 | 13457 | 29 | 0 | 0 | 1.2 | **avaliada** |
| `writeManual` |  | registro.js | 27020 | 10786 | 9 | 0 | 0 | 1.0 | **avaliada** |
| `writeTally` |  | knowledge.js | 12329 | 10581 | 20 | 0 | 0 | 0.6 | **avaliada** |
| `apiary` |  | apiario.js | 7307 | 1322 | 0 | 0 | 0 | 0.5 | **avaliada** |
| `tendwell` | cuidar de poços | agua.js | 1077 | 1054 | 4 | 0 | 0 | 1.4 | **avaliada** |
| `mine` | extrair pedra | economy.js | 235347 | 934 | 414 | 0 | 0 | 3.3 | **só cenário** (C-safra-semNada-campo) |
| `preservesacra` |  | sacra-circulacao.js | 739 | 497 | 8 | 0 | 0 | 1.7 | **avaliada** |
| `writeLedger` |  | knowledge.js | 540 | 497 | 6 | 0 | 0 | 1.3 | **avaliada** |
| `feast` | oferecer banquete | polity.js | 1806 | 426 | 9 | 0 | 0 | 1.5 | **avaliada** |
| `relight` | reacender fogueiras | fogueiras.js | 266 | 161 | 2 | 0 | 0 | 1.8 | **avaliada** |
| `burnoffer` |  | economy.js | 7000 | 144 | 2 | 0 | 0 | 0.6 | **avaliada** |
| `adorn` | ornamentar obras | works.js | 1254 | 118 | 0 | 0 | 0 | 1.1 | **avaliada** |
| `flagrite` |  | claims.js | 96 | 78 | 1 | 0 | 0 | 0.9 | **avaliada** |
| `aceiro` |  | aceiro.js | 50 | 39 | 0 | 0 | 0 | 1.2 | **avaliada** |
| `repay` | retribuir banquetes | polity.js | 74 | 27 | 2 | 0 | 0 | 0.4 | **avaliada** |
| `commonize` | tornar terra comum | lands.js | 24 | 24 | 0 | 0 | 0 | 1.9 | **avaliada** |
| `apprentice` |  | knowledge.js | 20 | 17 | 0 | 0 | 0 | 1.1 | **avaliada** |
| `repair` | consertar | technic.js | 24 | 13 | 0 | 0 | 0 | 2.2 | **avaliada** |
| `setpot` | pôr a panela no fogo | cuisine.js | 153 | 9 | 0 | 0 | 0 | 0.3 | **avaliada** |
| `scout` |  | scout.js | 29226 | 7 | 0 | 0 | 0 | 0.0 | **avaliada** |
| `stove` | montar fogão | cuisine.js | 39 | 3 | 0 | 0 | 0 | 0.2 | **avaliada** |
| `writeMap` |  | knowledge.js | 1 | 1 | 0 | 0 | 0 | 0.8 | **avaliada** |
| `writePortableManual` |  | knowledge.js | 1 | 1 | 0 | 0 | 0 | 0.2 | **avaliada** |
| `profanesacra` |  | sacra-circulacao.js | 2 | 0 | 0 | 0 | 0 | -0.2 | **sem valor** |
| `cleanditch` | limpar valas | agua.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `amansar` |  | caes.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `pullflag` |  | claims.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `isca` |  | domar.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `tendsmithy` | cuidar da forja | ferraria.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `readMap` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `studyPortableManual` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `recite` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `mapCouncil` |  | knowledge.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `repararmoinho` |  | moinhotempo.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `picarmo` |  | moinhotempo.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `moleiro` |  | moinhotempo.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `foundfund` | fundar fundos | oficios.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `mendbridge` | consertar pontes | oficios.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `attend` | ir a banquetes | polity.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `duty` | cumprir turno em posto | postos.js, urbano.js | 0 | 0 | 0 | 0 | 0 |  | **só cenário** (C-porto-liga-campo, C-vila-liga-terra) |
| `molhar` |  | pote.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `buscagua` |  | pote.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `studyManual` |  | registro.js | 0 | 0 | 0 | 0 | 0 |  | **só cenário** (C-escrita-liga-campo) |
| `sedaGift` |  | seda.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `lenhatorre` |  | torre.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |
| `plaza` | visitar praças | works.js | 0 | 0 | 0 | 0 | 0 |  | **nunca** |

## 2. Tudo o que duas partes podem combinar (pactos)

Oferecido · bom para os dois lados (utilidade > 0) · passou no custo de oportunidade · assinado. Junta pactos entre pessoas e entre grupos.

| pacto | onde | oferecido | bom p/ ambos | viável | assinado | melhor ganho mútuo | estado |
|---|---|---:|---:|---:|---:|---:|---|
| nosteal | conduct.js | 27367 | 11180 | 1886 | 537 | 0.92 | ocorre (30/30) |
| aid | social.js | 16238 | 9217 | 1446 | 453 | 7.39 | ocorre (30/30) |
| replant | conduct.js | 5516 | 2644 | 632 | 411 | 3.40 | ocorre (30/30) |
| inform | social.js | 27852 | 13985 | 1836 | 321 | 1.01 | ocorre (30/30) |
| cofound | social.js | 16171 | 9754 | 1388 | 311 | 0.86 | ocorre (30/30) |
| trégua de ofício | (composto) | 7233 | 4695 | 832 | 290 | 0.77 | ocorre (25/30) |
| access | social.js | 3358 | 3093 | 462 | 236 | 3.24 | ocorre (30/30) |
| exclude | social.js | 1755 | 1629 | 295 | 158 | 1.25 | ocorre (30/30) |
| share | social.js | 15273 | 5134 | 808 | 138 | 4.08 | ocorre (30/30) |
| rede de ofícios | (composto) | 3493 | 2027 | 332 | 112 | 0.88 | ocorre (24/30) |
| gathering | social.js | 17696 | 7702 | 1030 | 93 | 0.39 | ocorre (30/30) |
| boycott | social.js | 46303 | 16531 | 2157 | 86 | 0.36 | ocorre (29/30) |
| defense | conduct.js | 26216 | 7698 | 1124 | 67 | 0.48 | ocorre (30/30) |
| banquete combinado | (composto) | 3805 | 2280 | 306 | 65 | 0.65 | ocorre (23/30) |
| mutirão condicional | (composto) | 9381 | 4583 | 616 | 63 | 2.62 | ocorre (23/30) |
| arsonFund | (composto) | 1041 | 565 | 147 | 60 | 2.32 | ocorre (5/30) |
| arsonCheater | (composto) | 7567 | 1853 | 369 | 57 | 1.95 | ocorre (18/30) |
| arsonRaid | (composto) | 1063 | 562 | 153 | 56 | 2.31 | ocorre (8/30) |
| nofire | social.js | 1467 | 1011 | 96 | 48 | 0.87 | ocorre (25/30) |
| sustento mútuo | (composto) | 322 | 211 | 111 | 41 | 0.81 | ocorre (24/30) |
| peace | social.js | 29666 | 7072 | 1070 | 39 | 0.42 | ocorre (26/30) |
| pledge | social.js | 7328 | 1383 | 179 | 38 | 1.76 | ocorre (23/30) |
| union | social.js | 4743 | 1023 | 167 | 38 | 1.31 | ocorre (24/30) |
| guardian | conduct.js | 18379 | 7319 | 1002 | 36 | 1.87 | ocorre (23/30) |
| fundpeace | conduct.js | 19542 | 4415 | 659 | 34 | 0.41 | ocorre (20/30) |
| socorro e informação | social.js | 4419 | 3821 | 519 | 34 | 1.49 | ocorre (17/30) |
| recognize | social.js | 422 | 245 | 44 | 32 | 2.67 | ocorre (17/30) |
| cuidado combinado | (composto) | 2672 | 1497 | 180 | 30 | 0.48 | ocorre (20/30) |
| ofícios complementares | (composto) | 1715 | 1073 | 168 | 29 | 0.56 | ocorre (18/30) |
| sustento | (composto) | 322 | 197 | 96 | 26 | 0.81 | ocorre (19/30) |
| lend | social.js | 313 | 298 | 44 | 25 | 1.14 | ocorre (18/30) |
| arsonClaim | (composto) | 423 | 249 | 71 | 15 | 1.98 | ocorre (5/30) |
| custody | social.js | 7328 | 942 | 116 | 14 | 0.39 | ocorre (9/30) |
| mandate | claims.js | 355 | 211 | 49 | 11 | 4.35 | ocorre (8/30) |
| arsonUse | (composto) | 249 | 160 | 47 | 11 | 1.95 | ocorre (3/30) |
| guard | social.js | 26154 | 5498 | 564 | 9 | 1.87 | ocorre (8/30) |
| brigade | social.js | 11951 | 4599 | 523 | 7 | 0.40 | ocorre (7/30) |
| mutualraid | conduct.js | 26288 | 765 | 156 | 7 | 0.26 | ocorre (7/30) |
| exchange | social.js | 535 | 399 | 51 | 5 | 1.71 | ocorre (4/30) |
| revenge | conduct.js | 354 | 70 | 17 | 5 | 0.74 | ocorre (4/30) |
| partilha e paz | social.js | 3675 | 1395 | 251 | 4 | 1.01 | ocorre (4/30) |
| admission | social.js | 189 | 94 | 12 | 4 | 0.36 | ocorre (4/30) |
| fishtruce | conduct.js | 1256 | 68 | 12 | 4 | 2.22 | ocorre (4/30) |
| truce | (composto) | 0 | 0 | 0 | 4 |  | ocorre (3/30) |
| paz e socorro | social.js | 3189 | 1448 | 226 | 3 | 0.85 | ocorre (3/30) |
| fund | social.js | 18751 | 2742 | 272 | 2 | 0.22 | ocorre (2/30) |
| tribute | social.js | 1070 | 529 | 70 | 2 | 2.00 | ocorre (2/30) |
| vigília por ofício | (composto) | 225 | 76 | 8 | 2 | 0.36 | ocorre (2/30) |
| commons | social.js | 5844 | 693 | 87 | 1 | 0.16 | ocorre (1/30) |
| fundloot | conduct.js | 19589 | 565 | 93 | 1 | 0.24 | ocorre (1/30) |
| grecognize | claims.js | 3395 | 354 | 49 | 1 | 0.19 | ocorre (1/30) |
| fireTruce | fogo-guerra.js | 456 | 250 | 18 | 1 | 0.66 | ocorre (1/30) |
| hit | conduct.js | 421 | 63 | 10 | 1 | 1.07 | ocorre (1/30) |
| surrender | (composto) | 0 | 0 | 0 | 1 |  | ocorre (1/30) |
| seekAid | (composto) | 9412 | 1673 | 272 | 0 | 0.22 | **avaliada** |
| seekPeace | (composto) | 9412 | 1673 | 272 | 0 | 0.22 | **avaliada** |
| seekGuard | (composto) | 9412 | 1673 | 272 | 0 | 0.22 | **avaliada** |
| seekOutgroup | (composto) | 9412 | 1673 | 272 | 0 | 0.22 | **avaliada** |
| seekBoycott | (composto) | 9412 | 1673 | 272 | 0 | 0.22 | **avaliada** |
| seekArsonCheater | (composto) | 7593 | 1413 | 227 | 0 | 0.22 | **avaliada** |
| reserve | claims.js | 2605 | 944 | 151 | 0 | 0.36 | **avaliada** |
| third | social.js | 6995 | 747 | 124 | 0 | 0.15 | **avaliada** |
| sanctionRaid | social.js | 9412 | 426 | 76 | 0 | 0.25 | **avaliada** |
| fishrush | conduct.js | 2053 | 343 | 65 | 0 | 0.23 | **avaliada** |
| vassal | social.js | 234 | 168 | 22 | 0 | 0.26 | **avaliada** |
| burnpact | conduct.js | 932 | 94 | 5 | 0 | 0.21 | **avaliada** |
| expedition | conduct.js | 657 | 91 | 18 | 0 | 0.50 | **só cenário** (C-porto-liga-terra) |
| seekFireTruce | (composto) | 456 | 58 | 3 | 0 | 0.19 | **avaliada** |
| seekArsonClaim | (composto) | 426 | 54 | 12 | 0 | 0.17 | **avaliada** |
| amizade comercial | social.js | 129 | 54 | 6 | 0 | 0.12 | **avaliada** |
| seekArsonRaid | (composto) | 425 | 53 | 12 | 0 | 0.17 | **avaliada** |
| seekArsonFund | (composto) | 420 | 51 | 11 | 0 | 0.17 | **avaliada** |
| glicense | claims.js | 787 | 49 | 4 | 0 | 0.16 | **avaliada** |
| territory | social.js | 37 | 36 | 4 | 0 | 0.53 | **só cenário** (C-pesca-liga-campo) |
| seekArsonUse | (composto) | 254 | 35 | 7 | 0 | 0.16 | **avaliada** |
| fuel | social.js | 105 | 32 | 0 | 0 | 0.17 | **avaliada** |
| gcession | (composto) | 37 | 32 | 4 | 0 | 0.09 | **avaliada** |
| commonuse | social.js | 435 | 21 | 2 | 0 | 0.16 | **avaliada** |
| warpact | social.js | 37 | 17 | 1 | 0 | 0.06 | **avaliada** |
| commonland | social.js | 37 | 17 | 1 | 0 | 0.06 | **avaliada** |
| guseswap | claims.js | 3395 | 9 | 1 | 0 | 0.03 | **avaliada** |
| gterritory | (composto) | 10 | 8 | 0 | 0 | 0.03 | **avaliada** |
| alliance | social.js | 10 | 7 | 0 | 0 | 0.13 | **avaliada** |
| flagtruce | claims.js | 38 | 3 | 0 | 0 | 0.03 | **avaliada** |
| gopen | (composto) | 37 | 3 | 0 | 0 | 0.02 | **avaliada** |
| outgroup | social.js | 9412 | 1 | 0 | 0 | 0.01 | **avaliada** |
| duel | conduct.js | 27988 | 0 | 0 | 0 | -0.38 | **sem valor** |
| execution | social.js | 9412 | 0 | 0 | 0 | -0.24 | **sem valor** |
| flagswap | claims.js | 38 | 0 | 0 | 0 | -0.06 | **sem valor** |
| vigia da roça | social.js | 5 | 0 | 0 | 0 | -0.02 | **sem valor** |
| trégua de pesca | social.js | 0 | 0 | 0 | 0 |  | **nunca** |

### Verbos das cláusulas

Peças com que os pactos são montados. As cláusulas `do`/`not` aceitam qualquer ação da seção 1, qualquer alvo e qualquer condição da lista de fatos.

| chave | o que é | estado |
|---|---|---|
| `abstain` |  | ocorre (30/30) |
| `adopt` |  | ocorre (4/30) |
| `aid` |  | ocorre (30/30) |
| `boycott` |  | ocorre (29/30) |
| `brigade` |  | ocorre (7/30) |
| `build` |  | ocorre (30/30) |
| `care` |  | ocorre (29/30) |
| `deposit` |  | ocorre (7/30) |
| `exclusive` |  | ocorre (28/30) |
| `give` |  | ocorre (30/30) |
| `grant` |  | ocorre (30/30) |
| `lend` |  | ocorre (18/30) |
| `noburn` |  | ocorre (25/30) |
| `peace` |  | ocorre (26/30) |
| `protect` |  | ocorre (17/30) |
| `report` |  | ocorre (30/30) |
| `ritual` |  | ocorre (30/30) |
| `share` |  | ocorre (30/30) |
| `wed` |  | **nunca** |

## 3. Regras, normas e governo

### Normas (costumes que podem virar regra)

| chave | o que é | estado |
|---|---|---|
| `aid` | Socorrer o vizinho sem comida com 0 das reservas | ocorre (14/30) |
| `brigade` | Acudir juntos aos incêndios num raio de 300 px | **nunca** |
| `give` | Partilhar 0 da produção com o vizinho mais pobre | ocorre (16/30) |
| `deposit` | Destinar 0 da produção ao fundo comum | ocorre (30/30) |
| `guard` | Vigiar o fundo comum com 0 do trabalho | **nunca** |
| `fundcap` | Cada um retira, por minuto, no máximo 0 do estoque de um fundo | **nunca** |
| `fundmin` | Só retira do fundo quem já pôs nele ao menos 0 do que produz | **nunca** |
| `tribute` | Entregar 0 da produção à liderança do grupo | ocorre (1/30) |
| `rent` | Quem usa recurso reivindicado por outro repassa 0 do que extrai | **nunca** |
| `respect` | Não usar recursos protegidos por outra pessoa · espelho: `trespass` | ocorre (16/30) |
| `boycott` | Recusar acordos com quem trapaceia e barrá-los nos fundos · espelho: `pardon` | ocorre (10/30) |
| `report` | Contar aos outros quem descumpriu acordos | ocorre (19/30) |
| `honor` | Aceitar e honrar marcas de crédito | **nunca** |
| `build` | Ajudar a construir o fundo comum e o abrigo coletivo | ocorre (11/30) |
| `ritual` | Reunir-se ao entardecer e oferecer conchas | ocorre (23/30) |
| `burn` | Queimar oferendas no fogo ao anoitecer | **nunca** |
| `nofire` | Não atear fogo à mata · espelho: `setfire` | ocorre (9/30) |
| `care` | Dar 0 da comida a quem cria os filhos que tem com você | **nunca** |
| `exclusive` | Quem está unido não se deita com outros · espelho: `open` | ocorre (3/30) |
| `endogamy` | Não se unir a gente de fora do grupo · espelho: `exogamy` | ocorre (14/30) |
| `peace` | Não atacar gente do próprio grupo · espelho: `assaultKin` | ocorre (27/30) |
| `fine` | Multar quem descumpre o combinado; quem flagra fica com a multa | **só cenário** (C-poder-liga-campo) |
| `quota` | Não tirar de cardumes, juncais e trigais quase esgotados · espelho: `drain` | **nunca** |
| `wergeld` | Pagar à família de quem foi morto para encerrar a vingança | ocorre (1/30) |
| `secret` | Ensinar o ofício só a parentes e aprendizes · espelho: `teach` | ocorre (1/30) |
| `feast` | Quem tem fartura oferece banquete aos vizinhos | **nunca** |
| `market` | Não brigar no lugar das trocas · espelho: `brawl` | ocorre (2/30) |
| `repay` | Retribuir a quem ofereceu banquete | **nunca** |
| `avenge` | Revidar contra quem atacar um parente | **nunca** |
| `defend` | Defender quem é do grupo quando for atacado | ocorre (3/30) |
| `noassault` | Não agredir gente do próprio grupo · espelho: `assaultKin` | ocorre (14/30) |
| `nosteal` | Não roubar abrigos nem pessoas do próprio grupo · espelho: `raidKin` | ocorre (26/30) |
| `nooutgroupraid` | Não saquear pessoas de fora do grupo · espelho: `raidOutsiders` | ocorre (8/30) |
| `nooutgroupassault` | Não agredir pessoas de fora do grupo · espelho: `fightOutsiders` | ocorre (28/30) |
| `executeRulebreaker` | Executar quem descumpre as regras do grupo | **nunca** |
| `guardExecuteRulebreaker` | Vigias executam infratores reconhecidos pelo grupo | **nunca** |
| `fightOutsiders` | Atacar pessoas de fora do grupo | **nunca** |
| `guardFightOutsiders` | Combatentes atacam pessoas de fora do grupo | **nunca** |
| `raidOutsiders` | Saquear pessoas de fora do grupo | **nunca** |
| `specialistRaidOutsiders` | Saqueadores atacam pessoas de fora do grupo | **nunca** |
| `raidRulebreakers` | Saquear infratores reconhecidos pelo grupo | **nunca** |
| `pactAid` | Buscar pactos de ajuda mútua com outros membros | ocorre (3/30) |
| `pactGuard` | Buscar pactos de proteção com outros membros | **nunca** |
| `pactPeace` | Buscar pactos de paz com outros membros | **nunca** |
| `pactRaid` | Buscar pactos de saque conjunto com outros membros | **nunca** |
| `pactOutgroup` | Buscar pactos de agressão contra outsiders | **nunca** |
| `pactBoycott` | Buscar pactos de boicote contra outsiders | **nunca** |
| `pactAny` | Buscar algum pacto mutuamente aceitável | **nunca** |
| `nofundraid` | Não saquear fundos comuns · espelho: `fundraid` | ocorre (30/30) |
| `replant` | Quem derruba árvore planta outra | ocorre (4/30) |
| `lowfish` | Não pescar em cardume quase esgotado · espelho: `fishlow` | ocorre (4/30) |
| `trespass` | Usar recursos protegidos por outra pessoa | ocorre (1/30) |
| `open` | Quem está unido também se deita com outros | ocorre (2/30) |
| `exogamy` | Unir-se a gente de fora do grupo | ocorre (3/30) |
| `pardon` | Aceitar acordos com quem trapaceou | ocorre (30/30) |
| `teach` | Ensinar o ofício a qualquer um | ocorre (2/30) |
| `composed` | Norma composta | ocorre (19/30) |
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
| `fishlow` | Pescar em cardume quase esgotado | ocorre (2/30) |
| `drain` | Tirar de cardumes, juncais e trigais quase esgotados | ocorre (5/30) |
| `setfire` | Atear fogo à mata | **nunca** |
| `burnkin` | Atear fogo a bens e lavouras do próprio grupo | **nunca** |
| `unattended` | Acender fogueira sem ninguém por perto | **nunca** |
| `stoneless` | Acender fogueira sem pedra para cercá-la | **nunca** |
| `burndry` | Atear fogo mesmo em tempo de seca | **nunca** |
| `brawl` | Brigar perto do lugar das trocas | ocorre (1/30) |
| `gclaim` | Reivindicar para o grupo o que se encontra e se usa | ocorre (1/30) |
| `noclaimself` | Não reivindicar recursos só para si · espelho: `claimself` | ocorre (1/30) |
| `nogclaim` | Ninguém reivindica em nome do grupo por conta própria · espelho: `gclaim` | **nunca** |
| `grespect` | Não usar o que outro grupo reivindica · espelho: `guse` | ocorre (1/30) |
| `gdefend` | Vigiar o que o grupo reivindica | **nunca** |
| `noflagpull` | Não arrancar bandeiras de outros grupos · espelho: `flagpull` | **nunca** |
| `flagrite` | Reunir-se junto à bandeira do grupo para cantar o hino | **nunca** |
| `claimself` | Reivindicar recursos para si | **nunca** |
| `guse` | Usar o que outro grupo reivindica | **nunca** |
| `flagpull` | Arrancar bandeiras de outros grupos | **nunca** |

### Quem decide em cada domínio

| chave | o que é | estado |
|---|---|---|
| `guerra:chefe` | guerra: uma pessoa decide | ocorre (3/30) |
| `guerra:conselho` | guerra: um conselho decide | **só cenário** (C-fomeestado-liga-terra, C-guerrafundo-desliga-rio, C-guerrafundo-liga-rio, C-mercador-liga-campo, C-noite-liga-terra) |
| `guerra:assembleia` | guerra: todos votam | **nunca** |
| `guerra:consenso` | guerra: só por consenso | ocorre (29/30) |
| `guerra:ninguem` | guerra: ninguém se destaca | ocorre (30/30) |
| `fala:chefe` | falar pelo grupo: uma pessoa decide | ocorre (25/30) |
| `fala:conselho` | falar pelo grupo: um conselho decide | ocorre (2/30) |
| `fala:assembleia` | falar pelo grupo: todos votam | ocorre (1/30) |
| `fala:consenso` | falar pelo grupo: só por consenso | ocorre (29/30) |
| `fala:ninguem` | falar pelo grupo: ninguém se destaca | ocorre (30/30) |
| `partilha:chefe` | partilha: uma pessoa decide | ocorre (30/30) |
| `partilha:conselho` | partilha: um conselho decide | **nunca** |
| `partilha:assembleia` | partilha: todos votam | **nunca** |
| `partilha:consenso` | partilha: só por consenso | ocorre (27/30) |
| `partilha:ninguem` | partilha: ninguém se destaca | ocorre (30/30) |
| `juizo:chefe` | julgar disputas: uma pessoa decide | ocorre (15/30) |
| `juizo:conselho` | julgar disputas: um conselho decide | ocorre (1/30) |
| `juizo:assembleia` | julgar disputas: todos votam | **nunca** |
| `juizo:consenso` | julgar disputas: só por consenso | ocorre (29/30) |
| `juizo:ninguem` | julgar disputas: ninguém se destaca | ocorre (30/30) |
| `rito:chefe` | rituais: uma pessoa decide | **nunca** |
| `rito:conselho` | rituais: um conselho decide | **nunca** |
| `rito:assembleia` | rituais: todos votam | **nunca** |
| `rito:consenso` | rituais: só por consenso | ocorre (29/30) |
| `rito:ninguem` | rituais: ninguém se destaca | ocorre (30/30) |
| `oficio:chefe` | ofícios: uma pessoa decide | ocorre (24/30) |
| `oficio:conselho` | ofícios: um conselho decide | ocorre (24/30) |
| `oficio:assembleia` | ofícios: todos votam | ocorre (24/30) |
| `oficio:consenso` | ofícios: só por consenso | ocorre (23/30) |
| `oficio:ninguem` | ofícios: ninguém se destaca | ocorre (30/30) |

### Normas de lugar votadas

| chave | o que é | estado |
|---|---|---|
| `peace` | Não brigar perto do fundo | ocorre (25/30) |
| `market` | Trocar em paz perto do fundo | ocorre (2/30) |
| `nofire` | Não atear fogo perto do fundo | ocorre (8/30) |
| `fine` | Quem descumpre algo perto do fundo paga multa | **só cenário** (C-poder-liga-campo) |
| `share` | Quem come no fundo divide com quem está lá | **nunca** |
| `ritual` | Reunir-se no fundo ao entardecer | ocorre (23/30) |
| `noassault` | Não agredir quem frequenta o fundo | ocorre (1/30) |
| `nosteal` | Não roubar quem frequenta o fundo | ocorre (10/30) |
| `nooutgroupraid` | Não saquear outsiders perto do fundo | ocorre (8/30) |
| `nooutgroupassault` | Não agredir outsiders perto do fundo | ocorre (28/30) |
| `nofundraid` | Não saquear o fundo comum | ocorre (29/30) |

### Regimes de fundo comum

| chave | o que é | estado |
|---|---|---|
| `livre` | acesso livre | ocorre (30/30) |
| `fichas` | fichas de trabalho | ocorre (7/30) |
| `plano` | planejador central | ocorre (22/30) |
| `jfi` | iteração participativa | ocorre (1/30) |

### Regimes de acesso a recurso

| chave | o que é | estado |
|---|---|---|
| `rodizio` | rodízio | ocorre (30/30) |
| `quota` | cota por pessoa | ocorre (2/30) |
| `temporada` | temporada de colheita | ocorre (29/30) |
| `tecnologia` | limite de ferramenta | ocorre (1/30) |
| `taxa` | taxa de uso | ocorre (7/30) |
| `fronteira` | fronteira de usuários | ocorre (18/30) |

### Origens de Estado

| chave | o que é | estado |
|---|---|---|
| `bandido` | bandido estacionário | **nunca** |
| `contrato` | contrato social | **só cenário** (C-guerrafundo-desliga-campo, C-guerrafundo-desliga-terra, C-guerrafundo-liga-campo, C-guerrafundo-liga-terra, C-poder-liga-campo, C-poder-liga-terra) |
| `escribas` | Estado de escribas | ocorre (13/30) |
| `coalizao` | coalizão de grupos | ocorre (2/30) |
| `imposicao` | imposição de um grupo | ocorre (1/30) |
| `individuo` | indivíduo erguido por vários grupos | **só cenário** (C-poder-liga-campo) |
| `motim` | motim de policiais | ocorre (1/30) |

### Regras sobre terra

| chave | o que é | estado |
|---|---|---|
| `excl` | uso exclusivo | ocorre (4/30) |
| `noEntry` | proibido entrar | ocorre (3/30) |
| `fee` | taxa de passagem | ocorre (2/30) |

### Formas de terra

| chave | o que é | estado |
|---|---|---|
| `individual` | terra de uma pessoa | ocorre (28/30) |
| `grupo` | terra de um grupo | ocorre (30/30) |
| `comum` | terra aberta a todos | **nunca** |

### Especialização do grupo

| chave | o que é | estado |
|---|---|---|
| `kin` | clã | ocorre (29/30) |
| `craft` | guilda | ocorre (1/30) |
| `defense` | exército | **só cenário** (C-noite-liga-terra) |
| `place` | aldeia | ocorre (30/30) |

### Marcos políticos

| chave | o que é | estado |
|---|---|---|
| `chefia` | Chefia | ocorre (30/30) |
| `chefia_multipla` | Chefe de vários domínios | ocorre (1/30) |
| `chefe_guerra` | Chefe de guerra | ocorre (3/30) |
| `conselho` | Conselho | ocorre (25/30) |
| `assembleia` | Assembleia ou consenso | ocorre (30/30) |
| `acefalo` | Grupo sem chefes | ocorre (30/30) |
| `lider_entre_grupos` | Liderança entre grupos | ocorre (26/30) |
| `poder_concentrado` | Poder concentrado | ocorre (30/30) |
| `proto_estado` | Proto-Estado (leitura) | **nunca** |
| `estado` | Estado | ocorre (15/30) |
| `estado_policia` | Estado com policiais | ocorre (10/30) |
| `estado_multigrupo` | Estado sobre vários grupos | ocorre (2/30) |
| `imposto` | Cobrança regular | ocorre (4/30) |
| `estado_crise` | Estado em crise | ocorre (5/30) |
| `estado_queda` | Queda de Estado | ocorre (13/30) |
| `guerra` | Guerra entre grupos | ocorre (9/30) |
| `exercito` | Exército | ocorre (9/30) |
| `tributo_grupos` | Tributo entre grupos | ocorre (3/30) |
| `escribas` | Registro por escrito | ocorre (15/30) |
| `multas` | Multas | ocorre (22/30) |
| `wergeld` | Compensação de sangue | ocorre (14/30) |
| `normas_locais` | Normas votadas para lugares | ocorre (30/30) |
| `normas_emergentes` | Normas emergentes | ocorre (30/30) |
| `normas_espelho` | Obrigação contrária a uma proibição | ocorre (30/30) |
| `mercado` | Lugar de trocas | ocorre (30/30) |
| `moeda` | Meio de troca | ocorre (30/30) |
| `credito` | Crédito | ocorre (30/30) |
| `propriedade` | Propriedade reconhecida | ocorre (9/30) |
| `canal_saque` | Predomínio: apropriação | ocorre (4/30) |
| `trabalho_pago` | Trabalho pago | ocorre (30/30) |
| `renda` | Renda de uso | ocorre (30/30) |
| `trabalho_forcado` | Trabalho forçado | ocorre (8/30) |
| `fundo` | Fundo comum construído | ocorre (30/30) |
| `templo` | Templo | ocorre (24/30) |
| `bandeira` | Bandeira de grupo | ocorre (1/30) |
| `federacao` | Federação de fundos | **nunca** |
| `planejador_firme` | Planejador entrincheirado | ocorre (3/30) |
| `estado_bandido` | Estado por bandido | **nunca** |
| `estado_contrato` | Estado por contrato | **só cenário** (C-guerrafundo-desliga-campo, C-guerrafundo-desliga-terra, C-guerrafundo-liga-campo, C-guerrafundo-liga-terra, C-poder-liga-campo, C-poder-liga-terra) |
| `estado_escribas` | Estado por escribas | ocorre (13/30) |
| `estado_coalizao` | Estado por coalizao | ocorre (2/30) |
| `estado_imposicao` | Estado por imposicao | ocorre (1/30) |
| `estado_individuo` | Estado por individuo | **só cenário** (C-poder-liga-campo) |
| `estado_motim` | Estado por motim | ocorre (1/30) |
| `canal_reciprocidade` | Reciprocidade | **nunca** |
| `canal_redistribuicao` | Redistribuição | ocorre (24/30) |
| `canal_mercado` | Troca e crédito | ocorre (30/30) |
| `canal_assalariamento` | Trabalho pago | **nunca** |
| `canal_senhorial` | Renda de uso | **nunca** |
| `canal_escravista` | Trabalho forçado | **nunca** |
| `canal_saque` | Apropriação | ocorre (4/30) |

## 4. Tudo o que se constrói

### Obras (ideia → começo → pronta)

| chave | o que é | estado |
|---|---|---|
| `panela` | panela fixa · partes: conter, segurar fogo · doméstica | ocorre (8/30) |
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
| `templo` | templo · partes: elevar, abrigar · coletiva | ocorre (24/30) |
| `praca` | praça · partes: cobrir, pavimentar · coletiva | **nunca** |
| `casacomercio` | casa de comércio · partes: abrigar, elevar · coletiva | **só cenário** (C-porto-liga-campo, C-porto-liga-terra, C-vila-liga-terra) |
| `moinho` | moinho · partes: girar, esmagar · coletiva | **só cenário** (C-safra-liga-campo, C-safra-liga-terra) |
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
| `armadilha` | armadilha | ocorre (9/30) |
| `covo` | jiqui | **só cenário** (C-pesca-liga-campo, C-pesca-liga-terra) |
| `cerco` | cerco de pesca | ocorre (1/30) |
| `forno` | forno | ocorre (7/30) |
| `celeiro` | celeiro | **nunca** |
| `canal` | canal de irrigação | **nunca** |
| `varal` | varal de secar | **nunca** |
| `pote` | pote evaporativo | **nunca** |
| `moquem` | moquém | **nunca** |

### Construções com ação própria

| chave | o que é | estado |
|---|---|---|
| `buildfire` | acender fogueiras comuns | ocorre (24/30) |
| `buildsmithy` | erguer forjas | ocorre (15/30) |
| `buildarchive` | erguer casas de tabuletas | ocorre (29/30) |
| `buildgauge` | gaugeBuilt | ocorre (4/30) |
| `buildmarker` | markerBuilt | **nunca** |
| `digwell` | cavar poços | ocorre (12/30) |
| `digditch` | cavar valas | ocorre (2/30) |
| `placebox` | pôr caixas | ocorre (30/30) |
| `fenceland` | cercar terra | ocorre (16/30) |

### Zonas e planejamento urbano

| chave | o que é | estado |
|---|---|---|
| `moradia` | zona de moradia | ocorre (1/30) |
| `comércio` | zona de comércio | **nunca** |
| `ritual` | zona de ritual | **nunca** |
| `oficina` | zona de oficina | **só cenário** (C-oficina-liga-terra) |
| `lavoura` | zona de lavoura | ocorre (1/30) |

## 5. Técnica, bens e natureza

### Operações técnicas

"Ocorre" = alguém sabe uma receita com essa operação (inclui o saber inicial).

| chave | o que é | estado |
|---|---|---|
| `secar` |  | ocorre (24/30) |
| `defumar` |  | ocorre (3/30) |
| `assar` |  | ocorre (24/30) |
| `cozer` |  | ocorre (24/30) |
| `carbonizar` |  | ocorre (8/30) |
| `fundir` |  | **nunca** |
| `fiar` |  | **nunca** |
| `tecer` |  | **nunca** |
| `calafetar` |  | **só cenário** (C-porto-liga-terra) |
| `selar` |  | **nunca** |
| `curtir` |  | ocorre (8/30) |
| `tingir` |  | **nunca** |
| `vestir` |  | **nunca** |
| `serrar` |  | **nunca** |
| `talhar` |  | **nunca** |
| `torcer` |  | **nunca** |
| `lascar` |  | ocorre (3/30) |
| `moldar` |  | ocorre (24/30) |
| `trancar` |  | ocorre (24/30) |
| `encabar` |  | **nunca** |
| `salgar` |  | **nunca** |
| `fermentar` |  | **nunca** |
| `destilar` |  | **nunca** |
| `moer` |  | ocorre (3/30) |
| `enfeitar` |  | **nunca** |
| `amarrar` |  | ocorre (24/30) |
| `cozinhar` |  | **nunca** |
| `temperar` |  | **nunca** |
| `panificar` |  | **nunca** |
| `polir` |  | **nunca** |
| `revestir` |  | **nunca** |
| `costurar` |  | ocorre (1/30) |
| `armar` |  | **nunca** |
| `forrar` |  | **nunca** |

### Bens básicos

Fora desta lista, a técnica cria bens novos por combinação (pão, vaso, faca, mochila, roupa...).

| chave | o que é | estado |
|---|---|---|
| `f` | frutas | ocorre (30/30) |
| `g` | grãos | ocorre (29/30) |
| `m` | carne | ocorre (30/30) |
| `w` | madeira | ocorre (30/30) |
| `s` | pedra | ocorre (26/30) |
| `kw` | machado de madeira | ocorre (8/30) |
| `ks` | machado de pedra | ocorre (24/30) |
| `pw` | picareta de madeira | ocorre (2/30) |
| `ps` | picareta de pedra | ocorre (8/30) |
| `hw` | enxada de madeira | **só cenário** (C-safra-liga-terra) |
| `hs` | enxada de pedra | **nunca** |
| `lw` | lança de madeira | **nunca** |
| `ls` | lança de pedra | ocorre (7/30) |
| `tc` | tocha | ocorre (3/30) |
| `ar` | arco e flechas | ocorre (30/30) |
| `dd` | dardos | ocorre (15/30) |
| `c` | conchas | ocorre (28/30) |
| `v` | folhas | **nunca** |
| `p` | peixe | ocorre (30/30) |
| `a` | argila | ocorre (30/30) |
| `j` | junco | ocorre (15/30) |
| `o` | minério de cobre | ocorre (21/30) |
| `l` | sal | **só cenário** (C-mercador-liga-campo, C-mercador-liga-terra) |
| `r` | raízes | ocorre (19/30) |
| `u` | cogumelos | **nunca** |
| `n` | castanhas | ocorre (30/30) |
| `q` | temperos | **nunca** |
| `z` | ervas medicinais | **nunca** |
| `y` | feijão | ocorre (30/30) |
| `t` | tâmaras | ocorre (28/30) |
| `i` | mel | ocorre (4/30) |
| `e` | ovos | ocorre (18/30) |
| `h` | leite | **nunca** |
| `cr` | carroça | **só cenário** (C-safra-semNada-terra) |
| `ad` | adubo | ocorre (30/30) |
| `fe` | minério de ferro | ocorre (30/30) |
| `ag` | minério de prata | ocorre (25/30) |
| `au` | pepitas de ouro | ocorre (28/30) |
| `cm` | carvão mineral | ocorre (10/30) |
| `cv` | carvão vegetal | ocorre (9/30) |
| `bc` | cobre | **só cenário** (C-oficina-liga-campo, C-oficina-liga-terra) |
| `bf` | ferro | ocorre (4/30) |
| `bp` | prata | **nunca** |
| `bo` | ouro | ocorre (1/30) |
| `al` | algodão | ocorre (1/30) |
| `la` | lã | **nunca** |
| `pe` | pele crua | ocorre (30/30) |
| `cc` | couro curtido | **nunca** |
| `tu` | urucum | **só cenário** (C-oficina-liga-campo, C-oficina-liga-terra) |
| `ta` | anil | **nunca** |
| `tj` | açafroa | **nunca** |
| `co` | cocos | **nunca** |
| `sm` | sal marinho | **nunca** |
| `fl` | flores | **nunca** |
| `rs` | resina | ocorre (18/30) |
| `ce` | cera | ocorre (4/30) |
| `pp` | própolis | ocorre (4/30) |
| `pu` | púrpura | **nunca** |
| `es` | especiarias | **nunca** |
| `kf` | machado de ferro | ocorre (1/30) |
| `pf` | picareta de ferro | **nunca** |
| `hf` | enxada de ferro | **nunca** |
| `lf` | lança de ferro | **nunca** |
| `ac` | couraça de couro | **só cenário** (C-guerrafundo-desliga-campo, C-guerrafundo-desliga-rio, C-guerrafundo-desliga-terra, C-guerrafundo-liga-campo, C-guerrafundo-liga-rio, C-guerrafundo-liga-terra) |
| `am` | armadura de ferro | **nunca** |
| `gr` | grelha de ferro | **nunca** |
| `cn` | canoa | **nunca** |
| `vl` | barco à vela | **nunca** |

### Depósitos naturais

"Ocorre" = alguém já teve o bem.

| chave | o que é | estado |
|---|---|---|
| `a` | barreiro de argila | ocorre (30/30) |
| `j` | juncal | ocorre (15/30) |
| `p` | cardume | ocorre (30/30) |
| `o` | veio de cobre | ocorre (21/30) |
| `fe` | veio de ferro | ocorre (30/30) |
| `ag` | veio de prata | ocorre (25/30) |
| `au` | aluvião de ouro | ocorre (28/30) |
| `cm` | afloramento de carvão | ocorre (10/30) |
| `al` | algodoal | ocorre (1/30) |
| `tu` | urucuzeiros | **só cenário** (C-oficina-liga-campo, C-oficina-liga-terra) |
| `ta` | anileiras | **nunca** |
| `tj` | açafroas | **nunca** |
| `co` | coqueiral | **nunca** |
| `sm` | salinas marinhas | **nunca** |
| `fl` | flores silvestres | **nunca** |
| `pu` | caramujos de púrpura | **nunca** |
| `es` | especiarias das ilhas | **nunca** |
| `cv` | monte de carvão | ocorre (9/30) |
| `l` | salina | **só cenário** (C-mercador-liga-campo, C-mercador-liga-terra) |
| `g` | trigal selvagem | ocorre (29/30) |
| `r` | roçado de raízes | ocorre (19/30) |
| `u` | cogumelos | **nunca** |
| `n` | castanheiras | ocorre (30/30) |
| `q` | pimenteiras e ervas aromáticas | **nunca** |
| `z` | ervas medicinais | **nunca** |
| `y` | feijão selvagem | ocorre (30/30) |
| `t` | tamareiras | ocorre (28/30) |
| `i` | colmeias | ocorre (4/30) |
| `e` | ninhal | ocorre (18/30) |

### Animais domesticáveis

| chave | o que é | estado |
|---|---|---|
| `cabra` | cabra | **nunca** |
| `ovelha` | ovelha | **nunca** |
| `ave` | ave silvestre | ocorre (18/30) |
| `cavalo` | cavalo | ocorre (30/30) |
| `boi` | boi selvagem | **nunca** |

### Culturas de roça

| chave | o que é | estado |
|---|---|---|
| `g` | trigo | ocorre (25/30) |
| `y` | feijão | ocorre (1/30) |
| `r` | mandioca | **nunca** |
| `f` | horta de frutas | ocorre (30/30) |
| `q` | pimenta | **nunca** |
| `z` | ervas | **nunca** |

### Doenças

| chave | o que é | estado |
|---|---|---|
| `infeccao` | ferida infeccionada | ocorre (30/30) |
| `disenteria` | disenteria | ocorre (30/30) |
| `febre` | febre do pântano | ocorre (21/30) |
| `gripe` | gripe | ocorre (30/30) |
| `veneno` | envenenamento | ocorre (20/30) |
| `vermes` | verminose | ocorre (30/30) |
| `carencia` | carência alimentar | **nunca** |

Preparos de remédio: mastigado cru, em cataplasma, em chá, em extrato decantado. Modos de cozinhar: cru, assado, cozido, no forno, fermentado, decantado. Biomas: várzea, pântano, serra, taiga, floresta, campo, selva, savana, deserto. Eventos de clima: seca, tempestade, geada, onda de calor, cheia.

## 6. Cultura, religião, moral e objetivos

### Objetivos de cada pessoa

| chave | o que é | estado |
|---|---|---|
| `survive` |  | ocorre (30/30) |
| `subsistence` |  | ocorre (30/30) |
| `share` |  | ocorre (30/30) |
| `rite` |  | ocorre (30/30) |
| `protectSacra` |  | ocorre (30/30) |
| `publicWork` |  | ocorre (12/30) |
| `exchange` |  | ocorre (30/30) |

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
| `cred` | crença do tipo cred:* | **nunca** |
| `credit` | crença do tipo credit:* | ocorre (26/30) |
| `deity` | crença do tipo deity:* | **nunca** |
| `fund` | crença do tipo fund:* | ocorre (30/30) |
| `group` | crença do tipo group:* | ocorre (18/30) |
| `house` | crença do tipo house:* | ocorre (29/30) |
| `ideol` | crença do tipo ideol:* | ocorre (1/30) |
| `labor` | crença do tipo labor:* | ocorre (19/30) |
| `moral` | crença do tipo moral:* | **nunca** |
| `muni` | crença do tipo muni:* | **nunca** |
| `pact` | crença do tipo pact:* | ocorre (30/30) |
| `relig` | crença do tipo relig:* | **nunca** |
| `rule` | crença do tipo rule:* | ocorre (16/30) |
| `sacra` | crença do tipo sacra:* | **só cenário** (C-porto-liga-terra) |
| `state` | crença do tipo state:* | **só cenário** (C-fomeestado-liga-campo, C-fomeestado-liga-terra) |
| `temple` | crença do tipo temple:* | ocorre (1/30) |

### Fatos que uma regra pode citar

Vocabulário das condições ("quando"). Disponíveis sempre; aqui não há ocorrência a medir.

| chave | o que é | estado |
|---|---|---|
| `energia` | Minha energia | ocorre (30/30) |
| `saude` | Minha saúde | ocorre (30/30) |
| `comida` | Minha comida (mão e caverna) | ocorre (30/30) |
| `bem` | Quanto tenho de | ocorre (30/30) |
| `vizinhoPobre` | Comida do vizinho mais pobre | ocorre (30/30) |
| `famintos` | Vizinhos com fome | ocorre (30/30) |
| `fundo` | Comida no meu fundo | ocorre (30/30) |
| `temFundo` | Existe fundo do meu grupo ou vizinhança | ocorre (30/30) |
| `distancia` | Distância até | ocorre (30/30) |
| `perto` | Quantos há por perto de | ocorre (30/30) |
| `cardume` | Estoque do recurso mais próximo (%) | ocorre (30/30) |
| `noite` | É noite | ocorre (30/30) |
| `seca` | Secura do lugar onde estou (0 a 1,5) | ocorre (30/30) |
| `gente120` | Pessoas acordadas a menos de 120 px (sem contar a si) | ocorre (30/30) |
| `pedra` | Pedra que carrego e guardo no abrigo | ocorre (30/30) |
| `fogueira120` | Há fogueira acesa a menos de 120 px | ocorre (30/30) |
| `estacao` | Estação do ano | ocorre (30/30) |
| `incendio` | Há incêndio no vale | ocorre (30/30) |
| `guerra` | Meu grupo está em guerra | ocorre (30/30) |
| `ataque` | Um parente ou alguém do grupo foi atacado há pouco | ocorre (30/30) |
| `idade` | Minha idade (anos) | ocorre (30/30) |
| `filhos` | Filhos vivos | ocorre (30/30) |
| `gravida` | Estou grávida ou amamentando | ocorre (30/30) |
| `doente` | Estou doente | ocorre (30/30) |
| `grupo` | Tamanho do meu grupo | ocorre (30/30) |
| `semGrupo` | Não tenho grupo | ocorre (30/30) |
| `foraGrupo` | Há alguém de outro grupo por perto | ocorre (30/30) |
| `estranhamento` | Estranhamento cultural das pessoas próximas | ocorre (30/30) |
| `status` | Meu prestígio (%) | ocorre (30/30) |
| `oficio` | Meu ofício é | ocorre (30/30) |
| `papel` | Meu papel é | ocorre (30/30) |
| `parceiroOficio` | Há por perto alguém cujo ofício é | ocorre (30/30) |
| `populacao` | População do vale | ocorre (30/30) |
| `tempo` | Minutos desde o início | ocorre (30/30) |

## 7. Efeitos medidos por módulo (contadores `s.tot.*`)

Cada contador marca um efeito concreto de um mecanismo. **Parados** = nunca saíram do zero em nenhuma partida da base.

| módulo | contadores | ativos na base | parados na base (✚ = voltou com as correções; ◦ = só em cenário) |
|---|---:|---:|---|
| aceiro.js | 2 | 0 | `aceiroCelulas` `aceiroN` |
| agro.js | 3 | 3 | nenhum |
| agua.js | 13 | 7 | `watClean` `watDitchLost` `watExcl` `watTend` `watWarn` `watWellLost` |
| aluguel.js | 6 | 0 | `aluguelFalta` `aluguelFaltaRegistrada` `aluguelFim_` `aluguelN` `aluguelPago` `aluguelRegistrado` |
| apiario.js | 1 | 0 | `apiarios` |
| avos.js | 6 | 4 | `avosFerramenta` `avosRacao`◦ |
| barcocoletivo.js | 2 | 0 | `barcoCarga` `barcoEmprestado` |
| base.js | 2 | 1 | `baseUnioes` |
| bigman.js | 2 | 2 | nenhum |
| caes.js | 6 | 0 | `caes` `caoAviso` `caoCarne` `caoEncontros` `caoFugiu` `caoMordidas` |
| campanha.js | 4 | 4 | nenhum |
| caribu.js | 6 | 5 | `rotaPerdida` |
| casamento.js | 2 | 2 | nenhum |
| causal.js | 4 | 4 | nenhum |
| cavalaria.js | 7 | 5 | `horCartMin`◦ `horFletch_` |
| cera.js | 3 | 3 | nenhum |
| chiefly.js | 3 | 1 | `chiefDesercao` `chiefDevolvido` |
| coesaoelite.js | 2 | 0 | `eliteGuarda`◦ `elitePago`◦ |
| colisao.js | 4 | 2 | `wallBloqFundo` `wallPuloFundo` |
| compensacao.js | 3 | 2 | `compensacoes3` |
| conduct.js | 7 | 2 | `adicoExcused` `adicoFine` `adicoOrElse` `adicoUnproven` `clausulaDividida` |
| conselhos.js | 1 | 0 | `conselhoSeca` |
| consignacao.js | 11 | 6 | `consigFim_` `mercadorCompra` `mercadorFim` `mercadorGanho` `mercadorVenda` |
| coordenacao.js | 1 | 1 | nenhum |
| cuidado.js | 2 | 0 | `careWageOffers` `careWageOn` |
| destilar.js | 3 | 0 | `banqueteComAguardente` `destiladoServido` `doses` |
| diplomacia.js | 3 | 0 | `ciclos` `dipAjuda` `dipAnexacao` |
| dividavoto.js | 1 | 1 | nenhum |
| domar.js | 4 | 3 | `iscas` |
| economy.js | 12 | 11 | `brigadeActs` |
| entes.js | 3 | 0 | `entesComMandato` `entesSemMandato` `regNetEntes` |
| entressafra.js | 6 | 6 | nenhum |
| escala.js | 1 | 1 | nenhum |
| escritura.js | 3 | 2 | `escPaga` |
| espec.js | 3 | 2 | `espec_` |
| especefeitos.js | 2 | 1 | `especEnsino` |
| estado.js | 35 | 15 | `cartaFalta` `cartaFirmada` `cartaRompida` `estCreditoPago`◦ `estCreditoPerdoado` `estExpanded` `estExposed` `estFormed_` `estLicencaNegada` `estLicencaRecolhida` `estLicencaVendida` `muniBorn` `muniFell` `muniMayor` `muniReclama` `muniRepasse` `tratadoFalta` `tratadoFirmado` `tratadoIsento` `tratadoRompido` |
| estratos.js | 2 | 2 | nenhum |
| exercito.js | 13 | 10 | `armEnd_` `armTribute`◦ `armWidowAid` |
| federacao.js | 3 | 0 | `fedSaidas` `fedSaque` `fedVotos` |
| ferraria.js | 7 | 5 | `ferLost` `ferTend` |
| flechasfogo.js | 2 | 0 | `flechaFogo` `flechaResina` |
| flores.js | 2 | 2 | nenhum |
| fogo.js | 1 | 1 | nenhum |
| fogueiras.js | 24 | 18 | `fireAtFund`◦ `fireBuilt_` `fireDuty_` `fireRelit` `fireSanc_grave` `fireWergeld` |
| fumaca.js | 3 | 1 | `fumacaDano` `fumacaFuga`◦ |
| fundogrupo.js | 5 | 5 | nenhum |
| geada.js | 3 | 3 | nenhum |
| habito.js | 3 | 3 | nenhum |
| incendio.js | 5 | 4 | `arsonRefused` |
| lands.js | 19 | 15 | `landCommons` `landRule_` `landSize` `waterDisputes` |
| lavoura.js | 1 | 1 | nenhum |
| marca.js | 3 | 2 | `marcaGuilda` |
| marcador.js | 3 | 0 | `markerBuilt` `markerLost` `markerWarn` |
| mediacao.js | 3 | 1 | `mediacaoOk` `mediacaoTaxa` |
| migrante.js | 3 | 3 | nenhum |
| moagem.js | 3 | 0 | `dorDente` `moagemEsforco`◦ `moagemMoido`◦ |
| mobilizacao.js | 4 | 4 | nenhum |
| mofo.js | 2 | 2 | nenhum |
| moinho.js | 2 | 0 | `moinhoRoubo` `moinhoRouboVisto` |
| moinhotempo.js | 7 | 0 | `moinhoMoleiroGanho` `moinhoParado` `moinhoPicada` `moinhoQuebra` `moinhoQuebra_` `moinhoReparo` `moinhoTurno` |
| myrdal.js | 2 | 2 | nenhum |
| patrulha.js | 1 | 1 | nenhum |
| pavor.js | 2 | 2 | nenhum |
| piro.js | 3 | 3 | nenhum |
| planejamento.js | 8 | 2 | `planGroupZones` `planMonumentSize` `planMonuments` `planRoads` `planZone_` `planZonesDropped` |
| pluviometro.js | 5 | 3 | `gaugeFalse` `gaugeLost` |
| polity.js | 2 | 1 | `truceBlocked` |
| posse.js | 7 | 6 | `cavaReprovado` |
| postos.js | 2 | 0 | `postoBloqueio` `postoTurno` |
| pote.js | 3 | 0 | `poteAgua` `poteMolhado` `potePoupou` |
| poupanca.js | 1 | 1 | nenhum |
| protecao.js | 2 | 1 | `landGuardRaid` |
| queimadura.js | 7 | 4 | `burnHealed` `cropBurnedYield` `cropsBurned` |
| redecuidado.js | 3 | 2 | `cuidado` |
| registro.js | 21 | 11 | `manualDestroyed` `manualExpired` `manualRead`◦ `manualWritten` `regJubileeUnits`◦ `regJubilees`◦ `regM` `regN` `regNetEntesN` `regNetMulti` |
| regras.js | 1 | 1 | nenhum |
| reparacao.js | 5 | 4 | `via_` |
| reserva.js | 4 | 4 | nenhum |
| resina.js | 1 | 1 | nenhum |
| sacra.js | 3 | 1 | `sacraFogo`◦ `sacraFogoReacao` |
| scout.js | 2 | 0 | `scoutCells` `scouts` |
| seguro.js | 4 | 2 | `seguroPago`◦ `seguroSinistros`◦ |
| social.js | 14 | 13 | `casaHerdada` |
| sombra.js | 1 | 1 | nenhum |
| spots.js | 2 | 2 | nenhum |
| subgrupos.js | 3 | 3 | nenhum |
| sublotes.js | 8 | 3 | `subComum` `subFim_` `subForo` `subPreco` `subVenda` |
| sustento.js | 3 | 3 | nenhum |
| technic.js | 1 | 0 | `igniteAccel` |
| terraestado.js | 1 | 0 | `terraEstado` |
| torre.js | 3 | 0 | `torreAviso` `torreFalhou` `torreLenha` |
| tributo.js | 5 | 2 | `aliancaDesfeita` `aliancaFirmada` `tributoPago`◦ |
| urbano.js | 15 | 4 | `consBreach`◦ `consDep`◦ `consFechada`◦ `consFee` `consLost`◦ `consReturn`◦ `consRevezamento`◦ `consSale` `dutyMin`◦ `dutyTurnos`◦ `dutyVago`◦ |
| urso.js | 3 | 1 | `ursoBarrado` `ursoComidaDestruida` |
| ursofome.js | 3 | 0 | `ursoComeu` `ursoFuria` `ursoSaque` |
| vias.js | 1 | 1 | nenhum |
| vigia.js | 5 | 3 | `vigiaEspantou` `vigiaFalhou` |
| works.js | 3 | 0 | `lotMin` `obraMolhada` `siloN` |

## 8. Chaves de configuração (`cfg.*`): 339

`aceiro` (aceiro) · `acolhimento` (life, migrante) · `adico` (conduct) · `adicoExcuse` (conduct) · `adminFee` (conselhos) · `agua` (agua, lands) · `altruism` (health, social) · `aluguel` (aluguel) · `ambienteObra` (works) · `apiario` (apiario, flores) · `arsonNash` (regras) · `arsonTrial` (incendio) · `avos` (avos) · `avosBens` (avos) · `barcoCarga` (barcocoletivo) · `barcoComum` (barcocoletivo) · `barcoVela` (barcocoletivo, economy) · `base` (base) · `batchProcessing` (technic) · `bearHunger` (ursofome) · `bigman` (bigman) · `bloodLock` (social) · `boycottMate` (social) · `bridges` (world) · `bridgeWear` (oficios) · `burnInjury` (economy, fogo-guerra) · `buscaParceiro` (casamento) · `busyBargain` (oportunidade, reparacao) · `caes` (caes) · `cais` (works) · `campanha` (campanha) · `careWage` (cuidado) · `caribu` (caribu) · `carryRisk` (economy) · `carta` (estado) · `casaClima` (works) · `casamentoHeranca` (casamento) · `causal` (causal) · `causalPactos` (social) · `cavalos` (cavalaria) · `cavalosCria` (economy) · `cera` (cera) · `chiefly` (chiefly) · `clausulaUnica` (conduct) · `clayIdea` (technic) · `climate` (climate, editor) · `collective` (economy, editor) · `commons` (regras) · `compensacao` (compensacao) · `compose` (social) · `composeBoost` (regras) · `conformity` (cuisine, life) · `conselhoSeca` (conselhos) · `consigItinerante` (consignacao) · `consignacao` (consignacao) · `contribution` (editor) · `controleReprodutivo` (reproducao) · `cookKeep` (economy) · `cookMeal` (economy) · `cookNight` (economy) · `cookPlan` (economy) · `coordCusto` (coordenacao) · `coSleep` (social) · `coSleepTie` (social) · `councilBounded` (conselhos) · `councilRecords` (conselhos) · `councils` (conselhos) · `court` (economy) · `courtSeek` (economy) · `courtTrack` (economy) · `cozerIdea` (technic) · `credito` (estado) · `creds` (creds) · `cuisine` (cuisine) · `dbgDebt` (regras) · `dbgInstall` (technic) · `debtbond` (regras) · `descoberta` (descoberta, saber) · `destilar` (destilar, technic) · `diplomacia` (diplomacia) · `disease` (editor, health) · `dissuasao` (dissuasao) · `disutility` (social) · `diversity` (economy, life) · `dividaVoto` (dividavoto) · `docile` (editor, nature) · `domarCorda` (domar) · `domarIsca` (domar) · `drift` (life, works) · `dutyPost` (urbano) · `ecology` (agro, economy) · `elite` (coesaoelite, elite) · `entesMandato` (entes) · `entressafra` (entressafra) · `epistemology` (knowledge, life) · `escala` (escala) · `escritaFacil` (registro) · `escritura` (escritura) · `espec` (espec, especefeitos) · `especEfeitos` (especefeitos) · `estado` (estado) · `evolve` (analysis, editor) · `exercito` (campanha, exercito) · `exodus` (regras) · `explore` (social) · `exploreDrive` (economy) · `famineRaid` (economy) · `fastStrike` (ataque-rapido) · `feastFundCredit` (polity) · `fecundity` (life) · `fedSaida` (federacao) · `fedTokens` (conselhos) · `fenceFund` (fundogrupo, lands) · `ferraria` (ferraria) · `fertility` (editor, nature) · `fireLevels` (fogo) · `firePacts` (fogo-guerra, social) · `fireSanctions` (fogueiras) · `fireSkill` (technic) · `fireSpread` (climate, fogo-guerra) · `fireTactics` (economy, exercito) · `flechaFogo` (flechasfogo) · `floresMel` (flores) · `floresSazonal` (flores) · `fogSpark` (fogueiras) · `fogueiras` (cuisine, fogueiras) · `fords` (world) · `frameworks` (regras) · `fumaca` (fumaca, social) · `fundoDesgaste` (fundogrupo) · `fundOff` (fundogrupo, lands) · `fundoFila` (fundogrupo) · `fundoGrupo` (fundogrupo) · `fundRules` (editor, social) · `funds` (editor, world) · `geada` (geada) · `gossip` (editor, polity) · `granaryAdvantage` (economy, lands) · `groupLandGuard` (protecao) · `groups` (analysis, editor) · `growth` (editor, technic) · `guardaBem` (estratos) · `habitLoop` (regras) · `habito` (habito) · `habitoSancao` (habito) · `hearthRepel` (fogueiras) · `heresia` (relig) · `hibernation` (urso) · `hiddenFlaw` (estratos) · `hunting` (economy) · `ideologicalFactions` (faccoes) · `ideology` (faccoes, ideology-tree) · `ideologyLanguageGate` (language-ideology) · `idleW` (ferraria) · `imitation` (regras) · `imprint` (editor, regras) · `innovation` (agro, caes) · `institutions` (editor, polity) · `kilnIdea` (technic) · `kilnPull` (technic) · `knowledgeZero` (descoberta, knowledge) · `knowShare` (social) · `lactMin` (life) · `lands` (agua, fundogrupo) · `langAdicoGate` (conduct, knowledge) · `langDrift` (editor, lang) · `langStartLevel` (lang) · `languages` (editor, lang) · `lavouraRisco` (agro, lavoura) · `learning` (economy, editor) · `leverage` (regras) · `licenca` (estado) · `liquidez` (estratos) · `loadEnergy` (economy) · `loadSlow` (economy) · `lodging` (urbano) · `lotacao` (works) · `mapSize` (editor, world) · `marca` (marca, social) · `marcador` (marcador) · `margemAgua` (works) · `mediacao` (mediacao) · `memoryDecay` (social) · `mendTestFirst` (oficios) · `meta` (regras) · `migrante` (migrante) · `migranteTruce` (migrante) · `minoria` (social) · `modoGuerra` (mobilizacao) · `moeda` (moeda) · `moerFarinha` (technic) · `mofo` (mofo) · `moinhoPosse` (moinho) · `moinhoTempo` (moinhotempo) · `monitor` (estratos) · `moralTree` (moral) · `mortality` (life) · `mutirao` (agro) · `myrdal` (myrdal) · `nightDanger` (life, oficios) · `noBoosts` (regras) · `objetivosEV` (ideology) · `obrasFuncao` (works) · `ocean` (world) · `oceanScale` (world) · `onto` (relig) · `opportunityCost` (conduct, oportunidade) · `opportunityTempo` (oportunidade) · `ornSimbolo` (works) · `pactoContexto` (social) · `parochial` (social) · `patrolVote` (patrulha) · `pavor` (pavor) · `peaceOpportunity` (social) · `pisoteio` (domar) · `planAggregate` (conselhos) · `planLag` (conselhos) · `planning` (planejamento) · `pluvio` (pluviometro) · `population` (analysis, app) · `portao` (urso, works) · `portChoke` (polity) · `ports` (polity) · `posseCaverna` (posse) · `postos` (postos) · `pote` (pote) · `poupanca` (poupanca) · `poupancaW` (poupanca) · `preservationChain` (technic) · `pressure` (conduct, editor) · `prestige` (regras) · `priceCtl` (estado) · `primeiroGolpe` (economy) · `prodG` (agro, economy) · `prodK` (economy) · `prodS` (economy, technic) · `productionPlans` (estratos) · `profiles` (editor, genome) · `protection` (editor) · `proteinNeed` (economy) · `punishment` (conduct, editor) · `pyramid` (economy, editor) · `pyramidKids` (economy) · `quotaFission` (regras, reproducao) · `racaoCurada` (racao) · `raidOpp` (economy, editor) · `ration` (regras) · `rawLore` (cuisine) · `reactiveCombat` (combate, economy) · `reciprocity` (editor) · `redeCuidado` (redecuidado) · `regEntes` (entes) · `registro` (conduct, escritura) · `regWergeld` (registro) · `reify` (conselhos, registro) · `reifyEstratos` (estratos) · `reifyGate` (conselhos, registro) · `reifyReform` (reify, relig) · `reinvestMin` (estratos, regras) · `reinvestSync` (estratos, regras) · `religTree` (relig) · `reparacao` (reparacao) · `reparacaoEncontro` (reparacao) · `reparacaoParcela` (reparacao) · `reproSemPortao` (reproducao, social) · `reserva` (reserva) · `resina` (resina) · `rho` (analysis, economy) · `ripeDecay` (agro) · `roadLadder` (vias) · `roca` (agro) · `rocaK` (agro) · `rocaSac` (agro) · `routineStats` (reify) · `sacra` (sacra-circulacao, sacra) · `sacraCirculacao` (sacra-circulacao, sacra) · `sampleW` (technic) · `sancoes` (polity) · `scarcityF` (editor, nature) · `scarcityS` (editor, nature) · `scarcityW` (editor, world) · `scout` (scout) · `seda` (seda, social) · `seed` (analysis, app) · `seguro` (seguro) · `sequelas` (life, pcd) · `shame` (regras) · `sides` (sides) · `silo` (works) · `smithyFunding` (ferraria) · `sombra` (sombra) · `spawns` (editor, oficios) · `specialization` (economy) · `spoilage` (fundogrupo, lands) · `spots` (spots) · `subgrupos` (subgrupos) · `sublotes` (sublotes) · `sustento` (sustento) · `tax` (regras) · `taxaMoagem` (moinho, works) · `tcost` (regras) · `techManuals` (knowledge, registro) · `terms` (analysis, editor) · `terraEstado` (terraestado) · `thermalStress` (climate, health) · `thresholds` (regras) · `thrive` (regras) · `tinkerDeviceFix` (technic) · `tokenDecay` (conselhos) · `tokenTax` (conselhos) · `toll` (estado) · `torre` (torre) · `tradeFriendship` (social) · `trail` (editor, polity) · `tratado` (estado) · `trialBoost` (regras) · `trials` (regras) · `tributo` (diplomacia, tributo) · `truceBloodLock` (polity, social) · `urbanReal` (urbano) · `utility` (social) · `varal` (technic) · `vasoIdea` (technic) · `velhice` (social, velhice) · `vigiaBens` (vigia) · `vigiaMutua` (social) · `votoSeparado` (social) · `wallBlock` (colisao) · `war` (conduct, editor) · `warFear` (economy) · `warFireReform` (conduct, economy) · `warVote` (polity) · `watchR` (estratos) · `waterLandBridge` (agua, lands) · `wellPact` (agua) · `wellRules` (agua) · `wellUsers` (agua) · `wergeldFogo` (piro) · `wild` (editor, nature)

## 9. Módulos

| módulo | linhas | o que faz |
|---|---:|---|
| aceiro.js | 53 | Aceiro (SPEC §26.1, Issue #72): faixa de terra limpa entre o incêndio e o abrigo. Quem vê fogo vivo a menos de 260 px do próprio abrigo, estando a <420 px dele, pode abrir um aceiro: três cé |
| agro.js | 315 | Agricultura. Cada lote tem fertilidade mineral escondida (Nature), nitrogênio, matéria orgânica e uma carga de pragas por cultura. Seis culturas vêm de plantas silvestres: grãos, feijão, raí |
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
| conduct.js | 690 | Conduta: uma gramática geral de obrigações e proibições sobre qualquer ação. Uma cláusula de conduta é {verb, act, tgt, cond, window}: verb 'do' (deve fazer) ou 'not' (não deve fazer) act qu |
| conselhos.js | 664 | Conselhos: como os membros de um fundo comum coordenam produção e retirada. Nada é imposto. A cada poucos minutos os membros de um fundo podem fazer assembleia e cada um vota no regime que l |
| consignacao.js | 143 | Consignação no posto de troca (SPEC §25.3 e §18.3, Issue #126). Um produtor com sobra de um bem (acima da reserva de Regras.reserve e de 4) perto de um mercado (s.pol.markets, que nascem das |
| coordenacao.js | 33 | Custo de escala (Carson, #177): perda informacional e de coordenação crescente em fundos grandes. Um fundo comum em que depositaram mais de 8 pessoas vivas (a.ledger[f.id].sum>0) perde, por  |
| creds.js | 77 | CREDs públicos: generosidade, monumento, pobreza ascética e martírio. |
| cuidado.js | 45 | Salário por cuidado (Care-Indexed Wage, SPEC §21.3 item 2, Issue #99). Ponto de partida, em estratos.js (#223.2): peça que pede cuidado (ferramenta, roupa) entregue por quem trabalha por sal |
| cuisine.js | 409 | Culinária aberta. Um prato é qualquer combinação de um a quatro ingredientes com um modo de preparo (cru, assado no fogo, cozido na panela, no forno da fornalha, fermentado ou decantado no d |
| descoberta.js | 113 | Descoberta situada e indicadores de difusão das técnicas. |
| destilar.js | 32 | Destilar (SPEC Sobrevivência S11, Issue #322). A operação 'destilar' mora na técnica (technic.js): bebida fermentada + vaso aguentando o fogo -> aguardente (achada por experimento, como as d |
| diplomacia.js | 48 | O que vem depois do tributo e da aliança entre Estados (SPEC Pactos inter-Estados, #182). Quem decide tributo e aliança é só tributo.js (s.est.tributos, s.est.aliancas). Este módulo lê esses |
| dissuasao.js | 53 | Agressão endógena: medo da reação no começo, lei depois (RE-11, Issue #385; docs/planos/SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md). Duas linhas em Social.raidCost (social.js) chamam este módulo; r |
| dividavoto.js | 21 | Sombra da dívida social no voto (SPEC §20.2 big-man; Issue #101, parte do voto). Quem deve favores (a.debtTo: banquete, comida recebida) ao líder do grupo e ia votar contra ele às vezes muda |
| domar.js | 109 | Domar em três estágios: isca, corda e pasto (SPEC Reforma Estrutural, Eixo 5.4 / RE-8, #380; substitui o caminho do #162). ISCA (kind 'isca'): deixar comida (.5 de fruta ou grão, lançada em  |
| economy.js | 1918 | Economia em tempo contínuo. Economy.advance(s) avança um subpasso fixo de 0,5 s simulado; 120 subpassos formam um minuto. Cada agente decide sozinho quando termina o que estava fazendo. A al |
| editor.js | 508 |  |
| elite.js | 24 | Interesse material da elite na coesão (SPEC §19.5, Issue #110). Quem é porta-voz de um grupo ganha com ele na proporção de quantos o seguem (deferência medida, a.defer): quanto maior o séqui |
| entes.js | 125 | Lados de pacto que são entes reificados (SPEC §10, parte genérica; Issue #146). Um pacto pode trazer p.ea / p.eb = {kind, id, signerId, authMode, mandateRef} no lugar de (ou junto com) p.a/p |
| entressafra.js | 80 | Entressafra: crédito de comida a quem espera a colheita (SPEC §22.2, Issue #95). Quem plantou e ainda não colheu (lavoura própria com crescimento <1) e está com pouca comida (<2) pede adiant |
| escala.js | 19 | Custo de escala (Carson; Issue #177). Quanto maior o número de súditos, mais informação o centro perde: o que o Estado consegue de fato cobrar encolhe. Capacidade = 15 + 3 por agente de coer |
| escritura.js | 60 | O que a tabuleta muda no pacto (SPEC §11.2, itens 1 e 3; Issue #142). A casa e o registro são de registro.js. COMBINAR PERTO DE UMA CASA DE TABULETAS: quem mora ao alcance de uma casa com ad |
| espec.js | 57 | Especialização emergente de grupos (SPEC grupos, Issue #181, etapa de leitura). Cada grupo ganha g.basis, cinco frações lidas do que os membros fazem, sem escolher o tipo de grupo: kin (fraç |
| especefeitos.js | 31 | Efeitos da especialização emergente (Issue #181). Espec (espec.js) só rotula o grupo pelo que os membros já fazem; aqui cada rótulo reforça de leve isso mesmo, a cada 10 min: guilda — um mem |
| estado.js | 565 | Estados: centros de poder que emergem de origens diferentes e se mantêm (ou caem) por serviço e legitimidade. Nada nasce pronto. A cada poucos minutos o módulo olha o que já aconteceu e, se  |
| estratos.js | 541 | Evidência individual de circulação. Uma notícia conserva a identidade e a data do negócio original, inclusive quando chega por várias pessoas. |
| exercito.js | 163 | Exércitos: quando um grupo está em guerra, parte dos seus combatentes se alista, reúne-se, marcha unida contra o outro grupo e se dispersa quando a guerra acaba, a moral cai ou o pouco que s |
| faccoes.js | 123 | SPEC §34.5: representação de doutrinas, acomodação e reação à repressão. |
| federacao.js | 49 | Saída livre das federações de fundos (SPEC §10.2, "direito de saída"; Issue #182, parte das federações). Antes um fundo federado só se separava se mudasse de regime. Agora, a cada 6 min, os  |
| ferraria.js | 238 | Oficina do ferreiro: um edifício fixo no mapa, não um aparelho da caverna. Quem tem minério, conhece a fundição ou quer peças de metal a constrói (madeira, pedra e argila) perto da caverna o |
| flechasfogo.js | 23 | Flechas incendiárias contra obra de defesa (SPEC §26.3, #64). Quem ataca (saque) uma caverna ou fundo defendido por muro/portão/armadilhas (s.wallAt>0), tem arco (toolTier bow>0) e leva resi |
| flores.js | 41 | Floração sazonal e sinergia com o apiário (SPEC §15.1/§11.4, #130, parcial). Não há recurso "flor" separado: florescem os depósitos vivos de plantas que dão flor (ervas z, pimenteiras/aromát |
| fogo-guerra.js | 346 | Issue #455: alvos, acordos e focos de incêndio durante conflitos. |
| fogo.js | 47 | Níveis de fogo e barreiras (aceiros) (SPEC §26, Issue #63). O fogo de árvores já existia (life.js: ignite/fires, com secura por região em s.dryAt). Aqui: 1. Nível 0–4 de cada foco (0 = apaga |
| fogueiras.js | 320 | Fogueiras: objetos próprios, construídos em qualquer lugar, que precisam ser alimentados para continuar acesas. Um fundo comum NÃO é definido por fogueira (é depósito); uma fogueira pode ou  |
| fumaca.js | 38 | Fumaça em abrigo e fuga em pânico (SPEC §26.1, #69, parte civil). Fogo de mata (s.fires com burning>0) a menos de 90 px de uma caverna ou acampamento com gente dentro (a menos de 45 px) ench |
| fundogrupo.js | 131 | O fundo comum nasce do grupo (Reforma 1, R1-3, Issue #508). Antes, um fundo só surgia em terra já reivindicada, aberta a todos e 60% cercada: em 30 min nenhum nascia. Agora: 1. PRIMEIRO DEPÓ |
| geada.js | 40 | Geada severa (SPEC Sobrevivência S14, Issue #325). Em inverno rigoroso (evento de geada na região, ou inverno com temperatura abaixo de .3), quem não tem proteção contra o frio perde vida ao |
| genome.js | 426 | Genoma e programa de comportamento. Cada pessoa tem um genoma: um punhado de "hashes" em hexadecimal, um para cada tipo de informação. corpo apetite, esforço, vigor, libido, talento do corpo |
| guide.js | 120 |  |
| habito.js | 65 | Hábito cultural consolidado e reprovação do desvio (SPEC §13.2 sentido 2, #138, parcial). O hábito é derivado do que as pessoas FAZEM, sem lista prévia: a cada minuto cada adulto soma a tare |
| health.js | 286 | Saúde: doenças com causas diferentes e uma medicina que se aprende pela experiência. Causas: feridas que infeccionam, comida crua ou estragada, água parada e lugares cheios, mosquitos dos lu |
| ideology-tree.js | 51 | Árvore endógena de ideologias e cismas culturais (SPEC §34.2). |
| ideology.js | 102 | Objetivos emergentes de necessidades, valores, tecnologia e instituicoes observadas. |
| incendio.js | 43 | Julgamento de incêndio criminoso (SPEC §27.4–27.5, Issue #58). Antes, quem ateava fogo onde não devia só sofria rancor e má fama (Social.arson); nunca era julgado nem multado. Agora, logo de |
| knowledge.js | 129 | Conhecimento: observacao localizada, suportes contabeis e mapas. cfg.knowledgeZero=1 inicia sem receitas; cfg.epistemology=0 desliga a extensao. |
| laboratorio.js | 412 | Laboratório local. O mesmo núcleo serve ao navegador e ao Node. |
| lands.js | 447 | Terras: áreas reivindicadas de qualquer tamanho, por uma pessoa ou por um grupo. Uma terra é um círculo (centro, raio) que alguém marca a partir do que usa. Nada nela é "propriedade" por dec |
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
| oportunidade.js | 48 | RE-2 (#374): alternativas de subsistencia e consequencias observadas. |
| patrulha.js | 37 | Imposto contra patrulha privada (SPEC §23.3, Issue #92). Cada pessoa sem Estado guarda a própria caverna, fundo ou terra (tarefas 'guard' e 'duty') e sofre saques e agressões (a.victimized). |
| pavor.js | 61 | Pavor no escuro (SPEC Sobrevivência S12, Issue #323). QUEM SENTE: à noite, quem está fora do abrigo, sem tocha, longe de fogueira acesa (75 px) e sem ninguém a 70 px. A cada 10 passos o pavo |
| pcd.js | 55 | Sequelas permanentes de trauma grave. Ferida aguda e recuperação de HP continuam no motor; a sequela não desaparece com a cicatrização. |
| piro.js | 27 | Wergeld pirotécnico (SPEC §26.3, Issue #67): quem causa incêndio que atinge bem alheio (social.js: fireHarm) fica com uma dívida de indenização para a vítima, no mesmo livro das dívidas de s |
| planejamento.js | 235 | Planejamento: zonas indicativas, planejadores, estradas planejadas e monumentos. Nada aqui é posse nem obrigação: uma zona é só uma indicação ("aqui moradia, ali comércio") desenhada por alg |
| pluviometro.js | 75 | Pluviômetro: medir a chuva para antever a seca (SPEC §11.4, medição ambiental). Quem já passou por seca (memória a.dryMem, que sobe a cada minuto em região em seca e esquece devagar) constró |
| polity.js | 855 | Instituições que podem emergir, sem que nenhuma delas esteja escrita como regra pronta. Ostrom: quem flagra cobra multas graduadas e fica com elas; tolerância com quem passa fome; expulsão a |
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
| reparacao.js | 120 | Reparação por roubo, agressão e lavoura pisada, e escolha da resposta pelo valor esperado (RE-12B, Issue #390; docs/planos/SPEC_PLURALIDADE_ENDOGENA_OSTROM.md, vias 1 a 3 e seção 2). Hoje só |
| reproducao.js | 97 | Decisões reprodutivas limitadas pela reserva doméstica e pela exposição. Lotação pode motivar votação local de endogamia ou fissão. |
| reserva.js | 56 | Reserva agrícola mútua (SPEC §21.3, #98). Quem tem laço forte (≥.45) com outros dois ou mais forma, sem que ninguém mande, uma reserva comum de grão: na fartura (colheita boa, clima favoráve |
| resina.js | 19 | Resina de árvore e a operação calafetar (SPEC Sobrevivência S9, #320, parcial). Ao derrubar/cortar uma árvore de madeira (economy.js gather, r='w'), sai um pouco de resina (rs): .035 por uni |
| saber.js | 60 | Aba "Saber técnico" da análise (SPEC Sobrevivência S16, Issue #327). Só leitura: usa a contagem do S0 (Descoberta.summary) e não muda nada na simulação. Para cada técnica mostra: - quantos v |
| sacra-circulacao.js | 141 | SPEC §29: objetos fundacionais, perdas e acesso ao comércio registrado. |
| sacra.js | 53 | Sacra inalienáveis (SPEC §20.3, Issue #106; Gudeman). Poços, obras coletivas prontas (celeiro, praça, monumento) e casas de tabuletas são chaves de a.instBelief (Conduct.sacraKey): quem os t |
| scout.js | 54 | Tarefa de exploração (scout), ligada ao traço `strategy.explore` (PLANO_MUNDO Fase E, #171). Quem tem explore > .5 (ou curiosidade alta) pode sair de casa só para ver o que há além do que co |
| seda.js | 95 | Seda: casulos em árvores hospedeiras, fiação aprendida e bens de luxo. |
| seguro.js | 60 | Seguro de disputa pago antecipado (SPEC Arbitragem e defesa privada/mútua, #179, parte). Quem teme ser roubado (a.threat+a.danger > .4) e tem comida de sobra (>=3) contrata um SEGURADOR: adu |
| sides.js | 72 | Sides: descritor genérico de parte de um pacto (SPEC §10.1), retrocompatível com p.a/p.b/p.ga/p.gb. side = {kind:'agent'/'group'/'muni'/'state', id, signerId, authMode, mandateRef, binding}  |
| social.js | 2881 | Instituições. Nenhuma instituição é primitiva: só há uma gramática de cláusulas (dar, depositar, socorrer, proteger, abster-se, conceder uso, repassar parte do que se extrai, informar, boico |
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
| tributo.js | 100 | Tributo e aliança defensiva entre Estados (Issue #182, um passo; SPEC §10.2 state↔state). Nada é regime escolhido: cada governante pesa o que lhe convém. - A cada 3 minutos, para cada par de |
| urbano.js | 158 | Urbano: limite físico de aglomeração em espaço aberto (SPEC #193 Etapas 1–2). contagem (sempre, só leitura) por célula de 70 px: quantos estão fora de abrigo; s.urban = {cellMax, cellsOver,  |
| urso.js | 54 | Hibernação do urso e caverna bloqueada (SPEC §24.6, #81). No inverno (s.climate.season===3) cada urso vivo, selvagem e solto (sem pen), a <650 px de uma caverna desabitada (sem dono vivo ou  |
| ursofome.js | 61 | Fome de outono, sono econômico e fúria do urso (SPEC §24.6, Issue #80). Complementa urso.js (#81, Claude 2), que já faz a hibernação em caverna desabitada, a perda de 50% da comida solta e o |
| velhice.js | 33 | Senescência tardia: redução física gradual e reconhecimento de saber transmitido. O estoque de conhecimento técnico e linguístico permanece. |
| vias.js | 48 | Via pavimentada, o 5º degrau da malha viária (SPEC §25.4, Issue #74). A escada já existia em parte: terreno (0), trilha aberta pelo uso (1, world.js) e calçada de pedra (2, ação 'pave' de po |
| vigia.js | 128 | Vigilância de qualquer bem, com turnos que surgem do cansaço (RE-14A, Issue #398; SPEC_VIGILANCIA_FAUNA_CAPACIDADE.md, Eixo I, com SPEC_ADAPTACAO_REFORMA.md). Estende a tarefa 'guard' que já |
| works.js | 721 | Obras: o que se constrói além de abrigos e fundos. Domésticas (uma pessoa, junto ao abrigo): panela fixa, fornalha, decantador, poço, carroça com rodas, escavação. Coletivas (muitas mãos, ma |
| world.js | 643 |  |
