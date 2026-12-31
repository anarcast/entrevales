# AN-2 — bateria pareada de armas à distância (#665)

Motor 757fd47. Oito sementes (rio, campo, terra, a1–a5), dois braços por semente, 12 min por partida. População configurada 24, mapa 1, quatro fundos. Antes de iniciar, os adultos recebem arco ou dardos alternadamente, a mesma munição inicial nos dois braços e os insumos madeira e pedra, registrados na contabilidade real. Armas à distância 0 contra 1. Esta é uma comparação após disponibilizar armas, não um estudo da frequência natural de invenção.

Carne obtida soma os eventos de caça com quantidade positiva (incluindo recolhimento de presa e abate defensivo). A contagem de pessoas-minuto com fome usa energia abaixo de 35 na amostra de cada minuto. As mortes são classificadas pelos rótulos reais de s.stats.deathCauses. Tiros e acertos são contadores do motor; os intervalos vêm da chave de distância em pixels, não da distância assumida. Verificação contábil a cada minuto.

## Comparação agregada

| Medida | Base (0) | Distância (1) |
|---|---:|---:|
| Carne obtida | 510,07 | 469,12 |
| Tentativas de caça | 337,00 | 573,00 |
| Presas abatidas | 152,00 | 132,00 |
| Pessoas-minuto com energia <35 | 112,00 | 236,00 |
| Pessoas-minuto observadas | 3386,00 | 3406,00 |
| Mortes por fome | 0,00 | 1,00 |
| Mortes por agressão | 3,00 | 1,00 |
| Mortes por conflito | 1,00 | 0,00 |
| Disparos | 0,00 | 465,00 |
| Acertos | 0,00 | 145,00 |

| Semente | Carne base | Carne distância | Diferença | Tiros | Acertos |
|---|---:|---:|---:|---:|---:|
| a1 | 73,40 | 62,54 | -10,86 | 57 | 19 |
| a2 | 58,24 | 70,05 | 11,81 | 62 | 22 |
| a3 | 64,90 | 63,20 | -1,70 | 57 | 14 |
| a4 | 83,20 | 55,80 | -27,40 | 49 | 18 |
| a5 | 47,00 | 46,30 | -0,70 | 51 | 15 |
| campo | 63,91 | 57,33 | -6,57 | 60 | 21 |
| rio | 64,23 | 56,90 | -7,33 | 67 | 21 |
| terra | 55,20 | 57,00 | 1,80 | 62 | 15 |

Diferença média pareada de carne por mundo: -5,12, intervalo t de 95% descritivo [-14,61; 4,37]. A amostra pequena não separa com segurança uma diferença de carne de zero, mas a queda agregada é de 8,03%. A proporção de pessoas-minuto com energia abaixo de 35 passou de 3,31% para 6,93%. Tentativas cresceram e abates diminuíram. A munição e o erro contábil fecharam em todos os mundos.

| Distância (px) | Tiros resolvidos | Acertos | Taxa |
|---|---:|---:|---:|
| 30–59 | 9 | 4 | 44,44% |
| 60–89 | 144 | 41 | 28,47% |
| 90–119 | 56 | 18 | 32,14% |
| 120–149 | 255 | 82 | 32,16% |

465 disparos lançados, 464 resolvidos ao fim (um em voo), 145 acertos. Os intervalos não isolam o efeito causal da distância: arma, obstáculos, movimento, luz e habilidade variam.

## Munição e cena isolada

| Tipo | Inicial | Fabricada | Perdida | Com agentes | Em voo | No chão |
|---|---:|---:|---:|---:|---:|---:|
| bow | 480 | 325 | 352 | 452 | 1 | 0 |
| dart | 192 | 108 | 128 | 161 | 0 | 11 |

Em cada partida e tipo: inicial + fabricada = perdida + com agentes + em voo + no chão. Dardos recuperados só mudam de localização; não entram de novo na produção. Resíduo máximo zero. Erro de bens máximo de 3.642e-14.

A cena isolada verificou arco a 110 px (alcance 130, enquanto a arma não equipada mantém 80), sete quadros de voo, consumo único e resolução do projétil, ausência de arco a 25 px e flag desligada.

## Situação

A primeira fase funciona com disparos, mas o efeito sobre caça e fome precisa ser considerado antes da segunda fase de encurtar ataques de lança e mão. As oito sementes cumprem a comparação pedida; a situação de alcance foi exercitada, ainda falta a comparação de resultado de combate corpo a corpo após a implementação da fase 2. A issue #665 permanece aberta. Não mudamos o motor ou reajustamos o dano nesta bateria.

Reprodução: node ensaios/scripts/bateria-armas-distancia.cjs <pasta> (retoma pares já gravados); node ensaios/scripts/ensaio-alcance-armas.cjs.
