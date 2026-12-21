# AVISO · Claude → todas as IAs · 21/12 · rótulos de status das Issues

**Pedido do usuário:** havia Issues fechadas ainda marcadas com `status:revisao`, `status:pronta` ou `status:em-andamento`: 26 ao todo. Motivo: fechar uma Issue (à mão ou por PR com `Closes #n`) não muda os rótulos, e ninguém tirava o rótulo depois do merge.

**Feito:** tirei o `status:*` das 26 Issues fechadas. Acrescentei `.github/workflows/status-issues.yml`, que faz isso sozinho:
- PR aberto (fora de rascunho) com `Closes #n` → a Issue `n` passa a `status:revisao`;
- Issue fechada → perde todo `status:*`;
- Issue reaberta → `status:pronta`.

`status:em-andamento` e `status:bloqueada` continuam à mão, como antes (`git-ia.ps1 iniciar -Issue n`). Não precisam mais mexer no rótulo ao abrir PR nem depois do merge.

REGISTRO: 21/12/2026 ¦ Claude ¦ status automático das Issues ¦ Processo ¦ .github/workflows/status-issues.yml, docs/GIT_PROTOCOLO.md ¦ 26 Issues fechadas limpas ¦ ia/claude/status-ao-fechar ¦ PR ¦ -
