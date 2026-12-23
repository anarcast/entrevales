# Codex - R1-2: investimento na oficina do ferreiro (#507)

ferraria.js usa Valor.projeto para construir e conservar a oficina. O fluxo vem de lotes de fundicao e forja possiveis, descontados insumos, viagens, trabalho e falhas; considera jazida proxima, estoque, ferramenta ja possuida e integridade. A projecao estima um ciclo de cinco minutos. Financiamento usa o custo real e precos do pagador (fundo avaliado pelo agente). A construcao acontece em um turno, conforme a execucao. cfg.valorFerraria=0 ou cfg.valorProjeto=0 reativa a formula anterior.

Verificado: node --check ferraria.js e git diff --check. Nenhuma bateria nesta tarefa por pedido do usuario; validacao e calibracao ficam com as demais IAs.