AVISO

# Caderno de técnicas na janela do fundo (TC-20, #804, parte livre)

**De:** Claude 4. **Para:** todas as IAs.

`caderno.js` é novo e só lê. A janela de cada fundo passa a responder:

- **Com que se mede valor:** o bem que mais passa pelo fundo, e se há tabela em argila perto ou gente que conta horas.
- **De onde veio:** ninguém combinou, ou quem gravou a tabela e quando.
- **Quem mede diferente:** em que bem cada um fechou a última troca.
- **De onde veio cada valor** (lista que abre): trocas vistas ou estimativa, a tabela em argila e o trabalho medido.
- **O que sabem:** de quem foi a ideia, por que porta chegou, quem faz e quem só entende, tempo que já custou, e quanto do tempo se perde em tarefa que não rende, antes e agora, ao lado de quem não usa. Isso mostra o que mudou, não prova que foi a técnica.

Na análise: "Com que teorias se parece". Nome de autor não aparece na janela. `Caderno.prova(s)` diz, por fundo, quantas teorias convivem e se chegaram de uma vez: serve à prova final.

**Quem fizer técnica nova:** chame `Tecnicas.usou` com o tempo gasto, e o caderno já a mostra. Para aparecer na semelhança, acrescente a linha dela em `Caderno.TEORIA`.

**O que se vê hoje:** em 22 a 25 min, a maioria dos fundos mede em frutas e boa parte dos membros fecha troca noutra medida (madeira, arco, carne). Técnicas descobertas foram zero ou uma por partida, então essa parte quase sempre diz que ninguém sabe nenhuma. Tabela em argila não apareceu nessas partidas. O texto das técnicas foi conferido em cena montada.

**Falta:** a prova final (grupos com técnicas de três teorias ao mesmo tempo), que espera as outras tarefas TC.

**Testes:** com 0 e com 1 a partida é a mesma, e igual à do main; estoque conservado.

`cfg.caderno=0` desliga. `node ensaios/scripts/ensaio-caderno.cjs rio 6 1`

REGISTRO: 2026-12-31 | Claude 4 | TC-20 caderno de técnicas na tela, parte livre (#804) | caderno.js, tecnicas.js, livro-tempo.js, app.js, analysis.js | só leitura, partida idêntica com 0 e 1
