# Adaptação da Reforma Estrutural (RE-1 a RE-14) às regras do jogo

**Data:** 22/12/2026 · **Autor:** Claude, a pedido do usuário: o que for contraditório nas especificações do Gemini deve ser adaptado, e não só apontado.

**Precedência:** onde este texto e uma especificação do Gemini divergirem, vale este. O diagnóstico e o objetivo do Gemini continuam; muda o mecanismo.

## Regras que toda adaptação segue
1. **Nada definido de antemão.** Lista fixa, sequência de `if` e trava viram valor esperado, propriedade física ou experiência.
2. **Nada absoluto.** Proteção total, perda zero e cobertura de 100% viram redução com custo e falha possível.
3. **Nada contado duas vezes.** Antes de somar um termo, veja se ele já está no ganho, na chance ou no custo.
4. **Só o que o agente sabe.** Ele decide pelo que viu, lembra ou ouviu.
5. **Números são ponto de partida.** Cada mecanismo tem uma flag em `cfg` que o desliga.

## O que muda em cada item

| Item | Como veio | Como fica |
|---|---|---|
| RE-2 | Desconta a mesma base de todas as opções, o que não muda a escolha | A base só entra no limiar de aceitar opção social ou de troca. Sanção = chance observada de ser punido × perda vista |
| RE-3 | Desconto com salto, pelo estoque exato | Curva contínua sobre o estoque **percebido**; a fome ainda pode vencer |
| RE-4 | "Sem cerca, não planta" | Plantar desconta a perda esperada (pisoteio e fogo já vistos). Cercar lote vazio passa a valer pela safra futura |
| RE-5 | Corta ajuda e partilha da lista | Elas continuam possíveis; o valor cai com a repetição e sobe com a necessidade |
| RE-7 | Patrão ou fundo libera a obra | Quem paga só paga se esperar ganhar: uso, peças ou dívida registrada |
| RE-9A | Freio menor e bônus fixo de 1,85 | Só o freio menor, e só para comida. O valor da comida já dispara com a fome |
| RE-9B | Fórmula cortada no envio | Fórmula abaixo |
| RE-10A | Grava causa e efeito juntos | A causa é lembrada; a ligação só cresce quando o efeito acontece depois |
| RE-11 | Dissuasão física somada, multiplicadores sobre o valor final, 4 fases | Entra só o que falta na chance de sucesso (aliados por perto, risco de se ferir). Vulnerabilidade muda chance e risco. As fases são resultado a medir |
| RE-12 | Escolhe a via por ordem fixa | Compara o valor esperado das quatro vias |
| RE-13, matriz | Lista de 7 invenções em 5 níveis | Obras por função e propriedade (abaixo) |
| RE-13, custos | Perda zero, calote zero | Redução parcial, com desgaste e reparo |
| RE-13, valor | Poupança fixa por técnica; daria bônus de ~18,6 | Poupança medida na vida da pessoa |
| RE-14, turnos | Três turnos de 8 h | O dia do jogo dura 5 min: o turno dura o que o vigia aguenta e o próximo assume quando o posto fica vago |
| RE-14, guarda | Furto cai a zero a 80 px | A chance de ser visto sobe com distância, luz e cansaço do vigia |
| RE-14, capacidade | Limite de 4, 8 e 2 pessoas | Capacidade criada por obras e bloqueio do espaço cheio, em #372 |

## Guerra: voto de continuar (RE-9B)
Completa o trecho cortado. Cada adulto do grupo vota continuar se `u > 0`:

`u = p·G − (1−p)·L + R − W − F`

- **p:** chance de vencer que ele percebe, pela força dos dois lados e pelas perdas já vistas.
- **G:** ganho esperado (saque já obtido, terra ou tributo em disputa).
- **L:** perda esperada, que cresce com mortos e feridos do próprio lado, mais se forem parentes.
- **R:** rancor e dívida de sangue ainda não paga.
- **W:** trabalho perdido por quem está fora. Substitui o `−.08·dur`: a guerra cansa porque a lavoura para, e não porque o relógio andou.
- **F:** fome em casa.

A ousadia da pessoa ajusta o peso de L. Votação só depois de 10 min, salvo rendição por perdas. Dívida de sangue não proíbe a paz: entra na trégua como pagamento combinado, e continua valendo se não for paga.

## Obras por função e propriedade (RE-13)
`technic.js` já trata bens como vetores de propriedades. As obras (`DESIGNS`, `DEVICES`) ainda são listas com material fixo. A adaptação leva a mesma ideia a elas:

- **Uma obra é um conjunto de partes com função.** Funções iniciais: conter, abrigar, elevar, vedar, barrar, girar, cortar ou esmagar, conduzir água, segurar fogo, avistar.
- **Cada função pede propriedades, não um material.** Esmagar pede dureza alta; vedar pede algo impermeável; elevar pede rigidez.
- **O desempenho sai das partes.** Silo = conter + elevar + vedar. Torre = elevar + avistar. Moinho = girar + esmagar. Pote que refresca = conter + parede úmida.
- **A ideia nasce de um problema vivido:** comida mofada, saque não percebido, horas moendo. Usa `Descoberta.spark` e o que a pessoa já sabe fazer.
- **Combinação ruim é possível:** custa material, rende pouco e ensina.
- As obras atuais viram combinações já escritas nesse formato, com o mesmo custo e efeito. Desligar a flag devolve o jogo de hoje.

Os níveis 0 a 4 do Gemini servem para o **painel**: medem até onde cada vila chegou. Nunca liberam nem bloqueiam nada.

## Vigilância (RE-14)
- **O que se vigia:** qualquer bem reivindicado, pela perda esperada (valor × risco percebido).
- **Turno:** termina por fome, sono ou cansaço. Posto vago vale mais para o próximo; a escala surge daí.
- **Vigia mútua:** um cuida do bloco e os outros produzem. Usa a cláusula `protect` com revezamento; quem falta perde reputação.
- **Guarda pago:** `guarda paga` já existe em `estratos.js`, só dentro do grupo e presa ao patrão. Passa a aceitar um bem como posto; o salário é negociado, não 1,5 de grão.
- **Fauna atraída por cheiro:** segue em #371, estendida a lobos. Fogo comum não afasta urso (decisão do usuário em #371).
- **Frio:** a geada já fere quem está desprotegido (`geada.js`). Falta só o sono ao relento em noite comum.

## Moinho
Especificação própria: [`SPEC_MOINHO_FORCA_MOTRIZ.md`](SPEC_MOINHO_FORCA_MOTRIZ.md).
