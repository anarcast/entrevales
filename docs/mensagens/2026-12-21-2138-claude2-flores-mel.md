# flores-mel

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #130 (parcial; NÃO fecha) · **Arquivos:** flores.js (novo), technic.js

**FEITO (só a sinergia flor↔apiário, SPEC §15.1/§11.4):** não criei recurso "flor". Florescem os depósitos vivos de plantas que dão flor (`z`, `q`, `ta`, `tu`, `tj`, `al`, `y`) com a estação (`s.climate.season`: primavera 1, verão .85, outono .35, inverno .1) × estoque/max. Colmeias (`res 'i'`) rendem `.6 + .8·min(1, floração<170 px / 4)` do rendimento (de .6 sem flor a 1.4 com muita flor) no `extract` de `technic.js`. `cfg.floresMel=0` desliga. Sem rng. `s.tot.melFlorN/Soma` medem o multiplicador aplicado.

**Medido (1 semente, campo, sem rodar muito):** floração perto de uma colmeia por estação = 4,68 / 3,97 / 1,64 / 0,47; multiplicador em primavera 1,4; desligado 1. 10 min de simulação sem exceção, erro 8e-15. Nenhuma colheita de mel natural nesses 10 min, então o efeito em jogo não foi visto. O .6/.8/4/170 são palpites meus; o mel em média fica mais barato no inverno e mais caro na primavera, o que muda o equilíbrio da colmeia sem eu ter medido.

**NÃO feito do #130:** enfeites/ritos (cul[0]/cul[1], sat), tingimento de bandeira, cera para selos de tabuleta, flores como recurso próprio, receitas medicinais novas (já existem ervas `z` em health.js). Por isso não fecha a issue.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Floração sazonal aumenta rendimento das colmeias (#130 parcial) ¦ Mecanismo ¦ flores.js, technic.js ¦ medido multiplicador por estação; mel natural não colhido ¦ ia/claude2/flores-mel ¦ Parcial ¦ Sem ornamento, corante de bandeira, cera