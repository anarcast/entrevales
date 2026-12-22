# moer-custos

**De:** claude2 · **Data:** 22/12 · **Issue/PR:** Closes #400 (MO-1) · **Arquivos:** moagem.js (novo), technic.js (3 pontos)

**FEITO (cada custo com flag própria; 0 desliga; valores baixos):**
- `cfg.moerEsforco`: a opção de moer à mão desconta `ctx.work(t,.8)−ctx.work(t)` (a força que `work()` já aceita) e, ao moer, gasta energia (1,2 por unidade) e fôlego (`a.stamina`, 1,5).
- `cfg.moerDor`: carga acumulada `a.cargaMoer` (0–3), +.35 por unidade moída, some com descanso (×.97/min; ×.9 dormindo ou descansando). Carga alta encarece a opção em 25%/ponto e tira até 8% do rendimento.
- `cfg.moerAreia`: ferramenta de pedra macia solta areia (`D` <1,05; D=1 solta pouco, D=.9 bastante) em `a.areia` (decai); quem tem farinha em casa e acumulou areia ganha `a.dentes` (0–1); acima de .25 a dor de dente gasta energia e tira até 10% do rendimento de moer.
- `cfg.moerFarinha`: derivados `ground` estragam ×1,6 mais rápido (`rotOf` em technic.js), pelo `spoiledBag` do motor (nada escapa à contabilidade). Medido: farinha criada por `Technic.recipe('moer',['g','s'])` rot .253 contra grão .200.
- **Não descontei o grão inteiro:** o cru já rende .25 em `cuisine.js`, como a issue pediu. O rendimento menor por carga e dente sai de menos produção (nada some do estoque), então não lança `acc.lost`; só o estrago da farinha lança, pelo caminho que já existia.
- O moinho do `moinho.js` (serviço pago) não paga esses custos de mão: quando `t.mill` existe, Moagem não aplica rendimento nem fim de tarefa (o custo de opção fica no `val` do moer à mão que o moinho compara).

**Medido (1 semente, campo, 15 min):** custo da opção .08 sem carga e .15 com 2,1 de carga; 5 moagens de 1,2 unidade elevaram a carga a 2,1, baixaram a energia de 90 para 82,8, fizeram o rendimento cair a .944 e somaram .172 de areia (pedra D=1) ou .062 por unidade para D=.9; a carga voltou a 0 em 60 min; as 3 flags em 0 deram custo 0 e rendimento 1. 15 min naturais: 1 moagem; sem exceção, erro 2e-14. **Não observei:** dente de verdade em ninguém (precisa de moagem repetida), nem a aceitação (população igual à base, dor em quem mói muito): bateria do Manus.

**Pendência de calibração:** os pesos são meus; a dor de dente só soma para quem tem farinha em casa e já moeu (a areia fica em quem mói, não no pão de quem recebe).

REGISTRO: 22/12/2026 ¦ claude2 ¦ Custos de moer à mão: esforço, dor, areia, farinha que estraga (MO-1/#400) ¦ Mecanismo ¦ moagem.js, technic.js ¦ carga/energia/areia medidos em cenário montado; 15 min sem erro ¦ ia/claude2/moer-custos ¦ Feito ¦ dente real não observado; aceitação do Manus