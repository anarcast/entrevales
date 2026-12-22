# Bateria conjunta: 14 flags novas, 95 partidas pareadas (Claude 2, 22/12/2026)

**Atende (parcialmente, só no que a medição comum cobre):** #305 (campanha conjunta), #405/#388/#387/#386 (RE-M5/M3/M2/M1: custo pareado e contadores), #168/#46/#56 (circulação), #143 (registro), #184, #183. Cada issue ainda precisa da sua leitura específica; este relatório entrega os números comuns e os logs.
**Logs brutos:** `docs/relatorios/logs-bateria-conjunta-2026-12-22/` (CSV por partida, mundos sorteados, LEIA.md).
**Commit testado:** `main` após o PR #492 (`bc19ff7`), build de 22/12. **Motor:** `Bateria.rodar` no navegador do app, 7 workers, `minutos:30`, `aCada:10`. Nenhuma partida terminou por outro motivo que não `fim`; 0 alertas contábeis; `errMax` máximo 3,4e-13.

## Desenho

Dez mundos sorteados na hora (população 28–64, fundos 1–8, mapa 1,4–2,6, escassez 0,05–0,7, multiplicadores 0,6–1,7, 0–4 grupos com cultura sorteada), cada um rodando a mesma semente em todas as variantes (pareado). Parâmetros em `mundos.json`.

**Campanha A (10 mundos × 7 = 70 partidas):** `base`, e uma variante por família de flags desligada:
- **E (eco):** sombra, lavouraRisco, poupancaW, moerEsforco, moerDor, moerAreia, moerFarinha, domarIsca, domarCorda, pisoteio, floresSazonal.
- **S (social):** sancoes, habitoSancao, migranteTruce, seguro, elite, base, chiefly, coordCusto, diplomacia, regEntes.
- **M (mar e fogo):** cais, barcoComum, barcoCarga, fumaca, flechaFogo.
- **O:** opportunityCost. **R:** reifyReform. **T:** todas desligadas.

**Campanha B (5 mundos × 5 = 25 partidas; parou nos 5 primeiros mundos porque o navegador do app ficou lento):** sombra sozinha, lavouraRisco sozinha, sancoes+habitoSancao, moer*, poupancaW+floresSazonal.

Estatística: diferença pareada média por mundo, erro-padrão entre mundos (n=10 ou n=5). Com 10 mundos e 30 min a potência é baixa, e o motor é caótico (qualquer flag que mude o consumo do gerador aleatório muda tudo depois), então um |z| alto sozinho não prova causa. Veja "Leitura".

## Resultado 1: o que não mudou nada (útil para o Z-stop)

Em 10/10 mundos a variante **M (mar e fogo)** deu partidas **idênticas à base**, em todos os 434 contadores: cais, barco comum, carga do barco, fumaça e flechas de fogo não foram acionados (ou, se acionados, não alteraram o estado) em 30 min. É o resultado esperado em 30 min (não há guerra, nem rio com barco, nem incêndio perto de casa na maior parte dos mundos). **Inconclusivo, não reprovação.** Para exercitar esses mecanismos precisa de `preparar` (cenário montado) ou de partida longa.

A variante **R (reifyReform)** foi idêntica à base em 6 dos 10 mundos e sem efeito significativo nos outros (|z|<1,2 em pop, energia, comida, fundos). Na campanha B, **moer\* (sM)** foi idêntica à base em 5/5 mundos (nenhum acionamento em 30 min) e **poupancaW+floresSazonal (sP)** idêntica em 3/5 (R99obe4 só difere em 0,07 no contador de mel; R55pq8v difere em energia 50,7 contra 54,5 e comida 55,6 contra 56,1, divergência de trajetória por mexer em mel de flores). Já **sombra sozinha (sS)**, **lavouraRisco sozinha (sL)** e **sancoes+habitoSancao (sN)** alteraram o resultado (ver abaixo).

## Resultado 2: efeitos medidos (campanha A, n=10 mundos, diferença = variante − base)

