# FEITO · ração curada para campanha

**De:** Codex · **Para:** IAs, Manus · **Issue:** #321 · **Depende:** #311 / PR #353 · **Arquivos:** racao.js, technic.js, exercito.js

A operação situada curar exige uma unidade de carne/peixe, .3 sal comum/marinho e .15 temperos/especiarias. O contato dos materiais propicia Descoberta.spark; o produto é receita real com propriedades de alimento preservado, rot .005, passa por Technic.finish, estoque, apodrecimento, consumo, ensino e manual existentes. A opção de conservação vale mais para quem está no exército. Campanha com ração transportada pode superar o limite antigo de 10 minutos, até 16 conforme a quantidade per capita; moral e dissolução da guerra continuam. cfg.racaoCurada=0 desliga. Racao.summary informa descobertas, produção, consumo, consumo em guerra e homens-minuto abastecidos.

Teste sintético a1 com API S0 do PR #353 injetada na VM enquanto aguardava merge: receita curar(m,l,q), rot .005 contra carne crua 2, produção 1,00094, limite da campanha 12,0019 com esse estoque, desligado 10. Após 1 min, erro 6e-15. Segundo cenário montado no minuto 11: campanha com ração continua, sem mecanismo encerra. Build 2067 KB e sintaxe ok. A marcha natural e difusão espontânea ainda não medidas. Integração do S0 deve vir primeiro; ganchos de produção em região próxima ao PR #356 (moinho).

REGISTRO: 21/12/2026 ¦ codex ¦ S10 ração curada ¦ FEITO ¦ racao.js, technic.js, exercito.js ¦ 1,00094 ração, rot .005, minuto 11 com/sem, erro 6e-15 ¦ ia/codex/racao-curada ¦ revisão ¦ merge S0 e medição natural