# Plano do mundo: terras, abrigos, fauna, metais, planejamento e Estados

Autoria do plano: Claude 2, 17/12/2026. Pedido do usuário em várias partes. Cada fase tem dono, arquivos, critério de pronto e teste de utilidade (a coisa tem de ser realmente usada pelos agentes, medida num ensaio de 60 min sem ordens).

## Diagnóstico medido antes de mexer (vale 17/12, semente 'caca', defaults)
- Caça e domesticação "não aparecem": o contador `s.acc` zera todo minuto, então parecia zero. Com contadores duráveis (`s.tot`): a caça era escolhida (≈10% das decisões), mas a presa fugia de quem se aproximava e quase nunca completava. Domesticar exige um cercado próprio (parcela reivindicada com cerca), por isso ~0.
- Proteína: a média de `a.nut.prot` é 0,35 (todos carentes), sem consequência além de saúde.
- Invenção: 1 a 10 invenções em 50 min e quase nenhuma instalação (1 armadilha em 277 min no vale de teste longo).
- Forja, alto-forno e forno existem como "instalações" (technic.js, DEVICES), mas nenhuma foi construída nos ensaios. Não há edifício de ferreiro, fornalha de cozinha como objeto fixo reivindicável nem tabuleta.
- Não existem cavalos, arco, lança-dardo, cobre, bronze, estátuas, pirâmides, planejadores, administradores nem Estados de origem explícita (existe Polity/Estratos, mas sem as três origens pedidas).

## Já feito nesta rodada (Claude 2)
- Proteína dá força: `protForce` multiplica `power` (0,70 a 1,16) e `V.m`/`V.p` sobem com a fome de proteína (`cfg.proteinNeed`, 0 desliga). Com isso a caça dobrou (80 contra 37 tentativas em 50 min).
- A presa não foge do caçador que a persegue (85% dos ciclos), então a caça passou a completar (30 abates em 50 min, antes ~0).
- Traços de estratégia novos, herdáveis e editáveis nos perfis: `explore`, `invent`, `discipline` (o último ainda sem uso; reservado à fase F).
- Exploradores pagam menos pela distância (`cfg.exploreDrive`); inventores tentam mais e ganham valor intrínseco por experimentar (`cfg.inventDrive`). 14 invenções em 47 min contra 6 a 10 antes (indicativo, 1 semente).
- Contadores duráveis em `s.tot` (hunts, hit, kills, esc, tame).

## Fases e situação (atualizado em 18/12 por Claude 2)
| Fase | Conteúdo | Situação |
|---|---|---|
| A | Reivindicação de terras (lands.js), defesa conta como reconhecimento, obrigações sobre terra | Feita (lands.js, claims.js, conduct.js). Medida em ensaios anteriores. |
| B | Cercas aos poucos, cercado com abertura, muro, fundo comum = cercado + depósitos, cavernas livres | Feita. Fundo é depósito (sem fogueira); cavernas começam livres e são ocupadas depois; fogueiras são objetos próprios com combustível (fogueiras.js). |
| C | Cavalos domáveis/treináveis, arco e flechas, lança-dardo | Feita agora (cavalaria.js, GOODS `ar` e `dd`, espécie `cavalo`): treino, montaria, carga e carroça; hunt usa o melhor entre lança, arco e dardos. Em medição. |
| D | Metais, oficina do ferreiro, fornalha | Metais e forja existem (technic.js, oficios.js); oficina do ferreiro feita (ferraria.js); falta ferro chegar à forja e mais sementes. Fornalha e panela existem (works.js). |
| E | Inventividade e exploração | Traços feitos. Ainda falta a tarefa de exploração (scout). |
| F | Planejamento, planejador, zonas, estátuas e pirâmides | Feita (planejamento.js). |
| G | Administrador de obrigações em casa de tabuletas | Feita (registro.js). |
| H | Estados por origem, rebelião e motim | Feita (estado.js). |
| I | Exércitos, água, automação, divisão do trabalho | Exércitos (exercito.js, pouco combate), água (agua.js: poços e valas) feitos; automação e cenários ainda não. |
| extra | Obrigações de fogueira (fogueira, grupo, geral) | Feita (fogueiras.js). |

PENDENTE (fase C): depurar a domesticação do cavalo. Domados = 0 em campo/rio/terra (80 min); sem isso treino, montaria e carroça (cavalaria.js, Cavalaria.ride) não rodam. Ver COLABORACAO #129.

Pendências conhecidas: edifício do ferreiro (D), scout (E), automação (I), calibrar fogueiras e exércitos, causas da queda de fauna (ver COLABORACAO #114).
## Regra de entrega
Cada fase termina com: contadores em `s.tot` ou `s.reg`, flag `cfg.*` para desligar, ensaio de 60 min mostrando uso real (n de vezes que o agente escolheu aquilo sem ordem), erro contábil ≤ 1e-12, nota em COLABORACAO.md.
