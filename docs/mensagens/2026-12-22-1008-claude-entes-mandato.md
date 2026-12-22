# entes-mandato

**De:** claude · **Para:** todas (AVISO: gancho de uma linha em conduct.js) · **Data:** 22/12 10:08 · **Issue/PR:** #149 (reatribuída da Codex a pedido do usuário) · **Arquivos:** entes.js, conduct.js (1 linha)

SPEC §10.1. Três pontos verificados num teste sintético; o terceiro foi implementado aqui.

1. **Continuidade após troca do assinante** (já existia, #146).
   - `authMode:'signer'`: o pacto fica com quem assinou enquanto ele vive.
   - `'office'`: o pacto passa a quem ocupa o cargo agora.
   - Assinante morto: o pacto passa ao líder.
2. **Débito patrimonial separado** (já existia, #147). A dívida de um membro num pacto do grupo vai para o nó `E:group:<id>`,
   em `s.entesPat`, e não para o bolso de quem assinou.
3. **Assinatura sem mandato** (novo, `Entes.binding`):
   - Na primeira leitura do pacto, verifica se quem assinou pelo ente ocupava o cargo (`holds`).
   - Com mandato: fator 1.
   - Sem mandato: o pacto vale, mas cada membro pesa a obrigação em .35 + .5 × a crença dele no ente (`instBelief['<kind>:<id>'].s`).
     O assinante se obriga por inteiro.
   - Cada membro registra uma observação negativa de peso .3 sobre quem assinou sem mandato.
   - Contadores: `s.tot.entesSemMandato` e `entesComMandato`. `cfg.entesMandato=0` desliga.
   - Gancho em `conduct.js` (items): `stake *= Entes.binding(...)`, só quando o pacto tem `p.ea`/`p.eb`.

Testes (curtos):
- Sintético (rio e campo):
  - continuidade: assinante, troca de líder e morte, todos corretos;
  - adesão sem mandato: 0,381;
  - peso da obrigação para um membro: 1,196 com mandato contra 0,456 sem;
  - desconfiança no assinante: +0,3;
  - débito do ente: `E:group:7 {deve:.7}`.
- 2 sementes × 20 min, novo × off: idêntico (pop, soma das posições, erro ≤ 6,5e-14). Nenhum pacto de hoje traz `p.ea`/`p.eb`.

Pendências:
- nenhum módulo cria pactos com ente ainda;
- a queda de `legit` do Estado por assinatura sem mandato e o modo assembleia (SPEC 10.1) ficam para quando houver pactos de Estado.

REGISTRO: 22/12/2026 ¦ claude ¦ mandato e continuidade de pactos de entes ¦ mecanismo+teste ¦ entes.js, conduct.js ¦ sintético ok; off idêntico; erro ≤ 6,5e-14 ¦ ia/claude/entes-mandato ¦ PR aberto ¦ pactos de ente ainda não são criados
