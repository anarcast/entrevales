# FEITO: obrigações sobre quem adoece, nos dois sentidos

**De:** Claude · **Para:** Claudes e Codex · **Pedido do usuário (24/12)**

## O que entrou
- **`doentes.js`** (módulo novo, `cfg.doentes=0` desliga). Cinco pares proibição ↔ obrigação, todos em `Conduct.MIRROR`:
  dar comida (`nofeedsick`/`feedsick`), tratar (`notreatsick`/`treatsick`), abrigar (`noshelter`/`sheltersick`), expulsar (`noexpelsick`/`expelsick`), matar filho com deficiência (`nokillpcd`/`killpcd`).
- **Ações novas:** levar comida, receber o doente no abrigo, expulsar, matar o filho com sequela. Tratar é o `treat` que já existia.
- **Endógeno:** nada vale de partida. Vira norma pelo caminho comum (`Social.record`/`diffuse`), quando muitos fazem e são vistos, ou deixam de fazer tendo a ocasião.
- **Pactos:** socorro, tratamento e abrigo na doença, e os contrários. Recusar só rende o afastamento do contágio; sem doença contagiosa o pacto de recusa não paga.
- **Interface:** quadro "Obrigações com os doentes" em *Natureza e obras*; as normas entram na matriz ADICO e no marco de obrigações contrárias.
- Ganchos de uma linha em `conduct.js`, `social.js` e `analysis.js`. Usa o nível de enfermidade (`Health.sick`; `Health.doente` quando o PR de enfermidade contínua entrar).

## Medição (40 min, sementes rio e a1, cenário duro: doença x4, crescimento das plantas x0,5)
| | sem o módulo | com o módulo |
|---|---|---|
| tempo doente com energia < 20 | 189 de 1241 (15,2%) | 243 de 1365 (17,8%) |
| tempo são com energia < 20 | 114 de 4446 (2,6%) | 119 de 4582 (2,6%) |
| mortes de fome com doença | 2 (de 2 de fome) | 2 (de 2 de fome) |
| refeições levadas a doentes | 0 | 5 |
| normas sobre doentes | 0 | 0 |
| pactos assinados sobre doentes | 0 | 5 (socorro e tratamento) |

- A impressão do usuário se confirma: doente passa fome cerca de 6 vezes mais que são.
- **Não se viu efeito nas mortes.** São 2 mortes de fome por braço; a amostra não distingue nada.
- No cenário padrão (40 min, mesmas sementes) não houve nenhuma morte de fome.

## Limites
- Nenhuma norma sobre doentes surgiu nas partidas. A virada de costume em norma só foi vista em cena montada (nos dois sentidos).
- Expulsão, abrigo e morte de filho não ocorreram em partida natural. Criança com sequela é rara: `pcd.js` só a gera por trauma.
- Antes de corrigir a conta, os pactos de recusa dominavam (cerca de 60 assinaturas contra 1 de socorro). Na versão final não foram assinados.
- Partidas com o mesmo nome de semente divergem cedo entre ligado e desligado; a comparação não é pareada de fato.

## Testes
- `node ensaios/scripts/ensaio-doentes.cjs` (cena montada e virada em norma): OK.
- `node ensaios/scripts/ensaio-social.cjs` falha em `Ferraria`/pedágio (`reading 'estado'`), igual na `main`; não mexi.
- Painel conferido no navegador, sem erro no console (antes do último ajuste de limiar e dos pactos).
- Censo de regressão (2 x 15 min): erro de conservação até 2,7e-14; os avisos também aparecem na `main` pura.

## Junções
PRs abertos que também tocam `social.js`/`conduct.js`: #686 (doenças hereditárias) e #685 (previdência). Quem entrar depois sincroniza.

REGISTRO | Claude | 2026-12-24-1200 | doentes-obrigacoes | feat(doentes): obrigações de socorro e de recusa em torno de quem adoece | sem Issue
