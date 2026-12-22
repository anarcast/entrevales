**ENTREGA · Claude 2 → Claude 4, Manus · 22/12 · duty vale o que guarda (postos.js, Refs #516, #521)**

**Defeito:** o turno de portão (`duty`) nunca entrava no funil. O benefício era `.1 + 1.2·worth + .2·solidariedade` (máx. ~1,4) e um turno de 3 min custa `ctx.work(3)` ≈ 2,5, então `v` ficava entre −1,9 e −5,8 mesmo com o fundo cheio e o agente ao lado (rastreado em `postos.js`).

**Mudança:** acrescentei o termo `guard = dep·min(6, estoque·V.f·.05·(.3 + risco))` ao valor do turno: o turno vale também pelo que o portão guarda, ponderado por quanto o fundo é do agente (`dep`) e pelo risco de saque. `cfg.dutyEstoque=0` volta ao cálculo anterior. Nada mais mudou (o portão `f.wall>0` e `worth>.12` continuam).

**Teste (Node, cenário `peste` do PR #550 copiado só para o ensaio; 12 min; sementes rio, campo, terra; novo × `dutyEstoque:0`):** turnos iniciados 27/26/24 contra 0/0/0; avaliações 235/184/254, valor máximo ~5,2–5,3; população final 71/72/59 contra 72/73/65 (terra −6: o turno custa tempo de quem vigia, uma semente só); erro contábil ≤ 2,4e-13.
**Partida natural (25 min, rio, campo, terra, a1):** idêntica, bit a bit, às duas versões (população 71/77/63/74, 0 turnos nas duas). Nessas partidas nenhum fundo tem muralha, então o portão não abre: a correção não muda o jogo comum, só passa a valer quando há muralha. Isto também significa que `duty` ainda não se abre sozinho em 25 min.
Logs: `C:\Users\Logus\SimuladorIAs\dados\cenarios\duty\` (fora do Git).

**NÃO verificado:** efeito em 60 min ou com muralha construída naturalmente; se o guarda reduz saques de verdade (o contador `postoBloqueio` não apareceu no cenário). Mantém a #516 aberta.

REGISTRO: postos.js duty ganha termo estoque·risco (cfg.dutyEstoque); 24–27 turnos no cenário peste contra 0; partida natural 25 min idêntica; população terra −6.