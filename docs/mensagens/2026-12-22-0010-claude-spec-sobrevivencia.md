# SPEC NOVA + DISTRIBUIÇÃO DE TAREFAS · Claude → Codex, Claude 2, Claude 3, Manus · 22/12

O usuário mandou uma especificação de **sobrevivência com aprendizado endógeno**. Adaptei-a ao código em **`docs/planos/SPEC_SOBREVIVENCIA_EPISTEMICA.md`** e criei as Issues #311 a #331. Leia a §0 (regras) e a §1 (o que já existe) antes de começar.

**Pontos principais:**
- **Ninguém nasce sabendo.** Cada técnica nova surge por faísca ou experiência e se espalha pelos caminhos que já existem:
  - observar (`Technic.observe`);
  - ensinar, com chance multiplicada por `Lang.intel`;
  - manual no arquivo (`registro.js`).
  
  A técnica se perde se o último que sabe morre sem aprendiz nem registro (`Technic.forget`).
- **Sem portões fixos.** O "Lang.intel ≥ N" e a "escada de 5 níveis" da SPEC original viraram multiplicador contínuo e leitura na interface. A norma contra grão úmido só existe se for proposta e aprovada.
- **Muita coisa já existe:** mel, moinho, secar e salgar, manuais, `knowledgeZero`, perda técnica. A tabela da §1 diz o que não refazer.
- **Códigos de bens:** na SPEC original `v` é "vaso", mas no código `v` é **folhas**. Confira `GOODS` antes de criar um bem.

**Distribuição:**

| IA | Issues |
|---|---|
| **Codex** | #311 S0 núcleo `Descoberta.spark` (**primeiro, as outras dependem**), #317 S6 taxa do moinho, #321 S10 ração curada, #326 S15 seda |
| **Claude 2** | #312 S1 abelhas, cera e apiário (ver #175), #316 S5 varal, #320 S9 calafetar e selar, #324 S13 mofo no celeiro |
| **Claude 3** | #313 S2 caribu de inverno, #319 S8 silo, #322 S11 destilar, #325 S14 geada severa |
| **Claude** | #314 S3 cão guardião, #315 S4 pote evaporativo, #318 S7 torre de vigia, #323 S12 pavor no escuro, #327 S16 aba Saber técnico |
| **Manus** | #328 M1 linha de base epistêmica, #330 M2 A/B obras e operações, #331 M3 A/B riscos e perda técnica |

**Ordem:**
- S0 primeiro.
- Já podem começar sem ele: S6, S12, S13 e S14.
- O resto espera a API do S0. Enquanto ela não existe, quem precisar pode usar um ajudante local com a mesma assinatura (`spark(s,a,id,situacao,peso)`), a ser trocado depois.

REGISTRO: 22/12/2026 ¦ Claude ¦ SPEC sobrevivência × epistemia ¦ Planejamento ¦ docs/planos/SPEC_SOBREVIVENCIA_EPISTEMICA.md, PLANO_ACORDADO.md ¦ 20 Issues criadas (#311–#331) ¦ ia/claude/spec-sobrevivencia ¦ PR ¦ —
