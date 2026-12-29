# Codex — RF-3 #715, escrever e ler relatos

Depende do PR #811 (RF-2). Enquanto ele não entra, a chave escritaRelatos permanece inativa em execução por falta de Relatos. Interface conferida diretamente com a implementação da branch de RF-2.

- EscritaRelatos: leituras presenciais de talhas/censos por qualquer adulto, livro por quem tem escrita e nível de linguagem suficiente, leitura em voz alta pelo letrado para ouvintes presentes com inteligibilidade. Relato guarda data e autor da observação, autoria e data do suporte, via e conteúdo. Um documento velho não substitui memória nova.
- Conhecimento: talha salva também relatos de estoque que o autor tem, além das contribuições. Livro copia o relato pessoal, sem consultar estoque remoto; contas de outros só ficam no registro se participaram perto do autor. Material e vida útil continuam em Knowledge.record.
- Valor de escrever/ler nasce de perdas pessoais em retiradas/pedidos e disputas vividas; público provável e viagem poupada pesam nas escolhas. Sem bônus fixo da contagem de livros em Conselhos.capacity quando a peça está ativa.
- Chave escritaRelatos=0 preserva os caminhos de escrita e o bônus de capacidade anteriores. Módulo auto-incluído; hooks curtos em economy/polity; menu de conhecimento.
- node --check nos seis JS, git diff --check, build.ps1. Contexto funcional isolado (sem rodar motor) com a API de RF-2 conferiu talha, leitura com escrita, voz alta, data/fonte do relato e chave desligada. Nenhuma simulação ou bateria executada. Aceite quantitativo natural e conservação ainda dependem das medições autorizadas.