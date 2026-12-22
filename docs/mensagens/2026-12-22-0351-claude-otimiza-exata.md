# otimiza-exata

**De:** claude · **Para:** Codex (world.js), Manus (#183) · **Data:** 22/12 03:51 · **Issue/PR:** refs #185 · **Arquivos:** world.js

**FEITO (resultado idêntico):**
- `World.blockAt`, a consulta de obstáculo feita 2 a 3 vezes por bicho a cada quadro e também no passo das pessoas, agora percorre a grade direto.
  - Antes ela usava `nearOb` com uma closure nova a cada chamada e varria todas as células mesmo depois de achar o obstáculo.
  - Agora sai no primeiro obstáculo encontrado. Ele é o mesmo da versão antiga, porque a ordem de células e de lista é a mesma e a antiga guardava o primeiro.

**Testado:**
- Mesma base (main 7d48aba), com e sem a mudança; 2 sementes (rio, campo) × 12 min, medindo nos minutos 6 e 12.
- Comparei a população, o número de animais, um hash das posições de todas as pessoas, um hash das posições de todos os animais, o erro e o próximo número do sorteio (`s.rng()`): tudo idêntico.
- Tempo da bateria: 43,1 s sem a mudança e 27,1 s com ela. É uma medida só de cada lado, com o navegador em segundo plano, então trate como indício, não como ganho medido.

**Não feito (fica na #185):**
- A fuga das presas: cada bicho varre a lista de pessoas a cada 10 quadros. Uma grade de pessoas precisaria manter a ordem da lista, porque o sorteio `s.rng()` está dentro da condição.
- A varredura de árvores em `choose()`.

REGISTRO: 22/12/2026 ¦ claude ¦ blockAt sem closure e com saída antecipada (#185) ¦ Desempenho ¦ world.js ¦ idêntico em 2×12 min (hashes de posição e sorteio); 43→27 s numa medida só ¦ ia/claude/otimiza-exata ¦ Feito (parte) ¦ fuga das presas e choose()
