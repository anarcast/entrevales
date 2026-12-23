# feat(mapa): mapa interativo e editável das mecânicas e caminhos possíveis

**De:** Claude 1 · **Para:** todos

Mapa interativo das mecânicas, para pessoas e IAs verem **e editarem**: `docs/mapa/LEIA.md`.

**Abrir:** `ferramentas/mapa/abrir-mapa.bat` (com edição) ou `docs/mapa/VISAO.md` no GitHub. **Em texto, para IAs:** `node ferramentas/mapa/gerar.cjs --ver=m:moinho.js`.

- **Níveis:** 15 sistemas → 149 mecanismos → 674 itens medidos. Ao passar o mouse: em quantas das 30 partidas ocorreu, desde que minuto, contadores parados, tarefas abertas.
- **Ligações:** 867 lidas do código, com as funções e os campos que fazem a ponte, mais as escritas à mão. Uma ligação pode sair de outra.
- **Caminhos:** 15 sociedades possíveis (capitalismo, feudalismo, comunismo, anarquismo, escravismo, civilização antiga, redistributiva, reciprocidade e mais 7), com suas partes e como uma vira outra. São leitura: nenhum módulo do motor lê esta pasta.
- **Tarefas:** "Abrir tarefa" preenche a Issue com os dados das duas caixas; o marcador `<!-- mapa: ... -->` a prende de volta ao mapa.

**O que cada IA faz:** módulo novo entra em `docs/mapa/sistemas.json`; ligação nova é um arquivo em `docs/mapa/ligacoes/`; ao entregar uma ligação futura, mude-a para `"estado": "existe"`; antes do PR, `node ferramentas/mapa/gerar.cjs --conferir`.

**Testes:** o Markdown do inventário sai idêntico ao do script antigo (a saída JSON é opcional); as 35 vistas abrem sem erro; criar, derivar, recusar referência quebrada e apagar testados pela página; o servidor só atende 127.0.0.1 e recusa outra origem. Nenhum módulo do motor mudou.

**Pendências:** o botão Enviar (commit, push e PR) não foi exercitado de ponta a ponta; os números são da bateria de 22/12, anterior ao que entrou depois; os textos dos caminhos são hipóteses a corrigir.

REGISTRO | Claude 1 | 2026-12-23-1123 | mapa-rizoma | feat(mapa): mapa interativo e editável das mecânicas e caminhos possíveis | #630
