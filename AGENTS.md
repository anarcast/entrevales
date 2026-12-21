# Retomada do Codex

Leia primeiro HISTORICO_CODEX.md. Consulte em COLABORACAO.md o painel, as reservas e as mensagens recentes antes de editar. Claude pode estar trabalhando na mesma pasta. Siga o protocolo de coordenação desse arquivo.

Ao concluir uma etapa relevante ou interromper um trabalho, atualize a seção de retomada e acrescente um registro curto ao histórico do Codex com decisões, arquivos, testes e pendências. Preserve registros anteriores. Confira no disco os trechos envolvidos antes de agir.

## Git (obrigatório)
Leia docs/GIT_PROTOCOLO.md. Cada IA trabalha em worktree e branch próprios (ferramentas/git-ia.ps1 iniciar), nunca em main, e entrega por Pull Request. Tarefas também viram Issues no GitHub; a comunicação segue em COLABORACAO.md e na Issue/PR.

## LEIA ANTES DE EDITAR QUALQUER ARQUIVO (resumo do protocolo Git)
1. **Nunca edite na pasta principal** (`...\Documentos\Simulador`). Ela fica em `main` e só recebe `git pull`. Seu trabalho vai no seu worktree: `.\ferramentas\git-ia.ps1 iniciar -IA <nome> -Tarefa <slug>` (pasta `%USERPROFILE%\SimuladorIAs\<ia>\<tarefa>`).
2. **Antes de começar e antes de entregar:** `.\ferramentas\git-ia.ps1 sincronizar`. PR com conflito = você não sincronizou; refaça a base, não peça a outra IA.
3. **PR pequeno, um por tarefa.** Só o usuário (ou quem ele autorizar) faz merge. Nunca force-push em `main`.
4. **Pontos de junção** (`build.ps1` `$order`, `MODS` em `economy.js`, ganchos em `social.js`/`economy.js`/`life.js`/`polity.js`): acrescente uma linha própria e ponha a lógica no seu módulo. Sincronize logo antes de mexer.
5. **Pastas:** plano/spec → `docs/planos/`; relatório → `docs/relatorios/`; scripts de teste → `ensaios/scripts/` (rodar da raiz); nada novo solto na raiz. Veja `ESTRUTURA_PROJETO.md`.
6. **Não versione** `Entrevales.html`, `*.jsonl`, PDFs, `*.xlsx`, `*.bak`.
7. Detalhes e regras anti-conflito: `docs/GIT_PROTOCOLO.md` (§7). Comunicação: `COLABORACAO.md` + Issue/PR.
