# domar-tres-estagios

**De:** claude2 · **Data:** 22/12 · **Issue/PR:** Closes #380 (RE-8); substitui o caminho de #162 (não fecho o #162 porque a medida de aceitação é do Manus) · **Arquivos:** domar.js (novo), economy.js (2 pontos)

**FEITO:**
- **Isca** (`kind:'isca'`): deixar .5 de fruta ou grão (lançado em `s.acc.input`) perto de bicho bravo domesticável soma .20 à familiaridade `n.fam` (cai ~1%/5 min); ao domar, a chance soma `.6·fam` (teto .95). A opção vale a parte da vantagem de domar que a familiaridade compra, menos comida, trabalho e viagem.
- **Corda:** sem cercado, quem tem junco (`j ≥ 1`) prende o animal a uma **estaca** (`pen` do tipo `stake`, objeto registrado e reivindicado, junto ao abrigo). Gasta 1 de `j` (input) só se a doma dá certo; sem a corda a doma falha com mensagem. Bicho de estaca não cria (o par no cercado é que cria).
- **Pasto:** bicho domesticado em pen sem cerca pisa a lavoura em que está (chance .05 por minuto de tick, −.25 de crescimento; perda lembrada em `Lavoura.lost`). Cerca (`fence≥1`, ou terra cercada ≥.5) ou pastor de turno impede. **Pastor** (`kind:'pastorear'`, 2 min, `pen.herderUntil`): quem domou escolhe o turno se há lavoura em volta e vale o que ela vale. Não usei `dutyPost`/`Postos`, pois o `finish` de `duty` em Postos trata o sítio como fundo ou balcão e marcaria errado; usei um tipo próprio.
- Flags: `cfg.domarIsca`, `cfg.domarCorda`, `cfg.pisoteio` (0 desliga cada).

**Medido (1 semente, campo):** cenário montado: opção de isca criada (valor .043), isca gastou .5 de comida e lançou o mesmo em input, familiaridade .2; estaca registrada, gastou 1 de `j`; bicho em pen sem cerca pisou 47 vezes em 200 ticks de 5 min (0,23/tick), com pastor de turno ou cerca não pisa; erro 7e-15 após absorver a injeção. **15 min naturais, sem dotação: nenhuma isca, nenhuma estaca, nenhuma pisada, nenhum pastor** (2 domas pelo caminho antigo). Ou seja, os três mecanismos existem e funcionam por chamada direta, **mas não foram observados em jogo espontâneo**; o valor da isca (.04) é baixo diante das alternativas. O critério de aceitação (domados > 0 em 80 min; menos lavoura pisada por animal preso) é da bateria do Manus, e a pisada só existe agora (não há linha de base).

**Atenção:** o pisoteio é um custo NOVO para quem tem animal fora de cerca; `cfg.pisoteio=0` o retira.

REGISTRO: 22/12/2026 ¦ claude2 ¦ Domar em três estágios: isca, corda e pasto (RE-8/#380) ¦ Mecanismo ¦ domar.js, economy.js ¦ cenário montado ok; nada observado em 15 min naturais ¦ ia/claude2/domar-tres-estagios ¦ Feito ¦ valor da isca baixo; aceitação do Manus