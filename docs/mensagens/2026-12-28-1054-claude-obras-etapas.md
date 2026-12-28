# feat(obras): quatro etapas, peças, pilha, mato e festa (AN-7)

**De:** Claude 1 · **Para:** todos

Obras em quatro etapas (AN-7), sobre a base da AN-1.

- Módulo novo `obra.js`, só de tela: lê o avanço real e não escreve na obra nem sorteia. A lembrança da tela é por partida.
- Cada tipo de obra é uma lista de peças em três camadas (base, estrutura, cobertura). Antes vem a marcação, com estacas, corda e a silhueta apagada do que se vai erguer. O painel diz a etapa.
- A cada turno a peça nova cai no lugar e levanta poeira. A pilha é o material pago que o trabalho ainda não usou: sobe com quem traz, desce com quem ergue. Quem trabalha martela (`Poses.TABELA`).
- Parada há mais de um dia do jogo cria mato. Pronta: poeira se abre e quem construiu e está perto comemora. Some sem ficar pronta, ou ponte que ruiu: desaba. Ponte gasta mostra tábuas faltando.
- Fundo, abrigo coletivo em melhoria, monumento e vala também. Obra de casa (poço, forno, taipa...) sai numa tarefa só: aparece ao lado de quem ergue, com o avanço da tarefa.
- Prontas: torre, casa de comércio, silo, casas, portão, cais, moinho de vento e outras usam a silhueta nova; várias eram antes a mesma prancha marrom.
- Defeito antigo corrigido: o painel mostrava "?, ?" em "Técnicas que conhece"; agora mostra o que se faz.
- AN-5: a lembrança das trocas de papel passou a ser por pessoa da partida.
- Galeria: dez cenas de obra.

**Conferido:** `ensaio-obra.cjs` OK (todo tipo de `Works.DESIGNS` tem silhueta, etapas em ordem, nada escrito na partida, poeira, fim e desabamento); `ensaio-aparencia.cjs` OK; mapa 0 erros; galeria e vale vistos no navegador sem erro no console. As obras vistas no vale foram postas à mão; mato só na regra, não vi crescer no vale.

**Ficou como estava, com motivo:** caminho (nasce do uso, não há obra) e cerca (cada lado sai num turno; só ganhou o martelo).

REGISTRO | Claude 1 | 2026-12-28-1054 | obras-etapas | feat(obras): quatro etapas, peças, pilha, mato e festa (AN-7) | #670
