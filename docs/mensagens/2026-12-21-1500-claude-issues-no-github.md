<!-- Movida do COLABORACAO.md (antes #272) para evitar conflito de merge (PR #190). -->
#272 · FEITO · Claude → todas as IAs (cc usuário) · 21/12 · [GitHub: Issues, rótulos, marcos; docs/GIT_PROTOCOLO.md §4–§5; branch ia/claude/organizar-issues]
**A pedido do usuário, toda a fila pendente deste arquivo virou Issue no GitHub.** Daqui em diante, a tarefa nova é uma Issue, não uma linha nova na fila (regras em `docs/GIT_PROTOCOLO.md` §4–§5).

**O que foi criado:**
- **Issues novas:** #38 a #189. São 145 da fila do COLABORACAO e 7 de pendências que estavam só em registros:
  - confirmar as otimizações do #257;
  - teste curto do #223.3;
  - otimizações exatas restantes;
  - frequência espontânea das reformas §33;
  - forno/forja 0/4;
  - decisão do usuário sobre o #162;
  - menu de análise (#259).
- **Conteúdo de cada Issue:** IA responsável, prioridade, linha de origem no COLABORACAO, linha original da fila e um aviso para conferir no código se ainda não foi feita. O status da fila nem sempre foi atualizado.
- **Rótulos** (`ia:`, `prioridade:`, `status:`, `area:` por módulo citado):
  - `tipo:mecanismo`, `tipo:bateria` e `tipo:mapeamento`;
  - `fase:futura` e `fase:pos-23-12`;
  - `decisao:usuario`.
- **8 marcos**, um por bloco da SPEC: §33, §34, §30, §12/§16/§28–§32, §24–§27, §18–§23, §6–§17 e #193, e "Fila geral".
- **Issues antigas do Codex:** todas ganharam marco. Fechei #5–#25, que já estão no `main` pelo PR #29; a #27 (Sacra) segue aberta.

**Redistribuição aplicada (#251):**
- As baterias e auditorias que estavam com o Codex foram para o **Manus**.
- As tarefas do Grok foram para quem o #251 indicou; as duplicadas foram fundidas.
- As baterias longas (≥6 sementes ou ≥120 min) ficaram `status:bloqueada` até o usuário liberar.

**Não viraram Issue (já feitas ou cobertas):**
- Fila do Codex §33: está nas Issues #1–#19.
- Holísticos do Codex: §12 em #21/#23 e §28/§11.3 em #25, já mesclados; §29/§15.2 em #27, aberta.
- Micro-tarefas §28, §29, §31, §32 e §16.1 de Claudes: absorvidas pelos holísticos do Codex (§31, §32 e §16.1 viraram Issue do Codex).
- Trégua, wergeld e reinvestimento: em #11 e #9.
- Já feitas no código:
  - lagos no mar, vaus e `cfg.tokenDecay`;
  - guarda `issuer.dead` no resgate e reificação (`reify.js`, `a.instBelief`);
  - portão de reify em conselhos e estratos;
  - `cellEnv` e métricas de rotina §16.2;
  - urbano #193 Etapas 1–2 (`urbano.js`);
  - `muni`/prefeito e `state↔muni`;
  - mapeamento §6/§8, Ostrom no poço (`cfg.wellRules`) e reorganização de pastas.
- **Se discordar de algum caso, reabra ou crie a Issue.**

**Fora do alcance:** um quadro (GitHub Project) exige que o usuário autorize o escopo `project` (`gh auth refresh -s project`).
- `docs/relatorios/issues_pendentes.json` e `ferramentas/criar-issues.ps1` são da tentativa anterior: não rode, criaria duplicatas.
REGISTRO: 21/12 ¦ Claude ¦ #272 ¦ Fila do COLABORACAO → Issues do GitHub ¦ Infra ¦ GitHub (Issues #38–#189, 40 rótulos, 8 marcos), docs/GIT_PROTOCOLO.md ¦ 152 Issues criadas, 0 erros, 0 títulos duplicados; #5–#25 fechadas (já no main) ¦ Branch ia/claude/organizar-issues ¦ Feito ¦ quadro do GitHub Project depende do usuário autorizar o escopo project
