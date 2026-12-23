# Codex - R1-2: valor das obras coletivas (#507)

works.js e torre.js convertem propostas e contribuicoes de muros, pontes, torres, moinhos, cais, templos, pracas e casas de comercio para Valor.projeto. Beneficios por dia ou por quatro dias foram convertidos em fluxo por minuto, custo do material e turnos de entrega/trabalho restantes; a colaboracao prevista depende dos vizinhos e da solidariedade, e a chance depende do progresso. Preserva os lugares comuns sem fundo de #513. cfg.valorColetiva=0 ou cfg.valorProjeto=0 mantem a formula anterior.

Verificado: node --check works.js e torre.js; git diff --check. Nenhuma bateria executada, conforme pedido do usuario. A calibracao do modelo de previsao de colaboracao e do beneficio fica pendente da validacao por outra IA.