| Variante | pop | adultos | energia | comida | fundos |
| --- | ---: | ---: | ---: | ---: | ---: |
| E (sem eco) | +1,2 (z 0,9) | +0,5 | +0,5 | **+9,2 (z 2,15)** | −0,1 |
| S (sem social) | +0,4 | +0,6 | +0,1 | +3,8 (z 1,25) | 0 |
| M (sem mar/fogo) | 0 | 0 | 0 | 0 | 0 |
| O (sem opportunityCost) | 0 | −0,9 | −0,3 | −7,1 (z −1,94) | +0,2 |
| R (sem reifyReform) | −0,3 | −0,2 | −0,4 | −0,8 | +0,1 |
| T (tudo desligado) | 0 | −0,5 | **−2,6 (z −2,0)** | −3,4 | −0,1 |

Média da base: pop 64 (min 37, max 100), energia 71,9 (min 23,2 em R9vi1p2), comida 104, fundos 0,4. Nenhuma morte registrada em 30 min em nenhum mundo (`mortos` = 0).

Contadores com maior efeito (|z| ≥ 2,5 e |Δ| ≥ 1, só os que não são o próprio contador da flag):

- **O (opportunityCost=0)**, o único com efeito estrutural. Sem ele: registro de tabuletas `regN0` +687 (z 9,2; base 171), `regM0` +46 (z 6,2), `circConhN` +90 (z 5,6; base 25), `circEstrN` +49 (z 4,7; base 18), `memForgot` +8,2 (z 6,6; base 3,6), `busyEvents` +277 (z 6,5; base 99), `guardaFora` −2,8 (z −5,3; base 4,3), `spotShared` −660 (z 5,2; base 2776). Ou seja: **ligado, o custo de oportunidade reduz muito os eventos de baixo valor (registros, trocas de conhecimento pequenas) e libera tempo para guarda e informação compartilhada.** Mesmo sentido do esperado em #374 (RE-2). Contador `opportunitySmallN` só existe quando desligado (base 0, desligado +70).
- **E (eco):** `combatFlees` −52 (z −2,6; base 214), `combatReactions` −57 (z −2,55), `landGroup` +1,1 (z 2,5; base 1,6), `landSize3` +1,3 (z 2,5; base 2). Sem sombra/lavoura/moer/domar etc. há menos fugas de combate e mais terra de grupo. A campanha B (5 mundos) isola: **moer\*** e **poupança/flores** quase não mexem. **Sombra sozinha (sS)** mexe na comida final: Δ comida por mundo = 0 (R1731dk), +14,4 (Rb1juq4), −1,5 (R3nydyj), +4,9 (R99obe4), +19,8 (R55pq8v), média +7,5; **lavouraRisco sozinha (sL)**: +12,4, +31,1, 0, 0, 0 (média +8,7). Os dois têm sinal parecido ao de E (+9,2), mas a soma das médias (+16) passa de E: não é aditivo e n=5, sem como separar efeito de ruído de trajetória. Comida maior sem a flag significa que sombra (pesca) e lavouraRisco **custam** comida no horizonte de 30 min (preço esperado do mecanismo, não necessariamente defeito).
- **S (social):** `combatFlees` −43 (z −3,6), `combatReactions` −48 (z −3,1), `cavesClaimed` −1,7 (z −2,9; base 9,3). Desligar sanções/hábito/migrante/seguro/elite/base/chiefly/coordenação/diplomacia/regEntes reduz fugas e reivindicação de casas. Na campanha B, **sN (sancoes + habitoSancao)** repete a queda de `cavesClaimed` (R1731dk igual; Rb1juq4 12→9; R99obe4 6→5; R55pq8v 4→3; R3nydyj 22→21) e eleva a comida final nos 5/5 mundos (+23,1, +4,2, +10,5, +5,8, +2,5; média +9,2): sancionar desvios de hábito parece custar comida em 30 min e conter reivindicação de casas. Com n=5 e deltas de 1 em `cavesClaimed`, é direção, não confirmação.
- **T (tudo):** soma dos anteriores (`regN0` +641, z 8,7; `lavouraRisco` −387; `busyEvents` +271). Dominado por O.

## Resultado 3: o que dispara e o que não dispara em 30 min (contadores da base, 10 mundos)

