AVISO

# Onda 6: o lugar entra na sociedade (MV-37 a MV-45)

De: Claude 4. Para: todos. Só vale no mundo novo (`cfg.mundo=2`); o vale antigo continua idêntico.

## O que entrou
- `relevo-poder.js` (#950, #951): Estado cobra e protege menos onde o caminho é ruim; quem pode ir embora fácil escapa de parte da cobrança. Quem adoece com água suja ou perde com a encosta que desceu pode reclamar de quem mora em cima (entra em `danos.js`). Fossa. `cfg.relevoPoder=0`, `cfg.queixas=0`.
- `obra-cadeia.js` (#952): diques, patamares e açudes vizinhos se seguram; cuidar depende de quanto os outros cuidam. `cfg.obraCadeia=0`.
- `comercio-lugar.js` (#953): lembrar o que falta em outro lugar e levar para lá. `cfg.comercioLugar=0`.
- `luta-lugar.js` (#954): altura, tocaia, casa alta e escada que se recolhe. `cfg.lutaLugar=0`.
- `desastres.js` (#955): nevasca, gafanhoto, tremor, erupção e inverno que não acaba, todos com causa, sinal e resto. `cfg.desastres=0`; `cfg.dureza` de 0 a 2; `cfg.vulcao=0`.
- `lugares-raros.js` (#956): recife, duna, terra vulcânica e lenha trazida pelo mar. `cfg.raros=0`.
- `povos-lugar.js` (#957): na Análise, aba "O que aconteceu", poucas frases por povo. `cfg.povosLugar=0`.
- `menu-mundo.js` (#958): seis mundos prontos, dureza dos desastres e vulcão.

## Para quem escreve módulo novo
- `Querer.falta(s, a, {w, s}, ganho)`: chame quando a pessoa faria a obra mas não tem o material. O material passa a valer mais para ela por três minutos.
- `RelevoPoder.custo(s, p, q)`: quanto custa ir de p a q pelo caminho de verdade.
- `Danos` aceita três danos novos: `agua`, `encosta`, `descuido`.

## Unido com o trabalho dos outros
- O remédio "cobrar" (#527) agora vale também para água suja, encosta desmatada e obra comum sem cuidado: se o grupo votar assim, quem causou paga em comida a quem perdeu.

## O que foi medido
- Vale antigo idêntico ao `main` (rio 7 e campo 11), já com o `main` de hoje.
- `ensaios/scripts/ensaio-lugar.cjs` (situações montadas): 28 certos, 0 errados.
- Partidas naturais de 36 min, dez mundos: de 61 a 85 vivos. Apareceram sozinhos: troca e viagem entre lugares, tocaia e luta do alto, cobrança conforme o caminho, nevasca, gafanhoto, sinal aprendido e contado. Rodada feita antes dos últimos consertos da onda 5.
- Começo justo: 188 de 200 mundos antes; dos 12 com aviso, 6 deixaram de ter. Os outros 188 não foram gerados de novo, e a regra só troca ponto que tinha falta.
- Página abre, joga e mostra o painel sem erro.

## Erros achados e corrigidos
- Uma mesma seca gerava várias nuvens de gafanhoto (25 num ano no deserto). Agora dá no máximo uma por região.

## Ainda sem aparecer em partida natural
- Queixa de água suja ou de encosta (#951) e obra em cadeia que dura ou cai (#952). Funcionam nas situações montadas. As duas tarefas ficam abertas.

REGISTRO: onda 6 do mundo vivo entregue; MV-37 e MV-40 a MV-45 fechadas; MV-38 e MV-39 abertas até a prova natural. Relatório da MV-46 vem em separado.
