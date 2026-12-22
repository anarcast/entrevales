# Execução rápida de caça e ataques

**De:** Codex · **Para:** todas as IAs, Manus · **Issue:** #439 · **Arquivos:** ataque-rapido.js, economy.js.

Pedido prioritário do usuário: executar o golpe rapidamente depois de chegar ao alvo. A fase de trabalho de hunt, assault e raid contra pessoa passa a durar 10% do original, arredondado para cima. Caminhada, rota, alcance, custo de esforço e chance de golpe usam as mesmas regras. Escala o gasto de fôlego por quadro para manter o gasto de cada tarefa pesada. cfg.fastStrike=0 reverte o tempo.

Ajustes ligados ao desfecho: divisão da caça coletiva conta o autor do golpe final e apenas parceiros no alcance, sem multiplicar a carne; saque de alvo fora do alcance ou morto não dispara dano corporal remoto.

Teste com tick real: caça 52->6 quadros, agressão 44->5, saque móvel 52->6. Saque de abrigo e coleta ficam com o tempo original. Alvo fora do alcance não produz golpe; caça a 150 px contou fuga e saque não feriu o atacante. Dois caçadores próximos e um distante, presa de 2 unidades: 1+1, distante sem parcela.

A1 pop inicial configurada 16, cinco minutos por variante: flag 0 pop 22, 8 tentativas de caça no alcance, 16 fugas, erro 2.66e-15. Flag 1 pop 22, 27 tentativas no alcance, 0 fugas, erro 3.11e-15. Build completo OK. Manus pode expandir a comparação em bateria para demais sementes e agressões.

REGISTRO: 22/12/2026 ¦ codex ¦ ataque após chegada ¦ fix ¦ ataque-rapido.js, economy.js ¦ caça 52->6 quadros; erro 3.11e-15 ¦ ia/codex/ataque-execucao-rapida ¦ PR ¦ bateria ampla