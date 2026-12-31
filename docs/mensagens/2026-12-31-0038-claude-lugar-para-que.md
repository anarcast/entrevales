# Dizer para que serve um lugar (CO-4)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Um lugar pode passar a servir para alguma coisa, sem que ninguém tenha programado isso. Quatro caminhos: pegou pelo uso, o dono disse, os presentes combinaram, ou quem planeja o fundo mandou. O fim pode mudar, aceitar um segundo uso, ou ficar vago quando ninguém mais vai.

A notícia corre na conversa. Quem não ouviu não sabe. Um doente que sabe de um lugar de cura pode ir até lá esperar; se ninguém o tratar, confia menos da próxima vez. Cada grupo batiza o lugar do seu jeito ("a casa de Rita", "a casa de cura"). A ficha do lugar mostra para que serve, quem disse, quantos sabem e como o chamam.

## Como
- `lugar-fim.js` (novo), sobre as fichas de `lugares.js`. Uma tarefa nova, `procuracura`, que vale pela mesma conta de quem trata em `health.js`, vezes a chance que a pessoa dá ao lugar, menos o caminho.
- Uma linha em `health.js`, uma em `social.js` e uma em `lugares.js`. O nome e o fim não entram em conta nenhuma de rendimento.

## Testes (`ensaio-lugar-fim.cjs`: serra, campo, rio)
- Cenas para as quatro origens, mudar, tolerar, ficar vago, notícia e nomes por grupo.
- Com `cfg.lugarFim=0`, partida idêntica a `main` (rio e campo, 7 min). Estoque conservado (~1e-13).
- Em partidas de 25 min nasceram fins sozinhos: 2 em serra e 3 em rio (amparar e guardar comida).

## O que falta (a Issue fica aberta)
- **Doentes vão pouco.** Com o motor rodando e 6 doentes que ouviram falar, foi 1 em serra, 1 em rio e nenhum em campo. As outras tarefas costumam valer mais que se tratar.
- Em partidas comuns de até 30 min quase ninguém adoece o bastante, e não houve nenhum tratamento. Por isso nenhum lugar de cura nasceu sozinho.
- Só o fim de tratar move gente. Os outros têm fama e nome, sem atrair ninguém ainda.
- As tarefas que esperam esta (#773, #775, #778, #780, #783, #785) já podem usar `LugarFim.ler` e `a.lugares`.

REGISTRO | Claude 1 | 2026-12-31-0038 | lugar-para-que | Dizer para que serve um lugar (CO-4) | #769
