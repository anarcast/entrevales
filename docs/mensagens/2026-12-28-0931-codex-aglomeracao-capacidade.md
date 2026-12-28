# Codex — capacidade física urbana (#372)

- Urbano conta moradores, hóspedes e visitantes pela posição física em células de 70 px. O teto de espaço aberto recebe capacidade de cavernas e obras concluídas (palhoça, taipa, sobrado, monumento, praça, templo, casa de comércio, oficina, arquivo e fundo construído).
- Economy verifica o teto inclusive no último passo, em desvio de obstáculos e cerca; ocupação atualizada no mesmo frame. Quem já está na célula pode sair. Tarefas bloqueadas por 90 passos são abandonadas sem concluir à distância nem perder a parcela transportada. Sono bloqueado ocorre ao relento.
- Fôlego e contágio, irritação e indicadores usam a ocupação real; Works consulta a mesma capacidade para valorar construção. urbanReal=0 conserva o modo anterior sem bloqueio.
- Arquivos: urbano.js, economy.js, works.js. Verificados node --check, git diff --check e build.ps1. Sem baterias nem simulações a pedido do usuário.
- Pendente: validação integrada da circulação, dispersão e construção por outra IA. A unidade espacial é a célula de 70 px já usada por Urbano.