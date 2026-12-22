/* patrulha.js — Imposto contra patrulha privada (SPEC §23.3, Issue #92).
   Cada pessoa sem Estado guarda a própria caverna, fundo ou terra (tarefas 'guard' e 'duty') e sofre saques e agressões (a.victimized).
   O módulo mede, por média móvel, a fração do tempo que ela gasta vigiando (a.patrol, 0 a 1): é o custo da defesa pulverizada.
   No voto do contrato social (estado.js), que já pesa o quanto ela foi vítima, ela compara esse custo com o tributo esperado
   (fração da comida): apoia mais o governante comum quando o tributo sai mais barato que a própria patrulha e menos quando sai mais caro.
   Nada é sorteado: o Estado só nasce do contrato onde a vigia privada já pesa. cfg.patrolVote=0 desliga (termo 0, trajetória antiga).
   Contador s.tot.patrolMin (pessoa-minuto de vigia privada). */
const Patrulha = (() => {
  'use strict';
  const KINDS_GUARD = new Set(['guard', 'duty']), ALPHA = .05, W = 1.5;
  const on = s => (s.cfg.patrolVote ?? 1) > 0;
  const clamp = (x, l, h) => Math.min(h, Math.max(l, x));
  const stateOf = (s, a) => typeof Estado !== 'undefined' && Estado.stateOf ? Estado.stateOf(s, a) : null;
  function minute(s) {
    if (!on(s)) return;
    let n = 0;
    for (const a of s.agents) {
      if (a.dead || !a.adult) continue;
      const g = KINDS_GUARD.has(a.task?.kind) && !stateOf(s, a) ? 1 : 0;
      a.patrol = (1 - ALPHA) * (a.patrol || 0) + ALPHA * g; n += g;
    }
    const t = s.tot ??= {}; t.patrolMin = (t.patrolMin || 0) + n;
  }
  // Custo privado (fração do tempo em vigia) menos o tributo (fração da comida).
  function voteTerm(s, a, rate) {
    if (!on(s)) return 0;
    const priv = a.patrol || 0; // as perdas como vítima já entram no voto (estado.js, a.victimized)
    return clamp(W * (priv - rate), -.3, .4);
  }
  function summary(s) {
    const xs = s.agents.filter(a => !a.dead && a.adult).map(a => a.patrol || 0);
    return { vigiaMedia: xs.length ? +(xs.reduce((v, x) => v + x, 0) / xs.length).toFixed(3) : 0, pessoaMin: s.tot?.patrolMin || 0 };
  }
  return { minute, voteTerm, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Patrulha', ordem: 100, mod: Patrulha });
