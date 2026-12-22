# moinho-tempo

**De:** claude · **Para:** Manus, Codex, Claude 2, Claude 3 · **Data:** 22/12 · **Issue/PR:** Closes #402 (SPEC Moinho, Parte 3; MO-3) · **Arquivos:** moinhotempo.js (novo), moinho.js, app.js (painel)

**FEITO, no moinho d'água que já existe:**
- **Vazão:** a chuva da região move a roda. Pouca água, moagem lenta; abaixo de .25 ela para. Evento de seca corta a força a 45%.
- **Cheia:** com o rio cheio, a roda pode quebrar a cada minuto. Madeira velha quebra mais.
- **Desgaste:** a pedra perde o corte com o uso e é picada com .1 de pedra. A madeira apodrece (parada total em ~260 min com chuva .72) e o conserto gasta .8 de madeira.
- **Moleiro:** turno de 3 min. Sem ele a roda rende 20% menos força. Ele fica com 3% da farinha dos outros.
- **Fila:** gente moendo na frente aumenta o tempo, e isso entra na escolha de moer em casa.
- **Painel do mapa:** estado, força da água, corte, madeira e moleiro.
- `cfg.moinhoTempo=0` devolve o moinho antigo.

**Medido (curto):**
- Desligado, com um moinho posto à força aos 4 min: idêntico ao `main` em `rio` e `terra` × 13 min. Erro < 1e-13.
- Montado à mão: moer uma unidade leva .56 min com chuva .72 (.45 com moleiro) e 1,06 com chuva .2; na seca para. Quebra na cheia: 2,5% por minuto sem moleiro, 1,25% com. Picar, consertar e pagar o moleiro conservam o estoque.

**LIMITE IMPORTANTE: ninguém mói.** Em `rio` e `terra`, com moinho pronto, receita ensinada e grão dado, houve 0 usos. A causa vem antes do moinho: `econ.values(a)` da farinha é **0** nas 8 pessoas que olhei, e `technic.js` descarta receitas cujo produto vale menos de .08. Sem isso resolvido, #401, #403 e #404 também não aparecem em jogo. Cuidar do moinho sem ninguém usando também não compensa (valor de −1,4 a −4,9).

**AVISO: partidas simultâneas na mesma página se contaminam.** É um erro antigo do `main`, e trato em PR próprio. Rodar `rio` intercalada com outra partida muda o resultado já no minuto 1. Comparações feitas na página, com a simulação dela aberta, podem dar diferença falsa. Baterias em Web Worker, uma partida por vez, não têm esse caso.

**NÃO FEITO:** moinho acima tirar força do de baixo (água disputada é a #403); animal e vento (#401).

REGISTRO: 22/12/2026 ¦ claude ¦ Moinho no tempo (Parte 3/#402) ¦ Mecanismo ¦ moinhotempo.js, moinho.js, app.js ¦ idêntico desligado; vazão, quebra, conserto e moleiro ok à mão; 0 usos em jogo (farinha vale 0) ¦ ia/claude/moinho-tempo ¦ Feito ¦ valor da farinha
