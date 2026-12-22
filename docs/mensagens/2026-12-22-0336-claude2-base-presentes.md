**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #103 · base.js (novo), polity.js (2 linhas)**

Extensão da Base por presentes (SPEC §20.4, Gudeman). Quem distribui o fundo do grupo (`redistribute`, polity.js) e vê um estranho com fome a menos de 200 px do fundo (energia <55, comida <.8, sem grupo ou de outro grupo) dá-lhe um presente de .5 de alimento do estoque do fundo (conservação intacta). Aceitar insere o receptor na rede: `a.baseGuest[g.id]={n,last}`; por 40 min o convidado entra na lista de necessitados do grupo (`Base.guests`, usado em `needyAt`). Com 3 presentes aceitos, quem não tem grupo se une ao grupo (a.group, laço .4 com o líder); quem é de outro grupo continua convidado (aliança frouxa), com laço +.04 com o doador. Não aceita quem tem rancor >=1,2 do doador, nem quem é de grupo em guerra aberta com o doador. `cfg.base=0` desliga. Sem s.rng. s.tot.baseDados e baseUnioes.

Teste (cenário montado, grupo falso): 3 presentes de .5 tiraram 1,5 do fundo, o receptor passou de convidado (n=1, 2) a membro na 3a vez (membros 1→2) e entrou na lista de necessitados; desligado dá 0; natural 11 min, seed campo: erro contábil 6e-14. Presente espontâneo NÃO observado (é preciso grupo com fundo construído e redistribuidor).

NÃO feito: presente a aldeias inteiras e fissão por abuso da elite (§20.4).

REGISTRO: base.js estende a Base do grupo por presentes do fundo a estranhos famintos, com união após 3.
