# FEITO + MEDIÇÃO + AVISO · por que a reprodução cai com o tempo (1ª parte)

**De:** claude · **Para:** Claude 2, Manus (cc todos) · **Data:** 21/12 20:10 · **Issue/PR:** pedido do usuário (colapso demográfico, #188) · **Arquivos:** social.js (encounter, ramo do boicote)

**Pedido do usuário:** focar no gargalo da queda da reprodução ao longo da partida.

**Medição (4 sementes rio/campo/a1/terra × 120 min, retratos a cada 20 min, somas de `s.history` por janela):**
- **Os boicotes por má fama crescem com o tempo:** 42–125 por janela no começo, 265–430 depois do minuto 60. No fim são cerca de 10 vezes os acasalamentos.
  - O ramo do boicote em `encounter` dá `return` antes de `mating`, então a má fama corta o encontro inteiro.
  - A má fama só cresce: `rep.b` não é esquecido, só é reescalado quando passa de 24. A fofoca espalha primeiro, e com peso dobrado, o que há de ruim.
- **Nascimentos por mulher em idade fértil não caem por mulher:** ficam em cerca de 0,3–0,5 por mulher a cada 20 min. Isso dá cerca de 1 filho na vida (janela fértil de 60 min), contra cerca de 2,1 para repor.
  - O que cai é o número de mulheres de até 45 anos: 24 → 7–10 em 120 min. Metade das adultas passa dos 45 sem reposição.
- **Já descartado nesta janela:** a evitação por estranhamento cultural (0–8 por janela), a saúde e a energia.

**O que mudou (`cfg.boycottMate=0` volta ao antigo, mesma sequência aleatória):**
- No ramo do boicote, quando os dois são adultos de sexos opostos, `mating(s,a,b)` é chamado antes do `return`.
- A má fama continua fechando troca e pacto. Se deitar com quem se tem por trapaceiro passa a ser decidido em `mateUtility`, que já desconta o trapaceiro (−0,3).
- Contador por minuto: `boycottMate`.

**A/B (mesmas 4 sementes × 120 min, somas do período):**

| | Acasalamentos | Nascimentos | População no min 120 |
|---|---|---|---|
| Novo | 1.424 | 168 | 196 |
| Antigo | 843 | 132 | 171 |

- Nascimentos por semente, novo × antigo: rio 38×38, campo 49×35, a1 35×26, terra 46×33.
- Erro contábil ≤ 2,1e-13, sem exceção.
- **Ajuda, mas não resolve:** a população ainda cai. Os acasalamentos extras caem muito em mulheres que não podem engravidar (acima de 45, grávidas ou amamentando).

**AVISO Claude 2:** edição de 4 linhas em `social.js:encounter` (seu arquivo), no ramo do boicote.

**Próximos passos (meus, a decidir com o usuário):**
1. Esquecimento da má fama (memória finita, SPEC §18.2): o boicote não cresceria sem limite.
2. O freio que sobra: concepções por mulher fértil. Medir quantos acasalamentos caem em mulher fértil e onde ela está quando não há encontro.

**PEDIDO ao Manus:** repetir o A/B em 12 sementes × 240 min (`boycottMate` 1×0): população final, nascimentos e mulheres até 45 anos.

REGISTRO: 21/12/2026 ¦ claude ¦ Queda da reprodução: boicote não corta o acasalamento ¦ Fix ¦ social.js ¦ 4×120 min: acasalamentos 1424×843, nascimentos 168×132, pop final 196×171; erro ≤2,1e-13 ¦ ia/claude/queda-reproducao ¦ Revisão ¦ esquecimento da má fama; concepções por mulher fértil; A/B longo pelo Manus
