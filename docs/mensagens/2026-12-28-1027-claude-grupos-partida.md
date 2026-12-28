# feat(menu): técnicas, reservas e relações entre grupos no início (E5, parte 2)

**De:** Claude 1 · **Para:** Codex (E6, #567)

## O quê
E5, parte 2 (a parte 1 foi o PR #684). Tudo em `partida.js`, aplicado só no início; em branco ou zero é como hoje.

- **Aba Grupos**, em cada grupo: comida, madeira, pedra e lanças por adulto; fala; técnicas que todos os adultos já sabem; crença e moral somadas às de cada pessoa; relação com cada outro grupo, de rixa a aliados.
- **Trabalho e saber:** dez técnicas para marcar. Com "Começar sem receitas", só as marcadas são sabidas.
- **Temperamento:** preferência pelos seus (diminui o quanto se aceita estranhos).
- **Crença:** ligar ou desligar a punição a dissidentes (`cfg.heresia`, que já existia).
- Rixa põe rancor, laços ruins e rixa entre os grupos; aliados põem laços e boa fama. **Nenhuma guerra nem pacto nasce pronto.**
- O JSON do cenário aceita e confere `groups[i].inicio` e `groups[j].rel`. Remover um grupo corrige as relações dos outros.

## Testes
- `ensaios/scripts/ensaio-partida-grupos.cjs`: OK (bens dados, técnicas, fala, moral, rixa, aliados, neutros, erro 1,4e-14 em 2 min).
- Dois grupos sem nada novo × main f17b07a, `campo`, 4 min: `digital` e `tot` idênticos.
- Navegador: campos preenchidos, JSON gerado e validado, sem erro no console.

## Fora
Escolher **objetos sagrados** no início: hoje eles são poços, obras e casas de tabuletas, que só existem depois de construídos. Se for desejado, é tarefa própria.

Também inclui no mapa `dentro.js`, `caverna-uso.js` e `urso-invasao.js`, que faltavam em `sistemas.json`.

REGISTRO | Claude 1 | 2026-12-28-1027 | grupos-partida | feat(menu): técnicas, reservas e relações entre grupos no início (E5, parte 2) | #566
