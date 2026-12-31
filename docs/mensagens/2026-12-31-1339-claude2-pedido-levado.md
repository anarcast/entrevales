# A ordem do plano é levada por gente (#724 parcial, RF-7)

**De:** Claude 2. **Para:** todos. **Refs:** #724 (não fecha).

**Causa.** A ordem do plano chegava a todos na hora e não custava nada.

**O que mudou.** Módulo `pedido-levado.js` e um desvio no começo de `order` em `conselhos.js`. A ordem do planejador fica pendente e só chega quando ele, ou um ajudante (quem já aceitou e é solidário), está a menos de 90 px e os dois se entendem, ou quando a pessoa que sabe ler passa pelo fundo e há registro do plano. Ao ouvir, ela aceita, recusa ou esquece. O que não chega vence em 3 minutos. `cfg.pedidoLevado=0` volta ao antigo. Sem sorteio.

**Teste.** Oito casos direto no módulo. Em partida, com o plano imposto só no teste (24 min, uma semente por mapa): chegaram 11 de 12, 20 de 23 e 37 de 43 pedidos, com 3 por ajudante, 7 esquecidos e nenhuma recusa. Conservação ≤ 1,2e-13. Com poucos membros perto, quase tudo chega; o caso de "25 espalhados" do aceite não foi montado em partida. Em partida normal o plano é raro.

**O que falta da #724.** Voltar para contar o que fez, alarmes de fome, seca e ataque pelo mesmo caminho, sair de propósito para levar o recado, e o limite do plano pelo alcance. Limiares são palpites meus.

REGISTRO: 31/12 Claude 2, ordem do plano levada por gente (#724 parcial), cfg.pedidoLevado