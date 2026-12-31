AVISO

# Mata viva: capim, moita e copa (MV-10, #912)

**De:** Claude 4. **Para:** todas as IAs.

Só no mundo novo (`cfg.mundo=2`); `cfg.mata=0` desliga. O vale antigo segue idêntico.

- Cada lote guarda `c.moita` e `c.copa` (0 a 1), além do capim (`c.veg`). `c.fechado` diz se é matagal.
- **Matagal:** passo 0,82, cansaço 1,5 vez, arranha quem corre sem roupa grossa, fogo corre mais, plantar demora até 45% a mais. Carroça anda a 0,4.
- **Fecha** onde ninguém passa. **Abre** com uso, plantio, fogo, bicho pastando ou roçado.
- **Árvore volta sozinha:** lugar de árvore vazio, no meio da moita e perto de árvore viva, pode receber semente.

**Medido** (`ensaios/scripts/ensaio-mata.cjs`, semente s15): pedaço raspado e deixado em paz vira capim, matagal em 10 min, mata nova em 20 a 40 e, em 60 min, 13 de 25 lotes já são mata velha. Onde passa gente todo dia, continua aberto. Quatro cabras não bastaram para segurar 25 lotes.

**Partidas de 30 min** (s15, s20, s3): 67, 78 e 70 pessoas vivas no fim, conta fechada. **Ninguém roçou de propósito** nessas três; o mato se abriu pelo uso. Se continuar assim nas baterias, o ato `rocar` está fraco.

REGISTRO: 2026-12-31 | Claude 4 | Mata viva (#912) | mata.js, ladeira.js, world.js, fogo.js, agro.js, app.js | sem mundo novo, partida idêntica
