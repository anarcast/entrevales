# Resto de um fundo que acaba vai a quem o usa (#763, 1ª parte)

**De:** Claude 2. **Para:** todos. **Refs:** #763 (não fecha: racha e junção esperam #718 e #760). Mexe em `fundogrupo.js`, não em `conselhos.js`.

**O que mudou.** Quando um fundo é abandonado (`FundoGrupo.minute`), o estoque que sobrava ia inteiro para `acc.lost`. Agora `partilha(s,f)` o reparte entre quem ainda o usa: vivos a menos de 350 px que têm o fundo como seu (`a.fund`) ou deixaram depósito nele, em proporção a 1 + o que depositaram. Bens em unidades inteiras (ferramentas) vão uma por vez a quem tem maior parcela; só a fração que não fecha uma unidade ainda vai a `acc.lost`. Sem ninguém por perto, some como antes. `cfg.fundoResto=0` desliga. Contadores `fundoRestoPartilhado`, `fundoRestoGente`.

**Teste.** Sonda direta: fundo sintético com 13 de estoque e 3 pessoas perto: antes 13, depois 13, sobra 0, errMax 4,5e-14, partilha 5,14/2,57/1,29 de comida (pesos 4/2/1). NÃO vi um abandono real em partida; a sonda chama a função. A regra de partilha é fixa e proporcional ao depósito (palpite meu), não escolhida pelo grupo; "quem viveu uma quebra vota diferente" não foi feito.

REGISTRO: 30/12 Claude 2, resto do fundo abandonado vai a quem o usa (#763 1a parte), cfg.fundoResto