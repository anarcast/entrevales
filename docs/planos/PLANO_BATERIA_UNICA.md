# Bateria única: encerrar todas as tarefas de teste do Manus (22/12/2026)

**Executor:** Claude 4 (#543) · **Prioridade:** máxima · **Lista das partidas:** `ensaios/scripts/bateria-unica.cjs`

São **28 tarefas abertas** respondidas com **63 partidas**, uma vez só. Pedidas uma a uma, só a #330 e a #328 somariam 36 partidas de 240 min. Aqui, a mais longa tem 60 min.

## 1. Como se chega a tão poucas partidas

- **Uma partida responde várias tarefas.** No bloco F, cada partida desliga vários grupos de mecanismos ao mesmo tempo. Cada grupo fica ligado em 12 partidas e desligado em 12, e todo par de grupos aparece nas quatro combinações por igual.
- **Cada mundo é jogado duas vezes, com as chaves invertidas.** A diferença entre as duas cancela o efeito do mundo e o das interações entre dois grupos.
- **O que não surge sozinho vai para cena montada.** Repetir partida natural em que nada acontece daria zero de novo.
- **O que é leitura de código ou conta não usa partida.**

| bloco | partidas | duração | para quê |
|---|---:|---|---|
| V | 1 | 10 min | conferir as otimizações (#183) |
| C | 32 | 12 a 24 min | 11 cenas montadas |
| F | 24 | 60 min | ligado × desligado de 11 grupos, em 12 mundos (4 sementes × 3 graus de fartura) |
| K | 6 | 60 min | ninguém nasce sabendo (#328) |

Total: 2.318 min simulados. Estimativa: **1h30 a 2h de relógio com duas partidas por vez**, a confirmar com as primeiras.

**Limites que os relatórios devem dizer:**
- O bloco F começa numa aldeia montada (4 grupos com fundo, metade letrada). Ele mede o efeito dos mecanismos quando há oportunidade; **não** prova que fundo ou grupo surgem sozinhos. Isso é da Reforma 1 e da #523.
- Foi escolhido 60 min em vez de 120 ou 240 porque hoje a população encolhe muito depois de 80 min (#510): partida mais longa mediria um vale quase vazio.
- O efeito medido é o do grupo de chaves, não o de cada chave. Dentro do grupo, usar os contadores de cada mecanismo.
- 12 pares só enxergam efeito grande (perto de um desvio-padrão da diferença). Efeito menor que isso é "não detectado", nunca "não existe".

## 2. Ordem de trabalho

1. **Congelar a versão.** Anotar o commit do `main` e rodar tudo nele, num worktree só para isso. Não atualizar no meio, mesmo que entrem PRs.
2. **Escrever as 8 cenas que faltam** (seção 4) em `cenarios-mecanicas.cjs` e **a sonda** (seção 3) em `censo-mecanicas.cjs`.
3. **Conferir:** `node ensaios/scripts/bateria-unica.cjs conferir` tem de dizer "fatorial e chaves: certos" e "cenas a escrever: nenhuma".
4. **Ensaio:** rodar com 3 min simulados, noutra pasta: `node ensaios/scripts/bateria-unica.cjs rodar <pasta-ensaio> tudo 2 3`. Abrir os arquivos e ver se **todos** os campos da seção 3 existem. Campo faltando agora custa a bateria inteira depois.
5. **Rodar de verdade**, nesta ordem, para falhar cedo:
   `node ensaios/scripts/bateria-unica.cjs rodar <pasta> V,C` e, com as cenas aceitas, `node ensaios/scripts/bateria-unica.cjs rodar <pasta> F,K`.
6. **Analisar e encerrar** (seções 5 e 6).

Pasta dos dados: `C:\Users\Logus\SimuladorIAs\dados\bateria-unica\`. No máximo **duas filas**: em 22/12 havia menos de 1 GB de memória livre. Só subir para três com mais de 1,5 GB livres. O comando pula o que já está pronto, então pode ser interrompido e retomado; as falhas ficam em `falhas.log`. Antes de retomar, apagar da pasta os arquivos cortados ao meio (JSON que não abre).

## 3. O que gravar em cada partida

Um arquivo JSON por partida, com o que o censo já grava (funil, pactos, marcos, obras, contadores, `errMax`, `serie`) **mais** os campos abaixo, em `extra`. A sonda só lê: não usa `s.rng` nem altera o estado. Prova: a mesma partida de 10 min, com e sem sonda, termina com a mesma impressão digital (população, soma das posições, energia total, número de pactos).

**Cabeçalho:** `commit`, `id`, `bloco`, `issues`, `cfg`, semente, minutos pedidos e jogados, motivo do fim, segundos, hora de início.

**A cada 5 min, em `extra.serie`:**

| campo | conteúdo | tarefas |
|---|---|---|
| `tot`, `acc` | cópia dos contadores, para obter taxas por intervalo | todas |
| `vida` | população, adultos, energia média, nascimentos, mortes **por causa** e estação | #331, #406, #128 |
| `comida` | estoque, produção, estrago por causa (podridão, mofo, roedor), furtos | #330, #405, #96 |
| `tempo` | minutos por tipo de tarefa, separando moer, vigiar, plantar e guerra | #405, #406, #116 |
| `fundos[]` | estoque, usuários, `C.load`, `C.cap`, `C.tablets`, `C.skim`, regime, obras a até 200 px | #107, #184, #96, #56 |
| `bigman` | parcela do alimento distribuído que sai da pessoa que mais distribui, por grupo | #107, #57 |
| `obras[]` | tipo, dono (pessoa, grupo ou fundo), minuto de início e fim, inacabada ou não | #396, #330, #169, #50 |
| `plano` | zonas, usos dentro e fora do previsto, planejadores, estradas, monumentos | #169 |
| `regimes` | por grupo: modo de governo, Estado, federação; por fundo: regime e minuto da troca | #159, #128 |
| `crenca` | maior e média de `a.instBelief` por instituição; crédito vivo e honrado | #159 |
| `errancia` | distância por adulto por minuto e mudanças de abrigo, separadas por regime da pessoa | #128 |
| `relig` | tradições, entidades, templos, ritos, cismas, misturas, regras ecológicas de origem religiosa | #140 |
| `metas` | objetivos de cada grupo e Estado; pares contraditórios no mesmo dono (lista na seção 5) | #50, #51 |
| `tracos` | média, desvio e quartis de punidor e egoísmo; energia média de quem está em cada ponta | #51, #127 |
| `tecnicas` | por técnica: quem sabe, caminho (faísca, observar, ensino, manual), minuto da 1ª vez, minuto em que ninguém mais sabe | #328, #331, #396 |
| `moinhos[]` | fonte, posição, dono, paradas, taxa, unidades moídas; dor e areia por pessoa | #406 |

**No fim, em `extra.fim`:**

| campo | conteúdo | tarefas |
|---|---|---|
| `mercadoPainel`, `mercadoCirculacao` | índice do painel nos últimos 15 min e o índice acumulado com produção própria | #168, #56 |
| `idade` | por faixa (0–5, 6–14, 15–39, 40–59, 60+): produção, consumo, dado e recebido; custo direto por filho e tempo de cuidado | #262 |
| `insumos` | por operação técnica: vezes, bens gastos, bens feitos e minutos de trabalho; preço médio de troca por bem | #152 |

**Eventos, em `extra.eventos` (até 5.000 por partida; dizer se cortou):**

| evento | campos | tarefas |
|---|---|---|
| marca mudou de mão | marca, de, para, minuto, se foi usada para consumo próprio | #156 |
| guerra | início, fim, motivo, lados, mortos, desertores, fome em campanha, reparação devida e paga, plantio e colheita antes e durante | #116, #107, #502 |
| obra coletiva | participantes, começo, fim | #396, #96 |
| jubileu, motim, queda, sucessão | minuto, dívida perdoada, fundos do grupo 5 min antes e depois | #57, #51 |
| negociação de pacto | minutos gastos, aceito ou não, se havia registro escrito ou posto neutro perto | #57, #127 |
| furto e perda | bem, quantidade, se havia vigia, fogo ou guarda | #405 |

## 4. Cenas

Todas usam as funções de `BASE`; tudo que entra em estoque vai para `s.acc.produced`. As três que já existem (`vila`, `oficina`, `poder`) ficam como estão, salvo a mudança indicada. As outras são novas; as originais em que se baseiam continuam existindo.

| cena | montagem | braços | responde |
|---|---|---|---|
| `vila` (ajuste) | um dos três fundos recebe 1.600 de grão, com gente letrada; os outros, 20 | ligado | obra em até 15 min com 4 pessoas; grande obra com sobra alta × baixa; mutirão; celeiro |
| `oficina`, `poder` | como estão | ligado | #520; motim e queda; meta do Estado |
| `safra` | `roca` com lavoura já plantada, moinho pronto num dos lugares, predadores por perto e seca no minuto 4 | ligado; sem moinho; sem moinho, sem custo de moer e sem risco de lavoura | horas moendo, dor, destino do tempo; perda de safra |
| `escrita` | `letras` com 5 pactos ativos, uma casa de tabuletas e um fundo com gente acima da capacidade; no minuto 8 morre a única pessoa que sabe uma técnica já gravada | ligado; sem escrita | pactos gravados; técnica volta pelo manual; capacidade, reunião e sobrecarga |
| `mercador` | `troca` com dois mercados distantes, casa e guardião; no minuto 12 sai do vale quem mais intermediou | ligado | cadeias de marca antes e depois; depósito e venda em consignação |
| `fomeestado` | `fome` com um Estado já formado num dos grupos pobres e o outro pobre sem Estado | ligado | saque com × sem Estado; crença de quem viu × quem não viu o dano |
| `guerrafundo` | `guerra` já declarada; um lado com fundo cheio e Big-Man, o outro sem; em `rio` inverter o lado | trégua paga; trégua gratuita (`truceBloodLock` = 0) | duração, fim, mortes, deserção, resistência |
| `noite` | 10 de carne num abrigo sem fogo e outro igual com fogo e vigia; 12 pessoas numa caverna; urso perto | ligado | #371 e #372: ataque, furto e dispersão em até 10 min |
| `pesca` | uma lagoa isolada com 8 pescadores e covos | ligado | cardume, mínimo e fim |
| `porto` | dois grupos, um posto de troca neutro, *sacra* guardados, tabuletas com dívida alta e um Big-Man | ligado | fundos, dívida e fuga antes × depois do jubileu; tempo de negociar perto × longe do posto |

**Como ficou (22/12).** Base: `main` em `cde09b3`, já com fundo do grupo (#508), união sem portão (#510) e sanção sem regra (#514).
Nas cenas novas os grupos têm o **mesmo número de adultos**: a divisão por proximidade dava até 59 contra 9, o que anulava guerra e comércio. A montagem de cada cena foi conferida no minuto zero em `campo` e `terra`.
Na `safra` a roça só entra em lote cultivável; a primeira versão plantava em taiga, sem solo, e a colheita virava número inválido (6 partidas descartadas e refeitas).
Prova da sonda: `escrita`/`campo`, 10 min, com e sem sonda e sombra: mesma população, posições, energia e pactos.

Remover alguém do vale: usar a morte ou a migração do próprio motor, para a herança e a contabilidade fecharem. Se uma cena não montar a situação pedida, consertar a cena antes de seguir; não trocar por partida natural.

## 5. Como encerrar cada tarefa

**Regra geral.** Toda tarefa fecha com um destes quatro resultados, com número, arquivo e commit:
1. **Funciona:** aconteceu e o efeito foi medido.
2. **Funciona sem efeito detectado:** aconteceu, mas a diferença não passa do acaso. Dizer o menor efeito que daria para ver.
3. **Não funciona:** a cena entregou a oportunidade e não aconteceu, ou o critério falhou. Abrir **uma** Issue de conserto para o dono do módulo, com o motivo, e fechar a de teste.
4. **Não existe no código:** a medida pede algo que nunca foi feito. Idem.

Faltar dado por erro de registro **não** encerra: conserta-se a sonda e repete-se só a partida atingida. Nada de reprovar por contador zerado sem conferir se houve oportunidade.

### Sem partida nenhuma

| tarefa | o que fazer | encerra quando |
|---|---|---|
| #139 | Já olhado: há um só arquivo, cópia de 18/12 do `COLABORACAO.md`, ignorado pelo Git. Só 3 das 1.002 linhas não estão lá hoje. | resultado escrito; apagar depende do usuário |
| #56 | Ler `AUDITORIA_CIRCULACAO_167.md` e rodar `ensaio-circulacao-controlada.cjs`; somar painel × circulação, `C.skim` e `regNets` do bloco F | diferença explicada em cada canal |
| #152 | Script que lê `extra.fim.insumos`: monta A e L, raio espectral, `L(I−A)⁻¹` e preço observado | raio e correlação publicados, com os bens sem dado listados |
| #262 | Aba em `analysis.js` com as contas de `extra.fim.idade` (PR próprio) | aba no ar e soma de dado = soma de recebido |
| #522 | É vigia permanente, não bateria: passa para a #519 (Codex), com o bloco F como referência | comentário na #519 |

### Com as partidas

| tarefa | de onde sai | o que responder |
|---|---|---|
| #183 | V01 com sombra: a cada chamada, comparar o resultado guardado de `pactRel`, `dirMemo` e `deposits` com o cálculo direto. Se o direto não for só leitura, comparar a impressão digital de duas partidas de 10 min | nº de comparações e de diferenças (esperado: zero) |
| #520 | cenas C e as de `rio` já rodadas | lista do que continua "nunca" e mapa refeito com `inventario-mecanicas.cjs` |
| #502 | `pesca`, `safra`, `mercador`, `fomeestado`, `guerrafundo` | um sim ou não por item da lista |
| #406 | `safra` e fatores `custoMoer` e `moinho` | custo sozinho derruba a população? Horas e dor; destino do tempo. Animal e vento não existem ainda (#401): dizer e seguir |
| #405 | `noite`; fatores `vigia` e `lotacao` | tempo vigiado, furtos, comida; #371 e #372 passam ou não |
| #396 | `vila`, `escrita`; fatores `escrita` e `obras` | os cinco itens; obras diferentes por semente no F |
| #330 | fatores `conservar`, `moinho`, `vigia` | estrago por causa, lenha, saque, banquete com aguardente, duração das marchas |
| #331 | fatores `noiteFrio` e `escrita`; bloco K | mortes no inverno, pavor, fogueiras comuns, regras; técnicas perdidas |
| #328 | bloco K | tabela por técnica: minuto, caminho, quantos sabem, se perdeu. Foram 6 mundos e 60 min, não 12 e 240: dizer |
| #184 | `escrita`; fator `escrita` | capacidade com tabuletas, custo de reunião × folga, efeito da sobrecarga; erro ≤ 1e-12 |
| #169 | fator `planejamento` | zonas, adesão, estradas, planejadores, monumentos |
| #168 | bloco F: 3 graus de fartura × 4 sementes, já o desenho pedido | os dois índices lado a lado e a diferença média |
| #159 | fator `reificacao` | duração dos regimes, volta ao regime anterior, crédito |
| #156 | `mercador` e eventos de marca no F | cadeias A→B→C em até 12 min sem uso próprio; antes × depois da saída |
| #140 | bloco F | quantas tradições, entidades, misturas e cismas por mundo; os 12 são diferentes entre si? |
| #128 | bloco F, `poder`; fator `reificacao` e `planejamento` | errância por regime, comparando a pessoa com ela mesma antes × depois |
| #127 | `escrita`; fator `sancaoTrato`; traços | cuidado × coerção, memória × registro escrito, desigualdade de trato. Conferir também se os `.cjs` rodam da raiz |
| #116 | `guerrafundo` | trégua paga × gratuita; duração; plantio perdido; deserção por fome |
| #107 | `vila`, `guerrafundo`, `porto` | fração do tempo com fundo ≥ 0,2; índice Big-Man; quem tem fundo resiste mais? |
| #96 | `vila`; fatores `conservar`, `lotacao`, `obras` | estrago dentro × fora do celeiro; mais de 10 num abrigo; mutirões e tempo poupado |
| #57 | `porto` | estabilidade 10 min antes × depois; tempo de negociar perto × longe |
| #51 | `poder`; fator `sancaoTrato`; traços no F | punidor cresce ou some; ação conjunta; queda de líder; o que protege o patrimônio |
| #50 | `vila`; metas no F e no `poder` | nº de metas contraditórias; obra grande no fundo de 1.600 × no de 20 |

**Metas contraditórias (#50):** antes de rodar, listar no relatório os pares considerados, tirados dos tipos de objetivo que existem em `ideology.js`. Não escolher os pares depois de ver o resultado.

**Conta do bloco F.** Para cada medida e fator, usar as 12 diferenças "ligado − desligado" (uma por mundo). Publicar média, faixa de 95% por reamostragem e teste de troca de sinais. As medidas principais ficam escritas antes da rodada: população final, comida por pessoa, estrago, furtos, tempo livre, obras prontas, mortes no inverno e técnicas perdidas. Corrigir por Holm os 11 fatores em cada medida. O resto é descritivo.

**Partida inválida:** erro contábil acima de 1e-8 ou exceção. Consertar a causa antes; repetir também o espelho dela se o código mudou.

## 6. Entregas

1. PR com cenas, sonda e script de análise (`ensaios/scripts/bateria-unica-analise.cjs`).
2. PR com `docs/relatorios/AAAA-MM-DD-bateria-unica.md`: commit, tabela de validade das 63 partidas, um parágrafo por tarefa e tabela de efeitos. Os JSON ficam na pasta de dados, fora do Git.
3. PR da aba da #262.
4. Um comentário em cada uma das 28 tarefas, com o número que responde, e o fechamento. As de conserto que nascerem ligam-se à origem.
5. `MAPA_MECANICAS.md` refeito pelo script.

**Pronto quando:** nenhuma das 28 está aberta à espera de teste.
