# Bateria única: resultado das 28 tarefas de teste

Claude 4, 22/12/2026. Tarefa #543. Plano e medidas fixados antes: `docs/planos/PLANO_BATERIA_UNICA.md`.

## Em resumo

1. **O vale ficou de pé.** Nas 24 partidas naturais de 60 min a população termina entre 60 e 89 (média 72). O colapso visto antes não apareceu neste prazo, mas há um aviso: os nascimentos caem de 4 a 6 a cada 5 min no começo para cerca de 1 depois do minuto 30, e a energia média desce de 92 para 55.
2. **Nenhum dos 11 grupos de mecanismos mudou, com segurança, um dos nove resultados principais.** Eles funcionam (os contadores próprios se movem), mas em 60 min o efeito sobre população, comida, furtos e obras é menor do que 24 partidas conseguem separar do acaso.
3. **Das 665 mecânicas do mapa, 394 ocorrem sozinhas**, 28 só em cena montada, 58 são avaliadas e nunca escolhidas e 185 nunca aparecem.
4. **Não acontecem sozinhas:** moer grão, demarcar zona, escrever manual, terminar um muro. As causas estão nas tarefas de conserto (seção 5).
5. **O Estado que mais nasce é um falso alarme:** 53 dos 60 Estados de escribas caem em até 2 min porque nascem sem súditos (#597).

## 1. O que rodou

- 63 partidas: 1 de conferência (V01), 32 cenas montadas (C), 24 naturais em desenho fatorial (F) e 6 com conhecimento zero (K). Quatro sementes: `rio`, `campo`, `terra`, `a1`.
- Motor: `cde09b3`. Os commits gravados nas partidas são do ramo da bateria e só diferem em scripts de teste. Os PRs 586 a 593 entraram no `main` depois e **não** estão nestes números.
- Todas completaram o tempo pedido; erro contábil máximo de 1,3e-12.
- **Partidas refeitas**, e por quê:
  - `safra` (6): a cena plantava em lote impróprio e gerava número inválido. Refeita depois do conserto.
  - F e K (30): a sonda só reconhecia receitas, e dava como perdida toda técnica de obra ou aparelho; também faltava gravar a estação de cada morte. A partida é a mesma (impressão digital); só o registro mudou.
  - `guerrafundo` (6): passou de 15 para 30 min. A diferença entre as versões só age no acerto de paz, e nenhuma paz veio em 15 min.
  - `pesca` (2): para gravar o que sobrou do cardume.

## 2. Efeito dos 11 grupos de mecanismos

Cada linha traz a medida, a média geral, o menor efeito que o desenho enxergaria (80% das vezes) e o fator que chegou mais perto. `p` vem da troca de sinais exata nos 12 pares; `p corrigido` desconta que foram testados 11 fatores (Holm).

| medida | média | menor efeito visível | fator mais perto | efeito (faixa de 95%) | p | p corrigido |
|---|---:|---:|---|---|---:|---:|
| população final | 71,79 | 4,25 | moinho | −3,25 [−5,58; −0,92] | 0,03 | 0,333 |
| energia média (5 a 60 min) | 70,56 | 2,97 | noite fria | −2,2 [−3,84; −0,6] | 0,027 | 0,301 |
| comida guardada por pessoa | 1,94 | 0,1 | vigia | −0,07 [−0,13; −0,01] | 0,059 | 0,65 |
| comida estragada (% da produção) | 34,23 | 1,98 | conservar | −1,3 [−2,41; −0,05] | 0,071 | 0,779 |
| furtos e saques | 6,13 | 2,74 | custo de moer | 1,75 [0,08; 3,25] | 0,094 | 1 |
| tempo livre (% do tempo adulto) | 6,46 | 0,34 | custo de moer | 0,2 [−0,01; 0,41] | 0,115 | 1 |
| obras prontas | 2,5 | 1,09 | conservar | 0,83 [0,25; 1,5] | 0,047 | 0,516 |
| mortes no inverno | 2,58 | 1,71 | vigia | 1,5 [0,67; 2,42] | 0,01 | 0,107 |
| técnicas perdidas | 0,63 | 0,96 | reificação | 0,58 [0; 1,17] | 0,148 | 1 |

Nenhum `p` corrigido fica abaixo de 0,05. Três cuidados:

- **Moinho e população (−3,3 pessoas, p = 0,03) é quase certamente acaso.** Nas 24 partidas não houve moinho pronto nem moagem, então o fator não tinha como agir. Serve de lembrete do que o acaso produz aqui.
- **Vigia e mortes no inverno (+1,5, p = 0,01; corrigido 0,11)** vai no sentido contrário ao esperado e se apoia em poucas mortes (2,6 por partida, num só inverno). Fica como suspeita para partidas longas, não como achado.
- **Noite fria e energia (−2,2) é o candidato mais plausível**, porque o mecanismo agiu de fato: 367 minutos-pessoa de geada por partida contra 0. Precisa de mais sementes para ser afirmado.

O que cada grupo muda nos seus próprios contadores (média por partida, ligado × desligado):

| grupo | sinal de que age |
|---|---|
| planejamento | 3 monumentos × 0; 2,1 planejadores nomeados × 0; **0 zonas nos dois** |
| reificação | 4,8 reinvestidores × 20,6; Estados que caem 4,0 × 0,8 |
| custo de moer | não testado: ninguém moeu |
| moinho | não testado: nenhum moinho |
| vigia | 6,7 min de turno × 0; 8 guardas concluídas × 2,6 |
| lotação | tempo caçando 3,4% × 2,7%; multas recusadas 0,3 × 1,6 |
| conservar | 13 de resina × 0 |
| noite fria | geada, mofo, pavor e 35 surtos × 0; cercas 10,7 × 7,8 |
| escrita | pactos registrados 22,6 × 15,4; **0 manuais nos dois** |
| obras | pactos de grupo 52 × 23 |
| sanção e trato | efeitos de Myrdal e hábito × 0; combates 201 × 164 |

Entre 663 contadores por fator, cerca de 13 passariam de p ≤ 0,02 por acaso. Só noite fria (25), sanção (21) e obras (16) passam disso. A tabela acima descreve; não prova.

## 3. Resposta de cada tarefa

**Funciona** = agiu e fez o que a tarefa pedia. **Sem efeito detectado** = agiu, mas o resultado cabe no acaso. **Não funciona** = teve oportunidade e não agiu.

### Sem partida

- **#139, arquivo temporário do Manus.** Há um só: cópia de 18/12 do `COLABORACAO.md`, fora do Git. Das 1.000 linhas, 3 não estão no arquivo atual (duas de situação e uma de lista) e uma está cortada. Pode ser apagado sem perda; quem decide é o usuário.
- **#56, painel × circulação. Funciona.** O ensaio controlado passa com erro de 1,1e-14. Os dois índices não discordam: medem coisas diferentes (ver #168). Desvio médio nos fundos (`skim`): 1%. Compensação de dívidas: 25 redes e 14,2 unidades em 24 partidas.
- **#152, matriz de insumos. Funciona, com pouco dado.** Quatro operações técnicas e nove bens; raio espectral 0,0002, bem abaixo de 1. O trabalho total por unidade fica perto do direto (0,42 × 0,40), porque quase nada produzido entra em outra produção. A comparação com preço não se sustenta: são 46 trocas com preço, 33 delas de um bem que ninguém produz com insumo. Bens sem dado: todos os que dependem de forja, tecido e moagem.
- **#262, contas por idade. Funciona.** Aba nova no PR 594. Crianças de 6 a 14 anos trazem mais comida por minuto (0,66) do que adultos de 15 a 39 (0,34).
- **#522, censo a cada merge.** É vigia permanente e já existe como comando (PR 590). Passou para a #519.

### Desempenho e mapa

- **#183, atalhos de desempenho. Funciona.** 244 mil comparações entre o valor guardado e o cálculo direto (`pactRel`, `dirMemo`, `deposits`): 0 diferenças.
- **#520, cenários e mapa. Funciona.** Mapa refeito com 30 partidas naturais e 32 cenas. Seguem em "nunca" 185 itens: 48 normas, 24 bens, 21 operações, 20 ações, 17 obras, entre outros.

### Sobrevivência e técnica

- **#328, começar sem saber nada. Respondida.** Foram 6 mundos de 60 min, e não os 12 de 240 min pedidos. Ninguém entra em colapso: a população termina entre 60 e 71 pessoas. As ideias de obra surgem em todos; as técnicas de comida e couro, em parte deles. Surgiram 15 técnicas ao todo, de 9 a 13 por mundo, contra 28 em média quando se começa sabendo.

| técnica | mundos | 1ª vez (min) | sabem no fim | mundos em que se perdeu | como se aprendeu |
|---|---:|---:|---:|---:|---|
| portão | 6 | 6 | 7,5 | 0 | faísca |
| muro | 6 | 7 | 15 | 0 | faísca, observação |
| palhoça | 6 | 7 | 11,2 | 0 | faísca |
| templo | 6 | 15 | 33,3 | 0 | faísca, observação (a maior parte) |
| praça | 6 | 17 | 10,3 | 0 | faísca |
| poço | 6 | 18 | 7,2 | 0 | faísca |
| casa de comércio | 6 | 35 | 1,8 | 1 | faísca |
| ponte | 6 | 38 | 2,5 | 0 | faísca |
| armadilha (obra) | 5 | 22 | 2,8 | 0 | faísca |
| moquém | 5 | 27 | 3,6 | 0 | faísca, ensino |
| armadilha (aparelho) | 4 | 16 | 14,3 | 0 | ensino (a maior parte) |
| varal | 3 | 10 | 12,7 | 0 | ensino (a maior parte) |
| panela | 3 | 39 | 13,7 | 0 | faísca |
| curtir couro | 1 | 27 | 2 | 0 | faísca |
| taipa | 1 | 45 | 1 | 0 | faísca |

  O tempo e o número de quem sabe são médias dos mundos em que a técnica surgiu. Só o que se vê ou se ensina se espalha: poço, ponte e casa de comércio ficam com poucos, porque ninguém chega a construí-los.
- **#331, riscos do ambiente e perda técnica. Sem efeito detectado.** Os riscos agem (367 minutos-pessoa de geada, 35 surtos e 3 unidades de mofo por partida contra 0), mas quase não matam: 1 morte por frio em 30 partidas, e mortes no inverno de 2,2 com os riscos × 3,0 sem eles. Fogueira comum contra o frio: nunca apareceu. Técnicas perdidas: 0,6 por partida; com escrita 0,9 × 0,3 sem ela, dentro do acaso. A escrita não protege o saber porque ninguém grava manual (seção 5).
- **#330, obras e operações de sobrevivência. Sem efeito detectado.** Conservar ligado reduz o estrago de 34,9% para 33,6% da produção, dentro do acaso. Resina é feita (13 por partida); aguardente e banquete com ela, nunca. Só templo e panela ficam prontos.
- **#406, custos da moagem e moinho. Não funciona ainda.** Os custos não derrubam a população (72,3 × 71,3), mas porque ninguém mói. Na cena em que todos sabem moer, foram 2 moagens em 6 partidas, e os moinhos prontos moeram 0. Tração animal e vento não existem no código (#401). Conserto: #598.
- **#405, vigilância, fauna e lotação. Sem efeito detectado.** Com vigia, 1,07% do tempo adulto guardando × 0,93%; furtos 6,3 × 5,9 por partida. Só 5 de 488 furtos ocorreram com vigia presente. Lotação: na cena com 12 numa caverna, o maior abrigo não passou de 11, e nas partidas naturais de 10. A #371 e a #372 têm critério próprio e seguem com os donos.
- **#396, escrita, manuais e obra coletiva. Em parte.** Grupo conclui obra coletiva: 52 templos em 24 partidas, 24 min em média, acima dos 15 pedidos. Casa de tabuletas com pactos: sim (6 a 30 registros por cena). Técnica que volta pelo manual: sim, na cena (morre quem sabia moer, outro aprende pela tabuleta); sozinho, nunca, porque ninguém escreve manual. Obras diferentes por semente: não, são sempre templo, muro e panela (#397).
- **#502, cenas curtas que sobraram:**
  - Pesca (RE-3): **não funciona.** O cardume da lagoa explorada termina em 3% (`campo`) e 0% (`terra`), e não acima de 25%. A regra que protege o peixe só vale para a pesca com as mãos; a armadilha tira até o fim. Conserto: #600.
  - Lavoura (RE-4): não reduz a perda. Lotes perdidos: 60 e 63 com tudo ligado, 66 e 68 sem nada.
  - Consignação (RE-6): sim. 81 depósitos, 31 unidades vendidas, 8 de comissão.
  - Saque por fome (RE-9A): 9 e 6 furtos em 14 min, contra gente de fora do Estado (23 e 16 casos) e de dentro (9 e 7). Os casos não estão divididos pela população de cada lado, então não dizem quem corre mais risco.
  - Guerra (RE-9B): há 3 a 5 mortes por agressão em 30 min, mas a guerra da cena não chega ao fim (ver #116).
  - Testemunha (RE-10A): sim. 237 causas vistas; 12 confirmadas e 9 negadas depois, ou seja, quem viu muda de ideia nos dois sentidos.

### Fundos, registro e mercado

- **#184, tabuletas na capacidade. Funciona, sem efeito prático.** Fundo com tabuletas aguenta 13,5 × 11,4. Mas a carga média é 8% da capacidade, e nenhum fundo ficou sobrecarregado.
- **#168, os dois índices de mercado. Respondida.** Painel 0,91 e circulação 0,06, nas três farturas. O painel olha só o que troca de mãos e conta escambo como mercado. A circulação separa escambo como "troca" (58%) e reserva "mercado" para crédito, revenda e ensino pago. Contando também o que cada um produz e consome, o mercado é 2%. As 24 partidas são de autossubsistência; o rótulo do painel engana.
- **#156, cadeias de marcas. Funciona.** Em 24 partidas, 347 marcas e 120 passadas adiante ao menos uma vez; 68 dentro de 12 min; a cadeia mais longa tem 7 passagens. Uso próprio no meio do caminho não foi medido. Na cena `mercador`, 4 marcas e nenhuma passagem.
- **#107, fundos, Big-Man e resistência. Funciona em parte.** Fundo com reserva ≥ 0,2 em 54% do tempo (antes, 0 de 720). Quem mais distribui responde por 53% do que circula no grupo. Resistência na guerra: sem resposta, porque nenhuma guerra da cena acabou e o fundo que começa cheio (até 105) se esvazia em cerca de 15 min, igual ao do outro lado.
- **#57, objetos sagrados, porto e jubileu. Sem efeito detectado.** Negociar perto do posto custa o mesmo que longe (0,135 × 0,134); quem barateia é a casa de registro (0,11). Houve 1 jubileu em 2 cenas, pouco para falar em estabilidade.

### Grupos, regras e Estado

- **#159, instituições reais pela crença. Funciona.** Com ela, os fundos mudam menos de regime (14 × 34 trocas) e voltam menos atrás (2 × 9). Os Estados nascem e caem mais (51 × 13), quase todos de escribas (#597).
- **#169, planejamento urbano. Não funciona.** 25 planejadores nomeados e nenhuma zona, estrada ou adesão. Traçar zona teve valor positivo 5.493 vezes e perdeu sempre. Só os monumentos saem (3 por partida). Conserto junto da #507 e da #537.
- **#127, normas, cuidado e traços. Sem efeito detectado.** Sanção ligada × desligada: cooperação 0,67 × 0,68, punições 40 × 39. Os efeitos de Myrdal existem e são pequenos. Pactos perto de registro: 4,1% das propostas aceitas; longe, 5,0%. Os scripts `.cjs` rodam da raiz.
- **#51, punidores e egoístas. Sem efeito detectado.** O traço punidor sobe de 0,243 para 0,264 (em 15 de 24 partidas); o egoísmo cai de 0,498 para 0,484 (em 23 de 24). A energia de quem tem muito ou pouco de cada traço é igual. Derrubada de líder: 1 em 30 partidas.
- **#50, metas e grandes obras. Não atende ao critério.** Todas as partidas têm momentos com metas opostas no mesmo grupo (3 a 38 por partida). Isso é divergência entre pessoas, e não incoerência de uma pessoa; sugiro rever o critério "zero", que exigiria um grupo unânime. Obra grande por reserva: na cena com 1.400 no fundo, nada a mais foi concluído do que nos fundos quase vazios.
- **#96, estrago, lotação e mutirão. Em parte.** Estrago de 34% da produção. Celeiro: nunca construído, então não há ganho a medir. Mais de 10 num abrigo: 0 vezes nas partidas naturais. Mutirão: 119 dias em 24 partidas.
- **#140, troncos religiosos. Funciona.** 2 a 5 tradições por mundo, 1 a 5 cismas, 15 a 38 pessoas de crença mista e 3 a 7 troncos morais. A maior tradição reúne de 43% a 83% das pessoas, conforme o mundo. Entidades reconhecidas: só em 2 de 24. O caminho difere entre mundos; o perfil das crenças é parecido.
- **#128, errância por regime. Sem efeito detectado.** Anda-se o mesmo em qualquer regime (147 a 159 px por min) e do começo ao fim da partida (156 e 155). Mudança de casa: 0,03 por 100 min em fundo com plano × 0,33 em fundo livre, com poucos casos.
- **#116, guerra, trégua e deserção. Não funciona na cena; nas partidas naturais, em parte.** Na cena, 10 guerras em 6 partidas de 30 min e nenhuma acabou, com trégua paga ou gratuita; por isso a comparação entre as duas segue sem resposta. O saque acumulado sempre vence o voto pela paz (#605). Nas 30 partidas naturais, 5 guerras acabaram, em 10 a 16 min: 4 por trégua e 1 por rendição. Da reparação prometida, pagou-se 1,1 de 12,2 (#514). Deserção: 4 a 9 por partida na cena; fome matou 0 lá. Plantio e colheita não param durante a guerra.

## 4. O que estes números não dizem

- São 60 min. Processos lentos (população, religião, Estado) pedem partidas longas.
- São 4 sementes em 12 mundos. Efeito menor que a coluna "menor efeito visível" passa despercebido.
- Cena montada mostra que o mecanismo **pode** agir, não que ele aparece sozinho.
- A base é anterior aos PRs 586 a 593, que mexem em obras, regras e instituições.

## 5. Consertos

| achado | onde |
|---|---|
| Estado de escribas nasce sem súditos e cai | #597, Claude 2 |
| Moer não compensa; moinho sem uso | #598, Claude 1 |
| Zona, manual, censo, marco, poço, mina: valor positivo e nunca escolhidos | números na #507, Codex |
| Guerra que rende saque não acaba | #605, Claude 3 |
| Armadilha de peixe esgota a lagoa | #600, Claude 2 |
| Muro nunca termina; outras obras coletivas nunca começam | números na #513, Claude 1 |

## Como refazer

```
node ensaios/scripts/bateria-unica.cjs rodar <pasta> tudo 2
node ensaios/scripts/bateria-unica-analise.cjs <pasta> validade
node ensaios/scripts/bateria-unica-analise.cjs <pasta> efeitos
node ensaios/scripts/bateria-unica-analise.cjs <pasta> fatores
node ensaios/scripts/bateria-unica-analise.cjs <pasta> insumos
```
