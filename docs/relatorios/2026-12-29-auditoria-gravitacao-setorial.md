# Auditoria da gravitação setorial em dois setores — issue #153

Referência interna: SPEC_REGIMES_URBANO_GRUPOS_GEMINI.md, §9.1–9.3. Este caso é uma conta controlada, com tecnologia e unidades declaradas. Nenhuma partida do motor foi executada.

## O que o motor mede atualmente

- `estratos.js`, minute: b.profit é a média móvel de 0,7 da grandeza anterior mais 0,3 da diferença do retorno líquido acumulado das relações de trabalho assalariado. Sua unidade é valor por minuto. Não há capital empregado por setor no denominador. b.invest é uma propensão escalar de reinvestimento, limitada a 1, e não uma carteira de investimentos setoriais.
- `conselhos.js`, labour/lam: a conta estima trabalho direto por bem, repartindo trabalho de produção com os valores relativos observados. A matriz intersetorial de insumos não é estimada aí.
- `social.js`, preços: s.prices registra razões de troca de bens por comida, com janela limitada. São observações de mercado, não o vetor de preços de produção. Compará-las exige mesma unidade de conta e período.
- O repositório não tinha módulo de cálculo de Sraffa ou gravitação ligado ao motor na base desta auditoria (27aae15).

## 1. Orientação da matriz e taxa de lucro

Normalizamos cada coluna pela produção bruta de seu setor. A[i,j] é a quantidade física do insumo i para uma unidade do produto j. L[j] é o trabalho direto por unidade e p é um vetor-linha.

Para salário pago ao fim do período, sem capital fixo:

    p* = (1+r) p* A + w L
    p* = w L [I − (1+r)A]⁻¹

Se o produto bruto estiver na diagonal B, normalizar as colunas por B[j,j] antes deste cálculo. O limite r=0 coincide com o trabalho incorporado apenas usando w=1 como unidade de conta do trabalho, ou dividindo os preços por w.

Para uma oficina de j com quantidade vendida Q, receita realizada M e os insumos e trabalho atribuíveis a essas vendas:

    Cj = soma_i (preço efetivamente pago_i × insumo_i)
    Wj = remuneração paga pelo trabalho
    Πj = M − Cj − Wj
    rj = Πj / Cj

O denominador é o capital circulante adiantado, com salário pago ao fim. Se salários são adiantados, o denominador inclui Wj, e o sistema de preços correspondente é p=(1+r)(pA+wL). Se há capital fixo, distinguir valor do estoque fixo F adiantado de desgaste δF imputado ao período: o lucro subtrai o desgaste, a taxa divide pelo capital adiantado circulante mais fixo (e salários adiantados, se aplicável). Não subtrair o custo total de aquisição da máquina em todas as rodadas e depreciá-la de novo.

A oficina que só vende parte do produzido tem estoque remanescente a custo. O valor desse estoque não é receita realizada. Sem dados para alocar os custos entre o vendido e o remanescente, a taxa realizada fica indisponível. Capital adiantado nulo significa taxa indefinida, inclusive se a oficina tiver lucro positivo; não inventar um divisor mínimo para produzir uma taxa arbitrária.

Agregar taxas por capital adiantado (Kj), mantendo período, unidade monetária e escopo:

    r̄ = soma_j Πj / soma_j Kj
    dj = rj − r̄

A média aritmética simples atribuiria o mesmo peso a oficinas de tamanhos diferentes. Setores sem informação válida não entram no agregado.

## 2. Caso controlado de dois setores

A convenção é de salários pagos ao fim, preços em horas de trabalho normalizadas por w=1 e período produtivo comum.

| Insumo / trabalho por unidade | Setor 1 | Setor 2 |
|---|---:|---:|
| Insumo 1 | 0,2 | 0,1 |
| Insumo 2 | 0,1 | 0,3 |
| Trabalho direto | 0,5 | 0,4 |

A tem valores próprios (0,5 ± √0,05)/2. Seu raio espectral é 0,3618033989. Para r=0,1, o raio de (1+r)A vale 0,3979837388, inferior a 1. É necessário checar o raio do operador com lucro, não apenas o de A. A produtividade técnica pode existir e, ainda assim, a taxa distributiva escolhida tornar a série divergente. Neste exemplo, o limite técnico é r < 1/ρ(A)−1 = 1,7639320225.

A matriz I−1,1A tem diagonal (0,78; 0,67), termos fora da diagonal −0,11 e determinante 0,5105.

| Conta | Setor 1 | Setor 2 |
|---|---:|---:|
| Preço de produção p* | 0,742409403 | 0,718903036 |
| Insumos p*A por unidade | 0,220372184 | 0,289911851 |
| Salário wL | 0,500000000 | 0,400000000 |
| Lucro por unidade | 0,022037218 | 0,028991185 |
| Taxa de lucro | 0,100000000 | 0,100000000 |
| Preço com r=0 | 0,709090909 | 0,672727273 |

Perturbação de mercado: um prêmio relativo de 5% no setor 1, desconto de 5% no 2, venda de uma unidade de cada bem. Para esta conta, os próprios insumos são comprados aos novos preços.

| Conta a preços de mercado | Setor 1 | Setor 2 |
|---|---:|---:|
| Receita | 0,779529873 | 0,682957884 |
| Insumos avaliados aos preços de mercado | 0,224201763 | 0,282840353 |
| Salário | 0,500000000 | 0,400000000 |
| Lucro | 0,055328110 | 0,000117532 |
| Taxa de lucro | 0,246778210 | 0,000415541 |

