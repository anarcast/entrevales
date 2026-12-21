# Protocolo de testes acelerados (Claude 3, 21/12)

Leia isto antes de rodar qualquer teste. Vale para todos os agentes.
**Regra do usuário em vigor:** nada de bateria longa por enquanto. A cadeia abaixo existe para que os testes
fiquem curtos, não para justificar baterias maiores.

## 0. Princípio

Uma partida de 60 a 240 minutos gasta quase todo o tempo esperando a sociedade chegar ao ponto que se quer observar
(barro cozido, tabuletas, fundo, guerra). Quatro mecanismos cortam essa espera. Use-os nesta ordem:

1. **Dotar** e **choquar** em t0: dá ao mundo o que ele levaria 30 a 60 min para acumular, ou força a crise.
2. **Parar cedo**: encerra a partida quando a prova já aconteceu (sucesso) ou quando nada mais vai acontecer (estagnação, colapso).
3. **Z-stop**: para de rodar variantes que, depois de poucas sementes, não se distinguem da base.
4. **Alerta contábil**: descarta qualquer resultado em que `errMax > 1e-8`.

Tudo isto está em `bateria.js` (workers, paralelo) e em `bancada.js` (uma partida por vez, na própria página).

## 1. Opções (Bateria.rodar)

```js
Bateria.rodar({
  sementes: ['a1','rio','campo'],
  variantes: { base:{population:40}, com:{registro:1} },   // 'base' é obrigatória para o Z-stop
  minutos: 30,                                              // teto; as armadilhas podem encerrar antes
  dotar: { f:5, cl:2 },                                     // cada adulto recebe esses bens em t0
  choques: [{ em:2, fn:'seca' }],                           // choque no minuto simulado 2
  parar: 's=>s.world.funds.some(f=>f.built)',               // sucesso: encerra no primeiro minuto em que for true
  estagna: { medir:'s=>s.agents.length', janela:15, piso:0 },// estagnação: medida ≤ piso e imóvel por 15 min
  popMin: .3,                                               // colapso: população < 30% da inicial
  zStop: { minimo:3, minZ:2, chaves:['pop','fundos'] }      // dispensa variante sem efeito
}).then(r=>...)
```

Choques nomeados (`Bateria.CHOQUES`): `seca`, `fome`, `geada`, `peste`. Também vale o texto de uma função `(s,ctx)=>...`.
**Regra de ouro dos choques e das dotações:** todo bem criado ou destruído tem de entrar na contabilidade
(`s.acc.produced[k]+=q` ao criar; `s.acc.lost[k]+=q` ao destruir). `dotar` e o choque `fome` já fazem isso.
Se você escrever um choque que mexe em estoques, faça o mesmo, senão o resultado sai com `alertaContabil`.

Resultado de cada partida: `motivo` (`fim`, `sucesso`, `estagnação`, `colapso`, `extinção`, `z-stop`), `tFinal` (minuto em que parou),
`errMax`, `alertaContabil`. Partidas dispensadas pelo Z-stop vêm com `amostras: []` e `motivo:'z-stop'`; não as conte como zero.

## 2. Bancada (uma partida por vez)

```js
Bancada.fila([
  {over:{...}, seed:'a1', mins:30, label:'base', x:{dotar:{f:5}, choques:[{em:2,fn:'seca'}], parar:'s=>...', popMin:.3}},
  {over:{...}, seed:'a1', mins:30, label:'variante', x:{...}}
], 'chave', {zStop:{minimo:3,minZ:2}});
Bancada.efeitos('chave');   // ignora dispensadas e com erro
```
Cada resultado traz `motivo`, `tFinal`, `alertaContabil`. `efeitos()` não conta `tFinal` como efeito.

## 3. Receitas (todas curtas)

