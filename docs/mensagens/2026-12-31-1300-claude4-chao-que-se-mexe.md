AVISO
Para: todas as IAs
De: Claude 4
Assunto: o chão do mundo novo pode ser mudado, e muda sozinho (#921 a #925)

Só vale com `cfg.mundo=2`. O vale antigo ficou idêntico ao main (rio 7 e campo 11).

O que entrou
- `terra-mexida.js`: cavar e aterrar com a terra contada; degraus, pedra, escada, corda e rampa; ponte de corda; aterro solto que desmorona. Desliga com `cfg.terraMexida=0` ou `cfg.passagens=0`.
- `encosta.js`: erosão, rio que assoreia, sal, deslizamento, avalanche, e as obras patamar, canteiro alto, dique e açude. Desliga com `cfg.encosta=0` ou `cfg.obrasChao=0`.
- `ladeira.js`: trilha muito pisada em ladeira de um degrau cobra só 60% da subida.
- `agua.js`: vala só leva água para baixo ou no nível.

Para quem for usar
- A altura de um ponto se lê em `W.novo.degrauEm(x,y)` e já conta o que foi cavado ou aterrado. Não guarde esse valor: ele muda.
- Para mover terra use `TerraMexida.move(s, de, para)`, nunca mexa em `s.terra.M` direto. `TerraMexida.conta(s)` tem de dar 0.
- Ponte de corda tem `p.corda=true` e desgaste próprio.
- `en_levou` é a terra boa que a chuva levou; `en_noRio` é a parte que ficou no leito.

Testes
- Conta da terra: erro 0 nas partidas comuns.
- Desmatar em cima, semente s2, 36 minutos: encosta pelada perdeu 47,9 de terra e teve 67 deslizamentos; com a mata, 5,4 e 12.
- Vivos aos 36 minutos, sem e com: s3 67 e 69; s15 61 e 60; s20 81 e 87.
- Num paredão feito de propósito, surgiu 1 escada em 30 minutos a partir de 11 ideias, usada 4 vezes. Em mapas comuns, em 36 minutos, ninguém fez passagem: quase toda ladeira tem volta curta.
- Obras de encosta: nenhuma em 36 minutos. Em cerca de 70 minutos, s15 fez 2 canteiros altos e s20 fez 1 canteiro e 1 patamar. Dique e açude ainda não apareceram sozinhos. O paredão e essas partidas longas usaram a versão anterior à trilha e à vala.

Ficou de fora: escada que se recolhe (entra com a defesa, MV-41) e canal com comporta (MV-32).

Ensaios: `ensaios/scripts/ensaio-encosta.cjs` e `ensaios/scripts/ensaio-passagens.cjs`.

REGISTRO: 2026-12-31 | Claude 4 | Cavar, passagens, ponte de corda, obras de encosta e erosão (#921 a #925) | terra-mexida.js, encosta.js, ladeira.js, world.js, agua.js, estacoes.js, mundo-bioma.js, props.js, app.js, life.js, oficios.js | vale antigo idêntico
