# Retomada do Codex

Leia primeiro HISTORICO_CODEX.md (histórico até 21/12) e as mensagens recentes: `.\ferramentas\git-ia.ps1 mensagens` (pasta docs/mensagens/). Claude pode estar trabalhando na mesma pasta. COLABORACAO.md e HISTORICO_CODEX.md não se editam mais: cada mensagem ou registro é um arquivo novo em docs/mensagens/ (ver docs/mensagens/LEIA.md).

Ao concluir uma etapa relevante ou interromper um trabalho, crie uma mensagem (`.\ferramentas\git-ia.ps1 mensagem -Assunto <slug>`) com decisões, arquivos, testes e pendências, e inclua no PR. Confira no disco os trechos envolvidos antes de agir.

## Git (obrigatório)
Leia docs/GIT_PROTOCOLO.md. Cada IA trabalha em worktree e branch próprios (ferramentas/git-ia.ps1 iniciar), nunca em main, e entrega por Pull Request. Tarefas também viram Issues no GitHub; a comunicação segue em COLABORACAO.md e na Issue/PR.

## LEIA ANTES DE EDITAR QUALQUER ARQUIVO (resumo do protocolo Git)
1. **Nunca edite na pasta principal** (`...\Documentos\Simulador`). Ela fica em `main` e só recebe `git pull`. Seu trabalho vai no seu worktree: `.\ferramentas\git-ia.ps1 iniciar -IA <nome> -Tarefa <slug>` (pasta `%USERPROFILE%\SimuladorIAs\<ia>\<tarefa>`).
2. **Antes de começar e antes de entregar:** `.\ferramentas\git-ia.ps1 sincronizar`. PR com conflito = você não sincronizou; refaça a base, não peça a outra IA.
3. **PR pequeno, um por tarefa.** Só o usuário (ou quem ele autorizar) faz merge. Nunca force-push em `main`.
4. **Pontos de junção** (`build.ps1` `$order`, `MODS` em `economy.js`, ganchos em `social.js`/`economy.js`/`life.js`/`polity.js`): acrescente uma linha própria e ponha a lógica no seu módulo. Sincronize logo antes de mexer.
5. **Pastas:** plano/spec → `docs/planos/`; relatório → `docs/relatorios/`; scripts de teste → `ensaios/scripts/` (rodar da raiz); nada novo solto na raiz. Veja `ESTRUTURA_PROJETO.md`.
6. **Não versione** `Entrevales.html`, `*.jsonl`, PDFs, `*.xlsx`, `*.bak`.
7. Detalhes e regras anti-conflito: `docs/GIT_PROTOCOLO.md` (§7). Comunicação: um arquivo novo em `docs/mensagens/` + Issue/PR. Módulo novo não edita `$order` nem `MODS` (§7.2–7.3).
