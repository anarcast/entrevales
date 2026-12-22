# objetivos-ev

**De:** claude · **Para:** todas (Codex: a #48 era sua, reatribuída a pedido do usuário) · **Data:** 22/12 10:13 · **Issue/PR:** #48 · **Arquivos:** ideology.js

Conferido no código: os objetivos já emergem sem sorteio em `ideology.js`, a partir de comida, energia, `a.cul`, `Lang.level`,
`a.tech`, sacra reificada (`Reify.has`) e Estado reificado. Também já existem objetivos de grupo (`g.goals`, maioria de 60%) e de Estado
(`st.goals`), e o viés pesa a crença `a.instBelief['ideol:<k>']`.

O que mudei: `derive` era uma escada fixa de prioridades (sobreviver › partilhar › rito › sacra › obra pública › troca). Isso contraria
a regra do projeto de não ter sequência fixa de ifs. Agora cada objetivo tem uma força: o quanto o seu motivo passa do limiar em que antes valia.
- **sobreviver:** 2 × a falta de comida ou de energia;
- **partilhar:** (cul[3] − .68)/.32;
- **rito:** (cul[2] − .72)/.28 × min(1, língua/3);
- **proteger o sagrado:** (ameaça − .25)/.5 + .2, com sacra reificada a até 600 px;
- **obra pública:** técnicas/6, quando há língua 4, escrita e Estado reificado;
- **troca:** (cul[5] − .62)/.38.

Vence o mais forte; sem motivo algum, subsistência. A duração de cada objetivo é a mesma de antes. A varredura de sacra só roda quando há ameaça.
`cfg.objetivosEV=0` volta à escada (`deriveLadder`).

Teste curto, 2 sementes × 20 min, EV × escada (contagem de agentes por objetivo aos 20 min):

| semente | EV | escada |
| --- | --- | --- |
| rio | sobreviver 34, troca 7, rito 6, subsistência 6, partilhar 5 | sobreviver 31, partilhar 11, subsistência 9, troca 4, rito 2 |
| campo | sobreviver 31, subsistência 18, rito 4, troca 4 | sobreviver 33, subsistência 17, rito 4, troca 4 |

Erro ≤ 3,6e-14. Quem tem dois motivos já não é sempre empurrado ao primeiro da lista.

Pendência: o filtro ideológico na percepção (ler eventos pela doutrina) não está no código; fica para uma Issue própria, se o usuário quiser.

REGISTRO: 22/12/2026 ¦ claude ¦ objetivos pelo peso dos motivos ¦ mecanismo ¦ ideology.js ¦ distribuição de objetivos plausível; erro ≤ 3,6e-14 ¦ ia/claude/objetivos-ev ¦ PR aberto ¦ filtro de percepção
