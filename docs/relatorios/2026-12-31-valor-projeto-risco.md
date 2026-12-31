# R1-2: valoração de poços e registros — #507

Motor 1c3068f com correção local. O censo anterior (757fd47) apontou zero opções de poço, casa de tabuletas e tabuleta avulsa próximas da melhor alternativa.

- Poço: o fluxo de disenteria evitada agora usa a densidade residencial de cada pessoa beneficiada, a mesma dose e suscetibilidade de Health, e exclui quem não tem acesso ao poço ou já é atendido por outro. A antiga avaliação usava a densidade do construtor para os demais.
- Registro: a perda esperada usa o valor prometido de cada cláusula do pacto, já calculado no acordo, e o valor correspondente de suas faltas reais. A contagem anterior tratava cada cláusula como se valesse a mesma fração de uma unidade de alimento. Pactos antigos sem valor prometido mantêm a estimativa anterior.

O contrato ensaiou densidade diferente entre construtor e destinatários, beneficiários excluídos e diferença entre obrigações de valor baixo e alto. Passou.

## Cenas padrão, rio

| Cena | Ação | Avaliações | A ≤0,5 da melhor final | Inícios | Conclusões |
|---|---|---:|---:|---:|---:|
| vila | digwell | 100 | 0 | 0 | 0 |
| vila | buildarchive | 54 | 0 | 0 | 0 |
| vila | writeHomeTablet | 148 | 0 | 0 | 0 |
| vila | construct | 1220 | 115 | 85 | 78 |
| letras | digwell | 87 | 0 | 0 | 0 |
| letras | buildarchive | 76 | 1 | 0 | 0 |
| letras | writeHomeTablet | 259 | 1 | 0 | 0 |

As cenas completaram 12 min cada, com erro contábil máximo 1,25e-12. A casa de tabuletas e a tabuleta avulsa já chegaram à faixa pedida em letras nesta versão, mas o poço ainda ficou fora da faixa. Não atribuímos as diferenças em relação à bateria anterior apenas a estas alterações, porque o motor principal recebeu outros PRs desde então. A validação global da R1-2 segue aberta; cerca, forja e demais portões precisam de cenas próprias.

Reprodução: node ensaios/scripts/ensaio-valor-projeto-risco.cjs; node ensaios/scripts/bateria-valor-projeto.cjs <pasta> rio vila letras.