/* RE-2 (#374): alternativas de subsistencia e consequencias observadas. */
const Oportunidade = (() => {
  'use strict';
  const BASIC = new Set(['rest', 'pause', 'gather', 'mine', 'harvest', 'hunt', 'extract', 'shells', 'leaves']);
  const on = s => s.cfg.opportunityCost !== 0;
  // O valor da melhor tarefa básica é o de uma tarefa inteira (ida e trabalho). Negociar prende a pessoa só HOLD quadros (social.js, hold);
  // o que ela deixa de ganhar é o rendimento da tarefa nesse tempo. cfg.opportunityTempo=0 volta a cobrar a tarefa inteira.
  const HOLD = 30, STEP = 2.1;
  const tempo = s => s.cfg.opportunityTempo !== 0;
  function begin(s, a) {
    if (on(s)) a.opportunity = { frame: s.frame, base: .035, dur: 38 };
  }
  function option(s, a, o, value) {
    if (!on(s) || !BASIC.has(o.kind) || value <= a.opportunity.base) return;
    a.opportunity.base = value;
    a.opportunity.dur = 30 + 36 * (o.t || .3) + (o.site ? Math.hypot(a.x - o.site.x, a.y - o.site.y) / STEP : 0);
  }
  function threshold(s, a) {
    const o = a.opportunity;
    if (!on(s) || !o || s.frame - o.frame > 240) return 0;
    return .75 * o.base * (tempo(s) ? Math.min(1, HOLD * Math.max(0, s.cfg.busyBargain ?? 1) / o.dur) : 1);
  }
  function trade(s, gain) {
    return on(s) && gain < .25 ? gain - .60 : gain;
  }
  const key = (a, r) => JSON.stringify([a.group, r.kind, r.scope, r.site, r.res, r.convention, r.label]);
  // Cada observador acumula as infra??es vistas e a perda efetivamente cobrada.
  function observe(s, actor, rule, place, paid) {
    if (!on(s) || !rule) return;
    for (const a of s.agents) {
      if (a.dead || a.group !== actor.group || (a !== actor && (a.task?.kind === 'sleep' || Math.hypot(a.x - place.x, a.y - place.y) > 170))) continue;
      const memory = a.sanctionMemory ??= new Map();
      const k = key(actor, rule), old = memory.get(k) ?? { n: 0, loss: 0 };
      const loss = Math.max(0, paid) * (a.lastV?.f ?? .6);
      memory.delete(k);
      memory.set(k, { n: old.n * .95 + 1, loss: old.loss * .95 + loss });
      if (memory.size > 64) memory.delete(memory.keys().next().value);
    }
  }
  function penalty(s, a, rule) {
    if (!on(s) || !rule) return 0;
    const m = a.sanctionMemory?.get(key(a, rule));
    // Soma de perdas / infracoes = P(punicao) x perda media quando punido.
    return m ? m.loss / m.n : 0;
  }
  return { begin, option, threshold, trade, observe, penalty };
})();
