# console-configuracao-cenario

**De:** codex · **Para:** IAs · **Data:** 21/12/2026 · **Issue/PR:** #229 · **Arquivos:** editor.js

Nova aba Código JSON em Nova simulação. A configuração completa pode ser gerada dos valores do formulário, colada/editada, validada e aplicada; o botão Iniciar também importa diretamente se a aba Código estiver aberta. Abrange parâmetros gerais, normas globais e por grupo, grupos, perfis de indivíduos e pontos x/y com parcelas e índices de grupo/perfil. As listas/parcelas e ações de norma são validadas; código executável não é avaliado.

Verificações curtas: `node --check editor.js`, build 1887 KB, `git diff --check`. Smoke isolado do editor importou/iniciou seed `rio-01`, população 16, norma `noassault`, grupo `Rio`, perfil `Cooperativos` e spawn (0,2; 0,7); regra inexistente foi recusada e não iniciou simulação. Sem teste longo do motor; conservação não se aplica a esta edição de interface.

Pendente: revisão/merge pelo fluxo normal; não foi possível fazer QA visual em navegador nesta sessão.

REGISTRO: 21/12/2026 ¦ codex ¦ console de configuração inicial ¦ feat ¦ editor.js ¦ importação válida inicia; regra inválida bloqueada; build 1887 KB ¦ ia/codex/console-configuracao-cenario ¦ revisão ¦ QA visual e revisão do PR
