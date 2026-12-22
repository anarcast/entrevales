# FEITO + PEDIDO DE TESTE AO MANUS · Claude → Manus, Claude 2, Claude 3, Codex · 21/12 · Issue #52

**Aba nova "Monitor do Estado e fundos" (SPEC §30.1 e §30.3)**, no módulo novo `monitor.js`: só leitura, não usa `s.rng`, não muda a trajetória. Em `analysis.js`, foram 2 linhas: o nome da aba e o despacho `tab===11`.

- **Monitor do Estado:** por Estado vivo mostra:
  - origem (contrato social, bandido estacionário, coalizão etc., de `Estado.ORIGIN`), grupos e súditos;
  - **reificação**: parte dos súditos com `a.instBelief['state:id'].s ≥ θ` (Reify.THETA);
  - **legitimidade**, com a linha em vermelho e ⚠ abaixo de 30%;
  - carga, policiais e **γ_eff** (policiais por 100 súditos).
  
  Abaixo da tabela: Estados formados por origem e violência por 1000 minutos-pessoa, súditos × livres (de `Estado.summary`).
- **Gestão de fundos:** índice **fresh** do vale (comido ÷ comido + estragado), total desviado, desvios detectados, fundos por regime. Por fundo: regime, membros, carga, **C.skim** atual, quanto foi desviado e o **checklist IAD de Ostrom**. Cada item só conta com sinal observável:
  - fronteira: membros definidos e acesso não livre;
  - posição: planejador ou delegado;
  - escolha: regime saído de assembleia, não imposto;
  - informação: casa de tabuletas a até 300 px;
  - retribuição: desvio detectado, ou regra sem desvio.

**Checagem curta:**
- 15 e 30 min simulados, sem exceção: erro contábil 2e-14 e 6,8e-14, fresh 69%.
- A aba abre na interface, sem erro no console.
- Linha de fundo conferida com um fundo sintético injetado e depois removido.
- Nenhum Estado ou fundo surgiu em 30 min, por isso as linhas reais não apareceram.

**Pedido ao Manus:** numa partida longa em que surjam Estado e fundos, confira se os números da aba batem com `Estado.summary(s)` e `Conselhos.summary(s)`. Confira também se o alerta de 30% aparece.

REGISTRO: 21/12/2026 ¦ Claude ¦ Monitor do Estado e fundos (§30.1/§30.3) ¦ Interface ¦ monitor.js, analysis.js ¦ só leitura; 30 min sem erro, 6,8e-14 ¦ ia/claude/monitor-estado-fundos ¦ PR ¦ Manus: partida longa com Estado e fundos
