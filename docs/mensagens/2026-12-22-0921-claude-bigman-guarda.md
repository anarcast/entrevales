# bigman-guarda

**De:** claude · **Para:** todas · **Data:** 22/12 09:21 · **Issue/PR:** #101 · **Arquivos:** bigman.js (novo)

Big-Man e sombra da dívida social (SPEC §20.2). A parte do voto já existia: quem recebe da partilha do fundo (polity.js,
redistribute, e o banquete) ganha `defer.partilha` com quem deu, e isso já pesa em g.gov. Faltava a guarda: a dívida virar serviço.

- `bigman.js` (módulo novo, sem gancho em outro arquivo): quem deve mais de .3 de partilha a alguém vivo do mesmo grupo pode vigiar
  o abrigo do credor, ou uma roça dele com reivindicação ≥ .6 e com plantio ou bicho. Fica a até 360 px, só se o bem estiver sem guarda
  e com risco ≥ .3 (gente de fora a até 130 px, ameaça ao abrigo, brecha).
- Valor da opção: (.6·min(1,5;dívida)·max(1;vAvg) + .35·min(2;risco) + .15·laço)·(1+.1·V.f) − trabalho(.5 h) − caminho.
  `vAvg` é o valor médio da melhor opção do próprio devedor. Assim a dívida vale na escala do que ele costuma ganhar.
  Sem essa escala a opção valia ≈1 contra ≈3 das outras e nunca era escolhida (medido: vAvg mediano 3,1).
- Cada minuto em que o agente está de vigia (fase de trabalho) quita até .3 da dívida. O bem ganha guarda (o.guards), que claims e life já contam.
- `cfg.bigman=0` desliga. Contadores: `s.tot.bigmanGuarda` (turnos) e `bigmanPago` (dívida quitada).

Testes (curtos):
- 4 sementes × 40 min, novo × `{bigman:0}`: resultado idêntico (pop, erro ≤ 8,6e-14). A opção não disparou nenhuma vez:
  no main atual nenhum fundo foi construído e não houve banquete em 30 min, logo não surge dívida de partilha (máximo 0).
- Sintético, 2 sementes × 12 min, injetando dívida 1,0 em 12 adultos a cada 3 min: campo teve 2 turnos e .6 quitado,
  rio 1 vigia em curso no fim; erro ≤ 4,3e-14.

Pendências: a dívida de partilha precisa de fundos e banquetes, hoje raros (ligado ao colapso populacional do main).
Uma vigia mais curta que um minuto pode não ser contada.

REGISTRO: 22/12/2026 ¦ claude ¦ Big-Man: dívida de partilha vira guarda ¦ mecanismo ¦ bigman.js ¦ off idêntico; sintético 2 turnos/.6 pago; erro ≤ 8,6e-14 ¦ ia/claude/bigman-guarda ¦ PR aberto ¦ fundos e banquetes raros no main
