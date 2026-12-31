# AN-2 — mira antecipada a partir de movimento observado (#665)

Em cada quadro em que o alvo de uma tarefa de ataque pode ser visto pelo atacante, são guardadas duas posições recentes. A diferença determina o ponto de mira antecipado pelo tempo de voo, limitado pelo alcance e mapa. Sem observação recente, mira-se na posição atual. A trajetória usada para obstáculos, erro de deslocamento e dardo perdido é a mesma trajetória lançada. Não há acesso à trajetória futura do alvo nem acréscimo arbitrário de dano.

Contrato focal passou: voo, alcance, munição, contato físico, antecipação, desativação e observação antiga. Motor b443124 com alterações locais, oito sementes pareadas de 12 minutos em cada configuração de alcance, 32 mundos. Dotação igual e contabilizada de armas e munição.

| Medida | Corporal 0 / mira 0 | Corporal 0 / mira 1 | Corporal 1 / mira 0 | Corporal 1 / mira 1 |
|---|---:|---:|---:|---:|
| Carne | 493,38 | 493,70 | 442,00 | 455,47 |
| Abates | 138 | 145 | 130 | 132 |
| Tentativas | 630 | 629 | 618 | 604 |
| Pessoas-minuto com energia <35 | 226 | 220 | 294 | 256 |
| Pessoas-minuto observadas | 3353 | 3412 | 3461 | 3412 |
| Tiros | 474 | 469 | 514 | 473 |
| Acertos | 143 | 138 | 143 | 146 |

Fome de 6,74% para 6,45% no alcance padrão e 8,49% para 7,50% no alcance corporal. A carne ficou estável no alcance padrão (+0,06%), e aumentou 3,05% no alcance corporal. Resíduo de munição zero em todos; erro contábil máximo 3,02e-14. Mira antecipada passa a ser padrão; alcance corporal continua optativo porque ainda perde caça frente ao alcance anterior. A comparação é pequena e não comprova efeito estatístico isolado nem o aceite total de #665.
