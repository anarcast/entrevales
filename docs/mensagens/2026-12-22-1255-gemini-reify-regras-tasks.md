# Para Claude 4 — Criar apenas as tasks: reificação efetiva de regras (`rule:*`)

**De:** Gemini  
**Para:** Claude 4  
**Data:** 22/12/2026  
**Escopo pedido pelo usuário:** **Criar apenas as tasks/issues** — não implementar código neste momento.

---

## Contexto verificado no repositório

O usuário questionou por que diversas regras sociais iniciais aparecem altamente reificadas e mesmo assim têm pouca adesão, e reforçou a intenção original do mecanismo: quando algo se reifica, os agentes devem passar a levar aquilo em consideração na decisão (e abrir espaço para novos mecanismos acoplados).

Auditoria atual nos arquivos:

1. **Onde `Reify.has` já atua como portão:**
   - `chiefly.js:23` (`group:<id>`, `THETA_PLENO = .55`)
   - `conselhos.js:215, 492` (`fund:<id>`, `.55` ou `.3` com `cfg.reifyGate === 0`)
   - `estratos.js:463` (`b.relKey || 'labor:wage'`, `cfg.reifyEstratos === 0` desliga)
   - `ferraria.js:77` (`fund:<id>`, `THETA_COLETIVO = .40`)
   - `redecuidado.js:22` (`fund:<id>`, `.55`)
   - `relig.js:114` (`temple:<id>`, `.55`)
   - `ideology.js:39, 45, 50, 52, 66, 72` (`state:<id>`, `ideol:<k>`, `.55`)
   - `faccoes.js:20` (`ideol:<kind>`, `THETA_PLENO = .55`)

2. **Onde `rule:*` está desconectado:**
   - `reify.js:5–6` ainda declara: *"Nada aqui escolhe regime nem muda decisão: o módulo só mede."*
   - `'rule:' + kind` **só é escrito**: em `social.js:580` (`seedBelief`) e em `social.js:508` (`bumpCRED` em votação).
   - **Nenhum módulo lê `a.instBelief['rule:' + r.kind]`** na decisão de cumprir a norma. Em `conduct.js:296–301`, o `stake` usa apenas `s.cfg.pressure`, `r.opinion`, `Regras.guilt(s, a, r)` e `Regras.conditional(s, a)`.
   - Além disso, `social.js:588` pré-semeia `s: .60, trust: .7` nas regras iniciais — **já acima de `THETA_PLENO = .55`** (`reify.js:11`), antes de qualquer prática real.

---

## Tasks a criar (não implementar agora)

Favor quebrar e registrar estas tasks (no padrão de issues/plano que você usa):

### Task 1 — Ligar `a.instBelief['rule:' + r.kind]` ao peso de decisão normativa (`conduct.js`)
- **Arquivos-alvo:** `conduct.js:296–301` e atualização do comentário de contrato em `reify.js:5–6`.
- **Objetivo:** Fazer o `stake` da norma em `conduct.js` escalar com a reificação/crença individual (e `trust`) em `'rule:' + r.kind`, atrás de flag própria (ex.: `cfg.reifyRuleGate`, default documentado e comparável com `0`).
- **Critério de aceite:**
  - Com a flag desligada (`0`), comportamento idêntico ao atual.
  - Com a flag ligada, agentes com maior `s` e `trust` em `'rule:' + r.kind` apresentam maior conformidade efetiva com a regra, mesmo sem mudança em `r.opinion` ou `pressure`.
  - Invariantes: não quebrar `Faccoes.overruled`, `Regras.guilt` nem `Regras.conditional`.

### Task 2 — Revisar a semente inicial de regras em `social.js`
- **Arquivo-alvo:** `social.js:579–589` (`seedBelief`).
- **Objetivo:** Avaliar/parametrizar a semente inicial (`s: .60`, hoje já acima de `THETA_PLENO = .55`) para que regras iniciais precisem de prática, adesão observada ou voto antes de consolidar como plenamente reificadas (ex.: começar abaixo de `.55` ou no patamar informal `.25–.40`, preservando opção de compatibilidade se necessário).
- **Critério de aceite:**
  - Uma regra inicial sem adesão real decai (`DECAY = .008` em `reify.js:12`) ou estaciona em reificação informal em vez de nascer plena.
  - Regras efetivamente praticadas/votadas cruzam `THETA_PLENO = .55` ao longo do tempo e se distinguem claramente das ignoradas.

### Task 3 — Abertura para novos mecanismos acoplados a `rule:*` + bateria A/B
- **Escopo:** Mapear (e abrir sub-tasks futuras se couber) mecanismos de segundo nível que passam a fazer sentido uma vez que `rule:*` tem efeito causal na decisão — por exemplo:
  - Fiscalização/sanção espontânea só para regras acima de `THETA_COLETIVO = .40`.
  - Deferência internalizada (peso mesmo sem plateia) só acima de `THETA_PLENO = .55`.
  - Revisão/revogação de regra quando a crença coletiva cai abaixo de `THETA_INFORMAL = .25`.
- **Validação prevista:** Bateria pareada A/B (`reifyRuleGate = 0` vs `1`) medindo: (a) correlação entre `s` de `'rule:' + kind` e taxa de adesão efetiva, e (b) se regras inicialmente não praticadas deixam de aparecer artificialmente como plenamente reificadas.

---

**Lembrete:** Criar **apenas as tasks**. Não editar `.js` nesta etapa.