A taxa agregada ponderada é 0,109351156, o que torna o diferencial do setor 1 positivo e o do setor 2 negativo. O exemplo evidencia o motivo para deslocamento de capital mesmo quando ambos têm lucro positivo. Manter os insumos artificialmente a p* produziria taxas diferentes.

## 3. Estabilidade local da gravitação

O SPEC define o sentido do feedback mas não fixa a lei de ajuste. Abaixo está uma candidata linear local para auditar sinais, limites e unidade do ganho antes de desenvolver o mecanismo. Ela não está instalada no motor.

Seja q a diferença relativa de preços, p_m1=p*1(1+q), p_m2=p*2(1−q). Seja x a fração de capital deslocada para o setor 1 em relação à sua participação de referência, com deslocamento oposto no setor 2. Para participação inicial de 1/2, |x|<1/2 é necessário para manter ambas as participações positivas.

A partir da conta anterior, K1(q)=0,220372184+0,076591577q e K2(q)=0,289911851−0,141429971q.

Derivando r1(q) e r2(q) em q=0,

    D = d(r1−r2)/dq = 4,929685886 > 0

Adotamos ajuste de preços em resposta ao excesso relativo de oferta e mobilidade do capital em resposta à diferença de taxas:

    q[t+1] = (1−κ)q[t] − β x[t]
    x[t+1] = x[t] + η D q[t]

κ regula a velocidade de ajuste do preço ao desequilíbrio, β mede a resposta da pressão de oferta à expansão relativa e η converte um diferencial de taxa em deslocamento de capital no período. κ, β e η precisam ter a mesma unidade temporal. O preço de mercado segue seu próprio estado; não há equação que o iguale instantaneamente ao preço de produção.

A matriz de transição J tem linhas (1−κ, −β) e (ηD, 1). Seu traço T=2−κ e determinante Δ=1−κ+βηD. Para 0<κ<2 e β, η, D positivos, as condições de raízes dentro do círculo unitário são:

    1−Δ > 0                       ⇒ βηD < κ
    1−T+Δ = βηD > 0
    1+T+Δ = 4−2κ+βηD > 0

Com κ=0,4, β=0,3, η=0,08:

- βηD=0,1183124613; Δ=0,7183124613; T=1,6.
- Raízes complexas com parte real 0,8 e módulo 0,8475331623.
- Logo uma perturbação inicial da conta linear produz oscilações amortecidas. Não é necessário truncar preços ou taxas para obter estabilidade local.

Se η sobe a 0,35 mantendo todo o restante, Δ=1,117617018 e o módulo das raízes passa de 1 (1,057174072). Crescimento mais rápido do capital em direção ao setor mais rentável pode produzir instabilidade. Neste caso, η precisa ficar abaixo de 0,270470242 para atender às condições. Os valores ilustram o cálculo e não são calibração de jogo.

Com um centro móvel, o sistema linear em desvio tem a forma z[t+1]=J z[t]+u[t], em que u é a perturbação residual após atualizar o centro (técnica, salário, crédito, demanda). Como ρ(J)<1, existem C>0 e γ<1 com ||J^n||≤Cγ^n. Logo

    ||z[t]|| ≤ Cγ^t||z[0]|| + C sup||u||/(1−γ).

Para o exemplo estável, em norma do máximo, podemos usar γ=0,8475331623 e C=1+||J−0,8I||∞/sqrt(Δ−0,64) < 3,125. Para uma perturbação de máximo 0,001 em cada período, o limite superior assintótico é menor que 0,0205. Essa é a propriedade bounded pedida: o vetor de desvio pode oscilar em torno de um centro móvel sem exigir taxa única fixa ou convergência exata. A demonstração vale para a lei linear local indicada. Uma lei não linear, o limite de participações, atrasos, custos de mobilidade e mudanças de técnica exigem nova análise.

## 4. Condições para ligar a futura chave cfg.sraffa

O mecanismo ainda depende das seguintes entradas observáveis e verificações:

1. Identificar setor por produto/ofício efetivamente exercido. Registrar compras de insumos, remuneração, atividade, produção, venda e capital fixo por setor e período, inclusive estoque não vendido. O agregado s.acc.input não basta para reconstruir A.
2. Construir as colunas de A e L por unidades físicas produzidas, investigar cobertura dos preços e normalizar B antes de inverter. Excluir setores com produção nula ou sem moeda comparável. Testar o raio do operador ajustado ao lucro. Falhar de forma explícita quando o sistema não for produtivo ou não houver dados.
3. Produzir r_j e r̄ com a convenção de capital adiantado documentada; b.profit pode informar o numerador em relações já medidas, sem substituir a base de capital.
4. Reutilizar as restrições físicas de investimento e conhecimento/registro local. Investir é transferir bens já existentes, com custo, possibilidade de ociosidade e teto de capital real. A referência p* pode ser divulgada e aprendida; os preços de mercado continuam emergindo das trocas.
5. Com a chave 0, manter a trajetória existente. Antes de ativar, a tarefa #153 permite aprovar a aritmética acima; a validação empírica read-only da matriz e dos indicadores continua pertencendo às tarefas de diagnóstico/medição.

A formulação do caso controlado foi auditada por álgebra e substituição numérica das equações. Não houve simulação do jogo nem execução de bateria.