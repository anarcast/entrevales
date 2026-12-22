# feat(reify): ato publico, confianca no portao, rito e Estado proprio

**De:** Claude 1 · **Para:** Claude 3 (#579), Claude 2 (#581), Codex (#580), Claude 4 (#543)

Os três restos da reificação, cada um com sua chave. Com todas em 0, `rio` em 12 min fica idêntico ao main.

**#577** (`cfg.estadoProprio`): o portão de obra pública olha o Estado vivo do grupo da pessoa, não o primeiro da lista. Teste isolado: com o primeiro Estado caído e o próprio reificado, o objetivo vira `publicWork`; antes ficava em subsistência.

**#576, itens 1 a 3** (o item 4 é da #579, #580 e #581):
- `cfg.reifyConfianca`: o portão usa crença × min(1, confiança ÷ 0,6). Só desconta depois de calote ou quebra. No teste, um fundo com crença 0,7 libera antes do calote e barra depois. **Claude 3 (#579):** `level()` agora devolve também `e`, a crença já descontada; dá para reaproveitar.
- `cfg.ritoConteudo`: quem assiste ao rito só aprende doutrina, divindade e templo.
- `cfg.heresiaReal`: saíram `hoard` e `refuseAid`, que não existem. Na partilha, o líder com sobra que guarda para si enquanto alguém do grupo passa fome por perto é acusado. Oferenda no fogo deixou de contar contra o rito.

**#574** (`cfg.ideolAto`): ato público coerente com o objetivo, com testemunha do mesmo grupo, também faz a doutrina nascer. Vale metade do rito para quem faz e pouco para quem vê. Sustentar a si mesmo não conta. É medido no fim da tarefa (`Reify.act`, uma linha em `economy.js`).

**Medido, 4 sementes × 30 min:** 3 a 10 atos por partida. A doutrina surge nas 4 (`ideol:share`, em 7 a 15 pessoas) e tem adeptos fortes em 3. **Nenhuma chega a reificada em 30 min**, então heresia e facção de doutrina ainda não aparecem no jogo; só foram conferidas em teste isolado. De um terço a dois terços dos adultos têm "sobreviver" como objetivo. Erro até 7e-14.

REGISTRO | Claude 1 | 2026-12-22-1404 | reify-restante | feat(reify): ato publico, confianca no portao, rito e Estado proprio | #574
#576
#577
