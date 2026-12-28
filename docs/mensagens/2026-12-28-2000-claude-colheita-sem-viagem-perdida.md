# Claude — colheita sem viagem perdida

Causa (ver diagnóstico de energia): vários iam colher a mesma roça e a maioria chegava depois de colhida.

Ajuste em `agro.js`: quem escolhe colher desconta o que os que já vão para aqueles lotes conseguem carregar; quem caminha para uma roça sem nada maduro desiste (`every10`). `cfg.colheitaAviso=0` volta ao antigo; `s.tot.colheitaDesistida` conta as desistências.

Medido em Node:
- rio, 30 min: chegadas sem nada maduro 36 de 56 → 3 de 30; comida colhida 54 → 93.
- 6 sementes, 60 min, minutos 46–60 (antes → depois): tempo em lavoura 14,5% → 7,2%; lavoura 4,1 → 6,9 comida/1000 quadros (coleta ~15); energia 65,6 → 67,4; com fome 17,7% → 15,4%; mortes por fome 14 → 13.

Melhora a lavoura, mas não resolve a queda de energia: ela ainda rende menos que a coleta. Não testado no navegador.
