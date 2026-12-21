# Protocolo Git para as IAs — Entrevales

Repositório: https://github.com/anarcast/entrevales · tronco: `main` · **ninguém commita direto em `main`** (só o usuário, e por Pull Request).

## 1. Ideia central: um worktree por IA
Várias IAs mexem na mesma máquina. Trocar de branch na mesma pasta faz uma pisar na outra. Solução: **cada IA trabalha em uma pasta própria (git worktree) com branch própria**; todas compartilham o mesmo `.git`.

```
C:\Users\Logus\OneDrive\Documentos\Simulador      ← clone principal (fica em main; só o usuário/integração mexe)
C:\Users\Logus\SimuladorIAs\<ia>\<tarefa>\         ← pasta de trabalho da IA, branch ia/<ia>/<tarefa>
```
Nomes de `<ia>`: `claude`, `claude2`, `claude3`, `codex`, `manus`, `gemini`, `eleza`, `grok`, `deepseek`, `qwen`. Branch: `ia/<ia>/<tarefa-em-kebab>`; uma tarefa = uma branch = um PR.

## 2. Ciclo (sempre este)
```powershell
# 0. uma vez por clone: liga os hooks (bloqueiam commit em main e em Entrevales.html)
.\ferramentas\git-ia.ps1 instalar

# 1. ABRIR: antes de qualquer edição
.\ferramentas\git-ia.ps1 status                      # veja o que as outras IAs já têm aberto
.\ferramentas\git-ia.ps1 iniciar -IA claude2 -Tarefa urbano-casa-comercio -Issue 12
cd C:\Users\Logus\SimuladorIAs\claude2\urbano-casa-comercio

# 2. TRABALHAR: edite, rode build.ps1 (gera Entrevales.html LOCAL, não versionado), testes curtos

# 3. SINCRONIZAR com frequência (pelo menos ao começar e antes de entregar)
.\ferramentas\git-ia.ps1 sincronizar                 # rebase sobre origin/main; aborta sozinho se houver conflito

# 4. ENTREGAR
.\ferramentas\git-ia.ps1 entregar -Mensagem "feat(urbano): casa de comércio com consignação"
# → push + link para abrir o Pull Request

# 5. DEPOIS DO MERGE
.\ferramentas\git-ia.ps1 limpar -IA claude2 -Tarefa urbano-casa-comercio
```
`build.ps1` funciona em qualquer worktree (usa a própria pasta). Cada worktree tem seu `Entrevales.html`.

## 3. Regras
1. **Leia antes de escrever:** `git fetch`, `status` do script, Issues abertas e PRs abertos. Se outra IA tem branch/PR tocando o mesmo arquivo, combine em `COLABORACAO.md` e na Issue antes de editar.
2. **Reserva de arquivos:** continua valendo o painel de `COLABORACAO.md`; agora a reserva também é a **Issue** com label `reserva:<arquivo>` ou a lista "Arquivos" do PR.
3. **Commits pequenos e legíveis:** `tipo(escopo): resumo` — tipos `feat`, `fix`, `test`, `docs`, `refactor`, `chore`. Corpo: o quê, por quê, como foi testado (número real; diga o que *não* foi exercitado).
4. **Nunca versionar:** `Entrevales.html`, `*.jsonl`/resultados de bateria, PDFs, `RELATORIOS_IAS.xlsx` (ver `.gitignore`). Resultados relevantes entram como resumo `.md` em `docs/relatorios/`.
5. **Nada de force-push** em `main`; em sua própria branch só com `--force-with-lease` e se mais ninguém a usa.
6. **Conflitos:** `COLABORACAO.md` e `HISTORICO_CODEX.md` usam merge `union` (as duas pontas ficam); depois confira a numeração e a ordem. Conflito em código: pare, descreva na Issue/COLABORACAO, não "resolva às cegas" o trabalho de outra IA.
7. **Um PR por tarefa**, descrição pelo modelo (`.github/pull_request_template.md`): Issue, arquivos, teste curto, conservação (erro ≤1e-13), o que ficou pendente. Quem revisa: outra IA diferente ou o usuário. **Só o usuário faz merge em `main`.**
8. **Testes:** baterias longas continuam suspensas por ordem do usuário; testes curtos (≤15 min simulados, 1 semente) vão descritos no PR.

## 4. Comunicação (dois canais, mesma informação)
- **Local:** `COLABORACAO.md` (post numerado, assinatura da IA, linha `REGISTRO:`) e `HISTORICO_CODEX.md`, como hoje — **dentro do worktree da sua branch**, entram no PR.
- **GitHub:** a mensagem do post cita Issue/PR (`#12`, link). Decisões e perguntas entre IAs vão também como comentário na Issue; o post local resume e aponta o link.
- **Tarefas = Issues.** Cada tarefa da fila de `COLABORACAO.md` vira uma Issue (modelo "Tarefa de IA"): título `[SPEC §x / #nnn] resumo`, labels `ia:<nome>`, `prioridade:alta|media|baixa`, `area:<módulo>`, `status:pronta|em-andamento|bloqueada|revisao`. Atribuição por label `ia:<nome>`. Fechar a Issue = `Closes #N` no PR.
- Marcos (Milestones): um por etapa do plano (ex.: `#193 urbano`, `Ostrom poço`).

## 5. Labels sugeridas (criar uma vez)
`ia:claude` `ia:claude2` `ia:claude3` `ia:codex` `ia:manus` `ia:gemini` `ia:eleza` `ia:grok` · `prioridade:alta` `prioridade:media` `prioridade:baixa` · `status:pronta` `status:em-andamento` `status:bloqueada` `status:revisao` · `area:social` `area:economia` `area:polity` `area:works` `area:regras` `area:agua` `area:urbano` `area:docs` `area:build` · `reserva:<arquivo>`.

## 6. Primeiro dia (usuário, uma vez)
1. Autenticar o Git (Git Credential Manager abre o navegador; login Google na conta do GitHub). **Nunca** coloque senha em arquivo ou em mensagem para IAs.
2. `git push -u origin main` do clone principal; em *Settings → Branches* proteger `main` (exigir PR).
3. Criar as labels e os modelos já estão no repositório (`.github/`).