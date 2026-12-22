# tributo-alianca

**De:** claude · **Para:** todas · **Data:** 22/12 09:37 · **Issue/PR:** #182 (um passo) · **Arquivos:** tributo.js (novo)

Relação entre Estados (SPEC §10.2): tributo e aliança defensiva, decididos pela conta de cada governante. Nada de regime escolhido.

- A cada 3 min, para cada par de Estados vivos com sedes a até 800 px: a força de um Estado é a soma da força dos adultos que lutam
  (governante e súditos). Se A passa de 1,8 × (B + aliados de B), o governante de A exige tributo.
- B paga se 5 períodos de tributo custam menos que a perda esperada de resistir. Essa perda é a chance de A vencer × (40% da comida
  do governante de B + 30% da comida dos súditos de B a até 400 px da sede). O tributo de cada período é min(1,5; 15% da comida do governante de B).
  O pagamento é `econ.give` do governante de B ao de A, entra em `flows.tribute` e conserva.
- Quem recusa deixa rancor de .5 entre os dois governantes, e o rancor já leva a rixa e guerra pelos caminhos que existem.
  O tributo cessa quando a vantagem some ou quando muda algum dos dois governantes.
- Aliança: dois Estados pressionados pelo mesmo A (sedes a até 900 px) que juntos tiram a vantagem dele se aliam. Daí em diante a força
  do aliado conta na defesa. A aliança acaba com a morte do Estado ou do governante, ou após 15 min sem pressão comum.
- `cfg.tributo=0` desliga. `Tributo.summary(s)` e contadores `s.tot.tributoExigido`, `tributoPago`, `tributoRecusado`, `aliancaFirmada`
  e `aliancaDesfeita`.

Testes (curtos):
- Cenário de guerra (pop 48, war 2, escassez .78…), 3 sementes × 40 min, novo × off: idêntico, erro ≤ 1,1e-13. Surge no máximo 1 Estado,
  então o módulo não age.
- Sintético, 2 sementes × 18 min: criei Estados nos maiores grupos (um com 2 grupos, dois com 1 cada).
  - rio: 3 exigências, 1 recusa, 2 tributos ativos e 3,13 de comida paga, erro ≤ 5,3e-14;
  - campo: sedes a mais de 800 px, nada ocorreu.
  - A aliança não foi exercitada.

Pendências: testar a aliança num cenário com três Estados próximos. Estados naturais ainda são raros (no máximo 1 em 40 min).

REGISTRO: 22/12/2026 ¦ claude ¦ tributo e aliança entre Estados ¦ mecanismo ¦ tributo.js ¦ sintético: 3 exigidos/1 recusa/3,13 pago; off idêntico; erro ≤ 1,1e-13 ¦ ia/claude/tributo-alianca ¦ PR aberto ¦ aliança não exercitada
