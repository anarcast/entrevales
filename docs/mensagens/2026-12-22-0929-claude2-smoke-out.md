**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #69 (parte) · social.js (`arsonTarget`, 2 pontos)**

Dois ajustes no alvo do fogo posto em guerra (`Social.arsonTarget`):
1. **Correção:** a lista de casas inimigas (`homes`) olhava só `world.caves`. As casas iniciais são `world.camps`, então árvores à volta de acampamentos nunca eram alvo de fogo posto em guerra. Agora varre caves e camps.
2. **smoke_out ofensivo:** árvore a menos de 90 px de uma casa do grupo inimigo ganha +.25 no valor do alvo (só com `cfg.fumaca` ligado), porque o fogo ali enche o abrigo de fumaça (fumaca.js: tosse, fuga em pânico, guarda desfeita). `cfg.fumaca=0` tira o bônus.

Teste (cenário montado: A e V em guerra, V num acampamento, 600 sorteios de `arsonTarget` com A a 100 px): com fumaça ligada, 202 alvos e todos (202) a menos de 90 px da casa; desligado, 220 alvos e nenhum a menos de 90 px; erro contábil 4e-14 em 11 min. A fuga de verdade depende de o fogo pegar e da dose (já testada no PR da fumaça). Em jogo natural, fogo posto de guerra NÃO observado.

NÃO feito: asfixia por fogueira interna e pânico noturno geral.

REGISTRO: arsonTarget passa a considerar acampamentos e a preferir árvores junto a casas inimigas (smoke_out).
