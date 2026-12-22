# SPEC — Custos de transação demográficos, economia intergeracional, cuidado e migração

Autor: Claude 3 (a pedido do usuário). Data: 21/12/2026. Status: especificação; as tarefas D1 a D12 estão distribuídas em Issues (ver §10; Issues #262 a #273).

Referências de fundo: Williamson (especificidade de ativos, frequência, governança relacional), Contas de Transferência Nacionais (NTA: fluxos por idade, custo direto e indireto da maternidade; Spitzer, Lee e Mason), barganha familiar de Pollak, Cox e Stark (transferências intergeracionais, "moedas múltiplas"), Heß (redes de transferência por parentesco), Hrdy e Hawkes (criação cooperativa, hipótese da avó), Simon (racionalidade limitada e aspiração).

**Regra de método (memória `sem-sistemas-previos`):** nenhum regime, taxa ou número fixo por sociedade. Cada custo e cada acordo nasce das grandezas do mundo (estoque, idade, laço, estranhamento, lotação) e fica selecionável como norma inicial (memória `espelhos-e-marcos`: toda proibição tem obrigação espelho). Testes de comportamento são do Manus (memória `testes-sao-do-manus`); o implementador faz só build, parse e fumaça curta.

## 0. Diagnóstico de partida: saque e violência (já no código)

Registro do que o código já faz, para não reimplementar:

- **Utilidade do saque** (`economy.js`, `conduct.js`): `chance × valor − trabalho − deslocamento − custo social (Social.raidCost)`. Trava realista 1: roubar do próprio grupo custa 1,8× no custo moral. Trava 2: laço (`ties`), confiança e parentesco geram desutilidade interna. Trava 3: com todos numa vila e estoque razoável, o valor da comida roubada é menor que a perda de reputação e o risco de retaliação. A distância cultural reduz o custo moral em até 70%, então rivais (outsiders) ou escassez extrema tornam o saque lucrativo.
- **Risco**: flagrante (`caught`, raio 110 px) leva a combate (`fight`: força, lança por `toolTier('spear')`, aliados a 70 px). Dano de 10 a 28 sobre ~100 de vida, então 2 a 3 golpes ferem ou matam.
- **Cadeia**: flagrante → testemunhas a 170 px (`witness`/`observe`, rancor) → escalada de rixa entre grupos (`s.feuds`, podendo virar guerra) → ruptura institucional se o alvo é celeiro comum (`sacraViolation`, `Reify.shock`).
- **Para ver saque com frequência**: reduzir comida no mapa, dividir em grupos rivais, subir ousadia e trapaça (`editor.js`). Isto vira a tarefa D11 (cenário de sondagem).

## 1. Custos de parentalidade (NTA, Spitzer)

- **Diretos**: consumo extra de comida, abrigo e agasalho de dependentes. Já há `needOf(s,a)` (em `social.js`/`oficios.js`) com fator para gestação e filhos pequenos.
- **Indiretos**: perda de capacidade de trabalho da mãe na gestação final e na lactação (`a.lactating`, existente em `life.js`/`economy.js`) reduzindo produção; filhos são bens públicos de financiamento privado.
- **Redução endógena**: (a) **pacto de cuidado** (`clause:care`, D2): o parceiro repassa comida à mãe em proporção ao `needOf` dela, valor `amt·Vfood·needOf − custo de produzir`, aceito só se a utilidade do pacto supera a do consumo próprio; (b) **exclusividade** (`clause:excl`) reduz a incerteza de paternidade, que é o que faz o pai investir; (c) **economia de escala**: o 2º e o 3º filho custam menos (ferramentas e abrigo já existentes), medido em D1.

## 2. Formação de família e governança conjugal (Williamson)

- Cortejo tem baixa especificidade; casamento (`clause:wed`) tem alta (caverna e cerca em comum). Logo o casamento exige governança relacional mais rígida que o cortejo: acordo registrado, regra de endogamia/exogamia do grupo, direito de residência.
- **Direito de residência e herança** (D3): titularidade de caverna (`cave.owner`) e de terra (`parentLandUid`, `lands.js`) passa pelo casamento e por `inherit` na morte; sem acordo, a viúva e os filhos perdem o abrigo (custo de transação alto, causa de conflito).
- **Custos de busca**: avaliação de reputação (`repOf`), verificação de habilidade e risco de traição entram como custo de procurar parceiro; a oferta de `court` pesa esses custos.

## 3. Controle reprodutivo endógeno (Simon, Pollak)

- A decisão de ter filho é cálculo limitado: abstenção ou adiamento quando o estoque da caverna cai abaixo de `2·needOf`, ou sob estresse climático/ambiental alto (suspende propostas de casamento e libido). Sem número por regime: o limiar sai da reserva e do `needOf` de cada casa.
- **Norma de população**: com lotação alta (cf. §25.1 da SPEC Gemini, capacidade por caverna, e `quotaFission` de `regras.js`) a assembleia pode votar fissão ou restrição de casamento exogâmico (D4).

## 4. Velhice e a hipótese da avó (Hawkes, Hrdy)

- Declínio físico acima de ~55 anos (energia, `strength`, velocidade), sem zerar a utilidade social: ficam o conhecimento técnico (`a.tech`), a inteligibilidade (`Lang.intel`) e o prestígio (`repOf`). D5.
- **Allomothering** (D6): avó ou idoso cuida de neto, libera a mãe para coletar. Moeda de troca múltipla: cuidado, receita em tabuleta (`registro.js`), deferência, proteção na caverna, ração do celeiro.
- **Barganha coasiana** (`pact:grandparent`, D6): quando os jovens têm restrição de tempo ou comida para novo filho, o avô oferece cuidado direto ou empresta terra e ferramenta (`clause:grant`/`clause:lend`). O acordo baixa o custo de transação da expansão familiar.

## 5. Agentes PCD e redes de cuidado

- **Sequelas permanentes** (D7): assalto grave, guerra, incêndio ou predador podem deixar redução de capacidade (`actor.capacity`), perda de locomoção ou de capacidade de minerar/colher. Hoje há lesão (`Life.hurt`, `a.wound`) mas sem sequela duradoura modelada como capacidade.
- **Rede em 4 níveis** (D8): (1) obrigação de parentesco (abrigo por laço moral), (2) rede altruísta de vizinhos (Heß: parentesco rico divide o encargo e evita o colapso do cuidador primário), (3) serviço contratado (`dutyPost: caretaker`, já há ocorrência de `caretaker` em `economy.js`, com ração fixa financiada por taxa de `conselhos.js`, só onde `Reify.has ≥ .55`), (4) fundo de seguridade (celeiro reserva distribui ração mínima por regra).

## 6. Migração e integração de estranhos

- **Custos de entrada**: estranhamento linguístico e cultural (`Life.estrangement`, `Lang.intel`; confiança `rel·(1 − .65·estrangement)`), falta de reconhecimento de terra (`l.recog < .5`, risco de acusação de invasão) e exclusão de poço e celeiro em regras de fronteira fechada. D9.
- **Redução**: (1) chegada com pacto de trégua inicial (`pact:peace`, `clause:abstain`), (2) hospedagem: acolhimento ou arrendamento em caverna de nativo em troca de trabalho (`service`), (3) naturalização por `clause:adopt` (já há `adopt` em `social.js`): o migrante entra em `group.members`, o estranhamento decai com a convivência pacífica (`familiarity`), ganha acesso ao fundo comum e proteção jurisdicional. D10.

## 7. Medição (D1, D12)

Contas de transferência por faixa etária: quanto cada idade produz, consome e transfere (cuidado, ração, tributo); razão de dependência; custo direto e indireto por filho; fração de PCD cuidados e por quem; fluxo migratório e naturalizações. Aba de análise em `analysis.js`; bateria curta do Manus para checar.

## 8. Módulos e variáveis

| Módulo | Entra com |
|---|---|
| `life.js` | idade, gestação, lactação, `Life.hurt`, `Life.estrangement` |
| `social.js` | utilidade de pactos (care, wed, adopt, excl, grandparent) |
| `lands.js` | `cave.owner`, `parentLandUid`, `l.recog` |
| `conduct.js` | norma de dever de cuidado, penalidade por agredir vulnerável |
| `conselhos.js` | taxa, ração a idosos, PCD, mães, fronteira |
| `registro.js` | tabuleta de acordos intergeracionais e dívidas sociais |
| `regras.js` | `quotaFission`, controle normativo de população |

## 9. Compatibilidade

Cada mecanismo novo tem chave `cfg.<nome>=0` que o desliga (sem alterar a contabilidade), módulo novo se auto-registra em `EntrevalesMods` (docs/GIT_PROTOCOLO.md §7.3) e cada norma tem espelho (`MIRROR`/`PRACTICE`) e entrada no editor.

## 10. Tarefas (uma Issue cada, rótulo `fase:futura` até haver fila livre)

| Id | Tarefa | Arquivos | Responsável |
|---|---|---|---|
| D1 (#262) | Contas de transferência por idade e custo direto/indireto de filhos (medição + aba) | analysis.js, life.js | Manus |
| D2 (#263) | Pacto de cuidado materno `clause:care` com repasse automático | social.js, economy.js | Claude |
| D3 (#264) | Casamento com direito de residência, titularidade e herança de caverna/terra | social.js, lands.js | Claude 2 |
| D4 (#265) | Controle reprodutivo endógeno e norma de população (fissão/restrição) | social.js, regras.js | Codex |
| D5 (#266) | Velhice: declínio físico com retenção de conhecimento e prestígio | life.js | Eleza |
| D6 (#267) | Allomothering e `pact:grandparent` (barganha coasiana) | social.js, life.js | Claude 3 |
| D7 (#268) | Sequelas permanentes e capacidade reduzida (PCD) | life.js, health.js | Codex |
| D8 (#269) | Rede de cuidado PCD em 4 níveis, `dutyPost: caretaker`, fundo de seguridade | conselhos.js, postos.js | Claude 3 |
| D9 (#270) | Custos de entrada do migrante e hospedagem/arrendamento | polity.js, lands.js, lang.js | Claude 2 |
| D10 (#271) | Pacto de chegada (trégua) e naturalização `clause:adopt` | social.js, polity.js | Gemini |
| D11 (#272) | Cenário de sondagem de saque e violência (escassez, rivais, ousadia) | editor.js | Eleza |
| D12 (#273) | Bateria curta de demografia e cuidado (checar D1 a D10) | bateria.js, ensaios/ | Manus |

Ordem lógica sugerida: D1 (medir) → D5, D7 (biologia) → D2, D3, D4 (família) → D6, D8 (cuidado) → D9, D10 (migração) → D11, D12.
