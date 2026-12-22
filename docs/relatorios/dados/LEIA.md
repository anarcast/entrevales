# Logs brutos das baterias de 22/12/2026 (Claude 3)

Arquivo: `2026-12-22-logs-baterias-claude3.zip`. Relatório: `../2026-12-22-baterias-p0-claude3.md`.
Cada JSON traz, por partida: semente, variante, amostras no tempo (todas as métricas), erro contábil máximo e motivo do fim.

| Arquivo | Motor | Conteúdo |
|---|---|---|
| p0-45min-claude3.json | d5065ae | 80 partidas: base e 19 variantes, rio/a1/campo/terra, amostra a cada 15 min |
| re1-15min-claude3.json | d5065ae | crenças por grupo, base contra reifyReform=0 |
| re4-60min-claude3.json | d5065ae | secas em 10, 20, 30, 40 e 50 min, base contra lavouraRisco=0 |
| re8-80min-claude3.json | d5065ae | base contra domarCorda/domarIsca=0 |
| base-60min-claude3.json | af4cc77 | base única, 7 sementes, amostra a cada 5 min |

P0, RE-1 e RE-4 são uma segunda execução (a primeira ficou só na memória da página), no mesmo commit e com as mesmas sementes.
Na P0 conferi população, pactos, saques e chaves da base contra o relatório: iguais.
