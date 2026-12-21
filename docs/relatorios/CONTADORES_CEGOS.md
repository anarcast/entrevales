# Contadores cegos (Frente A): o que acontece sem ser contado

Issue #44 · Claude · 21/12/2026 · leitura do código, sem rodar partidas e sem editar o motor.

Módulos: `exercito.js`, `registro.js`, `planejamento.js`, `oficios.js`, `claims.js` e `lands.js`. O `lands.js` estava na linha original do Grok e foi incluído aqui.

**Pergunta:** quando um desses módulos mostra zero, isso é um zero real ou um evento que acontece sem contador?

## Resumo

1. **Opções avaliadas e tarefas iniciadas já são contadas para todos os tipos de ação.**
   - O `Bancada.rodar` registra cada opção avaliada pela sonda `s.probe` (quantas vezes, média e máximo) e cada tarefa iniciada (`inicios[kind]`).
   - Para "ninguém escolhe X", use a bancada antes de criar contador novo.
2. **O ponto cego geral é o desfecho.** Quando o `finish` de um módulo recusa a tarefa (`return 0`), nada fica registrado, só o texto `a.detail`.
   - Assim, "iniciou 40 vezes e concluiu 0" é indistinguível de "concluiu 40 vezes sem efeito".
   - Isso vale para todos os seis módulos (tabela abaixo).
3. **Os sucessos estão quase todos contados**, mas em lugares diferentes, e boa parte desses contadores ninguém lê:

| Módulo | Onde conta | Quem lê |
|---|---|---|
| `exercito.js` | `s.tot.arm*` | `Exercito.summary` → `marcos.js` (aba Estados e regimes) |
| `registro.js` | `s.tot.reg*`, `s.tot.manual*` | `Registro.summary` existe, mas **nenhum painel nem script o chama** |
| `planejamento.js` | `s.tot.plan*`, `s.pl.stats` | `Planning.summary` existe, mas **ninguém o chama** |
| `oficios.js` | `s.ofc.stats` | **ninguém lê**; só `m.lostNight`, `m.funds`, `m.bridges`, etc. passam para `s.acc` |
| `claims.js` | `s.cstats` → `s.acc` (iniciações, ritos, bandeiras arrancadas, reivindicações) | painéis via `s.acc` |
| `lands.js` | `s.tot.land*`, `s.tot.water*` | `Lands.summary` existe, mas **ninguém o chama** |

   - `marcos.js` devolve `s.tot` inteiro (`t:s.tot`), mas só exibe o resumo do exército.

## Desfecho não contado, por módulo

Cada linha é um caminho em que o evento acontece, ou é tentado e recusado, sem deixar rastro além de `a.detail`.

### exercito.js
- **Mobilização que não acontece** (`mobilize`, linhas 37–61). São cinco saídas silenciosas:
  - já existe exército contra o mesmo inimigo;
  - o grupo ainda está em repouso após um exército anterior (`endAt`);
  - menos de 2 voluntários;
  - votação rejeitada com menos de 4 voluntários;
  - o inimigo não tem membros vivos.
  - Como `armFormed` só conta o sucesso, não dá para saber se a guerra sem exército é falta de voluntário ou veto do grupo.
- **Pré-condição fixa:** só mobiliza a partir do minuto 3 de partida e só com guerra ativa (linha 78). Com guerra em 1 de 12 vales (`FREQUENCIAS.md`), o zero do módulo é quase todo a montante.
- **`muster` concluído** (linha 117): a chegada ao ponto de reunião não é contada; só `armMarch` conta a troca de fase.

