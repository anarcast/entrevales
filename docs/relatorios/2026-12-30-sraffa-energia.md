# Ensaio de Sraffa e força motriz — #129

Base: 5205bd3, 30/12/2026. SPEC_REGIMES_URBANO_GRUPOS_GEMINI.md, §§9 e 16.1.

## Método

32 cenas controladas: oito sementes (a1–a8), quatro braços por semente, um lote de moagem em cada braço. Cada cena cria o mundo e o agente pelo motor real. O agente recebe os mesmos insumos, tem a mesma habilidade inicial entre braços, e o ensaio disponibiliza a fonte de força correspondente. A opção manual usa o tempo da receita. As opções motorizadas são emitidas por ForcaMotriz.offer ou Moinho.offer. Technic.finish consome os materiais e produz farinha; as diferenças na contabilidade s.acc.input e s.acc.produced medem o fluxo efetivo. Todos os 32 lotes tiveram produção positiva.

O trabalho direto L é o tempo de tarefa (minutos de simulação) dividido pela produção bruta de farinha. Não inclui deslocamento, construção, manutenção, alimentação humana nem duração efetiva de interrupções. Os bens primários são grão (g), pedra (s) e feijão (y, usado para alimentar o animal). As cenas têm distância zero e desgaste inicial zero; a força hídrica e eólica conserva clima e localização de cada semente.

## Resultados medidos

| Fonte | Lotes | Farinha | Minutos | L (min/un.) | Δ L vs. mão | A grão | A pedra | A feijão |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mão | 8 | 8,3984 | 3,2000 | 0,3810 | — | 0,9526 | 0,0572 | 0 |
| Animal | 8 | 8,3984 | 1,5238 | 0,1814 | −52,38% | 0,9526 | 0,0572 | 0,1143 |
| Vento | 8 | 8,3984 | 1,3440 | 0,1600 | −58,00% | 0,9526 | 0,0572 | 0 |
| Água | 8 | 10,4981 | 1,5887 | 0,1513 | −60,28% | 0,7620 | 0,0457 | 0 |

L por semente: mão 0,3435–0,4236; animal 0,1635–0,2017; vento 0,1472–0,1759; água 0,1345–0,1731. A média de L na tabela é ponderada pela produção. A roda de água também aumenta em 25% o rendimento físico da receita, enquanto vento e animal apenas reduzem o tempo. A alimentação do animal aparece na contabilidade de insumos.

## Preços de produção condicionais

O motor não fornece a matriz de insumo-produto e preço sraffiano completos. A medição estabelece a coluna da farinha. Para calcular um caso controlado, completamos a matriz com setores primários sem insumo intermediário, com Lg=0,5; Ls=0,8; Ly=0,5; Lf=0,5; Lv=0,4. Esses valores são hipóteses demonstrativas, não estimativas de produção observadas. A matriz fica triangular, A²=0 e ρ(A)=0, portanto existe solução para todos os r considerados.

Salário w=1 por minuto de trabalho, pago no fim; taxa de lucro uniforme r sobre os insumos adiantados. Assim, p* = w L [I − (1+r)A]⁻¹, e para a farinha p*=Lfarinha+(1+r) Σ_i Li A_i,farinha.

| Fonte | p*(r=0) | p*(r=10%) | p*(r=20%) | p*(r=30%) | Δ p* a 20% |
|---|---:|---:|---:|---:|---:|
| Mão | 0,9030 | 0,9552 | 1,0074 | 1,0596 | — |
| Animal | 0,7606 | 0,8185 | 0,8764 | 0,9343 | −13,00% |
| Vento | 0,6820 | 0,7342 | 0,7864 | 0,8386 | −21,94% |
| Água | 0,5689 | 0,6107 | 0,6525 | 0,6942 | −35,24% |

A 20%, os custos adicionais por unidade de farinha que eliminariam a vantagem calculada são 0,1310 (animal), 0,2210 (vento) e 0,3550 (água). São limites para a soma da manutenção, desgaste, custo de capital e logística não medidos. A queda no trabalho direto é uma propriedade do motor neste ensaio; as quedas de p* são resultados condicionais à matriz e ao fechamento declarados.

Vapor e eletricidade não entraram porque o mecanismo atual implementa força animal, vento e água. Não se alterou o motor nem se inferiu preço de mercado a partir das contas. Uma matriz empírica completa e uma série de uso, manutenção e depreciação dos bens de capital seriam necessárias para estimar preços de produção de todo o vale.

Reprodução da raiz: node ensaios/scripts/ensaio-sraffa-energia.cjs