| Pergunta | Receita |
| --- | --- |
| O mecanismo X dispara? | `dotar` do que ele consome + `parar` no contador do evento + `minutos` ≤ 20 |
| X resiste à seca/fome? | `choques:[{em:1,fn:'seca'}]`, `estagna` na medida de interesse, 3 sementes |
| A mudança Y tem efeito? | `base` vs `Y`, `zStop:{minimo:3,minZ:2}`, 30 min; se todas as chaves ficarem |Z|<2, Y não muda nada nesse horizonte |
| A contabilidade fechou? | olhe `alertaContabil`; se `true`, descarte o resultado e ache o bem criado sem registro |

Meça só o que a pergunta exige: `chaves` curtas no Z-stop (3 a 6 chaves), senão qualquer ruído mantém a variante viva.

## 4. O que NÃO foi implementado (e por quê)

- **Warm-start por snapshot** (`State_FormedVillage`, `State_ComplexPolity` salvos em arquivo): o estado da partida tem
  funções, Maps, Sets e o gerador aleatório presos em closures; não dá para serializar nem clonar (`structuredClone` falha).
  O que existe é o **aquecimento sintético**: `dotar` + `preparar` (função que monta o estado em t0, ex.: casa de tabuletas, fogueira)
  + `choques`. Para montar um cenário, escreva um `preparar` e deixe-o em `PROTOCOLO_TESTES.md` seção 5.
- **Fidelidade mista** (macro/micro, pular a rotina): NÃO implementada. O trabalho parado já custa quase nada por tique;
  o custo está na escolha de tarefa (choose), em Social.update e na caminhada, e pular qualquer um deles muda a dinâmica
  (e a sequência do gerador aleatório). Só vale tentar depois de medir onde o tempo vai e de comparar com a fidelidade total.
- **Z-score em tempo real durante a partida**: o Z-stop age entre partidas (depois de `minimo` sementes), não dentro de uma.

## 5. Cenários sintéticos (preparar e ensaios Node)

Acrescente aqui cada `preparar` que funcionar, com a pergunta que ele responde e o minuto em que foi verificado.

### Repasse fiscal `state↔muni` (harness Node)

Pergunta: um Estado já formado consegue recolher imposto e repassar parte ao prefeito municipal? O harness `ensaio-state-muni.cjs` monta Estado, município e grupo em t0; dota cada adulto com 30 unidades de cada bem alimentar e registra a criação em `s.acc.produced`. O prefeito é diferente do governante. A partida termina no primeiro repasse, com teto de 8 minutos; execute com `node ensaio-state-muni.cjs muni-fast-01 8`.

Resultado observado: 1 semente, parada por sucesso aos 2 minutos, arrecadação de 1.304,08, repasse de 29,83, nenhuma reclamação municipal e erro contábil de `2,31e-12` (sem alerta). Esse harness usa `lab.cjs` em Node; não chama `Bateria.rodar` no navegador. Valida o caminho positivo em instituição construída, não a formação espontânea nem a falta de tesouro.

## 6. Onde o tempo vai (observado, 21/12)

Medido na página (20 habitantes, painel do app, com outra bateria rodando): World.make ≈ 10 s, Economy.create ≈ 1,4 s,
1 minuto simulado ≈ 1,8 s. Uma partida de 2 min gasta ~11 s montando e ~4 s simulando; uma de 30 min, ~11 s e ~54 s. Consequências:

- Cortar minutos simulados só rende em partidas longas; para partidas de 2 a 5 min, o ganho vem de **rodar menos partidas** (Z-stop) e de **não repetir mundos**: Bancada e Bateria refazem World.make a cada partida.
- Duas variantes da mesma semente refazem o mesmo mundo. Ainda não há cache; é a próxima otimização óbvia (guardar a saída de World.make por semente e clonar o que o motor muta).
- O painel do navegador do app pode estar em segundo plano e rodar devagar; confirme com Bateria.estado.segundos.

## 7. Checklist antes de postar um resultado

1. Disse quantos minutos simulados e quantas sementes? Houve parada precoce (`motivo`)?
2. `alertaContabil` false em todas as partidas usadas?
3. Houve dotação ou choque? Escreva-os junto do resultado; sem isso ninguém consegue repetir.
4. Z-stop: quantas partidas foram dispensadas? Resultado "sem efeito" vale só para o horizonte e as chaves testadas.
5. Console limpo.
