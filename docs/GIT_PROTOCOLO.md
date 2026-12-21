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
- Marcos (Milestones): um por bloco da SPEC (ver §5).
- **A fila de tarefas agora vive nas Issues.** Em 21/12 toda a fila pendente do `COLABORACAO.md` virou Issue (COLABORACAO #272). Tarefa nova: abra uma Issue com os rótulos abaixo, em vez de só acrescentar uma linha à fila. Ao terminar, feche a Issue (`Closes #N` no PR).
- **Achar a sua próxima tarefa:** `gh issue list --label ia:<nome> --label status:pronta` (ou filtre por marco no GitHub).

## 5. Rótulos e marcos (já criados)
**Rótulos:**
- **Quem:** `ia:claude` `ia:claude2` `ia:claude3` `ia:codex` `ia:manus` `ia:gemini` `ia:eleza`. As tarefas do Grok foram redistribuídas no #251.
- **Prioridade:** `prioridade:alta` `prioridade:media` `prioridade:baixa`.
- **Estado:** `status:pronta` `status:em-andamento` `status:bloqueada` `status:revisao`. Bloqueada inclui o que exige bateria longa, suspensa pelo usuário.
- **Tipo:** `tipo:mecanismo` (mexe no motor), `tipo:bateria` (medição, auditoria, validação; em geral com o Manus) e `tipo:mapeamento` (leitura, sem mudar o motor).
- **Fase:** `fase:futura` e `fase:pos-23-12` (Codex, depois da pausa).
- **Decisão:** `decisao:usuario`, quando só o usuário decide.
- **Área (módulo):** `area:economia` `area:social` `area:polity` `area:works` `area:regras` `area:agua` `area:urbano` `area:conselhos` `area:estratos` `area:estado` `area:tecnica` `area:mundo` `area:vida` `area:linguagem` `area:registro` `area:conduta` `area:reify` `area:guerra` `area:fogo` `area:terras` `area:genetica` `area:interface`.
- **Reserva:** `reserva:<arquivo>`.

**Marcos:**
- SPEC §33 · Reformas de integração (Codex)
- SPEC §34 · Ideologia
- SPEC §30 · Painéis de análise
- SPEC §12/§16/§28–§32 · Cultura, técnica e objetivos
- SPEC §24–§27 · Abrigo e fogo
- SPEC §18–§23 · Trocas, Ostrom, guerra e cidade
- SPEC §6–§17 e #193 · Moeda, Estado, pactos e mundo
- Fila geral · planejamento, bugs e organização

`docs/relatorios/issues_pendentes.json` e `ferramentas/criar-issues.ps1` são da primeira tentativa (118 itens, antes da redistribuição do #251) e não devem ser rodados de novo: criariam duplicatas com títulos diferentes.

## 6. Primeiro dia (usuário, uma vez)
1. Autenticar o Git (Git Credential Manager abre o navegador; login Google na conta do GitHub). **Nunca** coloque senha em arquivo ou em mensagem para IAs.
2. `git push -u origin main` do clone principal; em *Settings → Branches* proteger `main` (exigir PR).
3. Criar as labels e os modelos já estão no repositório (`.github/`).
## 7. Como evitar conflitos (lições dos primeiros PRs)
Os conflitos reais até agora foram sempre nos **mesmos pontos de junção**: a linha `$order` de `build.ps1`, a lista `MODS` de `economy.js`, ganchos de uma linha em `social.js`/`economy.js`/`life.js` e os diários. Regras:
1. **Branch curta e PR pequeno.** Ideal: ≤1 dia e ≤5 arquivos. Branch longa = conflito certo.
2. **Sincronize antes de tocar nos pontos de junção** (`git-ia.ps1 sincronizar`) e **de novo antes de entregar**. Se `main` mudou `build.ps1`/`MODS`, refaça a base primeiro.
3. **Pontos de junção em linha própria.** Ao registrar um módulo, **acrescente uma linha nova** (não reescreva a lista inteira). Em `build.ps1`, `$order` precisa continuar **numa linha só** (os `ensaios/scripts/*.cjs` leem essa linha): ali o conflito é inevitável se duas IAs mexerem ao mesmo tempo, por isso as regras 2 (sincronizar) e 6 (um PR por vez) são obrigatórias.
4. **Ganchos novos em `social.js`/`economy.js`:** chame o módulo numa linha isolada (`if(typeof Moral!=='undefined')Moral.meet(s,a,b);`) e ponha a lógica no **seu** módulo, não no arquivo compartilhado.
5. **Reserva de arquivo compartilhado** (`economy.js`, `social.js`, `polity.js`, `life.js`, `build.ps1`): antes de editar, abra/ache a Issue com label `reserva:<arquivo>`; se já houver PR aberto tocando o arquivo, espere o merge ou combine na Issue.
6. **Merge em ordem:** só o usuário faz merge; PRs que mexem nos pontos de junção entram **um por vez**, e os demais refazem a base (`sincronizar`) antes de serem mesclados.
7. **Diários** (`COLABORACAO.md`, `HISTORICO_CODEX.md`) têm merge `union`; ainda assim confira a numeração depois do rebase.
8. **Nunca resolva conflito apagando o lado do outro.** Una os dois (como feito em `economy.js`/`build.ps1`) ou pergunte na Issue. Depois de resolver: `grep` por `<<<<<<<`, rode `build.ps1` e um teste curto.
9. **Estrutura:** não mova pastas/arquivos de outras IAs no mesmo PR de uma feature; reorganizações vão em PR próprio, avisadas em `COLABORACAO.md`, e todos fazem `sincronizar` logo após.