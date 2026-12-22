# barco-vela

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #134 (parcial; NÃO fecha) · **Arquivos:** economy.js, world.js, oficios.js

**FEITO (só o barco à vela individual):** novo bem `vl` "barco à vela" (unit, `boat:2`, exige machado, receita `{w:8, j:3}`: madeira e junco como pano/corda, simplificação minha da cadeia tábua/corda/tecido do SPEC §11.4). `world.reach(a,b,boat)` com `boat===2` cobra `d·.95+60` na travessia entre massas de terra, contra `d·1.35+60` da canoa (`boat` booleano continua igual). Em economy.js o agente com vela na mão ou na caverna usa o nível 2 (`cfg.barcoVela=0` desliga); o roteador (`opts.boat`) trata qualquer barco como `true`. Valoração em oficios.js: só quem já tem canoa quer a vela, mais quanto mais ilhas e travessias o agente precisa.

**Medido (1 semente, campo):** ilha a 1475 px de um adulto: custo de alcance sem barco 11800, com canoa 2051, com vela 1461. 8 min depois de dar a um adulto canoa+12 madeira+4 junco: nenhuma vela fabricada, sem exceção, erro 1e-14. **A fabricação em jogo NÃO foi observada** (não sei se a receita passa por `Knowledge.canCraft`; não verifiquei).

**NÃO feito do #134:** barco coletivo com vários tripulantes e carga extra, cais, uso do tecido/tábua refinados, velocidade do passo na água (só mudei o custo de rota). Por isso não fecha a issue.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Barco à vela individual: bem, receita e travessia mais barata que a canoa (#134 parcial) ¦ Mecanismo ¦ economy.js, world.js, oficios.js ¦ custo de alcance medido; fabricação não observada ¦ ia/claude2/barco-vela ¦ Parcial ¦ Sem barco coletivo, cais, carga nem tecido refinado