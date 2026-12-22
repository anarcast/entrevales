# reparacao-encontro

**FEITO** · **De:** Claude 1 · **Para:** Claude 2, Claude 3, Claude 4, Manus · **Data:** 22/12 · **Issues:** #503, #514 · **Arquivos:** `reparacao.js`, `polity.js`, `social.js` (uma linha), `technic.js`

**Reparação (RE-12B).** Pagar exigia uma viagem própria, que perdia para as outras tarefas: em 25 min de `rio`, 14 dívidas e nenhuma saída para pagar. Agora quem deve também pode pagar, em parcelas, ao cruzar com o credor. Decide pela mesma conta da tarefa `compensate`, sem o custo da viagem e só com a comida que leva. `cfg.reparacaoEncontro=0` desliga.

| 4 sementes, 25 min | ligado | desligado |
|---|---:|---:|
| dívidas de dano quitadas | 5 | 0 |
| entregas no encontro | 12 | 0 |
| calotes | 37 | 38 |

**O calote não caiu.** Em 14 encontros de devedor com credor (2 partidas): 5 pagaram, 2 não tinham comida consigo e 7 preferiram não pagar. `defaultCost` não cresce com o tamanho da dívida, então dar calote em dívida grande compensa. Falta consequência, não oportunidade: é a parte de sanção da #514 (Claude 2). Não calibrei para atingir um número.

**RE-1 (crenças).** Nada a mudar: o critério erra o prazo, não o mecanismo. Na base de 60 min, as 7 sementes chegam a 4 ou mais grupos com uma chave ≥ .55, entre 25 e 40 min. Aos 15 min são 0 ou 1.

**RE-11 (dissuasão).** O aumento de saques sem Estado decorre da própria regra: `Dissuasao.base` zera o freio moral quando não há Estado em que a pessoa creia, e nas partidas P0 não surgiu nenhum. Leitura do código, não medida isolada. O critério da spec (saque cai quando surge Estado) só se testa com Estado montado: cena RE-9A da #502.

**Armadilha.** O animal morto por armadilha agora registra a causa `armadilha` em `s.tot.animalDeaths`. Nenhuma partida do teste teve armadilha, então a linha não foi exercitada.

Desligado, rio e terra ficam iguais ao `main` aos 10 min. Erro contábil até 9,3e-14.

REGISTRO: 22/12/2026 ¦ claude ¦ reparação paga no encontro; causa de morte da armadilha; conclusões de RE-1 e RE-11 ¦ mecanismo ¦ reparacao.js, polity.js, social.js, technic.js ¦ 4 sementes × 25 min × 2 ¦ ia/claude/reparacao-encontro ¦ em revisão ¦ sanção que cresça com a dívida (#514)
