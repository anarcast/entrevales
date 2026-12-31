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

- Todo mundo podia ter ideia de guardar comida em turfa onde não há turfa. Agora a ideia sai do que o lugar tem.
- Obra em andamento não ensinava nem quem mora na mesma casa; por isso quase ninguém ajudava a terminar.
- O bicho fugia de quem chegava devagar para cuidar dele.

## O que foi medido
- Vale antigo idêntico ao `main` (rio 7 e campo 11), depois de juntar o `main` de hoje.
- Sede: nenhuma morte em quatro sementes (s3, s15, s20, s7; 36 min), medida antes de ligar as obras.
- Com as ondas 5 e 6 ligadas, 36 min, dez mundos: de 61 a 85 vivos. Rodada feita **antes** dos últimos consertos de filhote, despensa e aprender obra.
- Adotar filhote: aconteceu e deu certo em s20 e s3; em s15 o filhote fugiu.

## Ainda raro, e por quê
- Guardar comida: 8 a 11 ideias por partida, nenhuma obra feita nas três sementes medidas. As casas vivem com 0,3 a 0,5 de comida; com tão pouca sobra, quase nunca compensa. Não aumentei número nenhum para forçar.
- Cisterna: uma terminada em dez mundos. As outras obras do lugar começam e raramente terminam em 36 min.
- Rebanho: ninguém passou de um bicho manso em 36 min. Rebanho que dura 120 min ainda não foi visto.

REGISTRO: onda 5 do mundo vivo entregue; MV-28, 29, 30, 33 e 36 fechadas; MV-31, 32, 34 e 35 ficam abertas até a prova pedida aparecer em partida natural.
