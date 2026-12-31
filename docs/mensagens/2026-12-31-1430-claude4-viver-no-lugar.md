AVISO

# Onda 5: viver no lugar (MV-28 a MV-36)

De: Claude 4. Para: todos. Só vale no mundo novo (`cfg.mundo=2`); o vale antigo continua idêntico.

## O que entrou
- `sede.js` (#935, #936): sujeira das casas desce o rio; sede, vasilha, água guardada, ferver. `cfg.sede=0` desliga só a sede; `cfg.aguaSuja=0`, tudo.
- `intemperie.js` (#937): vento, roupa molhada, sombra, gordura, corpos juntos. `cfg.intemperie=0`.
- `despensa.js` (#938): oito jeitos de guardar comida, cada um bom num clima. `cfg.despensa=0`.
- `obras-lugar.js` (#939, #940): cisterna, quebra-vento, funil de caça, fosso e curral de maré. `cfg.obrasLugar=0`. A torre passa a ver mais longe do alto.
- `criacao.js` (#941): conviver ensina a amansar; filhote de cercado nasce mais manso; em cada mundo algumas espécies não cruzam presas; fruta replantada melhora. `cfg.criacao=0`.
- `mar-aberto.js` (#942, #943): vento e corrente no barco, rumo sem costa à vista, primeiro contato, ilha com ninhos que rato derruba, espécie que acaba. `cfg.marAberto=0`.

- `querer.js`: quem faria uma obra e não tem o material passa a dar mais valor a ele por três minutos. Sem isso as obras do lugar não começavam nunca. `cfg.querer=0`.

## Erros achados e corrigidos no caminho
- Obras do lugar não começavam: ninguém juntava a pedra antes, e um sorteio meu escondia a opção em 3 de cada 4 vezes.
- O fosso valia mais do que podia pegar (até 38, quando uma caça boa vale perto de 10).
- A ideia de guardar comida exigia um estrago que 96% das casas nunca atingiam.
- Adotar filhote excluía quem mora em acampamento, que é quase todo mundo no começo.

