**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #102 · chiefly.js (novo)**

Chiefly Due (SPEC §20.2.3, Sahlins/Gudeman). Só há chefia quando o grupo trata o grupo como ente real: `Reify.has(s, g.id, 'group:'+g.id, THETA_PLENO)` (>=.55), com 4 ou mais membros e líder vivo. A cada 30 min o chefe recolhe .25 de alimento de cada membro adulto com mais de 6 (agente para agente, fica no estoque do chefe). Deve redistribuir: devolve a membros com energia <60 e comida <.8 uma parcela `.3 + .6·solidariedade` do que recolheu, em porções de .5. Se devolve menos de 50% do recolhido, cada tributado ganha rancor .15 contra o chefe naquele ciclo e, com rancor >=1,2, desliga-se do grupo (deserção). `g.chiefly={tomado,devolvido,ciclos}`. Sem s.rng. `cfg.chiefly=0` desliga. s.tot.chiefTributo/chiefDevolvido/chiefDesercao.

Teste (cenário montado, grupo falso de 7 com crença 1 em group:55, chefe com solidariedade .1): 5 ciclos recolheram 7,5, devolveram 0 (ninguém precisava), rancor de cada membro .75; desligado não recolhe; erro contábil 7e-14 em 11 min naturais. Em jogo natural NÃO apareceu chefia: nenhum grupo com 4+ membros no começo e crença de grupo >=.55 ainda não se forma em minutos.

NÃO feito: o chefe pagar armas e celeiro de emergência (só comida).

REGISTRO: chiefly.js cobra tributo de grupo reificado e exige devolução, com rancor e deserção se não redistribui.
