# Codex — T-6, destino dos contadores (#525)

O mapa §7 histórico da bateria T-1 contém 462 chaves por módulo, 266 ativas na base, 26 marcadas como recuperadas e 170 sem recuperação. Todas as 170 estão auditadas individualmente no relatório.

- 149 escritores presentes: preservar, com cena específica indicada.
- 17 famílias dinâmicas: agregador corrigido; prefixos numéricos não confundem outros contadores.
- 1 falso contador de ciclo de tributo: escritura real dipCiclos adicionada, sem mudar a lógica do contrato.
- 3 chaves históricas de ações já removidas pelas issues #516 e #518.

Teste de família, geração integral de inventário Markdown/JSON sintético e cena de ciclo de tributo passaram. Dados brutos históricos não localizados; preservamos o mapa de 22/12, sem inventar números. Arquivos: ensaios/scripts/contadores-censo.cjs, inventario-mecanicas.cjs, diplomacia.js, docs/relatorios/2026-12-30-auditoria-contadores.md.

REGISTRO: #525, auditoria de contadores e instrumentação concluída.