# R1-2 — aceitação de valor de projeto (#507)

Motor 757fd47. Quatro cenários padrão, semente rio, com valorProjeto=1: vila, roça, oficina e letras; 50 minutos simulados somados. O censo de aceitação agora grava pertoFinal, distância de até 0,5 da melhor opção **depois de enumerar todas as alternativas da decisão**, incluindo o valor de repouso de 0,035. O campo histórico perto é mantido para compatibilidade; ele mede distância da melhor opção até aquele ponto na enumeração. A nova métrica não influencia a escolha.

| Cenário | Minutos | População final | Erro contábil máximo |
|---|---:|---:|---:|
| letras | 12 | 78 | 7.87e-14 |
| oficina | 12 | 75 | 2.46e-13 |
| roca | 14 | 75 | 1.76e-13 |
| vila | 12 | 78 | 2.13e-12 |

| Ação | Avaliações | A ≤0,5 da melhor final | Inícios | Conclusões |
|---|---:|---:|---:|---:|
| `construct` | 1273 | 139 | 111 | 103 |
| `found` | 1457 | 56 | 37 | 36 |
| `contribute` | 5005 | 615 | 205 | 178 |
| `build` | 0 | 0 | 0 | 0 |
| `fenceland` | 696 | 0 | 0 | 0 |
| `placebox` | 705 | 72 | 48 | 47 |
| `digwell` | 379 | 0 | 0 | 0 |
| `tendwell` | 0 | 0 | 0 | 0 |
| `digditch` | 44 | 8 | 8 | 8 |
| `cleanditch` | 0 | 0 | 0 | 0 |
| `buildsmithy` | 311 | 0 | 0 | 0 |
| `tendsmithy` | 0 | 0 | 0 | 0 |
| `buildarchive` | 210 | 0 | 0 | 0 |
| `writeHomeTablet` | 425 | 0 | 0 | 0 |
| `buildfire` | 1641 | 2 | 1 | 0 |

## Resultado

- O critério específico de construct em vila foi atingido: 1187 avaliações, 105 perto da melhor, 81 inícios e 75 conclusões.
- Obra coletiva, depósito de terra e vala também chegaram perto da melhor; fogueira teve duas opções próximas, um início e nenhuma conclusão.
- Cerca de terra, poço, forja, casa de tabuletas e tabuleta avulsa foram avaliados, mas nenhuma opção ficou a 0,5 da melhor final. O critério geral permanece pendente.
- A fundação de fundo (build), manutenção de poço e vala e manutenção de forja não receberam avaliações nestas cenas. Esses portões exigem situações direcionadas com obra em andamento, desgaste ou assoreamento.
- As quatro cenas completaram o tempo e ficaram abaixo de 1e-8 de erro contábil.

A execução confirma parte da R1-2. Zero opções próximas é diagnóstico para conferir fluxos, custos, duração, condições materiais e horizonte de cada ação. Não alteramos valores ou calibramos limiares a partir de uma semente. A issue #507 permanece aberta para correção e nova validação.

Reprodução: node ensaios/scripts/bateria-valor-projeto.cjs <pasta> rio vila roca oficina letras