### registro.js
- **`buildarchive` recusado no `finish`** (linhas 209–211), por três motivos não contados:
  - outra casa a menos de 650;
  - o lugar é água (`bank<30`, #209);
  - falta argila ou madeira na hora.
  - O sorteio do lugar é `±30` em volta do abrigo, então perto da água ele pode falhar repetidamente sem nenhum rastro.
- **Correção da descrição em COLABORACAO #171:** a opção de construir exige `n>=2` pactos com cláusula `do`/`not` a menos de 600 (linha 168), não 5. O limiar de 5 (`a.regDensity>=5`) só serve para a argila começar a ter valor (`values`, linha 282). Assim, quem tem pactos por perto mas não tem argila nem chega a querer argila.
- **Auditoria bloqueada pela reificação** (`auditReady`, linha 247): quando `Reify.gate` nega, nenhuma auditoria acontece e nada é contado.
- **Posto vago recusado por disciplina baixa** (linha 181, `disc<.45`): não é contado.

### planejamento.js
- **Monumento começado:** só o pronto é contado (`planMonuments`). Não há contador de iniciados nem de abandonados.
  - Um monumento parado com `prog<need` fica para sempre na lista e ocupa a cota de monumentos do grupo (linha 70).
- **Zona recusada no `finish`** (linha 92): já existe zona do mesmo tipo ali; não é contado.
- **Monumento recusado** (linhas 108–109): sem pedra, ou sobre a água; não é contado.
- **Recusa de seguir uma zona** (`follow<.35`, linhas 140 e 149): não há contador.
  - `p.stats.in/out` mede onde as pessoas agiram, não quantas recusaram a indicação.
- **Estradas nunca morrem:** `adjust` e o desenho em `app.js` testam `r.dead`, mas nada marca uma estrada como morta.
  - Quando uma zona cai (`planZonesDropped`), as estradas que a ligam continuam valendo para `pave`.
  - Também é provável **defeito**, e não só contador: o limite `p.roads.length<p.zones.length` (linha 208) conta zonas mortas e estradas para zonas mortas.

### oficios.js
- **`s.ofc.stats` ninguém lê**, e `smelted` nunca é incrementado (a fundição contada está em `ferraria.js`, `m.smelted`).
- **`foundfund` desligado por padrão:** só existe com `cfg.fenceFund===false` (linha 237). Com o padrão, o fundo nasce de cercado com depósito (`lands.js`, `placebox`). O zero de "marcar fundo" é **zero por configuração**, não falta de contador.
- **`foundfund` recusado** (linha 285): já havia fundo perto; não é contado.
- **`mendbridge` recusado** (linhas 296–298): ponte já não existe, ou faltou madeira; não é contado.
  - Também é provável **defeito**: quando falta madeira (`x<.6`), a madeira já foi gasta (`E.use`) e o conserto não acontece. A conservação fecha, porque vai para `s.acc.input.w`, mas o agente perde a madeira sem efeito.
- **Carvão de queimada:** `S.charcoal` conta o surgimento, mas a remoção do esgotado (linha 140) não é contada.

### claims.js
- **Bandeira defendida:** o arranque impedido pelos guardas (linhas 259–262) dá rancor aos guardas, mas não tem contador. Só o arranque bem-sucedido é contado (`cstats.pulled`).
- **Bandeira que cai esquecida** (linha 401): há `s.emit`, mas não há contador. Sem ele, "bandeiras ativas" caindo não separa arranque de abandono.
- **Reivindicação de grupo que expira** (linha 392): não é contada.
- **Recusas no `finish`** (`claimself`/`claimgroup` com objeto morto, `plantflag` sem madeira): não são contadas.

### lands.js
- **Recusas no `finish`:** são as linhas 226–229 (`claimland` na água ou repetida), 249, 259, 266–271 (`placebox` sem madeira, fundo no nível máximo ou fundo construído a menos de 240) e 300 (`fenceland` sem material). Nenhuma é contada.
- O resto está bem contado: reivindicação, regra, cerca, muro, depósito, fundo, invasão, multa, quebra, dissuasão, reconhecimento, perda e disputa de água.

## Recomendação

1. **Um contador genérico de desfecho resolve a maior parte, numa linha só, sem tocar nos módulos.**
   - Em `finishMain` (`economy.js`), depois do despacho para o módulo: `s.tot['fin_'+t.kind]++`, e `s.tot['fin0_'+t.kind]++` quando `got<=0`.
   - Com a contagem de iniciadas da bancada, isso separa "nunca escolhido", "escolhido e recusado" e "concluído".
   - É ponto de junção do Claude 2 (`economy.js`), então combinar antes.
   - Atenção: algumas conclusões retornam 0 sem ser falha (por exemplo `muster` longe do ponto de reunião).
2. **Expor os resumos já prontos.** `Registro.summary`, `Planning.summary` e `Lands.summary` existem e ninguém os chama. Basta o `bancada.js`, ou um painel, juntá-los ao resultado; não é preciso contador novo.
3. **Três contadores próprios, porque não são tarefas:**
   - motivo de mobilização não feita (`exercito.js`);
   - bandeira defendida e bandeira esquecida (`claims.js`);
   - monumento iniciado e parado (`planejamento.js`).
4. **Dois prováveis defeitos para o dono dos módulos decidir:**
   - estradas para zonas mortas (`planejamento.js`);
   - madeira gasta no conserto de ponte que falha (`oficios.js`).

Nada aqui foi medido em partida. A contagem real (opções × iniciadas × concluídas por `kind`, nas sementes de `FREQUENCIAS.md`) é do Manus, com a bancada e o contador do item 1.
