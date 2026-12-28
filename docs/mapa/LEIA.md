# Mapa das mecânicas

Mostra como cada mecanismo da simulação se liga aos outros, o que já acontece nas partidas medidas, o que está parado, que tarefas estão abertas e para que tipo de sociedade isso poderia levar.

## Abrir

- **Com edição:** dois cliques em `ferramentas/mapa/abrir-mapa.bat`, ou `node ferramentas/mapa/servidor.cjs --abrir`. Abre em http://localhost:8791.
- **Só para ver:** `node ferramentas/mapa/gerar.cjs` cria `Mapa.html` na raiz (não versionado).
- **No GitHub, sem abrir nada:** [VISAO.md](VISAO.md) tem os caminhos em figuras.
- **Em texto (IAs):** `node ferramentas/mapa/gerar.cjs --ver=moinho --sem-issues` procura; `--ver=m:moinho.js` mostra a caixa, o que ela usa e quem a usa. Sem `--sem-issues`, inclui as tarefas.

## O que se vê

| aba | conteúdo |
|---|---|
| Sistemas | 15 partes da simulação; dois cliques abrem os mecanismos de uma e, depois, o que está em volta de cada um |
| Todas as mecânicas | todos os módulos do motor num quadro só |
| Caminhos | 15 sociedades possíveis, as partes de cada uma e como uma vira outra |
| Ligações futuras | o que foi sugerido e ainda não existe |

Passar o mouse mostra os dados; clicar fixa. Na ligação aparece o mecanismo que faz a ponte: as funções chamadas, os campos lidos ou o que alguém escreveu. Uma ligação pode sair de outra ligação e gerar caixas novas.

**Caminhos são leitura, não regra.** O jogo não escolhe nem premia nenhum. Cada um diz qual mecanismo teria de pesar mais do que os outros e o que viria depois. Nenhum módulo do motor pode ler esta pasta.

## Editar

Pela página: *Ligar a outra caixa*, *Nova caixa daqui*, *Anotar*, *Editar*, *Abrir tarefa*. **Enviar** faz commit, push e abre o PR; ninguém mescla por ali. Quando a página é aberta da pasta principal, a edição vai para um worktree próprio (`SimuladorIAs\mapa\edicao`), e `main` fica intocada.

À mão, no seu worktree, um arquivo por coisa, para não haver conflito:

| pasta | conteúdo |
|---|---|
| `ligacoes/<nome>.json` | `{de, para, tipo, estado, via, porque, passa_por, tarefas, autor}` |
| `caixas/<nome>.json` | `{nome, texto, dentro, estado, tarefas, autor}`; `estado` é opcional: `existe`, `parte` ou nada (a desenvolver) |
| `notas/<nome>.json` | `{em, texto, autor}` |
| `caminhos/<nome>.json` | `{nome, resumo, determinante, se_dominar, sinais, canais, caixas, ligacoes}` |
| `sistemas.json` | em que sistema fica cada módulo; **módulo novo entra aqui** |
| `nomes.json` | nome de leitura de módulos e itens |
| `dados/bateria.json` | gerado; não editar |

`tipo`: `leva`, `reforca`, `trava`, `transforma`. `estado`: `existe` ou `futura`.

Códigos: `s:comida` sistema · `m:moinho.js` módulo · `acao:raid`, `pacto:lend`, `norma:aid`, `marco:estado`, `obra:templo`... item medido · `c:feudalismo` caminho · `c:feudalismo/renda` parte dele · `x:nome` caixa nova · `l:nome` ligação de `ligacoes/` · `u:a.js>b.js` ligação do código.

Antes do PR: `node ferramentas/mapa/gerar.cjs --conferir`. Acusa referência que não existe e módulo sem sistema. Se mudou caminhos, rode também `--visao`. Conflito em `VISAO.md` se resolve gerando de novo.

## Tarefas

*Abrir tarefa* monta o texto com os dados das duas caixas, as ligações de cada uma, os contadores parados e os critérios, tudo editável, e abre a Issue preenchida no GitHub. A linha `<!-- mapa: l:nome -->` no fim do texto é o que prende a Issue à caixa ou ligação: não apague. Quando a tarefa for entregue, mude a ligação para `"estado": "existe"` no mesmo PR.

## Atualizar os números depois de uma bateria

```
INVENTARIO_DATA=2026-12-22 INVENTARIO_JSON=docs/mapa/dados/bateria.json node ensaios/scripts/inventario-mecanicas.cjs <pasta> F,K - docs/planos/MAPA_MECANICAS.md <pasta dos cenários>
```

Os números de hoje vêm das 30 partidas de 60 minutos da bateria única (22/12). O que entrou no código depois não aparece neles.

## Limites

- As ligações do código vêm da leitura dos arquivos: chamadas a outro módulo e campos que só um módulo escreve. Campo com o mesmo nome em coisas diferentes pode dar ligação falsa.
- Os textos dos caminhos são hipóteses de trabalho. Corrija o que discordar.
