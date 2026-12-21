# Laboratório de Entrevales

## Abrir e repetir

Abra Entrevales.html, espere o vale aparecer e pressione **F8**. O painel pausa a simulação. Use Enter para executar, ↑ e ↓ para recuperar linhas e Esc para fechar. Volte a rodar pelo botão de reprodução. No console JavaScript do navegador, use `Lab.panel()` ou `Lab.exec('listar npc 5')`.

No PowerShell da pasta, rode `node lab.cjs` e digite um comando por linha. Digite `sair` para encerrar. Para uma rodada rápida, use `node lab.cjs "rodar 5" "relatorio acoes"`. O terminal cria um vale separado. No navegador você modifica o vale aberto. **novo substitui a rodada em curso**. Use uma rodada de teste para edições estruturais.

Experimento reproduzível, uma linha de cada vez ou em um único lote. Objetos e listas usam JSON com aspas duplas.

```text
novo {"seed":"a1","population":16,"funds":4,"mapSize":1}
listar npc 5
add grupo {"name":"Rio","members":[0,1,2,3]}
add fundo {"id":0,"group":0,"stock":{"f":12,"g":4}}
add regra {"kind":"peace","scope":0,"emergent":true}
propostas {"a":0,"b":1}
add pacto {"a":0,"b":1,"kind":"aid","len":15}
add npc {"name":"Iara","cave":0,"group":0,"age":24,"sex":"f"}
add mob {"species":"cabra"}
estoque c0 {"s":6,"w":5}
set all.0 {"energy":42}
rodar 3
relatorio
historico
```

`lote ["listar grupo","listar pacto","rodar 1","relatorio fluxos"]` executa em sequência. Se uma linha falhar, as anteriores continuam valendo. Não há desfazer automático. Comandos longos ocupam o navegador até terminar. Prefira o terminal para baterias.

## Como localizar as instâncias

`mapa` mostra o catálogo da rodada. Use `mapa colecao` para contar coleções, `campos` para listar a raiz, `campos all.0` para inspecionar um agente, `listar mob 10` para resumos e `ver all.0.stock` para o valor. `mapa modulos` lista funções e tabelas acessíveis. `mapa observados` mostra os tipos ainda presentes no diário. O painel limita o tamanho da saída. O JavaScript permite consultar as coleções inteiras.

| Domínio | Caminhos e consultas |
|---|---|
| Pessoas, parentesco e desenvolvimento | agents ou npc, all, graves, all.0.kids, pregnant, mates, dev, talent, cul, faith, health, ills, immune, cures |
| Trabalho, tarefas e circulação | all.0.task, queue, carry, stock, production, ledger, borrowed, service, roles, exchangeLog, tokens, prices, slots, econ.GOODS, mapa bens |
| Vínculos e autoridade | groups, groupLog, groupNames, all.0.ties, rep, grudge, adopt, defer, debtTo, mapa dominios |
| Normas e negociação | rules, conventions, pacts, seqLog, games, props, feuds, gpCool, mapa normas, mapa fatos, mapa pactos, propostas |
| Instituições | pol.feasts, blood, wars, warLog, tradeCells, tradePairs, markets, settlements, guilds, readings, temples, works, wstats |
| Terreno e recursos | world.cells, rocks, trees, caves, funds, shores, deposits, decor, pools, lakes, biome, elev, moist, temp, targets, objects |
| Deslocamento | world.paths, bridges, fords, road, traffic, pass, slow, world.isFlooded() via Lab.s.world |
| Ecologia, agricultura e clima | world.animals, world.cells.0.crop, fence, veg, canal, ash, fires, agro.blights, climate.regions, climate.events, mapa especies, mapa culturas, mapa clima |
| Técnica, saúde, culinária e língua | tech.recipes, tech.devices, tech.byId, tech.log, lang.list, lang.tree, health.log, cuisine.dishes, cuisine.groups, mapa instalacoes, mapa oficios, mapa doencas, mapa obras |
| Medições | cfg, stats, acc, history, events, effects, mapa acoes, mapa indicadores, mapa fluxos, eventos |

Caminhos abreviados na mesma célula usam o prefixo do primeiro exemplo quando aplicável. Alguns campos aparecem somente depois do primeiro evento. `mapa aliases` mostra todos os atalhos. O índice de uma lista pode mudar. **all.7** aponta para o ID 7 mesmo após uma morte. **npc.7** aponta para a oitava pessoa viva. O UID é o identificador textual, por exemplo a7, c0 ou F0. Para os animais, copie o UID devolvido por add ou exibido por listar. `foco a0` centraliza a câmera.

## Intervenções gerenciadas

