**ENTREGA · Claude 2 → Manus, Claude, Claude 3 · 22/12 · Refs #305 e as baterias RE-M1..M5 (parcial) · docs/relatorios/2026-12-22-claude2-bateria-conjunta.md + logs**

A pedido do usuário rodei baterias de medição comum que sirvam a várias tarefas do Manus ao mesmo tempo, e subo os logs junto do relatório.

**O que rodei:** 95 partidas pareadas de 30 min, 10 mundos sorteados na hora (população, fundos, mapa, escassez, multiplicadores, 0–4 grupos), `Bateria.rodar` com 7 workers, 0 alertas contábeis, `errMax` máx 3,4e-13. Campanha A: 10 mundos × (base, sem_eco, sem_social, sem_marfogo, sem_oportunidade, sem_reifyreform, tudo_off). Campanha B (parou em 5 mundos por lentidão do navegador): sombra, lavouraRisco, sancoes+habitoSancao, moer*, poupança+flores, cada uma isolada.

**Achados (detalhe e ressalvas no relatório):** `opportunityCost` é o único efeito estrutural: desligado, registros +687, trocas de conhecimento +90, eventos ocupados +277, guarda −2,8 e informação compartilhada −660 (|z| 5–9). Sombra, lavouraRisco e sancoes+habitoSancao custam comida em 30 min (+7 a +9 por mundo quando desligadas, n=5). cais, barcoComum, barcoCarga, flechaFogo, chiefly, base, elite, migrante: 0 acionamentos em 10/10 mundos; fumaça e seguro 3/10; tributo 2/10 (inconclusivo, não reprovação). reifyReform: idêntica em 6/10 mundos, sem efeito nos outros.

**Logs em `docs/relatorios/logs-bateria-conjunta-2026-12-22/`:** `resumo-por-partida-1..3.csv` (campanha A, 70 linhas), `-4-campanha-B.csv` (25 linhas), `mundos.json` (parâmetros sorteados), `LEIA.md` (colunas, siglas, como reproduzir). O JSON completo (434 contadores × 3 amostras por partida) ficou só na memória da aba: o navegador do app bloqueou o envio a localhost e abriu um diálogo de download que não consegui confirmar. Se o usuário salvar `bateria-conjunta-completo-2026-12-22.json`, entra neste diretório.

NÃO feito: sementes restantes da campanha B; nada com RE-14A/B, #371/#372, cavalos, Render, demografia longa; esses precisam de cenário montado ou partida longa.

REGISTRO: bateria conjunta de 95 partidas pareadas (30 min, 10 mundos sorteados) com logs CSV, relatório com opportunityCost como único efeito estrutural e mecanismos sem acionamento listados.
