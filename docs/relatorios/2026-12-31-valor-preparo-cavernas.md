# CV-2: valor do preparo e do pernoite — #370

Motor 1c3068f com a correção local. A bateria anterior mostrou 2.940 avaliações de preparo, nenhuma conclusão, enquanto os agentes retiravam bens da pilha repetidamente.

A retirada na própria base, quando a pessoa já está dentro e tem acesso aos bens, deixa de ser uma opção espontânea de obtenção; a tarefa explícita de pegar continua válida. O preparo considera a economia de alimentos por proteção térmica de acordo com Climate.thermalExposure, dentro do horizonte de Valor.projeto e descontando o trabalho que falta. O pernoite considera a economia até o amanhecer, usando o valor de alimento da pessoa. O projeto reconhece preparo e mudança de base como etapas do mesmo investimento, sem conceder direito automático.

O contrato isolado confirmou: primeiro uso não cria título; preparação e reivindicação são distintas; retirada livre conservada; capacidades 6 e 14 e custo triplo; a retirada espontânea de estoque próprio já acessível desaparece com a chave; o benefício é positivo no frio e zero no calor seco; projeto guarda a etapa de preparo e termina na mudança de base.

## Verificação natural curta

Duas sementes, 15 minutos, cavernasEscassas e cavernaPosse ativas em ambos os braços. Comparamos cavePreparationValue=0 e 1. A versão final inclui o benefício de pernoite.

| Semente | Pop. 0 | Pop. 1 | Avaliações preparo 1 | Positivas 1 | Perto da melhor final 1 | Preparos concluídos 1 | Novas bases 1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| terra | 65 | 62 | 174 | 39 | 1 | 0 | 0 |
| rio | 70 | 70 | 317 | 55 | 0 | 0 | 0 |

Erro contábil máximo dos braços corrigidos 3,56e-14. A correção muda o valor e o pernoite, mas ainda não prova a emergência de preparo em partida natural. O critério de população aos 60 min não foi repetido nesta etapa; ambas as flags CV-1 e CV-2 continuam opt-in. A issue #370 segue aberta. A próxima etapa deve verificar por que, mesmo após reduzir a circularidade da retirada, o benefício esperado do abrigo ainda é inferior ao sustento imediato e às alternativas.