| Comando | Efeito |
|---|---|
| `rem npc 7` | Retira pela rotina de morte do motor, com herança, encerramento de pactos individuais e histórico. |
| `rem mob n133_133` | Marca o animal como morto. Use o UID real da rodada. |
| `rem fundo 0` | Desativa a construção, zera reservas, livros e vínculos locais. O local permanece disponível para reconstrução. Remova o templo antes. |
| `rem grupo 0` | Dissolve o grupo e limpa pactos, adesões, regras do grupo e conflitos ativos. Laços pessoais podem originar novo grupo. |
| `rem regra 2` | Usa o índice atual. A prática pode tornar a surgir. |
| `rem pacto 1` | Usa o ID permanente do contrato. Compromissos executados e bens já transferidos permanecem. |
| `add templo {"fund":0,"officiant":1}` | Requer fundo construído. Use `rem templo 0` pelo ID. |
| `add rixa {"a":0,"b":1,"value":3}` | Entre grupos existentes. A votação ainda decide a guerra. `rem rixa 0:1` apaga a rixa. |
| `add propriedade {"uid":"p0","id":0,"value":2}` | Registra reivindicação. `rem propriedade p0` remove todas as reivindicações desse objeto. |
| `add cerca {"uid":"p0","id":0}` | Cria cercado. `add mob {"species":"cabra","pen":"p0","tamer":0}` cria animal domesticado. `rem cerca p0` exige cercado vazio. |
| `add fogo {"uid":"t0"}` | Tenta acender uma árvore. `evento extinguir t0` encerra o foco sem queimar a árvore. |
| `add ponte {"y":400}` | Usa a rotina de travessias do mapa. |
| `mover a0 300 300` | Desloca pessoa ou animal. Verifique se o terreno é transitável. |
| `estoque F0 {"f":8,"s":3}` | Define os valores absolutos das chaves indicadas. |
| `set cfg {"war":3,"pressure":0.35}` | Edita campos escalares existentes. Alterações de geração do mapa exigem novo. |

Os fundos usam as posições da configuração inicial. A criação de NPC adulto usa uma casa existente. Para nascimentos, use uma gestante e `evento nascimento 0`. Criar uma regra com emergent verdadeiro injeta a regra no estado e dispensa a formação histórica da convenção. Isso é uma intervenção. Exemplo local condicionado à energia, com F0 construído:

```text
add regra {"kind":"peace","site":0,"cond":{"join":"all","items":[{"f":"energia","cmp":"<","v":50}]}}
```

Em propostas e pactos, a e b são IDs de pessoas. Use groups verdadeiro para dois grupos, ga ou gb para apenas um lado coletivo. x e y são frações usadas pelo desenho do motor. variant escolhe entre modelos repetidos a partir de zero. A imposição de pacto pula a negociação. Para definir cláusulas explicitamente:

```text
add pacto {"a":0,"b":1,"kind":"tribute","ta":[{"verb":"give","frac":0.1,"res":"food"}],"tb":[{"verb":"peace"}]}
```

## Tempo, diagnóstico e eventos

- `passo 1` avança um quadro. `rodar 1` avança 120 quadros. `pausa` e `continuar` controlam o navegador. As métricas fecham a cada minuto inteiro.
- `eventos` lista argumentos. Exemplos incluem `evento dia 0.57`, `evento cheia true`, `evento laco 1 2 2`, `evento autoridade 1 0 partilha`, `evento morte 2 0` e `evento tecnica 0 armadilha`. A morte coloca o ID da vítima antes do agressor. Exposição a doença, multa e captura respeitam condições e sorteios.
- `pedir 0 install` prioriza uma vez a melhor opção desse tipo quando ela for efetivamente avaliada. Não cria materiais nem força sucesso. `cancelar 0` retira o pedido. Consulte `ver labRequests` para ver os pendentes após ativar o laboratório.
- `relatorio opcoes` informa contagem e maior utilidade avaliada. `relatorio acoes` conta conclusões e `relatorio sucessos` conta retornos positivos. Tarefas sem retorno numérico podem ter efeito. Confira também `relatorio fluxos`, `relatorio ritos`, `relatorio pactos` e `ver stats`. Viabilidade de pacto não significa assinatura.
- O relatório começa com a instrumentação da rodada. Use `relatorio` antes de deixar o tempo correr no navegador. Guerras é o acumulado da rodada. Histórico registra intervenções e deltas de inventário. Os deltas ajustam a base contábil sem modificar os totais publicados em minutos anteriores.

## Controle avançado

`inserir` e `apagar` operam sobre caminhos de objetos, listas, Map, Set e vetores tipados. Em listas, null acrescenta ao final e um índice insere na posição. Em vetores tipados, apagar zera. Exemplos:

```text
inserir all.0.devKnow armadilha
inserir feuds 0:1 2.5
apagar feuds 0:1
chamar Life.day [{"$ref":"s"}]
chamar Social.tie [{"$uid":"a0"},{"$uid":"a1"},1.2]
```

`chamar` chama uma função pública indicada em `mapa modulos` com os argumentos na ordem da assinatura no arquivo do módulo. Use $ref para caminhos do estado, $uid para objetos registrados, $map para pares e $set para listas. Não use chamar para avançar tempo ou trocar de simulação. Esses atalhos estruturais podem quebrar índices, referências, regras de estoque e o desenho estático. Prefira os comandos gerenciados nas entidades interligadas. As APIs não têm construtor e destrutor dedicado para cada campo derivado.

Para cenários complexos, use Lab no F12 ou carregue o mesmo módulo no Node. A função edit registra alterações de inventário. A escrita direta em Lab.s ignora esse registro.

```js
const lab = require('./lab.cjs')({seed:'a1', population:16, mapSize:1})
lab.edit((s, api) => {
  const a = s.all[0]
  a.devKnow.add('armadilha')
  a.cave.stock.j = 8
}, 'preparar armadilha')
lab.pedir(0, 'install')
lab.ate((s, r) => r.sucessos.install > 0, 5)
console.log(lab.relatorio(), lab.historico())
```

## Repetir as verificações

- `node ensaio-eventos.cjs` roda a1 e ks padrão, h2 e pw com dois grupos, scarcityF 0,45, war 3 e pressure 0,35. Cada vale avança 45 minutos sem ordens.
- `node ensaio-lab.cjs` verifica comandos, contabilidade, cenários preparados sem prioridade e cinco ações com prioridade explícita.
- `node ensaio-social.cjs`, `node ensaio-instituicoes.cjs 0` e `node ensaio-revisao.cjs` são os controles complementares.