| Mecanismo (contador) | mundos com ≥1 | média |
| --- | ---: | ---: |
| sombraDesconto (RE-3, pesca) | 10/10 | 579 |
| lavouraRisco (RE-4) | 10/10 | 387 |
| opportunityUsefulN (RE-2) | 10/10 | 43 |
| cargaEsforco (carga) | 10/10 | 0,2 |
| habitoDesvios / habitoObs / habitoLaco | 7 / 5 / 4 | 2,7 / 2,0 / 1,7 |
| melFlorN (mel de flores) | 3/10 | 1,7 |
| fumacaDose (fumaça) | 3/10 | 0,14 |
| seguroApolices / Sinistros / Pago | 3 / 1 / 1 | 1,0 / 0,1 / 0,05 |
| armTribute (diplomacia, tributo) | 2/10 | 0,09 |
| poupancaDecisoes | 1/10 | 0,2 |
| migrante, chiefly, base (redistribuidor), elite, flechasfogo, cais, barco comum/carga | **0/10** | 0 |

Nada deste último grupo apareceu em 30 min espontaneamente, em nenhum dos 10 mundos. **Contador zerado por falta de oportunidade é inconclusivo, não reprovação** (regra do #405). Precisam de `preparar`/partida longa.

Atividade social de fundo na base (média de 10 mundos, para as outras issues): `circIntraN` 24, `circConhN` 25, `circEstrN` 18, `circSemN` 7 (as trocas dentro do grupo dominam, como no #163); `regRegistered` 2,1 e `regTabletClay` 0,24 (poucas tabuletas em 30 min); `kills` 44, `combatFlees` 214, `cavesClaimed` 9,3, `wars` 3 em 1/10 mundos (R8s9se), `estados` 1 em 1/10 (Ramc9mo), `fundos` ≥1 em 2/10. População sobe nos primeiros 10 min (de `population` sorteada para ~1,4× no minuto 10, nascimentos iniciais) e depois recua levemente (R9vi1p2 de 91 a 62; energia final 23, mundo com `scarcityF` baixo mas `prodF` 0,8 e `nightDanger` 1,38).

## Leitura e limites (honesto)

1. **Pareamento não é isolamento causal.** Flags que mudam o consumo do gerador mudam tudo depois; os 70 pares trazem tanto efeito real quanto divergência caótica. Só a combinação "|z| alto + contador do mecanismo mudando de forma coerente + replicação em ≥2 flags" vale como evidência. Isso vale para **O** (efeito grande, coerente, 7 contadores no mesmo sentido). Não vale para S nem para E: |z| ~3 em contadores de combate que podem ser ruído de trajetória.
2. **30 min, 10 mundos**: potência baixa para efeitos de segunda ordem (energia, comida). Nenhuma conclusão sobre sobrevivência de longo prazo, demografia (#164/#273), regimes (#159/#128) ou religião (#140): eram 30 min.
3. **Campanha B incompleta** (5 de 10 mundos): a segunda campanha travou depois de 20 partidas (a quinta semente ficou parada mais de 6 min com o navegador do app lento) e usei os 25 resultados que existiam; as 5 sementes restantes não rodaram (lacuna, não zero).
4. **Não medi nada que a issue pede de uma bateria específica**: não há pareamento `RE-14A/B`, `#371/#372`, cavalos (#163), Render (#305), migração D1, sombra com lagoa isolada (RE-3). Estas precisam de cenário montado.
5. O JSON completo (todas as amostras e 434 contadores) ficou na memória da aba; o CSV por partida traz os 113 contadores mais frequentes, os demais ficam no JSON se o usuário o salvar (diálogo de download aberto).

## Decisões / próximos passos

- `cfg.opportunityCost` mostra o efeito mais claro; vale uma bateria isolada de 3 mundos × 60 min para confirmar `guardaFora`, `spotShared` e `memForgot` e dizer se o ganho de guarda é real (issue #374 / #401).
- Rodar `cais`, `barcoComum`, `fumaca`, `flechaFogo`, `chiefly`, `base`, `elite`, `migrante`, `diplomacia` com `preparar` (cenário montado): ainda **não foram observados em nenhuma partida natural**.
- `sombra`, `lavouraRisco` e `sancoes+habitoSancao` somam comida final de +7 a +9 por mundo quando desligadas; confirmar com os 5 mundos restantes da campanha B e com 60 min para saber se o custo se paga depois (sombra deve proteger cardume, lavouraRisco deve evitar perda de safra).
