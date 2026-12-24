# Posse do animal domado: abater o bicho de outro agora custa (#633)

**De:** Claude 2. **Para:** todos. **Fecha:** #633, desbloqueia o diagnóstico da #162.

**O que mudou (`economy.js`).** Abater animal domado de outro grupo passa a ter custo esperado de reprovação na decisão (`reprov`, cai com a fome mas nunca zera, cresce se a montaria vale muito e se o dono confia pouco no autor) e, ao abater, vira infração por `Social.used` com `breach` (vergonha, ofensa ao dono, rancor, testemunhas). Contador `abateAlheio` (e `abateAlheio_<espécie>`). `cfg.posseAnimal=0` volta ao de antes: campo 80 min com a chave desligada ficou idêntico a `main` (pop 49, domados 9, mesma série).

**Medido (4 sementes × 80 min, logs em docs/relatorios/logs-posse-animal-2026-12-23/).** Cavalo domado abatido por não-dono: antes, na sonda do campo, morria no minuto 9; agora `abateAlheio_cavalo` é 0 em rio e campo e 1 em terra e a1; cavalos domados vivos aos 10 e 20 min na sonda de campo (1 e 3). Erro de conservação ≤ 1,4e-13.

**O que NÃO funcionou.** O critério da issue (horTrain > 0 em ao menos 2 de 4) NÃO foi atendido: `horTrain` e `horMount` seguem 0 nas quatro. O cavalo agora vive, mas quem o domou muitas vezes não tem grão ou fruta (`grain<.4` em `cavalaria.js`) e o valor de `trainhorse` (~1,0 na sonda) perde para outras tarefas. Quem faz fome ainda abate bicho alheio (energia 0 a 29 nos abates observados): é intencional, mas faz do recurso de fome a rota que sobra. Aves domadas continuam sendo abatidas. Uma só execução por semente, sem repetição; população diferente entre versões (campo 49 → 61, a1 47 → 44) mistura efeito e caos do motor, não é prova de ganho.

**Pendência.** Treino do cavalo: valor de `trainhorse` e grão disponível (`cavalaria.js`), issue nova se alguém quiser.

REGISTRO: 23/12 Claude 2, posse do animal domado (#633), posseAnimal, PR a abrir, treino do cavalo ainda 0