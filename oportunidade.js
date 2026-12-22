/* RE-2 (#374): alternativas de subsistencia e consequencias observadas. */
const Oportunidade = (() => {
  'use strict';
  const BASIC = new Set(['rest', 'pause', 'gather', 'mine', 'harvest', 'hunt', 'extract', 'shells', 'leaves']);
  const on = s => s.cfg.opportunityCost !== 0;
  function begin(s, a) {
    if (on(s)) a.opportunity = { frame: s.frame, base: .035 };
  }
  function option(s, a, o, value) {
    if (on(s) && BASIC.has(o.kind)) a.opportunity.base = Math.max(a.opportunity.base, value);
  }
  function threshold(s, a) {
    const o = a.opportunity;
    return on(s) && o && s.frame - o.frame <= 240 ? .75 * o.base : 0;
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
