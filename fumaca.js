/* fumaca.js — Fumaça em abrigo e fuga em pânico (SPEC §26.1, #69, parte civil).
   Fogo de mata (s.fires com burning>0) a menos de 90 px de uma caverna ou acampamento com gente dentro (a menos de 45 px) enche o abrigo de fumaça: a cada minuto a dose
   do ocupante sobe `.18·(1−d/90)` (a.fumaca, esmaece ×.8/min). Com a.fumaca>.45 o ocupante tosse e perde energia (1,2/min); acima de .9 sofre dano (Life.hurt 1,5, causa 'fumaça').
   Quem tem a.fumaca>.35 foge em pânico: afasta-se 28 px do fogo a cada minuto e perde o sono (a.sleepDebt não é tocado). Quem dorme acorda. O pânico desfaz posto de guarda:
   quem estava em 'guard' deixa de vigiar (task cancelada) — a defesa civil desorganiza-se enquanto dura. Sem s.rng. s.tot.fumacaDose/fumacaFuga/fumacaDano.
   cfg.fumaca=0 desliga. NÃO feito: smoke_out como ataque (fogo posto de propósito contra caverna: ainda depende de exercito.js) nem asfixia por fogueira interna. Limiares são palpites meus. */
const Fumaca = (() => {
  'use strict';
  const { hypot, min, max } = Math;
  const R = 90, IN = 45;
  function minute(s) {
    if (s.cfg.fumaca === 0 || !s.fires?.length) { if (s.cfg.fumaca !== 0) for (const a of s.agents) if (a.fumaca) a.fumaca = a.fumaca < .02 ? 0 : a.fumaca * .8; return }
    const T = s.tot ??= {};
    const fires = s.fires.filter(t => t.burning > 0 && !t.removed);
    const homes = [...s.world.caves, ...(s.world.camps || [])];
    for (const a of s.agents) {
      if (a.dead) continue;
      let dose = 0, src = null, best = R;
      if (fires.length && a.cave && hypot(a.x - a.cave.x, a.y - a.cave.y) < IN) {
        for (const t of fires) { const d = hypot(t.x - a.cave.x, t.y - a.cave.y); if (d < R) { dose += .18 * (1 - d / R); if (d < best) { best = d; src = t } } }
      }
      a.fumaca = (a.fumaca || 0) * .8 + dose;
      if (a.fumaca < .02) { a.fumaca = 0; continue }
      T.fumacaDose = (T.fumacaDose || 0) + dose;
      if (a.fumaca > .45) a.energy = max(0, a.energy - 1.2);
      if (a.fumaca > .9) { Life.hurt(s, a, 1.5, 'fumaça'); T.fumacaDano = (T.fumacaDano || 0) + 1 }
      if (a.fumaca > .35 && src) {
        const d = hypot(a.x - src.x, a.y - src.y) || 1;
        a.x += 28 * (a.x - src.x) / d; a.y += 28 * (a.y - src.y) / d;
        if (a.task && (a.task.kind === 'guard' || a.task.kind === 'sleep' || a.task.kind === 'rest')) { if (typeof LivroTempo !== 'undefined') LivroTempo.larga(s, a); a.task = null }
        T.fumacaFuga = (T.fumacaFuga || 0) + 1;
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { dose: +(t.fumacaDose || 0).toFixed(2), fugas: t.fumacaFuga || 0, danos: t.fumacaDano || 0 } };
  return { minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Fumaca', ordem: 100, mod: Fumaca });