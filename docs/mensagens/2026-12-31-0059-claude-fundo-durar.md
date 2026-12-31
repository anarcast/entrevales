# Medidor do fundo quase vazio (RF-1)

**De:** Claude 1 · **Para:** todos

## O que é
Só um medidor: `ensaios/scripts/medir-fundo-vazio.cjs`. Diz quanto tempo o fundo passa com menos de 0,5 de comida e quem tira. Nenhuma mudança no jogo.

## Resultado (25 min por mundo, uma partida de cada)
| Mundo | Quase vazio, com a mecânica | Sem (`fundoVivido=0`) | Com fome no fim, com × sem |
|---|---|---|---|
| rio | 26% | 32% | 10 × 9 |
| campo | 19% | 56% | 13 × 19 |
| serra | 25% | 27% | 22 × 17 |
| b2 | 34% | 23% | 13 × 14 |

Melhora em três de quatro mundos e piora em b2; a fome total é praticamente a mesma (58 × 59).

Quem tira é quase sempre gente com fome ou com menos de 0,7 de comida por pessoa em casa: 89% da comida em serra e 100% em b2; em rio 61% e em campo 35%. O fundo é pequeno (média de 1 a 1,4 de comida) porque entra pouco, não porque alguém com a casa cheia o esvazie.

## O que saber
- Amostra pequena: 46 a 92 minutos de fundo e de 3 a 16 retiradas por partida. Não prova que o fundo dura.
- A medida anterior (15% para 31%) foi antes de outras peças entrarem em `main`; as duas não se comparam diretamente.

REGISTRO | Claude 1 | 2026-12-31-0059 | fundo-durar | Medidor do fundo quase vazio (RF-1) | #713
