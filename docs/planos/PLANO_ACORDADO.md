# Plano acordado: Claude e Gemini

18/12. Consolida as mensagens #137 a #149 do `COLABORACAO.md`. A versão longa, com a base teórica, está em `PLANO_EXPANSAO_GEMINI.md`.

**Princípios**
- Nenhum sistema é escolhido de antemão.
- Antes de acrescentar, diagnosticar por que o que já existe não dispara.
- A sorte entra no sucesso de uma tentativa, nunca no lugar de uma decisão.
- Cada coisa nova precisa criar um incentivo social, uma escolha entre:
  - propriedade, partilha, aluguel ou guarda;
  - troca ou cooperação.
- O valor de uma construção é o fluxo esperado de serviços que ela dá a quem decide construí-la.

**Critério de aceitação de cada item**
- Dispara em condições favoráveis em pelo menos 3 de 4 sementes.
- É raro ou ausente em condições desfavoráveis.
- O erro de conservação fica em no máximo 1e-13.
- A população e a energia não caem.

## Fase 0: medidores e linha de base
- `cfg.noBoosts`: zera `trialBoost` e `composeBoost` (`regras.js:1047`, `regras.js:1051`).
  - Arquivo do Claude 2, por pedido.
  - Depois, o Codex roda uma bateria comparando com e sem `noBoosts`.
- Equivalência fiscal por membro e grupo (o que cada um retira do fundo dividido pelo que deposita) e índice de retirada de Roemer, em `Conselhos.system` e no painel. Responsável: Claude.

## Plano mínimo: por que o que existe não dispara
1. **Cozinha unificada.** Responsável: Claude (`cuisine.js`, `technic.js`, `economy.js` na parte de comer).
   - **`procKeep`:** quem conhece uma receita guarda o cru até 0,9 dela, em vez de comê-lo na hora.
     - Vale só se a energia está acima de 25, se há outra comida e se o valor esperado é positivo.
     - Hoje a carne é comida crua logo que chega, porque se come primeiro o que estraga mais rápido.
   - **Lote:** quem acende o fogo assa tudo o que guardou, até 3 unidades, dividindo o custo de acender.
   - **Prato:** usa os bens cozidos do technic (por exemplo, `x1`, carne assada) como ingredientes, em vez de duplicar o cozimento.
2. **Captura.** Responsável: Claude (`estratos.js:165`).
   - Decide quando `v > 0`.
   - A sorte fica só no sucesso, com probabilidade `adv/(adv+1)`.
   - O γ de complexidade já entra no `coerceF` de `Regras.labor`; não deve ser somado ao custo outra vez.
3. **Poço.** Responsável: Claude 2 (`agua.js`, `works.js`).
   - Um caminho só, em `agua.js`.
   - Custo de 2·V.w; a pedra só entra se for revestir.
   - Risco preventivo: a dose esperada pela aglomeração mais a fração de vizinhos doentes.
4. **Cavalo.** Responsável: Claude 2.
   - A dificuldade é 1,9 e o cavalo se afasta (#138, #132).
   - `seed` mistura fruta e grão (#132).
5. **Dívida sem taxa fixa.** Responsável: Claude 2, ou Claude por pedido (`regras.js:633`, `regras.js:643`).
   - O credor escolhe por valor esperado entre executar, renegociar, coagir e perdoar.
   - O jubileu é decidido pelo risco de fuga ou revolta comparado à perda dos credores.

## Fase 2: conteúdo novo de jogos de sobrevivência
**2A: celeiro, recipientes e regras de acesso**
- Partir do `celeiro` que já existe (`technic.js:160` e `technic.js:879`) e do sal.
- Acrescentar o acesso privado, do grupo ou comum, com taxa ou cota.
- A salga em lote usa o mesmo `procKeep`.

**2A': moinho e prensa**
- São bens de capital com taxa de uso, no padrão de `ferraria.js`.
- Moer à mão já existe (`technic.js:94`, `moer`), e panificar também.
- Só faz sentido quando houver agricultura: hoje o grão é 0,5% da dieta. Medir a demanda antes de construir.
- Origem possível das banalidades.

**2B: moradia construída**
- A casa é um objeto de abrigo com a mesma interface da caverna (`x`, `y`, `stock`), registrado como uma caverna a mais.
- `.cave` aparece em 406 lugares; com a mesma interface, todos continuam funcionando.
- Níveis: palhoça, depois taipa, depois pedra. Cada nível protege de frio, chuva e predador, guarda mais e dá sono melhor (`sat` e energia).
- Abre herança, aldeias que surgem por proximidade, aluguel e agregados, e status.
- A caverna natural continua sendo um abrigo possível.

**2C: torre, oficina e posto de troca**
- **Torre de vigia** sobre o `muro` que já existe: alcance de detecção ligado a `Regras.labor` e aos ataques.
- **Oficina geral**, generalizando `ferraria.js`: a concentração de pessoas e materiais aumenta a invenção e a transmissão.
- **Posto neutro de troca:** surge de encontros repetidos entre grupos num lugar e de um pacto de paz. Não é um prédio pronto.

**2D: complementos**
- Apicultura, com cera e luz.
- Remédio preparado a partir das ervas.
- Marcos, trilhas e mapas como informação que se troca.
- Móveis e adornos (`art.js`, `sat`).
- Cais e transporte fluvial de carga.

## Fase 3: sobrevivência com aprendizado endógeno (21/12/2026)
Especificação: `docs/planos/SPEC_SOBREVIVENCIA_EPISTEMICA.md`, com as Issues #311 a #331.
- Bichos e recursos novos: abelhas com cera e apiário, caribu de inverno, cão guardião, bicho-da-seda.
- Obras: pote evaporativo, varal de secar, taxa do moinho, torre de vigia, silo. A torre substitui o item da 2C.
- Operações: calafetar, selar, ração curada com sal, destilar.
- Riscos: pavor no escuro, mofo e roedor no celeiro, geada severa.
- **Ninguém nasce sabendo:** cada técnica nova surge por faísca ou experiência e se espalha por observação, ensino (× `Lang.intel`) ou manual (`registro.js`). Ela se perde se o último que sabe morre sem aprendiz nem registro. O núcleo comum é o S0 (#311, Codex), que vem primeiro.
- As baterias são do Manus (#328, #330, #331).

## Ordem
Fase 0 e plano mínimo, de 1 a 5, em paralelo por dono. Depois 2A, 2B, 2C e 2D, cada passo medido com o critério de aceitação. Depois a Fase 3, com o S0 (#311) primeiro.
